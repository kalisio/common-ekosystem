---
title: common-graphics
description: Graphics utilities for the Kalisio ekosystem
---

# common-graphics

_Graphics utilities for the Kalisio ekosystem_

## Overview

**common-graphics** is a lightweight library that provides graphics utilities that work in both **browsers** and **Node.js**.

It is organized into three groups.

- Models for mapping numerical data to colors with [ColorScale](./models/color-scale.md), managing named colors with [Palette](./models/palette.md), and building shapes with [ShapeFactory](./models/shape-factory.md)
- Utilities for working with [colors](./utilities/color.md), [images](./utilities/image.md), and [SVG markup](./utilities/svg.md)
- [Built-in shapes](./shapes/builtin-shapes.md) for markers that can render as SVG or PNG

## Installation

Install with your preferred package manager:

::: code-group

```bash [pnpm]
pnpm add @kalisio/common-graphics
```

```bash [npm]
npm install @kalisio/common-graphics
```

```bash [yarn]
yarn add @kalisio/common-graphics
```

:::

## Usage

### Imports

The package can be imported from its root entry point:

```js
import { color, COLORS, COLOR_BREWER, CSS_COLORS, image, ColorScale, Palette, ShapeFactory } from '@kalisio/common-graphics'
```

Utilities and shape helpers are also available through their existing subpaths.

```js
import { image, svg } from '@kalisio/common-graphics/utilities'
import { computeStandardSize } from '@kalisio/common-graphics/shapes'
```

In the package source, shape renderers, built-in shape definitions, and shape helpers are grouped under `src/renderers/shapes/`. The `@kalisio/common-graphics/shapes` subpath provides the shape helpers and `ShapeFactory`.

### Examples

See the module documentation for detailed usage examples of all available functions.

#### Mapping temperatures to colors

```js
import { ColorScale } from '@kalisio/common-graphics'

const scale = new ColorScale({
  colors: ['blue', 'white', 'red'],
  domain: [-20, 0, 40],
  noDataColor: 'transparent'
})

scale.get(0) // '#ffffff'
scale.get(null) // '#00000000'
```

#### Composing a palette

```js
import { CSS_COLORS, Palette } from '@kalisio/common-graphics'

const palette = new Palette(CSS_COLORS)
palette.add({ primary: '#0082ff', red: '#f44336' })

palette.resolve('red') // '#f44336'
palette.nearest('#0083ff') // 'primary'
```

#### Rendering shapes

```js
import { ShapeFactory } from '@kalisio/common-graphics'

const factory = new ShapeFactory()

const shape = factory.build({
  shape: 'circle',
  size: [50, 50],
  color: 'red',
  stroke: {
    color: 'black',
    width: 2
  }
})

const svg = await shape.toSVG()
```

Built-in shapes can be used directly without explicit registration.
Custom shapes can also be registered with `factory.register()`.
