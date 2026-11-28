import { is } from '../../src/predicates/index.js'

describe('is.string', () => {
  it('returns true for an empty string', () => {
    expect(is.string('')).toBe(true)
  })
  it('returns true for a non-empty string', () => {
    expect(is.string('hello')).toBe(true)
  })
  it('returns true for a whitespace-only string', () => {
    expect(is.string('   ')).toBe(true)
  })
  it('returns true for a string with special characters', () => {
    expect(is.string('hello\nworld')).toBe(true)
  })
  it('returns false for a number', () => {
    expect(is.string(1)).toBe(false)
  })
  it('returns false for null', () => {
    expect(is.string(null)).toBe(false)
  })
  it('returns false for undefined', () => {
    expect(is.string(undefined)).toBe(false)
  })
  it('returns false for a boolean', () => {
    expect(is.string(true)).toBe(false)
  })
  it('returns false for an array', () => {
    expect(is.string([])).toBe(false)
  })
})

describe('is.emptyString', () => {
  it('returns true for an empty string', () => {
    expect(is.emptyString('')).toBe(true)
  })
  it('returns true for a single space', () => {
    expect(is.emptyString(' ')).toBe(true)
  })
  it('returns true for multiple spaces', () => {
    expect(is.emptyString('   ')).toBe(true)
  })
  it('returns true for a tab character', () => {
    expect(is.emptyString('\t')).toBe(true)
  })
  it('returns true for a newline character', () => {
    expect(is.emptyString('\n')).toBe(true)
  })
  it('returns true for mixed whitespace', () => {
    expect(is.emptyString(' \t\n ')).toBe(true)
  })
  it('returns false for a non-empty string', () => {
    expect(is.emptyString('hello')).toBe(false)
  })
  it('returns false for a string with spaces around content', () => {
    expect(is.emptyString('  hello  ')).toBe(false)
  })
  it('returns false for a number', () => {
    expect(is.emptyString(0)).toBe(false)
  })
  it('returns false for null', () => {
    expect(is.emptyString(null)).toBe(false)
  })
  it('returns false for undefined', () => {
    expect(is.emptyString(undefined)).toBe(false)
  })
})

describe('is.nonEmptyString', () => {
  it('returns true for a non-empty string', () => {
    expect(is.nonEmptyString('hello')).toBe(true)
  })
  it('returns true for a string with spaces around content', () => {
    expect(is.nonEmptyString('  hello  ')).toBe(true)
  })
  it('returns true for a single character', () => {
    expect(is.nonEmptyString('a')).toBe(true)
  })
  it('returns false for an empty string', () => {
    expect(is.nonEmptyString('')).toBe(false)
  })
  it('returns false for a single space', () => {
    expect(is.nonEmptyString(' ')).toBe(false)
  })
  it('returns false for a whitespace-only string', () => {
    expect(is.nonEmptyString('   ')).toBe(false)
  })
  it('returns false for a tab character', () => {
    expect(is.nonEmptyString('\t')).toBe(false)
  })
  it('returns false for a newline character', () => {
    expect(is.nonEmptyString('\n')).toBe(false)
  })
  it('returns false for a number', () => {
    expect(is.nonEmptyString(0)).toBe(false)
  })
  it('returns false for null', () => {
    expect(is.nonEmptyString(null)).toBe(false)
  })
  it('returns false for undefined', () => {
    expect(is.nonEmptyString(undefined)).toBe(false)
  })
})

describe('is.char', () => {
  it('returns true for a single character', () => {
    expect(is.char('a')).toBe(true)
  })
  it('returns true for a digit', () => {
    expect(is.char('1')).toBe(true)
  })
  it('returns true for a special character', () => {
    expect(is.char('#')).toBe(true)
  })
  it('returns true for a unicode character', () => {
    expect(is.char('é')).toBe(true)
  })
  it('returns true for a unicode code point', () => {
    expect(is.char('😀')).toBe(true)
  })
  it('returns false for an empty string', () => {
    expect(is.char('')).toBe(false)
  })
  it('returns false for a string with multiple characters', () => {
    expect(is.char('ab')).toBe(false)
  })
  it('returns false for whitespace with multiple characters', () => {
    expect(is.char('  ')).toBe(false)
  })
  it('returns false for a number', () => {
    expect(is.char(1)).toBe(false)
  })
  it('returns false for null', () => {
    expect(is.char(null)).toBe(false)
  })
  it('returns false for undefined', () => {
    expect(is.char(undefined)).toBe(false)
  })
  it('rejects line terminators', () => {
    expect(is.char('\n')).toBe(false)
    expect(is.char('\r')).toBe(false)
  })
})

describe('is.regularExpression', () => {
  it('returns true for a RegExp literal', () => {
    expect(is.regularExpression(/abc/)).toBe(true)
  })
  it('returns true for a RegExp with flags', () => {
    expect(is.regularExpression(/abc/gi)).toBe(true)
  })
  it('returns false for a string', () => {
    expect(is.regularExpression('abc')).toBe(false)
  })
  it('returns false for a string that looks like a regex', () => {
    expect(is.regularExpression('/abc/')).toBe(false)
  })
  it('returns false for null', () => {
    expect(is.regularExpression(null)).toBe(false)
  })
  it('returns false for undefined', () => {
    expect(is.regularExpression(undefined)).toBe(false)
  })
})

describe('is.hex', () => {
  it('returns true for a valid lowercase hex string', () => {
    expect(is.hex('deadbeef')).toBe(true)
  })
  it('returns true for a valid uppercase hex string', () => {
    expect(is.hex('DEADBEEF')).toBe(true)
  })
  it('returns true for a mixed case hex string', () => {
    expect(is.hex('DeAdBeEf')).toBe(true)
  })
  it('returns true for a valid hex string with digits only', () => {
    expect(is.hex('12345678')).toBe(true)
  })
  it('returns true for a 2-character hex string', () => {
    expect(is.hex('ff')).toBe(true)
  })
  it('returns false for an odd-length hex string', () => {
    expect(is.hex('abc')).toBe(false)
  })
  it('returns false for a string with non-hex characters', () => {
    expect(is.hex('zzzzzzzz')).toBe(false)
  })
  it('returns false for a string with spaces', () => {
    expect(is.hex('de ad')).toBe(false)
  })
  it('returns false for a hex string with 0x prefix', () => {
    expect(is.hex('0xdeadbeef')).toBe(false)
  })
  it('returns false for a number', () => {
    expect(is.hex(123)).toBe(false)
  })
  it('returns false for null', () => {
    expect(is.hex(null)).toBe(false)
  })
  it('returns false for undefined', () => {
    expect(is.hex(undefined)).toBe(false)
  })
  it('returns false for an empty string', () => {
    expect(is.hex('')).toBe(false)
  })
})
