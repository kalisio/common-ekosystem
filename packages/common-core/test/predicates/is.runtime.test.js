import { runInNewContext } from 'node:vm'
import { is } from '../../src/predicates/index.js'

describe('is.date', () => {
  it('returns true for a valid Date', () => {
    expect(is.date(new Date())).toBe(true)
  })
  it('returns true for a Date created from a valid timestamp', () => {
    expect(is.date(new Date(0))).toBe(true)
  })
  it('returns true for a Date created from a valid date string', () => {
    expect(is.date(new Date('2026-01-01'))).toBe(true)
  })
  it('returns false for an invalid Date', () => {
    expect(is.date(new Date('invalid'))).toBe(false)
  })
  it('returns false for a timestamp', () => {
    expect(is.date(Date.now())).toBe(false)
  })
  it('returns false for a date string', () => {
    expect(is.date('2026-01-01')).toBe(false)
  })
  it('returns false for null', () => {
    expect(is.date(null)).toBe(false)
  })
  it('returns false for undefined', () => {
    expect(is.date(undefined)).toBe(false)
  })
})

describe('is.function', () => {
  it('returns true for an arrow function', () => {
    expect(is.function(() => {})).toBe(true)
  })
  it('returns true for a named function', () => {
    expect(is.function(function foo () {})).toBe(true)
  })
  it('returns true for an anonymous function', () => {
    expect(is.function(function () {})).toBe(true)
  })
  it('returns true for an async function', () => {
    expect(is.function(async () => {})).toBe(true)
  })
  it('returns true for a generator function', () => {
    expect(is.function(function * () {})).toBe(true)
  })
  it('returns true for a class constructor', () => {
    expect(is.function(class Foo {})).toBe(true)
  })
  it('returns false for an object', () => {
    expect(is.function({})).toBe(false)
  })
  it('returns false for null', () => {
    expect(is.function(null)).toBe(false)
  })
  it('returns false for undefined', () => {
    expect(is.function(undefined)).toBe(false)
  })
  it('returns false for a string', () => {
    expect(is.function('() => {}')).toBe(false)
  })
})

describe('is.promise', () => {
  it('returns false for values that are not Promise instances', () => {
    const sync = vi.fn(() => 1)
    const asyncFunction = vi.fn(async () => 1)
    const then = vi.fn()
    for (const value of [undefined, null, false, 0, 1n, '', Symbol('value'), {}, { then: true }, { then }, sync, asyncFunction]) {
      expect(is.promise(value)).toBe(false)
    }
    expect(sync).not.toHaveBeenCalled()
    expect(asyncFunction).not.toHaveBeenCalled()
    expect(then).not.toHaveBeenCalled()
  })

  it('recognizes pending, fulfilled and rejected promises', async () => {
    const pending = new Promise(() => {})
    const rejected = Promise.reject(new Error('failure'))
    expect(is.promise(pending)).toBe(true)
    expect(is.promise(Promise.resolve(1))).toBe(true)
    expect(is.promise(rejected)).toBe(true)
    await expect(rejected).rejects.toThrow('failure')
  })

  it('distinguishes a promise from another realm from a local promise', () => {
    const value = runInNewContext('Promise.resolve(1)')
    expect(is.promise(value)).toBe(false)
    expect(is.thenable(value)).toBe(true)
  })
})

describe('is.thenable', () => {
  it('returns false for values without a callable then property', () => {
    const sync = vi.fn(() => 1)
    const asyncFunction = vi.fn(async () => 1)
    for (const value of [undefined, null, false, 0, 1n, '', Symbol('value'), {}, { then: true }, sync, asyncFunction]) {
      expect(is.thenable(value)).toBe(false)
    }
    expect(sync).not.toHaveBeenCalled()
    expect(asyncFunction).not.toHaveBeenCalled()
  })

  it('recognizes pending, fulfilled and rejected promises', async () => {
    expect(is.thenable(new Promise(() => {}))).toBe(true)
    const rejected = Promise.reject(new Error('failure'))
    expect(is.thenable(Promise.resolve(1))).toBe(true)
    expect(is.thenable(rejected)).toBe(true)
    await expect(rejected).rejects.toThrow('failure')
  })

  it('recognizes a callable then property without invoking it', () => {
    const then = vi.fn()
    expect(is.thenable({ then })).toBe(true)
    expect(is.thenable(Object.create({ then }))).toBe(true)
    expect(then).not.toHaveBeenCalled()
  })
})

describe('is.abortSignal', () => {
  it('returns true for an AbortSignal', () => {
    const controller = new AbortController()
    expect(is.abortSignal(controller.signal)).toBe(true)
  })
  it('returns true for an aborted AbortSignal', () => {
    const controller = new AbortController()
    controller.abort()
    expect(is.abortSignal(controller.signal)).toBe(true)
  })
  it('returns false for an AbortController', () => {
    expect(is.abortSignal(new AbortController())).toBe(false)
  })
  it('returns false for an object', () => {
    expect(is.abortSignal({})).toBe(false)
  })
  it('returns false for null', () => {
    expect(is.abortSignal(null)).toBe(false)
  })
  it('returns false for undefined', () => {
    expect(is.abortSignal(undefined)).toBe(false)
  })
})
