---
title: ShapeFactory
description: Factory class for registering, building, and rendering shapes.
---

# ShapeFactory

Factory class for managing shape builders and creating shapes that can be rendered as SVG or PNG.

The factory automatically registers built-in shapes. See [Built-in shapes](../shapes/builtin-shapes.md) for the available types and their parameters.

```js
import { ShapeFactory } from '@kalisio/common-graphics'
```

The `@kalisio/common-graphics/shapes` subpath retains the `ShapeFactory` export for existing consumers.

::: tip

Shapes can also be explored and previewed in the [Shape Studio](../../../playground/shape-studio).

:::

## Constructor

Creates a `ShapeFactory` with a shape builder registry and two rendering caches.

The registry uses `Factory` from `@kalisio/common-core/primitives` and does not impose a size limit.

The SVG and PNG rendering caches use `Cache` from the same package, with LRU eviction and configurable maximum sizes.

Built-in shape builders are registered automatically.

### Signature

```js
new ShapeFactory(options)
```

### Parameters

| Name | Type | Required | Default | Description |
|---|---|---|---|---|
| `options` | `object` | no | — | Factory configuration |
| `options.svgCacheSize` | `number` | no | `100` | Maximum SVG cache entries |
| `options.pngCacheSize` | `number` | no | `100` | Maximum PNG cache entries |

### Examples

```js
const factory = new ShapeFactory()

const customFactory = new ShapeFactory({
  svgCacheSize: 200,
  pngCacheSize: 200
})
```

## Methods

### list

Returns the identifiers of all registered shape builders, including built-in and custom shapes.

#### Signature

```js
factory.list()
```

#### Returns

| Type | Description |
|------|-------------|
| `string[]` | Array of registered shape type identifiers |

#### Examples

```js
factory.list()
// ['circle', 'compass', 'cross', ...]
```

### has

Checks whether a builder exists for the specified shape type.

Throws if `type` is not a string.

#### Signature

```js
factory.has(type)
```

#### Parameters

| Name | Type | Required | Default | Description |
|---|---|---|---|---|
| `type` | `string` | yes | — | Shape type identifier |

#### Returns

| Type | Description |
|------|-------------|
| `boolean` | Whether the requested type is registered |

#### Examples

```js
factory.has('circle')
// true

factory.has('custom-shape')
// false
```

### register

Associates a shape type with a builder function.

When the type is already registered, its builder is replaced. Otherwise, a new entry is created.

The builder receives the shape parameters and must return a definition containing the dimensions, margin and SVG markup.

Throws if `type` is not a string or `buildFn` is not a function.

#### Signature

```js
factory.register(type, buildFn)
```

#### Parameters

| Name | Type | Required | Default | Description |
|---|---|---|---|---|
| `type` | `string` | yes | — | Identifier of the shape builder |
| `buildFn` | `function` | yes | — | Function receiving shape parameters and returning a shape definition |

The resulting shape definition must provide:

| Property | Type | Description |
|----------|------|-------------|
| `width` | `number` | Finite, strictly positive width |
| `height` | `number` | Finite, strictly positive height |
| `margin` | `number` | Room reserved for the stroke, in pixels, usually the stroke width. Finite, non-negative and lower than both `width` and `height` |
| `shape` | `string` | SVG markup for the geometry |

The builder may return additional properties that will be included in the resulting shape object. The renderer inserts `shape` as raw SVG markup. Use trusted markup and [`svg.escape()`](../utilities/svg.md#escape) for text you insert in a custom builder.

#### Examples

```js
import { svg } from '@kalisio/common-graphics'

factory.register('custom-circle', (params) => ({
  width: 50,
  height: 50,
  margin: 0,
  shape: svg.element('circle', { cx: 50, cy: 50, r: 50, fill: params.color }, [
    svg.element('title', {}, svg.escape(params.label ?? 'Custom circle'))
  ])
}))

factory.has('custom-circle')
// true
```

### build

Creates a shape using the builder registered for `params.shape`.

The builder receives the parameters and returns a definition that is merged with them. Properties returned by the builder take precedence over the original parameters.

The result includes two rendering methods:

- `toSVG()` returns the generated SVG markup with the original dimensions, including fractional values.
- `toPNG()` asynchronously returns a PNG data URL by passing the generated SVG to `image.fromSVG()`. Rasterizer size limits apply.

Rendering results are cached when a `key` is provided.

Throws if:

- `params` is not an object containing `shape`.

- The requested shape type is unknown.

- The resulting `width` or `height` is zero, negative, non-finite, or non-numeric.

- The resulting `margin` is negative, non-finite, or non-numeric, or is not lower than both `width` and `height`.

#### Signature

```js
factory.build(params)
```

#### Parameters

| Name | Type | Required | Default | Description |
|---|---|---|---|---|
| `params` | `object` | yes | — | Shape configuration |
| `params.shape` | `string` | yes | — | Registered shape type |
| `params.key` | `string` | no | — | Cache key for reusing SVG and PNG rendering results |
| `params.size` | `number[]` | no | — | Dimensions as finite, strictly positive numbers `[width, height]`. Standard shapes default to `[50, 50]` |
| `params.radius` | `number` | no | — | Finite, strictly positive sizing radius used by built-in shapes when `size` is omitted. Its interpretation depends on the builder |
| `params.radiusFactor` | `number` | no | — | Finite, strictly positive factor giving the height of built-in shapes from `radius`. Overrides the factor of the builder, e.g. `2` for a circle |
| `params.aspectRatio` | `number` | no | — | Finite, strictly positive ratio between the width and the height of built-in shapes sized from `radius`. Defaults to `4 / 7` for `round-pin` and `1` otherwise |
| `params.roundSize` | `boolean` | no | `false` | Rounds the width and height of built-in shapes sized from `radius` to whole pixels |
| `params.color` | `string` | no | — | Fill color. SVG defaults to black |
| `params.opacity` | `number` | no | `1` | Fill opacity between `0` and `1` |
| `params.stroke` | `object` | no | — | Outline configuration. See [stroke sub-object](#stroke-sub-object) |
| `params.icon` | `object` | no | — | Optional embedded icon. See [icon sub-object](#icon-sub-object) |
| `params.text` | `object` | no | — | Optional text element. See [text sub-object](#text-sub-object) |
| `params.transform` | `object` | no | — | SVG transformation for the geometry |
| `params.style` | `string` | no | — | CSS rules embedded in the SVG |

#### stroke sub-object

Defines the outline of the shape.

| Property | Description | Default |
|----------|-------------|---------|
| `width` | Stroke width in pixels | `1` |
| `color` | Stroke color. `transparent` disables stroke attributes | `'black'` |
| `opacity` | Stroke opacity between `0` and `1` | `1` |
| `lineCap` | SVG line cap (`butt`, `round`, `square`) | `'butt'` (SVG default) |
| `lineJoin` | SVG line join (`miter`, `round`, `bevel`) | `'miter'` (SVG default) |
| `dashArray` | Pattern of dashes and gaps | `none` |
| `dashOffset` | Offset of the dash pattern | `0` |
| `miterLimit` | Maximum miter length ratio | `4` |
| `alignment` | `center` draws the stroke across the outline, `inner` draws it inside the geometry only | `'center'` |

When `stroke` is omitted, no stroke attributes are generated.

The renderer applies `vector-effect="non-scaling-stroke"` when stroke properties are enabled.

For a centered stroke, the geometry is drawn in `width - stroke.width` by `height - stroke.width` pixels, which leaves room for the half of the stroke drawn outside it. The stroke width must therefore be lower than both dimensions. With a `miter` line join, sharp corners such as star or triangle tips can still extend slightly beyond the shape dimensions.

An `inner` stroke is drawn with twice its width and clipped by the geometry, so that only its inner half remains. No room is then reserved around the geometry, which fills the whole shape dimensions.

Example:

```js
const stroke = {
  width: 2,
  color: '#ff0000',
  opacity: 0.8,
  lineCap: 'round',
  lineJoin: 'round',
  dashArray: '5 3'
}
```

#### icon sub-object

Adds an icon to the rendered shape.

Icons can be provided through CSS classes, an image URL, or an SVG sprite symbol.

| Property | Description | Default |
|----------|-------------|---------|
| `classes` | CSS classes for rendering a font or CSS-based icon. String or array of strings | `undefined` |
| `url` | Image URL | `undefined` |
| `symbol` | SVG sprite reference, for example `/assets/icons.svg#aircraft` | `undefined` |
| `color` | Icon color, used for CSS icons or SVG symbols | inherited or black for SVG symbols |
| `opacity` | SVG symbol opacity | `1` |
| `size` | Icon size in pixels, interpreted according to the rendering mode | mode-dependent |
| `origin` | Icon anchor point as `[x, y]` in SVG viewBox units | `[50, 50]` |
| `transform` | SVG transformation in the local coordinate space of the icon. See [transform sub-object](#transform-sub-object) | `undefined` |

For CSS-based icons, the renderer creates a `foreignObject` containing an HTML icon element.

For SVG symbols, it creates an SVG `use` element. Image URLs produce an SVG `image` element.

The default CSS icon font size is `12` pixels. SVG symbols and images cover the whole shape geometry when no size is supplied, keeping their aspect ratio.

All icon types are centered on their `origin`. Transformations are applied relative to this point. See [overlay positioning](#overlay-positioning).

Example:

```js
const icon = {
  symbol: '/assets/icons.svg#aircraft',
  color: '#ffffff',
  size: 24
}
```

#### text sub-object

Adds text to the shape.

If `text.label` is absent or empty, the text element is omitted. Numeric labels, including `0`, are supported. Pass plain text for labels. The renderer escapes XML characters automatically.

| Property | Description | Default |
|----------|-------------|---------|
| `label` | Text to display | `undefined` |
| `size` | Font size in pixels | `12` |
| `color` | Text fill color | inherited |
| `font` | Font family | inherited |
| `style` | Font style, such as `normal` or `italic` | inherited |
| `weight` | Font weight, such as `normal` or `bold` | inherited |
| `variant` | Font variant | inherited |
| `cursor` | CSS cursor style | inherited |
| `classes` | CSS class name or array of class names | `undefined` |
| `origin` | Text anchor point as `[x, y]` in SVG viewBox units | `[50, 50]` |
| `transform` | SVG transformation in the local coordinate space of the text. See [transform sub-object](#transform-sub-object) | `undefined` |

Text is centered on its `origin`. The generated text uses:

```xml
text-anchor="middle"

alignment-baseline="central"
```

The font size is converted to viewBox units, taking the stroke into account, so that the text is rendered at the requested size in pixels.

Transformations are applied relative to the text origin. See [overlay positioning](#overlay-positioning).

CSS classes can be styled through the shape-level `style` property or through external stylesheets when the SVG is embedded directly in the DOM.

Embedded CSS is useful when the SVG is used as a standalone image.

Example:

```js
const text = {
  label: 'A',
  size: 16,
  color: '#ffffff',
  weight: 'bold',
  classes: ['shape-label']
}
```

#### overlay positioning

Icons and text use the same positioning model. Standard shape geometry uses a normalized coordinate space from `0` to `100` on both axes.

- `origin` specifies the overlay anchor point in this coordinate space. It defaults to `[50, 50]`, the center of the normalized shape geometry, unless the builder supplies another origin.
- `transform` specifies an optional transformation in the overlay's local coordinate space, where `[0, 0]` corresponds to its origin. Some built-in shapes supply a default translation to better center their overlays in the geometry: the triangles move them to their centroid (`[0, 16.6667]` for `triangle`, `[0, -16.6667]` for `triangle-down`, `[-16.6667, 0]` for `triangle-right` and `[16.6667, 0]` for `triangle-left`) and the pins into their head (`[0, -14]` for `marker-pin`, `[0, -10]` for `square-pin` and `[0, -21.42]` for `round-pin`). A `transform` set on the overlay replaces this default translation.

Translation values are expressed in SVG viewBox units, not output pixels. Positive values move the overlay to the right and down. Rotation and scaling use the local origin unless an explicit rotation pivot is provided. A viewBox unit is proportional to the shape height, so the same translation moves an overlay by more pixels on a larger shape.

On a non-square shape, overlays are scaled back horizontally so that they are not stretched, a unit then having the same length in pixels on both axes.

For example, move a text overlay 20 units above the default center:

```js
const text = {
  label: 'A',
  transform: {
    translate: [0, -20]
  }
}
```

To position an icon at a different anchor point and rotate it around that point:

```js
const icon = {
  symbol: '/assets/icons.svg#aircraft',
  size: 24,
  origin: [50, 30],
  transform: {
    rotate: [45]
  }
}
```

#### transform sub-object

Defines geometric SVG transformations.

| Property | Description |
|----------|-------------|
| `rotate` | Rotation arguments, such as `[45]` or `[45, 50, 50]` |
| `translate` | Translation arguments, such as `[10, 20]` |
| `scale` | Scaling arguments, such as `[0.8]` or `[0.8, 0.8]` |
| `skewX` | Horizontal skew angle in degrees |
| `skewY` | Vertical skew angle in degrees |

Shape transformations are emitted in the fixed order `rotate`, `translate`, `scale`, `skewX`, `skewY`. Arguments can be numbers, arrays, or numeric strings separated by whitespace or commas. Use `scale: [0]` for a zero scale because the shape configuration omits scalar zero transformations.

For geometry, transformation coordinates refer to the shape coordinate space. For icon and text overlays, they refer to the local coordinate space defined by `origin`. For example, `rotate: [45]` rotates an overlay around its origin, whereas `rotate: [45, 50, 50]` specifies a pivot offset by `[50, 50]` in that local coordinate space.

Example:

```js
const transform = {
  rotate: [45, 50, 50],
  translate: [10, 20],
  scale: [0.8, 0.8]
}
```

#### style

The `style` property specifies CSS rules inserted as text into a `style` element in the generated SVG. Pass CSS source directly. The renderer escapes XML characters.

These rules can target SVG elements and text classes. They are retained when the SVG is exported as an image.

CSS declarations may override presentation attributes such as fill color and font properties.

Example:

```js
const style = `

  .shape-label {
    font-family: sans-serif;

    font-weight: bold;

    pointer-events: none;
  }

`
```

#### Returns

| Type | Description |
|------|-------------|
| `object` | Generated shape definition with `toSVG()` and `toPNG()` methods |

#### Examples

```js
const shape = factory.build({
  shape: 'circle',
  size: [64, 64],
  color: '#1976d2',
  stroke: {
    width: 2,
    color: '#ffffff'
  }
})

const svg = shape.toSVG()

const png = await shape.toPNG()
```

With rendering cache:

```js
const shape = factory.build({
  shape: 'circle',
  key: 'blue-circle-64',
  size: [64, 64],
  color: '#1976d2'
})

const svg = shape.toSVG()
```

Choose a unique key for each rendering configuration. The built-in star builder also includes the branch count and inner radius ratio in its cache key. A custom builder can return a non-empty string under the `renderCacheKey` symbol exported by `@kalisio/common-graphics`. This overrides the key used for rendering without changing the public `key` on the shape.
