import { object } from '../../src/utilities/index.js'
import { AssertionError } from '../../src/predicates/index.js'

describe('object.clone', () => {
  it('should throw if obj is undefined', () => {
    expect(() => object.clone(undefined)).toThrow('obj must be defined')
  })
  it('should throw if obj is null', () => {
    expect(() => object.clone(null)).toThrow('obj must be defined')
  })
  it('should throw if options do not conform to schema', () => {
    expect(() => object.clone({ a: 1 }, { plain: 'yes' })).toThrow()
  })
  it('ignores __proto__ keys', () => {
    const source = JSON.parse('{"id":"a","__proto__":{"polluted":true},"nested":[{"__proto__":{"polluted":true}}]}')
    const clone = object.clone(source)
    expect(clone.id).toBe('a')
    expect(Object.hasOwn(clone, '__proto__')).toBe(false)
    expect(Object.hasOwn(clone.nested[0], '__proto__')).toBe(false)
    expect(Object.getPrototypeOf(clone)).toBe(Object.prototype)
  })
  it('should return a deep clone', () => {
    const original = { a: 1, b: { c: 2 } }
    const cloned = object.clone(original)
    expect(cloned).toEqual(original)
    expect(cloned).not.toBe(original)
    expect(cloned.b).not.toBe(original.b)
  })
  it('should clone arrays', () => {
    const original = [1, 2, [3, 4]]
    const cloned = object.clone(original)
    expect(cloned).toEqual(original)
    expect(cloned).not.toBe(original)
  })
  it('should not share references', () => {
    const original = { a: { b: 1 } }
    const cloned = object.clone(original)
    cloned.a.b = 99
    expect(original.a.b).toBe(1)
  })
  it('should keep functions by reference', () => {
    const fn = () => 42
    const original = { a: { fn }, list: [fn] }
    const cloned = object.clone(original)
    expect(cloned.a.fn).toBe(fn)
    expect(cloned.list[0]).toBe(fn)
    expect(cloned.a).not.toBe(original.a)
    expect(cloned.list).not.toBe(original.list)
  })
  it('should clone dates, regular expressions, maps and sets', () => {
    const fn = () => 42
    const original = {
      date: new Date(0),
      regexp: /a/gi,
      map: new Map([['a', { b: 1 }], ['fn', fn]]),
      set: new Set([{ a: 1 }])
    }
    const cloned = object.clone(original)
    expect(cloned).toEqual(original)
    expect(cloned.date).not.toBe(original.date)
    expect(cloned.regexp).not.toBe(original.regexp)
    expect(cloned.map).not.toBe(original.map)
    expect(cloned.map.get('a')).not.toBe(original.map.get('a'))
    expect(cloned.map.get('fn')).toBe(fn)
    expect(cloned.set).not.toBe(original.set)
    expect([...cloned.set][0]).not.toBe([...original.set][0])
  })
  it('should clone symbol keys', () => {
    const key = Symbol('key')
    const hidden = Symbol('hidden')
    const original = { a: 1, [key]: { b: 1 } }
    Object.defineProperty(original, hidden, { value: 1, enumerable: false })
    const cloned = object.clone(original)
    expect(Reflect.ownKeys(cloned)).toEqual(['a', key])
    expect(cloned[key]).toEqual({ b: 1 })
    expect(cloned[key]).not.toBe(original[key])
  })
  it('should clone binary data', () => {
    const buffer = new Uint8Array([1, 2, 3, 4, 5, 6, 7, 8]).buffer
    const original = {
      buffer,
      bytes: new Uint8Array([1, 2, 3]),
      floats: new Float32Array([1.5, 2.5]),
      partial: new Uint16Array(buffer, 2, 2),
      view: new DataView(buffer, 4, 2),
      nodeBuffer: Buffer.from([1, 2, 3])
    }
    const cloned = object.clone(original)
    expect(cloned).toEqual(original)
    expect(cloned.buffer).not.toBe(buffer)
    expect(cloned.bytes).toBeInstanceOf(Uint8Array)
    expect(cloned.floats).toBeInstanceOf(Float32Array)
    expect(cloned.partial).toHaveLength(2)
    expect(cloned.view.byteLength).toBe(2)
    expect(cloned.view.getUint8(0)).toBe(5)
    expect(Buffer.isBuffer(cloned.nodeBuffer)).toBe(true)
    // the clones do not share their memory with the original
    cloned.bytes[0] = 99
    cloned.partial[0] = 99
    cloned.view.setUint8(0, 99)
    cloned.nodeBuffer[0] = 99
    new Uint8Array(cloned.buffer)[0] = 99
    expect(original.bytes[0]).toBe(1)
    expect(original.nodeBuffer[0]).toBe(1)
    expect(Array.from(new Uint8Array(buffer))).toEqual([1, 2, 3, 4, 5, 6, 7, 8])
  })

  describe('class instances', () => {
    class Foo {
      constructor () { this.a = { b: 1 } }
      get () { return this.a.b }
    }
    it('should clone class instances with their prototype', () => {
      const foo = new Foo()
      const cloned = object.clone({ foo, list: [foo] })
      expect(cloned.foo).not.toBe(foo)
      expect(cloned.foo).toBeInstanceOf(Foo)
      expect(cloned.foo.a).not.toBe(foo.a)
      expect(cloned.list[0]).toBeInstanceOf(Foo)
      cloned.foo.a.b = 99
      expect(cloned.foo.get()).toBe(99)
      expect(foo.get()).toBe(1)
    })
    it('should clone the symbol keys of class instances', () => {
      const key = Symbol('key')
      const foo = new Foo()
      foo[key] = { b: 1 }
      const cloned = object.clone(foo)
      expect(cloned[key]).toEqual({ b: 1 })
      expect(cloned[key]).not.toBe(foo[key])
    })
    it('should clone a class instance given as root value', () => {
      const foo = new Foo()
      const cloned = object.clone(foo)
      expect(cloned).not.toBe(foo)
      expect(cloned).toBeInstanceOf(Foo)
      expect(cloned).toEqual(foo)
    })
    it('should keep functions and other objects by reference', () => {
      const fn = () => 42
      const weakMap = new WeakMap()
      const promise = Promise.resolve()
      const cloned = object.clone({ fn, weakMap, promise })
      expect(cloned.fn).toBe(fn)
      expect(cloned.weakMap).toBe(weakMap)
      expect(cloned.promise).toBe(promise)
    })
    it('should keep class instances by reference when plain is true', () => {
      const foo = new Foo()
      const cloned = object.clone({ foo, list: [foo] }, { plain: true })
      expect(cloned.foo).toBe(foo)
      expect(cloned.list[0]).toBe(foo)
    })
  })
})

describe('object.defaults', () => {
  it('returns the fallback values when value is omitted', () => {
    expect(object.defaults({ interval: 1000 })).toEqual({ interval: 1000 })
  })
  it('overrides fallback values with provided ones', () => {
    expect(object.defaults({ interval: 1000 }, { interval: 500 })).toEqual({ interval: 500 })
  })
  it('falls back when a provided key is undefined', () => {
    expect(object.defaults({ interval: 1000 }, { interval: undefined })).toEqual({ interval: 1000 })
  })
  it('keeps null as an explicit value', () => {
    expect(object.defaults({ timeout: 1000 }, { timeout: null })).toEqual({ timeout: null })
  })
  it('keeps other falsy values', () => {
    expect(object.defaults({ count: 1, enabled: true, label: 'a' }, { count: 0, enabled: false, label: '' })).toEqual({ count: 0, enabled: false, label: '' })
  })
  it('adds keys absent from the fallback', () => {
    expect(object.defaults({ interval: 1000 }, { signal: 'x' })).toEqual({ interval: 1000, signal: 'x' })
  })
  it('returns a new object even when no defaults are applied', () => {
    const value = { interval: 500 }
    const result = object.defaults({}, value)
    expect(result).toEqual(value)
    expect(result).not.toBe(value)
  })
  it('fills nested plain objects recursively', () => {
    expect(object.defaults({ retry: { count: 3, delay: 100 } }, { retry: { count: 5 } })).toEqual({ retry: { count: 5, delay: 100 } })
  })
  it('fills a nested object when its value is undefined', () => {
    const fallback = { retry: { count: 3, delay: 100 } }
    expect(object.defaults(fallback, { retry: undefined })).toEqual(fallback)
  })
  it('replaces a whole nested group with null', () => {
    expect(object.defaults({ retry: { count: 3, delay: 100 } }, { retry: null })).toEqual({ retry: null })
  })
  it('replaces arrays instead of merging them', () => {
    expect(object.defaults({ items: [1, 2] }, { items: [3] })).toEqual({ items: [3] })
  })
  it('replaces class instances instead of merging them', () => {
    const date = new Date(0)
    expect(object.defaults({ at: new Date(1) }, { at: date }).at).toBe(date)
  })
  it('does not mutate the fallback', () => {
    const fallback = { interval: 1000, retry: { count: 3 } }
    object.defaults(fallback, { interval: 500, retry: { count: 5 } })
    expect(fallback).toEqual({ interval: 1000, retry: { count: 3 } })
  })
  it('does not mutate provided values', () => {
    const value = { retry: { count: 5 } }
    object.defaults({ retry: { count: 3, delay: 100 } }, value)
    expect(value).toEqual({ retry: { count: 5 } })
  })
  it('does not share nested objects with the fallback', () => {
    const fallback = { retry: { count: 3 } }
    const result = object.defaults(fallback)
    result.retry.count = 5
    expect(fallback.retry.count).toBe(3)
  })
  it('does not share arrays with the fallback', () => {
    const fallback = { items: [1, 2] }
    const result = object.defaults(fallback)
    result.items.push(3)
    expect(fallback.items).toEqual([1, 2])
  })
  it('does not share deeply nested fallback objects', () => {
    const fallback = { retry: { policy: { delays: [100, 200] } } }
    const result = object.defaults(fallback)
    result.retry.policy.delays.push(300)
    expect(fallback.retry.policy.delays).toEqual([100, 200])
  })
  it('keeps the references of provided values', () => {
    const { signal } = new AbortController()
    expect(object.defaults({ interval: 1000 }, { signal }).signal).toBe(signal)
  })
  it('preserves references of provided nested arrays', () => {
    const items = [3, 4]
    const result = object.defaults({ items: [1, 2] }, { items })
    expect(result.items).toBe(items)
  })
  it('reconstructs provided nested plain objects while filling defaults', () => {
    const retry = { count: 5 }
    const result = object.defaults({ retry: { count: 3, delay: 100 } }, { retry })
    expect(result.retry).not.toBe(retry)
    expect(result.retry).toEqual({ count: 5, delay: 100 })
  })
  it('throws when fallback is not an object', () => {
    expect(() => object.defaults(null, {})).toThrow('fallback must be an object')
  })
  it('throws when value is not an object', () => {
    expect(() => object.defaults({ interval: 1000 }, null)).toThrow('value must be an object')
  })
})

describe('object.replace', () => {
  it('rejects invalid arguments', () => {
    expect(() => object.replace(null, {})).toThrow('target must be an object')
    expect(() => object.replace({}, null)).toThrow('source must be an object')
  })
  it('replaces the content in place', () => {
    const target = { visible: true, header: { title: 'old' } }
    expect(object.replace(target, { content: [] })).toBe(target)
    expect(target).toEqual({ content: [] })
  })
  it('does not merge nested objects', () => {
    const target = { header: { title: 'old', visible: true } }
    object.replace(target, { header: { title: 'new' } })
    expect(target.header).toEqual({ title: 'new' })
  })
  it('clones assigned values', () => {
    const source = { header: { visible: true }, content: [{ id: 'next' }] }
    const target = {}
    object.replace(target, source)
    expect(target).toEqual(source)
    expect(target.header).not.toBe(source.header)
    expect(target.content).not.toBe(source.content)
    expect(target.content[0]).not.toBe(source.content[0])
  })
  it('preserves function references', () => {
    const callback = () => true
    const target = {}
    object.replace(target, { callback })
    expect(target.callback).toBe(callback)
  })
  it('keeps undefined values as own properties', () => {
    const target = { other: true }
    object.replace(target, { value: undefined })
    expect(Object.hasOwn(target, 'value')).toBe(true)
    expect(Object.hasOwn(target, 'other')).toBe(false)
  })
  it('replaces symbol keys', () => {
    const oldKey = Symbol('old')
    const newKey = Symbol('new')
    const target = { [oldKey]: true }
    object.replace(target, { [newKey]: true })
    expect(Object.hasOwn(target, oldKey)).toBe(false)
    expect(target[newKey]).toBe(true)
  })
  it('supports reactive-like proxies', () => {
    const changes = []
    const target = new Proxy({ a: 1, b: 2 }, {
      set (obj, key, value) {
        changes.push(['set', key, value])
        return Reflect.set(obj, key, value)
      },
      deleteProperty (obj, key) {
        changes.push(['delete', key])
        return Reflect.deleteProperty(obj, key)
      }
    })
    object.replace(target, { b: 3, c: 4 })
    expect(changes).toEqual([['delete', 'a'], ['delete', 'b'], ['set', 'b', 3], ['set', 'c', 4]])
    expect({ ...target }).toEqual({ b: 3, c: 4 })
  })
  it('ignores __proto__ keys', () => {
    const target = { visible: false }
    const source = JSON.parse('{"visible":true,"__proto__":{"polluted":true},"header":{"__proto__":{"polluted":true}}}')
    object.replace(target, source)
    expect(target.visible).toBe(true)
    expect(Object.getPrototypeOf(target)).toBe(Object.prototype)
    expect(Object.hasOwn(target.header, '__proto__')).toBe(false)
    expect(target.polluted).toBeUndefined()
    expect({}.polluted).toBeUndefined()
  })
  it('returns the target untouched when source and target are identical', () => {
    const target = { visible: true }
    expect(object.replace(target, target)).toBe(target)
    expect(target).toEqual({ visible: true })
  })
})

describe('object.merge', () => {
  it('rejects invalid arguments', () => {
    expect(() => object.merge(null, {})).toThrow('target must be an object')
    expect(() => object.merge({}, null)).toThrow('source must be an object')
  })
  it('merges nested objects in place', () => {
    const target = { header: { visible: true, props: { elevated: true, bordered: false } } }
    const header = target.header
    const props = target.header.props
    expect(object.merge(target, { header: { props: { bordered: true } } })).toBe(target)
    expect(target.header).toBe(header)
    expect(target.header.props).toBe(props)
    expect(target).toEqual({ header: { visible: true, props: { elevated: true, bordered: true } } })
  })
  it('replaces arrays and clones assigned values', () => {
    const source = { content: [{ id: 'next' }], header: { visible: true } }
    const target = { content: [{ id: 'old' }] }
    object.merge(target, source)
    expect(target.content).toEqual([{ id: 'next' }])
    expect(target.content).not.toBe(source.content)
    expect(target.content[0]).not.toBe(source.content[0])
    expect(target.header).not.toBe(source.header)
  })
  it('distinguishes missing properties from undefined values', () => {
    const target = {}
    object.merge(target, { value: undefined })
    expect(Object.hasOwn(target, 'value')).toBe(true)
    expect(target.value).toBeUndefined()
  })
  it('preserves function references', () => {
    const callback = () => true
    const target = {}
    object.merge(target, { callback })
    expect(target.callback).toBe(callback)
  })
  it('supports symbol keys', () => {
    const key = Symbol('state')
    const target = { [key]: { visible: true } }
    const state = target[key]
    object.merge(target, { [key]: { visible: false } })
    expect(target[key]).toBe(state)
    expect(state.visible).toBe(false)
  })
  it('supports reactive-like proxies', () => {
    const changes = []
    const header = new Proxy({ visible: true }, {
      set (target, key, value) {
        changes.push([key, value])
        return Reflect.set(target, key, value)
      }
    })
    const target = { header }
    object.merge(target, { header: { visible: false } })
    expect(target.header).toBe(header)
    expect(changes).toEqual([['visible', false]])
  })
  it('ignores __proto__ keys and applies the rest', () => {
    const target = { visible: true, header: { visible: true } }
    const source = JSON.parse('{"visible":false,"__proto__":{"polluted":true},"header":{"__proto__":{"polluted":true},"visible":false}}')
    expect(object.merge(target, source)).toBe(target)
    expect(target.visible).toBe(false)
    expect(target.header.visible).toBe(false)
    expect(Object.getPrototypeOf(target)).toBe(Object.prototype)
    expect(Object.getPrototypeOf(target.header)).toBe(Object.prototype)
    expect(target.polluted).toBeUndefined()
    expect({}.polluted).toBeUndefined()
  })
  it('ignores __proto__ keys inside cloned values', () => {
    const source = JSON.parse('{"header":{"__proto__":{"polluted":true}},"content":[{"__proto__":{"polluted":true},"id":"a"}]}')
    const target = {}
    object.merge(target, source)
    expect(Object.hasOwn(target.header, '__proto__')).toBe(false)
    expect(Object.hasOwn(target.content[0], '__proto__')).toBe(false)
    expect(target.content[0].id).toBe('a')
    expect({}.polluted).toBeUndefined()
  })
  it('accepts constructor and prototype as regular keys', () => {
    const target = {}
    object.merge(target, { constructor: 'a', prototype: 'b' })
    expect(target.constructor).toBe('a')
    expect(target.prototype).toBe('b')
    expect(Object.getPrototypeOf(target)).toBe(Object.prototype)
  })
  it('writes values equal to inherited properties as own properties', () => {
    const target = {}
    object.merge(target, { toString: Object.prototype.toString })
    expect(Object.hasOwn(target, 'toString')).toBe(true)
  })
  it('returns the target when source and target are identical', () => {
    const target = { visible: true }
    expect(object.merge(target, target)).toBe(target)
    expect(target).toEqual({ visible: true })
  })
})

describe('object.normalize', () => {
  it('should throw if obj is undefined', () => {
    expect(() => object.normalize(undefined)).toThrow('obj must be an array or a plain object')
  })
  it('should throw if obj is null', () => {
    expect(() => object.normalize(null)).toThrow('obj must be an array or a plain object')
  })
  it('should throw if obj is a primitive', () => {
    expect(() => object.normalize('hello')).toThrow('obj must be an array or a plain object')
    expect(() => object.normalize(42)).toThrow('obj must be an array or a plain object')
  })
  it('should throw if options do not conform to schema', () => {
    expect(() => object.normalize({ a: 1 }, { ignoreCase: 'yes' })).toThrow()
    expect(() => object.normalize({ a: 1 }, { locale: 42 })).toThrow()
    expect(() => object.normalize({ a: 1 }, { ignoredKeys: 'a' })).toThrow()
  })
  it('should not mutate the original object', () => {
    const original = { c: 3, a: 1, b: 2 }
    const snapshot = { ...original }
    object.normalize(original)
    expect(original).toEqual(snapshot)
  })

  describe('plain objects', () => {
    it('should sort keys alphabetically', () => {
      const result = object.normalize({ c: 3, a: 1, b: 2 })
      expect(Object.keys(result)).toEqual(['a', 'b', 'c'])
    })
    it('should sort keys of nested objects', () => {
      const result = object.normalize({ b: { d: 4, c: 3 }, a: 1 })
      expect(Object.keys(result.b)).toEqual(['c', 'd'])
    })
    it('should filter ignored keys', () => {
      const result = object.normalize(
        { a: 1, b: 2, c: 3 },
        { ignoredKeys: ['b'] }
      )
      expect(result).not.toHaveProperty('b')
      expect(result).toHaveProperty('a')
      expect(result).toHaveProperty('c')
    })
    it('should filter ignored keys recursively', () => {
      const result = object.normalize(
        { a: { b: 1, c: 2 } },
        { ignoredKeys: ['b'] }
      )
      expect(result.a).not.toHaveProperty('b')
      expect(result.a).toHaveProperty('c')
    })
  })

  describe('arrays', () => {
    it('should sort a top-level array', () => {
      const result = object.normalize([3, 1, 2])
      expect(result).toEqual([1, 2, 3])
    })
    it('should sort array elements', () => {
      const result = object.normalize({ a: [3, 1, 2] })
      expect(result.a).toEqual([1, 2, 3])
    })
    it('should normalize array elements recursively', () => {
      const result = object.normalize({
        a: [{ b: 2, a: 1 }, { d: 4, c: 3 }]
      })
      expect(Object.keys(result.a[0])).toEqual(['a', 'b'])
      expect(Object.keys(result.a[1])).toEqual(['c', 'd'])
    })
    it('should push undefined values to the end without invoking the comparator', () => {
      // Array.prototype.sort() special-cases undefined elements per spec: they are
      // always moved to the end and never passed to the comparator function, so
      // JSON.stringify(undefined) never reaches string.compare.
      const result = object.normalize({ a: [3, undefined, 1] })
      expect(result.a).toEqual([1, 3, undefined])
    })
  })

  describe('strings', () => {
    it('should normalize strings with ignoreCase', () => {
      const result = object.normalize({ a: 'Hello' }, { ignoreCase: true })
      expect(result.a).toBe('hello')
    })
    it('should normalize strings with ignoreDiacritics', () => {
      const result = object.normalize({ a: 'éàü' }, { ignoreDiacritics: true })
      expect(result.a).toBe('eau')
    })
    it('should normalize strings with ignoreSpaces', () => {
      const result = object.normalize({ a: 'hello   world' }, { ignoreSpaces: true })
      expect(result.a).toBe('hello world')
    })
    it('should normalize strings recursively inside nested objects', () => {
      const result = object.normalize({ a: { b: 'Héllo' } }, { ignoreCase: true, ignoreDiacritics: true })
      expect(result.a.b).toBe('hello')
    })
    it('should normalize strings inside arrays', () => {
      const result = object.normalize({ a: ['Héllo', 'Wörld'] }, { ignoreDiacritics: true, ignoreCase: true })
      expect(result.a).toContain('hello')
      expect(result.a).toContain('world')
    })
  })

  describe('primitives', () => {
    it('should return numbers as-is', () => {
      expect(object.normalize({ a: 42 }).a).toBe(42)
    })
    it('should return booleans as-is', () => {
      expect(object.normalize({ a: false }).a).toBe(false)
    })
    it('should return nested null as-is', () => {
      expect(object.normalize({ a: null }).a).toBeNull()
    })
    it('should return nested undefined as-is', () => {
      expect(object.normalize({ a: undefined }).a).toBeUndefined()
    })
  })
})

describe('object.sort', () => {
  const items = [
    { id: 1, label: 'zèbre' },
    { id: 2, label: 'étoile' },
    { id: 3, label: 'abricot' }
  ]

  it('should sort an array of objects by a string property', () => {
    const result = object.sort(items, 'label')
    expect(result.map(i => i.id)).toEqual([3, 2, 1])
  })
  it('should not mutate the original array', () => {
    const snapshot = [...items]
    object.sort(items, 'label')
    expect(items).toEqual(snapshot)
  })
  it('should respect compare options (e.g. ignoreDiacritics: false)', () => {
    const result = object.sort(
      [{ label: 'ete' }, { label: 'été' }],
      'label',
      { ignoreDiacritics: false }
    )
    expect(result.map(i => i.label)).toEqual(['ete', 'été'])
  })
  it('should respect the locale option', () => {
    const result = object.sort(items, 'label', { locale: 'fr-FR' })
    expect(result.map(i => i.id)).toEqual([3, 2, 1])
  })
  it('should throw if arr is not an array', () => {
    expect(() => object.sort('not an array', 'label')).toThrow('arr must be an array')
    expect(() => object.sort({ a: 1 }, 'label')).toThrow('arr must be an array')
  })
  it('should throw if property is not a string', () => {
    expect(() => object.sort(items, 42)).toThrow('property must be a string')
  })
  it('should throw if options do not conform to schema', () => {
    expect(() => object.sort(items, 'label', { locale: 42 })).toThrow()
    expect(() => object.sort(items, 'label', { ignoreCase: 'yes' })).toThrow()
  })
})

describe('object.reorder', () => {
  const dict = { z: { label: 'zèbre' }, e: { label: 'étoile' }, a: { label: 'abricot' } }

  it('should reorder a dictionary of objects by a string property, preserving keys', () => {
    const result = object.reorder(dict, 'label')
    expect(Object.keys(result)).toEqual(['a', 'e', 'z'])
  })
  it('should not mutate the original dictionary', () => {
    const snapshot = { ...dict }
    object.reorder(dict, 'label')
    expect(dict).toEqual(snapshot)
  })
  it('should keep each value attached to its original key', () => {
    const result = object.reorder(dict, 'label')
    expect(result.a).toEqual({ label: 'abricot' })
    expect(result.z).toEqual({ label: 'zèbre' })
  })
  it('should respect compare options (e.g. ignoreDiacritics: false)', () => {
    const result = object.reorder(
      { x: { label: 'ete' }, y: { label: 'été' } },
      'label',
      { ignoreDiacritics: false }
    )
    expect(Object.values(result).map(v => v.label)).toEqual(['ete', 'été'])
  })
  it('should respect the locale option', () => {
    const result = object.reorder(dict, 'label', { locale: 'fr-FR' })
    expect(Object.keys(result)).toEqual(['a', 'e', 'z'])
  })
  it('should throw if obj is not a plain object', () => {
    expect(() => object.reorder([1, 2], 'label')).toThrow('obj must be a plain object')
    expect(() => object.reorder('not an object', 'label')).toThrow('obj must be a plain object')
  })
  it('should throw if property is not a string', () => {
    expect(() => object.reorder(dict, 42)).toThrow('property must be a string')
  })
  it('should throw if options do not conform to schema', () => {
    expect(() => object.reorder(dict, 'label', { locale: 42 })).toThrow()
    expect(() => object.reorder(dict, 'label', { ignoreCase: 'yes' })).toThrow()
  })
})

describe('lookup', () => {
  const value = {
    foo: {
      bar: 42,
      falsy: false,
      zero: 0,
      nil: null
    },
    items: [
      { name: 'first' },
      { name: 'second' }
    ]
  }
  it('returns a top-level value', () => {
    expect(object.lookup(value, 'foo')).toEqual(value.foo)
  })
  it('returns a nested value', () => {
    expect(object.lookup(value, 'foo.bar')).toBe(42)
  })
  it('traverses arrays', () => {
    expect(object.lookup(value, 'items.0.name')).toBe('first')
    expect(object.lookup(value, 'items.1.name')).toBe('second')
  })
  it('preserves falsy values', () => {
    expect(object.lookup(value, 'foo.falsy')).toBe(false)
    expect(object.lookup(value, 'foo.zero')).toBe(0)
    expect(object.lookup(value, 'foo.nil')).toBe(null)
  })
  it('returns undefined when the path does not exist', () => {
    expect(object.lookup(value, 'foo.unknown')).toBeUndefined()
    expect(object.lookup(value, 'unknown.foo')).toBeUndefined()
  })
  it('accepts an array as root value', () => {
    expect(object.lookup([{ name: 'foo' }], '0.name')).toBe('foo')
  })
  it('throws when obj is undefined', () => {
    expect(() => object.lookup(undefined, 'foo')).toThrow()
  })
  it('throws when path is empty', () => {
    expect(() => object.lookup(value, '')).toThrow()
  })
})

// Wraps nested objects on access and records writes, as reactive proxies do
function observe (raw, changes, prefix = '') {
  return new Proxy(raw, {
    get (obj, key) {
      const value = Reflect.get(obj, key)
      return value !== null && typeof value === 'object' ? observe(value, changes, `${prefix}${String(key)}.`) : value
    },
    set (obj, key, value) {
      changes.push(['set', `${prefix}${String(key)}`])
      return Reflect.set(obj, key, value)
    },
    deleteProperty (obj, key) {
      changes.push(['delete', `${prefix}${String(key)}`])
      return Reflect.deleteProperty(obj, key)
    }
  })
}

class Point {
  constructor (x) { this.x = x }
}

// Temporarily defines inherited properties, as an extended or polluted environment would
function withPrototypeProperties (definitions, callback) {
  for (const [prototype, key, descriptor] of definitions) Object.defineProperty(prototype, key, { ...descriptor, configurable: true })
  try {
    return callback()
  } finally {
    for (const [prototype, key] of definitions) delete prototype[key]
  }
}

describe('object.get', () => {
  const source = {
    properties: { items: [{ name: 'first' }, { name: 'second' }], 'a.b': 1, falsy: false, zero: 0, nil: null, empty: '', none: undefined },
    point: new Point(1),
    date: new Date(0),
    text: 'text'
  }
  it('reads nested values with every path representation', () => {
    expect(object.get(source, 'properties.items[1].name')).toBe('second')
    expect(object.get(source, '/properties/items/1/name')).toBe('second')
    expect(object.get(source, ['properties', 'items', '1', 'name'])).toBe('second')
    expect(object.get(source, "properties['a.b']")).toBe(1)
  })
  it('returns the source for the root path', () => {
    expect(object.get(source, '')).toBe(source)
    expect(object.get(source, [])).toBe(source)
    expect(object.get(null, '')).toBeNull()
  })
  it('preserves falsy values', () => {
    expect(object.get(source, 'properties.falsy')).toBe(false)
    expect(object.get(source, 'properties.zero')).toBe(0)
    expect(object.get(source, 'properties.nil')).toBeNull()
    expect(object.get(source, 'properties.empty')).toBe('')
  })
  it('returns undefined for missing paths', () => {
    expect(object.get(source, 'properties.unknown')).toBeUndefined()
    expect(object.get(source, 'unknown.name')).toBeUndefined()
    expect(object.get(source, 'properties.nil.name')).toBeUndefined()
    expect(object.get(source, 'properties.items[2].name')).toBeUndefined()
    expect(object.get(undefined, 'name')).toBeUndefined()
  })
  it('only reads own properties', () => {
    expect(object.get(source, 'toString')).toBeUndefined()
    expect(object.get(source, '__proto__')).toBeUndefined()
    expect(object.get(source, 'constructor.prototype')).toBeUndefined()
    expect(object.get(source, 'properties.items.length')).toBeUndefined()
    expect(object.get(source, 'properties.items.map')).toBeUndefined()
  })
  it('reads array elements through canonical indices only', () => {
    // eslint-disable-next-line no-sparse-arrays
    const list = ['a', , 'c']
    expect(object.get(list, '0')).toBe('a')
    expect(object.get(list, '1')).toBeUndefined()
    expect(object.get(list, "['00']")).toBeUndefined()
  })
  it('does not traverse values that are not plain objects or arrays', () => {
    expect(object.get(source, 'point.x')).toBeUndefined()
    expect(object.get(source, 'date.getTime')).toBeUndefined()
    expect(object.get(source, 'text.length')).toBeUndefined()
    expect(object.get(source, 'point')).toBe(source.point)
  })
  it('checks missing keys through the source without reading them', () => {
    const traps = []
    const proxy = new Proxy({ name: 'Paris' }, {
      has (obj, key) {
        traps.push(['has', key])
        return Reflect.has(obj, key)
      },
      get (obj, key) {
        traps.push(['get', key])
        return Reflect.get(obj, key)
      }
    })
    object.get(proxy, 'missing')
    object.get(proxy, 'name')
    expect(traps).toEqual([['has', 'missing'], ['has', 'name'], ['get', 'name']])
  })
  it('does not invoke inherited getters', () => {
    const getter = vi.fn(() => 'inherited')
    const results = withPrototypeProperties([
      [Object.prototype, 'probe', { get: getter }],
      [Array.prototype, '5', { get: getter }]
    ], () => [object.get({}, 'probe'), object.get({ a: {} }, 'a.probe'), object.get(['a'], '5')])
    expect(results).toEqual([undefined, undefined, undefined])
    expect(getter).not.toHaveBeenCalled()
  })
  it('rejects malformed paths', () => {
    expect(() => object.get(source, 'properties..items')).toThrow(TypeError)
    expect(() => object.get(source, 1)).toThrow(AssertionError)
  })
})

describe('object.has', () => {
  const source = { a: { b: [1, undefined] }, none: undefined, nil: null, point: new Point(1) }
  it('checks nested paths with every path representation', () => {
    expect(object.has(source, 'a.b[1]')).toBe(true)
    expect(object.has(source, '/a/b/1')).toBe(true)
    expect(object.has(source, ['a', 'b', '1'])).toBe(true)
    expect(object.has(source, 'a.b[2]')).toBe(false)
  })
  it('considers the root path as existing', () => {
    expect(object.has(source, '')).toBe(true)
    expect(object.has(source, [])).toBe(true)
  })
  it('distinguishes missing properties from undefined values', () => {
    expect(object.has(source, 'none')).toBe(true)
    expect(object.has(source, 'missing')).toBe(false)
    // eslint-disable-next-line no-sparse-arrays
    expect(object.has([, undefined], '0')).toBe(false)
    // eslint-disable-next-line no-sparse-arrays
    expect(object.has([, undefined], '1')).toBe(true)
  })
  it('only considers own properties', () => {
    expect(object.has(source, 'toString')).toBe(false)
    expect(object.has(source, 'constructor')).toBe(false)
    expect(object.has(source, '__proto__')).toBe(false)
    expect(object.has(source, 'a.b.length')).toBe(false)
    expect(object.has(JSON.parse('{ "__proto__": 1 }'), '__proto__')).toBe(true)
  })
  it('does not traverse values that are not plain objects or arrays', () => {
    expect(object.has(source, 'nil.a')).toBe(false)
    expect(object.has(source, 'point.x')).toBe(false)
    expect(object.has(source, 'point')).toBe(true)
  })
  it('checks the last property without reading it', () => {
    const getter = vi.fn(() => ({ c: 1 }))
    const source = { a: Object.defineProperty({}, 'b', { get: getter, enumerable: true }) }
    expect(object.has(source, 'a.b')).toBe(true)
    expect(getter).not.toHaveBeenCalled()
    expect(object.has(source, 'a.b.c')).toBe(true)
    expect(getter).toHaveBeenCalledTimes(1)
  })
  it('checks keys through the source without reading them', () => {
    const traps = []
    const proxy = new Proxy({ name: 'Paris' }, {
      has (obj, key) {
        traps.push(['has', key])
        return Reflect.has(obj, key)
      },
      get (obj, key) {
        traps.push(['get', key])
        return Reflect.get(obj, key)
      }
    })
    expect(object.has(proxy, 'name')).toBe(true)
    expect(object.has(proxy, 'missing')).toBe(false)
    expect(traps).toEqual([['has', 'name'], ['has', 'missing']])
  })
  it('does not invoke inherited getters', () => {
    const getter = vi.fn()
    const result = withPrototypeProperties([[Object.prototype, 'probe', { get: getter }]], () => object.has({ a: {} }, 'a.probe'))
    expect(result).toBe(false)
    expect(getter).not.toHaveBeenCalled()
  })
  it('rejects malformed paths', () => {
    expect(() => object.has(source, 'a[')).toThrow(TypeError)
  })
})

describe('object.set', () => {
  it('sets nested values in place with every path representation', () => {
    const target = { properties: { items: [{ name: 'first' }] } }
    expect(object.set(target, 'properties.items[0].name', 'a')).toBe(target)
    object.set(target, '/properties/items/0/label', 'b')
    object.set(target, ['properties', 'a.b'], 'c')
    expect(target).toEqual({ properties: { items: [{ name: 'a', label: 'b' }], 'a.b': 'c' } })
  })
  it('creates missing intermediate objects and arrays', () => {
    expect(object.set({}, 'items[0].name', 'a')).toEqual({ items: [{ name: 'a' }] })
    expect(object.set({}, '/a/b', 1)).toEqual({ a: { b: 1 } })
    expect(object.set({}, "a['01']", 1)).toEqual({ a: { '01': 1 } })
    expect(object.set([], '0.0', 1)).toEqual([[1]])
  })
  it('replaces null and undefined intermediate values', () => {
    expect(object.set({ a: null }, 'a.b', 1)).toEqual({ a: { b: 1 } })
    expect(object.set({ a: undefined }, 'a[0]', 1)).toEqual({ a: [1] })
  })
  it('keeps existing intermediate containers', () => {
    const nested = { b: 1 }
    const target = { a: nested }
    object.set(target, 'a.c', 2)
    expect(target.a).toBe(nested)
    expect(nested).toEqual({ b: 1, c: 2 })
  })
  it('assigns undefined as a value', () => {
    const target = object.set({ a: 1 }, 'a', undefined)
    expect(Object.hasOwn(target, 'a')).toBe(true)
    expect(target.a).toBeUndefined()
  })
  it('sets array elements without shifting the others', () => {
    const target = { list: ['a', 'b'] }
    object.set(target, 'list[0]', 'c')
    object.set(target, 'list[3]', 'd')
    expect(target.list).toHaveLength(4)
    expect(target.list[0]).toBe('c')
    expect(Object.hasOwn(target.list, '2')).toBe(false)
  })
  it('rejects the root path', () => {
    expect(() => object.set({}, '', 1)).toThrow(new TypeError('Cannot replace the root value'))
    expect(() => object.set({}, [], 1)).toThrow(new TypeError('Cannot replace the root value'))
  })
  it.each([
    ['__proto__.polluted'],
    ['a.__proto__.polluted'],
    ['/__proto__'],
    [['a', '__proto__']]
  ])('rejects the unsafe path %j', path => {
    const target = {}
    expect(() => object.set(target, path, true)).toThrow('Unsafe property path')
    expect(target).toEqual({})
    expect({}.polluted).toBeUndefined()
  })
  it('does not reach prototypes through constructor', () => {
    const target = {}
    object.set(target, 'constructor.prototype.polluted', true)
    expect({}.polluted).toBeUndefined()
    expect(Object.hasOwn(Object.prototype, 'polluted')).toBe(false)
    expect(target).toEqual({ constructor: { prototype: { polluted: true } } })
  })
  it('creates own properties instead of invoking inherited setters', () => {
    const setter = vi.fn()
    const target = withPrototypeProperties([
      [Object.prototype, 'probe', { get: () => 'inherited', set: setter }],
      [Object.prototype, 'readonly', { value: 'inherited', writable: false }],
      [Array.prototype, '5', { get: () => 'inherited', set: setter }]
    ], () => {
      const target = { list: [] }
      object.set(target, 'probe', 1)
      object.set(target, 'readonly.nested', 2)
      object.set(target, 'list[5]', 3)
      return target
    })
    expect(setter).not.toHaveBeenCalled()
    expect(Object.keys(target)).toEqual(['list', 'probe', 'readonly'])
    expect(target.probe).toBe(1)
    expect(target.readonly).toEqual({ nested: 2 })
    expect(target.list).toHaveLength(6)
    expect(Object.hasOwn(target.list, '5') && target.list[5]).toBe(3)
  })
  it('assigns inherited writable names as own properties', () => {
    const target = object.set({}, 'toString', 'text')
    expect(Object.hasOwn(target, 'toString')).toBe(true)
    expect(target.toString).toBe('text')
  })
  it('rejects array properties that are not indices', () => {
    const target = { list: [1] }
    expect(() => object.set(target, 'list.length', 0)).toThrow(new TypeError('Cannot set /list/length: length is not an array index'))
    expect(() => object.set(target, "list['01']", 0)).toThrow(TypeError)
    expect(() => object.set(target, 'list.foo.bar', 0)).toThrow(TypeError)
    expect(target.list).toEqual([1])
  })
  it('rejects paths through values that are not plain objects or arrays', () => {
    expect(() => object.set({ a: { b: 'text' } }, 'a.b.c', 1)).toThrow(new TypeError('Cannot set /a/b/c: /a/b is not an object or an array'))
    expect(() => object.set({ date: new Date(0) }, 'date.x', 1)).toThrow(TypeError)
    expect(() => object.set({ point: new Point(1) }, 'point.x', 2)).toThrow(TypeError)
  })
  it.each([
    [null],
    ['text'],
    [new Date(0)],
    [new Point(1)],
    [() => {}],
    [Object.create(null)]
  ])('rejects the invalid target %j', target => {
    expect(() => object.set(target, 'a', 1)).toThrow(new AssertionError('target must be a plain object or an array'))
  })
  it('rejects malformed paths', () => {
    expect(() => object.set({}, 'a.', 1)).toThrow(TypeError)
  })
  it('writes through reactive-like proxies at every level', () => {
    const changes = []
    const raw = {}
    object.set(observe(raw, changes), 'a.b[0]', 1)
    expect(changes).toEqual([['set', 'a'], ['set', 'a.b'], ['set', 'a.b.0']])
    expect(raw).toEqual({ a: { b: [1] } })
  })
})

describe('object.unset', () => {
  it('removes nested properties with every path representation', () => {
    const target = { a: { b: 1, c: 2, d: 3 } }
    expect(object.unset(target, 'a.b')).toBe(target)
    object.unset(target, '/a/c')
    object.unset(target, ['a', 'd'])
    expect(target).toEqual({ a: {} })
  })
  it('does not create intermediate structures', () => {
    const target = { a: null, text: 'text' }
    object.unset(target, 'missing.b.c')
    object.unset(target, 'a.b')
    object.unset(target, 'text.length')
    expect(target).toEqual({ a: null, text: 'text' })
  })
  it('leaves a hole in arrays without shifting elements', () => {
    const target = { list: ['a', 'b', 'c'] }
    object.unset(target, 'list[1]')
    expect(target.list).toHaveLength(3)
    expect(Object.hasOwn(target.list, '1')).toBe(false)
    expect(target.list[2]).toBe('c')
  })
  it('ignores array properties that are not indices', () => {
    const target = { list: ['a'] }
    object.unset(target, 'list.length')
    expect(target.list).toEqual(['a'])
  })
  it('only removes own properties', () => {
    const target = { a: {} }
    object.unset(target, 'toString')
    object.unset(target, 'a.constructor.prototype.toString')
    object.unset(target, '__proto__')
    expect(Object.getPrototypeOf(target)).toBe(Object.prototype)
    expect(typeof Object.prototype.toString).toBe('function')
    const parsed = JSON.parse('{ "__proto__": 1, "a": 2 }')
    object.unset(parsed, '__proto__')
    expect(Object.hasOwn(parsed, '__proto__')).toBe(false)
    expect(Object.getPrototypeOf(parsed)).toBe(Object.prototype)
  })
  it('does not invoke inherited getters', () => {
    const getter = vi.fn(() => ({ x: 1 }))
    withPrototypeProperties([[Object.prototype, 'probe', { get: getter }]], () => object.unset({}, 'probe.x'))
    expect(getter).not.toHaveBeenCalled()
  })
  it('rejects the root path', () => {
    expect(() => object.unset({}, '')).toThrow(new TypeError('Cannot remove the root value'))
  })
  it('rejects invalid targets and malformed paths', () => {
    expect(() => object.unset(null, 'a')).toThrow(new AssertionError('target must be a plain object or an array'))
    expect(() => object.unset({}, 'a..b')).toThrow(TypeError)
  })
  it('deletes through reactive-like proxies', () => {
    const changes = []
    const raw = { a: { b: 1 } }
    object.unset(observe(raw, changes), 'a.b')
    expect(changes).toEqual([['delete', 'a.b']])
    expect(raw).toEqual({ a: {} })
  })
})

describe('object path safeguards in production', () => {
  it('rejects unsafe mutations with assertions disabled', async () => {
    vi.stubEnv('NODE_ENV', 'production')
    vi.resetModules()
    try {
      const { assert, is } = await import('../../src/predicates/index.js')
      const { object } = await import('../../src/utilities/object.js')
      expect(() => assert.that(null, is.string)).not.toThrow()
      const target = { undefined: 'keep', list: [1], date: new Date(0) }
      const original = object.clone(target)
      expect(() => object.set(target, '', 1)).toThrow('Cannot replace the root value')
      expect(() => object.unset(target, [])).toThrow('Cannot remove the root value')
      expect(() => object.set(target, 'list.length', 0)).toThrow('length is not an array index')
      expect(() => object.set(target, '/list/4294967295', 0)).toThrow('4294967295 is not an array index')
      expect(() => object.set(target, 'date.value', 1)).toThrow('is not an object or an array')
      expect(() => object.set(target, 'new[', 1)).toThrow('unclosed bracket')
      expect(() => object.unset(target, '/list/~2')).toThrow('Invalid JSON Pointer')
      expect(() => object.set(target, ['new', Object('__proto__')], 1)).toThrow('path segments must be strings')
      expect(() => object.set(target, 'new["__proto__"].polluted', true)).toThrow('Unsafe property path')
      expect(target).toEqual(original)
      object.set(target, 'constructor.prototype.polluted', true)
      object.unset(target, 'constructor.prototype.toString')
      expect(target.constructor).toEqual({ prototype: { polluted: true } })
      expect(Object.hasOwn(Object.prototype, 'polluted')).toBe(false)
      expect(typeof Object.prototype.toString).toBe('function')
    } finally {
      vi.unstubAllEnvs()
      vi.resetModules()
    }
  })
})

describe('object.isEqual', () => {
  it.each([
    ['text', 'text'],
    [1, 1],
    [true, true],
    [null, null],
    [undefined, undefined],
    [10n, 10n],
    [Number.NaN, Number.NaN],
    [0, -0]
  ])('considers the primitives %s and %s equal', (a, b) => {
    expect(object.isEqual(a, b)).toBe(true)
  })
  it.each([
    [0, '0'],
    [null, undefined],
    [1, Object(1)],
    [Symbol('a'), Symbol('a')]
  ])('considers the values %s and %s different', (a, b) => {
    expect(object.isEqual(a, b)).toBe(false)
  })
  it('compares plain objects regardless of key order', () => {
    expect(object.isEqual({ a: 1, b: { c: [1] } }, { b: { c: [1] }, a: 1 })).toBe(true)
    expect(object.isEqual({ a: 1 }, { a: 2 })).toBe(false)
    expect(object.isEqual({ a: 1 }, { b: 1 })).toBe(false)
  })
  it('distinguishes missing properties from undefined values', () => {
    expect(object.isEqual({ a: 1 }, { a: 1, b: undefined })).toBe(false)
    expect(object.isEqual({ a: 1, b: undefined }, { a: 1, b: undefined })).toBe(true)
  })
  it('compares own enumerable keys only, symbols included', () => {
    const key = Symbol('key')
    expect(object.isEqual({ [key]: 1 }, { [key]: 1 })).toBe(true)
    expect(object.isEqual({ [key]: 1 }, { [key]: 2 })).toBe(false)
    expect(object.isEqual({ [key]: 1 }, {})).toBe(false)
    expect(object.isEqual(Object.defineProperty({}, 'hidden', { value: 1 }), {})).toBe(true)
    expect(object.isEqual(Object.defineProperty({ a: 1 }, 'b', { value: 1 }), { a: 1, b: 1 })).toBe(false)
    expect(object.isEqual(JSON.parse('{ "__proto__": 1 }'), {})).toBe(false)
    expect(object.isEqual(JSON.parse('{ "__proto__": 1 }'), JSON.parse('{ "__proto__": 1 }'))).toBe(true)
  })
  it('compares arrays in order', () => {
    expect(object.isEqual([1, [2, { a: 3 }]], [1, [2, { a: 3 }]])).toBe(true)
    expect(object.isEqual([1, 2], [2, 1])).toBe(false)
    expect(object.isEqual([1], [1, 2])).toBe(false)
    expect(object.isEqual([1], { 0: 1 })).toBe(false)
  })
  it('distinguishes holes from undefined elements', () => {
    // eslint-disable-next-line no-sparse-arrays
    expect(object.isEqual([, 1], [undefined, 1])).toBe(false)
    // eslint-disable-next-line no-sparse-arrays
    expect(object.isEqual([, 1], [, 1])).toBe(true)
  })
  it('compares dates and regular expressions', () => {
    expect(object.isEqual(new Date(0), new Date(0))).toBe(true)
    expect(object.isEqual(new Date(0), new Date(1))).toBe(false)
    expect(object.isEqual(new Date('invalid'), new Date('invalid'))).toBe(true)
    expect(object.isEqual(new Date(0), 0)).toBe(false)
    expect(object.isEqual(/a/g, /a/g)).toBe(true)
    expect(object.isEqual(/a/g, /a/i)).toBe(false)
    expect(object.isEqual(/a/, /b/)).toBe(false)
  })
  it('compares maps by structural keys and values regardless of insertion order', () => {
    expect(object.isEqual(new Map([['a', { b: 1 }], ['c', 2]]), new Map([['c', 2], ['a', { b: 1 }]]))).toBe(true)
    expect(object.isEqual(new Map([['a', 1]]), new Map([['a', 2]]))).toBe(false)
    expect(object.isEqual(new Map([['a', 1]]), new Map([['b', 1]]))).toBe(false)
    expect(object.isEqual(new Map([['a', 1]]), new Map([['a', 1], ['b', 2]]))).toBe(false)
    const key = {}
    expect(object.isEqual(new Map([[key, 1]]), new Map([[key, 1]]))).toBe(true)
    expect(object.isEqual(new Map([[{ id: 1 }, 'Paris']]), new Map([[{ id: 1 }, 'Paris']]))).toBe(true)
    expect(object.isEqual(new Map([[{ id: 1 }, 'Paris']]), new Map([[{ id: 1 }, 'Rome']]))).toBe(false)
    expect(object.isEqual(new Map([[{ id: 1 }, 'Paris']]), new Map([[{ id: 2 }, 'Paris']]))).toBe(false)
    expect(object.isEqual(new Map([[1, 2]]), new Map([[2, 1]]))).toBe(false)
  })
  it('matches entries with structurally equal keys one to one', () => {
    const key = { id: 1 }
    const first = new Map([[key, 'Paris'], [{ id: 1 }, 'Rome']])
    const reordered = new Map([[{ id: 1 }, 'Rome'], [{ id: 1 }, 'Paris']])
    const swapped = new Map([[key, 'Rome'], [{ id: 1 }, 'Paris']])
    const repeated = new Map([[{ id: 1 }, 'Paris'], [{ id: 1 }, 'Paris']])
    expect(object.isEqual(first, reordered)).toBe(true)
    expect(object.isEqual(first, swapped)).toBe(true)
    expect(object.isEqual(first, repeated)).toBe(false)
    expect(object.isEqual(repeated, first)).toBe(false)
    expect(object.isEqual(repeated, new Map([[{ id: 1 }, 'Paris'], [{ id: 1 }, 'Paris']]))).toBe(true)
  })
  it('compares nested maps and sets with ordered, sparse arrays', () => {
    const nested = list => new Map([[new Set([{ id: 1 }, 2]), new Set([new Map([['list', list]])])]])
    const sparse = [1, 2, undefined]
    delete sparse[2]
    expect(object.isEqual(nested(sparse), nested(sparse.slice()))).toBe(true)
    expect(object.isEqual(nested(sparse), nested([1, 2, undefined]))).toBe(false)
    expect(object.isEqual(nested([1, 2]), nested([2, 1]))).toBe(false)
    expect(object.isEqual(nested(sparse), object.clone(nested(sparse)))).toBe(true)
  })
  it('compares sets regardless of order, matching members one to one', () => {
    expect(object.isEqual(new Set([1, 'a']), new Set(['a', 1]))).toBe(true)
    expect(object.isEqual(new Set([{ a: 1 }, 2]), new Set([2, { a: 1 }]))).toBe(true)
    expect(object.isEqual(new Set([{ a: 1 }, { a: 1 }]), new Set([{ a: 1 }, { a: 2 }]))).toBe(false)
    expect(object.isEqual(new Set([1]), new Set([2]))).toBe(false)
    expect(object.isEqual(new Set([1]), new Set([1, 2]))).toBe(false)
  })
  it('compares binary data', () => {
    expect(object.isEqual(new Uint8Array([1, 2]).buffer, new Uint8Array([1, 2]).buffer)).toBe(true)
    expect(object.isEqual(new Uint8Array([1, 2]).buffer, new Uint8Array([1, 3]).buffer)).toBe(false)
    const buffer = new Uint8Array([0, 1, 2, 3]).buffer
    expect(object.isEqual(new DataView(buffer, 1, 2), new DataView(new Uint8Array([1, 2]).buffer))).toBe(true)
    expect(object.isEqual(new DataView(buffer, 0, 2), new DataView(new Uint8Array([1, 2]).buffer))).toBe(false)
    expect(object.isEqual(new Float64Array([1, Number.NaN]), new Float64Array([1, Number.NaN]))).toBe(true)
    expect(object.isEqual(new Float64Array([1]), new Float64Array([1, 2]))).toBe(false)
    expect(object.isEqual(new Uint8Array([1]), new Int8Array([1]))).toBe(false)
  })
  it('compares class instances by prototype and own properties', () => {
    expect(object.isEqual(new Point(1), new Point(1))).toBe(true)
    expect(object.isEqual(new Point(1), new Point(2))).toBe(false)
    expect(object.isEqual(new Point(1), { x: 1 })).toBe(false)
    class Other {
      constructor (x) { this.x = x }
    }
    expect(object.isEqual(new Point(1), new Other(1))).toBe(false)
    expect(object.isEqual(Object.assign(Object.create(null), { a: 1 }), Object.assign(Object.create(null), { a: 1 }))).toBe(true)
  })
  it('compares functions and other objects by reference', () => {
    const callback = () => true
    expect(object.isEqual({ callback }, { callback })).toBe(true)
    expect(object.isEqual(() => true, () => true)).toBe(false)
    const weak = new WeakMap()
    expect(object.isEqual(weak, weak)).toBe(true)
    expect(object.isEqual(new WeakMap(), new WeakMap())).toBe(false)
    expect(object.isEqual(Promise.resolve(1), Promise.resolve(1))).toBe(false)
  })
  it.skipIf(typeof globalThis.Blob !== 'function')('compares blobs by reference', () => {
    const blob = new globalThis.Blob(['a'])
    expect(object.isEqual(blob, blob)).toBe(true)
    expect(object.isEqual({ blob }, { blob })).toBe(true)
    expect(object.isEqual(new globalThis.Blob(['a']), new globalThis.Blob(['a']))).toBe(false)
  })
  it.skipIf(typeof globalThis.File !== 'function')('compares files by reference', () => {
    const file = new globalThis.File(['a'], 'a.txt')
    expect(object.isEqual(file, file)).toBe(true)
    expect(object.isEqual(new globalThis.File(['a'], 'a.txt'), new globalThis.File(['a'], 'a.txt'))).toBe(false)
    expect(object.isEqual({ file }, object.clone({ file }))).toBe(true)
  })
  it('considers a value equal to its clone', () => {
    const key = Symbol('key')
    const value = {
      text: 'a',
      list: [1, { b: [2] }],
      date: new Date(0),
      pattern: /a/gi,
      map: new Map([['k', { c: 3 }]]),
      set: new Set([{ d: 4 }, 5]),
      bytes: new Uint16Array([1, 2]),
      buffer: new Uint8Array([3]).buffer,
      view: new DataView(new Uint8Array([4, 5]).buffer),
      point: new Point(1),
      none: undefined,
      [key]: 'symbol'
    }
    expect(object.isEqual(value, object.clone(value))).toBe(true)
    expect(object.isEqual(value, object.clone(value, { plain: true }))).toBe(true)
  })
  it('differs from the clone of values that clone does not preserve', () => {
    const parsed = JSON.parse('{ "__proto__": 1 }')
    expect(object.isEqual(parsed, object.clone(parsed))).toBe(false)
    class Dictionary extends Map {}
    const dictionary = new Dictionary([['a', 1]])
    expect(object.isEqual(dictionary, object.clone(dictionary))).toBe(false)
  })
  it('compares reactive-like proxies with their target', () => {
    const raw = { a: { b: [1] } }
    expect(object.isEqual(observe(raw, []), structuredClone(raw))).toBe(true)
  })
})

describe('object.dotify', () => {
  it('flattens a nested object', () => {
    expect(object.dotify({ a: { b: { c: 1 }, d: 2 }, e: 3 })).toEqual({
      'a.b.c': 1,
      'a.d': 2,
      e: 3
    })
  })
  it('returns a flat object unchanged', () => {
    expect(object.dotify({ a: 1, b: 2 })).toEqual({ a: 1, b: 2 })
  })
  it('handles empty object', () => {
    expect(object.dotify({})).toEqual({})
  })
  it('handles null values', () => {
    expect(object.dotify({ a: { b: null } })).toEqual({ 'a.b': null })
  })
  it('handles nested empty objects', () => {
    expect(object.dotify({ a: { b: {} } })).toEqual({ 'a.b': {} })
  })
  it('handles false values', () => {
    expect(object.dotify({ a: { b: false } })).toEqual({ 'a.b': false })
  })
  it('handles zero values', () => {
    expect(object.dotify({ a: { b: 0 } })).toEqual({ 'a.b': 0 })
  })
  it('handles string values', () => {
    expect(object.dotify({ a: { b: 'hello' } })).toEqual({ 'a.b': 'hello' })
  })
  it('keeps nested arrays as arrays', () => {
    expect(object.dotify({ geometry: { type: 'Point', coordinates: [1, 2] } })).toEqual({
      'geometry.type': 'Point',
      'geometry.coordinates': [1, 2]
    })
  })
  it('handles nested empty arrays', () => {
    expect(object.dotify({ a: { b: [] } })).toEqual({ 'a.b': [] })
  })
  it('throws if obj is not a plain object', () => {
    expect(() => object.dotify(null)).toThrow('obj must be a plain object')
    expect(() => object.dotify([])).toThrow('obj must be a plain object')
    expect(() => object.dotify('str')).toThrow('obj must be a plain object')
  })
})
