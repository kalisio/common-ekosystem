---
title: byte
description: Utility functions for encoding and decoding binary data.
---

# byte

Utility functions for encoding and decoding binary data.

## bomEncoding

Detects a leading byte order mark (BOM) in an `ArrayBuffer` or `ArrayBufferView`, including a Node.js `Buffer`. For views, only the bytes within the view are inspected.

### Signature

```js
byte.bomEncoding(value)
```

Returns `'utf-8'`, `'utf-16le'`, or `'utf-16be'`. A missing or incomplete BOM returns `undefined`. The input stays unchanged.

## decode

Decodes an `ArrayBuffer` or `ArrayBufferView`, including a Node.js `Buffer`, into a string.

### Signature

```js
byte.decode(value, encoding = 'utf-8')
```

The encoding defaults to UTF-8 even when the bytes start with a UTF-16 BOM. Unicode decoding removes a matching leading BOM. To select the encoding from the BOM, call `byte.bomEncoding()` explicitly.

### Examples

```js
const bytes = new Uint8Array([0xfe, 0xff, 0x00, 0x41])
byte.bomEncoding(bytes) // 'utf-16be'
byte.decode(bytes, byte.bomEncoding(bytes)) // 'A'

const single = new Uint8Array([0x80])
byte.decode(single, 'latin1') // '\u0080'
byte.decode(single, 'iso-8859-1') // '€'
```

Encoding labels are case-insensitive. The following conventions apply in both Node.js and browsers.

- `latin1` and `binary` map each byte directly to the corresponding Unicode code point. `ascii` clears the high bit of each byte.
- `ucs2`, `ucs-2` and `utf16le` select UTF-16LE.
- `hex`, `base64` and `base64url` return string representations of the original bytes, including any BOM. Base64url omits padding.
- Other labels follow `TextDecoder` conventions. In particular, `iso-8859-1` selects Windows-1252. Unsupported labels raise a `RangeError`.

Development assertions for both methods require a binary input. `byte.decode()` also requires a non-empty string when an encoding is supplied.

## toBase64

Encodes a string, `ArrayBuffer`, or `ArrayBufferView` to a base64 string. Handles UTF-8 strings and large binary buffers safely via chunking.

### Signature

```js
byte.toBase64 (value)
```

### Parameters

| Name | Type | Required | Default | Description |
|---|---|---|---|---|
| `value` | `string \| ArrayBuffer \| ArrayBufferView` | yes | — | The value to encode |

### Returns

| Type | Description |
|------|-------------|
| `string` | The base64-encoded string |

### Throws

Development assertions raise an `AssertionError` if `value` is not a string, `ArrayBuffer`, or `ArrayBufferView`.

### Examples

```js
byte.toBase64('hello')
// 'aGVsbG8='

byte.toBase64('café')
// 'Y2Fmw6k='

byte.toBase64(new Uint8Array([104, 101, 108, 108, 111]))
// 'aGVsbG8='
```

## fromBase64

Decodes a base64 string to a UTF-8 string.

### Signature

```js
byte.fromBase64 (value)
```

### Parameters

| Name | Type | Required | Default | Description |
|---|---|---|---|---|
| `value` | `string` | yes | — | The base64 string to decode |

### Returns

| Type | Description |
|------|-------------|
| `string` | The decoded UTF-8 string |

### Throws

Development assertions raise an `AssertionError` if `value` is not a string.

### Examples

```js
byte.fromBase64('aGVsbG8=')
// 'hello'

byte.fromBase64('Y2Fmw6k=')
// 'café'
```

## fromBase64Bytes

Decodes a base64 string to a `Uint8Array`. Useful when working with binary data such as files or cryptographic keys.

### Signature

```js
byte.fromBase64Bytes (value)
```

### Parameters

| Name | Type | Required | Default | Description |
|---|---|---|---|---|
| `value` | `string` | yes | — | The base64 string to decode |

### Returns

| Type | Description |
|------|-------------|
| `Uint8Array` | The decoded bytes |

### Throws

Development assertions raise an `AssertionError` if `value` is not a string.

### Examples

```js
byte.fromBase64Bytes ('aGVsbG8=')
// Uint8Array [ 104, 101, 108, 108, 111 ]
```

## toHex

Encodes an `ArrayBuffer` or `ArrayBufferView` to a lowercase hex string.

### Signature

```js
byte.toHex (value)
```

### Parameters

| Name | Type | Required | Default | Description |
|---|---|---|---|---|
| `value` | `ArrayBuffer \| ArrayBufferView` | yes | — | The binary data to encode |

### Returns

| Type | Description |
|------|-------------|
| `string` | The lowercase hex string |

### Throws

Development assertions raise an `AssertionError` if `value` is not an `ArrayBuffer` or `ArrayBufferView`.

### Examples

```js
byte.toHex(new Uint8Array([0, 1, 255]))
// '0001ff'
```

## fromHex

Decodes a hex string to a `Uint8Array`. Accepts both lowercase and uppercase hex characters.

### Signature

```js
byte.fromHex (value)
```

### Parameters

| Name | Type | Required | Default | Description |
|---|---|---|---|---|
| `value` | `string` | yes | — | The hex string to decode |

### Returns

| Type | Description |
|------|-------------|
| `Uint8Array` | The decoded bytes |

### Throws

Development assertions raise an `AssertionError` if `value` is not a string, is empty, has an odd length, or contains non-hex characters.

### Examples

```js
byte.fromHex('0001ff')
// Uint8Array [ 0, 1, 255 ]

byte.fromHex('0001FF')
// Uint8Array [ 0, 1, 255 ]
```

## dataUriToBlob

Converts a base64-encoded data URI to a `Blob`. Automatically extracts the MIME type from the URI header.

### Signature

```js
byte.dataUriToBlob(value)
```

### Parameters

| Name | Type | Required | Default | Description |
|---|---|---|---|---|
| `value` | `string` | yes | — | A valid base64 data URI (e.g. `data:image/png;base64,...`) |

### Returns

| Type | Description |
|------|-------------|
| `Blob` | A `Blob` instance with the correct MIME type |

### Throws

Development assertions raise an `AssertionError` if `value` lacks the `data:` prefix or the `;base64,` marker. Invalid base64 payloads raise an `InvalidCharacterError` during decoding.

### Examples

```js
const blob = byte.dataUriToBlob('data:text/plain;base64,aGVsbG8=')
blob.type // 'text/plain'
blob.size // 5

```

```js
const blob = byte.dataUriToBlob('data:image/png;base64,iVBORw0KGgo=')
blob.type // 'image/png'
```
