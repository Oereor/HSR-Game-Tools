import { describe, expect, it } from 'vitest'
import { evaluateLineup } from '../../../src/tools/currency-wars/evaluate'
import {
  parseTasks,
  assertSnapshot,
  validateRequest,
} from '../../../src/tools/currency-wars/validation'
import { selectTasks } from '../../../src/tools/currency-wars/presentation'
import { emblem, request, role, task, toy } from './helpers'

describe('independent lineup evaluator', () => {
  it('counts one contributor per role and per trait, including the same emblem on different roles', () => {
    const s = toy([role(1, [100802, 200702]), role(2, [200702])], [200802])
    const evaluation = evaluateLineup(
      s,
      request([task(200802, 1), task(200802, 2), task(200802, 3)]),
      {
        members: [
          { formId: '1', emblemIds: [emblem(200802)] },
          { formId: '2', emblemIds: [emblem(200802)] },
        ],
      },
    )
    expect(evaluation.valid).toBe(true)
    expect(evaluation.completedCount).toBe(2)
    expect(evaluation.traits.find((t) => t.traitId === 200802)).toMatchObject({
      count: 2,
      activeThreshold: 2,
      contributors: ['1', '2'],
    })
  })

  it.each([
    ['duplicate emblem', [emblem(200802), emblem(200802)]],
    ['innate trait conflict', [emblem(200702)]],
    ['unknown emblem', [999999]],
    ['too many emblems', [emblem(200802), emblem(100502), emblem(100602), emblem(200602)]],
  ])('rejects %s', (_name, emblemIds) => {
    const s = toy([role(1, [200702])], [200702, 200802, 100502, 100602, 200602])
    expect(
      evaluateLineup(s, request([], { emblemBudget: 10 }), {
        members: [{ formId: '1', emblemIds }],
      }).valid,
    ).toBe(false)
  })

  it('rejects roster overflow, duplicate identities, unknown roles and global budget overflow', () => {
    const s = toy([role(1, [200702]), role(2, [200802], { identityId: 1 })], [100502])
    const cases = [
      {
        members: [
          { formId: '1', emblemIds: [] },
          { formId: '2', emblemIds: [] },
        ],
      },
      {
        members: [
          { formId: '1', emblemIds: [] },
          { formId: '1', emblemIds: [] },
        ],
      },
      { members: [{ formId: 'missing', emblemIds: [] }] },
      { members: [{ formId: '1', emblemIds: [emblem(100502)] }] },
    ]
    for (const lineup of cases)
      expect(evaluateLineup(s, request([], { slots: 1, emblemBudget: 0 }), lineup).valid).toBe(
        false,
      )
  })

  it('validates IDs, counts and typed traits; selects by number or ID and deduplicates', () => {
    const s = toy()
    const tasks = [task(200702, 2, 'a'), task(200702, 4, 'b')]
    expect(parseTasks(tasks, s)).toEqual(tasks)
    expect(selectTasks(tasks, '1,a,b')).toEqual(tasks)
    for (const invalid of [
      [...tasks, tasks[0]],
      [task(99999, 2)],
      [task(200702, 0)],
      [task(200702, 1.5)],
      [{ ...tasks[0], unexpected: true }],
    ])
      expect(() => parseTasks(invalid, s)).toThrow()
    expect(() => selectTasks(tasks, 'missing')).toThrow()
    expect(() => selectTasks(tasks, '')).toThrow()
    expect(() =>
      assertSnapshot({ ...s, traits: [{ ...s.traits[0], type: 'something' }] }),
    ).toThrow()
  })

  it('keeps public limits out of tiny test requests, and accepts unbounded user budgets naturally', () => {
    const s = toy()
    expect(() => validateRequest(s, request(), false)).not.toThrow()
    expect(() => validateRequest(s, request(), true)).toThrow()
    for (const slots of Array.from({ length: 13 }, (_, index) => index + 1))
      for (const emblemBudget of [12, 20, Number.MAX_SAFE_INTEGER])
        expect(() => validateRequest(s, request([], { slots, emblemBudget }), true)).not.toThrow()
    for (const slots of [0, 14, 1.5, Infinity])
      expect(() => validateRequest(s, request([], { slots, emblemBudget: 18 }), true)).toThrow()
    for (const emblemBudget of [-1, 11, 12.5, Infinity])
      expect(() => validateRequest(s, request([], { slots: 13, emblemBudget }), true)).toThrow()
  })
})
