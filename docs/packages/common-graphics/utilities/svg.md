---
title: svg
description: Synchronous utilities for composing and encoding SVG markup.
---

# svg

The `svg` utility composes SVG markup and encodes SVG data URLs. It works synchronously in Node.js and browsers.

::: warning
This utility is not an SVG sanitizer. Never use it to sanitize untrusted markup. Pass trusted SVG markup as element content and escape text explicitly with `svg.escape()`.
:::

## escape

### Signature

```js
svg.escape(value)
```

### Description

Converts the value to a string and replaces `&`, `<`, `>`, `"`, and `'` with their XML entities. Use it when inserting text into an element.

### Parameters

| Name | Type | Required | Description |
|------|------|----------|-------------|
| `value` | `any` | yes | Value to convert to an XML-escaped string |

### Returns

| Type | Description |
|------|-------------|
| `string` | XML-escaped text |

### Examples

```js
svg.escape('Paris & Lyon < 30°C') // 'Paris &amp; Lyon &lt; 30°C'
svg.escape(42) // '42'
```

## attributes

### Signature

```js
svg.attributes(attributes = {})
```

### Description

Serializes a plain object into space-separated SVG attributes. Values are converted to strings and automatically XML-escaped. Attributes with `null` or `undefined` values are omitted. Zero, `false`, and empty strings are preserved.

Names use ASCII letters or underscores as the first character, followed by ASCII letters, digits, underscores, hyphens, or periods. A namespace prefix can precede the name, separated by a colon.

Invalid attribute and element names throw a `TypeError` in development and production.

### Parameters

| Name | Type | Required | Description |
|------|------|----------|-------------|
| `attributes` | `object` | no | Attribute names and values |

### Returns

| Type | Description |
|------|-------------|
| `string` | Serialized attributes, or an empty string when there are none |

### Examples

```js
svg.attributes({ 'stroke-width': 2, 'aria-label': 'A & B', x: 0 })
// 'stroke-width="2" aria-label="A &amp; B" x="0"'
```

## element

### Signature

```js
svg.element(name, attributes, content)
```

### Description

Creates an SVG element using the same name rules and attribute escaping as [`svg.attributes()`](#attributes). Content is inserted as raw markup, and arrays are joined without separators. Use [`svg.escape()`](#escape) for text. Omitted, `null`, or `undefined` content produces a self-closing element. An explicit empty string or empty array produces opening and closing tags.

### Parameters

| Name | Type | Required | Description |
|------|------|----------|-------------|
| `name` | `string` | yes | Element name, optionally namespace-qualified |
| `attributes` | `object` | no | Attribute names and values |
| `content` | `string \| string[]` | no | Raw markup or an array of markup strings |

### Returns

| Type | Description |
|------|-------------|
| `string` | SVG element markup |

### Examples

```js
svg.element('circle', { r: 5 }) // '<circle r="5"/>'
svg.element('text', { x: 8 }, svg.escape('A & B'))
// '<text x="8">A &amp; B</text>'
```

## create

### Signature

```js
svg.create(attributes = {}, content = '')
```

### Description

Creates an SVG document with a root `svg` element. It automatically declares `xmlns="http://www.w3.org/2000/svg"` and replaces any supplied default namespace. Attribute and content handling follow [`svg.element()`](#element).

Numeric attributes such as `width` and `height` retain their fractional values in the generated SVG. Shape renderers accept finite, strictly positive viewport dimensions.

### Parameters

| Name | Type | Required | Description |
|------|------|----------|-------------|
| `attributes` | `object` | no | Root attributes such as `width`, `height`, and `viewBox` |
| `content` | `string \| string[]` | no | Root content as raw markup or an array of markup strings |

### Returns

| Type | Description |
|------|-------------|
| `string` | SVG document markup |

### Examples

```js
const markup = svg.create({ width: 20, height: 20, viewBox: '0 0 20 20' }, [
  svg.element('title', {}, 'Marker'),
  svg.element('circle', { cx: 10, cy: 10, r: 5 })
])
```

## transform

### Signature

```js
svg.transform(transforms = {})
```

### Description

Serializes transformations in the insertion order of the provided properties. Each transformation name can occur only once in a transformation object. Values can be finite numbers or arrays of finite numbers. Use a scalar or a one-element array when the transformation accepts one argument. Properties with `null` or `undefined` values are omitted.

| Transformation | Arguments |
|----------------|-----------|
| `translate` | `x` or `[x, y]` |
| `rotate` | `angle` or `[angle, cx, cy]` |
| `scale` | `x` or `[x, y]` |
| `skewX`, `skewY` | `angle` |
| `matrix` | `[a, b, c, d, e, f]` |

### Parameters

| Name | Type | Required | Description |
|------|------|----------|-------------|
| `transforms` | `object` | no | Transformation names and numerical arguments |

### Returns

| Type | Description |
|------|-------------|
| `string \| undefined` | Value for an SVG `transform` attribute, or `undefined` when there are no transformations so attribute serialization omits it |

### Examples

```js
svg.transform({ translate: [10, 5], rotate: -30, scale: 1.5 })
// 'translate(10 5) rotate(-30) scale(1.5)'

svg.element('g', { transform: svg.transform({}) })
// '<g/>'
```

When using the built-in shape configuration, follow the [ShapeFactory transform options](../models/shape-factory.md#transform-sub-object), which use a fixed transformation order.

## toDataURL

### Signature

```js
svg.toDataURL(markup)
```

### Description

Encodes SVG markup as an `image/svg+xml` data URL using URI percent-encoding. The output has no Base64 encoding.

In CSS, put the data URL in a double-quoted `url("…")` value so any parentheses in the URL stay inside the string.

### Parameters

| Name | Type | Required | Description |
|------|------|----------|-------------|
| `markup` | `string` | yes | SVG markup |

### Returns

| Type | Description |
|------|-------------|
| `string` | Percent-encoded SVG data URL |

### Examples

```js
const url = svg.toDataURL(svg.create())
decodeURIComponent(url.slice(url.indexOf(',') + 1)) === svg.create()
// true
```

To encode an SVG generated by a shape, pass `shape.toSVG()` to `svg.toDataURL()`.

## Composing an SVG illustration

```js
import { svg } from '@kalisio/common-graphics'

const label = 'A & B < 30°C'
const group = svg.element('g', {
  transform: svg.transform({ translate: [10, 16], scale: 1.25 })
}, [
  svg.element('circle', { cx: 0, cy: -4, r: 3, fill: 'royalblue' }),
  svg.element('text', { x: 8, y: 0 }, svg.escape(label))
])

const markup = svg.create({ width: 160, height: 32, viewBox: '0 0 160 32' }, group)
const url = svg.toDataURL(markup)
```
