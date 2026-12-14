---
title: image
description: Utility functions for resolving, inspecting, processing, and transforming images in browser and Node.js environments.
---

# image

The `image` utility provides a common API for image processing in **browser** and **Node.js** environments.

In the browser, image inputs can be provided as a `Blob` or a string that can be fetched as an image resource, including URLs and data URLs.

In Node.js, image inputs can be provided as a `Buffer`, a file path, or a base64-encoded data URL.

Outputs are returned as a `Blob` in the browser and a `Buffer` in Node.js.

::: warning
In Node.js, reading image metadata, resizing images, encoding data URLs, and rasterizing SVG (including shape rendering to PNG) require the optional peer dependency [`sharp`](https://sharp.pixelplumbing.com/) (`npm install sharp`).
:::

```js
import { image } from '@kalisio/common-graphics/utilities'
```

The output formats for `fromSVG` depend on the runtime. In Node.js, `image.SUPPORTED_FORMATS` lists the available format names. The browser build keeps this list private.

| Environment | Formats |
|-------------|---------|
| Browser | `png`, `jpeg`, `webp` |
| Node.js | `png`, `jpeg`, `jpg`, `webp`, `avif`, `tiff` |

## resolve

Resolves an image source to the native binary representation used by the current environment.

In the browser, an existing `Blob` is returned as-is. String inputs are retrieved using `fetch()` and converted to a `Blob`. The resolver reads the response body even for HTTP errors. If you need to check the status, fetch the URL yourself, check `response.ok` and pass the resulting blob to `image.resolve()`.

In Node.js, an existing `Buffer` is returned as-is. String inputs are interpreted either as file paths or as base64-encoded data URLs.

### Signature

```js
image.resolve(img)
```

### Parameters

| Name | Type | Required | Default | Description |
|---|---|---|---|---|
| `img` | `Blob \| string` (browser) or `Buffer \| string` (Node) | yes | — | The image source |

### Returns

| Type | Description |
|------|-------------|
| `Promise<Blob>` (browser) | Resolved image as a Blob |
| `Promise<Buffer>` (Node.js) | Resolved image as a Buffer |

### Throws

The promise rejects for unsupported input types, failed fetches and unreadable files. On Node.js it also rejects data URLs without a comma or a base64 marker.

### Examples

```js
// Browser
const blob = await image.resolve('/images/photo.png')
```

```js
// Browser — existing Blob
const sameBlob = await image.resolve(blob)
```

```js
// Node.js — file path
const buffer = await image.resolve('/path/to/photo.jpg')
```

```js
// Node.js — base64 data URL
const buffer = await image.resolve('data:image/png;base64,...')
```

> In Node.js, only base64-encoded data URLs are supported.

## metadata

Returns the dimensions and basic metadata of an image.

In the browser, the returned object contains the image dimensions, size, and MIME subtype.

In Node.js, the full metadata object returned by `sharp` is exposed, with a guaranteed `size` field that falls back to the resolved buffer size when necessary.

### Signature

```js
image.metadata(img)
```

### Parameters

| Name | Type | Required | Default | Description |
|---|---|---|---|---|
| `img` | `Blob \| string` (browser) or `Buffer \| string` (Node) | yes | — | The source image |

### Returns

| Type | Description |
|---|---|
| `Promise<object>` | Image metadata with runtime-specific fields. |

**Browser**

| Field | Type | Description |
|-------|------|-------------|
| `width` | `number` | Width in pixels |
| `height` | `number` | Height in pixels |
| `size` | `number` | Size in bytes |
| `format` | `string \| null` | MIME subtype (e.g. `'jpeg'`, `'png'`) |

**Node.js**

Returns the full [sharp metadata object](https://sharp.pixelplumbing.com/api-input#metadata), plus a guaranteed `size` field that falls back to `buffer.byteLength` when sharp cannot determine it.

### Examples

```js
// Browser
const meta = await image.metadata(blob)
// { width: 1920, height: 1080, size: 204800, format: 'jpeg' }
```

```js
// Node.js
const meta = await image.metadata('/path/to/photo.jpg')
// { width: 1920, height: 1080, format: 'jpeg', size: 204800, channels: 3, density: 72, ... }
```

```js
// From a data URL
const meta = await image.metadata('data:image/png;base64,...')
// { width: 800, height: 600, format: 'png', size: 12043, ... }
```

## resize

Resizes an image to the given dimensions while preserving its input format. In the browser, resizing uses `createImageBitmap()` and `OffscreenCanvas`. In Node.js, resizing is performed by `sharp`.

### Signature

```js
image.resize(img, width, height, quality = 0.8)
```

### Parameters

| Name | Type | Required | Default | Description |
|---|---|---|---|---|
| `img` | `Blob \| string` (browser) or `Buffer \| string` (Node) | yes | — | The source image |
| `width` | `number` | yes | — | Target width in pixels. Must be a positive integer |
| `height` | `number` | yes | — | Target height in pixels. Must be a positive integer |
| `quality` | `number` | no | `0.8` | Compression quality between `0` and `1` |

### Returns

| Type | Description |
|------|-------------|
| `Promise<Blob>` (browser) | Resized image as a Blob |
| `Promise<Buffer>` (Node.js) | Resized image as a Buffer |

### Examples

```js
// Browser
const resized = await image.resize(blob, 320, 240)
// Blob { type: 'image/jpeg', size: ... }
```

```js
// Browser — high quality PNG
const resized = await image.resize(pngBlob, 1280, 720, 1.0)
```

```js
// Node.js — from a file path
const buffer = await image.resize('/photos/original.jpg', 800, 600)
```

```js
// Node.js — lower quality for thumbnail
const thumb = await image.resize(inputBuffer, 128, 128, 0.6)
```

```js
// Throws if arguments are invalid
await image.resize(blob, -1, 240)
// Error: width must be a positive integer

await image.resize(blob, 320, 240, 1.5)
// Error: quality must be a number within the range [0,1]
```

## toDataURL

Converts an image to a base64-encoded data URL. In the browser, the MIME type comes from the resolved `Blob`. In Node.js, the image format is detected using `sharp`.

### Signature

```js
image.toDataURL(img)
```

### Parameters

| Name | Type | Required | Default | Description |
|---|---|---|---|---|
| `img` | `Blob \| string` (browser) or `Buffer \| string` (Node) | yes | — | The source image |

### Returns

| Type | Description |
|------|-------------|
| `Promise<string>` | A base64 data URL of the form `data:<mime>;base64,<data>` |

### Examples

```js
// Browser
const url = await image.toDataURL(blob)
// 'data:image/jpeg;base64,/9j/4AAQSkZJRg...'
```

```js
// Node.js — from a file path
const url = await image.toDataURL('/path/to/photo.png')
// 'data:image/png;base64,iVBORw0KGgo...'
```

```js
// Useful for injecting into an <img> tag
img.src = await image.toDataURL(blob)
```

## fromSVG

Converts SVG markup to a raster image. In the browser, the SVG is loaded into an `Image` and rendered to an `OffscreenCanvas`. In Node.js, conversion is performed by `sharp`.

Raster outputs use whole pixels and are subject to the backend’s size limits.

### Signature

```js
image.fromSVG(svg, options = {})
```

### Parameters

| Name | Type | Required | Default | Description |
|---|---|---|---|---|
| `svg` | `string` | yes | — | The SVG markup to convert |
| `options` | `object` | no | `{}` | Conversion options |
| `options.format` | `string` | no | `'png'` | Output format. Supported formats depend on the runtime |
| `options.quality` | `number` | no | `1` | Compression quality between `0` and `1` |

### Returns

| Type | Description |
|------|-------------|
| `Promise<Blob>` (browser) | Rasterized image as a Blob |
| `Promise<Buffer>` (Node.js) | Rasterized image as a Buffer |

### Examples

```js
const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32"><circle cx="16" cy="16" r="15"/></svg>'
```

```js
// Browser — default PNG output
const blob = await image.fromSVG(svg)
// Blob { type: 'image/png', size: ... }
```

```js
// Browser — JPEG output
const blob = await image.fromSVG(svg, { format: 'jpeg', quality: 0.9 })
// Blob { type: 'image/jpeg', size: ... }
```

```js
// Node.js — default PNG output
const buffer = await image.fromSVG(svg)
```

```js
// Node.js — WebP output
const buffer = await image.fromSVG(svg, { format: 'webp', quality: 0.8 })
```

```js
// Combined with toDataURL
const url = await image.toDataURL(await image.fromSVG(svg))
// 'data:image/png;base64,iVBORw0KGgo...'
```
