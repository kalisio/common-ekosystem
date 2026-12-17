let createLocales
let getLocales
let hasLocales
let createEventBus

beforeEach(async () => {
  vi.resetModules()
  const runtime = await import('../../src/runtime/index.js')
  createLocales = runtime.createLocales
  getLocales = runtime.getLocales
  hasLocales = runtime.hasLocales
  createEventBus = runtime.createEventBus
})

function setup (codes = [], options = {}) {
  const locales = createLocales(options)
  const registered = new Set(locales.list())
  for (const code of codes) {
    const normalized = Intl.getCanonicalLocales(code)[0]
    if (registered.has(normalized)) continue
    locales.register(code)
    registered.add(normalized)
  }
  return locales
}

describe('Locales', () => {
  describe('initialization', () => {
    it('starts on the normalized default locale', () => {
      const locales = setup([], { default: 'fr-ca', fallback: 'en' })
      expect(locales.getCurrent()).toBe('fr-CA')
    })
    it('registers default and fallback automatically', () => {
      const locales = setup([], { default: 'fr', fallback: 'en' })
      expect([...locales.list()]).toEqual(['fr', 'en'])
      expect(locales.resolve()).toBe('fr')
      expect(locales.resolve('de')).toBe('en')
    })
    it('registers the locale only once when default and fallback are identical', () => {
      const locales = setup()
      expect([...locales.list()]).toEqual(['en'])
    })
    it.each([null, 42, 'bus', {}])('rejects the removed bus option (%s)', bus => {
      expect(() => createLocales({ bus })).toThrow('the bus option was removed, listen to locale:changed on getEventBus() instead')
    })
    it.each([
      { default: 42 },
      { default: '' },
      { fallback: null }
    ])('rejects invalid options %j', options => {
      expect(() => createLocales(options)).toThrow('invalid locales options')
    })
    it('rejects a malformed default locale', () => {
      expect(() => createLocales({ default: 'en_US' })).toThrow(RangeError)
    })
    it('rejects a malformed fallback locale', () => {
      expect(() => createLocales({ fallback: '*' })).toThrow(RangeError)
    })
  })

  describe('register', () => {
    it('stores normalized codes', () => {
      const locales = setup(['EN', 'fr-ca'])
      expect([...locales.list()]).toEqual(['en', 'fr-CA'])
    })
  })

  describe('setCurrent', () => {
    it('switches to a registered locale and notifies the global event bus', async () => {
      const bus = createEventBus()
      const listener = vi.fn()
      bus.on('locale:changed', listener)
      const locales = setup(['fr'])
      await locales.setCurrent('fr')
      expect(locales.getCurrent()).toBe('fr')
      expect(listener).toHaveBeenCalledWith({
        type: 'locale:changed',
        timestamp: expect.any(Number),
        data: { locale: 'fr', previous: 'en' }
      })
    })
    it('notifies a global event bus created after the locales', async () => {
      const locales = setup(['fr'])
      const listener = vi.fn()
      createEventBus().on('locale:changed', listener)
      await locales.setCurrent('fr')
      expect(listener).toHaveBeenCalledTimes(1)
    })
    it('normalizes the code before lookup', async () => {
      const locales = setup(['fr-CA'])
      await locales.setCurrent('FR-ca')
      expect(locales.getCurrent()).toBe('fr-CA')
    })
    it('does not notify when the locale is unchanged', async () => {
      const bus = createEventBus()
      const listener = vi.fn()
      bus.on('locale:changed', listener)
      const locales = setup([])
      await locales.setCurrent('en')
      expect(listener).not.toHaveBeenCalled()
    })
    it('works without a global event bus', async () => {
      const locales = setup([], { default: 'en', fallback: 'fr' })
      await expect(locales.setCurrent('fr')).resolves.toBeUndefined()
      expect(locales.getCurrent()).toBe('fr')
    })
    it('rejects an unregistered locale, even when its parent is registered', async () => {
      const locales = setup(['fr'])
      await expect(locales.setCurrent('fr-CA')).rejects.toThrow(RangeError)
      expect(locales.getCurrent()).toBe('en')
    })
    it('keeps the current locale until the handlers have prepared the new one', async () => {
      const locales = setup(['fr'])
      let prepare
      await locales.registerHandler('time', code => code === 'fr' ? new Promise(resolve => { prepare = resolve }) : undefined)
      const change = locales.setCurrent('fr')
      await vi.waitFor(() => expect(prepare).toBeTypeOf('function'))
      expect(locales.getCurrent()).toBe('en')
      prepare()
      await change
      expect(locales.getCurrent()).toBe('fr')
    })
    it('calls every handler with the new locale', async () => {
      const locales = setup(['fr-CA'])
      const time = vi.fn()
      const geospatial = vi.fn(async () => {})
      await locales.registerHandler('time', time)
      await locales.registerHandler('geospatial', geospatial)
      await locales.setCurrent('fr-ca')
      expect(time).toHaveBeenLastCalledWith('fr-CA')
      expect(geospatial).toHaveBeenLastCalledWith('fr-CA')
    })
    it('does not call the handlers when the locale is unchanged', async () => {
      const locales = setup()
      const handler = vi.fn()
      await locales.registerHandler('time', handler)
      await locales.setCurrent('en')
      expect(handler).toHaveBeenCalledTimes(1)
    })
    it('keeps the current locale and does not notify when a handler fails', async () => {
      const listener = vi.fn()
      createEventBus().on('locale:changed', listener)
      const locales = setup(['fr'])
      const error = new Error('Cannot load fr')
      await locales.registerHandler('time', code => { if (code === 'fr') throw error })
      await locales.registerHandler('geospatial', vi.fn())
      await expect(locales.setCurrent('fr')).rejects.toBe(error)
      expect(locales.getCurrent()).toBe('en')
      expect(listener).not.toHaveBeenCalled()
    })
    it('accepts a new change after a failed one', async () => {
      const locales = setup(['fr', 'de'])
      await locales.registerHandler('time', code => { if (code === 'fr') throw new Error('Cannot load fr') })
      await expect(locales.setCurrent('fr')).rejects.toThrow('Cannot load fr')
      await locales.setCurrent('de')
      expect(locales.getCurrent()).toBe('de')
    })
    it('rejects a change while another one is in progress', async () => {
      const locales = setup(['fr', 'de'])
      let prepare
      await locales.registerHandler('time', code => code === 'fr' ? new Promise(resolve => { prepare = resolve }) : undefined)
      const change = locales.setCurrent('fr')
      await expect(locales.setCurrent('de')).rejects.toThrow('A locale change is already in progress')
      await expect(locales.setCurrent('en')).rejects.toThrow('A locale change is already in progress')
      await vi.waitFor(() => expect(prepare).toBeTypeOf('function'))
      prepare()
      await change
      expect(locales.getCurrent()).toBe('fr')
      await locales.setCurrent('de')
      expect(locales.getCurrent()).toBe('de')
    })
  })

  describe('handlers', () => {
    it('prepares the current locale on registration', async () => {
      const locales = setup([], { default: 'fr-ca' })
      const handler = vi.fn()
      await locales.registerHandler('time', handler)
      expect(handler).toHaveBeenCalledExactlyOnceWith('fr-CA')
    })
    it('waits for an asynchronous handler', async () => {
      const locales = setup()
      let prepared = false
      await locales.registerHandler('time', async () => {
        await Promise.resolve()
        prepared = true
      })
      expect(prepared).toBe(true)
    })
    it('rejects a namespace that already has a handler', async () => {
      const locales = setup()
      await locales.registerHandler('time', vi.fn())
      const duplicate = vi.fn()
      await expect(locales.registerHandler('time', duplicate)).rejects.toThrow('entry already registered: time')
      expect(duplicate).not.toHaveBeenCalled()
    })
    it('removes the handler when the registration fails', async () => {
      const locales = setup(['fr'])
      const error = new Error('Cannot load en')
      await expect(locales.registerHandler('time', () => { throw error })).rejects.toBe(error)
      const handler = vi.fn()
      await locales.registerHandler('time', handler)
      await locales.setCurrent('fr')
      expect(handler).toHaveBeenLastCalledWith('fr')
    })
    it.each([
      ['', vi.fn(), 'namespace must be a non-empty string'],
      [42, vi.fn(), 'namespace must be a non-empty string'],
      ['time', 'handler', 'handler must be a function'],
      ['time', undefined, 'handler must be a function']
    ])('rejects invalid arguments (%j, %j)', async (namespace, handler, message) => {
      const locales = setup()
      await expect(locales.registerHandler(namespace, handler)).rejects.toThrow(message)
    })
    it('stops calling an unregistered handler', async () => {
      const locales = setup(['fr'])
      const handler = vi.fn()
      await locales.registerHandler('time', handler)
      expect(locales.unregisterHandler('time')).toBe(true)
      await locales.setCurrent('fr')
      expect(handler).toHaveBeenCalledTimes(1)
    })
    it('reports an unknown namespace on unregistration', () => {
      const locales = setup()
      expect(locales.unregisterHandler('time')).toBe(false)
    })
    it('rejects an invalid namespace on unregistration', () => {
      const locales = setup()
      expect(() => locales.unregisterHandler('')).toThrow('namespace must be a non-empty string')
    })
  })

  describe('getFallback', () => {
    it('returns en when no fallback is configured', () => {
      const locales = setup([], { default: 'fr' })
      expect(locales.getFallback()).toBe('en')
    })
    it('returns the configured fallback locale', () => {
      const locales = setup([], { fallback: 'fr' })
      expect(locales.getFallback()).toBe('fr')
    })
    it('returns the normalized fallback locale', () => {
      const locales = setup([], { fallback: 'FR-ca' })
      expect(locales.getFallback()).toBe('fr-CA')
    })
  })

  describe('resolve', () => {
    it('resolves the current locale without arguments', async () => {
      const locales = setup(['fr'])
      await locales.setCurrent('fr')
      expect(locales.resolve()).toBe('fr')
    })
    it('returns the first registered preference', () => {
      const locales = setup(['fr'])
      expect(locales.resolve('de', 'fr')).toBe('fr')
    })
    it('accepts a spread list such as navigator.languages', () => {
      const locales = setup(['fr'])
      const languages = ['de-DE', 'de', 'fr-FR', 'fr']
      expect(locales.resolve(...languages)).toBe('fr')
    })
    it('normalizes requested codes', () => {
      const locales = setup(['fr-CA'])
      expect(locales.resolve('FR-ca')).toBe('fr-CA')
    })
    it('truncates subtags from the most specific to the least', () => {
      const locales = setup(['zh-Hant', 'zh'])
      expect(locales.resolve('zh-Hant-TW')).toBe('zh-Hant')
      expect(locales.resolve('zh-Hans-CN')).toBe('zh')
    })
    it('prefers a truncated first preference over a later exact match', () => {
      const locales = setup(['fr', 'en-GB'])
      expect(locales.resolve('fr-CA', 'en-GB')).toBe('fr')
    })
    it('falls back when no preference matches', () => {
      const locales = setup(['fr'])
      expect(locales.resolve('de', 'it')).toBe('en')
    })
    it('skips malformed entries', () => {
      const locales = setup(['fr'])
      expect(locales.resolve('*', 'en_US', 'fr')).toBe('fr')
    })
    it('still truncates a valid preference that follows an invalid one', () => {
      const locales = setup(['fr'])
      expect(locales.resolve('invalid_locale', 'fr-CA')).toBe('fr')
    })
    it('falls back, not to the current locale, when every entry is malformed', async () => {
      const locales = setup(['fr'])
      await locales.setCurrent('fr')
      expect(locales.resolve('*')).toBe('en')
    })
  })

  describe('resources', () => {
    it('orders contributions by locale specificity, then newest first', async () => {
      const locales = setup(['fr', 'fr-CA'])
      const time = { 'fr-CA': { id: 'time:fr-CA' }, fr: { id: 'time:fr' }, en: { id: 'time:en' } }
      const app = { fr: { id: 'app:fr' } }
      locales.registerResources('time', time)
      locales.registerResources('time', app)
      await locales.setCurrent('fr-CA')
      expect(locales.getResources('time')).toEqual([
        { locale: 'fr-CA', resource: time['fr-CA'] },
        { locale: 'fr', resource: app.fr },
        { locale: 'fr', resource: time.fr },
        { locale: 'en', resource: time.en }
      ])
    })
    it('reads an explicit locale instead of the current one', () => {
      const locales = setup(['fr'])
      locales.registerResources('time', { fr: { id: 'fr' }, en: { id: 'en' } })
      expect(locales.getResources('time').map(({ locale }) => locale)).toEqual(['en'])
      expect(locales.getResources('time', 'fr').map(({ locale }) => locale)).toEqual(['fr', 'en'])
    })
    it('normalizes resource locales', () => {
      const locales = setup()
      locales.registerResources('time', { 'en-us': { id: 'en-US' } })
      expect(locales.getResources('time', 'en-US')).toEqual([
        { locale: 'en-US', resource: { id: 'en-US' } }
      ])
    })
    it('rejects duplicate locales within one contribution', () => {
      const locales = setup()
      expect(() => locales.registerResources('time', { 'en-US': {}, 'en-us': {} }))
        .toThrow('Duplicate resource locale: en-US')
    })
    it('keeps namespaces apart', () => {
      const locales = setup()
      locales.registerResources('time', { en: { id: 'time' } })
      locales.registerResources('geospatial', { en: { id: 'geospatial' } })
      expect(locales.getResources('time')).toEqual([{ locale: 'en', resource: { id: 'time' } }])
    })
    it('returns an empty list for an unknown namespace', () => {
      const locales = setup()
      expect(locales.getResources('time')).toEqual([])
    })
    it('accepts resources registered before additional locales', () => {
      const locales = setup()
      locales.registerResources('time', { fr: { id: 'fr' } })
      locales.register('fr')
      expect(locales.getResources('time', 'fr')).toEqual([{ locale: 'fr', resource: { id: 'fr' } }])
    })
  })
})

describe('global locales', () => {
  describe('getLocales', () => {
    it('rejects access before creation', () => {
      expect(getLocales).toThrow('Locales have not been created')
    })
    it('returns the same instance on successive calls', () => {
      const locales = createLocales()
      expect(getLocales()).toBe(locales)
      expect(getLocales()).toBe(locales)
    })
    it('reflects changes to the configured locales', async () => {
      const locales = setup(['fr'])
      await locales.setCurrent('fr')
      expect(getLocales().getCurrent()).toBe('fr')
    })
  })

  describe('hasLocales', () => {
    it('tells whether the locales have been created, without throwing', () => {
      expect(hasLocales()).toBe(false)
      createLocales()
      expect(hasLocales()).toBe(true)
    })
    it('stays false when the creation fails', () => {
      expect(() => createLocales({ default: 42 })).toThrow()
      expect(hasLocales()).toBe(false)
    })
  })

  describe('createLocales', () => {
    it('accepts no options', () => {
      createLocales()
      expect(getLocales().getCurrent()).toBe('en')
      expect([...getLocales().list()]).toEqual(['en'])
    })
    it('accepts empty options', () => {
      createLocales({})
      expect(getLocales().getCurrent()).toBe('en')
    })
    it('accepts undefined options', () => {
      createLocales(undefined)
      expect(getLocales().getCurrent()).toBe('en')
    })
    it('configures the default and fallback locales', () => {
      createLocales({ default: 'fr', fallback: 'en' })
      expect(getLocales().getCurrent()).toBe('fr')
      expect([...getLocales().list()]).toEqual(['fr', 'en'])
    })
    it('rejects invalid options', () => {
      for (const options of [null, 'en', 42, [], () => {}]) {
        expect(() => createLocales(options)).toThrow('options must be a plain object')
      }
    })
    it('rejects duplicate creation and preserves the instance and its resources', () => {
      const locales = createLocales({ default: 'fr' })
      locales.registerResources('time', { fr: 'bonjour' })
      expect(() => createLocales({ default: 'de' })).toThrow('Locales already created')
      expect(getLocales()).toBe(locales)
      expect(getLocales().getCurrent()).toBe('fr')
      expect(getLocales().getResources('time')).toEqual([{ locale: 'fr', resource: 'bonjour' }])
    })
    it('allows creation after failed initialization', () => {
      expect(() => createLocales({ fallback: '*' })).toThrow(RangeError)
      expect(getLocales).toThrow('Locales have not been created')
      const locales = createLocales({ default: 'de' })
      expect(getLocales()).toBe(locales)
      expect(locales.getCurrent()).toBe('de')
    })
  })
})
