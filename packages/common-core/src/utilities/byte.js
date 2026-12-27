import { assert, is } from '../predicates/index.js'

function asBytes (value, allowString = false) {
  if (allowString && typeof value === 'string') return new TextEncoder().encode(value)
  assert.that(
    value,
    (v) => v instanceof ArrayBuffer || ArrayBuffer.isView(v),
    allowString ? 'value must be a string, ArrayBuffer or ArrayBufferView' : 'value must be an ArrayBuffer or ArrayBufferView'
  )
  if (value instanceof ArrayBuffer) return new Uint8Array(value)
  return new Uint8Array(value.buffer, value.byteOffset, value.byteLength)
}

function toBinaryString (bytes, ascii = false) {
  const chunks = []
  for (let i = 0; i < bytes.length; i += 0x8000) {
    const chunk = bytes.subarray(i, i + 0x8000)
    chunks.push(String.fromCharCode(...(ascii ? chunk.map(b => b & 0x7f) : chunk)))
  }
  return chunks.join('')
}

function normalizeEncoding (encoding) {
  const label = encoding.trim().toLowerCase()
  return ['ucs2', 'ucs-2', 'utf16le'].includes(label) ? 'utf-16le' : label
}

export const byte = {

  bomEncoding (value) {
    const bytes = asBytes(value)
    if (bytes[0] === 0xef && bytes[1] === 0xbb && bytes[2] === 0xbf) return 'utf-8'
    if (bytes[0] === 0xff && bytes[1] === 0xfe) return 'utf-16le'
    if (bytes[0] === 0xfe && bytes[1] === 0xff) return 'utf-16be'
  },

  decode (value, encoding = 'utf-8') {
    assert.that(encoding, is.nonEmptyString, 'encoding must be a non-empty string')
    const label = normalizeEncoding(encoding)
    if (label === 'hex') return byte.toHex(value)
    const bytes = asBytes(value)
    // Preserve Node byte semantics for explicit labels on all platforms.
    if (label === 'latin1' || label === 'binary') return toBinaryString(bytes)
    if (label === 'ascii') return toBinaryString(bytes, true)
    if (label === 'base64') return byte.toBase64(bytes)
    if (label === 'base64url') return byte.toBase64(bytes).replaceAll('+', '-').replaceAll('/', '_').replace(/={1,2}$/, '')
    return new TextDecoder(label).decode(bytes)
  },

  toBase64 (value) {
    return btoa(toBinaryString(asBytes(value, true)))
  },

  fromBase64Bytes (value) {
    assert.that(value, is.string, 'value must be a string')
    return Uint8Array.from(atob(value), c => c.charCodeAt(0))
  },

  fromBase64 (value) {
    assert.that(value, is.string, 'value must be a string')
    return byte.decode(byte.fromBase64Bytes(value))
  },

  toHex (value) {
    return Array.from(asBytes(value))
      .map(b => b.toString(16).padStart(2, '0'))
      .join('')
  },

  fromHex (value) {
    assert.that(value, is.hex, 'value must be an hex string')
    const result = new Uint8Array(value.length / 2)
    for (let i = 0; i < value.length; i += 2) {
      result[i / 2] = parseInt(value.slice(i, i + 2), 16)
    }
    return result
  },

  dataUriToBlob (value) {
    assert.that(value, is.dataUri, 'value must be a valid data URI')
    const [header, data] = value.split(',')
    const mimeType = header.split(':')[1].split(';')[0]
    return new Blob([byte.fromBase64Bytes(data)], { type: mimeType })
  }

}
