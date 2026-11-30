export type TraitType = 'camp' | 'class' | 'unique'
export type ActivationType = 'GreaterEqualThan' | 'Equal'

export interface Trait {
  id: number
  name: string
  type: TraitType
  activationType: ActivationType
  thresholds: number[]
}

export interface RoleForm {
  id: string
  roleId: number
  avatarId: number
  identityId: number
  name: string
  innateTraits: number[]
}

export interface Emblem {
  id: number
  name: string
  traitId: number
}

export interface Snapshot {
  schemaVersion: 2
  traits: Trait[]
  roles: RoleForm[]
  emblems: Emblem[]
}

export interface Task {
  id: string
  traitId: number
  requiredCount: number
  requiredMemberStars?: 3
}

export type OptimizationObjective = 'min-roles' | 'min-emblems'

export interface OptimizationRequest {
  objective: OptimizationObjective
  slots: number
  emblemBudget: number
  timeLimitSeconds: number
  tasks: Task[]
}

export interface LineupMember {
  formId: string
  emblemIds: number[]
  selectedClassTraitId?: number
}

export interface Lineup {
  members: LineupMember[]
}

export interface MemberEvaluation {
  formId: string
  innateTraits: number[]
  emblemTraits: number[]
  selectedClassTraitId?: number
  ahaGrantedTraits: number[]
  grantsTeamTraits: boolean
  finalTraits: number[]
}

export interface TraitEvaluation {
  traitId: number
  count: number
  activeThreshold: number | null
  contributors: string[]
}

export interface TaskEvaluation extends Task {
  actualCount: number
  completed: boolean
}

export interface Evaluation {
  valid: boolean
  errors: string[]
  warnings: 'dhil-summon-unmodeled'[]
  members: MemberEvaluation[]
  traits: TraitEvaluation[]
  tasks: TaskEvaluation[]
  emblemCount: number
  completedCount: number
  objective: number
}

export type OptimizationStatus =
  'optimal' | 'feasible' | 'no-result' | 'infeasible' | 'error' | 'empty'

export interface OptimizationResult {
  request: OptimizationRequest
  status: OptimizationStatus
  solverStatus?: string
  elapsedSeconds: number
  message?: string
  lineup?: Lineup
  evaluation?: Evaluation
  objectiveBound?: number
  gap?: number
}
