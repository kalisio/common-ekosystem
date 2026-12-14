---
title: is
description: Predicate helpers for checking values, types, ranges, collections, and common JavaScript objects.
---

# is

Predicate helpers returning `true` when a value matches the expected condition and `false` otherwise.

Import the predicates as a group. Each predicate accepts a value of any type and returns a boolean. Development assertions check constraints on additional arguments, such as range bounds and validators.

```js
import { is } from '@kalisio/common-core/predicates'
```

## Values

### defined

Checks whether a value is neither `null` nor `undefined`.

#### Signature

```js
is.defined(value)
```

#### Examples

```js
is.defined(0)         // true
is.defined(false)     // true
is.defined(null)      // false
is.defined(undefined) // false
```

### nil

Checks whether a value is `null` or `undefined`.

#### Signature

```js
is.nil(value)
```

#### Examples

```js
is.nil(null)      // true
is.nil(undefined) // true
is.nil(0)         // false
```

## Objects

### safePropertyName

Accepts a non-blank string as a single JavaScript property name. Rejects `__proto__`, `constructor`, `prototype`, and names defined on `Object.prototype`, such as `toString` and `hasOwnProperty`. The check is case-sensitive. Dots and internal spaces are allowed as literal characters. For a dotted property path, validate each component separately.

#### Signature

```js
is.safePropertyName(value)
```

#### Examples

```js
is.safePropertyName('display name') // true
is.safePropertyName('toString')     // false
is.safePropertyName('__proto__')    // false
```

### object

Checks whether a value is a JavaScript object.

Unlike plainObject, this predicate also accepts arrays, class instances, and built-in object types such as `Date`, `Map`, and `Set`.

#### Signature

```js
is.object(value)
```

#### Examples

```js
is.object({ name: 'Alice' })
// true
is.object([1, 2])
// true
is.object(new Date())
// true
is.object(new Map())
// true
is.object(null)
// false
is.object('foo')
// false

// Class instances are considered objects.

class Foo {}
is.object(new Foo())
// true
is.plainObject(new Foo())
// false
```

### plainObject

Checks whether a value is a plain object created with the standard `Object` constructor.

#### Signature

```js
is.plainObject(value)
```

#### Examples

```js
is.plainObject({ name: 'Alice' })
// true
is.plainObject([1, 2])
// false
is.plainObject(new Date())
// false
is.plainObject(new Map())
// false
is.plainObject(null)
// false
is.plainObject('foo')
// false
```

### classInstance

Checks whether a value is an instance of a class, as opposed to a plain object.

Built-in objects such as arrays, `Date`, `RegExp`, `Map`, `Set`, `Error` or `Promise` are not considered class instances, nor are instances of classes extending them.

#### Signature

```js
is.classInstance(value)
```

#### Examples

```js
class Shape {}

is.classInstance(new Shape()) // true
is.classInstance({})          // false
is.classInstance(new Date())  // false
is.classInstance([])          // false
```

### instanceOf

Checks whether a value is an instance of a class, subclasses included.

#### Signature

```js
is.instanceOf(value, constructor)
```

#### Parameters

| Name | Type | Required | Default | Description |
|---|---|---|---|---|
| `value` | `any` | yes | — | Value to test |
| `constructor` | `function` | yes | — | Constructor for the instanceof check |

#### Examples

```js
class Shape {}
class Circle extends Shape {}

is.instanceOf(new Circle(), Shape) // true
is.instanceOf(new Date(), Date)    // true
is.instanceOf({}, Shape)           // false
```

`constructor` must be a function.

### symbol

Checks whether a value is a JavaScript primitive symbol.

#### Signature

```js
is.symbol(value)
```

#### Examples

```js
is.symbol(Symbol('id'))   // true
is.symbol(Symbol.for('id')) // true
is.symbol(Symbol.iterator)  // true

is.symbol('id')             // false
is.symbol(Object(Symbol())) // false
is.symbol(null)             // false
is.symbol(undefined)        // false
```

### emptyObject

Checks whether a value is a plain object with no enumerable own properties.

#### Signature

```js
is.emptyObject(value)
```

#### Examples

```js
is.emptyObject({}) // true
```

### nonEmptyObject

Checks whether a value is a plain object with at least one enumerable own property.

#### Signature

```js
is.nonEmptyObject(value)
```

#### Examples

```js
is.nonEmptyObject({ id: 1 }) // true
```

## Booleans

### boolean

Checks whether a value is a boolean.

#### Signature

```js
is.boolean(value)
```

#### Examples

```js
is.boolean(false) // true
```

### booleanTrue

Checks whether a value is exactly `true`.

#### Signature

```js
is.booleanTrue(value)
```

#### Examples

```js
is.booleanTrue(true) // true
```

### booleanFalse

Checks whether a value is exactly `false`.

#### Signature

```js
is.booleanFalse(value)
```

#### Examples

```js
is.booleanFalse(false) // true
```

## Strings

### string

Checks whether a value is a string.

#### Signature

```js
is.string(value)
```

#### Examples

```js
is.string('Paris') // true
```

### emptyString

Checks whether a value is an empty or whitespace-only string.

#### Signature

```js
is.emptyString(value)
```

#### Examples

```js
is.emptyString('  ') // true
```

### nonEmptyString

Checks whether a value is a string containing at least one non-whitespace character.

#### Signature

```js
is.nonEmptyString(value)
```

#### Examples

```js
is.nonEmptyString('Paris') // true
```

### char

Checks whether a value is a string containing exactly one Unicode code point.

#### Signature

```js
is.char(value)
```

#### Examples

```js
is.char('a')  // true
is.char('😀') // true
is.char('ab') // false
is.char('')   // false
```

### hex

Checks whether a value is a non-empty hexadecimal string with an even number of characters.

#### Signature

```js
is.hex(value)
```

#### Examples

```js
is.hex('deadbeef') // true
is.hex('ff')       // true
is.hex('abc')      // false
is.hex('0xff')     // false
```

### dataUri

Checks whether a string starts with `data:` and contains
the `;base64,` marker.

::: info

This predicate does not validate the Base64 payload.

:::

#### Signature

```js
is.dataUri(value)
```

#### Examples

```js
is.dataUri('data:text/plain;base64,SGk=') // true
```

### url

Checks whether a value is a valid URL according to the WHATWG URL standard.

Accepts standard URLs with or without a host, including `http:`, `https:`, `mailto:`, `file:` and `data:` URLs.

An optional list of protocols can be provided to restrict accepted URLs. Protocol names must include the trailing colon (`:`).

#### Signature

```js
is.url(value, protocols)
```

#### Parameters

| Name | Type | Required | Default | Description |
|---|---|---|---|---|
| `value` | `any` | yes | — | Value to test |
| `protocols` | `string[]` | no | — | Allowed protocols including the trailing colon |

#### Examples

```js
is.url('https://example.com') // true
is.url('mailto:user@example.com') // true
is.url('file:///tmp/file.txt') // true
is.url('data:text/plain,hello') // true

is.url('https://example.com', ['http:', 'https:']) // true
is.url('mailto:user@example.com', ['http:', 'https:']) // false

is.url('example.com') // false
is.url('/foo/bar') // false
```

### authorityUrl

Checks whether a value is a valid URL using the `scheme://authority` form with a non-empty authority.

Standard single-host URLs are validated with `URL.canParse()`. Multi-host authorities, such
as MongoDB replica-set URLs, are also supported.

Credentials are allowed on the first host only. Commas in credentials must be percent-encoded.

URLs without an authority, such as `mailto:` and `file:///` URLs, are rejected.

This predicate does not restrict URL schemes or guarantee that a URL is safe to fetch.

#### Signature

```js
is.authorityUrl(value)
```

#### Examples

```js
is.authorityUrl('https://example.com') // true
is.authorityUrl('s3://bucket/path/to/file') // true
is.authorityUrl('mongodb://h1:27017,h2:27017/db') // true
is.authorityUrl('mongodb://user:pass@h1:27017,h2:27017/db') // true

is.authorityUrl('mailto:user@example.com') // false
is.authorityUrl('file:///tmp/file.txt') // false
is.authorityUrl('example.com') // false
is.authorityUrl('/foo/bar') // false
```

### fetchableUrl

Checks whether a value is a URL or URL reference using a protocol commonly supported by the Fetch API.

Accepts `http:`, `https:`, `blob:` and `data:` URLs, including `URL` instances.

In browser environments, relative references are resolved against `document.baseURI`, falling back to `location.href`. Absolute URLs are supported in both browser and Node.js environments.

Rejects unsupported protocols, malformed URLs, and empty values.

This predicate only validates URL syntax and protocols. It does not guarantee that the resource exists, is accessible, or can be successfully fetched.

#### Signature

```js
is.fetchableUrl(value)
```

#### Examples

```js
is.fetchableUrl('https://example.com/data.json') // true
is.fetchableUrl('data:text/plain,hello') // true
is.fetchableUrl('blob:https://example.com/123456') // true
is.fetchableUrl(new URL('https://example.com')) // true

is.fetchableUrl('file:///tmp/file.txt') // false
is.fetchableUrl('mailto:user@example.com') // false
is.fetchableUrl('javascript:alert(1)') // false
is.fetchableUrl('') // false
```

Relative URLs are supported in browser environments:

```js
// Assuming document.baseURI is 'https://example.com/app/'
is.fetchableUrl('/api/data.json') // true
is.fetchableUrl('./data.json') // true
is.fetchableUrl('//cdn.example.com/image.png') // true
```

In Node.js, relative URLs are rejected when no browser base URI is available:

```js
is.fetchableUrl('/api/data.json') // false
is.fetchableUrl('https://example.com/api/data.json') // true
```

### email

Checks whether a value is a valid email address according to the predicate validation rules and length limits.

#### Signature

```js
is.email(value)
```

#### Examples

```js
is.email('user@example.org') // true
```

## Paths and file names

These predicates validate the string as supplied. They do not decode URL escapes, normalize Unicode, resolve symbolic links, check filesystem permissions, or enforce filesystem-specific length limits. If an input arrives encoded, validate the decoded form before using it. For filesystem access, separately enforce containment within the approved directory, including after resolving links.

### safePathSegment

Accepts a non-blank string containing neither slash (`/` or `\\`) nor a Unicode control character (category `Cc`, including NUL, DEL, and C1 controls). The special segments `.` and `..` are rejected. For portable filesystem names, use the stricter predicates below.

#### Signature

```js
is.safePathSegment(value)
```

#### Examples

```js
is.safePathSegment('.git')   // true
is.safePathSegment('..')     // false
is.safePathSegment('a/b')    // false
```

### safeFileName

Requires a safe path segment. Also rejects `< > : " | ? *`, leading or trailing ASCII spaces, trailing periods, and Windows device names regardless of case, including when followed by an extension. The reserved names include `CON`, `PRN`, `AUX`, `NUL`, `CONIN$`, `CONOUT$`, and `COM` or `LPT` followed by `1` through `9` or `¹`, `²`, or `³`. Leading periods and internal spaces are allowed. [Windows naming rules](https://learn.microsoft.com/en-us/windows/win32/fileio/naming-a-file) · [Leading and trailing spaces](https://learn.microsoft.com/en-us/troubleshoot/windows-client/shell-experience/file-folder-name-whitespace-characters)

#### Signature

```js
is.safeFileName(value)
```

#### Examples

```js
is.safeFileName('.env')       // true
is.safeFileName('report.pdf') // true
is.safeFileName('NUL.txt')    // false
is.safeFileName('report.')    // false
```

### safeDirectoryName

Applies the same portable naming constraints as `safeFileName` to a single directory name.

#### Signature

```js
is.safeDirectoryName(value)
```

#### Examples

```js
is.safeDirectoryName('2026 reports') // true
is.safeDirectoryName('archive/2026') // false
```

### safeRelativePath

Accepts one or more safe path segments separated by `/`. Leading, trailing, or repeated separators create empty segments and are rejected. Backslashes, Windows drive prefixes such as `C:`, and literal `.` and `..` segments are also rejected. To use a path on Windows or require portable names, also validate every segment with `safeFileName` or `safeDirectoryName`. Windows can normalize otherwise valid lexical segments before accessing the filesystem.

#### Signature

```js
is.safeRelativePath(value)
```

#### Examples

```js
is.safeRelativePath('reports/2026/summary.pdf') // true
is.safeRelativePath('/reports/summary.pdf')     // false
is.safeRelativePath('reports/../summary.pdf')   // false
is.safeRelativePath('reports//summary.pdf')     // false
```

## Regular expressions

### regularExpression

Checks whether a value is a `RegExp` instance.

#### Signature

```js
is.regularExpression(value)
```

#### Examples

```js
is.regularExpression(/abc/) // true
```

## Numbers

### number

Checks whether a value is a finite number.

`NaN`, `Infinity`, and `-Infinity` are rejected.

#### Signature

```js
is.number(value)
```

#### Examples

```js
is.number(42)        // true
is.number(1.5)       // true
is.number(NaN)       // false
is.number(Infinity)  // false
```

### positive

Checks whether a value is a finite number strictly greater than zero.

#### Signature

```js
is.positive(value)
```

#### Examples

```js
is.positive(1) // true
is.positive(0) // false
```

### nonPositive

Checks whether a value is a finite number less than or equal to zero.

#### Signature

```js
is.nonPositive(value)
```

#### Examples

```js
is.nonPositive(-1) // true
is.nonPositive(0)  // true
is.nonPositive(1)  // false
```

### negative

Checks whether a value is a finite number strictly less than zero.

#### Signature

```js
is.negative(value)
```

#### Examples

```js
is.negative(-1) // true
is.negative(0)  // false
```

### nonNegative

Checks whether a value is a finite number greater than or equal to zero.

#### Signature

```js
is.nonNegative(value)
```

#### Examples

```js
is.nonNegative(1)  // true
is.nonNegative(0)  // true
is.nonNegative(-1) // false
```

### infinity

Checks whether a value is positive or negative infinity.

#### Signature

```js
is.infinity(value)
```

#### Examples

```js
is.infinity(Infinity)  // true
is.infinity(-Infinity) // true
is.infinity(0)         // false
```

### positiveInfinity

Checks whether a value is positive infinity.

#### Signature

```js
is.positiveInfinity(value)
```

#### Examples

```js
is.positiveInfinity(Infinity)  // true
is.positiveInfinity(-Infinity) // false
```

### negativeInfinity

Checks whether a value is negative infinity.

#### Signature

```js
is.negativeInfinity(value)
```

#### Examples

```js
is.negativeInfinity(-Infinity) // true
is.negativeInfinity(Infinity)  // false
```

## Ranges

### inRange

Checks whether a finite number belongs to the inclusive range `[min, max]`.

Throws when `max < min`.

#### Signature

```js
is.inRange(value, min, max)
```

#### Parameters

| Name | Type | Required | Default | Description |
|---|---|---|---|---|
| `value` | `any` | yes | — | Value to test |
| `min` | `number` | yes | — | Lower bound |
| `max` | `number` | yes | — | Upper bound |

#### Examples

```js
is.inRange(1, 0, 2) // true
```

### inRangeExclusive

Checks whether a finite number belongs to the exclusive range `(min, max)`.

Throws when `max <= min`.

#### Signature

```js
is.inRangeExclusive(value, min, max)
```

#### Parameters

| Name | Type | Required | Default | Description |
|---|---|---|---|---|
| `value` | `any` | yes | — | Value to test |
| `min` | `number` | yes | — | Lower bound |
| `max` | `number` | yes | — | Upper bound |

#### Examples

```js
is.inRangeExclusive(1, 0, 2) // true
```

### inRangeExclusiveMin

Checks whether a finite number belongs to the range `(min, max]`.

Throws when `max <= min`.

#### Signature

```js
is.inRangeExclusiveMin(value, min, max)
```

#### Parameters

| Name | Type | Required | Default | Description |
|---|---|---|---|---|
| `value` | `any` | yes | — | Value to test |
| `min` | `number` | yes | — | Lower bound |
| `max` | `number` | yes | — | Upper bound |

#### Examples

```js
is.inRangeExclusiveMin(1, 0, 2) // true
```

### inRangeExclusiveMax

Checks whether a finite number belongs to the range `[min, max)`.

Throws when `max <= min`.

#### Signature

```js
is.inRangeExclusiveMax(value, min, max)
```

#### Parameters

| Name | Type | Required | Default | Description |
|---|---|---|---|---|
| `value` | `any` | yes | — | Value to test |
| `min` | `number` | yes | — | Lower bound |
| `max` | `number` | yes | — | Upper bound |

#### Examples

```js
is.inRangeExclusiveMax(1, 0, 2) // true
```

## Integers

### integer

Checks whether a value is a [safe integer](https://developer.mozilla.org/fr/docs/Web/JavaScript/Reference/Global_Objects/Number/isSafeInteger).

#### Signature

```js
is.integer(value)
```

#### Examples

```js
is.integer(3) // true
```

### positiveInteger

Checks whether a value is an integer strictly greater than zero.

#### Signature

```js
is.positiveInteger(value)
```

#### Examples

```js
is.positiveInteger(1) // true
```

### nonPositiveInteger

Checks whether a value is an integer less than or equal to zero.

#### Signature

```js
is.nonPositiveInteger(value)
```

#### Examples

```js
is.nonPositiveInteger(0) // true
```

### negativeInteger

Checks whether a value is an integer strictly less than zero.

#### Signature

```js
is.negativeInteger(value)
```

#### Examples

```js
is.negativeInteger(-1) // true
```

### nonNegativeInteger

Checks whether a value is an integer greater than or equal to zero.

#### Signature

```js
is.nonNegativeInteger(value)
```

#### Examples

```js
is.nonNegativeInteger(0) // true
```

## Dates

### date

Checks whether a value is a valid `Date` instance.

#### Signature

```js
is.date(value)
```

#### Examples

```js
is.date(new Date())          // true
is.date(new Date('invalid')) // false
is.date(Date.now())          // false
```

## Arrays

### array

Checks whether a value is an array.

#### Signature

```js
is.array(value)
```

#### Examples

```js
is.array([1, 2]) // true
```

### emptyArray

Checks whether a value is an empty array.

#### Signature

```js
is.emptyArray(value)
```

#### Examples

```js
is.emptyArray([]) // true
```

### nonEmptyArray

Checks whether a value is a non-empty array.

#### Signature

```js
is.nonEmptyArray(value)
```

#### Examples

```js
is.nonEmptyArray([1]) // true
```

### arrayOfLength

Checks whether an array has exactly the requested length.

`length` must be a non-negative integer.

#### Signature

```js
is.arrayOfLength(value, length)
```

#### Parameters

| Name | Type | Required | Default | Description |
|---|---|---|---|---|
| `value` | `any` | yes | — | Value to test |
| `length` | `number` | yes | — | Exact array length |

#### Examples

```js
is.arrayOfLength([1, 2], 2) // true
```

### arrayOfLengthAtLeast

Checks whether an array has at least `minLength` elements.

`minLength` must be a non-negative integer.

#### Signature

```js
is.arrayOfLengthAtLeast(value, minLength)
```

#### Parameters

| Name | Type | Required | Default | Description |
|---|---|---|---|---|
| `value` | `any` | yes | — | Value to test |
| `minLength` | `number` | yes | — | Minimum array length |

#### Examples

```js
is.arrayOfLengthAtLeast([1, 2], 2) // true
```

### arrayOfLengthAtMost

Checks whether an array has at most `maxLength` elements.

`maxLength` must be a non-negative integer.

#### Signature

```js
is.arrayOfLengthAtMost(value, maxLength)
```

#### Parameters

| Name | Type | Required | Default | Description |
|---|---|---|---|---|
| `value` | `any` | yes | — | Value to test |
| `maxLength` | `number` | yes | — | Maximum array length |

#### Examples

```js
is.arrayOfLengthAtMost([1, 2], 2) // true
```

### arrayOfLengthBetween

Checks whether an array length belongs to the inclusive range `[minLength, maxLength]`.

Both bounds must be non-negative integers and `minLength` must be less than or equal to `maxLength`.

#### Signature

```js
is.arrayOfLengthBetween(value, minLength, maxLength)
```

#### Parameters

| Name | Type | Required | Default | Description |
|---|---|---|---|---|
| `value` | `any` | yes | — | Value to test |
| `minLength` | `number` | yes | — | Minimum array length |
| `maxLength` | `number` | yes | — | Maximum array length |

#### Examples

```js
is.arrayOfLengthBetween([1, 2], 2, 4) // true
```

### arrayOf

Checks whether a value is an array whose items all match a validator.

An empty array is considered valid.

#### Signature

```js
is.arrayOf(value, validator)
```

#### Parameters

| Name | Type | Required | Default | Description |
|---|---|---|---|---|
| `value` | `any` | yes | — | Value to test |
| `validator` | `function` | yes | — | Predicate called by Array.every |

#### Examples

```js
is.arrayOf([1, 2, 3], is.number) // true
is.arrayOf([1, '2', 3], is.number) // false
is.arrayOf([], is.number) // true
```

`validator` must be a function.

### nonEmptyArrayOf

Checks whether a value is a non-empty array whose items all match a validator.

#### Signature

```js
is.nonEmptyArrayOf(value, validator)
```

#### Parameters

| Name | Type | Required | Default | Description |
|---|---|---|---|---|
| `value` | `any` | yes | — | Value to test |
| `validator` | `function` | yes | — | Predicate called by Array.every |

#### Examples

```js
is.nonEmptyArrayOf([1, 2, 3], is.number) // true
is.nonEmptyArrayOf([1, '2', 3], is.number) // false
is.nonEmptyArrayOf([], is.number) // false
```

`validator` must be a function.

## Maps

### map

Checks whether a value is a `Map`.

#### Signature

```js
is.map(value)
```

#### Examples

```js
is.map(new Map()) // true
```

### emptyMap

Checks whether a value is an empty `Map`.

#### Signature

```js
is.emptyMap(value)
```

#### Examples

```js
is.emptyMap(new Map()) // true
```

### nonEmptyMap

Checks whether a value is a non-empty `Map`.

#### Signature

```js
is.nonEmptyMap(value)
```

#### Examples

```js
is.nonEmptyMap(new Map([['a', 1]])) // true
```

## Sets

### set

Checks whether a value is a `Set`.

#### Signature

```js
is.set(value)
```

#### Examples

```js
is.set(new Set()) // true
```

### emptySet

Checks whether a value is an empty `Set`.

#### Signature

```js
is.emptySet(value)
```

#### Examples

```js
is.emptySet(new Set()) // true
```

### nonEmptySet

Checks whether a value is a non-empty `Set`.

#### Signature

```js
is.nonEmptySet(value)
```

#### Examples

```js
is.nonEmptySet(new Set([1])) // true
```

## Functions

### function

Checks whether a value is a function.

#### Signature

```js
is.function(value)
```

#### Examples

```js
is.function(() => 42) // true
```

## Promises and thenables

### promise

Returns `true` when the value is an instance of the current JavaScript realm's `Promise` constructor. A promise from another realm, such as an iframe, can return `false` here and still pass `is.thenable()`.

#### Signature

```js
is.promise(value)
```

#### Examples

```js
import { is } from '@kalisio/common-core/predicates'

is.promise(Promise.resolve(42)) // true
is.promise({ then: resolve => resolve(42) }) // false
```

### thenable

Returns `true` when the value has a callable `then` property. This includes native promises and objects with a `then` method. The predicate reads the property without calling the method or invoking the value.

#### Signature

```js
is.thenable(value)
```

#### Examples

```js
import { is } from '@kalisio/common-core/predicates'

is.thenable(Promise.resolve(42)) // true
is.thenable({ then: resolve => resolve(42) }) // true
is.thenable({ then: true }) // false
is.thenable(async () => 42) // false
is.thenable(null) // false
```

To require a synchronous result, use [`promise.checkNotThenable()`](../utilities/promise.md#checknotthenable).

## Abort signals

### abortSignal

Checks whether a value is an `AbortSignal`.

#### Signature

```js
is.abortSignal(value)
```

#### Examples

```js
const controller = new AbortController()

is.abortSignal(controller.signal) // true
is.abortSignal(controller)        // false
```

## Enumerations

### oneOf

Checks whether a value belongs to a non-empty list of allowed values.

#### Signature

```js
is.oneOf(value, allowedValues)
```

#### Parameters

| Name | Type | Required | Default | Description |
|---|---|---|---|---|
| `value` | `any` | yes | — | Value to test |
| `allowedValues` | `array` | yes | — | Non-empty list of accepted values |

#### Examples

```js
is.oneOf('b', ['a', 'b', 'c']) // true
is.oneOf('d', ['a', 'b', 'c']) // false
```

`allowedValues` must be a non-empty array.

## Empty values

### empty

Checks whether a value is considered empty.

The following values are empty:

- `null` and `undefined`
- empty or whitespace-only strings
- empty arrays
- empty plain objects
- empty `Map` instances
- empty `Set` instances

#### Signature

```js
is.empty(value)
```

#### Examples

```js
is.empty(null)      // true
is.empty('   ')     // true
is.empty([])        // true
is.empty({})        // true
is.empty(new Map()) // true
is.empty(0)         // false
is.empty(false)     // false
```
