import { is } from '../../src/predicates/index.js'

describe('is.array', () => {
  it('returns true for []', () => {
    expect(is.array([])).toBe(true)
  })
  it('returns true for [1, 2]', () => {
    expect(is.array([1, 2])).toBe(true)
  })
  it('returns true for an array of mixed types', () => {
    expect(is.array([1, 'a', null, {}])).toBe(true)
  })
  it('returns true for a nested array', () => {
    expect(is.array([[1], [2]])).toBe(true)
  })
  it('returns false for an object', () => {
    expect(is.array({})).toBe(false)
  })
  it('returns false for a string', () => {
    expect(is.array('abc')).toBe(false)
  })
  it('returns false for null', () => {
    expect(is.array(null)).toBe(false)
  })
  it('returns false for undefined', () => {
    expect(is.array(undefined)).toBe(false)
  })
  it('returns false for a Set', () => {
    expect(is.array(new Set([1, 2]))).toBe(false)
  })
})

describe('is.emptyArray', () => {
  it('returns true for []', () => {
    expect(is.emptyArray([])).toBe(true)
  })
  it('returns false for [0]', () => {
    expect(is.emptyArray([0])).toBe(false)
  })
  it('returns false for [null]', () => {
    expect(is.emptyArray([null])).toBe(false)
  })
  it('returns false for [undefined]', () => {
    expect(is.emptyArray([undefined])).toBe(false)
  })
  it('returns false for an object', () => {
    expect(is.emptyArray({})).toBe(false)
  })
  it('returns false for null', () => {
    expect(is.emptyArray(null)).toBe(false)
  })
  it('returns false for undefined', () => {
    expect(is.emptyArray(undefined)).toBe(false)
  })
  it('returns false for an empty string', () => {
    expect(is.emptyArray('')).toBe(false)
  })
})

describe('is.nonEmptyArray', () => {
  it('returns true for [1]', () => {
    expect(is.nonEmptyArray([1])).toBe(true)
  })
  it('returns true for [null]', () => {
    expect(is.nonEmptyArray([null])).toBe(true)
  })
  it('returns true for [undefined]', () => {
    expect(is.nonEmptyArray([undefined])).toBe(true)
  })
  it('returns true for [0]', () => {
    expect(is.nonEmptyArray([0])).toBe(true)
  })
  it('returns false for []', () => {
    expect(is.nonEmptyArray([])).toBe(false)
  })
  it('returns false for null', () => {
    expect(is.nonEmptyArray(null)).toBe(false)
  })
  it('returns false for undefined', () => {
    expect(is.nonEmptyArray(undefined)).toBe(false)
  })
})

describe('is.arrayOfLength', () => {
  it('returns true for [] with length 0', () => {
    expect(is.arrayOfLength([], 0)).toBe(true)
  })
  it('returns true when length match', () => {
    expect(is.arrayOfLength([1, 2], 2)).toBe(true)
  })
  it('returns true for [null] with length 1', () => {
    expect(is.arrayOfLength([null], 1)).toBe(true)
  })
  it('returns false when length is less than actual', () => {
    expect(is.arrayOfLength([1, 2], 1)).toBe(false)
  })
  it('returns false when length is greater than actual', () => {
    expect(is.arrayOfLength([1, 2], 3)).toBe(false)
  })
  it('returns false for null', () => {
    expect(is.arrayOfLength(null, 0)).toBe(false)
  })
  it('returns false for undefined', () => {
    expect(is.arrayOfLength(undefined, 0)).toBe(false)
  })
  it('throws when length is negative', () => {
    expect(() => is.arrayOfLength([1], -1)).toThrow()
  })
  it('throws when length is a float', () => {
    expect(() => is.arrayOfLength([1], 1.5)).toThrow()
  })
  it('throws when length is not a number', () => {
    expect(() => is.arrayOfLength([1], '1')).toThrow()
  })
})

describe('is.arrayOf', () => {
  it('returns true for an array matching the validator', () => {
    expect(is.arrayOf([1, 2, 3], is.number)).toBe(true)
  })
  it('returns true for an empty array', () => {
    expect(is.arrayOf([], is.number)).toBe(true)
  })
  it('returns true for an array of strings', () => {
    expect(is.arrayOf(['a', 'b'], is.string)).toBe(true)
  })
  it('returns false when an item does not match the validator', () => {
    expect(is.arrayOf([1, '2', 3], is.number)).toBe(false)
  })
  it('returns false when no item matches the validator', () => {
    expect(is.arrayOf(['1', '2'], is.number)).toBe(false)
  })
  it('returns false when value is not an array', () => {
    expect(is.arrayOf('abc', is.string)).toBe(false)
  })
  it('returns false for null', () => {
    expect(is.arrayOf(null, is.number)).toBe(false)
  })
  it('returns false for undefined', () => {
    expect(is.arrayOf(undefined, is.number)).toBe(false)
  })
  it('supports a custom validator', () => {
    expect(is.arrayOf([2, 4, 6], v => v % 2 === 0)).toBe(true)
  })
  it('throws when validator is not a function', () => {
    expect(() => is.arrayOf([1, 2, 3], null)).toThrow('validator must be a function')
  })
})

describe('is.nonEmptyArrayOf', () => {
  it('returns true for a non-empty array matching the validator', () => {
    expect(is.nonEmptyArrayOf([1, 2, 3], is.number)).toBe(true)
  })
  it('returns true for a non-empty array of strings', () => {
    expect(is.nonEmptyArrayOf(['a', 'b'], is.string)).toBe(true)
  })
  it('returns false for an empty array', () => {
    expect(is.nonEmptyArrayOf([], is.number)).toBe(false)
  })
  it('returns false when an item does not match the validator', () => {
    expect(is.nonEmptyArrayOf([1, '2', 3], is.number)).toBe(false)
  })
  it('returns false when value is not an array', () => {
    expect(is.nonEmptyArrayOf('abc', is.string)).toBe(false)
  })
  it('returns false for null', () => {
    expect(is.nonEmptyArrayOf(null, is.number)).toBe(false)
  })
  it('returns false for undefined', () => {
    expect(is.nonEmptyArrayOf(undefined, is.number)).toBe(false)
  })
  it('supports a custom validator', () => {
    expect(is.nonEmptyArrayOf([2, 4, 6], v => v % 2 === 0)).toBe(true)
  })
  it('throws when validator is not a function', () => {
    expect(() => is.nonEmptyArrayOf([1, 2, 3], null)).toThrow('validator must be a function')
  })
})

describe('is.map', () => {
  it('returns true for an empty Map', () => {
    expect(is.map(new Map())).toBe(true)
  })
  it('returns true for a non-empty Map', () => {
    expect(is.map(new Map([['a', 1]]))).toBe(true)
  })
  it('returns false for an object', () => {
    expect(is.map({})).toBe(false)
  })
  it('returns false for null', () => {
    expect(is.map(null)).toBe(false)
  })
  it('returns false for undefined', () => {
    expect(is.map(undefined)).toBe(false)
  })
  it('returns false for a Set', () => {
    expect(is.map(new Set())).toBe(false)
  })
})

describe('is.emptyMap', () => {
  it('returns true for an empty Map', () => {
    expect(is.emptyMap(new Map())).toBe(true)
  })
  it('returns false for a non-empty Map', () => {
    expect(is.emptyMap(new Map([['a', 1]]))).toBe(false)
  })
  it('returns false for null', () => {
    expect(is.emptyMap(null)).toBe(false)
  })
  it('returns false for an empty object', () => {
    expect(is.emptyMap({})).toBe(false)
  })
  it('returns false for an empty array', () => {
    expect(is.emptyMap([])).toBe(false)
  })
})

describe('is.nonEmptyMap', () => {
  it('returns true for a non-empty Map', () => {
    expect(is.nonEmptyMap(new Map([['a', 1]]))).toBe(true)
  })
  it('returns false for an empty Map', () => {
    expect(is.nonEmptyMap(new Map())).toBe(false)
  })
  it('returns false for null', () => {
    expect(is.nonEmptyMap(null)).toBe(false)
  })
  it('returns false for a non-empty object', () => {
    expect(is.nonEmptyMap({ a: 1 })).toBe(false)
  })
  it('returns false for a non-empty array', () => {
    expect(is.nonEmptyMap([1])).toBe(false)
  })
})

describe('is.set', () => {
  it('returns true for an empty Set', () => {
    expect(is.set(new Set())).toBe(true)
  })
  it('returns true for a non-empty Set', () => {
    expect(is.set(new Set([1, 2]))).toBe(true)
  })
  it('returns false for an array', () => {
    expect(is.set([])).toBe(false)
  })
  it('returns false for null', () => {
    expect(is.set(null)).toBe(false)
  })
  it('returns false for undefined', () => {
    expect(is.set(undefined)).toBe(false)
  })
  it('returns false for a Map', () => {
    expect(is.set(new Map())).toBe(false)
  })
})

describe('is.emptySet', () => {
  it('returns true for an empty Set', () => {
    expect(is.emptySet(new Set())).toBe(true)
  })
  it('returns false for a non-empty Set', () => {
    expect(is.emptySet(new Set([1]))).toBe(false)
  })
  it('returns false for null', () => {
    expect(is.emptySet(null)).toBe(false)
  })
  it('returns false for an empty array', () => {
    expect(is.emptySet([])).toBe(false)
  })
  it('returns false for an empty Map', () => {
    expect(is.emptySet(new Map())).toBe(false)
  })
})

describe('is.nonEmptySet', () => {
  it('returns true for a non-empty Set', () => {
    expect(is.nonEmptySet(new Set([1]))).toBe(true)
  })
  it('returns false for an empty Set', () => {
    expect(is.nonEmptySet(new Set())).toBe(false)
  })
  it('returns false for null', () => {
    expect(is.nonEmptySet(null)).toBe(false)
  })
  it('returns false for a non-empty array', () => {
    expect(is.nonEmptySet([1])).toBe(false)
  })
  it('returns false for a non-empty Map', () => {
    expect(is.nonEmptySet(new Map([['a', 1]]))).toBe(false)
  })
})

describe('is.arrayOfLengthAtLeast', () => {
  it('returns true when length equals minLength', () => {
    expect(is.arrayOfLengthAtLeast([1, 2], 2)).toBe(true)
  })
  it('returns true when length is greater than minLength', () => {
    expect(is.arrayOfLengthAtLeast([1, 2, 3], 2)).toBe(true)
  })
  it('returns true for an empty array with minLength 0', () => {
    expect(is.arrayOfLengthAtLeast([], 0)).toBe(true)
  })
  it('returns true for [null] with minLength 1', () => {
    expect(is.arrayOfLengthAtLeast([null], 1)).toBe(true)
  })
  it('returns false when length is less than minLength', () => {
    expect(is.arrayOfLengthAtLeast([1], 2)).toBe(false)
  })
  it('returns false for an empty array with minLength 1', () => {
    expect(is.arrayOfLengthAtLeast([], 1)).toBe(false)
  })
  it('returns false for null', () => {
    expect(is.arrayOfLengthAtLeast(null, 0)).toBe(false)
  })
  it('returns false for undefined', () => {
    expect(is.arrayOfLengthAtLeast(undefined, 0)).toBe(false)
  })
  it('returns false for a string', () => {
    expect(is.arrayOfLengthAtLeast('abc', 1)).toBe(false)
  })
  it('throws when minLength is negative', () => {
    expect(() => is.arrayOfLengthAtLeast([1], -1)).toThrow()
  })
  it('throws when minLength is a float', () => {
    expect(() => is.arrayOfLengthAtLeast([1], 1.5)).toThrow()
  })
  it('throws when minLength is not a number', () => {
    expect(() => is.arrayOfLengthAtLeast([1], '1')).toThrow()
  })
})

describe('is.arrayOfLengthAtMost', () => {
  it('returns true when length equals maxLength', () => {
    expect(is.arrayOfLengthAtMost([1, 2], 2)).toBe(true)
  })
  it('returns true when length is less than maxLength', () => {
    expect(is.arrayOfLengthAtMost([1], 2)).toBe(true)
  })
  it('returns true for an empty array with any maxLength', () => {
    expect(is.arrayOfLengthAtMost([], 0)).toBe(true)
  })
  it('returns true for [null] with maxLength 1', () => {
    expect(is.arrayOfLengthAtMost([null], 1)).toBe(true)
  })
  it('returns false when length exceeds maxLength', () => {
    expect(is.arrayOfLengthAtMost([1, 2, 3], 2)).toBe(false)
  })
  it('returns false for a non-empty array with maxLength 0', () => {
    expect(is.arrayOfLengthAtMost([1], 0)).toBe(false)
  })
  it('returns false for null', () => {
    expect(is.arrayOfLengthAtMost(null, 1)).toBe(false)
  })
  it('returns false for undefined', () => {
    expect(is.arrayOfLengthAtMost(undefined, 1)).toBe(false)
  })
  it('returns false for a string', () => {
    expect(is.arrayOfLengthAtMost('abc', 3)).toBe(false)
  })
  it('throws when maxLength is negative', () => {
    expect(() => is.arrayOfLengthAtMost([1], -1)).toThrow()
  })
  it('throws when maxLength is a float', () => {
    expect(() => is.arrayOfLengthAtMost([1], 1.5)).toThrow()
  })
  it('throws when maxLength is not a number', () => {
    expect(() => is.arrayOfLengthAtMost([1], '1')).toThrow()
  })
})

describe('is.arrayOfLengthBetween', () => {
  it('returns true when length is within range', () => {
    expect(is.arrayOfLengthBetween([1, 2], 1, 3)).toBe(true)
  })
  it('returns true for the minLength boundary', () => {
    expect(is.arrayOfLengthBetween([1], 1, 3)).toBe(true)
  })
  it('returns true for the maxLength boundary', () => {
    expect(is.arrayOfLengthBetween([1, 2, 3], 1, 3)).toBe(true)
  })
  it('returns true for an empty array with minLength 0', () => {
    expect(is.arrayOfLengthBetween([], 0, 2)).toBe(true)
  })
  it('returns true for [null] within range', () => {
    expect(is.arrayOfLengthBetween([null], 0, 2)).toBe(true)
  })
  it('returns false when length is below minLength', () => {
    expect(is.arrayOfLengthBetween([], 1, 3)).toBe(false)
  })
  it('returns false when length exceeds maxLength', () => {
    expect(is.arrayOfLengthBetween([1, 2, 3, 4], 1, 3)).toBe(false)
  })
  it('returns false for null', () => {
    expect(is.arrayOfLengthBetween(null, 0, 2)).toBe(false)
  })
  it('returns false for undefined', () => {
    expect(is.arrayOfLengthBetween(undefined, 0, 2)).toBe(false)
  })
  it('returns false for a string', () => {
    expect(is.arrayOfLengthBetween('abc', 1, 3)).toBe(false)
  })
  it('throws when minLength is negative', () => {
    expect(() => is.arrayOfLengthBetween([1], -1, 3)).toThrow()
  })
  it('throws when maxLength is a float', () => {
    expect(() => is.arrayOfLengthBetween([1], 1, 3.5)).toThrow()
  })
  it('throws when minLength is greater than maxLength', () => {
    expect(() => is.arrayOfLengthBetween([1], 3, 1)).toThrow()
  })
  it('throws when minLength is not a number', () => {
    expect(() => is.arrayOfLengthBetween([1], '1', 3)).toThrow()
  })
})
