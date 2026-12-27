import { is, optional } from '@kalisio/common-core/predicates'
import { json } from '@kalisio/common-core/io/json'
import { assertOptions, invalid, resolveHref, TRANSPORT_SCHEMA, transportFor, withParams } from '../helpers.js'

// Relations may be written in their short registered form ('conformance') or
// as OGC URIs; both are accepted wherever a relation is matched.
const OGC_REL_PREFIX = 'http://www.opengis.net/def/rel/ogc/1.0/'

export const MEDIA_TYPES = {
  json: 'application/json'
}

// Options accepted by every OGC API function:
// - landingPage: a pre-fetched landing page, to follow its links;
// - searchParams: extra query parameters (API keys, ...), added to same-origin requests;
// - request: transport options for the common-core request operator
//   (headers, signal, timeout, retries, ...).
export const READ_OPTIONS_SCHEMA = {
  ...TRANSPORT_SCHEMA,
  landingPage: optional(is.plainObject)
}

// --- Links ---------------------------------------------------------------

function mediaType (type) {
  if (is.string(type)) return type.split(';')[0].trim().toLowerCase()
}

function relMatches (linkRel, rel) {
  return linkRel === rel || linkRel === OGC_REL_PREFIX + rel
}

// Find the link of relation `rel`. When `type` is given (a media type or a
// list in order of preference), a link of that type is preferred, then an
// untyped one; links of any other type (typically text/html alternates) are
// never returned. Media type parameters are ignored when matching.
export function findLink (links, rel, type) {
  if (!is.array(links)) return null
  const candidates = links.filter((link) =>
    is.plainObject(link) && is.nonEmptyString(link.href) && relMatches(link.rel, rel))
  if (type === undefined) return candidates[0] ?? null
  for (const wanted of [type].flat().map(mediaType)) {
    const match = candidates.find((link) => mediaType(link.type) === wanted)
    if (match) return match
  }
  return candidates.find((link) => link.type === undefined) ?? null
}

// The landing page is conceptually a directory: resolving 'collections'
// against 'https://host/api' must give 'https://host/api/collections', not
// 'https://host/collections' as plain RFC 3986 resolution would.
export function asDirectory (root) {
  const parsed = URL.parse(root)
  if (parsed) {
    if (!parsed.pathname.endsWith('/')) parsed.pathname += '/'
    return parsed.href
  }
  return root
}

// Target of `rel`:
// - with a landing page, the link it advertises, of the given type; a missing
//   link makes the landing page invalid, rather than an endpoint being
//   guessed (a landing page offering only an HTML link, which findLink()
//   ignores, has no JSON resource of that kind);
// - without one, the normative path `fallback` under the API root, which
//   avoids an extra round-trip.
export function linkTarget (root, landingPage, rel, type, fallback) {
  const base = asDirectory(root)
  if (landingPage) {
    assertLandingPage(landingPage)
    const link = findLink(landingPage.links, rel, type)
    if (!link) throw invalid(`OGC API landing page without ${rel} link`)
    return resolveHref(link.href, base)
  }
  return resolveHref(fallback, base)
}

// --- Transport -----------------------------------------------------------

// Read a JSON resource, asking for `accept` unless the caller sets an Accept
// header: OGC API servers commonly serve HTML to clients that do not ask for
// JSON explicitly. Headers may be given as an object, a Headers instance or
// tuples; Headers compares their names case-insensitively.
export function readJson (source, options = {}, accept = MEDIA_TYPES.json, root = source) {
  const { request, searchParams } = transportFor(root, source, options)
  const headers = new Headers(request.headers)
  if (!headers.has('Accept')) headers.set('Accept', accept)
  return json.read(withParams(source, searchParams), { request: { ...request, headers } })
}

export function assertConformance (document) {
  if (!is.plainObject(document) || !is.arrayOf(document.conformsTo, is.nonEmptyString)) {
    throw invalid('not an OGC API conformance document')
  }
}

// --- Resources -----------------------------------------------------------

// A landing page is a JSON object listing the API resources in `links`.
export function assertLandingPage (document) {
  if (!is.plainObject(document) || !is.array(document.links)) {
    throw invalid('not an OGC API landing page')
  }
}

// Read and validate the API landing page.
export async function getLandingPage (input, options = {}) {
  assertOptions(input, options, READ_OPTIONS_SCHEMA)
  const { searchParams, request } = options
  const document = await readJson(input, { searchParams, request })
  assertLandingPage(document)
  return document
}

// Read the conformance declaration, following the landing page link when
// provided, or using the conventional endpoint under the API root.
export async function getConformance (input, options = {}) {
  assertOptions(input, options, READ_OPTIONS_SCHEMA)
  const { landingPage, ...transport } = options
  const target = linkTarget(input, landingPage, 'conformance', MEDIA_TYPES.json, 'conformance')
  const document = await readJson(target, transport, MEDIA_TYPES.json, input)
  assertConformance(document)
  return document
}
