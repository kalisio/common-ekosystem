import { random } from '../../src/utilities/index.js'

const CATEGORIES = {
  lowercase: /[a-z]/,
  uppercase: /[A-Z]/,
  digits: /[0-9]/,
  symbols: /[^a-zA-Z0-9]/
}

function onlyCategory (category) {
  return Object.fromEntries(Object.keys(CATEGORIES).map(key => [key, key === category]))
}

function mockRandomValues (...values) {
  return vi.spyOn(globalThis.crypto, 'getRandomValues').mockImplementation((buffer) => {
    expect(buffer).toBeInstanceOf(Uint32Array)
    expect(buffer).toHaveLength(1)
    if (!values.length) throw new Error('Unexpected random draw')
    buffer[0] = values.shift()
    return buffer
  })
}

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})
describe('random.integer', () => {
  it('maps Math.random 0 to min and near-1 to max (inclusive bounds)', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0)
    expect(random.integer(1, 6)).toBe(1)
    vi.spyOn(Math, 'random').mockReturnValue(0.999999)
    expect(random.integer(1, 6)).toBe(6)
  })
  it('always returns an integer within [min, max]', () => {
    for (let i = 0; i < 1000; i++) {
      const value = random.integer(-3, 7)
      expect(Number.isInteger(value)).toBe(true)
      expect(value).toBeGreaterThanOrEqual(-3)
      expect(value).toBeLessThanOrEqual(7)
    }
  })
  it('supports min === max', () => {
    expect(random.integer(5, 5)).toBe(5)
  })
  it('throws on non-integer bounds', () => {
    expect(() => random.integer(1.5, 6)).toThrow()
    expect(() => random.integer(1, 6.2)).toThrow()
  })
  it('throws when max is less than min', () => {
    expect(() => random.integer(10, 1)).toThrow('max must be greater than or equal to min')
  })
})
describe('random.number', () => {
  it('maps Math.random 0 to min', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0)
    expect(random.number(2, 10)).toBe(2)
  })
  it('always returns a value within [min, max)', () => {
    for (let i = 0; i < 1000; i++) {
      const value = random.number(0, 1)
      expect(value).toBeGreaterThanOrEqual(0)
      expect(value).toBeLessThan(1)
    }
  })
  it('supports min === max', () => {
    expect(random.number(5, 5)).toBe(5)
  })
  it('throws on non-number bounds', () => {
    expect(() => random.number('a', 10)).toThrow()
    expect(() => random.number(1, '10')).toThrow()
  })
  it('throws when max is less than min', () => {
    expect(() => random.number(10, 1)).toThrow('max must be greater than or equal to min')
  })
})
describe('random.choice', () => {
  it('returns the element at the computed index', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0)
    expect(random.choice(['a', 'b', 'c'])).toBe('a')
    vi.spyOn(Math, 'random').mockReturnValue(0.999999)
    expect(random.choice(['a', 'b', 'c'])).toBe('c')
  })
  it('only ever returns an element of the array', () => {
    const array = [10, 20, 30, 40]
    for (let i = 0; i < 1000; i++) {
      expect(array).toContain(random.choice(array))
    }
  })
  it('throws on an empty array', () => {
    expect(() => random.choice([])).toThrow()
  })
})
describe('random.sample', () => {
  it('calls the generator exactly count times', () => {
    const generator = vi.fn(() => 1)
    random.sample(generator, 5)
    expect(generator).toHaveBeenCalledTimes(5)
  })
  it('returns an array of the requested length', () => {
    const result = random.sample(() => random.integer(1, 6), 10)
    expect(result).toHaveLength(10)
  })
  it('returns an empty array for count 0', () => {
    expect(random.sample(() => 1, 0)).toEqual([])
  })
  it('composes with choice', () => {
    const result = random.sample(() => random.choice(['x', 'y']), 20)
    expect(result.every((v) => v === 'x' || v === 'y')).toBe(true)
  })
  it('throws on a non-function generator', () => {
    expect(() => random.sample(42, 3)).toThrow()
  })
  it('throws on a negative count', () => {
    expect(() => random.sample(() => 1, -1)).toThrow()
  })
})
describe('random.shuffle', () => {
  it('returns a permutation with the same elements', () => {
    const input = [1, 2, 3, 4, 5]
    const result = random.shuffle(input)
    expect([...result].sort((a, b) => a - b)).toEqual(input)
  })
  it('does not mutate the input', () => {
    const input = [1, 2, 3, 4, 5]
    random.shuffle(input)
    expect(input).toEqual([1, 2, 3, 4, 5])
  })
  it('handles an empty array', () => {
    expect(random.shuffle([])).toEqual([])
  })
  it('produces a deterministic order for a fixed Math.random', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0)
    expect(random.shuffle([1, 2, 3])).toEqual([2, 3, 1])
  })
  it('throws on a non-array', () => {
    expect(() => random.shuffle('abc')).toThrow()
  })
})
describe('random.uuid', () => {
  it('generates a UUID with the v4 version and variant bits', () => {
    const spy = vi.spyOn(globalThis.crypto, 'randomUUID')
    expect(random.uuid()).toMatch(/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i)
    expect(spy).toHaveBeenCalledOnce()
  })
  it.each([undefined, {}])('throws when crypto.randomUUID is unavailable (%j)', (crypto) => {
    vi.stubGlobal('crypto', crypto)
    expect(() => random.uuid()).toThrow('crypto.randomUUID is unavailable')
  })
})
describe('random.password', () => {
  it.each([undefined, {}, { length: undefined, digits: undefined }, { length: 24 }, { length: 1024 }])('uses the requested length and includes all default categories (%j)', (options) => {
    const password = random.password(options)
    expect(password).toHaveLength(options?.length ?? 20)
    expect(password).toMatch(/^[!-~]+$/)
    for (const pattern of Object.values(CATEGORIES)) expect(password).toMatch(pattern)
  })
  it.each(Object.keys(CATEGORIES))('can use only %s', (category) => {
    const password = random.password({ length: 24, ...onlyCategory(category) })
    expect(password).toHaveLength(24)
    expect(password).toMatch(/^[!-~]+$/)
    expect([...password].every(char => CATEGORIES[category].test(char))).toBe(true)
  })
  it('includes exactly one character per category at the minimum length', () => {
    const password = random.password(Object.freeze({ length: 4 }))
    for (const pattern of Object.values(CATEGORIES)) {
      expect([...password].filter(char => pattern.test(char))).toHaveLength(1)
    }
  })
  it('ignores unknown options', () => {
    expect(random.password({ unknown: true })).toHaveLength(20)
  })
  it.each([null, 42, 'password', [], new Date(), () => {}].map(options => [options]))('rejects non-plain options (%j)', (options) => {
    expect(() => random.password(options)).toThrow('value must be an object')
  })
  it.each([null, 0, -1, 1.5, '20', true, NaN, Infinity])('rejects invalid length %s', (length) => {
    expect(() => random.password({ length })).toThrow('invalid password options')
  })
  it.each([
    { lowercase: 1 },
    { uppercase: 'true' },
    { digits: 0 },
    { symbols: null }
  ])('rejects non-boolean category options (%j)', (options) => {
    expect(() => random.password(options)).toThrow('invalid password options')
  })
  it('requires an enabled category', () => {
    expect(() => random.password(onlyCategory())).toThrow('at least one character category must be enabled')
  })
  it('requires enough characters to include each enabled category', () => {
    expect(() => random.password({ length: 3 })).toThrow('length must be at least the number of enabled character categories')
  })
  it.each([undefined, {}])('throws when crypto.getRandomValues is unavailable (%j)', (crypto) => {
    vi.stubGlobal('crypto', crypto)
    expect(() => random.password()).toThrow('crypto.getRandomValues is unavailable')
  })
  it('draws remaining characters from the combined alphabet and securely shuffles the result', () => {
    const cryptoSpy = mockRandomValues(0, 0, 0, 0, 93, 0, 0, 0, 0)
    const mathSpy = vi.spyOn(Math, 'random').mockImplementation(() => {
      throw new Error('Math.random must not be used')
    })
    expect(random.password({ length: 5 })).toBe('A0!~a')
    expect(cryptoSpy).toHaveBeenCalledTimes(9)
    expect(mathSpy).not.toHaveBeenCalled()
  })
  it.each([
    [0, '0', 1],
    [4294967289, '9', 1],
    [4294967290, '7', 2],
    [0xFFFFFFFF, '7', 2]
  ])('handles the rejection boundary for a digit draw of %s', (value, character, draws) => {
    const spy = mockRandomValues(value, 7)
    expect(random.password({ length: 1, ...onlyCategory('digits') })).toBe(character)
    expect(spy).toHaveBeenCalledTimes(draws)
  })
  it('accepts the largest unsigned 32-bit value for the 32-symbol alphabet', () => {
    const spy = mockRandomValues(0xFFFFFFFF)
    expect(random.password({ length: 1, ...onlyCategory('symbols') })).toBe('~')
    expect(spy).toHaveBeenCalledOnce()
  })
  it('rejects values outside complete groups during the shuffle', () => {
    const spy = mockRandomValues(0, 1, 2, 0xFFFFFFFF, 0, 0)
    expect(random.password({ length: 3, ...onlyCategory('lowercase') })).toBe('bca')
    expect(spy).toHaveBeenCalledTimes(6)
  })
})
