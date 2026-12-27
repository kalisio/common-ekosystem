import { is, assert, conform, optional } from '../predicates/index.js'
import { byte, env } from '../utilities/index.js'
import { transportError } from '../transport-error.js'
import { request } from '../operators/request.js'

class SourceHttpError extends Error {}

function decode (bytes, encoding, contentType, detectEncoding) {
  if (is.defined(encoding)) return byte.decode(bytes, encoding)
  // Declared charsets follow WHATWG semantics, including latin1 as Windows-1252.
  const charset = byte.bomEncoding(bytes) ??
    contentType?.match(/;\s*charset\s*=\s*["']?([^\s;"']+)/i)?.[1] ??
    detectEncoding?.(bytes) ?? 'utf-8'
  return new TextDecoder(charset).decode(bytes)
}

async function fetchText (input, requestOptions, decodeBytes) {
  const response = await request(input, requestOptions).fetch()
  if (!response.ok) {
    const error = new SourceHttpError(`HTTP ${response.status}`)
    error.code = source.ERROR_CODES.HTTP_ERROR
    error.status = response.status
    error.statusText = response.statusText
    throw error
  }
  return decodeBytes(new Uint8Array(await response.arrayBuffer()), response.headers.get('content-type'))
}

function getReadFn (input, { encoding, request = {} }, { detectEncoding, ignoreHttpCharset }) {
  function decodeBytes (bytes, contentType) {
    if (ignoreHttpCharset) return decode(bytes, encoding, undefined, detectEncoding)
    return decode(bytes, encoding, contentType, detectEncoding)
  }

  if (is.function(globalThis.Blob) && is.instanceOf(input, Blob)) {
    return async () => decodeBytes(new Uint8Array(await input.arrayBuffer()))
  }

  const isUrl = is.instanceOf(input, URL)
  const isLocator = is.string(input)
  if ((isUrl && is.url(input, ['http:', 'https:'])) || (isLocator && is.fetchableUrl(input))) {
    return () => fetchText(input, request, decodeBytes)
  }

  if (env.node && (isLocator || (isUrl && input.protocol === 'file:'))) {
    return async () => {
      const { readFile } = await import('node:fs/promises')
      let path = input
      if (isLocator && is.url(input, ['file:'])) path = new URL(input)
      return decodeBytes(await readFile(path))
    }
  }

  const error = new Error('source must be a URL, a string locator or a File/Blob')
  error.code = source.ERROR_CODES.UNSUPPORTED_SOURCE
  throw error
}

export const source = {

  ERROR_CODES: {
    UNSUPPORTED_SOURCE: 'UNSUPPORTED_SOURCE',
    READ_FAILED: 'READ_FAILED',
    HTTP_ERROR: 'HTTP_ERROR'
  },

  READ_OPTIONS_SCHEMA: {
    encoding: optional(is.nonEmptyString),
    request: optional(is.plainObject)
  },

  async readAsText (input, options = {}, settings = {}) {
    assert.all([
      { value: input, validator: is.defined, message: 'source must be defined' },
      {
        value: options,
        validator: (v) => conform.schema(v, source.READ_OPTIONS_SCHEMA),
        message: 'options must be a valid options object'
      }
    ])
    const read = getReadFn(input, options, settings)
    try {
      return await read()
    } catch (failure) {
      let cause = failure
      const signal = options.request?.signal
      if (signal?.aborted && Object.is(failure, signal.reason) &&
        !(is.instanceOf(failure, DOMException) && failure.name === 'TimeoutError')) {
        cause = new DOMException('The operation was aborted.', 'AbortError')
      } else if (!is.instanceOf(failure, SourceHttpError)) {
        cause = transportError(failure, 'Source read failed')
      }
      const error = new Error('Failed to read source', { cause })
      error.code = source.ERROR_CODES.READ_FAILED
      throw error
    }
  }
}
