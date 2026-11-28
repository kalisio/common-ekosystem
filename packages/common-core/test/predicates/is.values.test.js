import { is } from '../../src/predicates/index.js'

describe('is.defined', () => {
  it('returns true for 0', () => {
    expect(is.defined(0)).toBe(true)
  })
  it('returns true for an empty string', () => {
    expect(is.defined('')).toBe(true)
  })
  it('returns true for false', () => {
    expect(is.defined(false)).toBe(true)
  })
  it('returns true for an empty array', () => {
    expect(is.defined([])).toBe(true)
  })
  it('returns true for an empty object', () => {
    expect(is.defined({})).toBe(true)
  })
  it('returns true for NaN', () => {
    expect(is.defined(NaN)).toBe(true)
  })
  it('returns false for null', () => {
    expect(is.defined(null)).toBe(false)
  })
  it('returns false for undefined', () => {
    expect(is.defined(undefined)).toBe(false)
  })
})

describe('is.nil', () => {
  it('returns true for null', () => {
    expect(is.nil(null)).toBe(true)
  })
  it('returns true for undefined', () => {
    expect(is.nil(undefined)).toBe(true)
  })
  it('returns false for 0', () => {
    expect(is.nil(0)).toBe(false)
  })
  it('returns false for false', () => {
    expect(is.nil(false)).toBe(false)
  })
  it('returns false for an empty string', () => {
    expect(is.nil('')).toBe(false)
  })
  it('returns false for an empty array', () => {
    expect(is.nil([])).toBe(false)
  })
  it('returns false for an empty object', () => {
    expect(is.nil({})).toBe(false)
  })
  it('returns false for NaN', () => {
    expect(is.nil(NaN)).toBe(false)
  })
})

describe('is.symbol', () => {
  it('returns true for a unique symbol', () => {
    expect(is.symbol(Symbol('test'))).toBe(true)
    expect(is.symbol(Symbol('id'))).toBe(true)
  })

  it('returns true for a registered symbol', () => {
    expect(is.symbol(Symbol.for('id'))).toBe(true)
  })

  it('returns true for a well-known symbol', () => {
    expect(is.symbol(Symbol.iterator)).toBe(true)
  })

  it('returns false for a boxed symbol', () => {
    expect(is.symbol(Object(Symbol('id')))).toBe(false)
  })

  it('returns false for non-symbol values', () => {
    expect(is.symbol('id')).toBe(false)
    expect(is.symbol(42)).toBe(false)
    expect(is.symbol(true)).toBe(false)
    expect(is.symbol({})).toBe(false)
    expect(is.symbol([])).toBe(false)
    expect(is.symbol(() => {})).toBe(false)
    expect(is.symbol(null)).toBe(false)
    expect(is.symbol(undefined)).toBe(false)
  })
})

describe('is.boolean', () => {
  it('returns true for true', () => {
    expect(is.boolean(true)).toBe(true)
  })
  it('returns true for false', () => {
    expect(is.boolean(false)).toBe(true)
  })
  it('returns false for 0', () => {
    expect(is.boolean(0)).toBe(false)
  })
  it('returns false for 1', () => {
    expect(is.boolean(1)).toBe(false)
  })
  it('returns false for "true"', () => {
    expect(is.boolean('true')).toBe(false)
  })
  it('returns false for "false"', () => {
    expect(is.boolean('false')).toBe(false)
  })
  it('returns false for null', () => {
    expect(is.boolean(null)).toBe(false)
  })
  it('returns false for undefined', () => {
    expect(is.boolean(undefined)).toBe(false)
  })
})

describe('is.booleanTrue', () => {
  it('returns true for true', () => {
    expect(is.booleanTrue(true)).toBe(true)
  })
  it('returns false for false', () => {
    expect(is.booleanTrue(false)).toBe(false)
  })
  it('returns false for 1', () => {
    expect(is.booleanTrue(1)).toBe(false)
  })
  it('returns false for "true"', () => {
    expect(is.booleanTrue('true')).toBe(false)
  })
  it('returns false for null', () => {
    expect(is.booleanTrue(null)).toBe(false)
  })
  it('returns false for undefined', () => {
    expect(is.booleanTrue(undefined)).toBe(false)
  })
})

describe('is.booleanFalse', () => {
  it('returns true for false', () => {
    expect(is.booleanFalse(false)).toBe(true)
  })
  it('returns false for true', () => {
    expect(is.booleanFalse(true)).toBe(false)
  })
  it('returns false for 0', () => {
    expect(is.booleanFalse(0)).toBe(false)
  })
  it('returns false for "false"', () => {
    expect(is.booleanFalse('false')).toBe(false)
  })
  it('returns false for null', () => {
    expect(is.booleanFalse(null)).toBe(false)
  })
  it('returns false for undefined', () => {
    expect(is.booleanFalse(undefined)).toBe(false)
  })
})

describe('is.oneOf', () => {
  it('returns true when value is in the list', () => {
    expect(is.oneOf('b', ['a', 'b', 'c'])).toBe(true)
  })
  it('returns true for a number in the list', () => {
    expect(is.oneOf(2, [1, 2, 3])).toBe(true)
  })
  it('returns true for null in the list', () => {
    expect(is.oneOf(null, [null, undefined])).toBe(true)
  })
  it('returns true for false in the list', () => {
    expect(is.oneOf(false, [true, false])).toBe(true)
  })
  it('returns false when value is not in the list', () => {
    expect(is.oneOf('d', ['a', 'b', 'c'])).toBe(false)
  })
  it('uses strict equality — string vs number', () => {
    expect(is.oneOf('1', [1, 2, 3])).toBe(false)
  })
  it('uses strict equality — number vs string', () => {
    expect(is.oneOf(1, ['1', '2', '3'])).toBe(false)
  })
  it('throws when allowedValues is an empty array', () => {
    expect(() => is.oneOf('a', [])).toThrow()
  })
  it('throws when allowedValues is null', () => {
    expect(() => is.oneOf('a', null)).toThrow()
  })
  it('throws when allowedValues is not an array', () => {
    expect(() => is.oneOf('a', 'abc')).toThrow()
  })
})

describe('is.empty', () => {
  it('returns true for null', () => {
    expect(is.empty(null)).toBe(true)
  })
  it('returns true for undefined', () => {
    expect(is.empty(undefined)).toBe(true)
  })
  it('returns true for an empty string', () => {
    expect(is.empty('')).toBe(true)
  })
  it('returns true for a whitespace-only string', () => {
    expect(is.empty('   ')).toBe(true)
  })
  it('returns true for a tab character', () => {
    expect(is.empty('\t')).toBe(true)
  })
  it('returns true for []', () => {
    expect(is.empty([])).toBe(true)
  })
  it('returns true for {}', () => {
    expect(is.empty({})).toBe(true)
  })
  it('returns true for an empty Map', () => {
    expect(is.empty(new Map())).toBe(true)
  })
  it('returns true for an empty Set', () => {
    expect(is.empty(new Set())).toBe(true)
  })
  it('returns false for a non-empty string', () => {
    expect(is.empty('hello')).toBe(false)
  })
  it('returns false for a non-empty array', () => {
    expect(is.empty([1])).toBe(false)
  })
  it('returns false for an array containing null', () => {
    expect(is.empty([null])).toBe(false)
  })
  it('returns false for a non-empty object', () => {
    expect(is.empty({ a: 1 })).toBe(false)
  })
  it('returns false for a non-empty Map', () => {
    expect(is.empty(new Map([['a', 1]]))).toBe(false)
  })
  it('returns false for a non-empty Set', () => {
    expect(is.empty(new Set([1]))).toBe(false)
  })
  it('returns false for 0', () => {
    expect(is.empty(0)).toBe(false)
  })
  it('returns false for false', () => {
    expect(is.empty(false)).toBe(false)
  })
  it('returns false for NaN', () => {
    expect(is.empty(NaN)).toBe(false)
  })
  it('returns false for a function', () => {
    expect(is.empty(() => {})).toBe(false)
  })
})
