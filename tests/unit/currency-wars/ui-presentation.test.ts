import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { compileStyle } from 'vue/compiler-sfc'
import { createI18n } from 'vue-i18n'
import zhCN from '../../../src/locales/zh-CN.json'
import en from '../../../src/locales/en.json'
import { loadPageData } from '../../../src/tools/currency-wars/ui/data'
import {
  assetUrl,
  assertVisualCatalog,
  createVisuals,
} from '../../../src/tools/currency-wars/ui/visuals'
import { checkVisualData, projectPosition } from '../../../scripts/currency-wars/visual-data'
import { evaluateLineup } from '../../../src/tools/currency-wars/evaluate'
import { request } from './helpers'

describe('currency-wars UI data and visuals', () => {
  it.each(['zh-CN', 'en'] as const)(
    'resolves crafting UI messages in the correct namespace (%s)',
    (locale) => {
      const { global: messages } = createI18n({
        legacy: false,
        locale,
        fallbackLocale: false,
        messages: { 'zh-CN': zhCN, en },
      })
      for (const name of ['title', 'empty', 'quantity', 'recipes', 'or']) {
        const key = `currencyWars.crafting.${name}`
        expect(messages.te(key)).toBe(true)
        expect(messages.t(key, { name: 'Test emblem', count: 3 })).not.toBe(key)
      }
      const quantity = messages.t('currencyWars.crafting.quantity', {
        name: 'Test emblem',
        count: 3,
      })
      expect(quantity).toContain('Test emblem')
      expect(quantity).toContain('3')
    },
  )

  it('maps every S2 trait and emblem by ID and supports both deployment bases', async () => {
    const { snapshot, visuals, tasks } = loadPageData()
    expect(tasks).toHaveLength(23)
    expect(await checkVisualData()).toEqual(visuals)
    for (const trait of snapshot.traits) {
      const url = `game-assets/currency-war-traits-s2/${trait.id}.webp`
      expect(createVisuals(snapshot, visuals).traitUrl(trait.id)).toBe('/' + url)
      expect(createVisuals(snapshot, visuals, '/hsr/').traitUrl(trait.id)).toBe('/hsr/' + url)
    }
    for (const emblem of snapshot.emblems)
      expect(visuals.emblems[emblem.id]).toBe(`game-assets/emblem-s2/${emblem.id}.webp`)
    expect(Object.keys(visuals.emblems)).toHaveLength(21)
    expect(Object.keys(visuals.traits)).toHaveLength(29)
    expect(() => assertVisualCatalog({ ...visuals, traits: {} }, snapshot)).toThrow()
    expect(() =>
      assertVisualCatalog(
        {
          ...visuals,
          emblems: { ...visuals.emblems, 355100102: 'game-assets/emblem-s2/100102.webp' },
        },
        snapshot,
      ),
    ).toThrow()
    for (const bad of [
      'https://example.test/image.webp',
      'game-assets/currency-war-traits-s2/../100102.webp',
      'game-assets/currency-war-traits/100102.webp',
    ])
      expect(assetUrl(bad, '/')).toBeUndefined()
  })

  it('uses the Season 2 Trailblazer portrait and shows Aha at seven cost', () => {
    const { snapshot, visuals } = loadPageData()
    const view = createVisuals(snapshot, visuals, '/hsr/')
    const lineup = {
      members: [
        { formId: '151132', emblemIds: [355100102] },
        { formId: '800902', emblemIds: [] },
        { formId: '131302', emblemIds: [] },
      ],
    }
    const evaluated = evaluateLineup(snapshot, request([], { slots: 3 }), lineup)
    expect(evaluated.valid).toBe(true)
    const [aha, trailblazer, sunday] = lineup.members.map((member, i) =>
      view.member(member, evaluated.members[i]!),
    )
    expect(aha).toMatchObject({ cost: 7, position: 'front', grantsTeamTraits: true })
    expect(aha!.portraitUrl).toBe('/hsr/game-assets/character/1511.webp')
    expect(aha!.slots).toHaveLength(3)
    expect(aha!.slots[0]?.url).toBe('/hsr/game-assets/emblem-s2/355100102.webp')
    expect(trailblazer!.portraitUrl).toBe('/hsr/game-assets/character/8010.webp')
    expect(createVisuals(snapshot, visuals).portrait('800902')).toBe(
      '/game-assets/character/8010.webp',
    )
    expect(() =>
      assertVisualCatalog(
        {
          ...visuals,
          portraits: { ...visuals.portraits, 8009: 'game-assets/character/8008.webp' },
        },
        snapshot,
      ),
    ).toThrow('Missing or invalid role visual: 800902')
    expect(sunday!.ahaGranted.map(({ id }) => id)).toEqual([200702])
    expect(sunday!.finalTraits.filter(({ id }) => id === 100302)).toHaveLength(1)
  })

  it('uses reviewed roles for dual position and rejects unknown or contradictory data', () => {
    const { snapshot, visuals } = loadPageData()
    expect(visuals.positions['800902']).toBe('both')
    expect(visuals.positions['121302']).toBe('front')
    expect(Object.values(visuals.positions).filter((position) => position === 'both')).toHaveLength(
      26,
    )
    expect(projectPosition({ ID: 800902 })).toBe('both')
    expect(projectPosition({ ID: 121302, FrontBackType: 'Front' })).toBe('front')
    expect(projectPosition({ ID: 604202, FrontBackType: 'Back' })).toBe('back')
    for (const entry of [
      { ID: 99999 },
      { ID: 121302, FrontBackType: 'Unknown' },
      { ID: 800902, FrontBackType: 'Front' },
    ])
      expect(() => projectPosition(entry)).toThrow()
    expect(() => assertVisualCatalog({ ...visuals, positions: undefined }, snapshot)).toThrow()
  })

  it('keeps the vendored theme opt-in and every theme selector inside its explicit boundary', () => {
    const library = new URL('../../../vendor/astral-ui/src/lib/', import.meta.url)
    const entry = readFileSync(new URL('components.ts', library), 'utf8')
    expect(entry).not.toContain("import './theme.css'")
    const source = readFileSync(new URL('scoped-theme.css', library), 'utf8')
    const result = compileStyle({ source, filename: 'scoped-theme.css', id: 'scope-check' })
    expect(result.errors).toEqual([])
    const selectors: string[] = []
    result.rawResult!.root.walkRules((rule) => {
      selectors.push(...rule.selectors)
    })
    expect(selectors.length).toBeGreaterThan(20)
    expect(selectors.every((selector) => selector.includes(':where(.h-theme)'))).toBe(true)
    expect(source).not.toContain('font.ttf')
  })

  it('registers a lazy page, keeps image-error fallback, and never calls the solver from the page thread', () => {
    const source = (file: string) =>
      readFileSync(new URL('../../../' + file, import.meta.url), 'utf8')
    expect(source('src/router/index.ts')).toContain("path: '/currency-wars'")
    expect(source('src/tools/catalog.ts')).toContain("route: '/currency-wars'")
    expect(source('src/tools/currency-wars/CurrencyWarsPage.vue')).not.toMatch(
      /solveCurrencyWars|highsSolver/,
    )
    expect(source('src/tools/currency-wars/browser/solver.worker.ts')).toContain(
      'solveCurrencyWars(snapshot, request, browserSolver)',
    )
    const image = source('src/tools/currency-wars/components/CurrencyImage.vue')
    expect(image).toContain('@error=')
    expect(image).toContain('v-else')
    expect(source('src/tools/currency-wars/ui/trait-details.ts')).toContain(
      'activeThreshold !== null',
    )
  })
})
