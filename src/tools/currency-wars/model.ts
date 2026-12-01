import type { OptimizationRequest, RoleForm, Snapshot } from './types'
import {
  AHA_GRANTED_TRAITS,
  AHA_ROLE_ID,
  DHIL_CLASS_TRAITS,
  DHIL_ROLE_ID,
  isExactTask,
} from './rules'
import { completionWeight } from './objective'
import { validateRequest } from './validation'

type Expression = Map<string, number>
export interface BuiltModel {
  lp: string
  roleColumns: Map<string, string>
  emblemColumns: Map<string, Map<number, string>>
  classChoiceColumns: Map<string, Map<number, string>>
  countExpressions: Map<number, Expression>
  taskColumns: Map<string, string>
  columnNames: string[]
  rowCount: number
  constraints: { expression: Expression; relation: '<=' | '>=' | '='; rhs: number }[]
}

/** Build CPLEX LP text using generated column names, never user-controlled identifiers. */
export function buildModel(snapshot: Snapshot, request: OptimizationRequest): BuiltModel {
  validateRequest(snapshot, request)
  const columns: string[] = []
  const rows: string[] = []
  const constraints: BuiltModel['constraints'] = []
  const variable = () => {
    const name = 'v' + columns.length
    columns.push(name)
    return name
  }
  const expression = (...terms: [string, number][]): Expression => new Map(terms)
  function sum(...terms: (Expression | [Expression, number])[]): Expression {
    const result: Expression = new Map()
    for (const term of terms) {
      const [e, multiplier] = Array.isArray(term) ? term : [term, 1]
      for (const [name, coefficient] of e) {
        const value = (result.get(name) ?? 0) + coefficient * multiplier
        if (value) result.set(name, value)
        else result.delete(name)
      }
    }
    return result
  }
  function format(e: Expression) {
    return [...e].map(([name, c]) => `${c < 0 ? '-' : '+'} ${Math.abs(c)} ${name}`).join(' ') || '0'
  }
  function constrain(e: Expression, relation: '<=' | '>=' | '=', rhs: number) {
    // Avoid constant-only rows; detect a contradictory constant rather than emitting a bad LP.
    if (!e.size) {
      if (
        (relation === '<=' && 0 <= rhs) ||
        (relation === '>=' && 0 >= rhs) ||
        (relation === '=' && rhs === 0)
      )
        return
      throw new Error('Contradictory constant constraint')
    }
    constraints.push({ expression: e, relation, rhs })
    rows.push(` r${rows.length}: ${format(e)} ${relation} ${rhs}`)
  }

  const roles = snapshot.roles
  const roleColumns = new Map(roles.map((role) => [role.id, variable()]))
  const selected = (role: RoleForm) => expression([roleColumns.get(role.id)!, 1])
  const emblemColumns = new Map<string, Map<number, string>>()
  const classChoiceColumns = new Map<string, Map<number, string>>()
  const contributions = new Map(snapshot.traits.map((trait) => [trait.id, [] as Expression[]]))
  const addContribution = (traitId: number, term: Expression) =>
    contributions.get(traitId)!.push(term)
  const allEmblems: Expression[] = []
  const objectiveTerms: Expression[] = []
  const aha = roles.find((role) => role.roleId === AHA_ROLE_ID)
  const ahaSelected = aha && selected(aha)

  constrain(sum(...roles.map(selected)), '<=', request.slots)
  const identities = new Map<number, Expression[]>()
  for (const role of roles) {
    const members = identities.get(role.identityId) ?? []
    members.push(selected(role))
    identities.set(role.identityId, members)
  }
  for (const members of identities.values())
    if (members.length > 1) constrain(sum(...members), '<=', 1)

  for (const role of roles) {
    const x = selected(role)
    if (request.objective === 'min-roles') objectiveTerms.push(sum([x, -1]))
    for (const traitId of role.innateTraits) addContribution(traitId, x)

    const choices = new Map<number, string>()
    if (role.roleId === DHIL_ROLE_ID) {
      for (const traitId of DHIL_CLASS_TRAITS) {
        const column = variable()
        choices.set(traitId, column)
        addContribution(traitId, expression([column, 1]))
      }
      constrain(
        sum(...[...choices.values()].map((column) => expression([column, 1])), [x, -1]),
        '=',
        0,
      )
      classChoiceColumns.set(role.id, choices)
    }

    if (ahaSelected) {
      const grants = AHA_GRANTED_TRAITS.filter((traitId) => !role.innateTraits.includes(traitId))
      if (grants.length) {
        // A single conjunction serves both grants. Aha already implies its own presence.
        const grant = role === aha ? x : expression([variable(), 1])
        if (role !== aha) {
          constrain(sum(grant, [x, -1]), '<=', 0)
          constrain(sum(grant, [ahaSelected, -1]), '<=', 0)
          constrain(sum(grant, [x, -1], [ahaSelected, -1]), '>=', -1)
        }
        for (const traitId of grants) addContribution(traitId, grant)
      }
    }

    const emblems = new Map<number, string>()
    const equipped: Expression[] = []
    if (request.emblemBudget > 0)
      for (const emblem of snapshot.emblems) {
        if (role.innateTraits.includes(emblem.traitId)) continue
        if (role === aha && AHA_GRANTED_TRAITS.includes(emblem.traitId)) continue
        const column = variable()
        const y = expression([column, 1])
        emblems.set(emblem.id, column)
        equipped.push(y)
        allEmblems.push(y)
        if (request.objective === 'min-emblems') objectiveTerms.push(sum([y, -1]))
        addContribution(emblem.traitId, y)
        const choice = choices.get(emblem.traitId)
        if (choice !== undefined) constrain(sum(y, expression([choice, 1]), [x, -1]), '<=', 0)
        else constrain(sum(y, [x, -1]), '<=', 0)
        if (ahaSelected && AHA_GRANTED_TRAITS.includes(emblem.traitId))
          constrain(sum(y, ahaSelected), '<=', 1)
      }
    if (equipped.length > 3) constrain(sum(...equipped, [x, -3]), '<=', 0)
    emblemColumns.set(role.id, emblems)
  }
  constrain(sum(...allEmblems), '<=', Math.min(request.emblemBudget, 3 * request.slots))

  const countExpressions = new Map([...contributions].map(([id, terms]) => [id, sum(...terms)]))
  const traits = new Map(snapshot.traits.map((trait) => [trait.id, trait]))
  const taskColumns = new Map<string, string>()
  const upper = Math.min(request.slots, identities.size)
  for (const task of request.tasks) {
    const name = variable()
    taskColumns.set(task.id, name)
    const complete = expression([name, 1])
    objectiveTerms.push(expression([name, completionWeight(request)]))
    const target = task.requiredCount
    if (target > upper) {
      constrain(complete, '=', 0)
      continue
    }
    const count = countExpressions.get(task.traitId)!
    if (isExactTask(task, traits.get(task.traitId)!) && target < upper) {
      // One of below, equal or above is true, including for a time-limited incumbent.
      const below = expression([variable(), 1])
      const above = expression([variable(), 1])
      constrain(sum(below, complete, above), '=', 1)
      constrain(sum(count, [complete, -target], [above, -(target + 1)]), '>=', 0)
      constrain(sum(count, [below, 1 - target], [complete, -target], [above, -upper]), '<=', 0)
    } else {
      constrain(sum(count, [complete, -target]), '>=', 0)
      constrain(sum(count, [complete, -(upper - target + 1)]), '<=', target - 1)
    }
  }
  const lp = `Maximize\n obj: ${format(sum(...objectiveTerms))}\nSubject To\n${rows.join('\n')}\nBinary\n ${columns.join(' ')}\nEnd\n`
  return {
    lp,
    roleColumns,
    emblemColumns,
    classChoiceColumns,
    countExpressions,
    taskColumns,
    columnNames: columns,
    rowCount: rows.length,
    constraints,
  }
}
