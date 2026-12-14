---
title: nvector
description: Spherical positions, vectors, and great-circle arcs.
---

# nvector

`nvector` represents a geographic point as a unit vector `[x, y, z]` on a sphere. Geographic positions are `[longitude, latitude]` in degrees. Angular inputs and results use radians.

```js
import { nvector } from '@kalisio/common-geospatial'
```

The following examples use the equator at longitudes 0° and 90° east. Direction calculations require an origin away from the poles.

```js
const a = nvector.fromPosition([0, 0])
const b = nvector.fromPosition([90, 0])
```

## fromPosition

Converts degrees to a unit vector.

### Signature

```js
nvector.fromPosition(position)
```

### Parameters

| Name | Type | Required | Default | Description |
|---|---|---|---|---|
| `position` | `number[]` | yes | — | Longitude and latitude in degrees. Additional coordinates are ignored. |

### Returns

| Type | Description |
|---|---|
| `number[]` | Unit vector. |

### Examples

```js
nvector.fromPosition([0, 0])
```

## toPosition

Converts a unit vector to geographic coordinates.

### Signature

```js
nvector.toPosition(vector)
```

### Parameters

| Name | Type | Required | Default | Description |
|---|---|---|---|---|
| `vector` | `number[]` | yes | — | Three-component vector. |

### Returns

| Type | Description |
|---|---|
| `number[]` | Longitude and latitude in degrees. |

### Examples

```js
nvector.toPosition(a)
```

## add

Adds corresponding vector components.

### Signature

```js
nvector.add(v1, v2)
```

### Parameters

| Name | Type | Required | Default | Description |
|---|---|---|---|---|
| `v1` | `number[]` | yes | — | Three-component vector. |
| `v2` | `number[]` | yes | — | Three-component vector. |

### Returns

| Type | Description |
|---|---|
| `number[]` | Vector sum. |

### Examples

```js
nvector.add(a, b)
```

## scale

Multiplies every component by the same scalar.

### Signature

```js
nvector.scale(vector, scalar)
```

### Parameters

| Name | Type | Required | Default | Description |
|---|---|---|---|---|
| `vector` | `number[]` | yes | — | Three-component vector. |
| `scalar` | `number` | yes | — | Numeric multiplier. |

### Returns

| Type | Description |
|---|---|
| `number[]` | Scaled vector. |

### Examples

```js
nvector.scale(a, 2)
```

## dot

Computes the scalar product.

### Signature

```js
nvector.dot(v1, v2)
```

### Parameters

| Name | Type | Required | Default | Description |
|---|---|---|---|---|
| `v1` | `number[]` | yes | — | Three-component vector. |
| `v2` | `number[]` | yes | — | Three-component vector. |

### Returns

| Type | Description |
|---|---|
| `number` | Dot product. |

### Examples

```js
nvector.dot(a, b)
```

## cross

Computes the oriented vector product.

### Signature

```js
nvector.cross(v1, v2)
```

### Parameters

| Name | Type | Required | Default | Description |
|---|---|---|---|---|
| `v1` | `number[]` | yes | — | Three-component vector. |
| `v2` | `number[]` | yes | — | Three-component vector. |

### Returns

| Type | Description |
|---|---|
| `number[]` | Cross product. |

### Examples

```js
nvector.cross(a, b)
```

## norm

Measures the Euclidean length.

### Signature

```js
nvector.norm(vector)
```

### Parameters

| Name | Type | Required | Default | Description |
|---|---|---|---|---|
| `vector` | `number[]` | yes | — | Three-component vector. |

### Returns

| Type | Description |
|---|---|
| `number` | Vector length. |

### Examples

```js
nvector.norm(a)
```

## normalize

Divides by the vector length. A zero vector produces three NaN components.

### Signature

```js
nvector.normalize(vector)
```

### Parameters

| Name | Type | Required | Default | Description |
|---|---|---|---|---|
| `vector` | `number[]` | yes | — | Three-component vector. |

### Returns

| Type | Description |
|---|---|
| `number[]` | Unit vector for nonzero input. |

### Examples

```js
nvector.normalize([3, 4, 0])
```

## angleBetween

Measures the angle between two nonzero vectors.

### Signature

```js
nvector.angleBetween(v1, v2)
```

### Parameters

| Name | Type | Required | Default | Description |
|---|---|---|---|---|
| `v1` | `number[]` | yes | — | Three-component vector. |
| `v2` | `number[]` | yes | — | Three-component vector. |

### Returns

| Type | Description |
|---|---|
| `number` | Angle from zero to π radians. |

### Examples

```js
nvector.angleBetween(a, b)
```

## north

Finds the local north direction.

### Signature

```js
nvector.north(origin)
```

### Parameters

| Name | Type | Required | Default | Description |
|---|---|---|---|---|
| `origin` | `number[]` | yes | — | Unit vector away from the poles. |

### Returns

| Type | Description |
|---|---|
| `number[]` | Unit vector in the tangent plane. |

### Examples

```js
nvector.north(a)
```

## east

Finds the local east direction.

### Signature

```js
nvector.east(origin)
```

### Parameters

| Name | Type | Required | Default | Description |
|---|---|---|---|---|
| `origin` | `number[]` | yes | — | Unit vector away from the poles. |

### Returns

| Type | Description |
|---|---|
| `number[]` | Unit vector in the tangent plane. |

### Examples

```js
nvector.east(a)
```

## south

Finds the local south direction.

### Signature

```js
nvector.south(origin)
```

### Parameters

| Name | Type | Required | Default | Description |
|---|---|---|---|---|
| `origin` | `number[]` | yes | — | Unit vector away from the poles. |

### Returns

| Type | Description |
|---|---|
| `number[]` | Unit vector in the tangent plane. |

### Examples

```js
nvector.south(a)
```

## west

Finds the local west direction.

### Signature

```js
nvector.west(origin)
```

### Parameters

| Name | Type | Required | Default | Description |
|---|---|---|---|---|
| `origin` | `number[]` | yes | — | Unit vector away from the poles. |

### Returns

| Type | Description |
|---|---|
| `number[]` | Unit vector in the tangent plane. |

### Examples

```js
nvector.west(a)
```

## bearing

Converts a heading to a tangent direction.

### Signature

```js
nvector.bearing(origin, bearing)
```

### Parameters

| Name | Type | Required | Default | Description |
|---|---|---|---|---|
| `origin` | `number[]` | yes | — | Unit vector away from the poles. |
| `bearing` | `number` | yes | — | Heading in radians clockwise from north. |

### Returns

| Type | Description |
|---|---|
| `number[]` | Unit vector in the tangent plane. |

### Examples

```js
nvector.bearing(a, Math.PI / 2)
```

## destination

Follows a great circle from the origin.

### Signature

```js
nvector.destination(origin, bearing, angularDistance)
```

### Parameters

| Name | Type | Required | Default | Description |
|---|---|---|---|---|
| `origin` | `number[]` | yes | — | Unit vector away from the poles. |
| `bearing` | `number` | yes | — | Heading in radians clockwise from north. |
| `angularDistance` | `number` | yes | — | Distance in radians. |

### Returns

| Type | Description |
|---|---|
| `number[]` | Destination unit vector. |

### Examples

```js
nvector.destination(a, Math.PI / 2, Math.PI / 2)
```

Convert the destination back to degrees.

```js
const destination = nvector.destination(a, Math.PI / 2, Math.PI / 2)
nvector.toPosition(destination).map(Math.round) // [90, 0]
```

## crossArcs

Tests whether the endpoints of each arc lie on opposite sides of the other great circle. Degenerate arcs, endpoint touches and coincident arcs return false.

### Signature

```js
nvector.crossArcs(v1, v2, v3, v4, tolerance = 1e-12)
```

### Parameters

| Name | Type | Required | Default | Description |
|---|---|---|---|---|
| `v1` | `number[]` | yes | — | Unit-vector endpoint 1 of the first arc. |
| `v2` | `number[]` | yes | — | Unit-vector endpoint 2 of the first arc. |
| `v3` | `number[]` | yes | — | Unit-vector endpoint 3 of the second arc. |
| `v4` | `number[]` | yes | — | Unit-vector endpoint 4 of the second arc. |
| `tolerance` | `number` | no | `1e-12` | Threshold for degeneracy and side tests. |

### Returns

| Type | Description |
|---|---|
| `boolean` | Whether both side tests pass. |

### Examples

```js
nvector.crossArcs(a, b, nvector.fromPosition([45, -10]), nvector.fromPosition([45, 10]))
```
