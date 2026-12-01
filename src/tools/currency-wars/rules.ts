import type { Task, Trait } from './types'

export const DHIL_ROLE_ID = 121302
export const AHA_ROLE_ID = 151132
export const DHIL_CLASS_TRAITS: readonly number[] = [200602, 201002, 200402, 200802]
export const AHA_GRANTED_TRAITS: readonly number[] = [100302, 200702]
export const ASTROPOLIS_TRAIT_ID = 100602

export const DEFAULT_SLOTS = 13
export const MIN_EMBLEM_BUDGET = 12
export const MAX_EMBLEM_BUDGET = 39
export const WEB_TIME_LIMIT = 60
export const CLI_TIME_LIMIT = 30

export function isExactTask(task: Task, trait: Trait): boolean {
  return task.requiredMemberStars === undefined && trait.activationType === 'Equal'
}
