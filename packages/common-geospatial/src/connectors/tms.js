import { is, optional } from '@kalisio/common-core/predicates'
import { cast, dom } from '@kalisio/common-core/utilities'
import { xml } from '@kalisio/common-core/io/xml'
import { hasProjection, isValidBBox, normalizeCrsName, reprojectBBox } from '../foundation/index.js'
import { assertOptions, assertSupportedVersion, invalid, isDocument, resolveHref, TRANSPORT_SCHEMA, transportFor, withParams, zoomTemplate } from './helpers.js'

const { attribute, child, children, text } = dom

const SERVICE = 'TMS'
const VERSIONS = ['1.0.0']

const DISCOVER_OPTIONS_SCHEMA = {
  ...TRANSPORT_SCHEMA,
  service: optional(isDocument),
  details: optional(is.plainObject)
}

function readXml (input, target, options) {
  const { request, searchParams } = transportFor(input, target, options)
  return xml.read(withParams(target, searchParams), { request, output: 'dom' })
}

// TMS has no layer identifier: the last path segment of the TileMap URL
// ('roads@EPSG:900913@png' with GeoServer) is the closest thing to one.
function layerId (location) {
  const path = location.split(/[?#]/)[0]
  const segment = path.split('/').filter(Boolean).pop() ?? location
  try {
    return decodeURIComponent(segment)
  } catch {
    return segment
  }
}

function decodeTileMap (node, location, input, options) {
  const version = attribute(node, 'version')
  if (version) assertSupportedVersion(SERVICE, version, VERSIONS)
  const id = layerId(location)
  const srs = text(child(node, 'SRS'))
  const layer = { id, title: text(child(node, 'Title')) || id, scheme: 'tms' }
  if (srs) layer.crs = normalizeCrsName(srs)
  const description = text(child(node, 'Abstract'))
  if (description) layer.description = description

  // The bounding box is in the TileMap SRS, x first, reprojected to WGS84.
  // reprojectBBox() does not handle boxes crossing the antimeridian
  // (minx > maxx): rather than a wrong extent, such layers get none.
  const box = child(node, 'BoundingBox')
  const bbox = ['minx', 'miny', 'maxx', 'maxy'].map((name) => cast.number(attribute(box, name)))
  if (layer.crs && hasProjection(layer.crs) && isValidBBox(bbox) && bbox[0] <= bbox[2]) {
    layer.extent = reprojectBBox(bbox, layer.crs)
  }

  const origin = child(node, 'Origin')
  const originX = cast.number(attribute(origin, 'x'))
  const originY = cast.number(attribute(origin, 'y'))
  if (originX !== undefined && originY !== undefined) layer.origin = [originX, originY]

  const format = decodeTileFormat(child(node, 'TileFormat'))
  if (format) layer.format = format

  const tileSetsNode = child(node, 'TileSets')
  const profile = attribute(tileSetsNode, 'profile')
  if (profile) layer.profile = profile
  layer.tileSets = decodeTileSets(tileSetsNode, location)

  // Only the generated template carries searchParams, see discover().
  const template = tileTemplate(layer.tileSets, format?.extension)
  if (template) {
    const tileUrl = `${template.prefix}{z}/{x}/{y}.${format.extension}`
    const { searchParams } = transportFor(input, tileUrl, options)
    layer.tileUrl = withParams(tileUrl, searchParams, { preservePlaceholders: true })
    layer.minZoom = template.minZoom
    layer.maxZoom = template.maxZoom
  }
  return layer
}

function decodeTileFormat (node) {
  const format = {}
  const mimeType = attribute(node, 'mime-type')
  if (mimeType) format.mimeType = mimeType
  const extension = attribute(node, 'extension')
  if (extension) format.extension = extension
  const width = cast.number(attribute(node, 'width'))
  if (is.positiveInteger(width)) format.width = width
  const height = cast.number(attribute(node, 'height'))
  if (is.positiveInteger(height)) format.height = height
  if (is.nonEmptyObject(format)) return format
}

// TileSets with resolved hrefs, sorted by order; values that do not parse
// (missing href, negative or fractional order, non positive resolution) are
// left out of each entry. Hrefs are the base URLs advertised by the service,
// without searchParams: a caller building tile URLs from them, when no
// tileUrl could be generated, must add its own query parameters.
function decodeTileSets (node, location) {
  return children(node, 'TileSet').map((tileSet) => {
    const decoded = {}
    const href = attribute(tileSet, 'href')
    if (href) decoded.href = resolveHref(href, location)
    const order = cast.number(attribute(tileSet, 'order'))
    if (is.nonNegativeInteger(order)) decoded.order = order
    const unitsPerPixel = cast.number(attribute(tileSet, 'units-per-pixel'))
    if (unitsPerPixel > 0) decoded.unitsPerPixel = unitsPerPixel
    return decoded
  }).sort((a, b) => (a.order ?? Infinity) - (b.order ?? Infinity))
}

// A TMS tile is at '<TileSet href>/<x>/<y>.<extension>', and the zoom level of
// a TileSet is its order. zoomTemplate() only tells whether the hrefs share a
// prefix followed by consecutive integers; a {z} template is reliable only if
// each of those integers is the order of its TileSet ('…/roads/0' for order 0,
// not '…/roads/5'), the extension is known, and the prefix holds no query or
// fragment. Returns { prefix, minZoom, maxZoom }, or undefined.
function tileTemplate (tileSets, extension) {
  if (!extension || tileSets.length === 0) return undefined
  if (tileSets.some(({ href, order }) => href === undefined || order === undefined)) return undefined
  const zoom = zoomTemplate(tileSets.map(({ href }) => href))
  if (!zoom) return undefined
  const prefix = zoom.template.slice(0, -'{z}'.length)
  if (/[?#]/.test(prefix)) return undefined
  if (!tileSets.every(({ href, order }) => href === `${prefix}${order}`)) return undefined
  return { prefix, minZoom: zoom.minZoom, maxZoom: zoom.maxZoom }
}

export const tms = {

  async discover (input, options = {}) {
    assertOptions(input, options, DISCOVER_OPTIONS_SCHEMA)
    const { service, details = {} } = options
    const root = child(service ?? await readXml(input, input, options), 'TileMapService')
    if (!root) throw invalid('not a TMS TileMapService document')
    // The version attribute is optional in practice; it is checked when present.
    const version = attribute(root, 'version')
    if (version) assertSupportedVersion(SERVICE, version, VERSIONS)
    const hrefs = children(child(root, 'TileMaps'), 'TileMap').map((entry) => {
      const href = attribute(entry, 'href')
      if (!href) throw invalid('TMS TileMapService lists a TileMap without href')
      return href
    })
    const layers = await Promise.all(hrefs.map(async (href) => {
      const location = resolveHref(href, input)
      const tileMap = child(details[location] ?? details[href] ?? await readXml(input, location, options), 'TileMap')
      if (!tileMap) throw invalid(`not a TMS TileMap document: ${location}`)
      return decodeTileMap(tileMap, location, input, options)
    }))
    const result = { layers }
    if (version) result.version = version
    const title = text(child(root, 'Title'))
    if (title) result.title = title
    return result
  }

}
