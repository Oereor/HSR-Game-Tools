import { DHIL_ROLE_ID, isExactTask } from './rules'
import type { OptimizationRequest, OptimizationResult, Snapshot, Task, Trait } from './types'

export function selectTasks(tasks: Task[], selector: string): Task[] {
  if (selector.trim() === 'all') return [...tasks]
  const selected = new Set<string>()
  const tokens = selector.split(',').map((s) => s.trim())
  if (!tokens.length || tokens.some((s) => !s)) throw new Error('Empty task selection')
  for (const token of tokens) {
    const task =
      tasks.find((t) => t.id === token) ??
      (/^[1-9][0-9]*$/.test(token) ? tasks[Number(token) - 1] : undefined)
    if (!task) throw new Error('Unknown task selection: ' + token)
    selected.add(task.id)
  }
  return tasks.filter((t) => selected.has(t.id))
}

export function formatTaskCondition(task: Task, trait: Trait) {
  const prefix = `${trait.name} ${isExactTask(task, trait) ? '=' : '≥'} ${task.requiredCount}`
  return task.requiredMemberStars === undefined
    ? prefix
    : `${prefix}（需将至少 ${task.requiredCount} 名成员升至 ${task.requiredMemberStars} 星）`
}

export function formatResult(
  snapshot: Snapshot,
  request: OptimizationRequest,
  result: OptimizationResult,
): string {
  const labels = {
    optimal: '已证明最优（S2 阵容模型）',
    feasible: '找到可行方案，尚未证明最优',
    'no-result': '未找到可行结果',
    infeasible: '求解器报告不可行',
    error: '模型、数据或验证错误',
    empty: '尚未录入或选择任务',
  }
  const lines = [
    `优化目标：${request.objective === 'min-roles' ? '少人' : '少星徽'} [${request.objective}]`,
    `求解状态：${labels[result.status]}${result.solverStatus ? ` [${result.solverStatus}]` : ''}`,
    `耗时：${result.elapsedSeconds.toFixed(3)} 秒；请求时间预算：${request.timeLimitSeconds} 秒`,
    '结果表示阵容可达性，游戏内仍需满足养成、对局条件及胜利结算要求。',
  ]
  if (result.message) lines.push(result.message)
  if (!result.lineup || !result.evaluation) return lines.join('\n')
  const { lineup, evaluation } = result
  const traits = new Map(snapshot.traits.map((t) => [t.id, t]))
  const roles = new Map(snapshot.roles.map((r) => [r.id, r]))
  const emblems = new Map(snapshot.emblems.map((e) => [e.id, e]))
  const typeNames = { camp: '阵营', class: '流派', unique: '独立' }
  const traitName = (id: number) =>
    `${traits.get(id)!.name}(${id}，${typeNames[traits.get(id)!.type]})`
  const list = (ids: number[]) => ids.map(traitName).join('、') || '无'
  const roleName = (id: string) => `${roles.get(id)!.name}[形态 ${id}]`
  lines.push(
    `可达任务：${evaluation.completedCount} / ${request.tasks.length}`,
    `上场角色：${lineup.members.length} / ${request.slots}`,
    `使用星徽：${evaluation.emblemCount} / ${request.emblemBudget}（自然上限 ${request.slots * 3}）`,
  )
  if (Number.isFinite(result.objectiveBound))
    lines.push(`加权目标上界：${result.objectiveBound}；Gap：${result.gap}`)
  if (lineup.members.some(({ formId }) => roles.get(formId)?.roleId === DHIL_ROLE_ID))
    lines.push('饮月占一个员工槽位。腾荒的召唤、星徽分配、羁绊人数和额外槽位均在阵容模型范围之外。')
  lines.push('', '上场阵容')
  for (const member of lineup.members) {
    const role = roles.get(member.formId)!
    const calculated = evaluation.members.find((m) => m.formId === member.formId)!
    lines.push(
      `- ${roleName(role.id)}，角色 ID ${role.roleId}，身份 ${role.identityId}`,
      `  固有羁绊：${list(calculated.innateTraits)}`,
      `  星徽：${member.emblemIds.map((id) => `${emblems.get(id)!.name}(${id})`).join('、') || '无'}`,
      `  最终羁绊：${list(calculated.finalTraits)}`,
    )
    if (calculated.selectedClassTraitId !== undefined)
      lines.push(`  所选流派：${traitName(calculated.selectedClassTraitId)}`)
    if (calculated.grantsTeamTraits) lines.push('  向全体上场员工授予幻月游戏与欢愉。')
    if (calculated.ahaGrantedTraits.length)
      lines.push(`  阿哈授予：${list(calculated.ahaGrantedTraits)}`)
  }
  lines.push('', '已激活羁绊')
  for (const trait of evaluation.traits.filter((t) => t.activeThreshold !== null)) {
    const definition = traits.get(trait.traitId)!
    lines.push(
      `- ${traitName(trait.traitId)}：${trait.count} 人，当前门槛 ${trait.activeThreshold}，全部门槛 ${definition.thresholds.join('/')}`,
      `  提供者：${trait.contributors.map(roleName).join('、')}`,
    )
  }
  lines.push('', '任务统计')
  for (const task of evaluation.tasks)
    lines.push(
      `- ${task.id}：${formatTaskCondition(task, traits.get(task.traitId)!)}；实际 ${task.actualCount}；${task.completed ? '可达' : '未达目标'}`,
    )
  return lines.join('\n')
}
