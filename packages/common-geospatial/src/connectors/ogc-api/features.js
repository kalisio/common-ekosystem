import { cast } from '@kalisio/common-core/utilities'
import { is, optional } from '@kalisio/common-core/predicates'
import { isValidBBox, normalizeCrsName } from '../../foundation/index.js'
import {
  MEDIA_TYPES,
  READ_OPTIONS_SCHEMA,
  assertConformance,
  assertLandingPage,
  findLink,
  getConformance,
  getLandingPage,
  linkTarget,
  readJson
} from './ogc-api-helpers.js'
import { assertOptions, horizontalExtent, invalid, resolveHref } from '../helpers.js'

export const CONFORMANCE = {
  core: 'http://www.opengis.net/spec/ogcapi-features-1/1.0/conf/core',
  geojson: 'http://www.opengis.net/spec/ogcapi-features-1/1.0/conf/geojson',
  oas30: 'http://www.opengis.net/spec/ogcapi-features-1/1.0/conf/oas30'
}

// Identifiers of the Core bounding box CRS. Mind the versions: CRS84 is
// published under OGC/1.3, CRS84h (with heights) under OGC/0.
const CRS84 = 'http://www.opengis.net/def/crs/OGC/1.3/CRS84'
const CRS84H = 'http://www.opengis.net/def/crs/OGC/0/CRS84h'
// Media types of items, in order of preference.
const ITEM_TYPES = ['application/geo+json', MEDIA_TYPES.json]
// Guard against servers whose `next` links loop or never end.
const MAX_COLLECTION_PAGES = 100

const DISCOVER_OPTIONS_SCHEMA = {
  ...READ_OPTIONS_SCHEMA,
  conformance: optional(is.plainObject),
  collections: optional(is.plainObject)
}

function assertCollections (document) {
  if (!is.plainObject(document) || !is.array(document.collections)) {
    throw invalid('not an OGC API Features collections document')
  }
}

// Every page of the collections, as [{ document, url }], from a pre-fetched
// first page or the server. `next` links are resolved against the URL of the
// page holding them, and each page keeps its URL, against which the links of
// its own collections must be resolved. A page seen twice, or more than
// MAX_COLLECTION_PAGES pages, makes the document invalid rather than the
// result incomplete.
async function readCollections (root, prefetched, collectionsUrl, transport) {
  const pages = []
  const seen = new Set()
  let url = collectionsUrl
  let document = prefetched
  while (url) {
    if (seen.has(url)) throw invalid('OGC API collections pagination loops back to a visited page')
    if (seen.size >= MAX_COLLECTION_PAGES) throw invalid(`OGC API collections span more than ${MAX_COLLECTION_PAGES} pages`)
    seen.add(url)
    document ??= await readJson(url, transport, MEDIA_TYPES.json, root)
    assertCollections(document)
    pages.push({ document, url })
    const next = findLink(document.links, 'next', MEDIA_TYPES.json)
    if (!next) break
    url = resolveHref(next.href, url)
    document = undefined
  }
  return pages
}

function decodeCollection (raw, baseUrl, sharedCrs) {
  if (!is.plainObject(raw) || !is.nonEmptyString(raw.id)) throw invalid('OGC API collection without id')
  const collection = { id: raw.id, title: raw.id, itemType: 'feature' }
  if (is.nonEmptyString(raw.title)) collection.title = raw.title
  if (is.nonEmptyString(raw.itemType)) collection.itemType = raw.itemType
  if (is.nonEmptyString(raw.description)) collection.description = raw.description
  const extent = decodeSpatialExtent(raw.extent?.spatial)
  if (extent) collection.extent = extent
  const interval = decodeTemporalExtent(raw.extent?.temporal)
  if (interval) collection.interval = interval
  // CRS (Part 2), as for WFS: crs and storageCrs are normalized, to compare
  // and look up projections; crsUris and storageCrsUri keep the URIs as
  // advertised, to send back in the crs query parameter. Without any, Core
  // only offers CRS84.
  const references = cast.array(raw.crs, []).flatMap((uri) => {
    if (uri === '#/crs') return sharedCrs
    return [uri]
  })
  const uris = [...new Set(references.filter(is.nonEmptyString))]
  if (uris.length > 0) {
    collection.crsUris = uris
    collection.crs = [...new Set(uris.map(normalizeCrsName))]
  }
  if (is.nonEmptyString(raw.storageCrs)) {
    collection.storageCrsUri = raw.storageCrs
    collection.storageCrs = normalizeCrsName(raw.storageCrs)
  }
  // The items of the collection, GeoJSON first, resolved against the
  // collections URL.
  const items = findLink(raw.links, 'items', ITEM_TYPES)
  if (items) collection.itemsUrl = resolveHref(items.href, baseUrl)
  if (is.array(raw.links)) collection.links = raw.links
  return collection
}

// Core bounding boxes are in CRS84 (lon/lat, four numbers) or CRS84h
// (lon/lat/height, six numbers), checked with isValidBBox(): south <= north,
// while west > east is kept across the antimeridian. A declared CRS must match
// the dimension of the box; without one, CRS84 is the default, and a six
// numbers box is still read as CRS84h rather than lost. The first box is the
// overall extent, the next ones describing finer areas; it is reduced to 2D.
// Other CRS need the CRS extension and are left out.
function decodeSpatialExtent (spatial) {
  const crs = spatial?.crs
  if (crs !== undefined && crs !== CRS84 && crs !== CRS84H) return undefined
  const box = spatial?.bbox?.[0]
  if (!isValidBBox(box)) return undefined
  if (crs === CRS84 && box.length !== 4) return undefined
  if (crs === CRS84H && box.length !== 6) return undefined
  return horizontalExtent(box)
}

// First interval, [start, end] with null for an open bound (Gregorian TRS).
// Bounds must be strings or null. As for the bounding box, only the first
// interval is kept: it is the overall one, the next ones being finer.
function decodeTemporalExtent (temporal) {
  const interval = temporal?.interval?.[0]
  if (!is.arrayOfLength(interval, 2)) return undefined
  const bounds = interval.map((bound) => bound ?? null)
  if (bounds.every((bound) => bound === null || is.nonEmptyString(bound))) return bounds
}

export const ogcApiFeatures = {

  async discover (input, options = {}) {
    assertOptions(input, options, DISCOVER_OPTIONS_SCHEMA)
    const { landingPage, conformance, collections, ...transport } = options
    const landing = landingPage ?? await getLandingPage(input, transport)
    assertLandingPage(landing)
    const collectionsUrl = linkTarget(input, landing, 'data', MEDIA_TYPES.json, 'collections')
    const [conformanceDocument, pages] = await Promise.all([
      conformance ?? getConformance(input, { ...transport, landingPage: landing }),
      readCollections(input, collections, collectionsUrl, transport)
    ])
    assertConformance(conformanceDocument)
    // The connector relies on Features Core: a service that does not declare it
    // is not an OGC API Features implementation.
    if (!conformanceDocument.conformsTo.includes(CONFORMANCE.core)) {
      throw invalid('OGC API Features Core conformance is missing')
    }
    // Part 2: a collection may refer to the CRS list of the collections
    // document holding it with '#/crs', a JSON Pointer into that very page:
    // each page is interpreted on its own, and a page without such a list
    // gives such collections no CRS rather than those of another page.
    const result = {
      conformsTo: conformanceDocument.conformsTo,
      collections: pages.flatMap(({ document, url }) => {
        const sharedCrs = cast.array(document.crs, [])
        return document.collections.map((raw) => decodeCollection(raw, url, sharedCrs))
      })
    }
    if (is.nonEmptyString(landing.title)) result.title = landing.title
    if (is.nonEmptyString(landing.description)) result.description = landing.description
    return result
  },

  async getCollections (input, options = {}) {
    assertOptions(input, options, READ_OPTIONS_SCHEMA)
    const { landingPage, ...transport } = options
    const target = linkTarget(input, landingPage, 'data', MEDIA_TYPES.json, 'collections')
    const document = await readJson(target, transport, MEDIA_TYPES.json, input)
    assertCollections(document)
    return document
  }

}
