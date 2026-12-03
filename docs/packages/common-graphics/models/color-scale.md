---
title: ColorScale
description: Immutable numerical color scales for visualization and legends.
---

# ColorScale

`ColorScale` maps numeric values to normalized hexadecimal colors. Use it for thematic mapping, charts, raster color tables, and legend data.

## Continuous scales

A two-bound domain places reference colors uniformly between its endpoints. A domain with one number per reference color places each color at its specified stop. The scale interpolates between adjacent stops in the selected color space. A single reference color is constant across the domain.

```js
import { ColorScale } from '@kalisio/common-graphics'

const temperature = new ColorScale({
  colors: ['blue', 'white', 'red'],
  domain: [-20, 0, 40],
  mode: 'lab',
  noDataColor: 'transparent'
})

temperature.get(-20) // '#0000ff'
temperature.get(0) // '#ffffff'
temperature.get(40) // '#ff0000'
```

## Discrete scales

A numerical class count divides the domain into equal-width intervals. An array of boundaries specifies the intervals directly. Its first and last entries define the effective bounds. A supplied domain must have matching bounds.

Each interval includes its lower bound and excludes its upper bound. The last interval also includes the domain maximum.

When the reference color count matches the class count, the scale assigns those colors directly in order. Otherwise, it samples the underlying continuous scale uniformly across the domain, including the endpoints. A single class uses the midpoint. With the same continuous scale and class count, changing the widths of the intervals leaves the assigned colors unchanged.

```js
const pollutant = new ColorScale({
  colors: ['green', 'yellow', 'red'],
  classes: [0, 20, 50, 100]
})

pollutant.get(19) // '#008000'
pollutant.get(20) // '#ffff00'
pollutant.get(50) // '#ff0000'
pollutant.get(100) // '#ff0000'
```

## Missing and out-of-domain values

Missing, non-numerical, and non-finite inputs return `noDataColor` or `undefined` when no color was configured. Strings, booleans, and `null` are never coerced to numbers. Finite out-of-domain values use the nearest boundary color by default. Set `clamp: false` to return the no-data value for them as well.

## constructor

### Signature

```js
new ColorScale(options = {})
```

### Description

Creates an immutable scale from reference colors. When colors are omitted, the scale uses `'Spectral'`. Colors and any no-data color are normalized with [`color.hex()`](../utilities/color.md#hex). The scale copies its configuration.

### Parameters

| Name | Type | Required | Description |
|------|------|----------|-------------|
| `options` | `object` | no | Scale configuration |
| `options.colors` | `array \| string` | no | Non-empty array of colors or a case-insensitive ColorBrewer collection name. Defaults to `'Spectral'` |
| `options.domain` | `number[]` | no | Two finite increasing bounds or one finite increasing stop per reference color. Defaults to `[0, 1]` or the outer class boundaries when supplied |
| `options.mode` | `string` | no | Chroma interpolation mode. Supports `'rgb'` (default), `'lrgb'`, `'lab'`, `'lch'`, `'hcl'`, `'num'`, `'hcg'`, `'hsi'`, `'hsl'`, `'hsv'`, `'oklab'`, and `'oklch'` |
| `options.classes` | `number \| number[]` | no | Positive integer class count or at least two finite, strictly increasing class boundaries. Omit for a continuous scale |
| `options.clamp` | `boolean` | no | Whether to clamp finite values outside the domain. Defaults to `true` |
| `options.noDataColor` | `any` | no | Color for invalid values and unclamped out-of-domain values. Defaults to `undefined` |

### Returns

| Type | Description |
|------|-------------|
| `ColorScale` | The new immutable scale |

### Examples

```js
new ColorScale().get(0) // '#9e0142'
new ColorScale({ domain: [0, 100] }).get(0) // '#9e0142'

const spectral = new ColorScale({ colors: 'Spectral', domain: [0, 100], mode: 'lab' })
spectral.get(0) // '#9e0142'
```

## get

### Signature

```js
scale.get(value)
```

### Description

Returns the continuous color or the color of the interval containing the value. The color is normalized to hexadecimal and retains alpha when present. Missing, invalid, and out-of-domain values follow the configured no-data and clamping rules.

### Parameters

| Name | Type | Required | Description |
|------|------|----------|-------------|
| `value` | `number` | yes | The numerical value to look up |

### Returns

| Type | Description |
|------|-------------|
| `string \| undefined` | The normalized color or the configured no-data value |

### Examples

```js
temperature.get(0) // '#ffffff'
temperature.get(NaN) // '#00000000'
temperature.get(100) // '#ff0000'
```

## sample

### Signature

```js
scale.sample(count)
```

### Description

Samples the effective domain uniformly. The first and last samples are the endpoints when the count is greater than one. A single sample uses the numerical midpoint. For a discrete scale, each sample uses the color of its class.

### Parameters

| Name | Type | Required | Description |
|------|------|----------|-------------|
| `count` | `number` | yes | A strictly positive integer |

### Returns

| Type | Description |
|------|-------------|
| `string[]` | A new array of normalized colors |

### Examples

```js
const grayscale = new ColorScale({ colors: ['black', 'white'] })
grayscale.sample(3) // ['#000000', '#808080', '#ffffff']
```

## toRGBA

### Signature

```js
scale.toRGBA(count)
```

### Description

Samples the domain and packs each sample into four consecutive bytes in red, green, blue, alpha order.

### Parameters

| Name | Type | Required | Description |
|------|------|----------|-------------|
| `count` | `number` | yes | A strictly positive integer |

### Returns

| Type | Description |
|------|-------------|
| `Uint8Array` | A new buffer containing four bytes per sample |

### Examples

```js
const rgba = temperature.toRGBA(256)
rgba.length // 1024
```

## toSVG

### Signature

```js
scale.toSVG(options = {})
```

### Description

Renders the color scale as standalone SVG markup. A continuous scale uses a linear gradient with samples spaced uniformly across the numerical domain, including both endpoints. Explicit domain stops are also included when they fall between samples. A constant scale produces a single color across the gradient. Increase the sample count for a closer approximation of the scale's interpolation.

A discrete scale draws adjacent rectangles. By default, their widths or heights are proportional to the numerical class intervals. Set `distribution: 'uniform'` to give each class the same width or height. A tick inside a class is placed at the corresponding fraction of its rectangle. Both distributions use the same class colors and boundaries for numerical lookups. Gradient stops and rectangles preserve transparency.

Horizontal scales run from the domain minimum on the left to the maximum on the right. Vertical scales run from the minimum at the bottom to the maximum at the top. Set `reverse: true` to flip the rendering direction. The scale itself is immutable, and width and height are independent of orientation.

Set `label` to display a title above the bar. Its alignment is relative to the width of the bar. Set `ticks` to add marks and values below a horizontal bar or to the right of a vertical bar. Tick positions follow the rendered distribution and flip along with the bar when reversed. On a horizontal bar, labels extend inward at the visual left and right endpoints. Intermediate labels are centered on their ticks.

The `width` and `height` options always describe the color bar. The SVG dimensions and `viewBox` expand around it to make room for annotations. The renderer estimates text extents without font measurement, and unusually long labels may increase the overall dimensions. Use a larger bar or fewer ticks if neighboring labels overlap. With both annotations omitted, the SVG dimensions equal the bar dimensions.

For a responsive inline legend, set `display: block; max-width: 100%; height: auto;` on the SVG so it fits its container while preserving its aspect ratio.

Pass plain text for titles and return plain text from tick formatters. Both are XML-escaped. Return an empty string from the formatter to keep the mark and hide its text.

Inline labels and tick marks default to `currentColor` and inherit the surrounding text color. A standalone SVG uses its own text color, which is black by default.

Each continuous rendering generates a fresh gradient ID by default, so multiple SVGs can be embedded inline. Set `id` for deterministic output and use a distinct ID for each inline gradient in the same document. Discrete renderings use rectangles and do not emit an ID.

### Parameters

| Name | Type | Required | Description |
|------|------|----------|-------------|
| `options` | `object` | no | Rendering options |
| `options.width` | `number` | no | Finite positive bar width. Defaults to `200` |
| `options.height` | `number` | no | Finite positive bar height. Defaults to `20` |
| `options.orientation` | `string` | no | `'horizontal'` (default) or `'vertical'` |
| `options.reverse` | `boolean` | no | Flips the rendering direction. Defaults to `false` |
| `options.distribution` | `string` | no | Class sizing for discrete scales. `'proportional'` (default) uses numerical interval sizes, and `'uniform'` gives classes equal space. Continuous scales retain their numerical spacing |
| `options.samples` | `number` | no | Number of uniform gradient samples, an integer greater than or equal to `2`. Defaults to `256` |
| `options.id` | `string` | no | Gradient ID. Starts with an ASCII letter or underscore and may also contain digits, periods, and hyphens. Defaults to an automatically generated ID |
| `options.gutter` | `number` | no | Finite non-negative gap below the title and between the tick marks and their text. Defaults to `4` |
| `options.label` | `object` | no | Title configuration. Omit to render without a title |
| `options.label.text` | `string` | yes, with `label` | Plain title text. An empty string hides the title |
| `options.label.size` | `number` | no | Finite positive font size. Defaults to `12` |
| `options.label.color` | `string` | no | SVG text color. Defaults to `'currentColor'` |
| `options.label.align` | `string` | no | `'left'` (default), `'center'`, or `'right'` |
| `options.ticks` | `object` | no | Tick configuration. Omit to render without ticks |
| `options.ticks.values` | `number[]` | no | Finite values within the domain. Defaults to the class boundaries for a discrete scale or the domain values for a continuous scale. An empty array hides all ticks |
| `options.ticks.size` | `number` | no | Finite positive font size. Defaults to `10` |
| `options.ticks.color` | `string` | no | SVG color for tick marks and text. Defaults to `'currentColor'` |
| `options.ticks.format` | `function` | no | `(value: number) => string`. Defaults to `String` |

### Returns

| Type | Description |
|------|-------------|
| `string` | Standalone SVG markup containing the color scale |

### Examples

```js
import { ColorScale, svg } from '@kalisio/common-graphics'

const scale = new ColorScale({ colors: 'Spectral', domain: [0, 100] })
const markup = scale.toSVG()
const verticalMarkup = scale.toSVG({ width: 20, height: 200, orientation: 'vertical' })
const dataURL = svg.toDataURL(scale.toSVG())
```

![Horizontal Spectral gradient](../../../../packages/common-graphics/test/models/fixtures/color-scales/spectral-default-horizontal.svg)

![Vertical temperature gradient with non-uniform stops](../../../../packages/common-graphics/test/models/fixtures/color-scales/custom-nonuniform-negative-domain-vertical.svg)

```js
const scale = new ColorScale({
  colors: 'Spectral',
  domain: [0, 100],
  classes: [0, 10, 25, 50, 75, 100]
})

const markup = scale.toSVG()
const reversedMarkup = scale.toSVG({ reverse: true })
```

![Reversed Spectral scale with non-uniform classes](../../../../packages/common-graphics/test/models/fixtures/color-scales/spectral-nonuniform-classes-horizontal-reversed.svg)

```js
const scale = new ColorScale({ colors: ['green', 'yellow', 'red'], classes: [0, 10, 40, 100] })
const equalWidthLegend = scale.toSVG({
  width: 300,
  distribution: 'uniform',
  label: { text: 'Equal-width classes' },
  ticks: { values: [0, 5, 10, 25, 40, 70, 100] }
})
```

![Equal-width classes with ticks inside intervals](../../../../packages/common-graphics/test/models/fixtures/color-scales/legend-discrete-uniform-horizontal.svg)

```js
const temperature = new ColorScale({ colors: ['blue', 'white', 'red'], domain: [-20, 0, 40] })

const horizontalLegend = temperature.toSVG({
  width: 300,
  gutter: 4,
  label: { text: 'Temperature (°C)', size: 12, color: 'black', align: 'left' },
  ticks: { values: [-20, 0, 20, 40], size: 10, format: value => value.toFixed(1) }
})

const load = new ColorScale({ colors: ['navy', 'teal', 'gold'], classes: [-10, 0, 30, 50] })
const verticalLegend = load.toSVG({
  width: 25,
  height: 140,
  orientation: 'vertical',
  reverse: true,
  gutter: 6,
  label: { text: 'Load & capacity', color: '#222', align: 'center' },
  ticks: { size: 11, color: '#444', format: value => value === 0 ? '' : `${value.toFixed(1)} MW` }
})
```

![Horizontal discrete scale with title and automatic ticks](../../../../packages/common-graphics/test/models/fixtures/color-scales/legend-discrete-horizontal.svg)

![Reversed vertical legend with custom tick labels](../../../../packages/common-graphics/test/models/fixtures/color-scales/legend-discrete-vertical-reversed.svg)

## reverse

### Signature

```js
scale.reverse()
```

### Description

Creates an independent scale with the reference colors in reverse order. Domain positions, class boundaries, interpolation mode, clamping, and the no-data value carry over.

### Parameters

This method takes no parameters.

### Returns

| Type | Description |
|------|-------------|
| `ColorScale` | A new scale with reversed reference colors |

### Examples

```js
const reversed = temperature.reverse()
reversed.get(-20) // '#ff0000'
```

## getDomain

### Signature

```js
scale.getDomain()
```

### Description

Returns the effective bounds and any explicit intermediate color stops in the domain.

### Parameters

This method takes no parameters.

### Returns

| Type | Description |
|------|-------------|
| `number[]` | A copy of the numerical domain |

### Examples

```js
temperature.getDomain() // [-20, 0, 40]
pollutant.getDomain() // [0, 100]
```

## getColors

### Signature

```js
scale.getColors()
```

### Description

Returns the normalized reference colors. For generated class colors, use [`getIntervals()`](#getintervals).

### Parameters

This method takes no parameters.

### Returns

| Type | Description |
|------|-------------|
| `string[]` | A copy of the normalized reference colors |

### Examples

```js
temperature.getColors() // ['#0000ff', '#ffffff', '#ff0000']
```

## getClasses

### Signature

```js
scale.getClasses()
```

### Description

Returns the effective class boundaries, including boundaries generated from a numerical class count.

### Parameters

This method takes no parameters.

### Returns

| Type | Description |
|------|-------------|
| `number[] \| undefined` | A copy of the class boundaries for a discrete scale, or `undefined` for a continuous scale |

### Examples

```js
pollutant.getClasses() // [0, 20, 50, 100]
temperature.getClasses() // undefined
```

## getStops

### Signature

```js
scale.getStops()
```

### Description

Returns the positions and colors of the continuous reference stops. For a constant scale with one reference color, the stop is at the midpoint.

### Parameters

This method takes no parameters.

### Returns

| Type | Description |
|------|-------------|
| `Object[] \| undefined` | A new array of `{ value, color }` entries, or `undefined` for a discrete scale |

### Examples

```js
temperature.getStops()
// [
//   { value: -20, color: '#0000ff' },
//   { value: 0, color: '#ffffff' },
//   { value: 40, color: '#ff0000' }
// ]
```

## getIntervals

### Signature

```js
scale.getIntervals()
```

### Description

Returns the effective intervals and the same colors used by `get()`. Legend labels can use each interval’s lower bound and upper bound.

### Parameters

This method takes no parameters.

### Returns

| Type | Description |
|------|-------------|
| `Object[] \| undefined` | A new array of `{ min, max, color }` entries, or `undefined` for a continuous scale |

### Examples

```js
const legend = pollutant.getIntervals().map(({ min, max, color }) => ({
  label: `${min}–${max} µg/m³`,
  color
}))
// The first entry is { label: '0–20 µg/m³', color: '#008000' }
```
