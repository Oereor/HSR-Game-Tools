import { execFileSync, spawnSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import {
  dataDirectory,
  loadSnapshot,
  parseSource,
  projectSnapshot,
  projectRoot,
} from '../../../scripts/currency-wars/data'
import { loadTasks, projectTasks } from '../../../scripts/currency-wars/task-data'
import {
  excel,
  serialize,
  sha256,
  sourceLock,
  type SourceInput,
  type SourceRow,
} from '../../../scripts/currency-wars/source'
import lock from '../../../scripts/currency-wars/source-lock.json'
import { solveCurrencyWars } from '../../../src/tools/currency-wars/solve'
import { evaluateLineup } from '../../../src/tools/currency-wars/evaluate'
import { parseTasks } from '../../../src/tools/currency-wars/validation'
import type { Snapshot } from '../../../src/tools/currency-wars/types'
import { request, task } from './helpers'

const seasonIndex = (ids: number[], field: string, season: number) => ({
  PNPJBPCMINL: season,
  MGNHKOHFLPO: ids.map((id) => ({ [field]: id })),
})
const hash = (id: number) => ({ Hash: String(id) })
const inputRows = (input: SourceInput, table: string) => input[excel(table)] as SourceRow[]

function snapshotFixture(): SourceInput {
  const active = [...lock.campTraitIds, 200102]
  const traits = [
    ...active.map((id) => ({
      ID: id,
      TraitName: hash(id),
      SeasonID: 2,
      ActivationType: 'GreaterEqualThan',
      ...(id === 200102 && { TraitType: 'Class' }),
    })),
    {
      ID: 600102,
      TraitName: hash(600102),
      SeasonID: 2,
      ActivationType: 'GreaterEqualThan',
      TraitType: 'Spotlight',
    },
    { ID: 1001, TraitName: hash(1001), SeasonID: 1, ActivationType: 'GreaterEqualThan' },
  ]
  const roleIds = [111202, ...lock.excludedRoleIds]
  const role = (ID: number, SeasonID: number, trait: number) => ({
    ID,
    AvatarID: ID,
    SeasonID,
    IsInPool: true,
    TraitList: [trait],
  })
  const gear = (ID: number, traitId: number) => ({
    ID,
    EquipCategory: 'Emblem',
    EquipFunc: 'OriginEmblem',
    EquipFuncParamList: [traitId],
    DressRule: 'DressRuleUniqueAndExclusiveTrait',
    DressRuleParamList: [traitId],
  })
  return {
    [excel('GridFightRoleBasicInfo')]: [
      role(15, 1, 1001),
      ...roleIds.map((id) => role(id, 2, 100102)),
    ],
    [excel('GridFightRoleConfig_Index_SeasonID')]: [
      seasonIndex([15], 'PHFMCACHFIJ', 1),
      seasonIndex(roleIds, 'PHFMCACHFIJ', 2),
    ],
    [excel('GridFightTraitBasicInfo')]: traits,
    [excel('GridFightTraitBaseConfig_Index_SeasonID')]: [
      seasonIndex([1001], 'PHFMCACHFIJ', 1),
      seasonIndex([...active, 600102], 'PHFMCACHFIJ', 2),
    ],
    [excel('GridFightSeasonTrait_Index_SeasonID')]: [
      seasonIndex([1001], 'BNCKFPAGOMF', 1),
      seasonIndex(active, 'BNCKFPAGOMF', 2),
    ],
    [excel('GridFightTraitLayer')]: traits.map(({ ID }) => ({ TraitID: ID, Layer: 1 })),
    [excel('AvatarConfig')]: [{ AvatarID: 111202, AvatarName: hash(111202) }],
    [excel('AvatarConfigLD')]: [],
    [excel('GridFightItems')]: [
      { ID: 50, ItemName: hash(50) },
      { ID: 51, ItemName: hash(51) },
    ],
    [excel('GridFightSeasonItem')]: [
      { ItemID: 50, ConfigID: 55, SeasonID: 2 },
      { ItemID: 51, ConfigID: 56, SeasonID: 1 },
    ],
    [excel('GridFightEquipment')]: [gear(55, 100102), gear(56, 1001)],
    'TextMap/TextMapCHS.json': Object.fromEntries(
      [...active, 50, 111202].map((id) => [id, '名称' + id]),
    ),
  }
}

function taskFixture() {
  const traits: Snapshot['traits'] = [
    { id: 101102, name: '少女乐队', type: 'camp', activationType: 'Equal', thresholds: [1, 4] },
    {
      id: 100602,
      name: '千星商会',
      type: 'camp',
      activationType: 'GreaterEqualThan',
      thresholds: [2],
    },
  ]
  const snapshot: Snapshot = { schemaVersion: 2, traits, roles: [], emblems: [] }
  const finish = (ID: number, traitId: number, threshold: number, restricted = false) => ({
    ID,
    FinishType:
      traitId === 100602
        ? 'GridFightSettleRoleCntWithTraitAndStar'
        : 'GridFightTraitAfterGameplaySettle',
    ParamType: 'NoPara',
    ParamInt1: traitId,
    ParamInt2: traitId === 100602 ? 3 : threshold,
    ParamIntList: restricted ? [1] : [1, 2],
    ParamItemList: [],
    ParamStr1: '',
    Progress: traitId === 100602 ? threshold : 1,
    ...(restricted && { ParamInt3: 20701 }),
  })
  const finishes = [
    finish(1, 101102, 4),
    finish(2, 101102, 4, true),
    finish(3, 100602, 2),
    finish(4, 100602, 4),
    finish(5, 100602, 4, true),
  ]
  const input: SourceInput = {
    [excel('GridFightSeasonTraitShow')]: [
      { SeasonID: 1, TraitID: 999, QuestList: [999] },
      { SeasonID: 2, TraitID: 101102, QuestList: [1], StandardQuestList: [2] },
      { SeasonID: 2, TraitID: 100602, QuestList: [3, 4], StandardQuestList: [5] },
    ],
    [excel('GridFightSeasonTrait_Index_SeasonID')]: [
      seasonIndex([101102, 100602], 'BNCKFPAGOMF', 2),
    ],
    [excel('QuestData')]: finishes.map(({ ID }) => ({
      QuestID: 100 + ID,
      FinishWayID: ID,
      RewardID: 200 + ID,
      QuestTitle: hash(ID),
    })),
    [excel('FinishWay')]: finishes,
    [excel('RewardData')]: finishes.map(({ ID }) => ({ RewardID: 200 + ID, Hcoin: 20 })),
    [excel('GridFightDivisionInfo')]: [{ ID: 20701, SeasonID: 2, DivisionLevel: 7 }],
    'TextMap/TextMapCHS.json': Object.fromEntries(finishes.map(({ ID }) => [ID, '任务' + ID])),
  }
  for (const row of inputRows(input, 'GridFightSeasonTraitShow').slice(1)) {
    row.QuestList = (row.QuestList as number[]).map((id) => 100 + id)
    row.StandardQuestList = (row.StandardQuestList as number[]).map((id) => 100 + id)
  }
  return { input, snapshot }
}

describe('locked source projections', () => {
  it('selects only S2 roles, traits and items and is deterministic when source rows are reordered', () => {
    const input = snapshotFixture()
    const snapshot = projectSnapshot(input)
    expect(snapshot.roles.map((employee) => employee.roleId)).toEqual([111202])
    expect(snapshot.traits).toHaveLength(13)
    expect(snapshot.emblems).toEqual([{ id: 55, name: '名称50', traitId: 100102 }])
    const reversed = Object.fromEntries(
      Object.entries(input).map(([key, value]) => [
        key,
        Array.isArray(value) ? [...value].reverse() : value,
      ]),
    )
    expect(serialize(projectSnapshot(reversed))).toBe(serialize(snapshot))
  })

  it.each([
    ['activation', 'Unknown activation type'],
    ['trait type', 'Unreviewed trait type'],
    ['layer', 'Invalid trait layers'],
    ['role index', 'Season ID inventory mismatch'],
    ['seasonal emblem', 'Unreviewed seasonal emblem rule'],
    ['missing equipment', 'Missing seasonal equipment'],
  ])('rejects invalid %s data', (defect, message) => {
    const input = snapshotFixture()
    if (defect === 'activation')
      inputRows(input, 'GridFightTraitBasicInfo')[0]!.ActivationType = 'Unknown'
    if (defect === 'trait type')
      inputRows(input, 'GridFightTraitBasicInfo')[0]!.TraitType = 'Unknown'
    if (defect === 'layer') inputRows(input, 'GridFightTraitLayer')[0]!.Layer = 0
    if (defect === 'role index') inputRows(input, 'GridFightRoleBasicInfo')[0]!.SeasonID = 2
    if (defect === 'seasonal emblem') inputRows(input, 'GridFightSeasonItem')[0]!.ConfigID = 56
    if (defect === 'missing equipment') inputRows(input, 'GridFightSeasonItem')[0]!.ConfigID = 999
    expect(() => projectSnapshot(input)).toThrow(message)
  })

  it('preserves exact integer hashes before TextMap lookups', () => {
    expect(parseSource('{"Hash":18446744073709551615}')).toEqual({ Hash: '18446744073709551615' })
    expect(() => parseSource('{"Hash":18446744073709551615.0}')).toThrow()
    expect(() => parseSource('{"Hash":1e19}')).toThrow()
  })

  it('uses source quest IDs, filters restricted quests and carries the highest starred requirement', () => {
    const { input, snapshot } = taskFixture()
    const result = projectTasks(input, snapshot)
    expect(result.counts).toEqual({ total: 5, ordinary: 3, divisionRestricted: 2, retained: 2 })
    expect(result.tasks).toEqual([
      { id: '101', traitId: 101102, requiredCount: 4 },
      { id: '104', traitId: 100602, requiredCount: 4, requiredMemberStars: 3 },
    ])
    expect(result.evidence).toMatchObject([
      { requiresVictory: true, modes: [1, 2] },
      { requiresVictory: true, modes: [1, 2] },
    ])
  })

  it.each([
    'unknown finish',
    'invalid exact tier',
    'illegal stars',
    'wrong division',
    'tied highest',
    'missing reward',
  ])('rejects %s instead of generating invalid objectives', (defect) => {
    const { input, snapshot } = taskFixture()
    const finishes = inputRows(input, 'FinishWay')
    if (defect === 'unknown finish') finishes[0]!.FinishType = 'Unknown'
    if (defect === 'invalid exact tier') finishes[0]!.ParamInt2 = 3
    if (defect === 'illegal stars') finishes[2]!.ParamInt2 = 4
    if (defect === 'wrong division') finishes[1]!.ParamInt3 = 123
    if (defect === 'tied highest') finishes[2]!.Progress = 4
    if (defect === 'missing reward') inputRows(input, 'RewardData').shift()
    expect(() => projectTasks(input, snapshot)).toThrow()
  })

  it('validates local checked-in manifests, task counts and candidate exclusions', async () => {
    const snapshot = await loadSnapshot()
    const manifest = JSON.parse(readFileSync(path.join(dataDirectory, 'manifest.json'), 'utf8'))
    expect(manifest).toMatchObject({
      ...sourceLock,
      counts: {
        sourceRoleConfigs: 63,
        sourceAvatarIds: 61,
        roles: 59,
        identities: 59,
        traits: 29,
        emblems: 21,
        spotlightTraits: 5,
      },
    })
    expect(manifest.snapshotSha256).toBe(
      sha256(readFileSync(path.join(dataDirectory, 'snapshot.json'))),
    )
    expect(
      snapshot.traits.reduce(
        (types, trait) => ({
          ...types,
          [trait.type]: (types[trait.type] ?? 0) + 1,
        }),
        {} as Record<string, number>,
      ),
    ).toEqual({ camp: 12, class: 11, unique: 6 })
    expect(
      snapshot.roles
        .filter((employee) => employee.avatarId === 1511)
        .map((employee) => employee.roleId),
    ).toEqual([151132])
    expect(snapshot.roles.some((employee) => lock.excludedRoleIds.includes(employee.roleId))).toBe(
      false,
    )
    expect(snapshot.roles.find((employee) => employee.roleId === 800902)?.innateTraits).toEqual([
      100502, 100802, 200902,
    ])
    expect(
      snapshot.roles
        .filter((employee) => [1309, 1512].includes(employee.avatarId))
        .map((employee) => employee.identityId),
    ).toEqual([1309, 1512])
    const tasks = await loadTasks(snapshot)
    expect(tasks).toHaveLength(23)
    expect(tasks.find((goal) => goal.traitId === 100602)).toEqual({
      id: '7300366',
      traitId: 100602,
      requiredCount: 4,
      requiredMemberStars: 3,
    })
    expect(tasks.find((goal) => goal.traitId === 101102)).toEqual({
      id: '7300360',
      traitId: 101102,
      requiredCount: 4,
    })
    expect(tasks.find((goal) => goal.traitId === 200402)?.id).toBe('7300302')
  })

  it.each([11, 12, 13])(
    'verifies a real S2 lineup with %i available slots',
    async (slots) => {
      const snapshot = await loadSnapshot()
      const goals = [task(100502, 6), task(200702, 6), task(200802, 4), task(100702, 5)]
      const input = request(goals, { slots, emblemBudget: 12 })
      const result = await solveCurrencyWars(snapshot, input)
      expect(result.status, result.message).toBe('optimal')
      expect(result.evaluation?.completedCount).toBe(4)
      expect(evaluateLineup(snapshot, input, result.lineup!)).toEqual(result.evaluation)
    },
    15000,
  )
})

describe('console entrypoint', () => {
  const run = (...args: string[]) =>
    spawnSync(process.execPath, ['--import', 'tsx', 'scripts/currency-wars/cli.ts', ...args], {
      cwd: projectRoot,
      encoding: 'utf8',
      timeout: 20000,
    })

  it('handles empty official tasks, help, invalid budget, unknown selection and malformed options', () => {
    const empty = run(
      '--non-interactive',
      '--tasks',
      'tests/fixtures/currency-wars/empty-tasks.json',
    )
    expect(empty.status, empty.stderr).toBe(0)
    expect(empty.stdout).toContain('任务列表为空')
    expect(run('--help').stdout).toContain('--select')
    expect(run('--help').stdout).not.toContain('--include-experts')
    expect(run('--non-interactive', '--emblems', '11').status).toBe(2)
    expect(run('--non-interactive', '--select', 'missing').status).toBe(2)
    expect(run('--unknown').status).toBe(2)
  })

  it.each(['min-roles', 'min-emblems'] as const)('accepts CLI objective %s', (objective) => {
    const result = run(
      '--non-interactive',
      '--select',
      '1',
      '--objective',
      objective,
      '--time-limit',
      '5',
    )
    expect(result.status, result.stderr + result.stdout).toBe(0)
    expect(result.stdout).toContain('[' + objective + ']')
    expect(result.stdout).toContain('可达任务：1 / 1')
    expect(result.stdout).toContain('星徽预算 39')
    expect(run('--non-interactive', '--objective', 'max-roles').status).toBe(2)
    expect(run('--help').stdout).toContain('--objective')
  })

  it('runs a selected demo subset with every required output section and no upstream reads', () => {
    const result = run(
      '--non-interactive',
      '--tasks',
      'tests/fixtures/currency-wars/demo-tasks.json',
      '--select',
      '1,demo-dot-4',
      '--time-limit',
      '5',
    )
    expect(result.status, result.stderr + result.stdout).toBe(0)
    for (const text of ['求解状态', '可达任务：2 / 2', '上场阵容', '已激活羁绊', '任务统计'])
      expect(result.stdout).toContain(text)
    expect(result.stdout).not.toContain('demo-debuff-6：')
    expect(result.stdout).toContain('[min-roles]')
    const out = execFileSync(
      process.execPath,
      ['--import', 'tsx', 'scripts/currency-wars/data.ts', '--check'],
      { cwd: projectRoot, encoding: 'utf8' },
    )
    expect(out).toContain('identities: 59')
  })

  it('does not import CLI, raw data or Node filesystem into model/calculator modules', () => {
    for (const file of [
      'types.ts',
      'validation.ts',
      'evaluate.ts',
      'model.ts',
      'presentation.ts',
      'solve.ts',
    ]) {
      const text = readFileSync(path.join(projectRoot, 'src/tools/currency-wars', file), 'utf8')
      expect(text).not.toMatch(
        /from ['"](?:node:|vue|.*scripts\/)|TurnBasedGameData|ExcelOutput|fetch\(/,
      )
    }
    const snapshot = JSON.parse(readFileSync(path.join(dataDirectory, 'snapshot.json'), 'utf8'))
    const demo = JSON.parse(
      readFileSync(path.join(projectRoot, 'tests/fixtures/currency-wars/demo-tasks.json'), 'utf8'),
    )
    expect(parseTasks(demo, snapshot)).toHaveLength(12)
  })
})
