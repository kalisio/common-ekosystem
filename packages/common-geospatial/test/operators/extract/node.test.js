import { extractGeoJsonNode } from '../../../src/operators/index.js'
import { features } from '../data/feature.fixtures.js'
import { featureCollections } from '../data/feature-collection.fixtures.js'

describe('extractGeoJsonNode', () => {
  it('extracts a top-level node', () => {
    expect(extractGeoJsonNode(features.valid, 'type')).toBe('Feature')
  })
  it('extracts a nested node', () => {
    expect(extractGeoJsonNode(features.valid, 'geometry.type')).toBe('Point')
  })
  it('traverses arrays', () => {
    expect(extractGeoJsonNode(featureCollections.europeanCities, 'features.0.properties.name')).toBe('Paris')
  })
  it('traverses nested arrays', () => {
    expect(extractGeoJsonNode(featureCollections.europeanCities, 'features.0.geometry.coordinates.0')).toBe(2.349)
    expect(extractGeoJsonNode(featureCollections.europeanCities, 'features.0.geometry.coordinates.1')).toBe(48.864)
  })
  it('accepts bracket notation, JSON Pointers, and arrays of path segments', () => {
    const collection = featureCollections.europeanCities
    expect(extractGeoJsonNode(collection, 'features[0].properties.name')).toBe('Paris')
    expect(extractGeoJsonNode(collection, '/features/0/properties/name')).toBe('Paris')
    expect(extractGeoJsonNode(collection, ['features', '0', 'properties', 'name'])).toBe('Paris')
  })
  it('returns an object node', () => {
    expect(extractGeoJsonNode(features.valid, 'geometry')).toEqual(features.valid.geometry)
  })
  it('returns an array node', () => {
    expect(extractGeoJsonNode(featureCollections.valid, 'features')).toEqual(featureCollections.valid.features)
  })
  it('returns undefined when the path does not exist', () => {
    expect(extractGeoJsonNode(features.valid, 'properties.unknown')).toBeUndefined()
    expect(extractGeoJsonNode(features.valid, 'unknown.value')).toBeUndefined()
  })
  it('resolves literal property names with path segments or an escaped pointer', () => {
    const feature = { ...features.valid, properties: { 'a/b.c[0]~': false } }
    expect(extractGeoJsonNode(feature, ['properties', 'a/b.c[0]~'])).toBe(false)
    expect(extractGeoJsonNode(feature, '/properties/a~1b.c[0]~0')).toBe(false)
  })
  it('only traverses JSON properties and array elements', () => {
    expect(extractGeoJsonNode(features.valid, 'properties.toString')).toBeUndefined()
    expect(extractGeoJsonNode(features.valid, 'geometry.coordinates.length')).toBeUndefined()
  })
  it('throws if geoJson is invalid', () => {
    expect(() => extractGeoJsonNode(null, 'type')).toThrow()
    expect(() => extractGeoJsonNode({ type: 'Invalid' }, 'type')).toThrow()
    expect(() => extractGeoJsonNode('not geojson', 'type')).toThrow()
  })
  it('throws if path is invalid', () => {
    expect(() => extractGeoJsonNode(features.valid, '')).toThrow()
    expect(() => extractGeoJsonNode(features.valid, [])).toThrow()
    expect(() => extractGeoJsonNode(features.valid, ['geometry', 0])).toThrow()
    expect(() => extractGeoJsonNode(features.valid, null)).toThrow()
    expect(() => extractGeoJsonNode(features.valid, 42)).toThrow()
  })
})
