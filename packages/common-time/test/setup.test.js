let createLocales
let getLocales
let setup
let date
let timezone
let DateTime
let getTimeLocale

beforeEach(async () => {
  vi.resetModules()
  ;({ createLocales, getLocales } = await import('@kalisio/common-core/runtime'))
  ;({ setup } = await import('../src/setup.js'))
  ;({ date, timezone, DateTime, getTimeLocale } = await import('../src/index.js'))
})

describe('setup', () => {
  it('prepares the time locale of the current locale', async () => {
    createLocales({ default: 'fr-CA' })
    await setup()
    expect(getTimeLocale()).toBe('fr')
    expect(date.format(0, 'MMMM')).toBe('janvier')
  })
  it('makes dates follow the locale changes, unless a locale is given', async () => {
    createLocales({ default: 'en' })
    getLocales().register('fr')
    await setup()
    expect(date.format(0, 'MMMM')).toBe('January')
    await getLocales().setCurrent('fr')
    expect(getTimeLocale()).toBe('fr')
    expect(date.format(0, 'MMMM')).toBe('janvier')
    expect(DateTime.from(0).format('MMMM')).toBe('janvier')
    expect(date.parse('20 novembre 2026', { format: 'D MMMM YYYY' }).toISOString()).toBe('2026-11-20T00:00:00.000Z')
    expect(timezone.format('Europe/Paris', 0, 'MMMM')).toBe('janvier')
    expect(date.format(0, 'MMMM', { locale: 'en' })).toBe('January')
    expect(DateTime.from(0).format('MMMM', { locale: 'en' })).toBe('January')
  })
  it('starts weeks according to the current locale', async () => {
    createLocales({ default: 'en' })
    getLocales().register('fr')
    await setup()
    // 2026-11-20 is a Friday
    const friday = DateTime.from('2026-11-20T12:00:00Z')
    expect(friday.startOf('week').toISOString()).toBe('2026-11-15T00:00:00.000Z')
    await getLocales().setCurrent('fr')
    expect(friday.startOf('week').toISOString()).toBe('2026-11-16T00:00:00.000Z')
    expect(friday.endOf('week').toISOString()).toBe('2026-11-22T23:59:59.999Z')
  })
  it('uses the fallback time locale for a locale without Moment locale', async () => {
    createLocales({ default: 'fr' })
    getLocales().register('de')
    await setup()
    await getLocales().setCurrent('de')
    expect(getTimeLocale()).toBe('en')
  })
  it('keeps the current locale when its Moment locale cannot be loaded', async () => {
    createLocales({ default: 'en' })
    getLocales().register('de')
    const error = new Error('load failed')
    getLocales().registerResources('common-time', { de: { locale: 'de', load: () => Promise.reject(error) } })
    await setup()
    await expect(getLocales().setCurrent('de')).rejects.toBe(error)
    expect(getLocales().getCurrent()).toBe('en')
    expect(getTimeLocale()).toBe('en')
  })
  it('requires the locales', async () => {
    await expect(setup()).rejects.toThrow('Locales have not been created')
  })
  it('rejects a second call', async () => {
    createLocales()
    await setup()
    await expect(setup()).rejects.toThrow('entry already registered: common-time')
  })
})
