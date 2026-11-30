import { readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { loadSnapshot } from './data'
import lock from './source-lock.json'
import {
  CHINESE_TEXT_MAP,
  chineseName,
  dataDirectory,
  excel,
  projectRoot,
  indexRows,
  readLockedInputs,
  rows,
  serialize,
  sha256,
  sourceLock,
  validProvenance,
} from './source'
import {
  assertVisualCatalog,
  type RoleCost,
  type RolePosition,
  type VisualCatalog,
} from '../../src/tools/currency-wars/ui/visuals'
import { positiveInteger, record } from '../../src/tools/currency-wars/validation'

const inputs = ['GridFightRoleBasicInfo', 'GridFightShopPrice', 'QuestData', 'FinishWay']
  .map(excel)
  .concat(CHINESE_TEXT_MAP)

export function projectPosition(role: { ID: number; FrontBackType?: unknown }): RolePosition {
  if (role.FrontBackType === 'Front') {
    if (lock.dualPositionRoleIds.includes(role.ID))
      throw new Error('Reviewed position changed: ' + role.ID)
    return 'front'
  }
  if (role.FrontBackType === 'Back') {
    if (lock.dualPositionRoleIds.includes(role.ID))
      throw new Error('Reviewed position changed: ' + role.ID)
    return 'back'
  }
  if (role.FrontBackType === undefined && lock.dualPositionRoleIds.includes(role.ID)) return 'both'
  throw new Error('Unreviewed role position: ' + role.ID + ' / ' + String(role.FrontBackType))
}

const assetPaths = (catalog: VisualCatalog) =>
  [
    ...new Set([
      ...Object.values(catalog.portraits),
      ...Object.values(catalog.emblems),
      ...Object.values(catalog.traits),
    ]),
  ].sort()

export async function checkVisualData() {
  const snapshot = await loadSnapshot()
  const bytes = await readFile(path.join(dataDirectory, 'visuals.json'))
  const manifest: unknown = JSON.parse(
    await readFile(path.join(dataDirectory, 'visuals-manifest.json'), 'utf8'),
  )
  if (
    !validProvenance(manifest, inputs) ||
    manifest.visualsSha256 !== sha256(bytes) ||
    manifest.snapshotSha256 !== sha256(await readFile(path.join(dataDirectory, 'snapshot.json'))) ||
    !record(manifest.assetSha256)
  )
    throw new Error('Currency-wars visual provenance mismatch')
  const catalog: unknown = JSON.parse(bytes.toString('utf8'))
  assertVisualCatalog(catalog, snapshot)
  const paths = assetPaths(catalog)
  if (Object.keys(manifest.assetSha256).length !== paths.length)
    throw new Error('Asset inventory mismatch')
  for (const file of paths)
    if (
      manifest.assetSha256[file] !== sha256(await readFile(path.join(projectRoot, 'public', file)))
    )
      throw new Error('Visual asset hash mismatch: ' + file)
  return catalog
}

async function main() {
  const args = process.argv.slice(2)
  if (args.join() === '--check') {
    const visuals = await checkVisualData()
    console.log('Validated S2 visuals:', Object.keys(visuals.costs).length)
    return
  }
  if (args.length !== 2 || args[0] !== '--root')
    throw new Error('Usage: visual-data.ts --root <local-source> | --check')

  const snapshot = await loadSnapshot()
  const { input, inputSha256 } = await readLockedInputs(args[1]!, inputs)
  const roleRows = indexRows(
    rows(input, 'GridFightRoleBasicInfo').filter((row) => row.SeasonID === lock.seasonId),
    'ID',
    'GridFightRoleBasicInfo',
  )
  const prices = indexRows(rows(input, 'GridFightShopPrice'), 'Rarity', 'GridFightShopPrice')
  const override = lock.ahaCost
  const quest = rows(input, 'QuestData').find((row) => row.QuestID === override.evidenceQuestId)
  const finish = quest && rows(input, 'FinishWay').find((row) => row.ID === quest.FinishWayID)
  if (
    !quest ||
    finish?.FinishType !== 'GridFightUnlockRole' ||
    finish.ParamInt1 !== override.roleId ||
    roleRows.get(override.roleId)?.Rarity !== override.sourceRarity ||
    prices.get(override.displayCost)?.BuyGoldStar1 !== override.displayCost
  )
    throw new Error('Aha cost evidence changed')

  const catalog: VisualCatalog = {
    schemaVersion: 2,
    costs: {},
    positions: {},
    portraits: {},
    emblems: {},
    traits: {},
  }
  for (const role of snapshot.roles) {
    const sourceRole = roleRows.get(role.roleId)
    const rarity = sourceRole?.Rarity
    if (
      !sourceRole ||
      sourceRole.AvatarID !== role.avatarId ||
      !positiveInteger(rarity) ||
      prices.get(rarity)?.BuyGoldStar1 !== rarity
    )
      throw new Error('Invalid source for role visuals: ' + role.id)
    catalog.costs[role.id] = (
      role.roleId === override.roleId ? override.displayCost : rarity
    ) as RoleCost
    catalog.positions[role.id] = projectPosition({
      ID: role.roleId,
      FrontBackType: sourceRole.FrontBackType,
    })
    const portraitId = role.avatarId === 8009 ? 8008 : role.avatarId
    catalog.portraits[String(role.avatarId)] = `game-assets/character/${portraitId}.webp`
  }
  for (const emblem of snapshot.emblems)
    catalog.emblems[String(emblem.id)] = `game-assets/emblem-s2/${emblem.id}.webp`
  for (const trait of snapshot.traits)
    catalog.traits[String(trait.id)] = `game-assets/currency-war-traits-s2/${trait.id}.webp`
  assertVisualCatalog(catalog, snapshot)
  const assetSha256: Record<string, string> = {}
  for (const file of assetPaths(catalog))
    assetSha256[file] = sha256(await readFile(path.join(projectRoot, 'public', file)))
  const bytes = serialize(catalog)
  const manifest = {
    ...sourceLock,
    inputSha256,
    snapshotSha256: sha256(await readFile(path.join(dataDirectory, 'snapshot.json'))),
    visualsSha256: sha256(bytes),
    assetSha256,
    ahaCost: { ...override, evidenceTitle: chineseName(input, quest.QuestTitle) },
    notes: [
      'Costs use source Rarity and shop prices. The seven-cost Aha is a reviewed game-rule override.',
      'Explicit Front/Back and reviewed omitted FrontBackType map to front/back/both for presentation.',
      'Trailblazer AvatarID 8009 retains the reviewed Stelle portrait 8008.',
      'User-provided S2 trait and emblem assets use TraitID and EquipmentID respectively.',
    ],
  }
  await writeFile(path.join(dataDirectory, 'visuals.json'), bytes)
  await writeFile(path.join(dataDirectory, 'visuals-manifest.json'), serialize(manifest))
  console.log('Generated S2 visuals:', Object.keys(catalog.costs).length)
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href)
  main().catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : String(error))
    process.exitCode = 2
  })
