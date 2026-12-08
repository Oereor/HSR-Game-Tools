import { expect, test, type Locator, type Page } from '@playwright/test'
import zh from '../../../src/locales/zh-CN.json' with { type: 'json' }
import en from '../../../src/locales/en.json' with { type: 'json' }

const text = zh.currencyWars
const stars = (messages: typeof text) =>
  messages.memberStars
    .replace('{count}', '4')
    .replace('{stars}', '3')
    .replace('{trait}', '千星商会')
const completedSummary = (messages: typeof text, completed: number, total: number) =>
  messages.result.completedSummary
    .replace('{completed}', String(completed))
    .replace('{total}', String(total))
const task = (page: Page, name: string) => page.getByRole('switch', { name, exact: true })
async function setSlots(slider: Locator, value: number) {
  await slider.press('Home')
  for (let index = 1; index < value; index++) await slider.press('ArrowRight')
  await expect(slider).toHaveValue(String(value))
}
async function loaded(image: Locator) {
  await expect(image).toBeVisible()
  await expect
    .poll(() => image.evaluate((node) => (node as HTMLImageElement).naturalWidth))
    .toBeGreaterThan(0)
}

test('preview serves static Currency Wars metadata and the XML sitemap', async ({
  request,
  page,
}) => {
  const [tool, sitemap, home, planner] = await Promise.all([
    request.get('currency-wars'),
    request.get('sitemap.xml'),
    request.get('.'),
    request.get('action-planner'),
  ])
  expect(tool.status()).toBe(200)
  expect(tool.headers()['content-type']).toMatch(/^text\/html\b/i)
  expect(sitemap.status()).toBe(200)
  expect(sitemap.headers()['content-type']).toMatch(/^(?:application|text)\/xml\b/i)
  expect(home.status()).toBe(200)
  expect(planner.status()).toBe(200)
  expect(planner.headers()['content-type']).toMatch(/^text\/html\b/i)
  const homeHtml = await home.text()
  expect(await planner.text()).toBe(homeHtml)
  expect(homeHtml).not.toContain(text.seo.title)

  const metadata = await page.evaluate(
    ({ html, xml }) => {
      const parser = new DOMParser()
      const head = parser.parseFromString(html, 'text/html').head
      const map = parser.parseFromString(xml, 'application/xml')
      return {
        titles: Array.from(head.querySelectorAll('title'), (tag) => tag.textContent),
        descriptions: Array.from(head.querySelectorAll('meta[name="description"]'), (tag) =>
          tag.getAttribute('content'),
        ),
        xmlError: map.getElementsByTagName('parsererror').length !== 0,
        sitemapNamespace: map.documentElement.namespaceURI,
        locations: Array.from(
          map.getElementsByTagNameNS(map.documentElement.namespaceURI, 'loc'),
          (tag) => tag.textContent,
        ),
      }
    },
    { html: await tool.text(), xml: await sitemap.text() },
  )
  expect(metadata.titles).toEqual([`${text.seo.title} · ${zh.site.name}`])
  expect(metadata.descriptions).toEqual([text.seo.description])
  expect(metadata.xmlError).toBe(false)
  expect(metadata.sitemapNamespace).toBe('http://www.sitemaps.org/schemas/sitemap/0.9')
  expect(metadata.locations).toContain('https://tools.hsrarchive.cc/currency-wars')
})

test('desktop objectives, default settings, Imbibitor Lunae, emblem crafting and cancelled history', async ({
  page,
}) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('currency-wars')
  await expect(page.getByRole('heading', { name: text.title })).toBeVisible()
  await expect(page.getByRole('switch')).toHaveCount(23)
  await expect(page.getByText('已选 0 / 23', { exact: true })).toBeVisible()
  const search = page.getByRole('searchbox', { name: text.form.search })
  await search.fill('7300366')
  await expect(page.getByRole('switch')).toHaveCount(1)
  await expect(page.getByText(stars(text), { exact: true })).toBeVisible()
  await page.getByRole('button', { name: text.form.selectAll }).click()
  await expect(page.getByText('已选 23 / 23', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: text.form.clear }).click()
  await expect(page.getByText('已选 0 / 23', { exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: text.start })).toBeDisabled()
  await search.clear()
  await task(page, '云上五骁 ≥5').click()
  await task(page, '召唤 ≥4').click()
  await task(page, '千星商会 ≥4').click()
  await loaded(page.locator('img[src$="currency-war-traits-s2/100702.webp"]').first())

  await page.getByRole('tab', { name: text.form.settings }).click()
  const slots = page.locator('#currency-slots')
  const emblems = page.locator('#currency-budget')
  await expect(slots).toHaveValue('13')
  await expect(emblems).toHaveValue('39')
  await expect(page.getByRole('radio', { name: text.form.minRoles })).toBeChecked()
  await expect(page.getByRole('checkbox')).toHaveCount(0)
  await setSlots(slots, 5)
  await page.getByRole('radio', { name: text.form.minEmblems }).check()
  const wasm = page.waitForResponse((response) => /\.wasm$/.test(response.url()) && response.ok())
  const workerReady = page.waitForEvent('worker', (worker) =>
    worker.url().includes('solver.worker'),
  )
  await page.getByRole('button', { name: text.start }).click()
  const solvingWorker = await workerReady
  await wasm
  await expect(page.getByText(completedSummary(text, 3, 3), { exact: true })).toBeVisible()
  await expect.poll(() => page.workers().includes(solvingWorker)).toBe(false)

  const lunae = page.locator('.currency-role').filter({ hasText: '饮月' })
  const summonClass = text.visual.selectedClass.replace('{name}', '召唤')
  await expect(lunae.locator('p')).toContainText(summonClass)
  await expect(page.getByText(text.result.dhilModelScope, { exact: true })).toBeVisible()
  await lunae.getByRole('button').click()
  const dialog = page.getByRole('dialog')
  await expect(dialog).toBeVisible()
  await expect(dialog.getByText(summonClass, { exact: true })).toBeVisible()
  await dialog.getByRole('button', { name: text.visual.closeDetails }).click()
  await expect(dialog).toHaveCount(0)
  await page.getByRole('tab', { name: text.result.traits }).click()
  const summoned = page.locator('.currency-trait-list > li').filter({ hasText: '召唤' }).first()
  await expect(summoned.locator('.currency-contributors li[title*="饮月"]')).toHaveCount(1)
  await expect(page.getByText(stars(text), { exact: true })).toBeVisible()
  await page.getByRole('tab', { name: text.crafting.title }).click()
  await loaded(page.locator('img[src$="emblem-s2/355100602.webp"]').first())
  await loaded(page.locator('img[src$="emblem-s2/355200602.webp"]').first())
  await loaded(page.locator('img[src*="/currency-war-equipments/"]').first())
  await expect(page.locator('img[src*="/emblem/"], img[src*="/currency-war-traits/"]')).toHaveCount(
    0,
  )

  await page.getByRole('tab', { name: text.form.tasks }).click()
  await page.getByRole('button', { name: text.form.selectAll }).click()
  await expect(page.getByText(text.result.stale, { exact: true })).toBeVisible()
  const burst = page.waitForEvent('worker', (worker) => worker.url().includes('solver.worker'))
  await page.getByRole('button', { name: text.start }).click()
  const cancelledWorker = await burst
  await page.getByRole('button', { name: text.cancel }).click()
  await expect(page.locator('.currency-notice').filter({ hasText: text.cancelled })).toBeVisible()
  await expect(page.locator('[aria-live=polite]').filter({ hasText: text.cancelled })).toHaveCount(
    1,
  )
  await expect(page.getByText(completedSummary(text, 3, 3), { exact: true })).toBeVisible()
  await expect.poll(() => page.workers().includes(cancelledWorker)).toBe(false)
  expect(errors).toEqual([])
})

test('Trailblazer portrait loads in the lineup, details and trait contributors', async ({
  page,
  baseURL,
}) => {
  await page.goto('currency-wars')
  await page.getByRole('searchbox', { name: text.form.search }).fill('7300346')
  await task(page, '开拓银轨 ≥6').click()
  await page.getByRole('tab', { name: text.form.settings }).click()
  await setSlots(page.locator('#currency-slots'), 6)
  await page.getByRole('radio', { name: text.form.minEmblems }).check()
  await page.getByRole('button', { name: text.start }).click()
  await expect(page.getByText(completedSummary(text, 1, 1), { exact: true })).toBeVisible()

  const path = new URL('game-assets/character/8010.webp', baseURL).pathname
  const portrait = `img[src="${path}"]`
  const trailblazer = page.locator('.currency-role').filter({ hasText: '开拓者' })
  await loaded(trailblazer.locator(portrait))
  await trailblazer.getByRole('button').click()
  const dialog = page.getByRole('dialog')
  await loaded(dialog.locator(portrait))
  await dialog.getByRole('button', { name: text.visual.closeDetails }).click()
  await page.getByRole('tab', { name: text.result.traits }).click()
  const astralExpress = page.locator('.currency-trait-list > li').filter({ hasText: '开拓银轨' })
  await loaded(astralExpress.locator('.currency-contributors li[title="开拓者"]').locator(portrait))
})

test('English narrow layout, seven-cost Aha, deduplicated grants and route cleanup', async ({
  page,
}) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('currency-wars')
  const messages = en.currencyWars
  await page.getByRole('button', { name: en.site.languageEnglish }).click()
  await expect(page.getByRole('heading', { name: messages.title })).toBeVisible()
  await expect(page.locator('html')).toHaveAttribute('lang', 'en')
  const description = page.locator('meta[name="description"]')
  await expect(page).toHaveTitle(`${messages.seo.title} · ${en.site.name}`)
  await expect(description).toHaveAttribute('content', messages.seo.description)
  const search = page.getByRole('searchbox', { name: messages.form.search })
  await search.fill('千星')
  await expect(page.getByText(stars(messages), { exact: true })).toBeVisible()
  await search.clear()
  await task(page, '幻月游戏 ≥7').click()
  await task(page, '欢愉 ≥6').click()
  await expect(task(page, '少女乐队 =4')).toHaveAttribute('aria-checked', 'false')
  await page.getByRole('tab', { name: messages.form.settings }).click()
  await setSlots(page.locator('#currency-slots'), 7)
  await page.getByRole('radio', { name: messages.form.minEmblems }).check()
  await page.getByRole('button', { name: messages.start }).click()
  await expect(page.getByText(completedSummary(messages, 2, 2), { exact: true })).toBeVisible()
  const aha = page.locator('.currency-role').filter({ hasText: '阿哈' })
  await expect(
    aha.getByText(messages.visual.cost.replace('{cost}', '7'), { exact: true }),
  ).toBeVisible()
  await loaded(aha.locator('img[src$="/character/1511.webp"]'))
  const background = await aha
    .getByRole('button')
    .evaluate((element) => getComputedStyle(element).backgroundColor)
  expect(background).not.toBe('rgba(0, 0, 0, 0)')
  await aha.getByRole('button').click()
  await expect(
    page.getByRole('dialog').getByText(messages.visual.ahaGrantsTeam, { exact: true }),
  ).toBeVisible()
  await page.getByRole('dialog').getByRole('button', { name: messages.visual.closeDetails }).click()
  await page.getByRole('tab', { name: messages.result.traits }).click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  for (const name of ['幻月游戏', '欢愉']) {
    const row = page.locator('.currency-trait-list > li').filter({ hasText: name }).first()
    await expect(row.locator('.currency-contributors li')).toHaveCount(7)
    const names = await row
      .locator('.currency-contributors li')
      .evaluateAll((nodes) => nodes.map((node) => node.getAttribute('title')))
    expect(new Set(names).size).toBe(7)
  }
  await page.getByRole('tab', { name: messages.crafting.title }).click()
  await expect(page.getByText(messages.crafting.empty, { exact: true })).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(391)

  await page.getByRole('tab', { name: messages.result.lineup }).click()
  await aha.getByRole('button').click()
  await expect(page.getByRole('dialog')).toBeVisible()
  await page.evaluate(() =>
    document.querySelector<HTMLAnchorElement>('.site-header .brand')!.click(),
  )
  await expect(page).toHaveURL(/\/(?:hsr\/)?$/)
  await expect(page).toHaveTitle(`${en.home.title} · ${en.site.name}`)
  await expect(description).toHaveAttribute('content', en.site.description)
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(page.locator('.currency-theme')).toHaveCount(0)
  expect(await page.evaluate(() => document.body.style.overflow)).toBe('')

  await page.locator('a[href$="/currency-wars"]').click()
  await expect(page.getByRole('heading', { name: messages.title })).toBeVisible()
  await expect(page).toHaveTitle(`${messages.seo.title} · ${en.site.name}`)
  await expect(description).toHaveAttribute('content', messages.seo.description)
  await page.getByRole('button', { name: messages.form.selectAll }).click()
  const pending = page.waitForEvent('worker', (worker) => worker.url().includes('solver.worker'))
  await page.getByRole('button', { name: messages.start }).click()
  const pendingWorker = await pending
  await page.locator('.site-header .brand').click()
  await expect.poll(() => page.workers().includes(pendingWorker)).toBe(false)

  for (const route of ['action-planner', 'warp-simulator', 'golden-scapegoat']) {
    await page.goto(route)
    await expect(page.locator('main h1')).toBeVisible()
    await expect(page.locator('.currency-theme')).toHaveCount(0)
  }
  expect(errors).toEqual([])
})
