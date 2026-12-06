---
title: path
description: Parse, convert and compare object property paths written as JSON Pointers, dot and bracket notation or arrays of segments.
---

# path

Parse, convert and compare object property paths. A path is normalized into an array of string segments, 
whatever its input format.

These functions only handle path syntax: they never read or modify objects. See 
[path syntax and object safety](#path-syntax-and-object-safety) before using a path to access an object.

**Path formats**

The input format is determined as follows, in this order:

| Input | Format |
|-------|--------|
| An array | Segments. Every item must be a string and is kept as is. |
| `''` | Root path, like `[]`. |
| A string starting with `/` | [JSON Pointer](https://www.rfc-editor.org/rfc/rfc6901) |
| Any other string | Dot and bracket notation |

**JSON Pointer.** Segments follow each `/`. In a segment, `~1` stands for `/` and `~0` for `~`; 
any other `~` is invalid. `'/'` is a path made of one empty segment, and `'/a//b'` contains 
an empty segment between `a` and `b`. Only the JSON string representation is supported, not 
the URI fragment representation such as `#/a%20b`.

**Dot and bracket notation.** This format follows the Lodash path conventions, but rejects 
the malformed paths that Lodash accepts silently:

- Property names are separated by dots: `properties.name`. A dot is always followed by a 
property name, so `.a`, `a.`, `a..b` and `a.[0]` are invalid.
- An unquoted property name cannot be empty and cannot contain `.`, `[`, `]`, `/` or `\`. 
Spaces and other characters are part of the name: `first name.value` is `['first name', 'value']`.
- Brackets contain either an array index or a quoted property name. An array index is a non-negative 
integer without leading zeros, as in JSON Pointer: `items[0]` and `items[10]` are valid, `items[01]`, 
`items[-1]`, `items[1.5]` and `items[]` are not. `items.0` is also valid.
- Quoted property names are delimited by single or double quotes, and can contain any character, 
including dots, brackets and slashes: `['a.b']`, `["a/b"]`, `['']`. Inside quotes, a backslash escapes 
the next character, so `['it\'s']` is `it's` and `['back\\slash']` is `back\slash`.
- A path can start with a bracket: `[0].name`.

Use a quoted name for a property whose name contains a literal dot or starts with `/`: `"['a.b']"` 4
nd `"['/a']"` are single segments, while `'a.b'` has two segments and `'/a'` is a JSON Pointer. Slashes 
and backslashes must be quoted so that a JSON Pointer missing its leading slash, such as `'properties/name'`, 
or an escape attempt, such as `'a\.b'`, is rejected rather than silently read as a property name.

**Path syntax and object safety**

A syntactically valid path can contain any property name, including `__proto__`, `constructor`, 
`prototype` or names inherited from `Object.prototype` such as `toString`. These functions do not 
reject them, since they only describe paths: `path.parse('__proto__.polluted')` returns 
`['__proto__', 'polluted']`.

Code that uses a path to access an object must check the segments for that purpose.
[`object.get()`, `object.has()`, `object.set()` and `object.unset()`](./object.md#path-based-access) apply the following rules:

- Before assigning a property, reject at least `__proto__`, whose assignment replaces the prototype 
instead of creating a property.
- When reading or traversing, only follow own properties, for instance with `Object.hasOwn()`, so 
that `constructor`, `prototype` or `toString` never resolve to inherited values.
- [`is.safePropertyName()`](../predicates/is.md#safepropertyname) rejects these names, the empty name 
and names inherited from `Object.prototype`. It suits keys chosen by the program, but rejects names 
that are valid in JSON data, such as `''` or `toString`.

Filesystem predicates such as [`is.safePathSegment()`](../predicates/is.md#safepathsegment) do not 
apply to property paths: `.`, `..`, `/` and `\` are valid property names.

## parse

### Signature

```js
path.parse(value)
```

### Description

Normalizes a path into an array of string segments. Array indices are returned as strings.
The root path returns an empty array.

A new array is always returned: the supplied array is copied and never modified.

### Parameters

| Name | Type | Required | Description |
|------|------|----------|-------------|
| `value` | `string \| string[]` | yes | A JSON Pointer, a path in dot and bracket notation, or an array of segments |

### Returns

| Type | Description |
|------|-------------|
| `string[]` | The path segments |

### Throws

An `AssertionError` when assertions are enabled if `value` is neither a string nor an array.
A `TypeError` in all environments if an array contains non-string segments or holes, or if a
string path is malformed. Syntax errors in dot and bracket notation include the error position.

### Examples

```js
path.parse('properties.items[0].name')
path.parse('/properties/items/0/name')
path.parse(['properties', 'items', '0', 'name'])
// ['properties', 'items', '0', 'name']

path.parse('')                    // []
path.parse('/')                   // ['']
path.parse('/a~1b/c~0d')          // ['a/b', 'c~d']
path.parse("['a.b'].c")           // ['a.b', 'c']
path.parse('[0].name')            // ['0', 'name']

path.parse('a..b')
// TypeError: Invalid property path "a..b": missing property name at position 2
path.parse('items[01]')
// TypeError: Invalid property path "items[01]": expected an array index or a quoted property name at position 6
path.parse('properties/name')
// TypeError: Invalid property path "properties/name": property names containing / or \ must be quoted at position 0
path.parse('/a~2')
// TypeError: Invalid JSON Pointer: /a~2
```

## toPointer

### Signature

```js
path.toPointer(value)
```

### Description

Converts a path in any supported format into a JSON Pointer, escaping `~` as `~0` and `/` 
as `~1`. The root path returns `''`.

`path.parse(path.toPointer(value))` returns the segments of `value`, and a valid JSON 
Pointer is returned unchanged.

### Parameters

| Name | Type | Required | Description |
|------|------|----------|-------------|
| `value` | `string \| string[]` | yes | A path in any supported format |

### Returns

| Type | Description |
|------|-------------|
| `string` | The JSON Pointer |

### Throws

The same errors as [`parse`](#parse).

### Examples

```js
path.toPointer('properties.items[0].name')     // '/properties/items/0/name'
path.toPointer(['properties', 'a/b', 'a~b'])   // '/properties/a~1b/a~0b'
path.toPointer("['a.b'].c")                    // '/a.b/c'
path.toPointer([])                             // ''
path.toPointer([''])                           // '/'
```

## isWithin

### Signature

```js
path.isWithin(value, ancestor)
```

### Description

Returns whether a path is equal to another path or one of its descendants. Paths are compared 
segment by segment, never as raw strings, so the two paths can use different formats. Every 
path is within the root path.

### Parameters

| Name | Type | Required | Description |
|------|------|----------|-------------|
| `value` | `string \| string[]` | yes | The path to test |
| `ancestor` | `string \| string[]` | yes | The path that may contain `value` |

### Returns

| Type | Description |
|------|-------------|
| `boolean` | `true` if `value` is `ancestor` or one of its descendants |

### Throws

The same errors as [`parse`](#parse), for either path.

### Examples

```js
path.isWithin('/properties/name', '/properties')        // true
path.isWithin('/properties', '/properties')             // true
path.isWithin('/properties2', '/properties')            // false
path.isWithin('/properties/name', '')                   // true
path.isWithin('properties.items[0]', '/properties')     // true
path.isWithin('/a~1b', '/a')                            // false
```

## overlaps

### Signature

```js
path.overlaps(value, other)
```

### Description

Returns whether two paths are equal or one of them is an ancestor of the other, which is the 
case when a change at one path can affect the value at the other. Paths are compared segment 
by segment and can use different formats.

### Parameters

| Name | Type | Required | Description |
|------|------|----------|-------------|
| `value` | `string \| string[]` | yes | A path |
| `other` | `string \| string[]` | yes | Another path |

### Returns

| Type | Description |
|------|-------------|
| `boolean` | `true` if either path is within the other |

### Throws

The same errors as [`parse`](#parse), for either path.

### Examples

```js
path.overlaps('/properties', 'properties.name')                 // true
path.overlaps('/properties/name', '/properties')                // true
path.overlaps('/properties/name', '/properties/description')    // false
path.overlaps('', '/properties/name')                           // true
```
