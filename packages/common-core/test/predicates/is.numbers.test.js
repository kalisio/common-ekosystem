import { is } from '../../src/predicates/index.js'

describe('is.number', () => {
  it('returns true for a positive integer', () => {
    expect(is.number(1)).toBe(true)
  })
  it('returns true for a negative integer', () => {
    expect(is.number(-1)).toBe(true)
  })
  it('returns true for a positive float', () => {
    expect(is.number(1.5)).toBe(true)
  })
  it('returns true for a negative float', () => {
    expect(is.number(-1.5)).toBe(true)
  })
  it('returns true for 0', () => {
    expect(is.number(0)).toBe(true)
  })
  it('returns true for -0', () => {
    expect(is.number(-0)).toBe(true)
  })
  it('returns false for NaN', () => {
    expect(is.number(NaN)).toBe(false)
  })
  it('returns false for Infinity', () => {
    expect(is.number(Infinity)).toBe(false)
  })
  it('returns false for -Infinity', () => {
    expect(is.number(-Infinity)).toBe(false)
  })
  it('returns false for a numeric string', () => {
    expect(is.number('1')).toBe(false)
  })
  it('returns false for null', () => {
    expect(is.number(null)).toBe(false)
  })
  it('returns false for undefined', () => {
    expect(is.number(undefined)).toBe(false)
  })
  it('returns false for a boolean', () => {
    expect(is.number(true)).toBe(false)
  })
})

describe('is.infinity', () => {
  it('returns true for Infinity', () => {
    expect(is.infinity(Infinity)).toBe(true)
    expect(is.infinity(Number.POSITIVE_INFINITY)).toBe(true)
  })
  it('returns true for -Infinity', () => {
    expect(is.infinity(-Infinity)).toBe(true)
    expect(is.infinity(Number.NEGATIVE_INFINITY)).toBe(true)
  })
  it('returns false for finite numbers', () => {
    expect(is.infinity(0)).toBe(false)
    expect(is.infinity(1)).toBe(false)
    expect(is.infinity(-1)).toBe(false)
    expect(is.infinity(Number.MAX_VALUE)).toBe(false)
  })
  it('returns false for NaN', () => {
    expect(is.infinity(NaN)).toBe(false)
  })
  it('returns false for non-number values', () => {
    expect(is.infinity('Infinity')).toBe(false)
    expect(is.infinity(null)).toBe(false)
    expect(is.infinity(undefined)).toBe(false)
    expect(is.infinity({})).toBe(false)
    expect(is.infinity([])).toBe(false)
    expect(is.infinity(true)).toBe(false)
  })
})

describe('is.positiveInfinity', () => {
  it('returns true for Infinity', () => {
    expect(is.positiveInfinity(Infinity)).toBe(true)
    expect(is.positiveInfinity(Number.POSITIVE_INFINITY)).toBe(true)
  })
  it('returns false for -Infinity', () => {
    expect(is.positiveInfinity(-Infinity)).toBe(false)
    expect(is.positiveInfinity(Number.NEGATIVE_INFINITY)).toBe(false)
  })
  it('returns false for finite numbers', () => {
    expect(is.positiveInfinity(0)).toBe(false)
    expect(is.positiveInfinity(1)).toBe(false)
    expect(is.positiveInfinity(Number.MAX_VALUE)).toBe(false)
  })
  it('returns false for NaN', () => {
    expect(is.positiveInfinity(NaN)).toBe(false)
  })
  it('returns false for non-number values', () => {
    expect(is.positiveInfinity('Infinity')).toBe(false)
    expect(is.positiveInfinity(null)).toBe(false)
    expect(is.positiveInfinity(undefined)).toBe(false)
  })
})

describe('is.negativeInfinity', () => {
  it('returns true for -Infinity', () => {
    expect(is.negativeInfinity(-Infinity)).toBe(true)
    expect(is.negativeInfinity(Number.NEGATIVE_INFINITY)).toBe(true)
  })
  it('returns false for Infinity', () => {
    expect(is.negativeInfinity(Infinity)).toBe(false)
    expect(is.negativeInfinity(Number.POSITIVE_INFINITY)).toBe(false)
  })
  it('returns false for finite numbers', () => {
    expect(is.negativeInfinity(0)).toBe(false)
    expect(is.negativeInfinity(-1)).toBe(false)
    expect(is.negativeInfinity(-Number.MAX_VALUE)).toBe(false)
  })
  it('returns false for NaN', () => {
    expect(is.negativeInfinity(NaN)).toBe(false)
  })
  it('returns false for non-number values', () => {
    expect(is.negativeInfinity('-Infinity')).toBe(false)
    expect(is.negativeInfinity(null)).toBe(false)
    expect(is.negativeInfinity(undefined)).toBe(false)
  })
})

describe('is.integer', () => {
  it('returns true for a positive integer', () => {
    expect(is.integer(1)).toBe(true)
  })
  it('returns true for a negative integer', () => {
    expect(is.integer(-1)).toBe(true)
  })
  it('returns true for 0', () => {
    expect(is.integer(0)).toBe(true)
  })
  it('returns false for a positive float', () => {
    expect(is.integer(1.5)).toBe(false)
  })
  it('returns false for a negative float', () => {
    expect(is.integer(-1.5)).toBe(false)
  })
  it('returns false for NaN', () => {
    expect(is.integer(NaN)).toBe(false)
  })
  it('returns false for Infinity', () => {
    expect(is.integer(Infinity)).toBe(false)
  })
  it('returns false for a numeric string', () => {
    expect(is.integer('1')).toBe(false)
  })
  it('returns false for null', () => {
    expect(is.integer(null)).toBe(false)
  })
})

describe('is.positiveInteger', () => {
  it('returns true for 1', () => {
    expect(is.positiveInteger(1)).toBe(true)
  })
  it('returns true for a large positive integer', () => {
    expect(is.positiveInteger(Number.MAX_SAFE_INTEGER)).toBe(true)
  })
  it('returns false for 0', () => {
    expect(is.positiveInteger(0)).toBe(false)
  })
  it('returns false for a negative integer', () => {
    expect(is.positiveInteger(-1)).toBe(false)
  })
  it('returns false for a positive float', () => {
    expect(is.positiveInteger(1.5)).toBe(false)
  })
  it('returns false for NaN', () => {
    expect(is.positiveInteger(NaN)).toBe(false)
  })
  it('returns false for null', () => {
    expect(is.positiveInteger(null)).toBe(false)
  })
})

describe('is.nonPositiveInteger', () => {
  it('returns true for 0', () => {
    expect(is.nonPositiveInteger(0)).toBe(true)
  })
  it('returns true for a negative integer', () => {
    expect(is.nonPositiveInteger(-1)).toBe(true)
  })
  it('returns false for 1', () => {
    expect(is.nonPositiveInteger(1)).toBe(false)
  })
  it('returns false for a positive float', () => {
    expect(is.nonPositiveInteger(1.5)).toBe(false)
  })
  it('returns false for a negative float', () => {
    expect(is.nonPositiveInteger(-1.5)).toBe(false)
  })
  it('returns false for NaN', () => {
    expect(is.nonPositiveInteger(NaN)).toBe(false)
  })
  it('returns false for null', () => {
    expect(is.nonPositiveInteger(null)).toBe(false)
  })
})

describe('is.negativeInteger', () => {
  it('returns true for -1', () => {
    expect(is.negativeInteger(-1)).toBe(true)
  })
  it('returns true for a large negative integer', () => {
    expect(is.negativeInteger(-Number.MAX_SAFE_INTEGER)).toBe(true)
  })
  it('returns false for 0', () => {
    expect(is.negativeInteger(0)).toBe(false)
  })
  it('returns false for a positive integer', () => {
    expect(is.negativeInteger(1)).toBe(false)
  })
  it('returns false for a negative float', () => {
    expect(is.negativeInteger(-1.5)).toBe(false)
  })
  it('returns false for NaN', () => {
    expect(is.negativeInteger(NaN)).toBe(false)
  })
  it('returns false for null', () => {
    expect(is.negativeInteger(null)).toBe(false)
  })
})

describe('is.nonNegativeInteger', () => {
  it('returns true for 0', () => {
    expect(is.nonNegativeInteger(0)).toBe(true)
  })
  it('returns true for a positive integer', () => {
    expect(is.nonNegativeInteger(1)).toBe(true)
  })
  it('returns false for -1', () => {
    expect(is.nonNegativeInteger(-1)).toBe(false)
  })
  it('returns false for a positive float', () => {
    expect(is.nonNegativeInteger(1.5)).toBe(false)
  })
  it('returns false for a negative float', () => {
    expect(is.nonNegativeInteger(-1.5)).toBe(false)
  })
  it('returns false for NaN', () => {
    expect(is.nonNegativeInteger(NaN)).toBe(false)
  })
  it('returns false for null', () => {
    expect(is.nonNegativeInteger(null)).toBe(false)
  })
})

describe('is.positive', () => {
  it('returns true for 1', () => {
    expect(is.positive(1)).toBe(true)
  })
  it('returns true for a positive float', () => {
    expect(is.positive(0.1)).toBe(true)
  })
  it('returns true for a large number', () => {
    expect(is.positive(Number.MAX_SAFE_INTEGER)).toBe(true)
  })
  it('returns false for 0', () => {
    expect(is.positive(0)).toBe(false)
  })
  it('returns false for -1', () => {
    expect(is.positive(-1)).toBe(false)
  })
  it('returns false for NaN', () => {
    expect(is.positive(NaN)).toBe(false)
  })
  it('returns false for Infinity', () => {
    expect(is.positive(Infinity)).toBe(false)
  })
  it('returns false for a string', () => {
    expect(is.positive('1')).toBe(false)
  })
})

describe('is.nonPositive', () => {
  it('returns true for 0', () => {
    expect(is.nonPositive(0)).toBe(true)
  })
  it('returns true for -1', () => {
    expect(is.nonPositive(-1)).toBe(true)
  })
  it('returns true for a negative float', () => {
    expect(is.nonPositive(-0.1)).toBe(true)
  })
  it('returns false for 1', () => {
    expect(is.nonPositive(1)).toBe(false)
  })
  it('returns false for a positive float', () => {
    expect(is.nonPositive(0.1)).toBe(false)
  })
  it('returns false for NaN', () => {
    expect(is.nonPositive(NaN)).toBe(false)
  })
  it('returns false for -Infinity', () => {
    expect(is.nonPositive(-Infinity)).toBe(false)
  })
  it('returns false for a string', () => {
    expect(is.nonPositive('-1')).toBe(false)
  })
})

describe('is.negative', () => {
  it('returns true for -1', () => {
    expect(is.negative(-1)).toBe(true)
  })
  it('returns true for a negative float', () => {
    expect(is.negative(-0.1)).toBe(true)
  })
  it('returns true for a large negative number', () => {
    expect(is.negative(-Number.MAX_SAFE_INTEGER)).toBe(true)
  })
  it('returns false for 0', () => {
    expect(is.negative(0)).toBe(false)
  })
  it('returns false for 1', () => {
    expect(is.negative(1)).toBe(false)
  })
  it('returns false for NaN', () => {
    expect(is.negative(NaN)).toBe(false)
  })
  it('returns false for -Infinity', () => {
    expect(is.negative(-Infinity)).toBe(false)
  })
  it('returns false for a string', () => {
    expect(is.negative('-1')).toBe(false)
  })
})

describe('is.nonNegative', () => {
  it('returns true for 0', () => {
    expect(is.nonNegative(0)).toBe(true)
  })
  it('returns true for 1', () => {
    expect(is.nonNegative(1)).toBe(true)
  })
  it('returns true for a positive float', () => {
    expect(is.nonNegative(0.1)).toBe(true)
  })
  it('returns false for -1', () => {
    expect(is.nonNegative(-1)).toBe(false)
  })
  it('returns false for a negative float', () => {
    expect(is.nonNegative(-0.1)).toBe(false)
  })
  it('returns false for NaN', () => {
    expect(is.nonNegative(NaN)).toBe(false)
  })
  it('returns false for Infinity', () => {
    expect(is.nonNegative(Infinity)).toBe(false)
  })
  it('returns false for a string', () => {
    expect(is.nonNegative('1')).toBe(false)
  })
})

describe('is.inRange', () => {
  it('returns true when value is within range', () => {
    expect(is.inRange(5, 1, 10)).toBe(true)
  })
  it('returns true for the min boundary', () => {
    expect(is.inRange(1, 1, 10)).toBe(true)
  })
  it('returns true for the max boundary', () => {
    expect(is.inRange(10, 1, 10)).toBe(true)
  })
  it('returns true for a float within range', () => {
    expect(is.inRange(1.5, 1, 2)).toBe(true)
  })
  it('returns true for a negative range', () => {
    expect(is.inRange(-5, -10, -1)).toBe(true)
  })
  it('returns true when min equals max and value match', () => {
    expect(is.inRange(5, 5, 5)).toBe(true)
  })
  it('returns false when below range', () => {
    expect(is.inRange(0, 1, 10)).toBe(false)
  })
  it('returns false when above range', () => {
    expect(is.inRange(11, 1, 10)).toBe(false)
  })
  it('returns false for NaN', () => {
    expect(is.inRange(NaN, 1, 10)).toBe(false)
  })
  it('returns false for a string value', () => {
    expect(is.inRange('5', 1, 10)).toBe(false)
  })
  it('throws when min is not a number', () => {
    expect(() => is.inRange(5, 'a', 10)).toThrow()
  })
  it('throws when max is not a number', () => {
    expect(() => is.inRange(5, 1, 'b')).toThrow()
  })
  it('throws when max is less than min', () => {
    expect(() => is.inRange(5, 10, 1)).toThrow()
  })
})

describe('is.inRangeExclusive', () => {
  it('returns true when value is strictly within range', () => {
    expect(is.inRangeExclusive(5, 1, 10)).toBe(true)
  })
  it('returns true for a float strictly within range', () => {
    expect(is.inRangeExclusive(1.5, 1, 2)).toBe(true)
  })
  it('returns true for a negative range', () => {
    expect(is.inRangeExclusive(-5, -10, -1)).toBe(true)
  })
  it('returns false for the min boundary', () => {
    expect(is.inRangeExclusive(1, 1, 10)).toBe(false)
  })
  it('returns false for the max boundary', () => {
    expect(is.inRangeExclusive(10, 1, 10)).toBe(false)
  })
  it('returns false when below range', () => {
    expect(is.inRangeExclusive(0, 1, 10)).toBe(false)
  })
  it('returns false when above range', () => {
    expect(is.inRangeExclusive(11, 1, 10)).toBe(false)
  })
  it('returns false for NaN', () => {
    expect(is.inRangeExclusive(NaN, 1, 10)).toBe(false)
  })
  it('returns false for a string value', () => {
    expect(is.inRangeExclusive('5', 1, 10)).toBe(false)
  })
  it('throws when max is less than or equal to min', () => {
    expect(() => is.inRangeExclusive(5, 10, 1)).toThrow()
  })
  it('throws when max equals min', () => {
    expect(() => is.inRangeExclusive(5, 5, 5)).toThrow()
  })
})

describe('is.inRangeExclusiveMin', () => {
  it('returns true when value is strictly above min and within max', () => {
    expect(is.inRangeExclusiveMin(5, 1, 10)).toBe(true)
  })
  it('returns true for the max boundary', () => {
    expect(is.inRangeExclusiveMin(10, 1, 10)).toBe(true)
  })
  it('returns true for a float strictly above min', () => {
    expect(is.inRangeExclusiveMin(1.1, 1, 2)).toBe(true)
  })
  it('returns true for a negative range', () => {
    expect(is.inRangeExclusiveMin(-1, -10, -1)).toBe(true)
  })
  it('returns false for the min boundary', () => {
    expect(is.inRangeExclusiveMin(1, 1, 10)).toBe(false)
  })
  it('returns false when below range', () => {
    expect(is.inRangeExclusiveMin(0, 1, 10)).toBe(false)
  })
  it('returns false when above range', () => {
    expect(is.inRangeExclusiveMin(11, 1, 10)).toBe(false)
  })
  it('returns false for NaN', () => {
    expect(is.inRangeExclusiveMin(NaN, 1, 10)).toBe(false)
  })
  it('returns false for a string value', () => {
    expect(is.inRangeExclusiveMin('5', 1, 10)).toBe(false)
  })
  it('throws when max is less than or equal to min', () => {
    expect(() => is.inRangeExclusiveMin(5, 10, 1)).toThrow()
  })
  it('throws when max equals min', () => {
    expect(() => is.inRangeExclusiveMin(5, 5, 5)).toThrow()
  })
})

describe('is.inRangeExclusiveMax', () => {
  it('returns true when value is within min and strictly below max', () => {
    expect(is.inRangeExclusiveMax(5, 1, 10)).toBe(true)
  })
  it('returns true for the min boundary', () => {
    expect(is.inRangeExclusiveMax(1, 1, 10)).toBe(true)
  })
  it('returns true for a float strictly below max', () => {
    expect(is.inRangeExclusiveMax(1.9, 1, 2)).toBe(true)
  })
  it('returns true for a negative range', () => {
    expect(is.inRangeExclusiveMax(-10, -10, -1)).toBe(true)
  })
  it('returns false for the max boundary', () => {
    expect(is.inRangeExclusiveMax(10, 1, 10)).toBe(false)
  })
  it('returns false when below range', () => {
    expect(is.inRangeExclusiveMax(0, 1, 10)).toBe(false)
  })
  it('returns false when above range', () => {
    expect(is.inRangeExclusiveMax(11, 1, 10)).toBe(false)
  })
  it('returns false for NaN', () => {
    expect(is.inRangeExclusiveMax(NaN, 1, 10)).toBe(false)
  })
  it('returns false for a string value', () => {
    expect(is.inRangeExclusiveMax('5', 1, 10)).toBe(false)
  })
  it('throws when max is less than min', () => {
    expect(() => is.inRangeExclusiveMax(5, 10, 1)).toThrow()
  })
  it('throws when min equals max', () => {
    expect(() => is.inRangeExclusiveMax(1, 1, 1)).toThrow()
  })
})
