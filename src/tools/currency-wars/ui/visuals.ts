import type { LineupMember, MemberEvaluation, RoleForm, Snapshot } from '../types'
import { AHA_ROLE_ID } from '../rules'
import { record } from '../validation'

export type RoleCost = 1 | 2 | 3 | 4 | 5 | 7
export type RolePosition = 'front' | 'back' | 'both'
export interface VisualCatalog {
  schemaVersion: 2
  costs: Record<string, RoleCost>
  portraits: Record<string, string>
  emblems: Record<string, string>
  traits: Record<string, string>
  positions: Record<string, RolePosition>
}

export type VisualMember = ReturnType<ReturnType<typeof createVisuals>['member']>

export function rolePortraitPath(avatarId: number): string {
  const portraitId = avatarId === 8009 ? 8010 : avatarId
  return `game-assets/character/${portraitId}.webp`
}

export function sortVisualMembers(members: VisualMember[]): VisualMember[] {
  return [...members].sort(
    (a, b) => b.cost - a.cost || (a.role.id < b.role.id ? -1 : a.role.id > b.role.id ? 1 : 0),
  )
}

export function assetUrl(path: string | undefined, base: string): string | undefined {
  if (
    !path ||
    !/^game-assets\/(character|emblem-s2|currency-war-traits-s2|currency-war-equipments)\/[0-9]+\.webp$/.test(
      path,
    )
  )
    return undefined
  return base.replace(/\/?$/, '/') + path
}

export function createVisuals(snapshot: Snapshot, catalog: VisualCatalog, base = '/') {
  const roles = new Map(snapshot.roles.map((role) => [role.id, role]))
  const emblems = new Map(snapshot.emblems.map((emblem) => [emblem.id, emblem]))
  const traits = new Map(snapshot.traits.map((trait) => [trait.id, trait]))
  function member(member: LineupMember, evaluated: MemberEvaluation) {
    const role = roles.get(member.formId)!
    return {
      role,
      cost: catalog.costs[role.id],
      position: catalog.positions[role.id],
      portraitUrl: assetUrl(catalog.portraits[String(role.avatarId)], base),
      slots: Array.from({ length: 3 }, (_, index) => {
        const emblem = emblems.get(member.emblemIds[index]!)
        return (
          emblem && {
            ...emblem,
            traitName: traits.get(emblem.traitId)!.name,
            url: assetUrl(catalog.emblems[String(emblem.id)], base),
          }
        )
      }),
      finalTraits: [...evaluated.finalTraits].sort((a, b) => a - b).map((id) => traits.get(id)!),
      selectedClass:
        evaluated.selectedClassTraitId === undefined
          ? undefined
          : traits.get(evaluated.selectedClassTraitId),
      ahaGranted: evaluated.ahaGrantedTraits.map((id) => traits.get(id)!),
      grantsTeamTraits: evaluated.grantsTeamTraits,
    }
  }
  return {
    member,
    role: (id: string): RoleForm | undefined => roles.get(id),
    portrait: (id: string) => assetUrl(catalog.portraits[String(roles.get(id)?.avatarId)], base),
    trait: (id: number) => traits.get(id)!,
    traitUrl: (id: number) => assetUrl(catalog.traits[String(id)], base),
  }
}

export function assertVisualCatalog(
  value: unknown,
  snapshot: Snapshot,
): asserts value is VisualCatalog {
  if (!record(value) || value.schemaVersion !== 2)
    throw new Error('Invalid currency-wars visual catalog')
  const { costs, portraits, emblems, traits, positions } = value
  if (
    !record(costs) ||
    !record(portraits) ||
    !record(emblems) ||
    !record(traits) ||
    !record(positions) ||
    Object.keys(costs).length !== snapshot.roles.length ||
    Object.keys(positions).length !== snapshot.roles.length ||
    Object.keys(portraits).length !== new Set(snapshot.roles.map((role) => role.avatarId)).size ||
    Object.keys(traits).length !== snapshot.traits.length ||
    Object.keys(emblems).length !== snapshot.emblems.length
  )
    throw new Error('Invalid visual catalog coverage')
  for (const role of snapshot.roles) {
    const cost = costs[role.id]
    if (
      typeof cost !== 'number' ||
      !(role.roleId === AHA_ROLE_ID ? cost === 7 : [1, 2, 3, 4, 5].includes(cost)) ||
      portraits[String(role.avatarId)] !== rolePortraitPath(role.avatarId) ||
      !['front', 'back', 'both'].includes(String(positions[role.id]))
    )
      throw new Error('Missing or invalid role visual: ' + role.id)
  }
  for (const emblem of snapshot.emblems)
    if (emblems[String(emblem.id)] !== `game-assets/emblem-s2/${emblem.id}.webp`)
      throw new Error('Missing or invalid emblem visual: ' + emblem.id)
  for (const trait of snapshot.traits)
    if (traits[String(trait.id)] !== `game-assets/currency-war-traits-s2/${trait.id}.webp`)
      throw new Error('Missing or invalid trait visual: ' + trait.id)
}
