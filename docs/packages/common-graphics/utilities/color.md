---
title: color
description: Utility functions for validating, comparing, and generating colors.
---

# color

Utility functions for validating, comparing, and generating colors using chroma.js.

## CSS_COLORS

An immutable object mapping standard CSS color names provided by chroma.js to their hexadecimal values. Pass it to [Palette](../models/palette.md) to create a mutable collection of named colors.

```js
import { CSS_COLORS } from '@kalisio/common-graphics'

CSS_COLORS.rebeccapurple
// '#663399'
```

## COLORS

An immutable array containing the keys of `CSS_COLORS` in the same order.

```js
import { COLORS } from '@kalisio/common-graphics'

// ['aliceblue', 'antiquewhite', 'aqua', ...]
```

Used as the default color palette by `nearest` and `farthest`.

## COLOR_BREWER

A frozen object containing the named color collections provided by chroma.js. Each collection is a frozen array of hexadecimal colors. Use the collection name or pass an array to [ColorScale](../models/color-scale.md) or [`color.scale()`](#scale).

```js
import { COLOR_BREWER } from '@kalisio/common-graphics'

COLOR_BREWER.Spectral[0]
// '#9e0142'
```

## is

### Signature

```js
color.is (value)
```

### Description

Returns `true` if `value` is a valid color recognized by chroma.js.

Supports hexadecimal strings, CSS color names, RGB/HSL notation, numeric color values, and other formats supported by chroma.js.

### Parameters

| Name | Type | Required | Description |
|------|------|----------|-------------|
| `value` | `any` | yes | The value to test |

### Returns

| Type | Description |
|------|-------------|
| `boolean` | `true` if the value is a valid color, `false` otherwise |

### Examples

```js
color.is('#ff0000')
// true

color.is('red')
// true

color.is('hsl(0, 100%, 50%)')
// true

color.is(0xff0000)
// true

color.is('not-a-color')
// false

color.is(null)
// false
```

## hex

### Signature

```js
color.hex(value)
```

### Description

Normalizes a color supported by chroma.js to lowercase hexadecimal. Opaque colors use `#rrggbb`. Colors with an alpha byte below full opacity use `#rrggbbaa`. Invalid colors throw an error.

### Parameters

| Name | Type | Required | Description |
|------|------|----------|-------------|
| `value` | `any` | yes | A color representation supported by chroma.js |

### Returns

| Type | Description |
|------|-------------|
| `string` | The normalized hexadecimal color |

### Examples

```js
color.hex('#ABC')
// '#aabbcc'

color.hex('rgba(255, 0, 0, 0.5)')
// '#ff000080'
```

## rgba

### Signature

```js
color.rgba(value)
```

### Description

Converts a color to red, green, blue, and alpha channels. The channels use the same byte values as the normalized hexadecimal color from [`color.hex()`](#hex). Invalid colors throw an error.

### Parameters

| Name | Type | Required | Description |
|------|------|----------|-------------|
| `value` | `any` | yes | A color representation supported by chroma.js |

### Returns

| Type | Description |
|------|-------------|
| `number[]` | Four integer channels from 0 to 255 in RGBA order |

### Examples

```js
color.rgba('red')
// [255, 0, 0, 255]

color.rgba('#ff000080')
// [255, 0, 0, 128]
```

## contrast

### Signature

```js
color.contrast(value, light = 'white', dark = 'black', method = 'wcag')
```

### Description

Returns the foreground candidate with the higher contrast score against the background color `value`.

Useful for selecting a readable foreground color for a given background.

WCAG measures contrast as a ratio based on relative luminance. APCA estimates perceived text contrast and accounts for whether the foreground is lighter or darker than the background. The function compares the absolute APCA scores.

If both candidates have the same contrast score, the first candidate (`light`) is returned.

Throws for an invalid color or an unsupported method.

### Parameters

| Name | Type | Required | Description |
|------|------|----------|-------------|
| `value` | `string` | yes | The background color |
| `light` | `string` | no | The light foreground candidate. Defaults to `'white'` |
| `dark` | `string` | no | The dark foreground candidate. Defaults to `'black'` |
| `method` | `string` | no | `'wcag'` for the WCAG contrast ratio or `'apca'` for APCA perceptual contrast. Defaults to `'wcag'` |

### Returns

| Type | Description |
|------|-------------|
| `string` | The candidate with the higher contrast score against `value` |

### Examples

```js
color.contrast('#ffffff')
// 'black'

color.contrast('#000000')
// 'white'

color.contrast('#1976d2', '#e3f2fd', '#0d47a1')
// '#e3f2fd'

color.contrast('#0082ff', 'white', 'black', 'wcag')
// 'black'

color.contrast('#0082ff', 'white', 'black', 'apca')
// 'white'
```

APCA is experimental and does not guarantee WCAG 2.2 compliance. With either method, selecting the higher-scoring candidate does not guarantee that it meets WCAG accessibility thresholds.

## nearest

### Signature

```js
color.nearest(value, colors = COLORS, options = {})
```

### Description

Returns the color from `colors` that is perceptually closest to `value`.

Uses the Euclidean distance implemented by `chroma.distance`. The default is CIELAB (Delta E 1976). Use `options.mode` to select RGB or OKLab. These comparisons use color channels and ignore alpha.

When `colors` is omitted, the search is performed across the HTML/CSS named colors defined by `COLORS`.

If multiple candidates have the same distance, the first one is returned.

Throws if `value` is not a valid color or `colors` is not a non-empty array.

### Parameters

| Name | Type | Required | Description |
|------|------|----------|-------------|
| `value` | `string` | yes | The reference color |
| `colors` | `string[]` | no | The candidate colors. Defaults to `COLORS` |
| `options.mode` | `string` | no | Color space for distance measurement. Supports `'lab'` (default), `'rgb'`, and `'oklab'` |

### Returns

| Type | Description |
|------|-------------|
| `string` | The closest candidate from `colors` |

### Examples

```js
color.nearest('#ff0000', ['red', 'green', 'blue'])
// 'red'

color.nearest('#ff0001', ['#ff0000', '#00ff00', '#0000ff'])
// '#ff0000'

// Search the full HTML/CSS named color palette
color.nearest('#ff0000')
// 'red'
```

## farthest

### Signature

```js
color.farthest(value, colors = COLORS, options = {})
```

### Description

Returns the color from `colors` that is perceptually farthest from `value`.

Uses the same distance measurement and color-space options as [`color.nearest()`](#nearest).

This function maximizes perceptual color difference, not the WCAG contrast ratio. Use `contrast` when selecting a foreground color for readability.

When `colors` is omitted, the search is performed across the HTML/CSS named colors defined by `COLORS`.

If multiple candidates have the same distance, the first one is returned.

Throws if `value` is not a valid color or `colors` is not a non-empty array.

### Parameters

| Name | Type | Required | Description |
|------|------|----------|-------------|
| `value` | `string` | yes | The reference color |
| `colors` | `string[]` | no | The candidate colors. Defaults to `COLORS` |
| `options.mode` | `string` | no | Color space for distance measurement. Supports `'lab'` (default), `'rgb'`, and `'oklab'` |

### Returns

| Type | Description |
|------|-------------|
| `string` | The farthest candidate from `colors` |

### Examples

```js
color.farthest('#ffffff', ['white', 'gray', 'black'])
// 'black'

color.farthest('#000000', ['white', 'gray', 'black'])
// 'white'

// Search the full HTML/CSS named color palette
color.farthest('#1976d2')
// Returns the named color with the largest Lab distance
```

## scale

### Signature

```js
color.scale (options = {})
```

### Description

Creates a chroma.js color scale from a set of colors or a named ColorBrewer palette. When colors are omitted, the scale uses `'Spectral'`.

The scale optionally supports a numeric domain, discrete classes, and an interpolation mode.

Returns a chroma.js scale function that maps numeric values to Chroma color objects. [ColorScale](../models/color-scale.md) provides immutable configuration, hexadecimal results, and interval metadata.

When `options.classes` is an array of explicit breakpoints, `options.domain` is ignored. The breakpoints define the class boundaries directly.

When `options.classes` is a number, `options.domain` determines the range over which the classes are distributed.

Invalid configurations may produce errors from chroma.js.

### Parameters

| Name | Type | Required | Description |
|------|------|----------|-------------|
| `options` | `object` | no | Scale configuration |
| `options.colors` | `string[] \| string` | no | Array of colors or a named ColorBrewer palette. Defaults to `'Spectral'` |
| `options.domain` | `number[]` | no | Input domain. Defaults to `[0, 1]`. Ignored when `classes` is an array |
| `options.classes` | `number \| number[]` | no | Number of discrete classes or explicit class breakpoints |
| `options.mode` | `string` | no | Chroma interpolation mode. Defaults to `'rgb'`. See [supported modes](../models/color-scale.md#constructor) |

### Returns

| Type | Description |
|------|-------------|
| `ChromaScale` | A chroma.js scale function returning chroma.js color objects |

### Examples

```js
color.scale()(0).hex() // '#9e0142'
color.scale({ domain: [0, 100] })(0).hex() // '#9e0142'

// Continuous scale between two colors
const continuousScale = color.scale({
  colors: ['white', 'red']
})

continuousScale(0.5).hex()
// '#ff8080'

// Scale with a numeric domain
const domainScale = color.scale({
  colors: ['blue', 'red'],
  domain: [0, 100]
})

domainScale(75).hex()
// '#bf0040'

// Fixed number of discrete classes over a domain
const classesScale = color.scale({
  colors: ['yellow', 'red'],
  domain: [0, 100],
  classes: 5
})

// Explicit class breakpoints
const breakpointsScale = color.scale({
  colors: ['green', 'yellow', 'red'],
  classes: [0, 30, 70, 100]
})

// Named ColorBrewer palette
const brewerScale = color.scale({
  colors: 'OrRd',
  domain: [0, 100],
  mode: 'lab'
})

brewerScale(50).hex()

// Access chroma.js scale methods
brewerScale.colors(5)
brewerScale.mode('lab')
brewerScale.nodata('#cccccc')
```

The returned scale exposes the standard chroma.js scale API, including `colors`, `mode`, `padding`, `gamma`, `nodata`, and `correctLightness`.
