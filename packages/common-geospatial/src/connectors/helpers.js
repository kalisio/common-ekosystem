import { assert, conform, is, optional } from '@kalisio/common-core/predicates'
import { url } from '@kalisio/common-core/utilities'

export const TRANSPORT_SCHEMA = {
  searchParams: optional(is.plainObject),
  request: optional(is.plainObject)
}

export function assertOptions (input, options, schema) {
  assert.all([
    { value: input, validator: is.nonEmptyString, message: 'input must be a non empty string' },
    { value: options, validator: (v) => conform.schema(v, schema), message: 'options must be a valid options object' }
  ])
}

export const isDocument = (value) => is.object(value) && value.nodeType === 9

export function horizontalExtent (box) {
  if (box.length === 6) return [box[0], box[1], box[3], box[4]]
  return [...box]
}

export function withParams (target, searchParams, options) {
  if (is.nonEmptyObject(searchParams)) return url.build(target, searchParams, options)
  return target
}

// Fetch can replay arbitrary custom headers on redirects. A response check
// would be too late to protect them.
export function requestOptions (request = {}) {
  if (request.headers || request.body || request.credentials === 'include' || request.referrer) {
    return { ...request, redirect: 'error' }
  }
  return request
}

// Compare each hop to the original service, never to the preceding page.
export function transportFor (root, target, { request = {}, searchParams }) {
  if (root === target || (is.url(root, ['http:', 'https:']) && url.isWithin(target, new URL(root).origin))) {
    return { request: requestOptions(request), searchParams }
  }
  const { signal, timeout, retries, retryDelay, maxRetryAfter, shouldRetry } = request
  return { request: { signal, timeout, retries, retryDelay, maxRetryAfter, shouldRetry, credentials: 'omit', referrerPolicy: 'no-referrer' } }
}

// --- Errors and versions ------------------------------------------------------

// Error codes shared by every connector. HTTP and parsing failures keep the
// codes of common-core (READ_FAILED, HTTP_ERROR, PARSE_FAILED).
export const ERROR_CODES = {
  INVALID_CAPABILITIES: 'INVALID_CAPABILITIES',
  UNSUPPORTED_VERSION: 'UNSUPPORTED_VERSION',
  OWS_EXCEPTION: 'OWS_EXCEPTION'
}

export function failure (code, message) {
  const error = new Error(message)
  error.code = code
  return error
}

// Throw UNSUPPORTED_VERSION unless `value` is one of `supported`. Versions are
// compared as written: capabilities documents always state them in full
// ('1.3.0'), and so must callers requesting a version.
export function assertSupportedVersion (service, value, supported) {
  if (!supported.includes(value)) {
    throw failure(ERROR_CODES.UNSUPPORTED_VERSION, `unsupported ${service} version ${value ?? '(none)'}, expected ${supported.join(' or ')}`)
  }
}

// --- Url -----------------------------------------------------------------------

// Resolve a possibly relative href against the URL of the document holding
// it, as a browser would. An absolute href is accepted even when the base is
// not a URL; anything that cannot be resolved makes the document invalid.
export function resolveHref (href, base) {
  const target = URL.parse(href, base) ?? URL.parse(href)
  if (!target) throw invalid(`cannot resolve href ${href.split(/[?#]/)[0]}`)
  if (!is.url(target, ['http:', 'https:']) || target.username || target.password) {
    throw invalid('invalid service link')
  }
  return target.href
}

export function invalid (message) {
  return failure(ERROR_CODES.INVALID_CAPABILITIES, message)
}

// --- Tile levels --------------------------------------------------------------

// Tile pyramids identify their levels with strings: '0', '1', ... but also
// 'EPSG:900913:0', 'EPSG:900913:1', ... (GeoServer gridsets). When every
// identifier is a common prefix followed by consecutive integers, a level is
// addressable from a zoom placeholder: return { template: '<prefix>{z}',
// minZoom, maxZoom }. Otherwise return undefined.
// The check is purely syntactic: the integers are whatever the identifiers
// end with, and callers must verify they match the zoom levels a protocol
// advertises (a TMS TileSet order, for instance) before relying on them.
export function zoomTemplate (identifiers) {
  if (!identifiers.length) return undefined
  const parts = identifiers.map((identifier) => {
    let index = identifier.length
    while (index > 0 && identifier[index - 1] >= '0' && identifier[index - 1] <= '9') index--
    if (index === identifier.length) return null
    return [identifier.slice(0, index), identifier.slice(index)]
  })
  if (parts.some((part) => !part)) return undefined
  const prefix = parts[0][0]
  const levels = parts.map((part) => parseInt(part[1], 10))
  const consistent = parts.every((part, index) =>
    part[0] === prefix && String(levels[index]) === part[1] && (index === 0 || levels[index] === levels[index - 1] + 1))
  if (!consistent) return undefined
  return { template: `${prefix}{z}`, minZoom: levels[0], maxZoom: levels.at(-1) }
}
