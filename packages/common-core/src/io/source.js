import { is, assert, conform, optional } from '../predicates/index.js'
import { env } from '../utilities/index.js'
import { transportError } from '../transport-error.js'
import { request } from '../operators/request.js'

class SourceHttpError extends Error {}

async function fetchText (input, requestOptions = {}) {
  const response = await request(input, requestOptions).fetch()
  if (!response.ok) {
    const error = new SourceHttpError(`HTTP ${response.status}`)
    error.code = source.ERROR_CODES.HTTP_ERROR
    error.status = response.status
    error.statusText = response.statusText
    throw error
  }
  return response.text()
}

function getReadFn (input, options = {}) {
  const { encoding = 'utf-8', request: requestOptions = {} } = options
  if (typeof Blob !== 'undefined' && input instanceof Blob) {
    return () => input.text()
  }
  if (input instanceof URL) {
    if (is.url(input, ['http:', 'https:'])) {
      return () => fetchText(input, requestOptions)
    }
    if (env.node && input.protocol === 'file:') {
      return async () => {
        const { readFile } = await import('node:fs/promises')
        return readFile(input, encoding)
      }
    }
  }
  if (is.string(input)) {
    if (is.fetchableUrl(input)) {
      return () => fetchText(input, requestOptions)
    }
    if (env.node) {
      return async () => {
        const { readFile } = await import('node:fs/promises')
        const path = is.url(input, ['file:']) ? new URL(input) : input
        return readFile(path, encoding)
      }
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

  async readAsText (input, options = {}) {
    assert.all([
      { value: input, validator: is.defined, message: 'source must be defined' },
      {
        value: options,
        validator: (v) => conform.schema(v, source.READ_OPTIONS_SCHEMA),
        message: 'options must be a valid options object'
      }
    ])
    const read = getReadFn(input, options)
    try {
      return await read()
    } catch (failure) {
      let cause = failure
      const signal = options.request?.signal
      if (signal?.aborted && Object.is(failure, signal.reason) &&
        !(failure instanceof DOMException && failure.name === 'TimeoutError')) {
        cause = new DOMException('The operation was aborted.', 'AbortError')
      } else if (!(failure instanceof SourceHttpError)) {
        cause = transportError(failure, 'Source read failed')
      }
      const error = new Error('Failed to read source', { cause })
      error.code = source.ERROR_CODES.READ_FAILED
      throw error
    }
  }
}
