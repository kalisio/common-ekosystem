import { EtagMismatch, PMTiles, TileType } from 'pmtiles'
import { assert, conform, is } from '@kalisio/common-core/predicates'
import { cast } from '@kalisio/common-core/utilities'
import { request } from '@kalisio/common-core/operators/request'
import { isValidBBox } from '../foundation/index.js'
import { failure, invalid, requestOptions, TRANSPORT_SCHEMA, withParams } from './helpers.js'

const TILE_TYPES = {
  [TileType.Unknown]: 'unknown',
  [TileType.Mvt]: 'mvt',
  [TileType.Mlt]: 'mlt',
  [TileType.Png]: 'png',
  [TileType.Jpeg]: 'jpeg',
  [TileType.Webp]: 'webp',
  [TileType.Avif]: 'avif'
}

const FIELD_TYPES = { number: 'number', string: 'string', boolean: 'boolean' }

const VECTOR_TYPES = [TileType.Mvt, TileType.Mlt]

const isSource = (value) => is.object(value) && is.function(value.getBytes) && is.function(value.getKey)

async function checkResponse (response, length) {
  if (!response.ok) {
    await response.body?.cancel()
    const error = failure('HTTP_ERROR', `PMTiles range request failed: HTTP ${response.status}`)
    error.status = response.status
    throw error
  }
  if (response.status !== 200) return
  const size = cast.integer(response.headers.get('Content-Length'))
  if (!is.positiveInteger(size) || size > length) {
    await response.body?.cancel()
    throw failure('HTTP_ERROR', 'PMTiles server does not support HTTP byte serving')
  }
}

// A PMTiles Source reading byte ranges through common-core/request.
// ETags allow the PMTiles library to detect archive changes and retry.
// Weak ETags are ignored; If-Match is deliberately not sent.
function rangeSource (input, { searchParams, request: init = {} }) {
  const target = withParams(input, searchParams)
  const client = request(target, requestOptions(init))
  let mustReload = false
  const read = (range, signal, reload) => {
    const options = { headers: { Range: range }, signal }
    if (reload) options.cache = 'reload'
    return client.fetch(options)
  }
  return {
    getKey: () => target,
    async getBytes (offset, length, signal, etag) {
      let response = await read(`bytes=${offset}-${offset + length - 1}`, signal, mustReload)
      // A small archive may be shorter than the initial requested range.
      if (offset === 0 && response.status === 416) {
        const contentRange = response.headers.get('Content-Range')
        await response.body?.cancel()
        const size = cast.integer(/^bytes \*\/(\d+)$/.exec(contentRange)?.[1])
        if (!is.positiveInteger(size) || size >= length) {
          throw failure('HTTP_ERROR', 'PMTiles 416 response without valid archive size')
        }
        response = await read(`bytes=0-${size - 1}`, signal, true)
      }
      let responseEtag = response.headers.get('ETag')
      if (responseEtag?.startsWith('W/')) responseEtag = null
      if (response.status === 416 || (etag && responseEtag && responseEtag !== etag)) {
        await response.body?.cancel()
        mustReload = true
        throw new EtagMismatch(`PMTiles archive changed: ETag ${responseEtag} instead of ${etag}`)
      }
      await checkResponse(response, length)
      return {
        data: await response.arrayBuffer(),
        etag: responseEtag ?? undefined,
        cacheControl: response.headers.get('Cache-Control') ?? undefined,
        expires: response.headers.get('Expires') ?? undefined
      }
    }
  }
}

// Accept either an archive URL or a custom PMTiles Source.
function open (input, options) {
  assert.all([
    {
      value: input,
      validator: (v) => (is.string(v) && is.fetchableUrl(v)) || isSource(v),
      message: 'input must be an archive URL or a pmtiles source'
    },
    {
      value: options,
      validator: (v) => conform.schema(v, TRANSPORT_SCHEMA),
      message: 'options must be a valid options object'
    }
  ])
  if (isSource(input)) return new PMTiles(input)
  return new PMTiles(rangeSource(input, options))
}

function coordinates (value) {
  if (is.string(value)) return value.split(',').map((part) => cast.number(part))
  return value
}

// Bounds are expressed in WGS84.
// Legacy metadata bounds are used when the header bounds are all zero.
function decodeExtent (header, metadata) {
  const fromHeader = [header.minLon, header.minLat, header.maxLon, header.maxLat]
  const bounds = coordinates(metadata?.bounds)
  if (fromHeader.every((value) => value === 0) && isValidBBox(bounds)) {
    return [...bounds]
  }
  if (isValidBBox(fromHeader)) return fromHeader
}

// Center and zoom are independent of the archive bounds.
// A zero center can fall back to legacy metadata.
function decodeCenter (header, metadata) {
  const legacy = coordinates(metadata?.center)
  const useLegacy = header.centerLon === 0 && header.centerLat === 0 &&
    is.array(legacy) && legacy.length >= 2 &&
    is.number(legacy[0]) && is.number(legacy[1])
  let position = [header.centerLon, header.centerLat, header.centerZoom]
  if (useLegacy) position = legacy
  const [lon, lat, zoom] = position
  if (!is.number(lon) || !is.number(lat)) return undefined
  const center = { center: [lon, lat] }
  if (is.nonNegativeInteger(zoom)) center.centerZoom = zoom
  return center
}

function decodeLayers (header, metadata) {
  if (!VECTOR_TYPES.includes(header.tileType)) return []
  if (header.tileType === TileType.Mvt && !is.array(metadata?.vector_layers)) {
    throw invalid('PMTiles MVT archive without vector_layers metadata')
  }
  const layers = cast.array(metadata?.vector_layers, [])
  const extent = decodeExtent(header, metadata)
  return layers.map((layer) => {
    if (!is.nonEmptyString(layer?.id)) {
      throw invalid('PMTiles vector layer without id')
    }
    const minZoom = layer.minzoom ?? header.minZoom
    const maxZoom = layer.maxzoom ?? header.maxZoom
    if (!is.nonNegativeInteger(minZoom) || !is.nonNegativeInteger(maxZoom) || minZoom > maxZoom) {
      throw invalid(`PMTiles vector layer ${layer.id} has invalid zoom levels ${minZoom}-${maxZoom}`)
    }
    const decoded = {
      id: layer.id,
      title: layer.id,
      minZoom,
      maxZoom,
      properties: Object.entries(layer.fields ?? {}).map(([name, type]) => {
        if (!is.string(type)) return { name }
        const mapped = FIELD_TYPES[type.toLowerCase()]
        if (is.string(mapped)) return { name, type: mapped }
        return { name }
      })
    }
    if (extent) decoded.extent = extent
    if (is.nonEmptyString(layer.description)) {
      decoded.description = layer.description
    }
    return decoded
  })
}

export const pmtiles = {

  async getHeader (input, options = {}) {
    return open(input, options).getHeader()
  },

  async getMetadata (input, options = {}) {
    return open(input, options).getMetadata()
  },

  async discover (input, options = {}) {
    const archive = open(input, options)
    const header = await archive.getHeader()
    const metadata = await archive.getMetadata()
    if (!is.nonNegativeInteger(header.minZoom) || !is.nonNegativeInteger(header.maxZoom) || header.minZoom > header.maxZoom) {
      throw invalid(`PMTiles header has invalid zoom levels ${header.minZoom}-${header.maxZoom}`)
    }
    const result = {
      tileType: TILE_TYPES[header.tileType],
      minZoom: header.minZoom,
      maxZoom: header.maxZoom,
      layers: decodeLayers(header, metadata)
    }
    const extent = decodeExtent(header, metadata)
    if (extent) result.extent = extent
    const center = decodeCenter(header, metadata)
    if (center) Object.assign(result, center)
    for (const [key, name] of [
      ['title', 'name'],
      ['description', 'description'],
      ['attribution', 'attribution']
    ]) {
      const value = metadata?.[name]
      if (is.nonEmptyString(value)) result[key] = value
    }
    return result
  }

}
