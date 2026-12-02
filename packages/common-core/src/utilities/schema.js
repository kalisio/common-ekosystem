import { assert, ensure, is } from '../predicates/index.js'
import { cast } from './cast.js'

const REFERENCES = new Set(['$ref', '$dynamicRef', '$recursiveRef'])
const RELATIONAL_KEYWORDS = new Set([
  ...REFERENCES, 'dependentRequired', 'dependentSchemas', 'dependencies', 'minProperties',
  'allOf', 'anyOf', 'oneOf', 'not', 'if', 'then', 'else', 'const', 'enum'
])
// Keywords that only depend on which properties are present
const PRESENCE_KEYWORDS = new Set(['minProperties', 'dependentRequired', 'dependencies'])
const SCHEMA_MAPS = new Set(['$defs', 'definitions', 'properties', 'patternProperties', 'dependentSchemas'])
const SCHEMA_LISTS = new Set(['allOf', 'anyOf', 'oneOf', 'prefixItems'])
const SUBSCHEMAS = new Set([
  'additionalProperties', 'unevaluatedProperties', 'propertyNames', 'additionalItems',
  'unevaluatedItems', 'contains', 'not', 'if', 'then', 'else', 'contentSchema'
])

function isSchema (value) {
  return is.boolean(value) || is.plainObject(value)
}

function ownValue (object, key) {
  const descriptor = Object.getOwnPropertyDescriptor(object, key)
  if (!descriptor) return undefined
  ensure.that(descriptor, d => Object.hasOwn(d, 'value'), 'Expected an own JSON data property')
  return descriptor.value
}

function cloneJson (value, ancestors = new Set()) {
  if (value === null || is.boolean(value) || is.string(value) || is.number(value)) return value
  ensure.that(value, v => is.array(v) || is.plainObject(v), 'Expected only JSON data')
  ensure.that(value, v => !ancestors.has(v), 'JSON data must not contain cycles')
  ancestors.add(value)
  const cloneProperty = key => cloneJson(ownValue(value, key), ancestors)
  const result = is.array(value)
    ? Array.from({ length: value.length }, (_, index) => cloneProperty(index))
    : Object.fromEntries(Object.keys(value).map(key => [key, cloneProperty(key)]))
  ancestors.delete(value)
  return result
}

// Code unit order, like the default sort, so inferred schemas do not depend on the locale
function compareStrings (a, b) {
  if (a < b) return -1
  return a > b ? 1 : 0
}

function inferArray (value) {
  if (value.length === 0) return { type: 'array' }
  if (value.length === 1) return { type: 'array', items: inferValue(value[0]) }
  const variants = new Map()
  for (const item of value) {
    const inferred = inferValue(item)
    variants.set(JSON.stringify(inferred), inferred)
  }
  const items = [...variants.keys()].sort(compareStrings).map(key => variants.get(key))
  return { type: 'array', items: items.length === 1 ? items[0] : { anyOf: items } }
}

function inferValue (value) {
  if (value === null) return { type: 'null' }
  if (is.array(value)) return inferArray(value)
  if (is.plainObject(value)) {
    const properties = Object.fromEntries(Object.keys(value).sort(compareStrings).map(key => [key, inferValue(value[key])]))
    return { type: 'object', properties }
  }
  // JSON Schema integers include integral numbers outside the safe integer range.
  return { type: Number.isInteger(value) ? 'integer' : typeof value }
}

function parsePointer (path) {
  ensure.that(path, is.string, 'Schema paths must be JSON Pointer strings')
  if (path === '') return []
  ensure.that(path, v => v.startsWith('/') && !/~(?![01])/.test(v), `Invalid JSON Pointer: ${path}`)
  return path.slice(1).split('/').map(segment => segment.replace(/~1/g, '/').replace(/~0/g, '~'))
}

function propertySchema (source, key) {
  if (!is.plainObject(source)) return undefined
  const properties = ownValue(source, 'properties')
  return is.plainObject(properties) ? ownValue(properties, key) : undefined
}

function itemSchema (source, key) {
  if (!/^(0|[1-9]\d*)$/.test(key)) return undefined
  // An index outside the safe integer range is beyond any JavaScript tuple.
  const index = cast.integer(key, Infinity)
  const items = ownValue(source, 'items')
  const prefixItems = ownValue(source, 'prefixItems')
  if (is.array(prefixItems)) return index < prefixItems.length ? ownValue(prefixItems, key) : items
  if (is.array(items)) return index < items.length ? ownValue(items, key) : ownValue(source, 'additionalItems')
  return items
}

function applyDefaults (source, value) {
  if (!is.plainObject(source)) return value
  const current = value === undefined ? ownValue(source, 'default') : value
  const properties = ownValue(source, 'properties')
  if (!is.plainObject(properties) || (current !== undefined && !is.plainObject(current))) return current
  const result = current ?? {}
  for (const [key, subschema] of Object.entries(properties)) {
    const previous = ownValue(result, key)
    const next = applyDefaults(subschema, previous)
    if (previous === next) continue
    Object.defineProperty(result, key, {
      value: next,
      writable: true,
      enumerable: true,
      configurable: true
    })
  }
  return current === undefined && is.emptyObject(result) ? undefined : result
}

function select (selection, segments) {
  for (const [index, segment] of segments.entries()) {
    if (selection.get(segment) === true) return
    if (index === segments.length - 1) selection.set(segment, true)
    else {
      if (!selection.has(segment)) selection.set(segment, new Map())
      selection = selection.get(segment)
    }
  }
}

function makeSelection (source, paths) {
  const selection = new Map()
  for (const path of paths) {
    const segments = parsePointer(path)
    const target = segments.reduce(propertySchema, source)
    ensure.that(target, v => v !== undefined, `Unknown schema property in JSON Pointer: ${path}`, RangeError)
    if (segments.length > 0) select(selection, segments)
  }
  return selection
}

function matchesAny (patterns, names) {
  return Object.keys(patterns).some(pattern => {
    const expression = new RegExp(pattern, 'u')
    return names.some(name => expression.test(name))
  })
}

function isProjectable (keyword, value, removed, changed) {
  // A pattern matching a projected property would still constrain its removed parts
  if (keyword === 'patternProperties') return changed.length === 0 || !matchesAny(value, changed)
  if (!RELATIONAL_KEYWORDS.has(keyword)) return true
  // Presence constraints still hold when no property disappears at this level
  if (removed || !PRESENCE_KEYWORDS.has(keyword)) return false
  return keyword !== 'dependencies' || Object.values(value).every(dependency => is.array(dependency))
}

function checkProjectable (source, removed, changed, root) {
  for (const [keyword, value] of Object.entries(source)) {
    ensure.that(value, v => isProjectable(keyword, v, removed, changed),
      `Unsupported JSON Schema keyword for projection: ${keyword}`)
  }
  ensure.that(source, v => root || !Object.hasOwn(v, '$id'), 'Cannot project a schema with a nested $id')
}

// Omit only drops the names it removed, pick only keeps the names it selected
function projectRequired (required, properties, projected, pick) {
  return required.filter(name => Object.hasOwn(projected, name) || (!pick && !Object.hasOwn(properties, name)))
}

function projectProperties (source, selection, pick, root = false) {
  ensure.that(source, is.plainObject, 'Property projection requires a JSON Schema object')
  const properties = ownValue(source, 'properties') ?? {}
  ensure.that(properties, is.plainObject, 'Schema properties must be an object')
  const entries = []
  for (const [name, subschema] of Object.entries(properties)) {
    const selected = selection.get(name)
    if (selected instanceof Map) entries.push([name, projectProperties(subschema, selected, pick)])
    else if ((selected === true) === pick) entries.push([name, subschema])
  }

  const removed = entries.length < Object.keys(properties).length
  const changed = entries.filter(([name, subschema]) => subschema !== ownValue(properties, name)).map(([name]) => name)
  if (!removed && changed.length === 0) return source
  checkProjectable(source, removed, changed, root)

  const result = { ...source, properties: Object.fromEntries(entries) }
  delete result.default
  delete result.examples
  if (removed && Object.hasOwn(source, 'required')) {
    const required = projectRequired(source.required, properties, result.properties, pick)
    if (required.length) result.required = required
    else delete result.required
  }
  return result
}

function referenceTarget (source, segments) {
  return segments.reduce((node, key) =>
    is.plainObject(node) || is.array(node) ? ownValue(node, key) : undefined, source)
}

function decodeFragment (reference) {
  try {
    return decodeURIComponent(reference.slice(1))
  } catch {
    throw new TypeError(`Invalid JSON Schema reference: ${reference}`)
  }
}

function resourceUri (value) {
  if (!is.url(value)) return null
  // URI resolvers can treat percent-encoded unreserved characters as literal.
  const normalized = value.replace(/%[\da-f]{2}/gi, escape => {
    const character = String.fromCharCode(parseInt(escape.slice(1), 16))
    return /^[a-z\d._~-]$/i.test(character) ? character : escape.toUpperCase()
  })
  const uri = new URL(normalized)
  uri.hash = ''
  return uri.href
}

function checkReference (keyword, value, original, projected, base) {
  if (keyword === '$ref') {
    const resource = resourceUri(value)
    if (resource !== null && resource !== base) return undefined
  }
  ensure.that(value, v => keyword === '$ref' && is.string(v) && (v === '#' || v.startsWith('#/')),
    `Unsupported JSON Schema reference for projection: ${keyword} ${value}`)
  const segments = parsePointer(decodeFragment(value))
  const target = referenceTarget(original, segments)
  ensure.that(target, v => isSchema(v) && v === referenceTarget(projected, segments),
    `JSON Schema $ref target changed during projection: ${value}`)
  return target
}

function checkReferences (original, projected) {
  const id = is.plainObject(original) ? ownValue(original, '$id') : undefined
  const checkTargets = projected !== original || id !== undefined
  const base = resourceUri(id)
  const visited = new Set()
  function visit (source) {
    if (!is.plainObject(source) || visited.has(source)) return
    visited.add(source)
    ensure.that(source, v => v === projected || !Object.hasOwn(v, '$id'),
      'Cannot retain a nested $id in a projected schema')
    for (const [keyword, value] of Object.entries(source)) {
      if (checkTargets && REFERENCES.has(keyword)) visit(checkReference(keyword, value, original, projected, base))
      else if (SCHEMA_MAPS.has(keyword) || keyword === 'dependencies') Object.values(value).forEach(visit)
      else if (SCHEMA_LISTS.has(keyword) || (keyword === 'items' && is.array(value))) value.forEach(visit)
      else if (SUBSCHEMAS.has(keyword) || keyword === 'items') visit(value)
    }
  }
  visit(projected)
}

function project (source, paths, pick) {
  assert.that(source, isSchema, 'Expected a JSON Schema object or boolean')
  assert.that(paths, is.array, 'Schema paths must be an array')
  const original = cloneJson(source)
  const selection = makeSelection(original, paths)
  // The root JSON Pointer is the only one without segments
  const root = paths.includes('')
  ensure.that(root, v => pick || !v, 'Cannot omit the root JSON Pointer')
  const unchanged = root || (!pick && selection.size === 0)
  const projected = unchanged ? original : projectProperties(original, selection, pick, true)
  checkReferences(original, projected)
  if (is.plainObject(projected)) delete projected.$id
  return projected
}

export const schema = {

  infer (value) {
    return inferValue(cloneJson(value))
  },

  pick (source, paths) {
    return project(source, paths, true)
  },

  omit (source, paths) {
    return project(source, paths, false)
  },

  get (source, path) {
    assert.that(source, isSchema, 'Expected a JSON Schema object or boolean')
    let current = source
    for (const segment of parsePointer(path)) {
      if (!is.plainObject(current)) return undefined
      current = propertySchema(current, segment) ?? itemSchema(current, segment)
    }
    return isSchema(current) ? cloneJson(current) : undefined
  },

  defaults (source, value) {
    assert.that(source, isSchema, 'Expected a JSON Schema object or boolean')
    const snapshot = value === undefined ? undefined : cloneJson(value)
    return applyDefaults(cloneJson(source), snapshot)
  }
}
