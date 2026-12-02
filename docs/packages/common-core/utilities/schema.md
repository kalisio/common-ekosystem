---
title: schema
description: Utility functions for inferring, projecting, and reading JSON Schemas and applying declared defaults.
---

# schema

Infer JSON Schemas, select properties, look up subschemas, and apply defaults.

**Property projection**

- Paths use RFC 6901 JSON Pointers and traverse named `properties`. Use `~1` for `/` and `~0` for `~`. The path 
`/` selects an empty property name. Selecting a parent takes precedence over selecting its descendants.
- `pick(source, [''])` and `omit(source, [])` keep the whole structure. `pick(source, [])` drops all declared 
root properties. `omit(source, [''])` is invalid.
- Projections drop the root `$id` and discard `default` and `examples` on changed objects. At levels where names 
are removed, they update `required` and drop it if empty. `additionalProperties` and `patternProperties` still 
govern names outside the resulting `properties` map.
- Changed objects reject composition, conditionals, `const`, `enum`, and schema-valued dependencies. Presence 
constraints such as `minProperties` and `dependentRequired` are kept only when no names are removed at that level. 
A nested change is rejected if a Unicode pattern in `patternProperties` matches the changed property name. 
Custom keywords are kept.
- If the structure changes or a root `$id` is dropped, retained `$ref` values must point to an unchanged local 
JSON Pointer target or to a separate absolute URI. Relative URIs, local anchors, absolute self-references, and dynamic 
or recursive references are rejected in those cases. Retained nested `$id` values are always rejected. Declare an 
absolute root `$id` to detect self-references to that URI.

## infer

### Signature

```js
schema.infer(value)
```

### Description

Infers primitive types, including `integer` for whole numbers, and recurses into objects and arrays. Mixed arrays 
use `items.anyOf` with distinct schemas. Empty arrays have unconstrained items. Properties stay optional.

### Parameters

| Name | Type | Required | Description |
|------|------|----------|-------------|
| `value` | JSON value | yes | The value to infer a schema from |

### Returns

| Type | Description |
|------|-------------|
| `object` | A JSON Schema describing the observed shape |

### Throws

Throws a `TypeError` for non-JSON values, cyclic data, and accessors.

### Examples

```js
schema.infer({ enabled: true, ids: [1, 2] })
// { type: 'object', properties: {
//   enabled: { type: 'boolean' },
//   ids: { type: 'array', items: { type: 'integer' } }
// } }

schema.infer([1, 'a'])
// { type: 'array', items: { anyOf: [{ type: 'integer' }, { type: 'string' }] } }
```

## pick

### Signature

```js
schema.pick(source, paths)
```

### Description

Keeps the selected properties and their nesting. Where properties are removed, only selected names stay 
in `required`.

### Parameters

| Name | Type | Required | Description |
|------|------|----------|-------------|
| `source` | `object \| boolean` | yes | The source JSON Schema |
| `paths` | `string[]` | yes | RFC 6901 JSON Pointers to the properties to keep |

### Returns

| Type | Description |
|------|-------------|
| `object \| boolean` | An independent copy containing the selected properties |

### Throws

`RangeError` for an unknown path, `TypeError` for an invalid pointer, unsupported schema, or non-JSON data, 
and `AssertionError` for invalid argument types in development.

### Examples

```js
import { schema } from '@kalisio/common-core/utilities'

const source = {
  type: 'object',
  properties: { name: { type: 'string' }, age: { type: 'integer' } },
  required: ['name', 'age']
}

schema.pick(source, ['/name'])
// { type: 'object', properties: { name: { type: 'string' } }, required: ['name'] }
```

## omit

### Signature

```js
schema.omit(source, paths)
```

### Description

Removes the selected properties. At each level, only omitted names are removed from `required`.

### Parameters

| Name | Type | Required | Description |
|------|------|----------|-------------|
| `source` | `object \| boolean` | yes | The source JSON Schema |
| `paths` | `string[]` | yes | RFC 6901 JSON Pointers to the properties to remove |

### Returns

| Type | Description |
|------|-------------|
| `object \| boolean` | An independent copy with the selected properties removed |

### Throws

Same errors as [`pick`](#pick). Omitting the root also throws a `TypeError`.

### Examples

```js
const source = {
  type: 'object',
  properties: { name: { type: 'string' }, age: { type: 'integer' } },
  required: ['name', 'age']
}

schema.omit(source, ['/age'])
// { type: 'object', properties: { name: { type: 'string' } }, required: ['name'] }
```

## get

### Signature

```js
schema.get(source, path)
```

### Description

Looks up declared properties and array elements. Array indices use decimal digits without leading zeroes. 
Homogeneous arrays use `items`. Tuples use `prefixItems` with an `items` fallback, or legacy `items` 
with an `additionalItems` fallback.

Lookup follows direct declarations. References, composition, conditionals, `patternProperties`, and 
`additionalProperties` are skipped.

### Parameters

| Name | Type | Required | Description |
|------|------|----------|-------------|
| `source` | `object \| boolean` | yes | The source JSON Schema |
| `path` | `string` | yes | An RFC 6901 JSON Pointer. The empty string selects the root |

### Returns

| Type | Description |
|------|-------------|
| `object \| boolean \| undefined` | An independent copy of the declared subschema, or `undefined` if no 
subschema exists at the path |

### Throws

`TypeError` for an invalid pointer, an accessor, or non-JSON data in the returned subschema. `AssertionError`
 for an invalid source type in development.

### Examples

```js
const source = { properties: { contact: { properties: { email: { type: 'string', format: 'email' } } } } }

schema.get(source, '/contact/email') // { type: 'string', format: 'email' }
schema.get({ items: { type: 'string' } }, '/0') // { type: 'string' }
```

## defaults

### Signature

```js
schema.defaults(source, value = undefined)
```

### Description

Fills missing values from explicit `default` keywords at the root and under named properties. Existing 
values, including `null`, `false`, `0`, and `''`, are preserved. A missing object is created only if it or a descendant has a default.

Arrays can have a default as a whole. Lookup through references, composition, conditionals, or array 
elements is outside this method's scope.

### Parameters

| Name | Type | Required | Description |
|------|------|----------|-------------|
| `source` | `object \| boolean` | yes | The source JSON Schema |
| `value` | JSON value | no | An existing value to fill. Defaults to `undefined` |

### Returns

| Type | Description |
|------|-------------|
| JSON value or `undefined` | An independent copy of the value with defaults applied, or `undefined` if no 
value or default is available |

### Throws

`TypeError` for non-JSON source or input data. `AssertionError` for an invalid source type in development.

### Examples

```js
const settings = {
  properties: {
    enabled: { default: true },
    display: { properties: { theme: { default: 'light' } } }
  }
}

schema.defaults(settings) // { enabled: true, display: { theme: 'light' } }
schema.defaults(settings, { enabled: false }) // { enabled: false, display: { theme: 'light' } }
```
