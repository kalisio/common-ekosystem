import { assert, ensure, is, conform, optional } from '../predicates/index.js'
import { path as paths } from './path.js'
import { string } from './string.js'

// RFC 6901 array index, also bounded by the maximum array length of 2^32 - 1
const ARRAY_INDEX = /^(?:0|[1-9]\d*)$/
const MAX_ARRAY_LENGTH = 2 ** 32 - 1
// Marks a path that cannot be resolved, as opposed to an undefined value
const MISSING = Symbol('missing')

const CLONE_OPTIONS_SCHEMA = {
  plain: optional(is.boolean)
}

const SORT_OPTIONS_SCHEMA = {
  ignoreSpaces: optional(is.boolean),
  ignoreDiacritics: optional(is.boolean),
  ignoreCase: optional(is.boolean),
  locale: optional(is.string)
}

const NORMALIZE_OPTIONS_SCHEMA = {
  ...SORT_OPTIONS_SCHEMA,
  ignoredKeys: optional(is.array)
}

// Returns the own enumerable keys of an object, symbols included, except __proto__
// which would replace the prototype instead of creating a property when assigned
function ownKeys (obj) {
  return Reflect.ownKeys(obj).filter(key =>
    key !== '__proto__' && Object.prototype.propertyIsEnumerable.call(obj, key)
  )
}

function cloneValue (value, plain) {
  if (is.array(value)) return value.map(item => cloneValue(item, plain))
  if (is.plainObject(value)) {
    return Object.fromEntries(
      ownKeys(value).map(key => [key, cloneValue(value[key], plain)])
    )
  }
  if (value instanceof Date) return new Date(value)
  if (is.regularExpression(value)) return new RegExp(value)
  if (is.map(value)) return new Map(Array.from(value, ([key, item]) => [key, cloneValue(item, plain)]))
  if (is.set(value)) return new Set(Array.from(value, item => cloneValue(item, plain)))
  if (value instanceof ArrayBuffer) return value.slice(0)
  if (value instanceof DataView) {
    return new DataView(value.buffer.slice(value.byteOffset, value.byteOffset + value.byteLength))
  }
  // typed arrays: the generic slice is required as Buffer overrides it to share its memory
  if (ArrayBuffer.isView(value)) return Uint8Array.prototype.slice.call(value)
  // class instances are cloned with their prototype, without calling their constructor
  if (!plain && is.classInstance(value)) {
    const clone = Object.create(Object.getPrototypeOf(value))
    for (const key of ownKeys(value)) clone[key] = cloneValue(value[key], plain)
    return clone
  }
  // primitives, functions and any other object are returned as is
  return value
}

// Plain objects and arrays are the only containers that path-based methods traverse
function isContainer (value) {
  return is.plainObject(value) || is.array(value)
}

function isArrayIndex (segment) {
  return ARRAY_INDEX.test(segment) && Number(segment) < MAX_ARRAY_LENGTH
}

// Array elements are only reachable through their index, so that array properties
// such as length are never considered as children
function hasChild (container, segment) {
  if (is.array(container)) return isArrayIndex(segment) && Object.hasOwn(container, segment)
  return is.plainObject(container) && Object.hasOwn(container, segment)
}

// Checks a child without reading it. Reflect.has lets reactive proxies track a missing key
// without invoking an inherited getter.
function isChild (container, segment) {
  return isContainer(container) && Reflect.has(container, segment) && hasChild(container, segment)
}

function getChild (container, segment) {
  return isChild(container, segment) ? container[segment] : MISSING
}

// Whether assigning a missing property would not create an own data property, because the
// prototype chain defines an accessor or a read-only property with that name
function isShadowed (container, segment) {
  for (let prototype = Object.getPrototypeOf(container); prototype; prototype = Object.getPrototypeOf(prototype)) {
    const descriptor = Object.getOwnPropertyDescriptor(prototype, segment)
    if (descriptor) return !Object.hasOwn(descriptor, 'value') || !descriptor.writable
  }
  return false
}

function assign (container, segment, value) {
  // Assignment keeps reactive proxies informed, so the property is only defined when needed
  if (Object.hasOwn(container, segment) || !isShadowed(container, segment)) container[segment] = value
  else Object.defineProperty(container, segment, { value, writable: true, enumerable: true, configurable: true })
}

// Follows own properties along the segments, or returns MISSING at the first missing one
function resolve (source, segments) {
  let current = source
  for (const segment of segments) {
    current = getChild(current, segment)
    if (current === MISSING) break
  }
  return current
}

function checkSegment (container, segment, pointer) {
  ensure.that(segment, v => !is.array(container) || isArrayIndex(v), `Cannot set ${pointer}: ${segment} is not an array index`)
}

function sameValueZero (a, b) {
  return a === b || (Number.isNaN(a) && Number.isNaN(b))
}

// Own enumerable keys, symbols included. Unlike ownKeys, __proto__ is kept since it is only read.
function enumerableKeys (obj) {
  return Reflect.ownKeys(obj).filter(key => Object.prototype.propertyIsEnumerable.call(obj, key))
}

function isEqualProperties (a, b) {
  const keys = enumerableKeys(a)
  if (keys.length !== enumerableKeys(b).length) return false
  return keys.every(key => Object.prototype.propertyIsEnumerable.call(b, key) && isEqualValue(a[key], b[key]))
}

function isEqualArray (a, b) {
  if (a.length !== b.length) return false
  for (let index = 0; index < a.length; index++) {
    // A hole differs from an undefined element, as a missing property differs from an undefined value
    const own = Object.hasOwn(a, index)
    if (own !== Object.hasOwn(b, index) || (own && !isEqualValue(a[index], b[index]))) return false
  }
  return true
}

function matchUnordered (items, candidates, matches) {
  for (const item of items) {
    const index = candidates.findIndex(candidate => matches(item, candidate))
    if (index === -1) return false
    // Each candidate belongs to one pair. Its position is irrelevant.
    candidates[index] = candidates.at(-1)
    candidates.pop()
  }
  return true
}

function isEqualMap (a, b) {
  return a.size === b.size && matchUnordered(a, [...b], ([key, value], [otherKey, otherValue]) =>
    isEqualValue(key, otherKey) && isEqualValue(value, otherValue)
  )
}

function isEqualSet (a, b) {
  if (a.size !== b.size) return false
  // Members found in both sets match themselves.
  return matchUnordered([...a].filter(item => !b.has(item)), [...b].filter(item => !a.has(item)), isEqualValue)
}

function isEqualItems (a, b) {
  return a.length === b.length && Array.prototype.every.call(a, (item, index) => sameValueZero(item, b[index]))
}

function getBytes (view) {
  return new Uint8Array(view.buffer, view.byteOffset, view.byteLength)
}

// Compares the same kinds of values as cloneValue() copies
function isEqualValue (a, b) {
  if (sameValueZero(a, b)) return true
  if (!is.object(a) || !is.object(b) || Object.getPrototypeOf(a) !== Object.getPrototypeOf(b)) return false
  if (is.array(a)) return isEqualArray(a, b)
  if (is.plainObject(a)) return isEqualProperties(a, b)
  if (a instanceof Date) return sameValueZero(a.getTime(), b.getTime())
  if (is.regularExpression(a)) return a.source === b.source && a.flags === b.flags
  if (is.map(a)) return isEqualMap(a, b)
  if (is.set(a)) return isEqualSet(a, b)
  if (a instanceof ArrayBuffer) return isEqualItems(new Uint8Array(a), new Uint8Array(b))
  if (a instanceof DataView) return isEqualItems(getBytes(a), getBytes(b))
  if (ArrayBuffer.isView(a)) return isEqualItems(a, b)
  if (is.classInstance(a)) return isEqualProperties(a, b)
  // Any other object, such as a promise or a weak map, is only equal to itself
  return false
}

function normalizeObject (obj, options = {}) {
  if (!is.defined(obj)) return obj
  const ignoredKeys = options?.ignoredKeys ?? []
  const sortOptions = { ignoreDiacritics: false, ignoreCase: false, locale: options.locale }
  if (is.array(obj)) {
    return obj
      .map(v => normalizeObject(v, options))
      .sort((a, b) =>
        string.compare(JSON.stringify(a), JSON.stringify(b), sortOptions)
      )
  }
  if (is.plainObject(obj)) {
    return Object.fromEntries(
      Object.entries(obj)
        .filter(([key]) => !ignoredKeys.includes(key))
        .sort(([a], [b]) => string.compare(a, b, sortOptions))
        .map(([key, value]) => [
          key,
          normalizeObject(value, options)
        ])
    )
  }
  if (is.string(obj)) {
    return string.normalize(obj, options)
  }
  return obj
}

export const object = {

  clone (obj, options = {}) {
    assert.all([
      { value: obj, validator: is.defined, message: 'obj must be defined' },
      { value: options, validator: (v) => conform.schema(v, CLONE_OPTIONS_SCHEMA) }
    ])
    return cloneValue(obj, options.plain ?? false)
  },

  defaults (fallback, value = {}) {
    assert.all([
      { value: fallback, validator: is.plainObject, message: 'fallback must be an object' },
      { value, validator: is.plainObject, message: 'value must be an object' }
    ])
    function fill (fallback, value) {
      const result = {}
      for (const key of new Set([...ownKeys(fallback), ...ownKeys(value)])) {
        const base = fallback[key]
        const own = value[key]
        if (is.plainObject(base) && (is.plainObject(own) || own === undefined)) result[key] = fill(base, own === undefined ? {} : own)
        else result[key] = own === undefined ? cloneValue(base, false) : own
      }
      return result
    }
    return fill(fallback, is.plainObject(value) ? value : {}) // assert is off in prod
  },

  merge (target, source) {
    assert.all([
      { value: target, validator: is.plainObject, message: 'target must be an object' },
      { value: source, validator: is.plainObject, message: 'source must be an object' }
    ])
    if (target === source) return target
    function apply (target, source) {
      for (const key of ownKeys(source)) {
        const value = source[key]
        const own = Object.hasOwn(target, key)
        const current = own ? target[key] : undefined
        if (is.plainObject(current) && is.plainObject(value)) {
          if (current !== value) apply(current, value)
        } else if (!own || !Object.is(current, value)) {
          target[key] = cloneValue(value, false)
        }
      }
    }
    apply(target, source)
    return target
  },

  replace (target, source) {
    assert.all([
      { value: target, validator: is.plainObject, message: 'target must be an object' },
      { value: source, validator: is.plainObject, message: 'source must be an object' }
    ])
    if (target === source) return target
    for (const key of ownKeys(target)) delete target[key]
    for (const key of ownKeys(source)) {
      target[key] = cloneValue(source[key], false)
    }
    return target
  },

  normalize (obj, options = {}) {
    assert.all([
      { value: obj, validator: (v) => is.array(v) || is.plainObject(v), message: 'obj must be an array or a plain object' },
      { value: options, validator: (v) => conform.schema(v, NORMALIZE_OPTIONS_SCHEMA) }
    ])
    return normalizeObject(obj, options)
  },

  reorder (obj, property, options = {}) {
    assert.all([
      { value: obj, validator: is.plainObject, message: 'obj must be a plain object' },
      { value: property, validator: is.string, message: 'property must be a string' },
      { value: options, validator: (v) => conform.schema(v, SORT_OPTIONS_SCHEMA) }
    ])
    const compareValues = (a, b) => string.compare(a[property], b[property], options)
    return Object.fromEntries(
      Object.entries(obj).sort(([, a], [, b]) => compareValues(a, b))
    )
  },

  lookup (obj, path) {
    assert.all([
      { value: obj, validator: is.defined, message: 'obj must be defined' },
      { value: path, validator: is.nonEmptyString, message: 'path must be a non empty string' }
    ])
    return path.split('.').reduce((value, key) => value?.[key], obj)
  },

  get (source, path) {
    const value = resolve(source, paths.parse(path))
    return value === MISSING ? undefined : value
  },

  has (source, path) {
    const segments = paths.parse(path)
    // The last property is only checked, so that its getter is not invoked
    return segments.length === 0 || isChild(resolve(source, segments.slice(0, -1)), segments.at(-1))
  },

  set (target, path, value) {
    assert.that(target, isContainer, 'target must be a plain object or an array')
    const segments = paths.parse(path)
    const pointer = paths.toPointer(segments)
    ensure.all([
      { value: segments, validator: is.nonEmptyArray, message: 'Cannot replace the root value' },
      // Reject unsafe segments before creating any intermediate containers
      { value: segments, validator: v => !v.includes('__proto__'), message: `Unsafe property path: ${pointer}` }
    ])
    let container = target
    for (const [index, segment] of segments.slice(0, -1).entries()) {
      checkSegment(container, segment, pointer)
      let child = getChild(container, segment)
      if (child === MISSING || is.nil(child)) {
        assign(container, segment, isArrayIndex(segments[index + 1]) ? [] : {})
        // Read back so that reactive proxies return the wrapped container
        child = container[segment]
      } else {
        ensure.that(child, isContainer, `Cannot set ${pointer}: ${paths.toPointer(segments.slice(0, index + 1))} is not an object or an array`)
      }
      container = child
    }
    const last = segments.at(-1)
    checkSegment(container, last, pointer)
    assign(container, last, value)
    return target
  },

  unset (target, path) {
    assert.that(target, isContainer, 'target must be a plain object or an array')
    const segments = paths.parse(path)
    ensure.that(segments, is.nonEmptyArray, 'Cannot remove the root value')
    const parent = resolve(target, segments.slice(0, -1))
    const last = segments.at(-1)
    // Only own properties are removed, so that a path never reaches a prototype
    if (hasChild(parent, last)) delete parent[last]
    return target
  },

  isEqual (a, b) {
    return isEqualValue(a, b)
  },

  dotify (obj) {
    assert.that(obj, is.plainObject, 'obj must be a plain object')
    const result = {}
    function recurse (object, current) {
      for (const [key, value] of Object.entries(object)) {
        const newKey = current ? `${current}.${key}` : key
        if (is.nonEmptyObject(value)) {
          recurse(value, newKey) // it's a nested object, so do it again
        } else {
          result[newKey] = value // it's not an object, an array or {}, so set the property
        }
      }
    }
    recurse(obj)
    return result
  },

  sort (arr, property, options = {}) {
    assert.all([
      { value: arr, validator: is.array, message: 'arr must be an array' },
      { value: property, validator: is.string, message: 'property must be a string' },
      { value: options, validator: (v) => conform.schema(v, SORT_OPTIONS_SCHEMA) }
    ])
    return [...arr].sort((a, b) => string.compare(a[property], b[property], options))
  }
}
