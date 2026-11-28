import { is } from '../../src/predicates/index.js'

const predicates = [
  'safePropertyName', 'safePathSegment', 'safeFileName', 'safeDirectoryName', 'safeRelativePath'
]

const { proxy, revoke } = Proxy.revocable({}, {})
revoke()

describe.each(predicates)('is.%s', name => {
  it('returns false for non-strings without coercing them', () => {
    const invalid = [
      undefined, null, false, true, NaN, Infinity, 1, 1n, Symbol('name'),
      [], {}, Object.create(null), new Date(), Object('name'), () => 'name',
      { toString () { throw new Error('unexpected coercion') } }, proxy
    ]
    for (const value of invalid) expect(is[name](value)).toBe(false)
  })

  it.each(['', ' ', '\t\n'])('rejects empty or whitespace-only strings %j', value => {
    expect(is[name](value)).toBe(false)
  })
})

describe('is.safePropertyName', () => {
  it.each([...new Set([...Object.getOwnPropertyNames(Object.prototype), 'prototype'])])('rejects %s', value => {
    expect(is.safePropertyName(value)).toBe(false)
  })

  it.each(['userId', 'Constructor', 'display name', 'user.name', 'étiquette', '0'])('accepts %s', value => {
    expect(is.safePropertyName(value)).toBe(true)
  })
})

describe('is.safePathSegment', () => {
  it.each(['.', '..', 'a/b', 'a\\b', 'a\0b', 'a\nb', 'a\tb', 'a\x1fb', 'a\x7fb', 'a\x85b'])('rejects %j', value => {
    expect(is.safePathSegment(value)).toBe(false)
  })

  it.each(['.git', '...', 'a..b', 'report:2026', 'NUL.txt', 'été 2026'])('accepts %j', value => {
    expect(is.safePathSegment(value)).toBe(true)
  })
})

describe.each(['safeFileName', 'safeDirectoryName'])('is.%s portability', name => {
  it.each([
    '.', '..', 'a/b', 'a\\b', 'a\0b', 'a\x85b',
    ...Array.from('<>:"|?*', character => `a${character}b`),
    ' report', 'report ', 'report.',
    'CON', 'prn.txt', 'Aux.tar.gz', 'NUL .log', 'CONIN$', 'conout$.log',
    'COM1', 'com9.txt', 'Com¹', 'LPT1', 'lpt9.txt', 'LPT³.log', 'LPT²'
  ])('rejects %j', value => {
    expect(is[name](value)).toBe(false)
  })

  it.each([
    '.git', 'data.tar.gz', 'COM0', 'COM10', 'LPT10', 'console', 'nulled.txt',
    'my report.txt', 'été 2026'
  ])('accepts %j', value => {
    expect(is[name](value)).toBe(true)
  })
})

describe('is.safeRelativePath', () => {
  it.each([
    '/', '/etc/passwd', '//server/share', 'C:/data/file', 'C:\\data\\file', 'c:file',
    '\\\\server\\share', 'a\\b', 'a//b', 'a/', '.', '..', './a', '../a', 'a/./b', 'a/../b',
    'a/ /b', 'a/b\0', 'a/b\x85'
  ])('rejects %j', value => {
    expect(is.safeRelativePath(value)).toBe(false)
  })

  it.each(['file', 'a/b/c.txt', 'a/.git/config', 'été 2026/rapport', 'logs/NUL.txt', 'a/%2e%2e/b'])('accepts %j', value => {
    expect(is.safeRelativePath(value)).toBe(true)
  })
})
