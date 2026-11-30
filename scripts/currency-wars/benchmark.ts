import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { createHighsSolver, solveCurrencyWars } from '../../src/tools/currency-wars/solve'
import {
  DEFAULT_SLOTS,
  MAX_EMBLEM_BUDGET,
  WEB_TIME_LIMIT,
} from '../../src/tools/currency-wars/rules'
import type { OptimizationRequest } from '../../src/tools/currency-wars/types'
import { loadSnapshot, projectRoot } from './data'
import { loadTasks } from './task-data'

const snapshot = await loadSnapshot()
const tasks = await loadTasks(snapshot)
const subset = (...ids: number[]) => tasks.filter((task) => ids.includes(task.traitId))
const defaults: OptimizationRequest = {
  objective: 'min-roles',
  slots: DEFAULT_SLOTS,
  emblemBudget: MAX_EMBLEM_BUDGET,
  timeLimitSeconds: WEB_TIME_LIMIT,
  tasks,
}
const scenarios: [string, Partial<OptimizationRequest>][] = [
  ['all-min-roles', {}],
  ['all-min-emblems', { objective: 'min-emblems' }],
  ['low-resources', { slots: 7, emblemBudget: 12 }],
  ['ordinary', { tasks: subset(100102, 100202, 200102, 200202) }],
  ['aha', { slots: 7, objective: 'min-emblems', tasks: subset(100302, 200702) }],
  ['imbibitor-lunae', { tasks: subset(200402, 200602, 200802, 201002) }],
  ['band', { tasks: subset(101102) }],
  ['astropolis', { tasks: subset(100602) }],
]
const records = []
const output = path.join(projectRoot, '.cache/currency-wars-s2-benchmark.json')
await mkdir(path.dirname(output), { recursive: true })
for (const [scenario, overrides] of scenarios) {
  const request = { ...defaults, ...overrides }
  const solve = createHighsSolver()
  const started = performance.now()
  let model
  let buildingMs
  let solvingMs
  const result = await solveCurrencyWars(snapshot, request, async (built, remaining) => {
    model = { columns: built.columnNames.length, rows: built.rowCount }
    buildingMs = performance.now() - started
    const beginSolve = performance.now()
    try {
      return await solve(built, remaining)
    } finally {
      solvingMs = performance.now() - beginSolve
    }
  })
  const entry = {
    scenario,
    objective: request.objective,
    slots: request.slots,
    emblemBudget: request.emblemBudget,
    objectives: request.tasks.length,
    timeLimitSeconds: request.timeLimitSeconds,
    model,
    buildingMs,
    solvingMs,
    totalMs: result.elapsedSeconds * 1000,
    status: result.status,
    solverStatus: result.solverStatus,
    completed: result.evaluation?.completedCount,
    roles: result.lineup?.members.length,
    emblems: result.evaluation?.emblemCount,
    value: result.evaluation?.objective,
    objectiveBound: result.objectiveBound,
    gap: result.gap,
    message: result.message,
  }
  records.push(entry)
  await writeFile(output, JSON.stringify({ node: process.version, records }, null, 2) + '\n')
  console.log(JSON.stringify(entry))
  if (!['optimal', 'feasible'].includes(result.status)) process.exitCode = 1
}
