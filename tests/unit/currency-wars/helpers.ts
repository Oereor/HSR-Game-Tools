import type {
  OptimizationRequest,
  RoleForm,
  Snapshot,
  Task,
  Trait,
} from '../../../src/tools/currency-wars/types'

export const emblem = (traitId: number) => 500000 + traitId
export const role = (
  id: number,
  innateTraits: number[],
  extra: Partial<RoleForm> = {},
): RoleForm => ({
  id: String(id),
  roleId: id,
  avatarId: id,
  identityId: id,
  name: '角色' + id,
  innateTraits,
  ...extra,
})
export const task = (
  traitId: number,
  requiredCount: number,
  id = `t${traitId}-${requiredCount}`,
): Task => ({ id, traitId, requiredCount })
export function toy(roles: RoleForm[] = [], emblemTraits: number[] = []): Snapshot {
  const traits: Trait[] = [
    {
      id: 100502,
      name: '开拓银轨',
      type: 'camp',
      activationType: 'GreaterEqualThan',
      thresholds: [2, 4, 6],
    },
    {
      id: 100602,
      name: '千星商会',
      type: 'camp',
      activationType: 'GreaterEqualThan',
      thresholds: [2, 4],
    },
    {
      id: 100102,
      name: '仙舟舰队',
      type: 'camp',
      activationType: 'GreaterEqualThan',
      thresholds: [3, 5, 7],
    },
    {
      id: 100802,
      name: '星核猎手',
      type: 'camp',
      activationType: 'GreaterEqualThan',
      thresholds: [3, 5, 6],
    },
    {
      id: 100702,
      name: '云上五骁',
      type: 'camp',
      activationType: 'GreaterEqualThan',
      thresholds: [1, 2, 3],
    },
    {
      id: 100202,
      name: '奇兽花园',
      type: 'camp',
      activationType: 'GreaterEqualThan',
      thresholds: [2, 3, 4],
    },
    {
      id: 100302,
      name: '幻月游戏',
      type: 'camp',
      activationType: 'GreaterEqualThan',
      thresholds: [1, 3, 5, 7],
    },
    { id: 101102, name: '少女乐队', type: 'camp', activationType: 'Equal', thresholds: [1, 4] },
    ...[200402, 200602, 200702, 200802, 201002, 201102].map((id): Trait => ({
      id,
      name: '流派' + id,
      type: 'class',
      activationType: 'GreaterEqualThan',
      thresholds: [2, 4, 6],
    })),
    {
      id: 300102,
      name: '双龙吟',
      type: 'unique',
      activationType: 'GreaterEqualThan',
      thresholds: [1],
    },
    {
      id: 300602,
      name: '幻乐之主',
      type: 'unique',
      activationType: 'GreaterEqualThan',
      thresholds: [1],
    },
  ]
  return {
    schemaVersion: 2,
    traits,
    roles,
    emblems: emblemTraits.map((id) => ({ id: emblem(id), name: '星徽' + id, traitId: id })),
  }
}
export const request = (
  tasks: Task[] = [],
  extra: Partial<OptimizationRequest> = {},
): OptimizationRequest => ({
  objective: 'min-roles',
  slots: 2,
  emblemBudget: 2,
  timeLimitSeconds: 5,
  tasks,
  ...extra,
})
