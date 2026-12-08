import { assert, is } from '../predicates/index.js'
import { file } from './file.js'

export const locale = {

  get () {
    if (typeof navigator !== 'undefined') {
      return navigator.languages?.[0] ?? navigator.language
    }
    return Intl.DateTimeFormat().resolvedOptions().locale
  },

  getCodes () {
    const { language, script, region } = new Intl.Locale(locale.get())
    return { language, script, region }
  },

  normalize (code) {
    assert.that(code, is.nonEmptyString, 'locale must be a non-empty string')
    const normalized = Intl.getCanonicalLocales(code)[0]
    if (!normalized) throw new RangeError(`Invalid locale: ${String(code)}`)
    return normalized
  },

  candidates (requested, fallback, { skipInvalid = false } = {}) {
    const codes = new Set()
    const add = (code) => {
      const parts = locale.normalize(code).split('-')
      while (parts.length > 0) {
        codes.add(parts.join('-'))
        parts.pop()
      }
    }
    for (const code of Array.isArray(requested) ? requested : [requested]) {
      if (skipInvalid) {
        try {
          add(code)
        } catch {
          // Ignore invalid locale preferences.
        }
      } else {
        add(code)
      }
    }
    add(fallback)
    return [...codes]
  },

  localize (path, requested, fallback, options) {
    const { fileName, baseName, extension } = file.parse(path)
    const directory = path.slice(0, path.length - fileName.length)
    const paths = locale.candidates(requested, fallback, options).map(code => `${directory}${baseName}_${code}${extension}`)
    return [...paths, path]
  }

}
