// Native errors and their causes can embed the entire locator or header values.
export function transportError (failure, message = 'fetch failed') {
  if (failure instanceof TypeError && failure.name === 'TypeError' &&
    failure.message === 'fetch failed' && !failure.cause && !failure.code) return failure
  if (failure instanceof DOMException && failure.name === 'TimeoutError') {
    return new DOMException('The operation timed out.', 'TimeoutError')
  }
  if (failure?.name === 'AbortError') {
    return new DOMException('The operation was aborted.', 'AbortError')
  }
  let ErrorType = Error
  if (failure instanceof TypeError) ErrorType = TypeError
  const validCode = /^[A-Z][A-Z0-9_]{1,63}$/
  const causeCode = failure?.cause?.code
  const options = typeof causeCode === 'string' && validCode.test(causeCode)
    ? { cause: { code: causeCode } }
    : undefined
  const error = new ErrorType(message, options)
  const code = failure?.code ?? causeCode
  if (typeof code === 'string' && validCode.test(code)) error.code = code
  return error
}
