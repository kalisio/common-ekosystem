let createLocales
let getLocales
let date
let getTimeLocale
let prepareTimeLocale

beforeEach(async () => {
  vi.resetModules()
  ;({ createLocales, getLocales } = await import('@kalisio/common-core/runtime'))
  ;({ date } = await import('../../src/index.js'))
  ;({ getTimeLocale, prepareTimeLocale } = await import('../../src/runtime/locales.js'))
})

describe('time locales', () => {
  describe('getTimeLocale', () => {
    it('is exposed by the package, which no longer exports the manual loading functions', async () => {
      const exports = await import('../../src/index.js')
      expect(exports.getTimeLocale).toBe(getTimeLocale)
      expect(exports).not.toHaveProperty('registerTimeLocales')
      expect(exports).not.toHaveProperty('loadTimeLocale')
      expect(exports).not.toHaveProperty('prepareTimeLocale')
    })
    it('uses English without locales', () => {
      expect(getTimeLocale()).toBe('en')
      expect(date.format(0, 'MMMM')).toBe('January')
    })
    it('requires the setup when locales exist', () => {
      createLocales({ default: 'fr' })
      const message = 'No time locale prepared for fr, call setup() from @kalisio/common-time/setup'
      expect(getTimeLocale).toThrow(message)
      expect(() => date.format(0, 'MMMM')).toThrow(message)
    })
    it('returns the Moment locale prepared for the current locale', async () => {
      createLocales({ default: 'fr-CA' })
      getLocales().registerResources('common-time', { fr: { locale: 'fr', load: () => import('moment/locale/fr.js') } })
      await prepareTimeLocale('fr-CA')
      expect(getTimeLocale()).toBe('fr')
    })
  })

  describe('prepareTimeLocale', () => {
    it('loads the Moment locale of the parent language', async () => {
      createLocales()
      const load = vi.fn(() => import('moment/locale/fr.js'))
      getLocales().registerResources('common-time', { fr: { locale: 'fr', load } })
      await prepareTimeLocale('fr-CA')
      expect(load).toHaveBeenCalledOnce()
    })
    it('prefers newer contributions of the same specificity', async () => {
      createLocales()
      const older = vi.fn()
      const newer = vi.fn()
      getLocales().registerResources('common-time', { fr: { locale: 'en', load: older } })
      getLocales().registerResources('common-time', { fr: { locale: 'en', load: newer } })
      await prepareTimeLocale('fr')
      expect(newer).toHaveBeenCalledOnce()
      expect(older).not.toHaveBeenCalled()
    })
    it('reports when no resource matches the locale', async () => {
      createLocales({ default: 'fr-CA', fallback: 'fr' })
      await expect(prepareTimeLocale('fr-CA')).rejects.toThrow('No Moment locale available for: fr-CA')
    })
    it.each([
      [{ locale: '' }, TypeError],
      [{ locale: 'en', load: true }, TypeError],
      [{ locale: 'unknown-time-locale' }, RangeError]
    ])('rejects an invalid resource %o', async (resource, errorType) => {
      createLocales()
      getLocales().registerResources('common-time', { en: resource })
      await expect(prepareTimeLocale('en')).rejects.toThrow(errorType)
    })
    it('propagates loader failures', async () => {
      createLocales()
      const error = new Error('load failed')
      getLocales().registerResources('common-time', {
        en: { locale: 'en', load: () => Promise.reject(error) }
      })
      await expect(prepareTimeLocale('en')).rejects.toBe(error)
    })
  })
})
