import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { realpath } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { positiveInteger, record } from '../../src/tools/currency-wars/validation'
import lock from './source-lock.json'

export const projectRoot = fileURLToPath(new URL('../../', import.meta.url))
export const dataDirectory = path.join(projectRoot, 'data/currency-wars')
export const sha256 = (bytes: string | Buffer) => createHash('sha256').update(bytes).digest('hex')
export const serialize = (value: unknown) => JSON.stringify(value, null, 2) + '\n'
export const excel = (name: string) => 'ExcelOutput/' + name + '.json'
export const CHINESE_TEXT_MAP = 'TextMap/TextMapCHS.json'
export type SourceInput = Record<string, unknown>
export type SourceRow = Record<string, unknown>

export const sourceLock = {
  repository: lock.repository,
  commit: lock.commit,
  gameVersion: lock.gameVersion,
  seasonId: lock.seasonId,
  sourceTransformVersion: lock.transformVersion,
  sourceLockSha256: sha256(serialize(lock)),
}

export function parseSource(text: string): unknown {
  return JSON.parse(text, (key: string, value: unknown, context?: { source: string }) => {
    if (key !== 'Hash') return value
    if (!context || !/^(0|[1-9][0-9]*)$/.test(context.source))
      throw new Error('Hash requires an exact integer lexeme and Node 24')
    return context.source
  }) as unknown
}

export async function readLockedInputs(root: string, files: readonly string[]) {
  const sourceRoot = await realpath(path.resolve(root))
  const git = (...args: string[]) =>
    execFileSync('git', ['-C', sourceRoot, ...args], { maxBuffer: 128 * 1024 * 1024 })
  const top = git('rev-parse', '--show-toplevel').toString('utf8').trim()
  if (path.relative(sourceRoot, top) !== '')
    throw new Error('Source must be a local Git repository root')
  git('cat-file', '-e', lock.commit + '^{commit}')
  const input: SourceInput = {}
  const inputSha256: Record<string, string> = {}
  for (const file of files) {
    const bytes = git('show', lock.commit + ':' + file)
    inputSha256[file] = sha256(bytes)
    input[file] = parseSource(bytes.toString('utf8'))
  }
  return { input, inputSha256 }
}

export function rows(input: SourceInput, name: string): SourceRow[] {
  const value = input[excel(name)]
  if (!Array.isArray(value) || !value.every(record))
    throw new Error('Missing or invalid source table: ' + name)
  return value
}

export function indexRows(rows: SourceRow[], field: string, table: string) {
  const indexed = new Map<number, SourceRow>()
  for (const row of rows) {
    const id = row[field]
    if (!positiveInteger(id) || indexed.has(id))
      throw new Error(`Duplicate or invalid ${table} ${field}: ${String(id)}`)
    indexed.set(id, row)
  }
  return indexed
}

export function seasonIndex(input: SourceInput, table: string, idField: string) {
  const index = indexRows(rows(input, table), 'PNPJBPCMINL', table).get(lock.seasonId)
  if (!index || !Array.isArray(index.MGNHKOHFLPO) || !index.MGNHKOHFLPO.every(record))
    throw new Error('Missing or invalid season index: ' + table)
  return indexRows(index.MGNHKOHFLPO, idField, table)
}

export function requireSameIds(a: Iterable<number>, b: Iterable<number>, context: string) {
  const expected = new Set(a)
  const actual = new Set(b)
  if (expected.size !== actual.size || [...expected].some((id) => !actual.has(id)))
    throw new Error('Season ID inventory mismatch: ' + context)
}

export function chineseName(input: SourceInput, ref: unknown): string {
  const textMap = input[CHINESE_TEXT_MAP]
  const hash = record(ref) && ref.Hash
  const text = record(textMap) && typeof hash === 'string' && textMap[hash]
  if (typeof text !== 'string' || !text.trim()) throw new Error('Missing official text: ' + hash)
  return text
}

export function validProvenance(
  manifest: unknown,
  files: readonly string[],
): manifest is SourceRow {
  return (
    record(manifest) &&
    Object.entries(sourceLock).every(([key, value]) => manifest[key] === value) &&
    record(manifest.inputSha256) &&
    Object.keys(manifest.inputSha256).length === files.length &&
    files.every((file) => {
      const digest = (manifest.inputSha256 as SourceRow)[file]
      return typeof digest === 'string' && /^[a-f0-9]{64}$/.test(digest)
    })
  )
}
