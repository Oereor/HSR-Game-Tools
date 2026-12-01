import { describe, expect, it } from 'vitest'
import { evaluateLineup } from '../../../src/tools/currency-wars/evaluate'
import { solveCurrencyWars } from '../../../src/tools/currency-wars/solve'
import { loadPageData } from '../../../src/tools/currency-wars/ui/data'
import { emblem, request, role, task, toy } from './helpers'

const dhil = role(121302, [100502, 300102])
const aha = role(151132, [200702, 300602])
const sunday = role(131302, [100302, 100502])
const spark = role(150102, [200702, 101102])
const assignment = (formId: string, ...emblemIds: number[]) => ({ formId, emblemIds })

describe('Season 2 mechanisms', () => {
  it('keeps innate and granted memberships distinct while counting each employee once', () => {
    const snapshot = toy([aha, sunday, spark, dhil, role(1, [100302])], [100302, 200702, 100602])
    const input = request([], { slots: 4 })
    const without = evaluateLineup(snapshot, input, {
      members: [assignment(sunday.id, emblem(200702)), assignment(spark.id, emblem(100302))],
    })
    expect(without.valid).toBe(true)
    expect(without.members.every((member) => !member.ahaGrantedTraits.length)).toBe(true)
    const members = [
      assignment(aha.id, emblem(100602)),
      assignment(sunday.id),
      assignment(spark.id),
      { ...assignment(dhil.id), selectedClassTraitId: 200402 },
    ]
    const granted = evaluateLineup(snapshot, input, { members })
    expect(granted.valid).toBe(true)
    const all = members.map((member) => member.formId)
    for (const traitId of [100302, 200702])
      expect(granted.traits.find((trait) => trait.traitId === traitId)).toMatchObject({
        count: 4,
        contributors: all,
      })
    expect(granted.members[0]).toMatchObject({
      grantsTeamTraits: true,
      ahaGrantedTraits: [100302],
      emblemTraits: [100602],
    })
    expect(granted.members[1]).toMatchObject({
      innateTraits: [100302, 100502],
      ahaGrantedTraits: [200702],
    })
    expect(granted.members[2]).toMatchObject({
      innateTraits: [200702, 101102],
      ahaGrantedTraits: [100302],
    })
    expect(granted.members[3]).toMatchObject({
      selectedClassTraitId: 200402,
      ahaGrantedTraits: [100302, 200702],
    })
    for (const equipment of [emblem(100302), emblem(200702)])
      expect(
        evaluateLineup(snapshot, input, {
          members: [assignment(aha.id), assignment(dhil.id, equipment)].map((member) =>
            member.formId === dhil.id ? { ...member, selectedClassTraitId: 200402 } : member,
          ),
        }).valid,
      ).toBe(false)
    expect(
      evaluateLineup(snapshot, input, { members: [...members.slice(0, 3), assignment(sunday.id)] })
        .valid,
    ).toBe(false)
  })

  it('requires a legal class choice only when Imbibitor Lunae is selected, and allows other emblems', () => {
    const snapshot = toy([dhil, sunday], [200402, 200802])
    const input = request([task(200402, 1)], { slots: 1 })
    const absent = evaluateLineup(snapshot, input, { members: [assignment(sunday.id)] })
    expect(absent.completedCount).toBe(0)
    for (const member of [
      assignment(dhil.id),
      { ...assignment(dhil.id), selectedClassTraitId: 200702 },
      { ...assignment(dhil.id, emblem(200402)), selectedClassTraitId: 200402 },
      { ...assignment(sunday.id), selectedClassTraitId: 200402 },
    ])
      expect(evaluateLineup(snapshot, input, { members: [member] }).valid).toBe(false)
    const valid = evaluateLineup(snapshot, input, {
      members: [{ ...assignment(dhil.id, emblem(200802)), selectedClassTraitId: 200402 }],
    })
    expect(valid.valid).toBe(true)
    expect(valid.completedCount).toBe(1)
    expect(valid.members[0]?.finalTraits).toEqual([100502, 300102, 200402, 200802])
    expect(valid.members).toHaveLength(1)
    expect(valid.traits.find((trait) => trait.traitId === 300102)).toMatchObject({
      count: 1,
      contributors: [dhil.id],
    })
    expect(loadPageData().snapshot.roles.some((employee) => employee.roleId === 141402)).toBe(false)
  })

  it.each([null, 1, null, null, 4, null].map((activation, count) => [count, activation] as const))(
    'computes the band activation for %i members',
    (count, activeThreshold) => {
      const snapshot = toy(Array.from({ length: 5 }, (_, index) => role(index + 1, [101102])))
      const input = request([task(101102, 4)], { slots: 5 })
      const result = evaluateLineup(snapshot, input, {
        members: snapshot.roles.slice(0, count).map((employee) => assignment(employee.id)),
      })
      expect(result.traits.find((trait) => trait.traitId === 101102)).toMatchObject({
        count,
        activeThreshold,
      })
      expect(result.tasks[0]?.completed).toBe(count === 4)
    },
  )

  it('counts starred-task emblem carriers as reachable members without simulating stars', () => {
    const snapshot = toy([role(1, [100602]), role(2, [100602]), role(3, []), role(4, [])], [100602])
    const objective = { ...task(100602, 4), requiredMemberStars: 3 } as const
    const result = evaluateLineup(snapshot, request([objective], { slots: 4 }), {
      members: [
        assignment('1'),
        assignment('2'),
        assignment('3', emblem(100602)),
        assignment('4', emblem(100602)),
      ],
    })
    expect(result.valid).toBe(true)
    expect(result.tasks).toEqual([{ ...objective, actualCount: 4, completed: true }])
    expect(result.traits.find((trait) => trait.traitId === 100602)?.contributors).toEqual([
      '1',
      '2',
      '3',
      '4',
    ])
  })

  it('solves the official grant tasks together without either grant emblem', async () => {
    const { snapshot, tasks } = loadPageData()
    const input = request(
      tasks.filter((goal) => [100302, 200702].includes(goal.traitId)),
      {
        slots: 7,
        emblemBudget: 39,
        objective: 'min-emblems',
      },
    )
    const result = await solveCurrencyWars(snapshot, input)
    expect(result.status, result.message).toBe('optimal')
    expect(result.evaluation).toMatchObject({ completedCount: 2, emblemCount: 0 })
    expect(result.lineup?.members.some((member) => member.formId === '151132')).toBe(true)
    expect(
      result.evaluation?.traits
        .filter((trait) => [100302, 200702].includes(trait.traitId))
        .map((trait) => trait.count),
    ).toEqual([7, 7])
  })
})
