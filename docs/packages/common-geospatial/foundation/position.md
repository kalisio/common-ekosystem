---
title: position
description: GeoJSON position parsing, validation, comparison, truncation, reprojection, and geodesic utilities.
---

# position

A position is a `[longitude, latitude]` or `[longitude, latitude, altitude]` array, following the GeoJSON convention.

This module provides helpers to parse, validate, compare and manipulate GeoJSON positions, as well as basic geodesic operations such as computing distances and destinations.

## EARTH_RADIUS

Mean Earth radius in meters used by geodesic computations.

```js
EARTH_RADIUS // 6371008.8
```

## parsePosition

Parses a position string into a `[longitude, latitude]` array. Accepts comma, semicolon or pipe separators. When both values carry explicit directions the position is reordered to `[longitude, latitude]` regardless of input order. When both values are ambiguous, two candidate positions are returned.

### Signature

```js
parsePosition(pattern)
```

### Parameters

| Name | Type | Required | Default | Description |
|---|---|---|---|---|
| `pattern` | `string` | yes | — | A non-empty position string |

### Returns

| Type                       | Description                                                                                           |
| -------------------------- | ----------------------------------------------------------------------------------------------------- |
| `Array \| Array[] \| null` | A `[lon, lat]` position, an array of two candidate positions when ambiguous, or `null` if unparseable |

### Throws

Throws if `pattern` is not a non-empty string.

### Examples

```js
parsePosition('2.3522E,48.8566N') // [2.3522, 48.8566]
parsePosition('48.8566N,2.3522E') // [2.3522, 48.8566]
parsePosition('48.8566,2.3522')   // [[48.8566, 2.3522], [2.3522, 48.8566]]
parsePosition('invalid')          // null
```

## isValidPosition

Returns whether the value is a valid position representation: an array of 2 or 3 numbers.

This function only checks the structure and type of the coordinates. It does not check longitude or latitude ranges.

### Signature

```js
isValidPosition(position)
```

### Parameters

| Name | Type | Required | Default | Description |
|---|---|---|---|---|
| `position` | `any` | yes | — | Value to test |

### Returns

| Type      | Description                             |
| --------- | --------------------------------------- |
| `boolean` | `true` if the value is a valid position |

### Examples

```js
isValidPosition([2.3522, 48.8566])      // true
isValidPosition([2.3522, 48.8566, 100]) // true
isValidPosition([181, 48.8566])         // true
isValidPosition([2.3522])               // false
isValidPosition([2.3522, '48.8566'])    // false
```

## is3DPosition

Returns whether a valid position carries an altitude, i.e. has a length of 3.

### Signature

```js
is3DPosition(position)
```

### Parameters

| Name | Type | Required | Default | Description |
|---|---|---|---|---|
| `position` | `Array` | yes | — | A valid position |

### Returns

| Type      | Description                  |
| --------- | ---------------------------- |
| `boolean` | `true` if the position is 3D |

### Throws

Throws if `position` is not a valid position.

### Examples

```js
is3DPosition([2.3522, 48.8566, 100]) // true
is3DPosition([2.3522, 48.8566])      // false
```

## isSamePosition

Returns whether two positions are equal at a given precision. Comparison is done after rounding each coordinate to the requested precision.

By default only longitude and latitude are compared; altitude is ignored.

### Signature

```js
isSamePosition(position1, position2, options = {})
```

### Parameters

| Name | Type | Required | Default | Description |
|---|---|---|---|---|
| `position1` | `Array` | yes | — | A valid position |
| `position2` | `Array` | yes | — | A valid position |
| `options.precision` | `number` | no | `DEFAULT_COORDINATE_PRECISION` | Decimal precision used for comparison |
| `options.consider3D` | `boolean` | no | `false` | Compare altitude as well |

### Returns

| Type      | Description                                                  |
| --------- | ------------------------------------------------------------ |
| `boolean` | `true` if the positions are equal at the requested precision |

### Throws

Throws if either position is invalid or if `options` does not match the expected schema.

### Examples

```js
isSamePosition([2.3522, 48.8566], [2.3522, 48.8566])
// true

isSamePosition([2.3522, 48.8566, 100], [2.3522, 48.8566, 200])
// true

isSamePosition(
  [2.3522, 48.8566, 100],
  [2.3522, 48.8566, 200],
  { consider3D: true }
)
// false
```

## truncatePosition

Truncates every coordinate of a position to the requested number of decimal places.

The input position is modified in place and returned.

### Signature

```js
truncatePosition(position, precision = DEFAULT_COORDINATE_PRECISION)
```

### Parameters

| Name | Type | Required | Default | Description |
|---|---|---|---|---|
| `position` | `Array` | yes | — | A valid position |
| `precision` | `number` | no | `DEFAULT_COORDINATE_PRECISION` | Number of decimal places |

### Returns

| Type    | Description                  |
| ------- | ---------------------------- |
| `Array` | The truncated input position |

### Throws

Throws if `position` is invalid or if `precision` is outside the supported range.

### Examples

```js
const position = [2.3522345, 48.8566789]
truncatePosition(position, 3)
// [2.352, 48.856]
```

## reprojectPosition

Reprojects a 2D or 3D position from a source projection to a target projection using proj4.

The target projection defaults to WGS84 (`EPSG:4326`). Both projections must already be registered.

When source and target projections are identical, the function returns a copy of the original position without performing any transformation.

### Signature

```js
reprojectPosition(position, source, target = WGS84)
```

### Parameters

| Name | Type | Required | Default | Description |
|---|---|---|---|---|
| `position` | `Array` | yes | — | A valid 2D or 3D position |
| `source` | `string` | yes | — | Source projection name |
| `target` | `string` | no | — | Target projection name (defaults to WGS84) |

### Returns

| Type | Description |
|------|-------------|
| `Array` | The reprojected position (a new array) |

### Throws

Throws if `position` is invalid or if either projection is not registered.

### Examples

```js
reprojectPosition([2.3522, 48.8566], 'EPSG:4326', 'EPSG:3857')
// Approximately [261845.7, 6250564.3]

reprojectPosition([261845.7, 6250564.3], 'EPSG:3857')
// Approximately [2.3522, 48.8566]

reprojectPosition([2.3522, 48.8566, 100], 'EPSG:4326', 'EPSG:4326')
// [2.3522, 48.8566, 100]
```

## destinationFromPosition

Computes a destination position from an initial geographic position, a bearing, and a distance on a spherical Earth.

The bearing is expressed in degrees and the distance in meters.

### Signature

```js
destinationFromPosition(position, bearing, distance)
```

### Parameters

| Name | Type | Required | Default | Description |
|---|---|---|---|---|
| `position` | `Array` | yes | — | Starting geographic position |
| `bearing` | `number` | yes | — | Bearing in degrees |
| `distance` | `number` | yes | — | Distance in meters |

### Returns

| Type    | Description                                  |
| ------- | -------------------------------------------- |
| `Array` | Destination `[longitude, latitude]` position |

### Throws

Throws if `position` is invalid or if `bearing` or `distance` is not a number.

### Examples

```js
destinationFromPosition([2.3522, 48.8566], 90, 1000)
// destination approximately 1 km east of the starting position
```

## distanceBetweenPositions

Computes the great-circle distance between two geographic positions on a spherical Earth.

The returned distance is expressed in meters.

### Signature

```js
distanceBetweenPositions(position1, position2)
```

### Parameters

| Name | Type | Required | Default | Description |
|---|---|---|---|---|
| `position1` | `Array` | yes | — | First geographic position |
| `position2` | `Array` | yes | — | Second geographic position |

### Returns

| Type     | Description                              |
| -------- | ---------------------------------------- |
| `number` | Distance between the positions in meters |

### Throws

Throws if either position is invalid.

### Examples

```js
distanceBetweenPositions(
  [2.3522, 48.8566],
  [2.2945, 48.8584]
)
// distance in meters
```

## Comparison options

| Export | Description |
|---|---|
| `IS_SAME_POSITION_OPTIONS_SCHEMA` | Validation schema for the optional integer `precision` (0 to 8) and boolean `consider3D` options. |
| `IS_SAME_POSITION_DEFAULTS` | Defaults to `{ precision: 7, consider3D: false }`. |
