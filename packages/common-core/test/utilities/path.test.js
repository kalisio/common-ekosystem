import { path } from '../../src/utilities/index.js'
import { AssertionError } from '../../src/predicates/index.js'

describe('path.parse', () => {
  it('normalizes the three supported formats into the same segments', () => {
    const segments = ['properties', 'items', '0', 'name']
    expect(path.parse('properties.items[0].name')).toEqual(segments)
    expect(path.parse('/properties/items/0/name')).toEqual(segments)
    expect(path.parse(['properties', 'items', '0', 'name'])).toEqual(segments)
  })
  it('parses the root path', () => {
    expect(path.parse('')).toEqual([])
    expect(path.parse([])).toEqual([])
  })
  it('returns a new array without modifying the supplied segments', () => {
    const segments = Object.freeze(['a', 'b'])
    const result = path.parse(segments)
    expect(result).toEqual(['a', 'b'])
    expect(result).not.toBe(segments)
    result.push('c')
    expect(segments).toEqual(['a', 'b'])
  })
  it('keeps array segments as they are', () => {
    expect(path.parse(['', 'a.b', '/', '~', '[0]', '__proto__'])).toEqual(['', 'a.b', '/', '~', '[0]', '__proto__'])
  })
  it('does not reject property names that are unsafe for object access', () => {
    expect(path.parse('__proto__.polluted')).toEqual(['__proto__', 'polluted'])
    expect(path.parse('/constructor/prototype')).toEqual(['constructor', 'prototype'])
  })
  it.each([
    [undefined],
    [null],
    [1],
    [{}],
    [Object('a')]
  ])('asserts the path argument type for %j', value => {
    expect(() => path.parse(value)).toThrow(AssertionError)
  })
  it.each([
    [['a', 1]],
    [['a', null]]
  ])('rejects non-string segments in %j', value => {
    expect(() => path.parse(value)).toThrow(TypeError)
  })
  it('rejects arrays with holes', () => {
    // eslint-disable-next-line no-sparse-arrays
    expect(() => path.parse([, 'a'])).toThrow('path segments must be strings')
  })

  describe('JSON Pointer', () => {
    it.each([
      ['/', ['']],
      ['/a//b', ['a', '', 'b']],
      ['/a/', ['a', '']],
      ['/a~1b/c~0d', ['a/b', 'c~d']],
      ['/~01', ['~1']],
      ['/~10', ['/0']],
      ['/a.b/[0]', ['a.b', '[0]']],
      ['/ /é', [' ', 'é']]
    ])('parses %j', (value, segments) => {
      expect(path.parse(value)).toEqual(segments)
    })
    it.each(['/~', '/a~2', '/a~/b', '/~~0'])('rejects the invalid escape sequence in %j', value => {
      expect(() => path.parse(value)).toThrow(new TypeError(`Invalid JSON Pointer: ${value}`))
    })
  })

  describe('dot and bracket notation', () => {
    it.each([
      ['name', ['name']],
      ['a.b.c', ['a', 'b', 'c']],
      ['items[0]', ['items', '0']],
      ['items[10][2]', ['items', '10', '2']],
      ['[0]', ['0']],
      ['[0].name', ['0', 'name']],
      ['items.0', ['items', '0']],
      ['first name.value', ['first name', 'value']],
      ['données.été', ['données', 'été']],
      ['a~b', ['a~b']],
      ['$ref.#id', ['$ref', '#id']]
    ])('parses %j', (value, segments) => {
      expect(path.parse(value)).toEqual(segments)
    })
    it.each([
      ['a["b"]', ['a', 'b']],
      ["a['b']", ['a', 'b']],
      ["['a.b'].c", ['a.b', 'c']],
      ["['a/b']", ['a/b']],
      ["['/a']", ['/a']],
      ["a['[0]']", ['a', '[0]']],
      ["a['b]c']", ['a', 'b]c']],
      ["a['']", ['a', '']],
      ["a['01']", ['a', '01']],
      ["a['-1']", ['a', '-1']],
      ['a["it\'s"]', ['a', "it's"]]
    ])('parses the quoted property name in %j', (value, segments) => {
      expect(path.parse(value)).toEqual(segments)
    })
    it.each([
      ["a['it\\'s']", ['a', "it's"]],
      ['a["say \\"hi\\""]', ['a', 'say "hi"']],
      ["a['back\\\\slash']", ['a', 'back\\slash']],
      ["a['\\n']", ['a', 'n']]
    ])('unescapes the quoted property name in %j', (value, segments) => {
      expect(path.parse(value)).toEqual(segments)
    })
    it.each([
      ['.a', 'missing property name at position 0'],
      ['a.', 'missing property name at position 2'],
      ['a..b', 'missing property name at position 2'],
      ['a.[0]', 'missing property name at position 2'],
      [']', 'missing property name at position 0'],
      ['a]', 'unexpected ] at position 1'],
      ['a[0]b', 'unexpected b at position 4'],
      ["a['b']c", 'unexpected c at position 6'],
      ['a[0', 'unclosed bracket at position 1'],
      ['a[]', 'expected an array index or a quoted property name at position 2'],
      ['a[b]', 'expected an array index or a quoted property name at position 2'],
      ['a[-1]', 'expected an array index or a quoted property name at position 2'],
      ['a[01]', 'expected an array index or a quoted property name at position 2'],
      ['a[1.5]', 'expected an array index or a quoted property name at position 2'],
      ['a[ 0 ]', 'expected an array index or a quoted property name at position 2'],
      ["a['b", 'unterminated quoted property name at position 2'],
      ["a['b\\']", 'unterminated quoted property name at position 2'],
      ["a['b\\", 'unterminated quoted property name at position 2'],
      ["a['b'", 'expected ] at position 5'],
      ['a/b', 'property names containing / or \\ must be quoted at position 0'],
      ['#/a', 'property names containing / or \\ must be quoted at position 0'],
      ['a.b\\.c', 'property names containing / or \\ must be quoted at position 2']
    ])('rejects the malformed path %j', (value, reason) => {
      expect(() => path.parse(value)).toThrow(new TypeError(`Invalid property path ${JSON.stringify(value)}: ${reason}`))
    })
  })
})

describe('path.toPointer', () => {
  it('converts every supported format into a JSON Pointer', () => {
    expect(path.toPointer('properties.items[0].name')).toBe('/properties/items/0/name')
    expect(path.toPointer(['properties', 'a/b', 'a~b'])).toBe('/properties/a~1b/a~0b')
    expect(path.toPointer('/properties/a~1b')).toBe('/properties/a~1b')
    expect(path.toPointer("['a.b'].c")).toBe('/a.b/c')
  })
  it('converts the root path into an empty pointer', () => {
    expect(path.toPointer([])).toBe('')
    expect(path.toPointer('')).toBe('')
    expect(path.toPointer([''])).toBe('/')
  })
  it.each([
    [[]],
    [['']],
    [['', '']],
    [['~', '/', '~1', '~01', '/~']],
    [['a.b', '[0]', "it's", '\\', ' ']]
  ])('round-trips the segments %j', segments => {
    expect(path.parse(path.toPointer(segments))).toEqual(segments)
  })
  it.each(['', '/', '/a//b', '/a~1b/c~0d', '/~01', '/properties/items/0/name'])('preserves the pointer %j', pointer => {
    expect(path.toPointer(path.parse(pointer))).toBe(pointer)
  })
  it('rejects malformed paths', () => {
    expect(() => path.toPointer('a..b')).toThrow(TypeError)
  })
})

describe('path.isWithin', () => {
  it('returns true for equal paths and descendants', () => {
    expect(path.isWithin('/properties/name', '/properties')).toBe(true)
    expect(path.isWithin('/properties', '/properties')).toBe(true)
    expect(path.isWithin('/properties/name', '')).toBe(true)
    expect(path.isWithin('', '')).toBe(true)
  })
  it('returns false for siblings and ancestors', () => {
    expect(path.isWithin('/properties', '/properties/name')).toBe(false)
    expect(path.isWithin('', '/properties')).toBe(false)
    expect(path.isWithin('/properties/name', '/properties/description')).toBe(false)
  })
  it('compares whole segments rather than string prefixes', () => {
    expect(path.isWithin('/properties2', '/properties')).toBe(false)
    expect(path.isWithin('/a~1b', '/a')).toBe(false)
    expect(path.isWithin("['a.b']", 'a')).toBe(false)
    expect(path.isWithin('/a/', '/a')).toBe(true)
  })
  it('supports mixed representations', () => {
    expect(path.isWithin('properties.items[0]', '/properties/items')).toBe(true)
    expect(path.isWithin(['properties', 'items', '0'], 'properties.items')).toBe(true)
    expect(path.isWithin("['a/b'].c", '/a~1b')).toBe(true)
  })
  it('rejects malformed paths', () => {
    expect(() => path.isWithin('/a', 'a.')).toThrow(TypeError)
    expect(() => path.isWithin(1, '')).toThrow(AssertionError)
  })
})

describe('path.overlaps', () => {
  it('returns true when a path is equal to or an ancestor of the other', () => {
    expect(path.overlaps('/properties', 'properties.name')).toBe(true)
    expect(path.overlaps('/properties/name', '/properties')).toBe(true)
    expect(path.overlaps('/properties', ['properties'])).toBe(true)
    expect(path.overlaps('', '/properties/name')).toBe(true)
  })
  it('returns false for unrelated paths', () => {
    expect(path.overlaps('/properties/name', '/properties/description')).toBe(false)
    expect(path.overlaps('/properties2', '/properties')).toBe(false)
  })
  it('rejects malformed paths', () => {
    expect(() => path.overlaps('/a', 'a[')).toThrow(TypeError)
  })
})
