---
title: Registry
description: Generic named registry for storing and retrieving values by key.
---

# Registry

A generic, named registry for storing and retrieving values by string keys. Values can be objects, instances, classes, functions, or any other defined value.

Subclasses can override `_validateEntry(key, value)` to add validation and `_set(key, value)` to customize writes. `_firstKey()` retrieves the oldest key in insertion order without copying the entries. These methods are extension points; prefer the public methods for normal use.

## Constructor

### Signature

```js
new Registry(name = 'registry')
```

### Parameters

| Name | Type | Required | Default | Description |
|---|---|---|---|---|
| `name` | `string` | no | `'registry'` | Non-empty registry name, used in error messages |

### Examples

```js
import { Registry } from '@kalisio/common-core/structures'

const registry = new Registry('layers')
```

## Properties

| Name | Type | Readonly | Description |
|---|---|---|---|
| `name` | `string` | yes | Registry name. |
| `size` | `number` | yes | Number of registered entries. |

## Methods

### register

Adds a new entry. Throws if the key is already registered. The key must be a non-empty string, and the value must not be `null` or `undefined`.

#### Signature

```js
registry.register(key, value)
```

#### Parameters

| Name | Type | Required | Default | Description |
|---|---|---|---|---|
| `key` | `string` | yes | — | Non-empty entry key. |
| `value` | `any` | yes | — | Value to register, excluding `null` and `undefined`. |

#### Returns

The registered `value`.

#### Examples

```js
registry.register('osm', { type: 'tile' })
registry.register('active', false)

registry.register('osm', {})
// Error: [layers] entry already registered: osm
```

### replace

Replaces an existing entry. Throws if the key is not registered. Replacing a value preserves its position in insertion order.

#### Signature

```js
registry.replace(key, value)
```

#### Parameters

| Name | Type | Required | Default | Description |
|---|---|---|---|---|
| `key` | `string` | yes | — | Key of an existing entry. |
| `value` | `any` | yes | — | Replacement value, excluding `null` and `undefined`. |

#### Returns

The replacement `value`.

#### Examples

```js
registry.replace('osm', { type: 'vector' })

registry.replace('missing', {})
// Error: [layers] entry not registered: missing
```

### get and has

`get()` returns the stored value or `undefined` if the key is absent. `has()` returns a boolean without changing the registry.

#### Signature

```js
registry.get(key)
registry.has(key)
```

#### Parameters

| Name | Type | Required | Default | Description |
|---|---|---|---|---|
| `key` | `string` | yes | — | Non-empty entry key. |

#### Examples

```js
registry.get('osm') // { type: 'vector' }
registry.has('osm') // true
registry.get('missing') // undefined
registry.has('missing') // false
```

### keys, values and entries

Return arrays in insertion order. These arrays are snapshots, not live iterators; stored object values retain their references.

#### Signature

```js
registry.keys()
registry.values()
registry.entries()
```

| Method | Returns |
|--------|---------|
| `keys()` | `string[]` |
| `values()` | `any[]` |
| `entries()` | `[string, any][]` |

#### Examples

```js
const sources = new Registry('sources')
sources.register('osm', 1)
sources.register('satellite', 2)

sources.keys() // ['osm', 'satellite']
sources.values() // [1, 2]
sources.entries() // [['osm', 1], ['satellite', 2]]
```

### unregister and clear

`unregister(key)` removes an entry and returns `true` if it existed, or `false` otherwise. `clear()` removes all entries and returns `undefined`.

#### Signature

```js
registry.unregister(key)
registry.clear()
```

#### Examples

```js
registry.unregister('osm') // true
registry.unregister('osm') // false
registry.clear()
registry.size // 0
```

## Examples

```js
class CommandRegistry extends Registry {
  _validateEntry (key, command) {
    super._validateEntry(key, command)
    // Add command-specific validation here.
  }
}
```
