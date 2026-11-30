import { readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { ASTROPOLIS_TRAIT_ID } from '../../src/tools/currency-wars/rules'
import type { Snapshot, Task } from '../../src/tools/currency-wars/types'
import { parseTasks, positiveInteger, record } from '../../src/tools/currency-wars/validation'
import { loadSnapshot, objectiveIndexTable } from './data'
import lock from './source-lock.json'
import {
  CHINESE_TEXT_MAP,
  chineseName,
  dataDirectory,
  excel,
  indexRows,
  readLockedInputs,
  requireSameIds,
  rows,
  seasonIndex,
  serialize,
  sha256,
  sourceLock,
  validProvenance,
  type SourceInput,
} from './source'

const inputs = [
  'GridFightSeasonTraitShow',
  objectiveIndexTable,
  'QuestData',
  'FinishWay',
  'RewardData',
  'GridFightDivisionInfo',
]
  .map(excel)
  .concat(CHINESE_TEXT_MAP)

type TaskEvidence = {
  questId: number
  title: string
  finishType: string
  finishWayId: number
  rewardId: number
  modes: number[]
  requiresVictory: true
}

export function projectTasks(input: SourceInput, snapshot: Snapshot) {
  const show = indexRows(
    rows(input, 'GridFightSeasonTraitShow').filter((row) => row.SeasonID === lock.seasonId),
    'TraitID',
    'GridFightSeasonTraitShow',
  )
  const traits = new Map(
    snapshot.traits.filter((trait) => trait.type !== 'unique').map((trait) => [trait.id, trait]),
  )
  requireSameIds(traits.keys(), show.keys(), 'trait show')
  requireSameIds(
    show.keys(),
    seasonIndex(input, objectiveIndexTable, 'BNCKFPAGOMF').keys(),
    'task traits',
  )
  const quests = indexRows(rows(input, 'QuestData'), 'QuestID', 'QuestData')
  const finishes = indexRows(rows(input, 'FinishWay'), 'ID', 'FinishWay')
  const rewards = indexRows(rows(input, 'RewardData'), 'RewardID', 'RewardData')
  const divisions = indexRows(
    rows(input, 'GridFightDivisionInfo').filter((row) => row.SeasonID === lock.seasonId),
    'ID',
    'GridFightDivisionInfo',
  )
  const seen = new Set<number>()
  const counts = { total: 0, ordinary: 0, divisionRestricted: 0, retained: 0 }
  const selected: { task: Task; evidence: TaskEvidence }[] = []
  for (const [traitId, row] of show) {
    const trait = traits.get(traitId)!
    const candidates: typeof selected = []
    for (const restricted of [false, true]) {
      const questIds = restricted ? row.StandardQuestList : row.QuestList
      if (!Array.isArray(questIds) || !questIds.length || !questIds.every(positiveInteger))
        throw new Error('Invalid seasonal quest list: ' + traitId)
      for (const questId of questIds) {
        if (seen.has(questId)) throw new Error('Duplicate seasonal QuestID: ' + questId)
        seen.add(questId)
        const quest = quests.get(questId)
        if (!quest || !positiveInteger(quest.FinishWayID) || !positiveInteger(quest.RewardID))
          throw new Error('Invalid seasonal quest: ' + questId)
        const finish = finishes.get(quest.FinishWayID)
        const reward = rewards.get(quest.RewardID)
        const modes = restricted ? [1] : [1, 2]
        const division = finish?.ParamInt3
        if (
          !finish ||
          !reward ||
          !positiveInteger(reward.Hcoin) ||
          finish.ParamInt1 !== traitId ||
          finish.ParamType !== 'NoPara' ||
          finish.ParamStr1 !== '' ||
          !Array.isArray(finish.ParamItemList) ||
          finish.ParamItemList.length !== 0 ||
          serialize(finish.ParamIntList) !== serialize(modes) ||
          (restricted
            ? !positiveInteger(division) || divisions.get(division)?.DivisionLevel !== 7
            : division !== undefined)
        )
          throw new Error('Invalid quest conditions or reward: ' + questId)
        let task: Task
        if (
          finish.FinishType === 'GridFightTraitAfterGameplaySettle' &&
          positiveInteger(finish.ParamInt2) &&
          finish.Progress === 1 &&
          trait.thresholds.includes(finish.ParamInt2)
        ) {
          task = { id: String(questId), traitId, requiredCount: finish.ParamInt2 }
        } else if (
          finish.FinishType === 'GridFightSettleRoleCntWithTraitAndStar' &&
          traitId === ASTROPOLIS_TRAIT_ID &&
          finish.ParamInt2 === 3 &&
          positiveInteger(finish.Progress)
        ) {
          task = {
            id: String(questId),
            traitId,
            requiredCount: finish.Progress,
            requiredMemberStars: 3,
          }
        } else {
          throw new Error(
            'Unsupported quest finish condition: ' + questId + ' / ' + String(finish.FinishType),
          )
        }
        const title = chineseName(input, quest.QuestTitle)
        counts.total++
        if (restricted) counts.divisionRestricted++
        else {
          counts.ordinary++
          candidates.push({
            task,
            evidence: {
              questId,
              title,
              finishType: String(finish.FinishType),
              finishWayId: quest.FinishWayID,
              rewardId: quest.RewardID,
              modes,
              requiresVictory: true,
            },
          })
        }
      }
    }
    candidates.sort((a, b) => b.task.requiredCount - a.task.requiredCount)
    const highest = candidates[0]!
    if (
      candidates.some(
        ({ task }) =>
          task.requiredMemberStars !== highest.task.requiredMemberStars ||
          (trait.activationType === 'Equal' && task.requiredCount !== highest.task.requiredCount),
      ) ||
      candidates[1]?.task.requiredCount === highest.task.requiredCount
    )
      throw new Error('Incomparable or tied ordinary quest conditions: ' + traitId)
    selected.push(highest)
  }
  selected.sort((a, b) => a.evidence.questId - b.evidence.questId)
  const tasks = parseTasks(
    selected.map(({ task }) => task),
    snapshot,
  )
  counts.retained = tasks.length
  return { tasks, counts, evidence: selected.map(({ evidence }) => evidence) }
}

function validateCounts(counts: unknown) {
  if (
    serialize(counts) !==
    serialize({ total: 67, ordinary: 44, divisionRestricted: 23, retained: 23 })
  )
    throw new Error('Unexpected S2 official task coverage')
}

export async function loadTasks(snapshot?: Snapshot): Promise<Task[]> {
  snapshot ??= await loadSnapshot()
  const bytes = await readFile(path.join(dataDirectory, 'tasks.json'))
  const manifest: unknown = JSON.parse(
    await readFile(path.join(dataDirectory, 'tasks-manifest.json'), 'utf8'),
  )
  if (
    !validProvenance(manifest, inputs) ||
    manifest.tasksSha256 !== sha256(bytes) ||
    manifest.snapshotSha256 !== sha256(await readFile(path.join(dataDirectory, 'snapshot.json')))
  )
    throw new Error('Currency-wars task provenance/hash mismatch')
  validateCounts(manifest.counts)
  const tasks = parseTasks(JSON.parse(bytes.toString('utf8')), snapshot)
  requireSameIds(
    snapshot.traits.filter((t) => t.type !== 'unique').map((t) => t.id),
    tasks.map((task) => task.traitId),
    'retained objectives',
  )
  if (
    tasks.length !== 23 ||
    tasks.some(
      (task, index) =>
        !/^[1-9][0-9]*$/.test(task.id) ||
        (index > 0 && Number(tasks[index - 1]!.id) >= Number(task.id)),
    )
  )
    throw new Error('Invalid official quest ID inventory')
  const evidence = manifest.evidence
  if (
    !Array.isArray(evidence) ||
    evidence.length !== tasks.length ||
    !evidence.every(
      (entry, index) =>
        record(entry) &&
        entry.questId === Number(tasks[index]!.id) &&
        typeof entry.title === 'string' &&
        entry.title.trim() &&
        positiveInteger(entry.finishWayId) &&
        positiveInteger(entry.rewardId) &&
        entry.requiresVictory === true &&
        serialize(entry.modes) === serialize([1, 2]) &&
        entry.finishType ===
          (tasks[index]!.requiredMemberStars
            ? 'GridFightSettleRoleCntWithTraitAndStar'
            : 'GridFightTraitAfterGameplaySettle'),
    )
  )
    throw new Error('Invalid official quest evidence')
  return tasks
}

async function main() {
  const args = process.argv.slice(2)
  if (args.join() === '--check') {
    console.log('Validated official S2 objectives:', (await loadTasks()).length)
    return
  }
  if (args.length !== 2 || args[0] !== '--root')
    throw new Error('Usage: task-data.ts --root <local-source> | --check')
  const { input, inputSha256 } = await readLockedInputs(args[1]!, inputs)
  const { tasks, counts, evidence } = projectTasks(input, await loadSnapshot())
  validateCounts(counts)
  const bytes = serialize(tasks)
  const manifest = {
    ...sourceLock,
    inputSha256,
    counts,
    evidence,
    tasksSha256: sha256(bytes),
    snapshotSha256: sha256(await readFile(path.join(dataDirectory, 'snapshot.json'))),
  }
  await writeFile(path.join(dataDirectory, 'tasks.json'), bytes)
  await writeFile(path.join(dataDirectory, 'tasks-manifest.json'), serialize(manifest))
  console.log(counts)
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href)
  main().catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : String(error))
    process.exitCode = 2
  })
