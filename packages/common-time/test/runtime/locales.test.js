let createLocales
let getLocales
let date
let loadTimeLocale
let registerTimeLocales

beforeEach(async () => {
  vi.resetModules()
  ;({ createLocales, getLocales } = await import('@kalisio/common-core/runtime'))
  ;({ date, loadTimeLocale, registerTimeLocales } = await import('../../src/index.js'))
})

describe('time locales', () => {
  it('loads the parent language of the current locale for explicit formatting', async () => {
    createLocales({ default: 'fr-CA' })
    registerTimeLocales()

    const locale = await loadTimeLocale()
    expect(locale).toBe('fr')
    expect(getLocales().getCurrent()).toBe('fr-CA')
    expect(date.format(0, 'MMMM', { locale })).toBe('janvier')
    expect(date.format(0, 'MMMM')).toBe('January')
  })
  it('parses month names in English by default and in a loaded locale on demand', async () => {
    createLocales({ default: 'fr' })
    registerTimeLocales()
    const locale = await loadTimeLocale()
    const format = 'D MMMM YYYY'
    expect(date.parse('20 November 2026', { format }).toISOString()).toBe('2026-11-20T00:00:00.000Z')
    expect(date.parse('20 novembre 2026', { format, locale }).toISOString()).toBe('2026-11-20T00:00:00.000Z')
  })
  it('uses the fallback and prefers newer contributions of the same specificity', async () => {
    createLocales()
    registerTimeLocales()
    await expect(loadTimeLocale('de-DE')).resolves.toBe('en')

    const load = vi.fn()
    getLocales().registerResources('common-time', { fr: { locale: 'en', load } })
    await expect(loadTimeLocale('fr')).resolves.toBe('en')
    expect(load).toHaveBeenCalledOnce()
  })
  it('reports when no resource matches the current locale', async () => {
    createLocales({ default: 'fr-CA' })
    await expect(loadTimeLocale()).rejects.toThrow('No Moment locale available for: fr-CA')
  })
  it.each([
    [{ locale: '' }, TypeError],
    [{ locale: 'en', load: true }, TypeError],
    [{ locale: 'unknown-time-locale' }, RangeError]
  ])('rejects an invalid resource %o', async (resource, errorType) => {
    createLocales()
    getLocales().registerResources('common-time', { en: resource })
    await expect(loadTimeLocale()).rejects.toThrow(errorType)
  })
  it('propagates loader failures', async () => {
    createLocales()
    const error = new Error('load failed')
    getLocales().registerResources('common-time', {
      en: { locale: 'en', load: () => Promise.reject(error) }
    })
    await expect(loadTimeLocale()).rejects.toBe(error)
  })
})
