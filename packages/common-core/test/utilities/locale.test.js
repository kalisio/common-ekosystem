import { locale } from '../../src/utilities/index.js'

describe('locale.get', () => {
  it('returns a valid BCP 47 locale string', () => {
    expect(locale.get()).toMatch(/^[a-z]{2,3}(-[A-Z][a-z]{3})?(-[A-Z]{2})?$/)
  })

  describe('in a browser environment', () => {
    beforeEach(() => {
      vi.stubGlobal('navigator', { languages: ['fr-FR', 'fr'], language: 'fr-FR' })
    })

    afterEach(() => {
      vi.unstubAllGlobals()
    })

    it('returns the first entry of navigator.languages', () => {
      expect(locale.get()).toBe('fr-FR')
    })

    it('falls back to navigator.language if languages is empty', () => {
      vi.stubGlobal('navigator', { languages: [], language: 'fr-FR' })
      expect(locale.get()).toBe('fr-FR')
    })

    it('falls back to navigator.language if languages is undefined', () => {
      vi.stubGlobal('navigator', { language: 'fr-FR' })
      expect(locale.get()).toBe('fr-FR')
    })
  })

  describe('in a node environment', () => {
    beforeEach(() => {
      vi.stubGlobal('navigator', undefined)
    })

    afterEach(() => {
      vi.unstubAllGlobals()
    })

    it('returns a locale from Intl', () => {
      expect(locale.get()).toBe(Intl.DateTimeFormat().resolvedOptions().locale)
    })
  })
})

describe('locale.getCodes', () => {
  it('returns language and region for a language-region locale', () => {
    vi.stubGlobal('navigator', { languages: ['fr-FR'], language: 'fr-FR' })
    expect(locale.getCodes()).toEqual({ language: 'fr', script: undefined, region: 'FR' })
    vi.unstubAllGlobals()
  })

  it('returns language only for a language-only locale', () => {
    vi.stubGlobal('navigator', { languages: ['fr'], language: 'fr' })
    expect(locale.getCodes()).toEqual({ language: 'fr', script: undefined, region: undefined })
    vi.unstubAllGlobals()
  })

  it('returns language, script and region for a full locale', () => {
    vi.stubGlobal('navigator', { languages: ['zh-Hant-TW'], language: 'zh-Hant-TW' })
    expect(locale.getCodes()).toEqual({ language: 'zh', script: 'Hant', region: 'TW' })
    vi.unstubAllGlobals()
  })
})
describe('locale.normalize', () => {
  it.each([
    ['FR-fr', 'fr-FR'],
    ['zh-hant-tw', 'zh-Hant-TW'],
    ['iw-il', 'he-IL']
  ])('canonicalizes %s to %s', (code, normalized) => {
    expect(locale.normalize(code)).toBe(normalized)
  })
  it('rejects malformed locale tags', () => {
    expect(() => locale.normalize('fr_FR')).toThrow(RangeError)
  })
  it.each(['', undefined, 42])('rejects invalid input %s', code => {
    expect(() => locale.normalize(code)).toThrow('locale must be a non-empty string')
  })
})
describe('locale.candidates', () => {
  it('canonicalizes case and locale aliases before expanding tags', () => {
    expect(locale.candidates('iw-il', 'EN-us')).toEqual(['he-IL', 'he', 'en-US', 'en'])
  })
  it('expands region and script subtags in preference order before the fallback', () => {
    expect(locale.candidates(['zh-hant-tw', 'fr-ca'], 'pt-br')).toEqual([
      'zh-Hant-TW', 'zh-Hant', 'zh', 'fr-CA', 'fr', 'pt-BR', 'pt'
    ])
  })
  it('deduplicates canonical matches and shared parents in first-seen order', () => {
    expect(locale.candidates(['fr-CA', 'fr-ca', 'fr-FR'], 'fr')).toEqual(['fr-CA', 'fr', 'fr-FR'])
  })
  it('expands the fallback when there are no preferences', () => {
    expect(locale.candidates([], 'en-GB')).toEqual(['en-GB', 'en'])
  })
  it('rejects malformed or empty preferences by default', () => {
    expect(() => locale.candidates('fr_FR', 'en')).toThrow(RangeError)
    expect(() => locale.candidates('', 'en')).toThrow('locale must be a non-empty string')
  })
  it('skips invalid preferences when requested', () => {
    expect(locale.candidates([undefined, 'fr_FR', 'fr-CA'], 'en', { skipInvalid: true })).toEqual(['fr-CA', 'fr', 'en'])
  })
  it('validates the fallback even when invalid preferences are skipped', () => {
    expect(() => locale.candidates('fr', 'en_US', { skipInvalid: true })).toThrow(RangeError)
  })
})
describe('locale.localize', () => {
  it('inserts ordered locale suffixes and appends the original path', () => {
    expect(locale.localize('help/profile.md', 'fr-fr', 'en')).toEqual([
      'help/profile_fr-FR.md', 'help/profile_fr.md', 'help/profile_en.md', 'help/profile.md'
    ])
  })
  it('produces unique paths for overlapping preferences and fallback', () => {
    expect(locale.localize('profile.md', ['fr-CA', 'fr-ca'], 'fr')).toEqual([
      'profile_fr-CA.md', 'profile_fr.md', 'profile.md'
    ])
  })
  it.each([
    ['help.v2/profile', 'help.v2/profile_fr'],
    ['help.v2/profile.', 'help.v2/profile_fr.'],
    ['help.v2/.profile', 'help.v2/.profile_fr'],
    ['help.v2/.profile.md', 'help.v2/_fr.profile.md'],
    ['archive.tar.gz', 'archive_fr.tar.gz'],
    ['help.v2\\profile', 'help.v2\\profile_fr'],
    ['C:\\help.v2//guides\\bundle.min.js', 'C:\\help.v2//guides\\bundle_fr.min.js'],
    ['/profile.md', '/profile_fr.md']
  ])('localizes %s using file.parse conventions', (path, localized) => {
    expect(locale.localize(path, 'fr', 'fr')).toEqual([localized, path])
  })
  it('passes invalid-locale handling through to locale.candidates', () => {
    expect(() => locale.localize('profile.md', 'fr_FR', 'en')).toThrow(RangeError)
    expect(locale.localize('profile.md', 'fr_FR', 'en', { skipInvalid: true })).toEqual(['profile_en.md', 'profile.md'])
  })
})
