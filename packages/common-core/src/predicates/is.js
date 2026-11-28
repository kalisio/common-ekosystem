import { assert } from './assert.js'

const FETCHABLE_PROTOCOLS = ['http:', 'https:', 'blob:', 'data:']
const PATH_SEGMENT_FORBIDDEN = /[\\/\p{Cc}]/u
const FILE_NAME_FORBIDDEN = /[<>:"|?*]/u
const RESERVED_FILE_NAME = /^(?:con|prn|aux|nul|conin\$|conout\$|(?:com|lpt)[1-9¹²³]) *(?:\.|$)/iu

export const is = {

  defined (value) {
    return value !== null && value !== undefined
  },

  nil (value) {
    return !is.defined(value)
  },

  object (value) {
    return is.defined(value) && typeof value === 'object'
  },

  plainObject (value) {
    if (value === null || typeof value !== 'object') return false
    return Object.getPrototypeOf(value) === Object.prototype
  },

  classInstance (value) {
    return !is.plainObject(value) && Object.prototype.toString.call(value) === '[object Object]'
  },

  instanceOf (value, constructor) {
    assert.that(constructor, is.function, 'constructor must be a function')
    return value instanceof constructor
  },

  symbol (value) {
    return typeof value === 'symbol'
  },

  emptyObject (value) {
    return is.plainObject(value) && Object.keys(value).length === 0
  },

  nonEmptyObject (value) {
    return is.plainObject(value) && Object.keys(value).length > 0
  },

  boolean (value) {
    return typeof value === 'boolean'
  },

  booleanTrue (value) {
    return value === true
  },

  booleanFalse (value) {
    return value === false
  },

  string (value) {
    return typeof value === 'string'
  },

  emptyString (value) {
    return is.string(value) && value.trim().length === 0
  },

  nonEmptyString (value) {
    return is.string(value) && value.trim().length > 0
  },

  safePropertyName (value) {
    return is.nonEmptyString(value) &&
      value !== '__proto__' &&
      value !== 'constructor' &&
      value !== 'prototype' &&
      !Object.hasOwn(Object.prototype, value)
  },

  safePathSegment (value) {
    return is.nonEmptyString(value) && value !== '.' && value !== '..' && !PATH_SEGMENT_FORBIDDEN.test(value)
  },

  safeFileName (value) {
    return is.safePathSegment(value) &&
      !FILE_NAME_FORBIDDEN.test(value) &&
      !value.startsWith(' ') &&
      !value.endsWith(' ') &&
      !value.endsWith('.') &&
      !RESERVED_FILE_NAME.test(value)
  },

  safeDirectoryName (value) {
    return is.safeFileName(value)
  },

  safeRelativePath (value) {
    // Also reject drive-relative paths such as C:notes.txt.
    return is.string(value) && !/^[a-z]:/i.test(value) && value.split('/').every(is.safePathSegment)
  },

  char (value) {
    return is.string(value) && /^.$/u.test(value)
  },

  hex (value) {
    return is.nonEmptyString(value) &&
      value.length % 2 === 0 &&
      /^[0-9a-fA-F]*$/.test(value)
  },

  dataUri (value) {
    if (!is.string(value)) return false
    return value.startsWith('data:') && value.includes(';base64,')
  },

  url (value, protocols) {
    if (value instanceof URL) value = value.href
    if (!is.string(value) || !URL.canParse(value)) return false
    return !Array.isArray(protocols) || protocols.includes(new URL(value).protocol)
  },

  authorityUrl (value) {
    if (value instanceof URL) value = value.href
    if (!is.string(value)) return false
    const regexp = /^([a-z][a-z0-9+.-]*:\/\/)([^/?#]+)(\/[^?#]*)?(\?[^#]*)?(#.*)?$/i
    const match = regexp.exec(value)
    if (!match) return false
    // Standard URL: validate once
    if (!match[2].includes(',')) return URL.canParse(value)
    // Multi-host URL: userinfo is only allowed on the first host,
    // so a ',' in a password must be percent-encoded (%2C)
    const [, prefix, authority, path = '', query = '', frag = ''] = match
    const hosts = authority.split(',')
    return hosts.every((host, i) => {
      if (!host) return false
      if (i > 0 && host.includes('@')) return false
      return URL.canParse(`${prefix}${host}${path}${query}${frag}`)
    })
  },

  fetchableUrl (value) {
    if (value instanceof URL) return FETCHABLE_PROTOCOLS.includes(value.protocol)
    if (!is.nonEmptyString(value) || !value.trim()) return false
    const base = globalThis.document?.baseURI ?? globalThis.location?.href
    return FETCHABLE_PROTOCOLS.includes(URL.parse(value, base)?.protocol)
  },

  email (value) {
    if (!is.string(value)) return false
    const regexp = /^[-!#$%&'*+/0-9=?A-Z^_a-z`{|}~](\.?[-!#$%&'*+/0-9=?A-Z^_a-z`{|}~])*@[a-zA-Z0-9](-?\.?[a-zA-Z0-9])*\.[a-zA-Z](-?[a-zA-Z0-9])+$/
    const [account, address] = value.split('@')
    if (!account || !address) return false
    if (account.length > 64) return false
    if (address.length > 255) return false
    if (address.split('.').some(part => part.length > 63)) return false
    return regexp.test(value)
  },

  regularExpression (value) {
    return value instanceof RegExp
  },

  number (value) {
    return typeof value === 'number' && !isNaN(value) && isFinite(value)
  },

  positive (value) {
    return is.number(value) && value > 0
  },

  nonPositive (value) {
    return is.number(value) && value <= 0
  },

  negative (value) {
    return is.number(value) && value < 0
  },

  nonNegative (value) {
    return is.number(value) && value >= 0
  },

  inRange (value, min, max) {
    assert.all([
      { value: min, validator: is.number, message: 'min must be a number' },
      { value: max, validator: is.number, message: 'max must be a number' },
      { value: max, validator: (v) => v >= min, message: 'max must be greater than or equal to min' }
    ])
    return is.number(value) && value >= min && value <= max
  },

  inRangeExclusive (value, min, max) {
    assert.all([
      { value: min, validator: is.number, message: 'min must be a number' },
      { value: max, validator: is.number, message: 'max must be a number' },
      { value: max, validator: (v) => v > min, message: 'max must be greater than min' }
    ])
    return is.number(value) && value > min && value < max
  },

  inRangeExclusiveMin (value, min, max) {
    assert.all([
      { value: min, validator: is.number, message: 'min must be a number' },
      { value: max, validator: is.number, message: 'max must be a number' },
      { value: max, validator: (v) => v > min, message: 'max must be greater than min' }
    ])
    return is.number(value) && value > min && value <= max
  },

  inRangeExclusiveMax (value, min, max) {
    assert.all([
      { value: min, validator: is.number, message: 'min must be a number' },
      { value: max, validator: is.number, message: 'max must be a number' },
      { value: max, validator: (v) => v > min, message: 'max must be greater than min' }
    ])
    return is.number(value) && value >= min && value < max
  },

  infinity (value) {
    return value === Infinity || value === -Infinity
  },

  positiveInfinity (value) {
    return value === Infinity
  },

  negativeInfinity (value) {
    return value === -Infinity
  },

  integer (value) {
    return Number.isSafeInteger(value)
  },

  positiveInteger (value) {
    return is.integer(value) && is.positive(value)
  },

  nonPositiveInteger (value) {
    return is.integer(value) && is.nonPositive(value)
  },

  negativeInteger (value) {
    return is.integer(value) && is.negative(value)
  },

  nonNegativeInteger (value) {
    return is.integer(value) && is.nonNegative(value)
  },

  date (value) {
    return value instanceof Date && !isNaN(value.getTime())
  },

  array (value) {
    return Array.isArray(value)
  },

  emptyArray (value) {
    return is.array(value) && value.length === 0
  },

  nonEmptyArray (value) {
    return is.array(value) && value.length > 0
  },

  arrayOfLength (value, length) {
    assert.that(length, is.nonNegativeInteger, 'length must be a non negative integer')
    return is.array(value) && value.length === length
  },

  arrayOfLengthAtLeast (value, minLength) {
    assert.that(minLength, is.nonNegativeInteger, 'minLength must be a non negative integer')
    return is.array(value) && value.length >= minLength
  },

  arrayOfLengthAtMost (value, maxLength) {
    assert.that(maxLength, is.nonNegativeInteger, 'maxLength must be a non negative integer')
    return is.array(value) && value.length <= maxLength
  },

  arrayOfLengthBetween (value, minLength, maxLength) {
    assert.all([
      { value: minLength, validator: is.nonNegativeInteger, message: 'minLength must be a non negative integer' },
      { value: maxLength, validator: is.nonNegativeInteger, message: 'maxLength must be a non negative integer' },
      { value: minLength, validator: (v) => v <= maxLength, message: 'minLength must be less than or equal to maxLength' }
    ])
    return is.array(value) && value.length >= minLength && value.length <= maxLength
  },

  arrayOf (value, validator) {
    assert.that(validator, is.function, 'validator must be a function')
    return is.array(value) && value.every(validator)
  },

  nonEmptyArrayOf (value, validator) {
    assert.that(validator, is.function, 'validator must be a function')
    return is.nonEmptyArray(value) && value.every(validator)
  },

  map (value) {
    return value instanceof Map
  },

  emptyMap (value) {
    return is.map(value) && value.size === 0
  },

  nonEmptyMap (value) {
    return is.map(value) && value.size > 0
  },

  set (value) {
    return value instanceof Set
  },

  emptySet (value) {
    return is.set(value) && value.size === 0
  },

  nonEmptySet (value) {
    return is.set(value) && value.size > 0
  },

  function (value) {
    return typeof value === 'function'
  },

  promise (value) {
    return value instanceof Promise
  },

  thenable (value) {
    return is.function(value?.then)
  },

  abortSignal (value) {
    return value instanceof AbortSignal
  },

  oneOf (value, allowedValues) {
    assert.that(allowedValues, is.nonEmptyArray, 'allowed values must be a non empty array')
    return allowedValues.includes(value)
  },

  empty (value) {
    if (is.nil(value)) return true
    if (is.string(value)) return is.emptyString(value)
    if (is.array(value)) return is.emptyArray(value)
    if (is.plainObject(value)) return is.emptyObject(value)
    if (is.map(value)) return is.emptyMap(value)
    if (is.set(value)) return is.emptySet(value)
    return false
  }

}
