---
title: validate
description: Validate GeoJSON objects and report errors and warnings.
---

# validate

The validation module exposes `validateGeoJson()` to validate GeoJSON geometries, `Feature`s, and `FeatureCollection`s.

Validation results use stable codes from `VALIDATION_CODES` and can include errors, warnings, and statistics.

## validateGeoJson

Validates a GeoJSON geometry, `Feature`, or `FeatureCollection`.

The set of checks applied depends on the document's coordinate reference system: CRS-independent checks always run, and geodesic checks run only when the root CRS is equivalent to WGS84. See [Coordinate reference systems](../validation-rules.md#coordinate-reference-systems) for how the CRS is resolved.

### Signature

```js
validateGeoJson (geoJson, options = {})
```

### Parameters

| Name | Type | Required | Default | Description |
|---|---|---|---|---|
| `geoJson` | `object` | yes | — | GeoJSON object to validate |
| `options` | `object` | no | `{}` | Validation options |
| `options.precision` | `number` | no | `DEFAULT_COORDINATE_PRECISION` | Maximum recommended precision for geodesic longitude/latitude coordinates |

### Returns

```text
{
  valid: boolean,
  crs: string,        // resolved CRS name; WGS84 when none is declared
  errors: ValidationIssue[],
  warnings: ValidationIssue[],
  statistics: {
    Feature: number,
    FeatureCollection: number,
    geometries: {
      [geometryType]: number
    }
  }
}
```

`valid` is `true` when `errors` is empty; warnings never affect `valid`.

`crs` is the coordinate reference system resolved from the root `crs` member (normalized), or the WGS84 default when none is declared. It reflects the CRS actually used to select the validation checks. It is absent when the top-level `type` is unrecognized (`UNKNOWN_TYPE`), since no CRS resolution occurs in that case.

A validation issue has the following shape:

```text
{
  code: string,      // a VALIDATION_CODES entry
  path: string,      // JSON Pointer-like location, empty ('') at the document root
  params?: object    // code-specific data, see the Errors/Warnings tables
}
```

Paths use a JSON Pointer-like notation such as `/coordinates/0`, `/features/2/geometry`, or `/bbox`. Array positions are carried in the path itself (e.g. the `0` in `/features/0`), so issues have no separate index field.

`statistics` counts the objects encountered during validation: the number of `Feature` and `FeatureCollection` wrappers, and a per-type breakdown of geometries under `geometries`. A counter is incremented only when the object carries a recognized `type`; objects with a missing or unknown type are not counted. A bare geometry therefore yields `Feature: 0` and `FeatureCollection: 0`, with only its matching `geometries` entry set. A `GeometryCollection` counts as a single `GeometryCollection` geometry — its members are not broken down into the tally.

### Throws

Throws only if options is invalid.

Invalid geoJson content is reported through errors/warnings and is never thrown. This includes undefined, null, non-object values, empty objects, unknown GeoJSON types, and invalid geometries.

### Examples

A valid WGS84 `Feature`:

```js
validateGeoJson({
  type: 'Feature',
  geometry: {
    type: 'Point',
    coordinates: [2.3522, 48.8566]
  },
  properties: {}
})
// { valid: true, errors: [], warnings: [], statistics: { /* ... */ } }
```

A valid projected geometry (CRS must be registered):

```js
validateGeoJson({
  type: 'Point',
  coordinates: [700000, 6600000],
  crs: {
    type: 'name',
    properties: { name: 'EPSG:2154' }
  }
})
// valid when EPSG:2154 is registered
```

An empty `FeatureCollection` is valid:

```js
validateGeoJson({
  type: 'FeatureCollection',
  features: []
})
// { valid: true, errors: [], warnings: [], statistics: { /* ... */ } }
```

An invalid geometry reports a code and a path:

```js
validateGeoJson({
  type: 'Point',
  coordinates: [2.3522]
})
// {
//   valid: false,
//   errors: [{ code: 'INVALID_POSITION_LENGTH', path: '/coordinates' }],
//   warnings: [],
//   statistics: { /* ... */ }
// }
```

A nested CRS is rejected without inspecting its content:

```js
validateGeoJson({
  type: 'FeatureCollection',
  features: [{
    type: 'Feature',
    geometry: { type: 'Point', coordinates: [2.3522, 48.8566] },
    properties: {},
    crs: {
      type: 'name',
      properties: { name: 'EPSG:4326' }
    }
  }]
})
// errors include { code: 'UNSUPPORTED_NESTED_CRS', path: '/features/0/crs' }
```
