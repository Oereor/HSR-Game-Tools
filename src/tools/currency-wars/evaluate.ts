import { completionWeight } from './objective'
import type { Evaluation, Lineup, MemberEvaluation, OptimizationRequest, Snapshot } from './types'
import { validateRequest } from './validation'
import {
  AHA_GRANTED_TRAITS,
  AHA_ROLE_ID,
  DHIL_CLASS_TRAITS,
  DHIL_ROLE_ID,
  isExactTask,
} from './rules'

/** Independent evaluation. The lineup is the only input from the solver. */
export function evaluateLineup(
  snapshot: Snapshot,
  request: OptimizationRequest,
  lineup: Lineup,
): Evaluation {
  validateRequest(snapshot, request)
  const errors: string[] = []
  const warnings: Evaluation['warnings'] = []
  const roles = new Map(snapshot.roles.map((role) => [role.id, role]))
  const emblems = new Map(snapshot.emblems.map((emblem) => [emblem.id, emblem]))
  const traitDefinitions = new Map(snapshot.traits.map((trait) => [trait.id, trait]))
  const identities = new Set<number>()
  const evaluated = new Map<string, MemberEvaluation>()
  const ahaPresent = lineup.members.some(({ formId }) => roles.get(formId)?.roleId === AHA_ROLE_ID)
  let emblemCount = 0
  if (lineup.members.length > request.slots) errors.push('Too many roles')

  for (const member of lineup.members) {
    const role = roles.get(member.formId)
    if (!role) {
      errors.push('Unknown role form: ' + member.formId)
      continue
    }
    if (identities.has(role.identityId)) errors.push('Duplicate role identity: ' + role.identityId)
    identities.add(role.identityId)

    const finalTraits = new Set(role.innateTraits)
    const ahaGrantedTraits = ahaPresent
      ? AHA_GRANTED_TRAITS.filter((traitId) => !finalTraits.has(traitId))
      : []
    for (const traitId of ahaGrantedTraits) finalTraits.add(traitId)

    const choice = member.selectedClassTraitId
    if (role.roleId === DHIL_ROLE_ID) {
      if (choice === undefined || !DHIL_CLASS_TRAITS.includes(choice))
        errors.push('Invalid or missing Imbibitor Lunae class choice')
      else finalTraits.add(choice)
      if (!warnings.length) warnings.push('dhil-summon-unmodeled')
    } else if (choice !== undefined) {
      errors.push('Unexpected class choice on role: ' + role.id)
    }

    if (member.emblemIds.length > 3) errors.push('Too many emblems on role: ' + role.id)
    emblemCount += member.emblemIds.length
    const seenEmblems = new Set<number>()
    const emblemTraits: number[] = []
    for (const emblemId of member.emblemIds) {
      if (seenEmblems.has(emblemId)) errors.push('Duplicate emblem on role: ' + role.id)
      seenEmblems.add(emblemId)
      const emblem = emblems.get(emblemId)
      if (!emblem) {
        errors.push('Unknown emblem: ' + emblemId)
        continue
      }
      if (finalTraits.has(emblem.traitId)) {
        errors.push('Emblem trait conflict on role: ' + role.id)
        continue
      }
      finalTraits.add(emblem.traitId)
      emblemTraits.push(emblem.traitId)
    }

    evaluated.set(role.id, {
      formId: role.id,
      innateTraits: [...role.innateTraits],
      emblemTraits,
      ...(choice !== undefined && { selectedClassTraitId: choice }),
      ahaGrantedTraits,
      grantsTeamTraits: role.roleId === AHA_ROLE_ID,
      finalTraits: [...finalTraits],
    })
  }
  if (emblemCount > request.emblemBudget) errors.push('Global emblem budget exceeded')

  const members = [...evaluated.values()]
  const traits = snapshot.traits.map((trait) => {
    const contributors = members
      .filter((member) => member.finalTraits.includes(trait.id))
      .map((member) => member.formId)
    const count = contributors.length
    const activeThreshold =
      trait.activationType === 'Equal'
        ? trait.thresholds.find((tier) => tier === count)
        : trait.thresholds.filter((tier) => tier <= count).at(-1)
    return { traitId: trait.id, count, activeThreshold: activeThreshold ?? null, contributors }
  })
  const counts = new Map(traits.map((trait) => [trait.traitId, trait.count]))
  const tasks = request.tasks.map((task) => {
    const actualCount = counts.get(task.traitId)!
    const completed = isExactTask(task, traitDefinitions.get(task.traitId)!)
      ? actualCount === task.requiredCount
      : actualCount >= task.requiredCount
    return { ...task, actualCount, completed }
  })
  const completedCount = tasks.filter((task) => task.completed).length
  return {
    valid: errors.length === 0,
    errors,
    warnings,
    members,
    traits,
    tasks,
    emblemCount,
    completedCount,
    objective:
      completionWeight(request) * completedCount -
      (request.objective === 'min-roles' ? lineup.members.length : emblemCount),
  }
}
