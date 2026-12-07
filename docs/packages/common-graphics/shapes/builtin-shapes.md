---
title: Built-in shapes
description: Built-in shapes provided by ShapeFactory.
---

# Built-in shapes

`ShapeFactory` automatically registers a collection of built-in shapes that can be used directly with `build()` without explicit registration.

```js
const shape = factory.build({
  shape: 'flag',
  color: 'red'
})
```

All built-in shapes support the common build parameters documented in [`ShapeFactory.build()`](../models/shape-factory.md#build).
Both dimensions in `size: [width, height]` and the alternative sizing parameter `radius` accept finite, strictly positive numbers, including fractions. When both are supplied, `size` takes precedence. Radius-based dimensions use a shape-specific multiplier and retain their fractional values in SVG.

Some shapes accept additional parameters or have specific behavior, as described [below](#parameterized-shapes).

## Available shapes

The following shapes are registered by default:

| Shape | Description |
| --- | --- |
| `circle` | Circle |
| `compass` | Compass marker |
| `cross` | Cross |
| `x` | Diagonal cross |
| `diamond` | Diamond |
| `donut` | Donut chart composed of slices |
| `pie` | Pie chart composed of slices |
| `flag` | Flag marker |
| `heart` | Heart |
| `marker-pin` | Map marker pin anchored at the bottom center |
| `square-pin` | Square map pin anchored at the bottom center |
| `pentagon` | Regular-style pentagon |
| `hexagon` | Regular-style hexagon |
| `octagon` | Regular-style octagon |
| `polygon` | Generic polygon |
| `polyline` | Polyline symbol |
| `rect` | Rectangle |
| `rounded-rect` | Rectangle with rounded corners |
| `star-4` | Four-branch star |
| `star-5` | Five-branch star |
| `star-6` | Six-branch star |
| `star` | Alias for `star-5` |
| `target` | Target symbol |
| `triangle` | Upward-pointing triangle |
| `triangle-down` | Downward-pointing triangle |
| `triangle-left` | Left-pointing triangle |
| `triangle-right` | Right-pointing triangle |
| `wind-barb` | Meteorological wind barb |

::: tip

The complete collection can also be browsed and previewed in the [Shape Studio](../../../playground/shape-studio).

:::

## Parameterized shapes

### donut

Creates a donut chart from a collection of slices.

#### Additional parameters

| Name | Type | Required | Description |
| --- | --- | --- | --- |
| `slices` | `object[]` | yes | Slices composing the donut |
| `slices[].value` | `number` | yes | Value of the slice. Slice angles are computed relative to the sum of all values |
| `slices[].color` | `string` | no | Fill color of the slice |
| `slices[].opacity` | `number` | no | Opacity of the slice |
| `slices[].label` | `string \| number` | no | Plain text for the slice's SVG title |
| `innerRadius` | `number` | no | Radius of the inner hole in the normalized `0..100` shape coordinate system. Defaults to `20` |
| `center` | `object` | no | Center properties |
| `center.color` | `string` | no | Color used to fill the center of the donut. If omitted or `transparent`, the center remains transparent |

The stroke defined on the shape is applied to each slice.

The sum of the slice values must be greater than zero.

#### Example

```js
const shape = factory.build({
  shape: 'donut',
  slices: [
    { value: 30, color: 'red' },
    { value: 70, color: 'blue' }
  ],
  innerRadius: 25,
  stroke: {
    color: 'white',
    width: 1
  }
})
```

### pie

Creates a pie chart from a collection of slices.

`pie` accepts the same parameters as [`donut`](#donut) and defaults its inner radius to `0`.

#### Example

```js
const shape = factory.build({
  shape: 'pie',
  slices: [
    { value: 25, color: 'red' },
    { value: 50, color: 'green' },
    { value: 25, color: 'blue' }
  ]
})
```

### wind-barb

Creates a meteorological wind barb representing wind speed.

#### Additional parameters

| Name | Type | Required | Description |
| --- | --- | --- | --- |
| `speed` | `number` | no | Wind speed in knots. Defaults to `0` |
| `direction` | `number` | no | Wind direction in degrees, indicating the direction from which the wind is coming. Defaults to `0` |
| `anchorRadius` | `number` | no | Radius of the anchor circle. Defaults to `8`. Set to `0` to omit the circle. |

The speed is clamped to zero for negative values and rounded to the nearest multiple of `5` knots.

Wind speed is represented according to the usual wind-barb convention:

| Representation | Speed |
| --- | ---: |
| Calm circle | `0 kt` |
| Half barb | `5 kt` |
| Full barb | `10 kt` |
| Pennant | `50 kt` |

These elements are combined to represent higher speeds. For example, `65 kt` is represented by one pennant, one full barb, and one half barb.

Use `direction` to orient the wind barb.

#### Examples

```js
const shape = factory.build({
  shape: 'wind-barb',
  speed: 25,
  stroke: {
    color: 'black',
    width: 1
  }
})
```

A wind barb rotated by 225 degrees:

```js
const shape = factory.build({
  shape: 'wind-barb',
  speed: 25,
  direction: 225,
  stroke: {
    color: 'black',
    width: 1
  }
})
```
