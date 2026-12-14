---
title: compare
description: Deep comparison of two objects or arrays, with optional normalization options.
---

# compare

Deeply compares two objects or arrays after normalizing them. Returns whether they are equal and a detailed diff of their differences. Differences are reported using dot notation for object keys (`a.b.c`) and bracket notation for array indices (`[0]`, `[1][2].key`).

Equality and difference detection use the same [structural equality rules](../utilities/object.md#isequal) as `object.isEqual`. Normalization sorts arrays it visits and leaves Maps and Sets intact. Map entries match one to one by key and value, and Set members match one to one by value. Insertion order is irrelevant in either collection. Arrays inside those collections retain their original order.

A hole and an explicit `undefined` at the same normalized array index produce a missing or extra path. A difference in array length also produces missing or extra indices, including trailing holes. Changes inside Maps and Sets are reported as updates at the path of the containing value. An update to the root, such as a change from an array to a plain object, uses the empty string as its path.

Structural comparison requires matching prototypes and compares boxed primitives and errors by reference. DataViews compare by their visible bytes. Circular references are unsupported.

## Signature

```js
compare (obj1, obj2, options = {})
```

## Parameters

| Name | Type | Required | Default | Description |
|---|---|---|---|---|
| `obj1` | `object \| array` | yes | — | The reference object or array |
| `obj2` | `object \| array` | yes | — | The object or array to compare against |
| `options` | `object` | no | `{}` | Normalization options passed to `object.normalize` |
| `options.ignoredKeys` | `string[]` | no | — | Keys to ignore during comparison |
| `options.ignoreCase` | `boolean` | no | — | Ignore case on string values |
| `options.ignoreDiacritics` | `boolean` | no | — | Ignore diacritics on string values |
| `options.ignoreSpaces` | `boolean` | no | — | Normalize whitespace on string values |

## Returns

| Type | Description |
|------|-------------|
| `object` | Result object with `isEqual` and `differences` |
| `result.isEqual` | `boolean` — whether the two inputs are equal after normalization |
| `result.differences.missing` | `string[]` — paths present in `obj1` but not in `obj2` |
| `result.differences.extra` | `string[]` — paths present in `obj2` but not in `obj1` |
| `result.differences.updated` | `{ path, oldValue, newValue }[]` — paths with different values |

## Throws

Development assertions raise an `AssertionError` if `obj1` or `obj2` is not a plain object or array.

## Examples

```js
// Simple object comparison
compare({ a: 1, b: 2 }, { a: 1, b: 3 })
// {
//   isEqual: false,
//   differences: {
//     missing: [],
//     extra: [],
//     updated: [{ path: 'b', oldValue: 2, newValue: 3 }]
//   }
// }
```

```js
// Key order does not matter
compare({ b: 2, a: 1 }, { a: 1, b: 2 })
// { isEqual: true, differences: { missing: [], extra: [], updated: [] } }
```

```js
// Nested differences
compare({ a: { b: 1, c: 2 } }, { a: { b: 1 } })
// {
//   isEqual: false,
//   differences: {
//     missing: ['a.c'],
//     extra: [],
//     updated: []
//   }
// }
```

```js
// Array comparison
compare([{ a: 1 }, { b: 2 }], [{ a: 99 }, { b: 2 }, { c: 3 }])
// {
//   isEqual: false,
//   differences: {
//     missing: [],
//     extra: ['[2]'],
//     updated: [{ path: '[0].a', oldValue: 1, newValue: 99 }]
//   }
// }
```

```js
// With normalization options
compare({ a: 'Héllo' }, { a: 'hello' }, { ignoreCase: true, ignoreDiacritics: true })
// { isEqual: true, differences: { missing: [], extra: [], updated: [] } }
```

```js
// Ignored keys
compare({ a: 1, b: 'foo' }, { a: 1, b: 'bar' }, { ignoredKeys: ['b'] })
// { isEqual: true, differences: { missing: [], extra: [], updated: [] } }
```
