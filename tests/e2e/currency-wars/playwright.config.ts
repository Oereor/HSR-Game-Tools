import { fileURLToPath } from 'node:url'
import { defineConfig } from '@playwright/test'

const repo = fileURLToPath(new URL('../../../', import.meta.url))
const servers = [
  { name: 'root', base: '/', port: 4191, dir: 'dist' },
  { name: 'subpath', base: '/hsr/', port: 4192, dir: '.cache/currency-wars-subpath' },
]
const baseURL = ({ port, base }: (typeof servers)[number]) => `http://127.0.0.1:${port}${base}`

export default defineConfig({
  testDir: '.',
  outputDir: '../../../test-results/currency-wars',
  reporter: 'list',
  workers: 1,
  timeout: 60_000,
  expect: { timeout: 10_000 },
  use: {
    browserName: 'chromium',
    channel: process.env.CURRENCY_WARS_BROWSER_CHANNEL || undefined,
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
    contextOptions: {
      reducedMotion: 'reduce',
      proxy: { server: 'http://127.0.0.1:7890', bypass: '127.0.0.1,localhost' },
    },
  },
  projects: servers.map((server) => ({ name: server.name, use: { baseURL: baseURL(server) } })),
  webServer: servers.map((server) => ({
    command: `npm run preview -- --port ${server.port} --strictPort --base ${server.base} --outDir ${server.dir}`,
    cwd: repo,
    url: baseURL(server) + 'currency-wars',
    timeout: 30_000,
  })),
})
