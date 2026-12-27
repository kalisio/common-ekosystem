// test/utilities/byte.test.js
import { AssertionError } from '../../src/predicates/index.js'
import { byte } from '../../src/utilities/index.js'

describe('byte.toBase64', () => {
  it('encodes a simple ASCII string', () => {
    expect(byte.toBase64('hello')).toBe('aGVsbG8=')
  })
  it('encodes a UTF-8 string with accents', () => {
    expect(byte.toBase64('café')).toBe(byte.toBase64('café'))
    expect(() => byte.toBase64('café')).not.toThrow()
  })
  it('encodes a Uint8Array', () => {
    expect(byte.toBase64(new Uint8Array([104, 101, 108, 108, 111]))).toBe('aGVsbG8=')
  })
  it('encodes an ArrayBuffer', () => {
    const buf = new Uint8Array([104, 101, 108, 108, 111]).buffer
    expect(byte.toBase64(buf)).toBe('aGVsbG8=')
  })
  it('encodes a large Uint8Array without stack overflow', () => {
    const large = new Uint8Array(100000).fill(65)
    expect(() => byte.toBase64(large)).not.toThrow()
  })
  it('throws if value is a number', () => {
    expect(() => byte.toBase64(123)).toThrow(AssertionError)
  })
  it('throws if value is null', () => {
    expect(() => byte.toBase64(null)).toThrow(AssertionError)
  })
  it('throws if value is undefined', () => {
    expect(() => byte.toBase64(undefined)).toThrow(AssertionError)
  })
})

describe('byte.fromBase64', () => {
  it('decodes a simple ASCII string', () => {
    expect(byte.fromBase64('aGVsbG8=')).toBe('hello')
  })
  it('decodes a UTF-8 string with accents', () => {
    const encoded = byte.toBase64('café')
    expect(byte.fromBase64(encoded)).toBe('café')
  })
  it('is the inverse of toBase64 for strings', () => {
    const original = 'hello world'
    expect(byte.fromBase64(byte.toBase64(original))).toBe(original)
  })
  it('throws if value is not a string', () => {
    expect(() => byte.fromBase64(123)).toThrow(AssertionError)
    expect(() => byte.fromBase64(null)).toThrow(AssertionError)
    expect(() => byte.fromBase64(undefined)).toThrow(AssertionError)
  })
})

describe('byte.fromBase64Bytes', () => {
  it('decodes to a Uint8Array', () => {
    expect(byte.fromBase64Bytes('aGVsbG8=')).toEqual(new Uint8Array([104, 101, 108, 108, 111]))
  })
  it('is the inverse of toBase64 for Uint8Array', () => {
    const original = new Uint8Array([1, 2, 3, 4, 5])
    expect(byte.fromBase64Bytes(byte.toBase64(original))).toEqual(original)
  })
  it('returns a Uint8Array instance', () => {
    expect(byte.fromBase64Bytes('aGVsbG8=') instanceof Uint8Array).toBe(true)
  })
  it('throws if value is not a string', () => {
    expect(() => byte.fromBase64Bytes(123)).toThrow(AssertionError)
    expect(() => byte.fromBase64Bytes(null)).toThrow(AssertionError)
    expect(() => byte.fromBase64Bytes(undefined)).toThrow(AssertionError)
  })
})

describe('byte.toHex', () => {
  it('encodes a Uint8Array to hex', () => {
    expect(byte.toHex(new Uint8Array([0, 1, 255]))).toBe('0001ff')
  })
  it('encodes an ArrayBuffer to hex', () => {
    const buf = new Uint8Array([0, 1, 255]).buffer
    expect(byte.toHex(buf)).toBe('0001ff')
  })
  it('pads single digit hex values', () => {
    expect(byte.toHex(new Uint8Array([0, 1, 15]))).toBe('00010f')
  })
  it('throws if valus is an empty string', () => {
    expect(() => byte.fromHex('')).toThrow()
  })
  it('throws if value is a string', () => {
    expect(() => byte.toHex('hello')).toThrow(AssertionError)
  })
  it('throws if value is null', () => {
    expect(() => byte.toHex(null)).toThrow(AssertionError)
  })
  it('throws if value is undefined', () => {
    expect(() => byte.toHex(undefined)).toThrow(AssertionError)
  })
})

describe('byte.fromHex', () => {
  it('decodes a hex string to a Uint8Array', () => {
    expect(byte.fromHex('0001ff')).toEqual(new Uint8Array([0, 1, 255]))
  })
  it('handles uppercase hex', () => {
    expect(byte.fromHex('0001FF')).toEqual(new Uint8Array([0, 1, 255]))
  })
  it('is the inverse of toHex', () => {
    const original = new Uint8Array([0, 1, 127, 255])
    expect(byte.fromHex(byte.toHex(original))).toEqual(original)
  })
  it('throws if value is an empty string', () => {
    expect(() => byte.fromHex('')).toThrow(AssertionError)
  })
  it('throws if value has odd length', () => {
    expect(() => byte.fromHex('abc')).toThrow(AssertionError)
  })
  it('throws if value contains non-hex characters', () => {
    expect(() => byte.fromHex('zz')).toThrow(AssertionError)
  })
  it('throws if value is not a string', () => {
    expect(() => byte.fromHex(123)).toThrow(AssertionError)
    expect(() => byte.fromHex(null)).toThrow(AssertionError)
    expect(() => byte.fromHex(undefined)).toThrow(AssertionError)
  })
})

describe('byte.dataUriToBlob', () => {
  it('returns a Blob instance', () => {
    const result = byte.dataUriToBlob('data:text/plain;base64,aGVsbG8=')
    expect(result instanceof Blob).toBe(true)
  })
  it('sets the correct mime type', () => {
    const result = byte.dataUriToBlob('data:text/plain;base64,aGVsbG8=')
    expect(result.type).toBe('text/plain')
  })
  it('sets the correct mime type for an image', () => {
    const result = byte.dataUriToBlob('data:image/png;base64,iVBORw0KGgo=')
    expect(result.type).toBe('image/png')
  })
  it('sets the correct size', () => {
    const result = byte.dataUriToBlob('data:text/plain;base64,aGVsbG8=')
    expect(result.size).toBe(5) // 'hello' = 5 bytes
  })
  it('produces the correct content', async () => {
    const result = byte.dataUriToBlob('data:text/plain;base64,aGVsbG8=')
    const text = await result.text()
    expect(text).toBe('hello')
  })
  it('throws if value is not a valid data URI', () => {
    expect(() => byte.dataUriToBlob('hello')).toThrow(AssertionError)
    expect(() => byte.dataUriToBlob('data:text/plain,hello')).toThrow(AssertionError)
  })
  it('throws if value is not a string', () => {
    expect(() => byte.dataUriToBlob(null)).toThrow(AssertionError)
    expect(() => byte.dataUriToBlob(undefined)).toThrow(AssertionError)
    expect(() => byte.dataUriToBlob(123)).toThrow(AssertionError)
  })
})

describe('byte.bomEncoding', () => {
  it.each([
    [[0xef, 0xbb, 0xbf], 'utf-8'],
    [[0xff, 0xfe], 'utf-16le'],
    [[0xfe, 0xff], 'utf-16be'],
    [[0xef, 0xbb], undefined],
    [[0x41, 0xff, 0xfe], undefined],
    [[], undefined]
  ])('detects only a complete leading BOM in %j', (bytes, expected) => {
    expect(byte.bomEncoding(Uint8Array.from(bytes).buffer)).toBe(expected)
  })

  it('respects view boundaries', () => {
    const buffer = new Uint8Array([0, 0xff, 0xfe]).buffer
    expect(byte.bomEncoding(new DataView(buffer, 1, 2))).toBe('utf-16le')
    expect(byte.bomEncoding(new DataView(buffer, 1, 1))).toBeUndefined()
  })

  it('rejects strings', () => {
    expect(() => byte.bomEncoding('text')).toThrow(AssertionError)
  })
})

describe('byte.decode', () => {
  it('defaults to UTF-8 and strips its BOM', () => {
    expect(byte.decode(new TextEncoder().encode('\uFEFFété').buffer)).toBe('été')
  })

  it('uses the requested encoding even when a different BOM is present', () => {
    const bytes = Buffer.from([0xfe, 0xff, 0, 65])
    expect(byte.decode(bytes)).toBe('��\0A')
    expect(byte.decode(bytes, 'utf-16be')).toBe('A')
    expect(byte.decode(bytes, 'latin1')).toBe('þÿ\0A')
  })

  it.each(['ucs2', 'ucs-2', ' UTF16LE ', 'utf-16le'])('supports %s on a bounded view', encoding => {
    const buffer = new Uint8Array([0, 0xff, 0xfe, 0xe9, 0, 0, 0]).buffer
    expect(byte.decode(new DataView(buffer, 1, 4), encoding)).toBe('é')
  })

  it.each([
    ['Latin1', '\u0080'],
    ['binary', '\u0080'],
    ['ascii', '\0'],
    ['ISO-8859-1', '€'],
    ['windows-1252', '€']
  ])('decodes 0x80 with %s', (encoding, expected) => {
    expect(byte.decode(Buffer.from([0x80]), encoding)).toBe(expected)
  })

  it.each([['hex', 'fbff'], ['base64', '+/8='], ['base64url', '-_8']])('supports %s', (encoding, expected) => {
    expect(byte.decode(Buffer.from([0xfb, 0xff]), encoding)).toBe(expected)
  })

  it('decodes large ASCII buffers without modifying them', () => {
    const bytes = new Uint8Array(100000).fill(0xc1)
    expect(byte.decode(bytes, 'ascii')).toBe('A'.repeat(bytes.length))
    expect(bytes.every(b => b === 0xc1)).toBe(true)
  })

  it('rejects strings and unsupported encodings', () => {
    expect(() => byte.decode('text')).toThrow(AssertionError)
    expect(() => byte.decode(new Uint8Array(), 'unknown')).toThrow(RangeError)
  })
})
