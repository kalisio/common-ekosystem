import { AssertionError, ensure, is } from '@kalisio/common-core/predicates'
import { getLocales, hasLocales } from '@kalisio/common-core/runtime'
import moment from 'moment-timezone'

export const TIME_NAMESPACE = 'common-time'

// Moment locales supported by common-time, registered by the setup
export const TIME_RESOURCES = {
  en: { locale: 'en' },
  fr: {
    locale: 'fr',
    load: () => import('moment/locale/fr.js')
  }
}

const DEFAULT_TIME_LOCALE = 'en'

// Moment locale prepared for each application locale
const timeLocales = new Map()

// Locale handler: loads the best matching Moment locale, without switching anything
export async function prepareTimeLocale (code) {
  const [entry] = getLocales().getResources(TIME_NAMESPACE, code)
  if (!entry) throw new RangeError(`No Moment locale available for: ${code}`)
  const { locale, load } = entry.resource
  if (!is.nonEmptyString(locale)) throw new TypeError('Moment locale must be a non-empty string')
  if (load !== undefined) {
    if (!is.function(load)) throw new TypeError('Moment locale loader must be a function')
    await load()
  }
  if (!moment.locales().includes(locale)) {
    throw new RangeError(`Moment locale not loaded: ${locale}`)
  }
  timeLocales.set(code, locale)
}

// Returns the Moment locale of the current application locale.
// Without locales, common-time still works, in English.
export function getTimeLocale () {
  if (!hasLocales()) return DEFAULT_TIME_LOCALE
  const current = getLocales().getCurrent()
  ensure.that(current, code => timeLocales.has(code), `No time locale prepared for ${current}, call setup() from @kalisio/common-time/setup`, AssertionError)
  return timeLocales.get(current)
}
