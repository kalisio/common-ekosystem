---
title: Built-in shapes
description: Built-in shapes provided by ShapeFactory.
---

# Built-in shapes

`ShapeFactory` automatically registers a collection of built-in shapes that can be used directly with `build()` without explicit registration.

```js
import { ShapeFactory } from '@kalisio/common-graphics'

const factory = new ShapeFactory()
const shape = factory.build({
  shape: 'flag',
  color: 'red'
})
```

All built-in shapes support the common build parameters documented in [`ShapeFactory.build()`](../models/shape-factory.md#build).
Both dimensions in `size: [width, height]` and the alternative sizing parameter `radius` accept finite, strictly positive numbers, including fractions. When both are supplied, `size` takes precedence. Radius-based dimensions use a shape-specific multiplier and retain their fractional values in SVG unless you enable `roundSize`. See [shape sizing](./helpers.md#computestandardsize).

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
| `round-pin` | Map pin with a round head and a thin tail, anchored at the bottom center. Its head is a circle for a width of 4/7 of the height, the default aspect ratio when sized from `radius` |
| `pentagon` | Regular-style pentagon |
| `hexagon` | Regular-style hexagon |
| `octagon` | Regular-style octagon |
| `polygon` | Generic polygon |
| `polyline` | Polyline symbol |
| `rect` | Rectangle |
| `rounded-rect` | Rectangle with rounded corners |
| `star` | Star with a configurable branch count and inner radius ratio, plus [predefined variants](#star-variants) |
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

| Name | Type | Required | Default | Description |
|---|---|---|---|---|
| `slices` | `object[]` | no | — | Slices composing the donut. Defaults to an empty array |
| `slices[].value` | `number` | yes | — | Positive, finite value of the slice. Slice angles are computed relative to the sum of the included values |
| `slices[].color` | `string` | no | — | Fill color of the slice |
| `slices[].opacity` | `number` | no | — | Opacity of the slice |
| `slices[].label` | `string \| number` | no | — | Plain text for the slice's SVG title |
| `innerRadius` | `number` | no | `20` | Radius of the inner hole in the normalized `0..100` shape coordinate system |
| `center` | `object` | no | — | Center properties |
| `center.color` | `string` | no | — | Color used to fill the center of the donut. If omitted or `transparent`, the center remains transparent |

The stroke defined on the shape is applied to each slice.

The builder skips slices without a positive, finite value. Include at least one such slice to draw the chart.

#### Examples

```js
import { ShapeFactory } from '@kalisio/common-graphics'

const factory = new ShapeFactory()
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

| Slice values (red, blue) | `innerRadius` | Appearance | Preview |
| --- | --- | --- | --- |
| `[30, 70]` | `20` (default) | Default slice opacity and transparent center | ![Donut with 30% and 70% slices at the default inner radius](../../../../packages/common-graphics/test/shapes/fixtures/donut-default-radius.svg) |
| `[50, 50]` | `20` (default) | Default slice opacity and transparent center | ![Donut with two equal slices](../../../../packages/common-graphics/test/shapes/fixtures/donut-equal-slices.svg) |
| `[30, 70]` | `35` | Default slice opacity and transparent center | ![Donut with an inner radius of 35](../../../../packages/common-graphics/test/shapes/fixtures/donut-custom-radius.svg) |
| `[30, 70]` | `35` | Red slice opacity `0.4`, center color `gold`, slice labels `First slice` and `Second slice` | ![Donut with a translucent red slice and gold center](../../../../packages/common-graphics/test/shapes/fixtures/donut-styled-slices.svg) |

### pie

Creates a pie chart from a collection of slices.

`pie` accepts the same parameters as [`donut`](#donut) and defaults its inner radius to `0`.

#### Examples

```js
import { ShapeFactory } from '@kalisio/common-graphics'

const factory = new ShapeFactory()
const shape = factory.build({
  shape: 'pie',
  slices: [
    { value: 25, color: 'red' },
    { value: 50, color: 'green' },
    { value: 25, color: 'blue' }
  ]
})
```

| Slice values (red, blue) | `innerRadius` | Appearance | Preview |
| --- | --- | --- | --- |
| `[30, 70]` | `0` (default) | Default slice opacity and transparent center | ![Pie with 30% and 70% slices at the default inner radius](../../../../packages/common-graphics/test/shapes/fixtures/pie-default-radius.svg) |
| `[50, 50]` | `0` (default) | Default slice opacity and transparent center | ![Pie with two equal slices](../../../../packages/common-graphics/test/shapes/fixtures/pie-equal-slices.svg) |
| `[30, 70]` | `35` | Default slice opacity and transparent center | ![Pie with an inner radius of 35](../../../../packages/common-graphics/test/shapes/fixtures/pie-custom-radius.svg) |
| `[30, 70]` | `35` | Red slice opacity `0.4`, center color `gold`, slice labels `First slice` and `Second slice` | ![Pie with a translucent red slice and gold center](../../../../packages/common-graphics/test/shapes/fixtures/pie-styled-slices.svg) |

### star

Creates a closed star outline with evenly spaced outer tips, starting at the top. Each pair of adjacent tips has an inner vertex halfway between them in angle.

#### Additional parameters

| Name | Type | Required | Default | Description |
|---|---|---|---|---|
| `branches` | integer | no | `5` | Number of branches, greater than or equal to 3. |
| `innerRadiusRatio` | number | no | `0.4` | Ratio between the inner and outer radii, strictly between 0 and 1. |

Increasing `branches` adds more tips and decreases the angle between neighboring tips. The inner radius is the outer radius multiplied by `innerRadiusRatio`. Smaller ratios pull the inner vertices toward the center, creating deeper gaps between the tips. Larger ratios move the inner vertices toward the outer tips' radius, making the outline fuller.

#### Examples

```js
import { ShapeFactory } from '@kalisio/common-graphics'

const factory = new ShapeFactory()
const shape = factory.build({
  shape: 'star',
  branches: 6,
  innerRadiusRatio: 0.8,
  color: 'red'
})
```

| Branches | Inner radius ratio | Preview |
| ---: | ---: | --- |
| 3 | `0.2` | ![Three-branch star with an inner radius ratio of 0.2](../../../../packages/common-graphics/test/shapes/fixtures/star-branches-3-ratio-0.2.svg) |
| 4 | `0.4` | ![Four-branch star with an inner radius ratio of 0.4](../../../../packages/common-graphics/test/shapes/fixtures/star-branches-4-ratio-0.4.svg) |
| 5 (default) | `0.4` (default) | ![Default five-branch star with an inner radius ratio of 0.4](../../../../packages/common-graphics/test/shapes/fixtures/star-branches-5-ratio-0.4.svg) |
| 5 | `0.6` | ![Five-branch star with an inner radius ratio of 0.6](../../../../packages/common-graphics/test/shapes/fixtures/star-branches-5-ratio-0.6.svg) |
| 6 | `0.8` | ![Six-branch star with an inner radius ratio of 0.8](../../../../packages/common-graphics/test/shapes/fixtures/star-branches-6-ratio-0.8.svg) |
| 8 | `0.2` | ![Eight-branch star with an inner radius ratio of 0.2](../../../../packages/common-graphics/test/shapes/fixtures/star-branches-8-ratio-0.2.svg) |
| 10 | `0.6` | ![Ten-branch star with an inner radius ratio of 0.6](../../../../packages/common-graphics/test/shapes/fixtures/star-branches-10-ratio-0.6.svg) |

#### Star variants

The predefined variants use the branch count in their name, even if a different `branches` value is supplied. All accept a custom `innerRadiusRatio`. **`star8` defaults to `0.5`**. The other predefined variants default to `0.4`.

| Shape | Description |
|---|---|
| `star3`, `star-3` | Three-branch star |
| `star4`, `star-4` | Four-branch star |
| `star5`, `star-5` | Five-branch star |
| `star6`, `star-6` | Six-branch star |
| `star8`, `star-8` | Eight-branch star |

### wind-barb

Creates a meteorological wind barb representing wind speed.

#### Additional parameters

| Name | Type | Required | Default | Description |
|---|---|---|---|---|
| `speed` | `number` | no | `0` | Wind speed in knots |
| `direction` | `number` | no | `0` | Direction the wind comes from, measured clockwise in degrees from the upward-pointing shaft |
| `anchorRadius` | `number` | no | `8` | Radius of the anchor circle. Set to `0` to omit the circle. |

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
import { ShapeFactory } from '@kalisio/common-graphics'

const factory = new ShapeFactory()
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
import { ShapeFactory } from '@kalisio/common-graphics'

const factory = new ShapeFactory()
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

| `speed` (knots) | `direction` (degrees) | `anchorRadius` | Preview |
| ---: | ---: | ---: | --- |
| 0 (default) | 0 (default) | 8 (default) | ![Calm wind with the default anchor circle](../../../../packages/common-graphics/test/shapes/fixtures/wind-barb-calm.svg) |
| 5 | 0 | 8 | ![Five knots shown with a half barb](../../../../packages/common-graphics/test/shapes/fixtures/wind-barb-half-barb.svg) |
| 10 | 0 | 8 | ![Ten knots shown with a full barb](../../../../packages/common-graphics/test/shapes/fixtures/wind-barb-full-barb.svg) |
| 50 | 0 | 8 | ![Fifty knots shown with a pennant](../../../../packages/common-graphics/test/shapes/fixtures/wind-barb-pennant.svg) |
| 65 | 0 | 8 | ![A pennant, a full barb and a half barb representing 65 knots](../../../../packages/common-graphics/test/shapes/fixtures/wind-barb-combined.svg) |
| 65 | 225 | 8 | ![A 65-knot wind barb rotated 225 degrees clockwise](../../../../packages/common-graphics/test/shapes/fixtures/wind-barb-rotated.svg) |
| 65 | 0 | 0 | ![A 65-knot wind barb with the anchor circle omitted](../../../../packages/common-graphics/test/shapes/fixtures/wind-barb-no-anchor.svg) |
| 65 | 0 | 14 | ![A 65-knot wind barb with an anchor radius of 14](../../../../packages/common-graphics/test/shapes/fixtures/wind-barb-large-anchor.svg) |
