import { readFile, mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import type { Snapshot, TraitType } from '../../src/tools/currency-wars/types'
import { assertSnapshot, positiveInteger } from '../../src/tools/currency-wars/validation'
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

export { dataDirectory, parseSource, projectRoot } from './source'

const roleIndexTable = 'GridFightRoleConfig_Index_SeasonID'
const traitIndexTable = 'GridFightTraitBaseConfig_Index_SeasonID'
export const objectiveIndexTable = 'GridFightSeasonTrait_Index_SeasonID'
const sourceFiles = [
  'GridFightRoleBasicInfo',
  roleIndexTable,
  'GridFightTraitBasicInfo',
  traitIndexTable,
  objectiveIndexTable,
  'GridFightTraitLayer',
  'GridFightSeasonItem',
  'GridFightEquipment',
  'GridFightItems',
  'AvatarConfig',
  'AvatarConfigLD',
]
  .map(excel)
  .concat(CHINESE_TEXT_MAP)

function projectSeason(input: SourceInput) {
  const named = (ref: unknown) => {
    const clean = chineseName(input, ref)
      .replace(/<\/?unbreak>/g, '')
      .trim()
    if (clean === '{NICKNAME}') return '开拓者'
    if (/[<>{}]/.test(clean)) throw new Error('Unsupported name markup: ' + clean)
    return clean
  }
  const rawRoles = indexRows(
    rows(input, 'GridFightRoleBasicInfo').filter((role) => role.SeasonID === lock.seasonId),
    'ID',
    'GridFightRoleBasicInfo',
  )
  const rawTraits = indexRows(
    rows(input, 'GridFightTraitBasicInfo').filter((trait) => trait.SeasonID === lock.seasonId),
    'ID',
    'GridFightTraitBasicInfo',
  )
  requireSameIds(rawRoles.keys(), seasonIndex(input, roleIndexTable, 'PHFMCACHFIJ').keys(), 'roles')
  requireSameIds(
    rawTraits.keys(),
    seasonIndex(input, traitIndexTable, 'PHFMCACHFIJ').keys(),
    'traits',
  )

  const layerRows = rows(input, 'GridFightTraitLayer')
  const spotlightIds: number[] = []
  const traits: Snapshot['traits'] = []
  for (const [id, raw] of rawTraits) {
    const activationType = raw.ActivationType
    if (activationType !== 'GreaterEqualThan' && activationType !== 'Equal')
      throw new Error('Unknown activation type: ' + id)
    const thresholds = layerRows.filter((row) => row.TraitID === id).map((row) => row.Layer)
    if (
      !thresholds.length ||
      !thresholds.every(positiveInteger) ||
      new Set(thresholds).size !== thresholds.length
    )
      throw new Error('Invalid trait layers: ' + id)
    let type: TraitType
    if (raw.TraitType === 'Spotlight') {
      spotlightIds.push(id)
      continue
    } else if (raw.TraitType === 'Class') type = 'class'
    else if (raw.TraitType === 'Unique') type = 'unique'
    else if (raw.TraitType === undefined && lock.campTraitIds.includes(id)) type = 'camp'
    else throw new Error('Unreviewed trait type: ' + id + ' / ' + String(raw.TraitType))
    traits.push({
      id,
      name: named(raw.TraitName),
      type,
      activationType,
      thresholds: thresholds.sort((a, b) => a - b),
    })
  }
  traits.sort((a, b) => a.id - b.id)
  requireSameIds(
    lock.campTraitIds,
    traits.filter((t) => t.type === 'camp').map((t) => t.id),
    'reviewed camps',
  )
  const objectiveTraits = traits.filter((trait) => trait.type !== 'unique')
  requireSameIds(
    objectiveTraits.map((trait) => trait.id),
    seasonIndex(input, objectiveIndexTable, 'BNCKFPAGOMF').keys(),
    'objective traits',
  )

  const avatars = new Map(
    [...rows(input, 'AvatarConfig'), ...rows(input, 'AvatarConfigLD')].map((row) => [
      row.AvatarID,
      row.AvatarName,
    ]),
  )
  const roles: Snapshot['roles'] = []
  const avatarIds = new Set<number>()
  for (const id of lock.excludedRoleIds)
    if (!rawRoles.has(id)) throw new Error('Missing reviewed excluded role: ' + id)
  for (const [roleId, role] of rawRoles) {
    const { AvatarID: avatarId, TraitList: innateTraits } = role
    if (
      !positiveInteger(avatarId) ||
      role.IsInPool !== true ||
      role.IsExpert ||
      !Array.isArray(innateTraits) ||
      !innateTraits.every((id) => rawTraits.has(id))
    )
      throw new Error('Invalid seasonal employee: ' + roleId)
    avatarIds.add(avatarId)
    if (lock.excludedRoleIds.includes(roleId)) continue
    roles.push({
      id: String(roleId),
      roleId,
      avatarId,
      identityId: avatarId,
      name: named(avatars.get(avatarId)),
      innateTraits: [...innateTraits],
    })
  }
  roles.sort((a, b) => a.roleId - b.roleId)

  const equipment = indexRows(rows(input, 'GridFightEquipment'), 'ID', 'GridFightEquipment')
  const items = indexRows(rows(input, 'GridFightItems'), 'ID', 'GridFightItems')
  const seasonItems = indexRows(
    rows(input, 'GridFightSeasonItem').filter((row) => row.SeasonID === lock.seasonId),
    'ItemID',
    'GridFightSeasonItem',
  )
  const emblems: Snapshot['emblems'] = []
  const objectiveIds = new Set(objectiveTraits.map((trait) => trait.id))
  for (const [itemId, row] of seasonItems) {
    if (!positiveInteger(row.ConfigID) || !items.has(itemId))
      throw new Error('Invalid seasonal item: ' + itemId)
    const item = items.get(itemId)!
    const equip = equipment.get(row.ConfigID)
    if (!equip && (!lock.nonEquipmentItemIds.includes(itemId) || row.ConfigID !== itemId))
      throw new Error('Missing seasonal equipment configuration: ' + row.ConfigID)
    if (equip?.EquipCategory !== 'Emblem') continue
    const [traitId] = Array.isArray(equip.EquipFuncParamList) ? equip.EquipFuncParamList : []
    const trait = objectiveTraits.find((candidate) => candidate.id === traitId)
    if (
      !objectiveIds.has(traitId) ||
      equip.EquipFunc !== (trait?.type === 'camp' ? 'OriginEmblem' : 'ClassEmblem') ||
      equip.DressRule !== 'DressRuleUniqueAndExclusiveTrait' ||
      !Array.isArray(equip.EquipFuncParamList) ||
      equip.EquipFuncParamList.length !== 1 ||
      !Array.isArray(equip.DressRuleParamList) ||
      equip.DressRuleParamList.length !== 1 ||
      equip.DressRuleParamList[0] !== traitId
    )
      throw new Error('Unreviewed seasonal emblem rule: ' + row.ConfigID)
    emblems.push({ id: row.ConfigID, name: named(item.ItemName), traitId })
  }
  emblems.sort((a, b) => a.id - b.id)
  const snapshot: Snapshot = { schemaVersion: 2, traits, roles, emblems }
  assertSnapshot(snapshot)
  return {
    snapshot,
    counts: {
      sourceRoleConfigs: rawRoles.size,
      sourceAvatarIds: avatarIds.size,
      ...snapshotCounts(snapshot),
      spotlightTraits: spotlightIds.length,
    },
  }
}

function snapshotCounts(snapshot: Snapshot) {
  return {
    roles: snapshot.roles.length,
    identities: new Set(snapshot.roles.map((role) => role.identityId)).size,
    traits: snapshot.traits.length,
    emblems: snapshot.emblems.length,
  }
}

export function projectSnapshot(input: SourceInput): Snapshot {
  return projectSeason(input).snapshot
}

export async function loadSnapshot(): Promise<Snapshot> {
  const bytes = await readFile(path.join(dataDirectory, 'snapshot.json'))
  const manifest: unknown = JSON.parse(
    await readFile(path.join(dataDirectory, 'manifest.json'), 'utf8'),
  )
  if (!validProvenance(manifest, sourceFiles) || manifest.snapshotSha256 !== sha256(bytes))
    throw new Error('Currency-wars snapshot provenance/hash mismatch')
  const snapshot: unknown = JSON.parse(bytes.toString('utf8'))
  assertSnapshot(snapshot)
  const counts = manifest.counts as Record<string, unknown> | undefined
  if (
    !counts ||
    Object.entries(snapshotCounts(snapshot)).some(([key, count]) => counts[key] !== count)
  )
    throw new Error('Currency-wars snapshot counts mismatch')
  return snapshot
}

async function main() {
  const args = process.argv.slice(2)
  if (args.join() === '--check') {
    console.log(snapshotCounts(await loadSnapshot()))
    return
  }
  if (args.length !== 2 || args[0] !== '--root')
    throw new Error('Usage: data.ts --root <local-source> | --check')
  const { input, inputSha256 } = await readLockedInputs(args[1]!, sourceFiles)
  const { snapshot, counts } = projectSeason(input)
  const output = serialize(snapshot)
  const manifest = {
    ...sourceLock,
    inputSha256,
    snapshotSha256: sha256(output),
    counts,
    excludedRoleIds: lock.excludedRoleIds,
    ruleNotes: [
      'Identities use AvatarID. Current-season RoleIDs are checked against the season index.',
      'The four reviewed exclusions remove summoned Dan Heng, King Pom and the two cheaper Aha forms.',
      'Spotlight is counted in source coverage. The normalized catalog contains camps, classes and unique traits.',
    ],
  }
  await mkdir(dataDirectory, { recursive: true })
  await writeFile(path.join(dataDirectory, 'snapshot.json'), output)
  await writeFile(path.join(dataDirectory, 'manifest.json'), serialize(manifest))
  console.log(counts)
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href)
  main().catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : String(error))
    process.exitCode = 2
  })
