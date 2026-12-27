import { pathToFileURL } from 'node:url'
import { readFile, mkdtemp, writeFile, rm } from 'node:fs/promises'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { source } from '../../src/io/source.js'
import { useHttpServer } from './http-server.js'

const fixturesDir = join(import.meta.dirname, 'fixtures')

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('source.readAsText', () => {
  it('reads a fixture file from a string path', async () => {
    const path = join(fixturesDir, 'object.json')
    const text = await source.readAsText(path)
    expect(text).toContain('"name": "station-01"')
    expect(text).toBe(await readFile(path, 'utf-8'))
  })
  it('reads a Blob', async () => {
    expect(await source.readAsText(new Blob(['blob content']))).toBe('blob content')
  })
  it('fetches a URL instance', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response('fetched'))
    vi.stubGlobal('fetch', fetchMock)
    const input = new URL('https://example.test/data')
    expect(await source.readAsText(input)).toBe('fetched')
    expect(fetchMock).toHaveBeenCalledOnce()
    expect(fetchMock).toHaveBeenCalledWith(input, expect.objectContaining({ signal: expect.any(AbortSignal) }))
  })
  it('fetches a URL string', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response('fetched'))
    vi.stubGlobal('fetch', fetchMock)
    const input = 'https://example.test/data'
    expect(await source.readAsText(input)).toBe('fetched')
    expect(fetchMock).toHaveBeenCalledOnce()
    expect(fetchMock).toHaveBeenCalledWith(input, expect.objectContaining({ signal: expect.any(AbortSignal) }))
  })
  it('honors the encoding option when reading a file', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'io-enc-'))
    const path = join(dir, 'latin1.txt')
    try {
      await writeFile(path, Buffer.from([0xe9]))
      expect(await source.readAsText(path, { encoding: 'latin1' })).toBe('é')
      const url = pathToFileURL(path)
      expect(await source.readAsText(url, { encoding: 'iso-8859-1' })).toBe('é')
      await writeFile(path, '\uFEFFété')
      expect(await source.readAsText(url.href)).toBe('été')
    } finally {
      await rm(dir, { recursive: true, force: true })
    }
  })
  it.each(['data:,secret', 'https://example.test/?secret#secret'])('protects source and nested errors %#', async (input) => {
    const failure = new Error(input, { cause: new Error('secret') })
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(failure))
    const error = await source.readAsText(input, { request: { retries: 0 } }).catch(error => error)
    expect(error.message).toBe('Failed to read source')
    expect(error.cause.message).not.toContain('secret')
    expect(error.cause.cause).toBeUndefined()
  })
  it.each([
    [undefined, 'AbortError'],
    [new Error('secret'), 'AbortError'],
    ['secret', 'AbortError'],
    [{ code: 'SECRET' }, 'AbortError'],
    [new DOMException('secret', 'TimeoutError'), 'TimeoutError']
  ])('identifies cancellation without exposing the signal reason %#', async (reason, name) => {
    const signal = AbortSignal.abort(reason)
    const error = await source.readAsText('https://example.test', { request: { signal } }).catch(error => error)
    expect(error.code).toBe(source.ERROR_CODES.READ_FAILED)
    expect(error.cause.name).toBe(name)
    expect(error.cause.message).not.toContain('secret')
    expect(error.cause.cause).toBeUndefined()
  })
  it('keeps AbortError identifiable when reading the response body', async () => {
    const response = new Response()
    vi.spyOn(response, 'arrayBuffer').mockRejectedValue(new DOMException('secret', 'AbortError'))
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(response))
    const error = await source.readAsText('https://example.test').catch(error => error)
    expect(error.code).toBe(source.ERROR_CODES.READ_FAILED)
    expect(error.cause.name).toBe('AbortError')
    expect(error.cause.message).not.toContain('secret')
  })
  it('throws READ_FAILED with a safe cause on a missing file', async () => {
    await expect(source.readAsText(join(fixturesDir, 'does-not-exist.json'))).rejects.toMatchObject({
      code: source.ERROR_CODES.READ_FAILED,
      cause: expect.any(Error)
    })
  })
  it('throws READ_FAILED with an HTTP_ERROR cause on a non-ok response', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 404, statusText: 'Not Found' }))
    await expect(source.readAsText(new URL('https://example.test/x'))).rejects.toMatchObject({
      code: source.ERROR_CODES.READ_FAILED,
      cause: { code: source.ERROR_CODES.HTTP_ERROR, status: 404, statusText: 'Not Found' }
    })
  })
  it('omits untrusted status text from HTTP error messages', async () => {
    const response = new Response(null, { status: 400, statusText: 'data:,secret' })
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(response))
    const error = await source.readAsText('https://example.test/?secret').catch(error => error)
    expect(error.message).toBe('Failed to read source')
    expect(error.cause.message).toBe('HTTP 400')
  })
  it('wraps a fetch failure as READ_FAILED', async () => {
    const cause = new TypeError('fetch failed')
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(cause))
    await expect(source.readAsText(new URL('https://example.test/x'))).rejects.toMatchObject({
      code: source.ERROR_CODES.READ_FAILED,
      cause
    })
  })
  it('throws UNSUPPORTED_SOURCE for an unsupported source type', async () => {
    await expect(source.readAsText(42)).rejects.toMatchObject({ code: source.ERROR_CODES.UNSUPPORTED_SOURCE })
  })
  it('rejects an undefined source', async () => {
    await expect(source.readAsText()).rejects.toThrowError()
  })
  it('rejects invalid options', async () => {
    await expect(source.readAsText('x', { encoding: 123 })).rejects.toThrowError()
  })
})

describe('local text decoding', () => {
  it.each(['latin1', 'binary', 'ascii', 'hex', 'base64', 'base64url', 'ucs2', 'utf16le'])('preserves Node %s semantics', async encoding => {
    const bytes = Buffer.from([0x80, 0xe9])
    expect(await source.readAsText(new Blob([bytes]), { encoding })).toBe(bytes.toString(encoding))
  })

  it.each([[0xfe, 0xff, 0, 0xe9], [0xff, 0xfe, 0xe9, 0]])('detects UTF-16 BOM %#', async (...bytes) => {
    expect(await source.readAsText(new Blob([Uint8Array.from(bytes)]))).toBe('é')
  })

  it('rejects unsupported explicit encodings even with a BOM', async () => {
    await expect(source.readAsText(new Blob(['\uFEFFabc']), { encoding: 'unknown' })).rejects.toMatchObject({ code: 'READ_FAILED' })
  })
})

describe('HTTP text decoding', () => {
  const http = useHttpServer()

  it('defaults to UTF-8 without a content type', async () => {
    http.respond('été')
    expect(await source.readAsText(http.url.href)).toBe('été')
  })

  it('prefers the BOM to HTTP and strips it', async () => {
    http.respond('\uFEFFété', 'text/plain; charset=unknown')
    expect(await source.readAsText(http.url)).toBe('été')
  })

  it('prefers explicit latin1 to both BOM and HTTP', async () => {
    http.respond(Buffer.from([0xff, 0xfe, 0x80]), 'text/plain; charset=utf-8')
    expect(await source.readAsText(http.url, { encoding: 'latin1' })).toBe('ÿþ\u0080')
  })

  it('uses web semantics for a declared latin1 charset', async () => {
    http.respond(Buffer.from([0x80]), 'text/plain; charset=latin1')
    expect(await source.readAsText(http.url)).toBe('€')
  })

  it('rejects unsupported HTTP charsets', async () => {
    http.respond('text', 'text/plain; charset=unknown')
    await expect(source.readAsText(http.url)).rejects.toMatchObject({ code: 'READ_FAILED' })
  })
})
