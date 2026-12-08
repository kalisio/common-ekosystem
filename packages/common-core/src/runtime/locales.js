import { assert, is } from '../predicates/index.js'
import { Registry } from '../structures/registry.js'
import { locale } from '../utilities/locale.js'
import { EventBus } from './event-bus.js'

class Locales {
  #locales = new Registry('locales')
  #resources = new Registry('locale-resources')
  #current
  #default
  #fallback
  #bus

  constructor ({ default: defaultCode = 'en', fallback = 'en', bus } = {}) {
    assert.that(bus, value => value === undefined || is.instanceOf(value, EventBus), 'bus must be an instance of EventBus')
    this.#bus = bus
    this.#default = locale.normalize(defaultCode)
    this.#fallback = locale.normalize(fallback)
    this.#current = this.#default

    this.#locales.register(this.#default, {})
    if (this.#fallback !== this.#default) {
      this.#locales.register(this.#fallback, {})
    }
  }

  register (code, metadata = {}) {
    assert.that(metadata, is.plainObject, 'metadata must be a plain object')
    return this.#locales.register(locale.normalize(code), metadata)
  }

  list () {
    return this.#locales.keys()
  }

  getCurrent () {
    return this.#current
  }

  setCurrent (code) {
    const normalized = locale.normalize(code)
    if (!this.#locales.has(normalized)) throw new RangeError(`Unknown locale: ${normalized}`)
    if (normalized === this.#current) return
    const previous = this.#current
    this.#current = normalized
    this.#bus?.emit('locale:changed', { locale: normalized, previous })
  }

  getFallback () {
    return this.#fallback
  }

  resolve (...codes) {
    const requested = codes.length > 0 ? codes : [this.#current]
    for (const candidate of locale.candidates(requested, this.#fallback, { skipInvalid: true })) {
      if (this.#locales.has(candidate)) return candidate
    }
  }

  registerResources (namespace, resources) {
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
    const existing = this.#resources.get(namespace)
    const updated = [...(existing ?? []), contribution]
    if (existing) this.#resources.replace(namespace, updated)
    else this.#resources.register(namespace, updated)
  }

  // Returns contributions ordered by locale specificity, then newest first.
  // No merging or loading takes place: each package interprets its own data.
  getResources (namespace, code = this.#current) {
    assert.that(namespace, is.nonEmptyString, 'namespace must be a non-empty string')
    const contributions = this.#resources.get(namespace) ?? []
    const result = []
    for (const candidate of locale.candidates([code], this.#fallback)) {
      for (let i = contributions.length - 1; i >= 0; i--) {
        if (contributions[i].has(candidate)) {
          result.push({ locale: candidate, resource: contributions[i].get(candidate) })
        }
      }
    }
    return result
  }
}

let globalLocales = null

export function setLocales (options = {}) {
  assert.that(options, is.plainObject, 'options must be a plain object')
  globalLocales = new Locales(options)
}

export function getLocales () {
  return globalLocales
}
