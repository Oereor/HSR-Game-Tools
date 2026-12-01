import {
  AHA_GRANTED_TRAITS,
  AHA_ROLE_ID,
  ASTROPOLIS_TRAIT_ID,
  DEFAULT_SLOTS,
  DHIL_CLASS_TRAITS,
  DHIL_ROLE_ID,
  MIN_EMBLEM_BUDGET,
  isExactTask,
} from './rules'
import type { OptimizationRequest, Snapshot, Task, TraitType } from './types'

export const record = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)
export const positiveInteger = (value: unknown): value is number =>
  typeof value === 'number' && Number.isSafeInteger(value) && value > 0

function requireValue(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message)
}

export function assertSnapshot(value: unknown): asserts value is Snapshot {
  requireValue(record(value) && value.schemaVersion === 2, 'Invalid snapshot version')
  requireValue(Array.isArray(value.traits), 'Invalid traits')
  const traitTypes = new Map<number, TraitType>()
  for (const trait of value.traits) {
    requireValue(record(trait) && positiveInteger(trait.id), 'Invalid trait ID')
    requireValue(!traitTypes.has(trait.id), 'Duplicate trait ID: ' + trait.id)
    requireValue(typeof trait.name === 'string' && trait.name.trim(), 'Missing trait name')
    requireValue(
      trait.type === 'camp' || trait.type === 'class' || trait.type === 'unique',
      'Unknown trait type',
    )
    requireValue(
      trait.activationType === 'GreaterEqualThan' || trait.activationType === 'Equal',
      'Unknown trait activation type: ' + trait.id,
    )
    requireValue(
      Array.isArray(trait.thresholds) &&
        trait.thresholds.every(positiveInteger) &&
        trait.thresholds.length > 0 &&
        trait.thresholds.every((n, i, a) => i === 0 || n > a[i - 1]),
      'Invalid activation thresholds: ' + trait.id,
    )
    traitTypes.set(trait.id, trait.type)
  }
  requireValue(Array.isArray(value.roles), 'Invalid roles')
  const forms = new Set<string>()
  const roleIds = new Set<number>()
  for (const role of value.roles) {
    requireValue(record(role) && typeof role.id === 'string' && role.id.trim(), 'Invalid form ID')
    requireValue(!forms.has(role.id), 'Duplicate form: ' + role.id)
    forms.add(role.id)
    requireValue(
      positiveInteger(role.roleId) &&
        positiveInteger(role.avatarId) &&
        positiveInteger(role.identityId),
      'Invalid role identity',
    )
    requireValue(!roleIds.has(role.roleId), 'Duplicate source RoleID: ' + role.roleId)
    roleIds.add(role.roleId)
    requireValue(typeof role.name === 'string' && role.name.trim(), 'Missing role name')
    const innate = role.innateTraits
    requireValue(
      Array.isArray(innate) &&
        innate.every((id) => positiveInteger(id) && traitTypes.has(id)) &&
        new Set(innate).size === innate.length,
      'Invalid innate traits: ' + role.id,
    )
    if (role.roleId === DHIL_ROLE_ID)
      requireValue(
        DHIL_CLASS_TRAITS.every((id) => traitTypes.get(id) === 'class' && !innate.includes(id)),
        'Invalid Imbibitor Lunae class options',
      )
    if (role.roleId === AHA_ROLE_ID)
      requireValue(
        AHA_GRANTED_TRAITS.every((id) => traitTypes.has(id)),
        'Invalid Aha grant traits',
      )
  }
  requireValue(Array.isArray(value.emblems), 'Invalid emblems')
  const equipment = new Set<number>()
  const emblemTraits = new Set<number>()
  for (const emblem of value.emblems) {
    requireValue(record(emblem) && positiveInteger(emblem.id), 'Invalid emblem ID')
    requireValue(!equipment.has(emblem.id), 'Duplicate emblem ID: ' + emblem.id)
    equipment.add(emblem.id)
    requireValue(typeof emblem.name === 'string' && emblem.name.trim(), 'Missing emblem name')
    requireValue(
      positiveInteger(emblem.traitId) &&
        traitTypes.has(emblem.traitId) &&
        traitTypes.get(emblem.traitId) !== 'unique' &&
        !emblemTraits.has(emblem.traitId),
      'Emblem references unknown, unique or already equipped trait',
    )
    emblemTraits.add(emblem.traitId)
  }
}

export function parseTasks(value: unknown, snapshot: Snapshot): Task[] {
  requireValue(Array.isArray(value), 'Tasks must be an array')
  const ids = new Set<string>()
  const traits = new Map(snapshot.traits.map((trait) => [trait.id, trait]))
  return value.map((task: unknown) => {
    requireValue(record(task), 'Invalid task')
    requireValue(
      Object.keys(task).every((k) =>
        ['id', 'traitId', 'requiredCount', 'requiredMemberStars'].includes(k),
      ),
      'Unknown task field',
    )
    requireValue(
      typeof task.id === 'string' && task.id.trim() === task.id && task.id,
      'Invalid task ID',
    )
    requireValue(!ids.has(task.id), 'Duplicate task ID: ' + task.id)
    ids.add(task.id)
    requireValue(positiveInteger(task.traitId), 'Invalid task trait ID')
    const trait = traits.get(task.traitId)
    requireValue(trait, 'Unknown task trait ID: ' + task.traitId)
    requireValue(
      positiveInteger(task.requiredCount),
      'Task requiredCount must be a positive integer',
    )
    const stars = task.requiredMemberStars
    requireValue(
      stars === undefined || (stars === 3 && task.traitId === ASTROPOLIS_TRAIT_ID),
      'Unsupported task member-star requirement',
    )
    const parsed: Task = {
      id: task.id,
      traitId: task.traitId,
      requiredCount: task.requiredCount,
      ...(stars !== undefined && { requiredMemberStars: stars }),
    }
    requireValue(
      !isExactTask(parsed, trait) || trait.thresholds.includes(parsed.requiredCount),
      'Exact task must reference an activation threshold',
    )
    return parsed
  })
}

export function validateRequest(
  snapshot: Snapshot,
  request: OptimizationRequest,
  publicMode = false,
) {
  assertSnapshot(snapshot)
  requireValue(
    request.objective === 'min-roles' || request.objective === 'min-emblems',
    'Invalid optimization objective',
  )
  requireValue(positiveInteger(request.slots), 'Slots must be a positive integer')
  requireValue(
    Number.isSafeInteger(request.emblemBudget) && request.emblemBudget >= 0,
    'Emblem budget must be a nonnegative safe integer',
  )
  requireValue(
    Number.isFinite(request.timeLimitSeconds) && request.timeLimitSeconds > 0,
    'Time limit must be positive and finite',
  )
  requireValue(Number.isSafeInteger(3 * request.slots + 1), 'Slots exceed safe model bounds')
  if (publicMode) {
    requireValue(request.slots <= DEFAULT_SLOTS, 'User slots must be between 1 and 13')
    requireValue(
      request.emblemBudget >= MIN_EMBLEM_BUDGET,
      'User emblem budget must be at least 12',
    )
  }
  parseTasks(request.tasks, snapshot)
  requireValue(
    Number.isSafeInteger((3 * request.slots + 1) * request.tasks.length),
    'Objective exceeds safe model bounds',
  )
}
