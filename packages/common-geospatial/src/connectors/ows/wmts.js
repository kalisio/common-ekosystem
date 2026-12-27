import { is } from '@kalisio/common-core/predicates'
import { cast, dom } from '@kalisio/common-core/utilities'
import { normalizeCrsName } from '../../foundation/index.js'
import { assertSupportedVersion, horizontalExtent, invalid, resolveHref, zoomTemplate } from '../helpers.js'
import { readCapabilities, readOwsBBox } from './ows-helpers.js'

const { attribute, child, children, text } = dom

const PROTOCOL = { service: 'WMTS', versions: ['1.0.0'], defaultVersion: '1.0.0' }
const ENCODINGS = ['KVP', 'REST']

// GetEncoding constraint values, as servers spell them: the WMTS standard
// writes 'KVP', 'RESTful' and 'SOAP'. SOAP is not supported here.
const ENCODING_NAMES = { kvp: 'KVP', rest: 'REST', restful: 'REST' }

const PLACEHOLDER = /\{[^{}]*\}/g
const TOKEN = /__wmts_placeholder_(\d+)__/g

// Resolve a ResourceURL template against the capabilities URL. URL resolution
// would encode its placeholders ({TileMatrix}, {TileRow}…), so they are
// swapped for tokens made of unreserved characters before resolving, then
// restored. A template starting with a placeholder is thus resolved like any
// relative path, against the directory of the capabilities URL. An absolute
// template is kept as written.
function resolveTemplate (template, base) {
  const placeholders = []
  const tokenized = template.replace(PLACEHOLDER, (placeholder) => `__wmts_placeholder_${placeholders.push(placeholder) - 1}__`)
  if (URL.canParse(tokenized)) {
    resolveHref(tokenized, base)
    return template
  }
  return resolveHref(tokenized, base).replace(TOKEN, (_, index) => placeholders[Number(index)])
}

const defined = (entries) => Object.fromEntries(Object.entries(entries).filter(([, value]) => value !== undefined))

function decodeCapabilities (document, baseUrl) {
  const root = child(document, 'Capabilities')
  const contents = child(root, 'Contents')
  // <Capabilities> is also the WCS 1.1 root: require the WMTS namespace, or
  // tile matrix sets when a static file omits namespaces.
  if (!root || !(/\/wmts\//.test(root.namespaceURI ?? '') || child(contents, 'TileMatrixSet'))) {
    throw invalid('not a WMTS capabilities document')
  }
  assertSupportedVersion(PROTOCOL.service, attribute(root, 'version'), PROTOCOL.versions)
  if (!contents) throw invalid('missing WMTS Contents element')
  const tileEndpoints = decodeGetTile(root, baseUrl)
  const layers = children(contents, 'Layer').map((node) => decodeLayer(node, baseUrl))
  const encodings = new Set(tileEndpoints.flatMap((endpoint) => endpoint.encodings))
  if (layers.some((layer) => layer.resourceUrls.some((resource) => resource.resourceType === 'tile'))) encodings.add('REST')
  const result = {
    version: attribute(root, 'version'),
    tileEndpoints,
    encodings: ENCODINGS.filter((name) => encodings.has(name)),
    layers,
    tileMatrixSets: children(contents, 'TileMatrixSet').map(decodeTileMatrixSet)
  }
  // No KVP endpoint advertised, no tileUrl: the capabilities URL is not
  // assumed to serve tiles.
  const kvp = tileEndpoints.find((endpoint) => endpoint.encodings.includes('KVP'))
  if (kvp) result.tileUrl = kvp.href
  const title = text(child(child(root, 'ServiceIdentification'), 'Title'))
  if (title) result.title = title
  return result
}

// Every GetTile endpoint, across all DCP and HTTP elements, with the encodings
// its GetEncoding constraint allows, normalized ('RESTful' as 'REST', case
// ignored), and its href resolved against the capabilities URL. An endpoint
// without constraint is assumed to be KVP; one allowing no supported encoding
// (SOAP only) is left out.
function decodeGetTile (root, baseUrl) {
  const operation = children(child(root, 'OperationsMetadata'), 'Operation')
    .find((node) => attribute(node, 'name') === 'GetTile')
  const gets = children(operation, 'DCP')
    .flatMap((dcp) => children(dcp, 'HTTP'))
    .flatMap((http) => children(http, 'Get'))
  const endpoints = []
  for (const get of gets) {
    const href = attribute(get, 'href')
    if (!href) continue
    const constraint = children(get, 'Constraint').find((node) => attribute(node, 'name')?.toLowerCase() === 'getencoding')
    let allowed = ['KVP']
    if (constraint) {
      allowed = children(child(constraint, 'AllowedValues'), 'Value')
        .map((value) => ENCODING_NAMES[text(value)?.toLowerCase()]).filter(is.string)
    }
    if (allowed.length > 0) endpoints.push({ href: resolveHref(href, baseUrl), encodings: [...new Set(allowed)] })
  }
  return endpoints
}

function decodeLayer (node, baseUrl) {
  const id = text(child(node, 'Identifier'))
  if (!id) throw invalid('WMTS layer without Identifier')
  const layer = {
    id,
    title: text(child(node, 'Title')) || id,
    formats: children(node, 'Format').map(text).filter(Boolean),
    styles: children(node, 'Style').map((style) => decodeStyle(style, baseUrl)).filter((style) => style.id),
    dimensions: children(node, 'Dimension').map(decodeDimension).filter((dimension) => dimension.name),
    tileMatrixSets: children(node, 'TileMatrixSetLink').map(decodeTileMatrixSetLink),
    // Every ResourceURL, tile and FeatureInfo alike, in document order: a
    // format may be listed for several resource types.
    resourceUrls: children(node, 'ResourceURL')
      .filter((resource) => attribute(resource, 'template'))
      .map((resource) => defined({
        format: attribute(resource, 'format'),
        resourceType: attribute(resource, 'resourceType'),
        template: resolveTemplate(attribute(resource, 'template'), baseUrl)
      }))
  }
  const description = text(child(node, 'Abstract'))
  if (description) layer.description = description
  // WGS84BoundingBox is CRS84: longitude first, no reprojection needed. It is
  // 2D by definition; a 3D one is reduced to its horizontal extent.
  const extent = readOwsBBox(child(node, 'WGS84BoundingBox'))
  if (extent) layer.extent = horizontalExtent(extent)
  return layer
}

function decodeStyle (node, baseUrl) {
  const id = text(child(node, 'Identifier'))
  const style = { id, title: text(child(node, 'Title')) || id }
  if (attribute(node, 'isDefault') === 'true') style.default = true
  const legendUrl = attribute(child(node, 'LegendURL'), 'href')
  if (legendUrl) style.legendUrl = resolveHref(legendUrl, baseUrl)
  return style
}

// Everything a Dimension declares; values are kept as written, as they may be
// instants, intervals or lists.
function decodeDimension (node) {
  // <Current> is an element in WMTS (an attribute in WMS 1.3.0).
  return defined({
    name: text(child(node, 'Identifier')),
    title: text(child(node, 'Title')) || undefined,
    description: text(child(node, 'Abstract')) || undefined,
    units: text(child(node, 'UOM')) || undefined,
    unitSymbol: text(child(node, 'UnitSymbol')) || undefined,
    default: text(child(node, 'Default')) || undefined,
    current: cast.boolean(text(child(node, 'Current'))),
    values: children(node, 'Value').map(text).filter(Boolean)
  })
}

// A layer link to a tile matrix set, with the tile ranges the layer covers at
// each level when the server restricts them. Every field of a limit is
// mandatory; a missing or invalid one, or a range whose minimum exceeds its
// maximum, makes the document invalid rather than the limits incomplete.
function decodeTileMatrixSetLink (node) {
  const id = text(child(node, 'TileMatrixSet'))
  if (!id) throw invalid('WMTS TileMatrixSetLink without TileMatrixSet')
  const link = { id }
  const limits = children(child(node, 'TileMatrixSetLimits'), 'TileMatrixLimits').map((limit) => {
    const tileMatrix = text(child(limit, 'TileMatrix'))
    if (!tileMatrix) throw invalid(`WMTS TileMatrixLimits without TileMatrix in ${link.id}`)
    const decoded = { tileMatrix }
    for (const field of ['MinTileRow', 'MaxTileRow', 'MinTileCol', 'MaxTileCol']) {
      const value = dom.number(child(limit, field))
      if (!is.nonNegativeInteger(value)) throw invalid(`WMTS TileMatrixLimits ${tileMatrix} of ${link.id}: invalid ${field}`)
      decoded[field[0].toLowerCase() + field.slice(1)] = value
    }
    if (decoded.minTileRow > decoded.maxTileRow || decoded.minTileCol > decoded.maxTileCol) {
      throw invalid(`WMTS TileMatrixLimits ${tileMatrix} of ${link.id}: minimum above maximum`)
    }
    return decoded
  })
  if (limits.length > 0) link.limits = limits
  return link
}

// The CRS and every TileMatrix. The matrix identifiers are the reference: tile
// requests address a level by its TileMatrix identifier.
//
// `zoom` (see zoomTemplate in ../helpers.js) is purely syntactic: it only
// says that the identifiers are a common prefix followed by consecutive
// integers, so that a level can be written '<prefix>{z}'. It does not mean
// that these levels match the zoom levels of an XYZ or Web Mercator grid:
// 'EPSG:4326:0' is not zoom 0 of a MapLibre map. Whether a set fits a given
// tile grid depends on its CRS, scales, origin and tile sizes, which callers
// must check against the matrices themselves.
function decodeTileMatrixSet (node) {
  const id = text(child(node, 'Identifier'))
  if (!id) throw invalid('WMTS TileMatrixSet without Identifier')
  const supportedCrs = text(child(node, 'SupportedCRS'))
  if (!supportedCrs) throw invalid(`WMTS TileMatrixSet ${id} without SupportedCRS`)
  const matrices = children(node, 'TileMatrix').map((matrix) => decodeTileMatrix(matrix, id))
  if (matrices.length === 0) throw invalid(`WMTS TileMatrixSet ${id} without TileMatrix`)
  const set = defined({
    id,
    crs: normalizeCrsName(supportedCrs),
    wellKnownScaleSet: text(child(node, 'WellKnownScaleSet')) || undefined,
    matrices
  })
  const zoom = zoomTemplate(matrices.map((matrix) => matrix.id))
  if (zoom) set.zoom = zoom
  return set
}

// Every field of a TileMatrix is mandatory: a missing or invalid one makes the
// document invalid rather than the matrix incomplete. TopLeftCorner is kept in
// the axis order of SupportedCRS (latitude first for an EPSG:4326 URN).
function decodeTileMatrix (node, setId) {
  const id = text(child(node, 'Identifier'))
  if (!id) throw invalid(`WMTS TileMatrix without Identifier in ${setId}`)
  const fail = (field) => { throw invalid(`WMTS TileMatrix ${id} of ${setId}: invalid ${field}`) }
  const scaleDenominator = dom.number(child(node, 'ScaleDenominator'))
  if (!is.positive(scaleDenominator)) fail('ScaleDenominator')
  const topLeftCorner = (text(child(node, 'TopLeftCorner')) ?? '').split(/\s+/).filter(Boolean).map(Number)
  if (topLeftCorner.length < 2 || topLeftCorner.length > 3 || !topLeftCorner.every(is.number)) fail('TopLeftCorner')
  const matrix = { id, scaleDenominator, topLeftCorner }
  for (const field of ['TileWidth', 'TileHeight', 'MatrixWidth', 'MatrixHeight']) {
    const value = dom.number(child(node, field))
    if (!is.positiveInteger(value)) fail(field)
    matrix[field[0].toLowerCase() + field.slice(1)] = value
  }
  return matrix
}

export const wmts = {

  getCapabilities (input, options = {}) {
    return readCapabilities(input, options, PROTOCOL)
  },

  async discover (input, options = {}) {
    const document = await readCapabilities(input, options, PROTOCOL, options?.capabilities)
    return decodeCapabilities(document, input)
  }
}
