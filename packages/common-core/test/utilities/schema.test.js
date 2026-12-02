import Ajv from 'ajv'
import addFormats from 'ajv-formats'
import { AssertionError } from '../../src/predicates/index.js'
import { schema } from '../../src/utilities/index.js'

const source = {
  type: 'object',
  additionalProperties: false,
  properties: {
    name: { type: 'string', minLength: 1 },
    contact: {
      type: 'object',
      properties: {
        email: { type: 'string', format: 'email' },
        phone: { type: 'string' },
        flags: { type: 'array', items: { type: 'boolean' } }
      },
      required: ['email', 'phone']
    }
  },
  required: ['name', 'contact']
}

describe('schema.pick', () => {
  it('keeps named properties and updates required across nested objects', () => {
    expect(schema.pick(source, ['/contact/email', '/contact/flags'])).toEqual({
      type: 'object',
      additionalProperties: false,
      properties: {
        contact: {
          type: 'object',
          properties: {
            email: { type: 'string', format: 'email' },
            flags: { type: 'array', items: { type: 'boolean' } }
          },
          required: ['email']
        }
      },
      required: ['contact']
    })
  })

  it('removes empty required arrays and supports empty selections', () => {
    expect(schema.pick(source, ['/contact/flags']).properties.contact).not.toHaveProperty('required')
    expect(schema.pick(source, [])).toEqual({ type: 'object', additionalProperties: false, properties: {} })
  })

  it('selects an entire branch when its parent is selected', () => {
    expect(schema.pick(source, ['/contact/phone', '/contact']).properties.contact).toEqual(source.properties.contact)
  })
})

describe('schema.omit', () => {
  it('drops named properties and updates nested required arrays without mutating its source', () => {
    const snapshot = structuredClone(source)
    const result = schema.omit(source, ['/name', '/contact/email', '/contact/phone'])
    expect(result).toEqual({
      type: 'object',
      additionalProperties: false,
      properties: {
        contact: {
          type: 'object',
          properties: { flags: { type: 'array', items: { type: 'boolean' } } }
        }
      },
      required: ['contact']
    })
    result.properties.contact.properties.flags.items.type = 'string'
    expect(source).toEqual(snapshot)
  })

  it('omits a parent even when a descendant is also listed', () => {
    expect(schema.omit(source, ['/contact', '/contact/email']).properties).toEqual({ name: source.properties.name })
  })

  it('cannot omit the root', () => {
    expect(() => schema.omit(source, [''])).toThrow(TypeError)
  })
})

describe('schema property projection', () => {
  it('asserts the public argument types in development', () => {
    expect(() => schema.pick(null, [])).toThrow(AssertionError)
    expect(() => schema.omit(source, '/name')).toThrow(AssertionError)
  })

  it('handles escaped, empty, numeric, and prototype-sensitive property names as own data', () => {
    const properties = JSON.parse('{"a/b":{"const":1},"~1":true,"":false,"0":true,"constructor":true,"__proto__":{"properties":{"polluted":true}}}')
    const result = schema.pick({ properties }, ['/a~1b', '/~01', '/', '/0', '/constructor', '/__proto__/polluted'])
    expect(result.properties).toEqual(properties)
    expect(Object.getPrototypeOf(result.properties)).toBe(Object.prototype)
    expect(Object.hasOwn(result.properties, '__proto__')).toBe(true)
    expect({}.polluted).toBeUndefined()
    expect(Object.hasOwn(schema.omit({ properties }, ['/__proto__']).properties, '__proto__')).toBe(false)
  })

  it('rejects malformed, inherited, missing and array-element paths', () => {
    for (const project of [schema.pick, schema.omit]) {
      for (const path of ['name', '#/name', '/~2', '/~']) {
        expect(() => project(source, [path])).toThrow(TypeError)
      }
      for (const path of ['/toString', '/contact/missing', '/contact/flags/0', '/name/value']) {
        expect(() => project(source, [path])).toThrow(RangeError)
      }
    }
  })

  it('clones whole schemas independently, including schemas with references', () => {
    const original = { $ref: '#/$defs/name', $defs: { name: { type: 'string' } } }
    for (const copy of [schema.pick(original, ['']), schema.omit(original, [])]) {
      expect(copy).toEqual(original)
      expect(copy.$defs).not.toBe(original.$defs)
    }
    expect(schema.pick(false, [''])).toBe(false)
  })

  it('rejects coupled constraints on projected objects', () => {
    for (const [keyword, value] of Object.entries({
      allOf: [{}],
      if: {},
      dependentRequired: { name: ['contact'] },
      minProperties: 1,
      enum: [{ name: 'Ada' }],
      $ref: '#'
    })) {
      expect(() => schema.pick({ ...source, [keyword]: value }, ['/name'])).toThrow(keyword)
      expect(() => schema.omit({ properties: { nested: { ...source, [keyword]: value } } }, ['/nested/name'])).toThrow(keyword)
    }
  })

  it('retains self-contained constraints and rejects references deep inside retained schemas', () => {
    const tuple = { prefixItems: [{ anyOf: [{ const: 1 }, { type: 'string' }] }] }
    const conditional = { if: { required: ['x'] }, then: { dependentRequired: { x: ['y'] } }, else: { minProperties: 2 } }
    const withoutRefs = { properties: { tuple, conditional } }
    expect(schema.pick(withoutRefs, ['/tuple', '/conditional'])).toEqual(withoutRefs)
    const withRefs = { properties: { ...withoutRefs.properties, refs: { items: { allOf: [{ $ref: '#/properties/tuple' }] } } } }
    expect(() => schema.omit(withRefs, ['/tuple'])).toThrow('$ref')
    expect(schema.omit(withRefs, ['/refs'])).toEqual(withoutRefs)
  })

  it('preserves metadata and filters required on changed objects', () => {
    const $schema = 'https://example.com/custom'
    const field = { value: '$ref' }
    const patternProperties = { '^extra': { type: 'string' } }
    const original = { ...source, $schema, field, patternProperties, required: ['name', 'contact', 'other'] }
    expect(schema.omit(original, ['/name'])).toMatchObject({ $schema, field, patternProperties })
    expect(schema.omit(original, ['/name']).required).toEqual(['contact', 'other'])
    expect(schema.pick(original, ['/contact']).required).toEqual(['contact'])
    expect(schema.omit(original, ['/contact/phone']).required).toEqual(original.required)
    const overlapping = { ...original, patternProperties: { '^contact$': {} } }
    expect(() => schema.omit(overlapping, ['/contact/phone'])).toThrow('patternProperties')
  })

  it('keeps presence constraints at the level where no property is removed', () => {
    const original = {
      type: 'object',
      properties: {
        address: { type: 'object', properties: { city: { type: 'string' }, zip: { type: 'string' } } },
        label: { type: 'string' }
      },
      minProperties: 2,
      dependencies: { label: ['address'] },
      patternProperties: { '^tenant$': { type: 'string' } },
      required: ['tenant']
    }
    const projected = schema.omit(original, ['/address/city'])
    expect(projected).toMatchObject({ minProperties: 2, dependencies: original.dependencies, required: ['tenant'] })
    const validate = new Ajv().compile(projected)
    expect(validate({ address: { zip: '75000' }, tenant: 'a' })).toBe(true)
    expect(validate({ address: {}, label: 'Office' })).toBe(false)
    expect(validate({ label: 'Office', tenant: 'a' })).toBe(false)
    expect(validate({ tenant: 'a' })).toBe(false)
    expect(() => schema.omit(original, ['/label'])).toThrow('minProperties')

    const dependentRequired = { label: ['address'] }
    expect(schema.omit({ ...original, dependentRequired }, ['/address/city']).dependentRequired).toEqual(dependentRequired)
    const schemaDependency = { ...original, dependencies: { label: { required: ['address'] } } }
    expect(() => schema.omit(schemaDependency, ['/address/city'])).toThrow('dependencies')
  })

  it('preserves constraints and annotations on unchanged copies while removing the root ID', () => {
    const original = { ...source, $id: 'https://example.com/source', default: {}, examples: [{}], allOf: [{}] }
    const expected = { ...source, default: {}, examples: [{}], allOf: [{}] }
    expect(schema.pick(original, ['/name', '/contact'])).toEqual(expected)
    expect(schema.omit(original, [])).toEqual(expected)
    expect(original.$id).toBe('https://example.com/source')
    expect(schema.omit({ ...source, default: {} }, ['/name'])).not.toHaveProperty('default')
  })

  it('compiles unchanged copies alongside an identified original in Ajv', () => {
    const ajv = new Ajv()
    addFormats(ajv)
    const original = { ...source, $id: 'https://example.com/unchanged' }
    ajv.compile(original)
    const copies = [
      schema.omit(original, []),
      schema.pick(original, ['']),
      schema.pick(original, ['/name', '/contact'])
    ]
    for (const copy of copies) {
      expect(copy).toEqual(source)
      expect(ajv.compile(copy)({ name: 'Ada', contact: { email: 'ada@example.com', phone: '123' } })).toBe(true)
    }
  })

  it('rejects nested IDs on unchanged copies', () => {
    const original = { properties: { value: { $id: 'https://example.com/nested', type: 'string' } } }
    expect(() => schema.omit(original, [])).toThrow('nested $id')
    expect(() => schema.pick(original, [''])).toThrow('nested $id')
    expect(() => schema.pick(original, ['/value'])).toThrow('nested $id')
  })

  it('checks references when removing the ID of an otherwise unchanged schema', () => {
    const original = { $id: 'https://example.com/recursive', properties: { child: { $ref: '#' } } }
    expect(schema.omit(original, [])).toEqual({ properties: original.properties })
    const absolute = { $ref: original.$id }
    expect(schema.omit(absolute, [])).toEqual(absolute)
    expect(() => schema.omit({ ...original, $ref: original.$id }, [])).toThrow('Unsupported JSON Schema reference')
  })

  it.each([
    ['https://example.com/site', 'https://example.com/geo'],
    ['site.json', 'https://example.com/geo'],
    ['urn:example:site', 'urn:example:geo']
  ])('keeps shared references from %s in changed and unchanged projections', (id, sharedId) => {
    const ajv = new Ajv()
    const $ref = sharedId + '#/$defs/city'
    ajv.addSchema({ $id: sharedId, $defs: { city: { type: 'string' } } })
    const original = {
      $id: id,
      type: 'object',
      properties: { city: { $ref }, label: { type: 'string' } }
    }
    expect(ajv.compile(original)({ city: 'Paris', label: 'Office' })).toBe(true)
    for (const projected of [schema.omit(original, []), schema.omit(original, ['/label'])]) {
      expect(projected).not.toHaveProperty('$id')
      expect(projected.properties.city.$ref).toBe($ref)
      const validate = ajv.compile(projected)
      expect(validate({ city: 'Paris' })).toBe(true)
      expect(validate({ city: 3 })).toBe(false)
    }
  })

  it('retains a stable definition reference and compiles beside the original in Ajv', () => {
    const ajv = new Ajv({ useDefaults: true })
    addFormats(ajv)
    ajv.addKeyword('field')
    const original = {
      ...source,
      $id: 'https://example.com/source',
      examples: [{ name: 'Ada' }],
      $defs: { 'address/name': { type: 'string', minLength: 1 } },
      properties: {
        ...source.properties,
        contact: {
          ...source.properties.contact,
          default: { email: 'ada@example.com', phone: 'removed' },
          examples: [{ email: 'ada@example.com', phone: 'removed' }]
        },
        name: { $ref: '#/$defs/address~1name', field: { label: 'Name' } }
      },
      required: ['name']
    }
    const validateOriginal = ajv.compile(original)
    const projected = schema.omit(original, ['/contact/phone'])
    const validateProjected = ajv.compile(projected)
    expect(validateOriginal({ name: 'Ada', contact: { email: 'ada@example.com', phone: '123' } })).toBe(true)
    const value = { name: 'Ada' }
    expect(validateProjected(value)).toBe(true)
    expect(value).toEqual({ name: 'Ada' })
    expect(validateProjected({ name: '' })).toBe(false)
    expect(projected.properties.name.field).toEqual({ label: 'Name' })
    expect(projected).not.toHaveProperty('$id')
    expect(projected).not.toHaveProperty('examples')
    expect(projected.properties.contact).not.toHaveProperty('default')
    expect(projected.properties.contact).not.toHaveProperty('examples')
  })

  it('rejects references to changed or removed targets even from retained branches', () => {
    const original = {
      ...source,
      properties: { ...source.properties, mirror: { $ref: '#/properties/contact' } }
    }
    expect(() => schema.omit(original, ['/contact/phone'])).toThrow('$ref target changed')
    expect(() => schema.omit(original, ['/contact'])).toThrow('$ref target changed')
    expect(() => schema.pick(original, ['/mirror'])).toThrow('$ref target changed')
    expect(schema.omit(original, ['/name']).properties.mirror).toEqual(original.properties.mirror)
  })

  it('rejects reference resolution outside the root JSON Pointer scope', () => {
    for (const reference of [
      { $ref: './relative' },
      { $ref: '#anchor' },
      { $dynamicRef: '#node' },
      { $dynamicRef: 'https://example.com/external#node' },
      { $id: 'https://example.com/nested', type: 'string' }
    ]) {
      expect(() => schema.omit({ properties: { a: true, b: reference } }, ['/a'])).toThrow()
    }
  })

  it('rejects absolute self-references', () => {
    for (const [id, uri] of [
      ['https://example.com/site', 'https://EXAMPLE.com:443/site'],
      ['https://example.com/site', 'https://example.com/%73ite'],
      ['urn:example:site', 'urn:example:site']
    ]) {
      const root = { $id: id, properties: { a: true, b: { $ref: uri + '#/properties/a' } } }
      expect(() => schema.omit(root, [])).toThrow('Unsupported JSON Schema reference')
      expect(() => schema.omit(root, ['/a'])).toThrow('Unsupported JSON Schema reference')
    }
  })

  it('reports malformed encodings and unsupported anchors explicitly', () => {
    const project = $ref => schema.omit({ properties: { a: true, b: { $ref } } }, ['/a'])
    expect(() => project('#/$defs/a%')).toThrow(new TypeError('Invalid JSON Schema reference: #/$defs/a%'))
    expect(() => project('#a')).toThrow('Unsupported JSON Schema reference')
  })

  it('rejects accessors without calling them and rejects cycles', () => {
    const getter = vi.fn(() => ({}))
    const invalid = Object.defineProperty({}, 'properties', { enumerable: true, get: getter })
    expect(() => schema.pick(invalid, [])).toThrow(TypeError)
    expect(getter).not.toHaveBeenCalled()
    const cyclic = {}
    cyclic.default = cyclic
    expect(() => schema.omit(cyclic, [])).toThrow('cycles')
  })
})

describe('schema.get', () => {
  it('finds nested properties and decodes escaped and empty names', () => {
    const source = { properties: { 'a/b': { properties: { '~1': { properties: { '': false } } } } } }
    expect(schema.get(source, '/a~1b/~01/')).toBe(false)
    expect(schema.get(source, '/a~1b/~01//missing')).toBeUndefined()
    expect(schema.get(source, '/toString')).toBeUndefined()
    expect(schema.get(source, '/a~1b/missing')).toBeUndefined()
    expect(() => schema.get(source, '/~2')).toThrow(TypeError)
  })

  it('returns an independent copy of the root or a subschema', () => {
    const found = schema.get(source, '/contact')
    const root = schema.get(source, '')
    found.properties.email.format = 'uri'
    root.required.push('extra')
    expect(source.properties.contact.properties.email.format).toBe('email')
    expect(source.required).toEqual(['name', 'contact'])
    expect(schema.get(true, '')).toBe(true)
  })

  it('traverses homogeneous array items and accepts only canonical array indices', () => {
    const array = { items: { properties: { name: { type: 'string' } } } }
    expect(schema.get(array, '/12/name')).toEqual({ type: 'string' })
    for (const index of ['01', '-1', '-', '1.0', '']) {
      expect(schema.get(array, '/' + index)).toBeUndefined()
    }
    expect(schema.get({ ...array, properties: { 0: false } }, '/0')).toBe(false)
  })

  it('uses tuple positions and only explicitly declared tuple fallbacks', () => {
    const modern = { prefixItems: [true, { const: 2 }], items: false }
    const legacy = { items: [true, { const: 2 }], additionalItems: { type: 'string' } }
    for (const tuple of [modern, legacy]) {
      expect(schema.get(tuple, '/0')).toBe(true)
      expect(schema.get(tuple, '/1')).toEqual({ const: 2 })
    }
    expect(schema.get(modern, '/2')).toBe(false)
    expect(schema.get(legacy, '/2')).toEqual({ type: 'string' })
    expect(schema.get(modern, '/9007199254740993')).toBe(false)
    expect(schema.get({ items: true }, '/9007199254740993')).toBe(true)
    expect(schema.get({ items: legacy.items }, '/2')).toBeUndefined()
    expect(schema.get({ prefixItems: modern.prefixItems }, '/2')).toBeUndefined()
  })

  it('uses own data declarations and skips indirect schemas', () => {
    const getter = vi.fn(() => true)
    const properties = Object.defineProperty({}, 'x', { enumerable: true, get: getter })
    expect(() => schema.get({ properties }, '/x')).toThrow(TypeError)
    expect(getter).not.toHaveBeenCalled()
    expect(schema.get(JSON.parse('{"properties":{"__proto__":false}}'), '/__proto__')).toBe(false)
    expect(schema.get({ additionalProperties: true, allOf: [{ properties: { x: true } }] }, '/x')).toBeUndefined()
    expect(schema.get({ $ref: '#/$defs/root', $defs: { root: { properties: { x: true } } } }, '/x')).toBeUndefined()
  })
})

describe('schema.defaults', () => {
  it('builds nested objects only when an explicit default applies', () => {
    const source = {
      required: ['missing'],
      properties: {
        missing: { type: 'string' },
        empty: { properties: { absent: {} } },
        nested: { properties: { enabled: { default: false }, tags: { default: [] }, label: { default: '' } } }
      }
    }
    expect(schema.defaults(source)).toEqual({ nested: { enabled: false, tags: [], label: '' } })
    expect(schema.defaults({ properties: { missing: {} } })).toBeUndefined()
    expect(schema.defaults(false)).toBeUndefined()
    expect(schema.defaults({ default: null })).toBeNull()
  })

  it('preserves existing falsy values, arrays, and extra keys', () => {
    const source = {
      default: { rootOnly: true },
      properties: {
        nil: { default: true },
        flag: { default: true },
        count: { default: 10 },
        label: { default: 'fallback' },
        tags: { default: ['fallback'], items: { properties: { added: { default: true } } } },
        missing: { default: 'added' }
      }
    }
    const value = { nil: null, flag: false, count: 0, label: '', tags: [{}], extra: {} }
    const result = schema.defaults(source, value)
    expect(result).toEqual({ ...value, missing: 'added' })
    expect(result.extra).not.toBe(value.extra)
    expect(result.tags).not.toBe(value.tags)
    expect(schema.defaults(source, null)).toBeNull()
    expect(schema.defaults(false, 0)).toBe(0)
  })

  it('fills object defaults recursively and returns fresh copies', () => {
    const source = {
      default: { settings: { theme: 'dark' } },
      properties: {
        settings: { properties: { theme: { default: 'light' }, scale: { default: 1 } } }
      }
    }
    const result = schema.defaults(source)
    expect(result).toEqual({ settings: { theme: 'dark', scale: 1 } })
    result.settings.theme = 'changed'
    expect(source.default.settings).toEqual({ theme: 'dark' })
    expect(schema.defaults({ default: [] })).toEqual([])
    expect(schema.defaults({ default: {} })).toEqual({})
  })

  it('skips indirect defaults and array items', () => {
    const source = {
      allOf: [{ default: 'ignored' }],
      if: {},
      then: { default: 'ignored' },
      additionalProperties: { default: true },
      items: { default: 'ignored' },
      properties: {
        indirect: { $ref: '#/$defs/ignored' }
      },
      $defs: { ignored: { default: true } }
    }
    expect(schema.defaults(source)).toBeUndefined()
    expect(schema.defaults(source, [])).toEqual([])
  })

  it('adds prototype-sensitive defaults as own data and rejects input accessors', () => {
    const source = JSON.parse('{"properties":{"__proto__":{"default":{"polluted":true}},"constructor":{"default":false}}}')
    const result = schema.defaults(source, {})
    expect(Object.getPrototypeOf(result)).toBe(Object.prototype)
    expect(Object.hasOwn(result, '__proto__')).toBe(true)
    expect(Object.getOwnPropertyDescriptor(result, '__proto__').value).toEqual({ polluted: true })
    expect(result.constructor).toBe(false)
    expect({}.polluted).toBeUndefined()
    const getter = vi.fn(() => 'value')
    const value = Object.defineProperty({}, 'x', { enumerable: true, get: getter })
    expect(() => schema.defaults(source, value)).toThrow(TypeError)
    expect(getter).not.toHaveBeenCalled()
  })
})

describe('schema.infer', () => {
  it.each([
    [null, 'null'],
    [false, 'boolean'],
    ['', 'string'],
    [0, 'integer'],
    [1e20, 'integer'],
    [-1.25, 'number']
  ])('infers the type of %s', (value, type) => {
    expect(schema.infer(value)).toEqual({ type })
  })

  it('infers nested objects without adding required fields or example-derived constraints', () => {
    const value = { settings: { name: 'example.com', count: 2 }, empty: {} }
    expect(schema.infer(value)).toEqual({
      type: 'object',
      properties: {
        settings: { type: 'object', properties: { name: { type: 'string' }, count: { type: 'integer' } } },
        empty: { type: 'object', properties: {} }
      }
    })
  })

  it('infers empty, homogeneous and heterogeneous arrays', () => {
    expect(schema.infer([])).toEqual({ type: 'array' })
    expect(schema.infer([1])).toEqual({ type: 'array', items: { type: 'integer' } })
    expect(schema.infer([1, 2])).toEqual({ type: 'array', items: { type: 'integer' } })
    expect(schema.infer([2, 'x', 1, 0.5])).toEqual({
      type: 'array',
      items: { anyOf: [{ type: 'integer' }, { type: 'number' }, { type: 'string' }] }
    })
  })

  it('deduplicates equivalent nested shapes regardless of property or item order', () => {
    const value = [{ b: [1, 'a'], a: true }, { a: false, b: ['b', 2] }]
    expect(schema.infer(value)).toEqual({
      type: 'array',
      items: {
        type: 'object',
        properties: {
          a: { type: 'boolean' },
          b: { type: 'array', items: { anyOf: [{ type: 'integer' }, { type: 'string' }] } }
        }
      }
    })
  })

  it('keeps distinct object shapes as alternatives', () => {
    const items = schema.infer([{ name: 'Ada' }, { id: 1 }]).items
    expect(items).toEqual({
      anyOf: [
        { type: 'object', properties: { id: { type: 'integer' } } },
        { type: 'object', properties: { name: { type: 'string' } } }
      ]
    })
  })

  it('preserves prototype-sensitive keys and leaves the input intact', () => {
    const value = JSON.parse('{"__proto__":{"polluted":true},"constructor":0}')
    const inferred = schema.infer(value)
    expect(schema.get(inferred, '/__proto__/polluted')).toEqual({ type: 'boolean' })
    expect(schema.get(inferred, '/constructor')).toEqual({ type: 'integer' })
    expect(Object.getPrototypeOf(inferred.properties)).toBe(Object.prototype)
    expect({}.polluted).toBeUndefined()
    expect(JSON.stringify(value)).toBe('{"__proto__":{"polluted":true},"constructor":0}')
  })

  it('rejects non-JSON values, sparse arrays, cycles and accessors', () => {
    const cyclic = {}
    cyclic.self = cyclic
    const getter = vi.fn(() => 1)
    const accessor = Object.defineProperty({}, 'value', { enumerable: true, get: getter })
    for (const value of [undefined, NaN, Infinity, 1n, new Date(), new Array(1), { missing: undefined }, cyclic, accessor]) {
      expect(() => schema.infer(value)).toThrow(TypeError)
    }
    expect(getter).not.toHaveBeenCalled()
  })
})
