import { assert, is, conform } from '../predicates/index.js'
import { string } from './string.js'
import { object } from './object.js'

const PASSWORD_CHARSETS = {
  lowercase: string.charset(/[a-z]/),
  uppercase: string.charset(/[A-Z]/),
  digits: string.charset(/\d/),
  symbols: string.charset(/[^a-zA-Z\d]/)
}

const PASSWORD_OPTIONS_SCHEMA = {
  length: is.positiveInteger,
  lowercase: is.boolean,
  uppercase: is.boolean,
  digits: is.boolean,
  symbols: is.boolean
}

const PASSWORD_DEFAULTS = { length: 20, lowercase: true, uppercase: true, digits: true, symbols: true }

// Cryptographically secure random index in [0, size)
function secureIndex (size) {
  // Keep only complete groups of size to avoid modulo bias
  const limit = 0x100000000 - (0x100000000 % size)
  const value = new Uint32Array(1)
  do {
    globalThis.crypto.getRandomValues(value)
  } while (value[0] >= limit)
  return value[0] % size
}

export const random = {

  integer (min, max) {
    assert.all([
      { value: min, validator: is.integer, message: 'min must be an integer' },
      { value: max, validator: is.integer, message: 'max must be an integer' },
      { value: max, validator: (v) => v >= min, message: 'max must be greater than or equal to min' }
    ])
    return Math.floor(Math.random() * (max - min + 1)) + min
  },

  number (min, max) {
    assert.all([
      { value: min, validator: is.number, message: 'min must be a number' },
      { value: max, validator: is.number, message: 'max must be a number' },
      { value: max, validator: (v) => v >= min, message: 'max must be greater than or equal to min' }
    ])
    return Math.random() * (max - min) + min
  },

  choice (array) {
    assert.that(array, is.nonEmptyArray, 'array must be a non-empty array')
    return array[Math.floor(Math.random() * array.length)]
  },

  sample (generator, count) {
    assert.all([
      { value: generator, validator: is.function, message: 'generator must be a function' },
      { value: count, validator: is.nonNegativeInteger, message: 'count must be a non-negative integer' }
    ])
    return Array.from({ length: count }, () => generator())
  },

  shuffle (array) {
    assert.that(array, is.array, 'array must be an array')
    const result = [...array]
    for (let i = result.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1))
      ;[result[i], result[j]] = [result[j], result[i]]
    }
    return result
  },

  uuid () {
    assert.that(globalThis.crypto?.randomUUID, is.function, 'crypto.randomUUID is unavailable')
    return globalThis.crypto.randomUUID()
  },

  password (options) {
    const settings = object.defaults(PASSWORD_DEFAULTS, options)
    assert.that(settings, (v) => conform.schema(v, PASSWORD_OPTIONS_SCHEMA), 'invalid password options')
    const { length } = settings
    const charsets = Object.keys(PASSWORD_CHARSETS).filter(key => settings[key]).map(key => PASSWORD_CHARSETS[key])
    assert.that(charsets, is.nonEmptyArray, 'at least one character category must be enabled')
    assert.that(length, (v) => v >= charsets.length, 'length must be at least the number of enabled character categories')
    assert.that(globalThis.crypto?.getRandomValues, is.function, 'crypto.getRandomValues is unavailable')
    const alphabet = charsets.flat()
    const result = new Array(length)
    for (let i = 0; i < length; i++) {
      const chars = charsets[i] ?? alphabet
      result[i] = chars[secureIndex(chars.length)]
    }
    // Secure Fisher-Yates shuffle randomizes the positions of the required characters
    for (let i = result.length - 1; i > 0; i--) {
      const j = secureIndex(i + 1)
      ;[result[i], result[j]] = [result[j], result[i]]
    }
    return result.join('')
  }

}
