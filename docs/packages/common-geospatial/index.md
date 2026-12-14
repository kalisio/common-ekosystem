---
title: common-geospatial
description: Geospatial utilities for the Kalisio ekosystem
---

# common-geospatial

_Geospatial utilities for the Kalisio ekosystem_

## Overview

**common-geospatial** is organized around four modules.

- [foundation](./foundation/axes.md) — Coordinates, projections, and geometry primitives.
- [operators](./operators/is-like.md) — GeoJSON validation and processing.
- [io](./io/geojson.md) — Readers for GeoJSON, GPX, and KML.
- [utilities](./utilities/locales.md) — Localized catalogs and [n-vector calculations](./utilities/nvector.md).

Use [setup](./setup.md) to register the catalogs for direction labels and validation messages.

### Geometry validation and repair

[Validate a document](./operators/validate.md) before applying [repairs](./operators/fix.md). The root coordinate system determines which checks apply. The [GeoJSON validation rules](./operators/validation-rules.md) explain the checks, error and warning codes, and how to display localized diagnostics.

## Installation

Node.js applications require Node.js 24 or later. Install the required peers `@kalisio/common-core`, `@turf/buffer`, `@turf/convex`, `@turf/helpers`, `@turf/meta`, `@xmldom/xmldom`, `heap-js` and `proj4` if your package manager does not install them automatically. The [GPX](./io/gpx.md) and [KML](./io/kml.md) readers also require `@tmcw/togeojson`.

Install with your preferred package manager:

::: code-group

```bash [pnpm]
pnpm add @kalisio/common-geospatial
```

```bash [npm]
npm install @kalisio/common-geospatial
```

```bash [yarn]
yarn add @kalisio/common-geospatial
```

:::

## Usage

### Imports

The package can be imported from its root entry point:

```js
import { WGS84, validateGeoJson, locales, nvector } from '@kalisio/common-geospatial'
```

Dedicated subpaths are available for foundation, operators, I/O, and setup.

```js
import { WGS84, reprojectPosition } from '@kalisio/common-geospatial/foundation'
import { validateGeoJson } from '@kalisio/common-geospatial/operators'
import { readGeoJson } from '@kalisio/common-geospatial/io/geojson'
import { setup } from '@kalisio/common-geospatial/setup'
```

### Examples

See the module documentation for detailed usage examples of all available functions.

#### Validating and fixing a GeoJSON

```js
import {
  validateGeoJson,
  isGeoJsonFixable,
  fixGeoJson
} from '@kalisio/common-geospatial/operators'

const geoJson = { type: 'Point', coordinates: [2.35, 48.86] }
const validation = validateGeoJson(geoJson)
if (!validation.valid && isGeoJsonFixable(validation)) {
  const fix = fixGeoJson(geoJson, { validation })
}
```
