import { assert, AssertionError, conform, ensure, is, optional } from '../predicates/index.js'
import { Registry } from '../primitives/registry.js'
import { locale } from '../utilities/locale.js'
import { getEventBus, hasEventBus } from './event-bus.js'

const LOCALES_OPTIONS_SCHEMA = {
  default: optional(is.nonEmptyString),
  fallback: optional(is.nonEmptyString)
}

let globalLocales

export function createLocales (options = {}) {
  ensure.that(globalLocales, is.nil, 'Locales already created', AssertionError)
  assert.that(options, is.plainObject, 'options must be a plain object')
  // The schema ignores unknown keys, so the removed option is rejected explicitly
  assert.that(options.bus, value => value === undefined, 'the bus option was removed, listen to locale:changed on getEventBus() instead')
  assert.that(options, value => conform.schema(value, LOCALES_OPTIONS_SCHEMA), 'invalid locales options')
  const { default: defaultCode = 'en', fallback: fallbackCode = 'en' } = options

  const locales = new Registry('locales')
  const resourceRegistry = new Registry('locale-resources')
  let current = locale.normalize(defaultCode)
  const fallback = locale.normalize(fallbackCode)
  locales.register(current, {})
  if (fallback !== current) locales.register(fallback, {})

  function register (code, metadata = {}) {
    assert.that(metadata, is.plainObject, 'metadata must be a plain object')
    return locales.register(locale.normalize(code), metadata)
  }

  function list () {
    return locales.keys()
  }

  function getCurrent () {
    return current
  }

  function setCurrent (code) {
    const normalized = locale.normalize(code)
    if (!locales.has(normalized)) throw new RangeError(`Unknown locale: ${normalized}`)
    if (normalized === current) return
    const previous = current
    current = normalized
    // The bus is optional, and read at each change so that it can be created after the locales
    if (hasEventBus()) getEventBus().emit('locale:changed', { locale: normalized, previous })
  }

  function getFallback () {
    return fallback
  }

  function resolve (...codes) {
    const requested = codes.length > 0 ? codes : [current]
    for (const candidate of locale.candidates(requested, fallback, { skipInvalid: true })) {
      if (locales.has(candidate)) return candidate
    }
  }

  function registerResources (namespace, resources) {
    assert.all([
      { value: namespace, validator: is.nonEmptyString, message: 'namespace must be a non-empty string' },
      { value: resources, validator: is.plainObject, message: 'resources must be a plain object' }
    ])
    const contribution = new Map()
    for (const [code, resource] of Object.entries(resources)) {
      const normalized = locale.normalize(code)
      assert.that(resource, is.defined, 'resource must be defined')
      if (contribution.has(normalized)) throw new Error(`Duplicate resource locale: ${normalized}`)
      contribution.set(normalized, resource)
    }
    const existing = resourceRegistry.get(namespace)
    const updated = [...(existing ?? []), contribution]
    if (existing) resourceRegistry.replace(namespace, updated)
    else resourceRegistry.register(namespace, updated)
  }

  // Returns contributions ordered by locale specificity, then newest first.
  // No merging or loading takes place: each package interprets its own data.
  function getResources (namespace, code = current) {
    assert.that(namespace, is.nonEmptyString, 'namespace must be a non-empty string')
    const contributions = resourceRegistry.get(namespace) ?? []
    const result = []
    for (const candidate of locale.candidates([code], fallback)) {
      for (let i = contributions.length - 1; i >= 0; i--) {
        if (contributions[i].has(candidate)) {
          result.push({ locale: candidate, resource: contributions[i].get(candidate) })
        }
      }
    }
    return result
  }

  globalLocales = { register, list, getCurrent, setCurrent, getFallback, resolve, registerResources, getResources }
  return globalLocales
}

export function getLocales () {
  ensure.that(globalLocales, is.defined, 'Locales have not been created', AssertionError)
  return globalLocales
}

// For modules that can work without locales; use getLocales() when they are required
export function hasLocales () {
  return is.defined(globalLocales)
}

// Validation can run without an application locale.
export function getCurrentLocale () {
  return globalLocales?.getCurrent()
}
