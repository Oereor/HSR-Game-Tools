import { fileURLToPath, URL } from 'node:url'
import { defineConfig, type Plugin } from 'vite'
import vue from '@vitejs/plugin-vue'
import tailwindcss from '@tailwindcss/vite'
import zhCN from './src/locales/zh-CN.json' with { type: 'json' }

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
}

const currencyWarsEntry: Plugin = {
  name: 'currency-wars-entry',
  apply: 'build',
  generateBundle: {
    order: 'post',
    handler(_options, bundle) {
      const entry = bundle['index.html']
      if (entry?.type !== 'asset') this.error('Expected the built index.html asset')
      const html =
        typeof entry.source === 'string' ? entry.source : Buffer.from(entry.source).toString('utf8')
      const titleTag = /<title>[^<]*<\/title>/
      const descriptionTag = /(<meta\s+name="description"\s+content=")[^"]*("[^>]*>)/
      if (!titleTag.test(html) || !descriptionTag.test(html))
        this.error('Expected title and description tags in the built index.html')

      const seo = zhCN.currencyWars.seo
      const title = zhCN.site.pageTitle
        .replace('{page}', () => seo.title)
        .replace('{site}', () => zhCN.site.name)
      this.emitFile({
        type: 'asset',
        fileName: 'currency-wars.html',
        source: html
          .replace(titleTag, () => `<title>${escapeHtml(title)}</title>`)
          .replace(
            descriptionTag,
            (_match, start, end) => `${start}${escapeHtml(seo.description)}${end}`,
          ),
      })
    },
  },
}

export default defineConfig({
  plugins: [vue(), tailwindcss(), currencyWarsEntry],
  build: {
    // Keep every font subset fetchable on demand, including those below Vite's inline limit.
    assetsInlineLimit: (file) => (file.endsWith('.woff2') ? false : undefined),
  },
  worker: { format: 'es' },
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
})
