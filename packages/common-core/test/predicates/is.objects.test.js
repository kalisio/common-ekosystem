import { is } from '../../src/predicates/index.js'

describe('is.object', () => {
  class TestClass {}
  it('should return true for objects', () => {
    expect(is.object({})).toBe(true)
    expect(is.object({ foo: 'bar' })).toBe(true)
  })
  it('should return true for arrays', () => {
    expect(is.object([])).toBe(true)
    expect(is.object([1, 2, 3])).toBe(true)
  })
  it('should return true for object instances', () => {
    expect(is.object(new TestClass())).toBe(true)
    expect(is.object(new Date())).toBe(true)
    expect(is.object(/test/)).toBe(true)
    expect(is.object(new Map())).toBe(true)
    expect(is.object(new Set())).toBe(true)
  })
  it('should return false for null and undefined', () => {
    expect(is.object(null)).toBe(false)
    expect(is.object(undefined)).toBe(false)
  })
  it('should return false for primitive values', () => {
    expect(is.object('foo')).toBe(false)
    expect(is.object(42)).toBe(false)
    expect(is.object(true)).toBe(false)
    expect(is.object(Symbol('foo'))).toBe(false)
    expect(is.object(1n)).toBe(false)
  })
  it('should return false for functions', () => {
    expect(is.object(() => {})).toBe(false)
    expect(is.object(function () {})).toBe(false)
  })
})

describe('is.plainObject', () => {
  it('returns true for {}', () => {
    expect(is.plainObject({})).toBe(true)
  })
  it('returns true for { a: 1 }', () => {
    expect(is.plainObject({ a: 1 })).toBe(true)
  })
  it('returns true for a nested object', () => {
    expect(is.plainObject({ a: { b: 2 } })).toBe(true)
  })
  it('returns false for an empty array', () => {
    expect(is.plainObject([])).toBe(false)
  })
  it('returns false for a non-empty array', () => {
    expect(is.plainObject([1, 2])).toBe(false)
  })
  it('returns false for null', () => {
    expect(is.plainObject(null)).toBe(false)
  })
  it('returns false for undefined', () => {
    expect(is.plainObject(undefined)).toBe(false)
  })
  it('returns false for a string', () => {
    expect(is.plainObject('string')).toBe(false)
  })
  it('returns false for a number', () => {
    expect(is.plainObject(1)).toBe(false)
  })
  it('returns false for a boolean', () => {
    expect(is.plainObject(true)).toBe(false)
  })
  it('returns false for a function', () => {
    expect(is.plainObject(() => {})).toBe(false)
  })
  it('returns false for a Date instance', () => {
    expect(is.plainObject(new Date())).toBe(false)
  })
  it('returns false for a Map', () => {
    expect(is.plainObject(new Map())).toBe(false)
  })
  it('returns false for a Set', () => {
    expect(is.plainObject(new Set())).toBe(false)
  })
  it('returns false for Object.create(null)', () => {
    expect(is.plainObject(Object.create(null))).toBe(false)
  })
})

describe('is.classInstance', () => {
  class Foo {}
  it('returns true for an instance of a class', () => {
    expect(is.classInstance(new Foo())).toBe(true)
  })
  it('returns true for an instance of a subclass', () => {
    class Bar extends Foo {}
    expect(is.classInstance(new Bar())).toBe(true)
  })
  it('returns true for an instance created by a constructor function', () => {
    function Baz () { this.a = 1 }
    expect(is.classInstance(new Baz())).toBe(true)
  })
  it('returns false for plain objects', () => {
    expect(is.classInstance({})).toBe(false)
    expect(is.classInstance({ a: 1 })).toBe(false)
  })
  it('returns false for built-in objects', () => {
    expect(is.classInstance([])).toBe(false)
    expect(is.classInstance(new Date())).toBe(false)
    expect(is.classInstance(new Map())).toBe(false)
    expect(is.classInstance(new Set())).toBe(false)
    expect(is.classInstance(/a/)).toBe(false)
    expect(is.classInstance(new Error('a'))).toBe(false)
    expect(is.classInstance(Promise.resolve())).toBe(false)
  })
  it('returns false for an instance of a class extending a built-in', () => {
    class MyMap extends Map {}
    expect(is.classInstance(new MyMap())).toBe(false)
  })
  it('returns false for functions and classes', () => {
    expect(is.classInstance(() => {})).toBe(false)
    expect(is.classInstance(Foo)).toBe(false)
  })
  it('returns false for primitives, null and undefined', () => {
    expect(is.classInstance('a')).toBe(false)
    expect(is.classInstance(1)).toBe(false)
    expect(is.classInstance(null)).toBe(false)
    expect(is.classInstance(undefined)).toBe(false)
  })
})

describe('is.instanceOf', () => {
  class Foo {}
  class Bar extends Foo {}
  it('returns true for an instance of the class', () => {
    expect(is.instanceOf(new Foo(), Foo)).toBe(true)
  })
  it('returns true for an instance of a subclass', () => {
    expect(is.instanceOf(new Bar(), Foo)).toBe(true)
  })
  it('returns true for built-in classes', () => {
    expect(is.instanceOf(new Date(), Date)).toBe(true)
    expect(is.instanceOf([], Array)).toBe(true)
  })
  it('returns false for an instance of another class', () => {
    expect(is.instanceOf(new Foo(), Bar)).toBe(false)
    expect(is.instanceOf({}, Foo)).toBe(false)
  })
  it('returns false for primitives, null and undefined', () => {
    expect(is.instanceOf('a', String)).toBe(false)
    expect(is.instanceOf(null, Foo)).toBe(false)
    expect(is.instanceOf(undefined, Foo)).toBe(false)
  })
  it('throws if constructor is not a function', () => {
    expect(() => is.instanceOf(new Foo(), null)).toThrow()
    expect(() => is.instanceOf(new Foo(), {})).toThrow()
    expect(() => is.instanceOf(new Foo(), 'Foo')).toThrow()
  })
})

describe('is.emptyObject', () => {
  it('returns true for {}', () => {
    expect(is.emptyObject({})).toBe(true)
  })
  it('returns false for { a: 1 }', () => {
    expect(is.emptyObject({ a: 1 })).toBe(false)
  })
  it('returns false for null', () => {
    expect(is.emptyObject(null)).toBe(false)
  })
  it('returns false for undefined', () => {
    expect(is.emptyObject(undefined)).toBe(false)
  })
  it('returns false for an empty array', () => {
    expect(is.emptyObject([])).toBe(false)
  })
  it('returns false for an empty string', () => {
    expect(is.emptyObject('')).toBe(false)
  })
  it('returns false for a Date instance', () => {
    expect(is.emptyObject(new Date())).toBe(false)
  })
  it('returns false for Object.create(null)', () => {
    expect(is.emptyObject(Object.create(null))).toBe(false)
  })
})

describe('is.nonEmptyObject', () => {
  it('returns true for { a: 1 }', () => {
    expect(is.nonEmptyObject({ a: 1 })).toBe(true)
  })
  it('returns true for a deeply nested object', () => {
    expect(is.nonEmptyObject({ a: { b: 2 } })).toBe(true)
  })
  it('returns false for {}', () => {
    expect(is.nonEmptyObject({})).toBe(false)
  })
  it('returns false for null', () => {
    expect(is.nonEmptyObject(null)).toBe(false)
  })
  it('returns false for undefined', () => {
    expect(is.nonEmptyObject(undefined)).toBe(false)
  })
  it('returns false for a non-empty array', () => {
    expect(is.nonEmptyObject([1])).toBe(false)
  })
  it('returns false for a string', () => {
    expect(is.nonEmptyObject('hello')).toBe(false)
  })
  it('returns false for a Date instance', () => {
    expect(is.nonEmptyObject(new Date())).toBe(false)
  })
  it('returns false for Object.create(null)', () => {
    expect(is.nonEmptyObject(Object.create(null))).toBe(false)
  })
})
