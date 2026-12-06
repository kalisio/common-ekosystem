import { assert, ensure, is } from '../predicates/index.js'

// RFC 6901 array index: no sign and no leading zero, as in schema.get()
const ARRAY_INDEX = /^(?:0|[1-9]\d*)$/
// Characters that end an unquoted property name
const SEPARATORS = new Set(['.', '[', ']'])
// Characters that must be quoted: a slash suggests a JSON Pointer without its
// leading slash, and a backslash an escape sequence
const QUOTED_ONLY = /[/\\]/
const QUOTES = new Set(['"', "'"])

function invalid (value, reason, position) {
  return `Invalid property path ${JSON.stringify(value)}: ${reason} at position ${position}`
}

function parsePointer (value) {
  // RFC 6901 only allows ~ in the ~0 and ~1 escape sequences
  ensure.that(value, v => !/~(?![01])/.test(v), `Invalid JSON Pointer: ${value}`)
  // A single pass decodes ~01 as ~1, as the RFC requires
  return value.slice(1).split('/').map(segment => segment.replace(/~[01]/g, escape => escape === '~1' ? '/' : '~'))
}

// Reads a non-empty unquoted property name and returns the position that follows it
function readName (value, start, segments) {
  let end = start
  while (end < value.length && !SEPARATORS.has(value[end])) end++
  const name = value.slice(start, end)
  ensure.that(name, v => v.length > 0, invalid(value, 'missing property name', start))
  ensure.that(name, v => !QUOTED_ONLY.test(v), invalid(value, 'property names containing / or \\ must be quoted', start))
  segments.push(name)
  return end
}

// Reads an array index or a quoted property name between brackets and returns
// the position that follows the closing bracket
function readBracket (value, start, segments) {
  const quote = value[start + 1]
  if (!QUOTES.has(quote)) {
    const end = value.indexOf(']', start)
    ensure.that(end, v => v !== -1, invalid(value, 'unclosed bracket', start))
    const index = value.slice(start + 1, end)
    ensure.that(index, v => ARRAY_INDEX.test(v), invalid(value, 'expected an array index or a quoted property name', start + 1))
    segments.push(index)
    return end + 1
  }
  let name = ''
  let position = start + 2
  while (position < value.length && value[position] !== quote) {
    // A backslash escapes the next character, as in Lodash
    if (value[position] === '\\') position++
    if (position < value.length) name += value[position]
    position++
  }
  ensure.that(position, v => v < value.length, invalid(value, 'unterminated quoted property name', start + 1))
  ensure.that(value[position + 1], v => v === ']', invalid(value, 'expected ]', position + 1))
  segments.push(name)
  return position + 2
}

function parseNotation (value) {
  const segments = []
  let position = 0
  for (;;) {
    // A path starts with a name or a bracket, and a dot is always followed by a name
    if (position > 0 || value[0] !== '[') position = readName(value, position, segments)
    while (value[position] === '[') position = readBracket(value, position, segments)
    if (position === value.length) return segments
    ensure.that(value[position], v => v === '.', invalid(value, `unexpected ${value[position]}`, position))
    position++
  }
}

function toSegments (value) {
  if (is.array(value)) {
    // Copy first to check holes and keep property keys from being coerced during traversal
    const segments = Array.from(value)
    ensure.that(segments, v => is.arrayOf(v, is.string), 'path segments must be strings')
    return segments
  }
  assert.that(value, is.string, 'path must be a string or an array of strings')
  if (value === '') return []
  return value.startsWith('/') ? parsePointer(value) : parseNotation(value)
}

function escapeSegment (segment) {
  return segment.replace(/[~/]/g, character => character === '~' ? '~0' : '~1')
}

function startsWith (segments, prefix) {
  return prefix.length <= segments.length && prefix.every((segment, index) => segment === segments[index])
}

export const path = {

  parse (value) {
    return toSegments(value)
  },

  toPointer (value) {
    return toSegments(value).map(segment => `/${escapeSegment(segment)}`).join('')
  },

  isWithin (value, ancestor) {
    return startsWith(toSegments(value), toSegments(ancestor))
  },

  overlaps (value, other) {
    const segments = toSegments(value)
    const otherSegments = toSegments(other)
    return startsWith(segments, otherSegments) || startsWith(otherSegments, segments)
  }
}
