---
title: Shape helpers
description: Size custom shapes and position their overlays.
---

# Shape helpers

Use these functions in a custom [ShapeFactory builder](../models/shape-factory.md#register). The package root exports all five functions. The `@kalisio/common-graphics/shapes` entry point also exports `computeStandardSize` and `setupStandardShape`.

## computeStandardSize

Uses explicit dimensions first, then a radius, then 50 × 50 pixels. With a radius, the height is `radius * radiusFactor` and the width is that product multiplied by `aspectRatio`. Rounding applies independently to both results.

### Signature

```js
computeStandardSize(params)
```

### Parameters

| Name | Type | Required | Default | Description |
|---|---|---|---|---|
| `params` | `object` | yes | — | Shape parameters |
| `params.size` | `number[]` | no | — | Positive finite `[width, height]` in pixels |
| `params.radius` | `number` | no | — | Positive finite sizing radius |
| `params.radiusFactor` | `number` | no | `2` | Positive finite height multiplier |
| `params.aspectRatio` | `number` | no | `1` | Positive finite width-to-height ratio |
| `params.roundSize` | `boolean` | no | — | Apply `Math.round` to radius-based dimensions |

### Returns

| Type | Description |
|---|---|
| `object` | Dimensions as `{ width, height }` |

### Throws

Development assertions throw `AssertionError` for invalid dimensions or sizing inputs, including a dimension that rounds to zero.

### Examples

```js
import { computeStandardSize } from '@kalisio/common-graphics/shapes'

computeStandardSize({ radius: 13, aspectRatio: 0.75, roundSize: true })
// { width: 20, height: 26 }
```

## computeShapeSize

Uses [standard sizing](#computestandardsize) with a builder-specific multiplier. An explicit `params.radiusFactor` takes precedence.

### Signature

```js
computeShapeSize(params, radiusFactor)
```

### Parameters

| Name | Type | Required | Default | Description |
|---|---|---|---|---|
| `params` | `object` | yes | — | Standard sizing parameters |
| `radiusFactor` | `number` | For radius sizing without an override | — | Positive finite height multiplier |

### Returns

| Type | Description |
|---|---|
| `object` | Dimensions as `{ width, height }` |

### Throws

The same development assertions apply as for [computeStandardSize](#computestandardsize).

### Examples

```js
import { computeShapeSize } from '@kalisio/common-graphics'

computeShapeSize({ radius: 8 }, 3) // { width: 24, height: 24 }
```

## getStrokeMargin

Computes the total space reserved along each axis for the [stroke](../models/shape-factory.md#stroke-sub-object).

### Signature

```js
getStrokeMargin(stroke)
```

### Parameters

| Name | Type | Required | Default | Description |
|---|---|---|---|---|
| `stroke` | `object` | no | — | Stroke configuration |

### Returns

| Type | Description |
|---|---|
| `number` | Zero for an absent or inner stroke. Otherwise the stroke width, defaulting to one pixel. |

### Examples

```js
import { getStrokeMargin } from '@kalisio/common-graphics'

getStrokeMargin({ width: 3, alignment: 'inner' }) // 0
```

## setupStandardShape

Combines dimensions, stroke margin and trusted SVG geometry with the supplied icon, text and style. A custom sizing function receives the original parameters.

### Signature

```js
setupStandardShape(params, shape, computeSize = computeStandardSize)
```

### Parameters

| Name | Type | Required | Default | Description |
|---|---|---|---|---|
| `params` | `object` | yes | — | Builder parameters |
| `shape` | `string` | yes | — | SVG geometry |
| `computeSize` | `function` | no | `computeStandardSize` | Returns `{ width, height }` |

### Returns

| Type | Description |
|---|---|
| `object` | Shape definition accepted by the factory |

### Examples

```js
import { ShapeFactory, setupStandardShape } from '@kalisio/common-graphics/shapes'

const factory = new ShapeFactory()
factory.register('badge', params => setupStandardShape(
  params, '<circle cx="50" cy="50" r="48" fill="navy"/>'
))
const markup = factory.build({ shape: 'badge', radius: 16 }).toSVG()
```

## setDefaultOverlayTransform

Returns a shallow copy of a definition. Each existing icon or text overlay keeps its own transform if present. Otherwise it receives the supplied transform. Origins stay unchanged.

### Signature

```js
setDefaultOverlayTransform(definition, transform)
```

### Parameters

| Name | Type | Required | Default | Description |
|---|---|---|---|---|
| `definition` | `object` | yes | — | Builder result |
| `transform` | `object` | yes | — | Default [overlay transformation](../models/shape-factory.md#overlay-positioning) |

### Returns

| Type | Description |
|---|---|
| `object` | Updated definition with copies of the supplied overlays |

### Examples

```js
import { setDefaultOverlayTransform, setupStandardShape } from '@kalisio/common-graphics'

const badge = setupStandardShape({ text: { label: 'A' } }, '<circle cx="50" cy="35" r="30"/>')
const centered = setDefaultOverlayTransform(badge, { translate: [0, -15] })
```
