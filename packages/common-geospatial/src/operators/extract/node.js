import { assert, is } from '@kalisio/common-core/predicates'
import { object } from '@kalisio/common-core/utilities'
import { isLikeGeoJson } from '../is-like.js'

export function extractGeoJsonNode (geoJson, path) {
  assert.that(geoJson, isLikeGeoJson, 'geoJson must be a GeoJson object')
  assert.that(path, v => is.nonEmptyString(v) || is.nonEmptyArray(v), 'path must be a non empty string or array')
  return object.get(geoJson, path)
}
