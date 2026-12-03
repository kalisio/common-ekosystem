---
title: Palette
description: Mutable collections of named colors.
---

# Palette

`Palette` stores named colors in insertion order. Each instance owns its collection. Colors are normalized by [`color.hex()`](../utilities/color.md#hex) and retain their alpha channel.

## Composing a palette

Start with [`CSS_COLORS`](../utilities/color.md#css-colors), then add application colors or override a standard name.

```js
import { CSS_COLORS, Palette } from '@kalisio/common-graphics'

const palette = new Palette(CSS_COLORS)

palette.add({
  primary: '#0082ff',
  secondary: '#26a69a',
  red: '#f44336'
})

palette.resolve('red') // '#f44336'
palette.find('#0082ff') // 'primary'
palette.nearest('#0083ff') // 'primary'
```

Names passed to `add()`, `remove()`, `has()`, and `get()` must be non-empty strings. Development assertions validate names and the collection type. If a color fails to normalize, `add()` reports the name of the invalid entry.

The palette accepts color representations supported by chroma.js, including RGB arrays and numeric colors such as `0x0082ff`. An unresolvable value such as a misspelled name returns `undefined` from `resolve()`, `find()`, `nearest()`, and `farthest()`. The standalone `color.nearest()` and `color.farthest()` utilities expect a valid color argument and assert it in development.

## constructor

### Signature

```js
new Palette(colors = {})
```

### Description

Creates an independent palette. The supplied colors are normalized and copied into the palette.

### Parameters

| Name | Type | Required | Description |
|------|------|----------|-------------|
| `colors` | `Object` | no | A plain object mapping names to colors. Defaults to an empty object |

### Returns

| Type | Description |
|------|-------------|
| `Palette` | The new palette |

### Examples

```js
const empty = new Palette()
const palette = new Palette(CSS_COLORS)
```

## add

### Signature

```js
palette.add(colors)
```

### Description

Adds named colors and replaces existing colors in place. New names are appended in object enumeration order. All colors are normalized before any entries are changed.

### Parameters

| Name | Type | Required | Description |
|------|------|----------|-------------|
| `colors` | `Object` | yes | A plain object mapping non-empty names to valid colors |

### Returns

| Type | Description |
|------|-------------|
| `Palette` | The same palette |

### Examples

```js
palette.add({ primary: '#0082ff', red: '#f44336' })
```

## remove

### Signature

```js
palette.remove(name)
```

### Description

Removes a registered color. Passing a missing name leaves the palette unchanged.

### Parameters

| Name | Type | Required | Description |
|------|------|----------|-------------|
| `name` | `string` | yes | The name to remove |

### Returns

| Type | Description |
|------|-------------|
| `Palette` | The same palette |

### Examples

```js
palette.remove('secondary')
```

## clear

### Signature

```js
palette.clear()
```

### Description

Removes all named colors.

### Parameters

This method takes no parameters.

### Returns

| Type | Description |
|------|-------------|
| `Palette` | The same palette |

### Examples

```js
palette.clear()
```

## has

### Signature

```js
palette.has(name)
```

### Description

Checks for an exact, case-sensitive registered name.

### Parameters

| Name | Type | Required | Description |
|------|------|----------|-------------|
| `name` | `string` | yes | The registered name to look up |

### Returns

| Type | Description |
|------|-------------|
| `boolean` | Whether the palette contains the name |

### Examples

```js
palette.has('primary')
// true
```

## get

### Signature

```js
palette.get(name)
```

### Description

Looks up a registered name.

### Parameters

| Name | Type | Required | Description |
|------|------|----------|-------------|
| `name` | `string` | yes | The registered name to look up |

### Returns

| Type | Description |
|------|-------------|
| `string \| undefined` | The normalized color, or `undefined` if the name is absent |

### Examples

```js
palette.get('red')
// '#f44336'
```

## resolve

### Signature

```js
palette.resolve(value)
```

### Description

Looks up a registered name first, then tries to normalize the value as a color.

### Parameters

| Name | Type | Required | Description |
|------|------|----------|-------------|
| `value` | `any` | yes | A palette name or a color representation supported by chroma.js |

### Returns

| Type | Description |
|------|-------------|
| `string \| undefined` | The normalized color, or `undefined` if the value cannot be resolved |

### Examples

```js
palette.resolve('red')
// '#f44336'
palette.resolve('rgb(0,0,0)')
// '#000000'
palette.resolve('unknown')
// undefined
```

## find

### Signature

```js
palette.find(value)
```

### Description

Resolves the value and compares it with the normalized entries, including alpha. If several names have an equivalent color, the first registered name wins. For example, with `{ primary: '#f00', danger: '#f00' }`, `find('danger')` returns `'primary'`.

### Parameters

| Name | Type | Required | Description |
|------|------|----------|-------------|
| `value` | `any` | yes | A palette name or a color representation supported by chroma.js |

### Returns

| Type | Description |
|------|-------------|
| `string \| undefined` | The first matching name, or `undefined` if there is no match |

### Examples

```js
palette.find('rgb(0, 130, 255)')
// 'primary'
```

## nearest

### Signature

```js
palette.nearest(value, options)
```

### Description

Resolves the value and selects the closest entry using [`color.nearest()`](../utilities/color.md#nearest). Equal distances favor the first registered entry.

### Parameters

| Name | Type | Required | Description |
|------|------|----------|-------------|
| `value` | `any` | yes | A palette name or a color representation supported by chroma.js |
| `options.mode` | `string` | no | Color space for distance measurement. Supports `'lab'` (default), `'rgb'`, and `'oklab'` |

### Returns

| Type | Description |
|------|-------------|
| `string \| undefined` | The closest name, or `undefined` if the palette is empty or the value cannot be resolved |

### Examples

```js
palette.nearest('#0083ff')
// 'primary'
```

## farthest

### Signature

```js
palette.farthest(value, options)
```

### Description

Resolves the value and selects the farthest entry using [`color.farthest()`](../utilities/color.md#farthest). Equal distances favor the first registered entry.

### Parameters

| Name | Type | Required | Description |
|------|------|----------|-------------|
| `value` | `any` | yes | A palette name or a color representation supported by chroma.js |
| `options.mode` | `string` | no | Color space for distance measurement. Supports `'lab'` (default), `'rgb'`, and `'oklab'` |

### Returns

| Type | Description |
|------|-------------|
| `string \| undefined` | The farthest name, or `undefined` if the palette is empty or the value cannot be resolved |

### Examples

```js
const grayscale = new Palette({ light: 'white', dark: 'black' })
grayscale.farthest('#eeeeee', { mode: 'rgb' })
// 'dark'
```

## names

### Signature

```js
palette.names()
```

### Description

Returns a new array of names in insertion order.

### Parameters

This method takes no parameters.

### Returns

| Type | Description |
|------|-------------|
| `string[]` | The registered names |

### Examples

```js
new Palette({ primary: '#0082ff' }).names()
// ['primary']
```

## values

### Signature

```js
palette.values()
```

### Description

Returns a new array of normalized colors in insertion order. Equivalent colors can appear more than once.

### Parameters

This method takes no parameters.

### Returns

| Type | Description |
|------|-------------|
| `string[]` | The normalized colors |

### Examples

```js
new Palette({ primary: '#0082ff' }).values()
// ['#0082ff']
```

## entries

### Signature

```js
palette.entries()
```

### Description

Returns a new array of name and value pairs in insertion order. The pairs can be modified independently of the palette.

### Parameters

This method takes no parameters.

### Returns

| Type | Description |
|------|-------------|
| `[string, string][]` | The registered name and normalized color pairs |

### Examples

```js
new Palette({ primary: '#0082ff' }).entries()
// [['primary', '#0082ff']]
```
