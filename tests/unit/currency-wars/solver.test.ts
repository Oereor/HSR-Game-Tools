import { describe, expect, it } from 'vitest'
import { buildModel } from '../../../src/tools/currency-wars/model'
import { evaluateLineup } from '../../../src/tools/currency-wars/evaluate'
import {
  highsSolver,
  solveCurrencyWars,
  type Solver,
  type SolverOutcome,
} from '../../../src/tools/currency-wars/solve'
import type {
  LineupMember,
  OptimizationRequest,
  Snapshot,
} from '../../../src/tools/currency-wars/types'
import { emblem, request, role, task, toy } from './helpers'

const choices = [200602, 201002, 200402, 200802]
const grants = [100302, 200702]
const dhil = role(121302, [100502, 300102])
const aha = role(151132, [200702, 300602])

// The oracle enumerates choices and computes member sets without model or evaluator functions.
function inspect(snapshot: Snapshot, input: OptimizationRequest, members: LineupMember[]) {
  const ahaPresent = members.some((member) => member.formId === '151132')
  const counts = snapshot.traits.map((trait) => {
    const count = members.filter((member) => {
      const role = snapshot.roles.find((entry) => entry.id === member.formId)!
      return (
        role.innateTraits.includes(trait.id) ||
        member.selectedClassTraitId === trait.id ||
        (ahaPresent && grants.includes(trait.id)) ||
        member.emblemIds.includes(emblem(trait.id))
      )
    }).length
    const tiers = trait.thresholds.filter((tier) =>
      trait.activationType === 'Equal' ? tier === count : tier <= count,
    )
    return { traitId: trait.id, count, activeThreshold: tiers.at(-1) ?? null }
  })
  const completed = input.tasks.filter((goal) => {
    const { count, activeThreshold } = counts.find(({ traitId }) => traitId === goal.traitId)!
    return goal.traitId === 101102 && !goal.requiredMemberStars
      ? activeThreshold === goal.requiredCount
      : count >= goal.requiredCount
  }).length
  const spent = members.reduce((total, member) => total + member.emblemIds.length, 0)
  return { counts, completed, cost: input.objective === 'min-roles' ? members.length : spent }
}

function oracle(snapshot: Snapshot, input: OptimizationRequest) {
  let best = { completed: -1, cost: Infinity }
  function visit(
    index: number,
    members: LineupMember[],
    identities: Set<number>,
    remaining: number,
  ) {
    if (index === snapshot.roles.length) {
      if (
        members.some((member) => member.formId === '151132') &&
        members.some((member) =>
          member.emblemIds.some((id) => grants.some((trait) => emblem(trait) === id)),
        )
      )
        return
      const { completed, cost } = inspect(snapshot, input, members)
      if (completed > best.completed || (completed === best.completed && cost < best.cost))
        best = { completed, cost }
      return
    }
    const employee = snapshot.roles[index]!
    visit(index + 1, members, identities, remaining)
    if (members.length === input.slots || identities.has(employee.identityId)) return
    const available = snapshot.emblems.filter(
      (item) => !employee.innateTraits.includes(item.traitId),
    )
    for (const selectedClassTraitId of employee.roleId === 121302 ? choices : [undefined]) {
      for (let mask = 0; mask < 2 ** available.length; mask++) {
        const selected = available.filter((_, bit) => (mask & (1 << bit)) !== 0)
        if (
          selected.length > Math.min(3, remaining) ||
          selected.some((item) => item.traitId === selectedClassTraitId)
        )
          continue
        const member = {
          formId: employee.id,
          emblemIds: selected.map((item) => item.id),
          ...(selectedClassTraitId !== undefined && { selectedClassTraitId }),
        }
        visit(
          index + 1,
          [...members, member],
          new Set([...identities, employee.identityId]),
          remaining - selected.length,
        )
      }
    }
  }
  visit(0, [], new Set(), input.emblemBudget)
  return best
}

describe('real HiGHS model', () => {
  it.each(['min-roles', 'min-emblems'] as const)(
    'matches an exhaustive S2 oracle for %s',
    async (objective) => {
      const snapshot = toy(
        [
          dhil,
          aha,
          role(1, [100302, 101102, 100602]),
          role(2, [101102, 200702]),
          role(3, [100602], { identityId: 1 }),
        ],
        [100602, 200402, 100302],
      )
      for (const [slots, emblemBudget] of [
        [2, 0],
        [3, 1],
        [4, 2],
      ] as const) {
        const input = request(
          [
            task(100302, 3),
            task(200702, 3),
            task(200402, 2),
            task(101102, 1),
            { ...task(100602, 3), requiredMemberStars: 3 },
          ],
          { objective, slots, emblemBudget },
        )
        const result = await solveCurrencyWars(snapshot, input)
        expect(result.status, result.message).toBe('optimal')
        const { lineup, evaluation } = result
        const { completed, cost, counts } = inspect(snapshot, input, lineup!.members)
        expect({ completed, cost }).toEqual(oracle(snapshot, input))
        expect(evaluation!.completedCount).toBe(completed)
        expect(
          evaluation!.traits.map(({ traitId, count, activeThreshold }) => ({
            traitId,
            count,
            activeThreshold,
          })),
        ).toEqual(counts)
        expect(evaluateLineup(snapshot, input, lineup!)).toEqual(evaluation)
      }
    },
  )

  it.each(choices)(
    'selects and decodes each of the four Imbibitor Lunae classes (%i)',
    async (id) => {
      const snapshot = toy([dhil], [id])
      const result = await solveCurrencyWars(
        snapshot,
        request([task(id, 1)], { objective: 'min-emblems', slots: 1 }),
      )
      expect(result.status, result.message).toBe('optimal')
      expect(result.lineup?.members).toEqual([
        { formId: dhil.id, emblemIds: [], selectedClassTraitId: id },
      ])
      expect(result.evaluation?.completedCount).toBe(1)
    },
  )

  it('chooses Aha when it improves completion and omits Aha when a smaller team reaches the goal', async () => {
    const snapshot = toy([aha, dhil, role(1, [100302]), role(2, [100602])])
    const both = request([task(100302, 4), task(200702, 4), task(200802, 1)], { slots: 4 })
    const result = await solveCurrencyWars(snapshot, both)
    expect(result.status, result.message).toBe('optimal')
    expect(result.lineup?.members).toHaveLength(4)
    expect(result.evaluation?.completedCount).toBe(3)
    expect(result.evaluation?.members.find((member) => member.formId === dhil.id)).toMatchObject({
      selectedClassTraitId: 200802,
      ahaGrantedTraits: [100302, 200702],
    })
    const smaller = await solveCurrencyWars(snapshot, request([task(100602, 1)]))
    expect(smaller.lineup?.members.map((member) => member.formId)).toEqual(['2'])
  })

  it('permits the two grant emblems in a solve without Aha', async () => {
    const snapshot = toy([role(1, [])], grants)
    const input = request(
      grants.map((id) => task(id, 1)),
      {
        slots: 1,
        emblemBudget: 2,
        objective: 'min-emblems',
      },
    )
    const result = await solveCurrencyWars(snapshot, input)
    expect(result.status, result.message).toBe('optimal')
    expect(result.evaluation).toMatchObject({ completedCount: 2, emblemCount: 2 })
    expect(result.lineup?.members[0]?.emblemIds).toEqual(grants.map(emblem))
  })

  it('distinguishes an exact four-person task from overflow in a forced five-person selection', async () => {
    const snapshot = toy(
      Array.from({ length: 5 }, (_, index) => role(index + 1, [101102, 100502, 200402])),
    )
    const input = request([task(101102, 4), task(100502, 5), task(200402, 5)], {
      slots: 5,
      emblemBudget: 0,
    })
    const result = await solveCurrencyWars(snapshot, input)
    expect(result.status, result.message).toBe('optimal')
    expect(result.evaluation?.tasks[0]).toMatchObject({ actualCount: 5, completed: false })
    expect(
      result.evaluation?.traits.find((trait) => trait.traitId === 101102)?.activeThreshold,
    ).toBeNull()
  })

  it('fits exactly 13 employees and 39 emblems and enforces a budget one below that', async () => {
    const ids = [100102, 100202, 100502]
    const snapshot = toy(
      Array.from({ length: 13 }, (_, index) => role(index + 1, [])),
      ids,
    )
    const input = request(
      ids.map((id) => task(id, 13)),
      { slots: 13, emblemBudget: 39 },
    )
    const full = await solveCurrencyWars(snapshot, input)
    expect(full.status, full.message).toBe('optimal')
    expect(full.evaluation).toMatchObject({ completedCount: 3, emblemCount: 39 })
    expect(full.lineup?.members.every((member) => new Set(member.emblemIds).size === 3)).toBe(true)
    const reduced = await solveCurrencyWars(snapshot, { ...input, emblemBudget: 38 })
    expect(reduced.status, reduced.message).toBe('optimal')
    expect(reduced.evaluation?.completedCount).toBe(2)
  })

  it('returns empty without initializing a solver and handles an empty roster', async () => {
    const unused: Solver = async () => {
      throw new Error('must not run')
    }
    expect((await solveCurrencyWars(toy(), request(), unused)).status).toBe('empty')
    const result = await solveCurrencyWars(toy(), request([task(200702, 1)]))
    expect(result.status, result.message).toBe('optimal')
    expect(result.lineup?.members).toEqual([])
  })
})

describe('termination and verification', () => {
  const snapshot = toy([role(1, [200702]), role(2, [200702])], [200802])
  const input = request([task(200702, 2)])
  const outcome = (extra: Partial<SolverOutcome>): SolverOutcome => ({
    status: 'limited',
    solverStatus: 'timeLimit',
    feasible: false,
    values: {},
    objective: NaN,
    ...extra,
  })

  it('preserves a verified limited incumbent without claiming optimality', async () => {
    const limited: Solver = async (model, limit) => ({
      ...(await highsSolver(model, limit)),
      status: 'limited',
      solverStatus: 'timeLimit',
    })
    const result = await solveCurrencyWars(snapshot, input, limited)
    expect(result.status).toBe('feasible')
    expect(result.evaluation!.completedCount).toBe(1)
  })

  it.each([
    [outcome({}), 'no-result'],
    [outcome({ status: 'infeasible', solverStatus: 'infeasible' }), 'infeasible'],
    [outcome({ status: 'error', solverStatus: 'modelError' }), 'error'],
    [outcome({ status: 'optimal' }), 'error'],
  ] as const)('maps solver status without using unavailable buffers', async (fake, status) => {
    const result = await solveCurrencyWars(snapshot, input, async () => fake)
    expect(result.status).toBe(status)
    expect(result.lineup).toBeUndefined()
  })

  it('handles a real zero-time solve without assuming an incumbent exists', async () => {
    const result = await highsSolver(buildModel(snapshot, input), 0)
    // Presolve can prove a trivial model optimal even with zero search time.
    if (result.feasible) {
      expect(result.status).toBe('optimal')
      expect(Number.isFinite(result.objective)).toBe(true)
    } else {
      expect(result.solverStatus).toBe('timeLimit')
      expect(result.values).toEqual({})
    }
  })

  it('rejects missing, fractional, invalid objective and false task columns', async () => {
    for (const defect of ['missing', 'fractional', 'objective', 'task']) {
      const corrupt: Solver = async (built, limit) => {
        const solved = await highsSolver(built, limit)
        if (defect === 'missing') delete solved.values[built.columnNames[0]!]
        if (defect === 'fractional') solved.values[built.columnNames[0]!] = 0.5
        if (defect === 'objective') solved.objective += 1
        if (defect === 'task') solved.values[built.taskColumns.get(input.tasks[0]!.id)!] = 0
        return solved
      }
      const result = await solveCurrencyWars(snapshot, input, corrupt)
      expect(result.status).toBe('error')
      expect(result.lineup).toBeUndefined()
    }
  })
})
