---
title: object
description: Utility functions for cloning, comparing, accessing by path, normalizing, sorting, and reordering plain objects and arrays.
---

# object

Utility functions for cloning, comparing, accessing by path, normalizing, sorting, and reordering plain objects and arrays.

## clone

### Signature

```js
object.clone(obj, options = {})
```

### Description

Returns a deep clone of the given value. Arrays, plain objects, class instances, `Date`, `RegExp`, `Map` and `Set` are cloned recursively,
and binary data (`ArrayBuffer`, `DataView`, typed arrays and `Buffer`) is copied. Any other value (primitives, functions, `WeakMap`,
`Promise`...) is kept as is, so the clone shares these references with the original.

Only own enumerable properties are cloned, symbol keys included.

The clone of a class instance keeps the prototype of the original and its own enumerable properties are cloned recursively. The constructor
is not called and private fields are not copied. Set `plain` to `true` to clone plain data only and keep class instances by reference.

::: warning
Circular references are not supported.
:::

### Parameters

| Name | Type | Required | Description |
|------|------|----------|-------------|
| `obj` | `*` | yes | The value to clone |
| `options` | `object` | no | Clone options |
| `options.plain` | `boolean` | no | Whether to clone plain data only and keep class instances by reference. Defaults to `false` |

### Returns

| Type | Description |
|------|-------------|
| `*` | A deep clone of `obj` |

### Throws

Development assertions raise an `AssertionError` if `obj` is `null` or `undefined`, or if `options` does not conform to the expected schema.

### Examples

```js
const original = { a: { b: 1 } }
const cloned = object.clone(original)
cloned.a.b = 99
// original.a.b is still 1
```

```js
class Point {
  constructor (x, y) { this.x = x; this.y = y }
}
const original = { point: new Point(1, 2) }

object.clone(original).point === original.point // false
object.clone(original).point instanceof Point // true
object.clone(original, { plain: true }).point === original.point // true
```

## defaults

Creates a new object by recursively filling missing or `undefined` properties with fallback values.

Unlike `merge`, provided values take precedence over fallback values. Only plain objects are merged recursively. Arrays and other values are treated as atomic values.

### Signature

```js
object.defaults(fallback, value = {})
```

### Parameters

| Parameter | Description |
|-----------|-------------|
| `fallback` | Plain object containing default values. |
| `value` | Optional plain object containing values to override the defaults. Defaults to `{}`. |

### Returns

A new object containing the provided values and any missing fallback values.

- Properties set to `undefined` use their fallback values.
- Properties set to `null` are preserved.
- Other falsy values (`false`, `0`, `''`) are preserved.
- Nested plain objects are processed recursively.
- Arrays are replaced rather than merged.
- Additional properties not present in `fallback` are preserved.
- Fallback values are cloned when applied to avoid sharing mutable references.
- Provided values retain their references, except for plain objects processed recursively.
- Neither input object is mutated.

### Examples

**Basic defaults**

```js
const defaults = { interval: 1000, enabled: true }

object.defaults(defaults, { interval: 500 })
// { interval: 500, enabled: true }

object.defaults(defaults)
// { interval: 1000, enabled: true }
```

**Undefined and null values**

```js
const defaults = { timeout: 1000, retries: 3 }

object.defaults(defaults, { timeout: undefined })
// { timeout: 1000, retries: 3 }

object.defaults(defaults, { timeout: null })
// { timeout: null, retries: 3 }
```

**Nested objects**

```js
const defaults = {
  retry: {
    count: 3,
    delay: 1000
  }
}

object.defaults(defaults, {
  retry: { count: 5 }
})
// { retry: { count: 5, delay: 1000 } }
```

**Arrays**

```js
object.defaults(
  { items: [1, 2, 3] },
  { items: [4, 5] }
)
// { items: [4, 5] }
```

**Immutable defaults**

```js
const defaults = {
  retry: { delays: [100, 200] }
}

const options = object.defaults(defaults)

options.retry.delays.push(300)

console.log(defaults.retry.delays)
// [100, 200]
```

**Function options**

```js
const DEFAULT_OPTIONS = {
  timeout: 5000,
  retries: 3,
  headers: {
    accept: 'application/json'
  }
}

function request(options = {}) {
  const settings = object.defaults(DEFAULT_OPTIONS, options)
  // Use settings...
}
```
## merge

Recursively merge properties from a source object into a target object, modifying the target in place.

Unlike a conventional deep merge, nested plain objects are updated without replacing their references. Arrays and other values are replaced rather than merged.

This is particularly useful for updating reactive objects while preserving references to nested objects.

### Signature

```js
object.merge(target, source)
```

### Parameters

- `target` — The target object to update.
- `source` — The source object containing the properties to merge.

### Returns

The modified `target` object.

### Examples

**Merge nested objects**

```js
const target = {
  name: 'Panel',
  settings: {
    width: 300,
    height: 200,
    visible: true
  }
}

object.merge(target, {
  settings: {
    width: 500,
    visible: false
  }
})

// target = {
//   name: 'Panel',
//   settings: {
//     width: 500,
//     height: 200,
//     visible: false
//   }
// }
```

**Replace arrays**

```js
const target = {
  items: ['a', 'b', 'c'],
  options: {
    enabled: true
  }
}

object.merge(target, {
  items: ['d', 'e']
})

// target = {
//   items: ['d', 'e'],
//   options: {
//     enabled: true
//   }
// }
```

**Preserve nested references**

```js
const target = {
  layout: {
    width: 300,
    height: 200
  }
}

const layout = target.layout

object.merge(target, {
  layout: {
    width: 500
  }
})

console.log(target.layout === layout)
// true

console.log(layout)
// { width: 500, height: 200 }
```

**Update reactive state**

```js
import { reactive } from 'vue'

const state = reactive({
  header: {
    visible: true,
    height: 64
  },
  drawer: {
    visible: false,
    width: 240
  }
})

object.merge(state, {
  header: {
    visible: false
  },
  drawer: {
    width: 320
  }
})
```

## replace

Replaces the contents of an object while preserving its reference.

### Signature

```js
object.replace(target, source)
```

### Parameters

| Name     | Type     | Description                                       |
| -------- | -------- | ------------------------------------------------- |
| `target` | `object` | Object to replace                                 |
| `source` | `object` | Object whose properties replace those of `target` |

### Returns

The modified `target` object.

### Throws

Throws if `target` or `source` is not a plain object.

### Example

```js
const user = {
  name: 'Alice',
  age: 42,
  role: 'admin'
}

const reference = user

object.replace(user, {
  name: 'Alice',
  role: 'user'
})

reference === user // true

reference
// {
//   name: 'Alice',
//   role: 'user'
// }
```

::: warning

Properties that exist in `target` but not in `source` are removed.

:::


## normalize

### Signature

```js
object.normalize(obj, options = {})
```

### Description

Recursively normalizes a plain object or array to produce a canonical, comparable form. The following transformations are applied:

- **Objects** — keys are sorted alphabetically, ignored keys are removed
- **Arrays** — elements are recursively normalized then sorted by their JSON representation
- **Strings** — normalized via `string.normalize` with the given options
- **Other primitives** — returned as-is
- **`null` / `undefined`** — returned as-is without recursing

Key and element ordering always uses a strict, accent- and case-sensitive comparison — `options.ignoreDiacritics` and `options.ignoreCase` only affect how string *values* are normalized, not the sort order of keys or array elements. `options.locale` is honored for both.

### Parameters

| Name | Type | Required | Description |
|------|------|----------|-------------|
| `obj` | `object \| array` | yes | The array or plain object to normalize |
| `options` | `object` | no | Normalization options |
| `options.ignoredKeys` | `string[]` | no | Keys to exclude from objects, applied recursively |
| `options.ignoreCase` | `boolean` | no | Lowercase string values. Defaults to `false` |
| `options.ignoreDiacritics` | `boolean` | no | Strip diacritics from string values. Defaults to `false` |
| `options.ignoreSpaces` | `boolean` | no | Normalize whitespace in string values. Defaults to `false` |
| `options.locale` | `string` | no | Locale used for key/element ordering and, if `ignoreCase` is set, for string value normalization. Defaults to system locale |

### Returns

| Type | Description |
|------|-------------|
| `object \| array` | The normalized value |

### Throws

Development assertions raise an `AssertionError` if `obj` is not an array or a plain object, or if `options` does not conform to the expected schema.

### Examples

```js
// Sort keys alphabetically
object.normalize({ c: 3, a: 1, b: 2 })
// { a: 1, b: 2, c: 3 }
```

```js
// Sort nested keys recursively
object.normalize({ b: { d: 4, c: 3 }, a: 1 })
// { a: 1, b: { c: 3, d: 4 } }
```

```js
// Ignore specific keys
object.normalize({ a: 1, b: 2, c: 3 }, { ignoredKeys: ['b'] })
// { a: 1, c: 3 }
```

```js
// Normalize string values
object.normalize({ a: 'Héllo' }, { ignoreCase: true, ignoreDiacritics: true })
// { a: 'hello' }
```

```js
// Sort array elements
object.normalize({ a: [3, 1, 2] })
// { a: [1, 2, 3] }
```

## reorder

### Signature

```js
object.reorder(obj, property, options = {})
```

### Description

Reorders the keys of a plain object based on a given string property of its values, so that iterating the result (`Object.entries`, `Object.keys`, `JSON.stringify`, ...) follows that order. Comparison is delegated to `string.compare`, so accented and case-insensitive sorting is applied by default. Keys and their associated values are preserved — only the order changes. Does not mutate the input.

### Parameters

| Name | Type | Required | Description |
|------|------|----------|-------------|
| `obj` | `object` | yes | The objionary to reorder |
| `property` | `string` | yes | The property name to reorder by. Must resolve to a string value on every entry |
| `options` | `object` | no | Comparison options, forwarded to `string.compare` |
| `options.ignoreSpaces` | `boolean` | no | Ignore leading/trailing/multiple spaces when comparing. Defaults to `false` |
| `options.ignoreDiacritics` | `boolean` | no | Ignore diacritics when comparing. Defaults to `true` |
| `options.ignoreCase` | `boolean` | no | Ignore case when comparing. Defaults to `true` |
| `options.locale` | `string` | no | Locale passed to the underlying comparison. Defaults to system locale |

### Returns

| Type | Description |
|------|-------------|
| `object` | A new object with the same keys and values, reordered by `property` |

### Throws

Development assertions raise an `AssertionError` if `obj` is not a plain object, if `property` is not a string, if `options` does not conform to the expected schema, or if the resolved property value on any entry is not a string.

### Examples

```js
object.reorder(
  { z: { label: 'zèbre' }, a: { label: 'abricot' } },
  'label'
)
// { a: { label: 'abricot' }, z: { label: 'zèbre' } }
```

## lookup

### Signature

```js
object.lookup(obj, path)
````

### Description

Returns the value reachable from an object or array through a dot-separated path.

The path can traverse both object properties and array indexes. If any segment of the path does not exist, `undefined` is returned.

Falsy values such as `false`, `0`, and `null` are returned as-is.

### Parameters

| Name   | Type     | Required | Description                              |
| ------ | -------- | -------- | ---------------------------------------- |
| `obj`  | `*`      | yes      | The value from which to start the lookup |
| `path` | `string` | yes      | Dot-separated path to the value          |

### Returns

| Type             | Description                                                              |
| ---------------- | ------------------------------------------------------------------------ |
| `* \| undefined` | The value found at `path`, or `undefined` if the path cannot be resolved |

### Throws

Development assertions raise an `AssertionError` if `obj` is `null` or `undefined`, or if `path` is not a non-empty string.

### Examples

```js
object.lookup({ a: { b: 1 } }, 'a.b')
// 1
```

```js
object.lookup(
  { items: [{ name: 'first' }, { name: 'second' }] },
  'items.1.name'
)
// 'second'
```

```js
object.lookup({ a: { b: false } }, 'a.b')
// false

object.lookup({ a: { b: 0 } }, 'a.b')
// 0

object.lookup({ a: { b: null } }, 'a.b')
// null
```

```js
object.lookup({ a: {} }, 'a.b')
// undefined
```

## Path-based access

`get`, `has`, `set` and `unset` share the following rules:

- Paths are parsed with [`path.parse()`](./path.md#parse), so they can be written as JSON Pointers, in dot and bracket notation or as arrays of segments: `'properties.items[0].name'`, `'/properties/items/0/name'` and `['properties', 'items', '0', 'name']` are equivalent. Malformed paths raise a `TypeError`, in production too.
- Only plain objects and arrays are traversed. Any other value, such as a string, a `Date`, a `Map`, a class instance or an object without prototype, has no children.
- Only own properties are followed, so a path never resolves to an inherited value and never reaches a prototype: `toString`, `constructor` or `__proto__` only designate own properties.
- Inherited getters and setters are never invoked. A property is only read once it is known to be own, and its presence is first checked with `Reflect.has()`, so that reactive proxies can track missing keys.
- Array elements are designated by an index without sign or leading zero, as in JSON Pointer. Other array properties, such as `length`, are not children.
- Writes and deletions go through the containers themselves, so reactive proxies observe them. The only exception is described in [`set`](#set).

## get

### Signature

```js
object.get(source, path)
```

### Description

Returns the value at a path, or `undefined` if the path does not exist. The root path returns the source itself.

Unlike [`lookup`](#lookup), only own properties of plain objects and arrays are followed.

### Parameters

| Name | Type | Required | Description |
|------|------|----------|-------------|
| `source` | `*` | yes | The value from which to resolve the path |
| `path` | `string \| string[]` | yes | A path in any format supported by [`path.parse()`](./path.md#parse) |

### Returns

| Type | Description |
|------|-------------|
| `* \| undefined` | The value at `path`, or `undefined` if the path does not exist |

### Throws

A `TypeError` if `path` is malformed.

### Examples

```js
const feature = { properties: { items: [{ name: 'first' }, { name: 'second' }] } }

object.get(feature, 'properties.items[1].name')     // 'second'
object.get(feature, '/properties/items/1/name')     // 'second'
object.get(feature, ['properties', 'items', '1'])   // { name: 'second' }
object.get(feature, '')                             // feature
object.get(feature, 'properties.unknown.name')      // undefined
object.get(feature, 'properties.items.length')      // undefined
object.get(feature, 'toString')                     // undefined
```

## has

### Signature

```js
object.has(source, path)
```

### Description

Returns whether a path exists, that is whether each of its segments designates an own property. A property whose value is `undefined` exists, while an array hole does not. The root path always exists.

The last property of the path is only checked, never read, so its getter is not invoked. The intermediate values are read to traverse the path.

### Parameters

| Name | Type | Required | Description |
|------|------|----------|-------------|
| `source` | `*` | yes | The value from which to resolve the path |
| `path` | `string \| string[]` | yes | A path in any format supported by [`path.parse()`](./path.md#parse) |

### Returns

| Type | Description |
|------|-------------|
| `boolean` | `true` if the path exists |

### Throws

A `TypeError` if `path` is malformed.

### Examples

```js
object.has({ a: { b: undefined } }, 'a.b')   // true
object.has({ a: {} }, 'a.b')                 // false
object.has({ list: [, 1] }, 'list[0]')       // false
object.has({}, 'toString')                   // false
object.has({}, '')                           // true
```

## set

### Signature

```js
object.set(target, path, value)
```

### Description

Assigns a value at a path in place and returns the target.

- Missing intermediate values, as well as `null` or `undefined` ones, are replaced by a new array when the next segment is an array index, and by a new object otherwise. Existing objects and arrays are kept.
- `undefined` is assigned like any other value: it does not remove the property. Use [`unset`](#unset) to remove it.
- Assigning an array element beyond the end of the array leaves holes, without shifting the other elements.
- The root path cannot be replaced, since the target is modified in place.

To prevent prototype pollution, paths containing a `__proto__` segment are rejected before any writes. Other names such as `constructor` or `prototype` are created as own properties, because only own properties are followed.

A missing property is created by assignment, unless the prototype chain defines an accessor or a read-only property with the same name, for instance in an environment that extends `Object.prototype`. Assigning it would then invoke the inherited setter or fail, so the property is defined as an own data property with `Object.defineProperty()` instead. Reactive proxies that do not intercept `defineProperty`, such as Vue reactive objects, do not observe this rare case.

### Parameters

| Name | Type | Required | Description |
|------|------|----------|-------------|
| `target` | `object \| array` | yes | The plain object or array to modify |
| `path` | `string \| string[]` | yes | A path in any format supported by [`path.parse()`](./path.md#parse) |
| `value` | `*` | yes | The value to assign, stored as is |

### Returns

| Type | Description |
|------|-------------|
| `object \| array` | The modified target |

### Throws

An `AssertionError` when assertions are enabled if the target is neither a plain object nor an array, or the path argument is neither a string nor an array.

A `TypeError` in all environments in these cases.

- `path` is malformed, contains a non-string segment or a hole, is the root path or contains a `__proto__` segment,
- the path goes through a value that is not a plain object, an array, `null` or `undefined`,
- a segment designating an array element is not an array index.

### Examples

```js
const target = { properties: { name: 'Paris' } }

object.set(target, 'properties.name', 'Lyon')
object.set(target, '/geometry/coordinates/0', 4.83)
// { properties: { name: 'Lyon' }, geometry: { coordinates: [4.83] } }

object.set({ a: null }, 'a.b', 1)            // { a: { b: 1 } }
object.set({}, "a['01']", 1)                 // { a: { '01': 1 } }
object.set({ a: 1 }, 'a', undefined)         // { a: undefined }

object.set({}, '__proto__.polluted', true)
// TypeError: Unsafe property path: /__proto__/polluted
object.set({ list: [] }, 'list.length', 0)
// TypeError: Cannot set /list/length: length is not an array index
object.set({ a: 'text' }, 'a.b', 1)
// TypeError: Cannot set /a/b: /a is not an object or an array
```

## unset

### Signature

```js
object.unset(target, path)
```

### Description

Removes the property at a path in place and returns the target.

- Nothing happens if the path does not exist: no intermediate value is created.
- An array element is deleted without shifting the others, which leaves a hole, as with Lodash.
- Only own properties are removed, so that a path never reaches a prototype. An own `__proto__` property, such as one created by `JSON.parse()`, can be removed.

### Parameters

| Name | Type | Required | Description |
|------|------|----------|-------------|
| `target` | `object \| array` | yes | The plain object or array to modify |
| `path` | `string \| string[]` | yes | A path in any format supported by [`path.parse()`](./path.md#parse) |

### Returns

| Type | Description |
|------|-------------|
| `object \| array` | The modified target |

### Throws

An `AssertionError` when assertions are enabled if the target is neither a plain object nor an array, or the path argument is neither a string nor an array.

A `TypeError` in all environments if the path is malformed, is the root path, or contains a non-string segment or a hole.

### Examples

```js
const target = { properties: { name: 'Paris', population: 2100000 }, list: ['a', 'b', 'c'] }

object.unset(target, 'properties.population')
object.unset(target, '/list/1')
// { properties: { name: 'Paris' }, list: ['a', <hole>, 'c'] }

object.unset(target, 'missing.name')          // unchanged
object.unset({}, 'constructor.prototype.toString')   // Object.prototype is untouched
```

## isEqual

### Signature

```js
object.isEqual(a, b)
```

### Description

Returns whether two values are structurally equal. It compares the kinds of values that [`clone`](#clone) copies, so a value is equal to its clone, except where `clone` does not preserve the value:

- `clone` skips own `__proto__` properties, which `isEqual` compares, so `JSON.parse('{ "__proto__": 1 }')` differs from its clone.
- `clone` copies subclasses of `Map`, `Set`, `Date`, `RegExp` and `DataView` as instances of the base class, so they differ from their clone. Subclasses of `Array` and of typed arrays keep their prototype.

The comparison follows these rules:

- Primitives are compared with SameValueZero: `NaN` equals `NaN` and `0` equals `-0`.
- Plain objects, class instances and objects without prototype are equal if they have the same prototype and the same own enumerable properties, symbol keys included, with equal values. Key order does not matter. A missing property differs from a property whose value is `undefined`.
- Arrays are equal if they have the same length and equal elements in the same order. A hole differs from an `undefined` element.
- Dates are compared by time value, regular expressions by source and flags.
- Maps are equal if they have the same keys, matched as the map does, that is by reference for objects, with equal values. Insertion order does not matter.
- Sets are equal if their members can be matched one to one, regardless of order, with object members compared structurally.
- `ArrayBuffer`, `DataView` and typed arrays are compared by content, typed arrays of different types being different.
- Any other value, such as a function, a promise, a `File`, a `Blob`, an error or a boxed primitive, is only equal to itself.

Circular references are not supported. Private class fields are not compared.

Unlike the [`compare`](../operators/compare.md) operator, `isEqual` does not normalize values: array order and string case matter.

`isEqual` is not interchangeable with Lodash's `isEqual`, which the `compare` operator currently relies on. The two functions differ on purpose for the following values, where `object.isEqual` returns `false` and Lodash returns `true`:

| Values | `object.isEqual` | Lodash `isEqual` |
|--------|------------------|------------------|
| `new Map([[{ id: 1 }, 'Paris']])` and `new Map([[{ id: 1 }, 'Paris']])` | Map keys are matched by reference, as `clone` keeps them | Map keys are compared structurally |
| `[, 1]` and `[undefined, 1]` | A hole differs from an `undefined` element | Elements are compared by value |
| `Object(1)` and `Object(1)` | Boxed primitives are only equal to themselves | Boxed primitives are compared by value |
| `new Error('a')` and `new Error('a')` | Errors are only equal to themselves | Errors are compared by name and message |

### Parameters

| Name | Type | Required | Description |
|------|------|----------|-------------|
| `a` | `*` | yes | A value |
| `b` | `*` | yes | Another value |

### Returns

| Type | Description |
|------|-------------|
| `boolean` | `true` if the values are structurally equal |

### Examples

```js
object.isEqual({ a: 1, b: [1, 2] }, { b: [1, 2], a: 1 })        // true
object.isEqual([1, 2], [2, 1])                                  // false
object.isEqual({ a: 1 }, { a: 1, b: undefined })                // false
object.isEqual(NaN, NaN)                                        // true
object.isEqual(new Date(0), new Date(0))                        // true
object.isEqual(new Set([{ a: 1 }, 2]), new Set([2, { a: 1 }]))  // true
object.isEqual(/a/g, /a/i)                                      // false

const value = { date: new Date(0), map: new Map([['k', { a: 1 }]]) }
object.isEqual(value, object.clone(value))                      // true
```

## dotify

### Signature

```js
object.dotify(obj)
```

### Description

Flattens a nested object into a single-level object using dot notation keys. Recursively traverses all nested objects and builds a flat key from the path to each leaf value.

### Parameters

| Name | Type | Required | Description |
|------|------|----------|-------------|
| `obj` | `object` | yes | The plain object to flatten |

### Returns

| Type | Description |
|------|-------------|
| `object` | A flat object with dot-notation keys |

### Throws

Development assertions raise an `AssertionError` if `obj` is not a plain object.

### Examples

```js
object.dotify({ a: { b: { c: 1 }, d: 2 }, e: 3 })
// { 'a.b.c': 1, 'a.d': 2, 'e': 3 }

object.dotify({ a: 1, b: 2 })
// { a: 1, b: 2 }

object.dotify({ a: { b: null } })
// { 'a.b': null }

object.dotify({})
// {}
```

## sort

### Signature

```js
object.sort(arr, property, options = {})
```

### Description

Sorts an array of objects by a given string property. Comparison is delegated to `string.compare`, so accented and case-insensitive sorting is applied by default. Does not mutate the input.

### Parameters

| Name | Type | Required | Description |
|------|------|----------|-------------|
| `arr` | `array` | yes | The array to sort |
| `property` | `string` | yes | The property name to sort by. Must resolve to a string value on every item |
| `options` | `object` | no | Comparison options, forwarded to `string.compare` |
| `options.ignoreSpaces` | `boolean` | no | Ignore leading/trailing/multiple spaces when comparing. Defaults to `false` |
| `options.ignoreDiacritics` | `boolean` | no | Ignore diacritics when comparing. Defaults to `true` |
| `options.ignoreCase` | `boolean` | no | Ignore case when comparing. Defaults to `true` |
| `options.locale` | `string` | no | Locale passed to the underlying comparison. Defaults to system locale |

### Returns

| Type | Description |
|------|-------------|
| `array` | A new array sorted by `property` |

### Throws

Development assertions raise an `AssertionError` if `arr` is not an array, if `property` is not a string, if `options` does not conform to the expected schema, or if the resolved property value on any item is not a string.

### Examples

```js
object.sort(
  [{ label: 'zèbre' }, { label: 'étoile' }, { label: 'abricot' }],
  'label'
)
// [{ label: 'abricot' }, { label: 'étoile' }, { label: 'zèbre' }]
```

```js
// Distinguish diacritics
object.sort(
  [{ label: 'ete' }, { label: 'été' }],
  'label',
  { ignoreDiacritics: false }
)
// [{ label: 'ete' }, { label: 'été' }]
```
