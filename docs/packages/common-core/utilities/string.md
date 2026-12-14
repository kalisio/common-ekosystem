---
title: string
description: Utility functions for normalizing, comparing, pattern matching, and transforming strings.
---

# string

Utility functions for normalizing, comparing, pattern matching, and transforming strings.

## DIACRITICS

A map of base characters to their diacritic variants, used by `makeDiacriticPattern`.

```js
string.DIACRITICS = {
  a: 'aáàäâã',
  e: 'eéëèê',
  i: 'iíïìî',
  o: 'oóöòõô',
  u: 'uüúùû',
  c: 'cç'
}
```

## charset

Returns an array of printable ASCII characters matching a regular expression pattern.

### Signature

```js
string.charset(pattern)
```

### Parameters

| Name | Type | Required | Default | Description |
|---|---|---|---|---|
| `pattern` | `string \| RegExp` | yes | — | Regular expression defining the characters to match |

### Returns

An array of matching characters, ordered by ascending ASCII code.

Only printable ASCII characters (codes 33 to 126) are considered. Spaces and control characters are excluded.

Returns an empty array if no character matches.

::: info

- The pattern is evaluated against each character individually, not against a complete string.
- Global (`g`) and sticky (`y`) flags are supported.
- The supplied `RegExp` is not modified.
- Invalid pattern types or malformed regular expressions throw an error.

:::

### Examples

Select lowercase letters:

```js
string.charset(/[a-c]/)
// ['a', 'b', 'c']
```

Select digits:

```js
string.charset(/\d/)
// ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9']
```

Use a string pattern:

```js
string.charset('[A-C]')
// ['A', 'B', 'C']
```

Select multiple character classes:

```js
string.charset(/[a-cA-C0-2]/)
// ['0', '1', '2', 'A', 'B', 'C', 'a', 'b', 'c']
```

Select special characters:

```js
string.charset(/[^a-zA-Z\d]/)
// 32 special ASCII characters
```

Use a case-insensitive pattern:

```js
string.charset(/[a-c]/i)
// ['A', 'B', 'C', 'a', 'b', 'c']
```

Select all printable ASCII characters:

```js
string.charset(/./)
// 94 characters, from '!' to '~'
```

Handle unmatched patterns:

```js
string.charset(/é/)
// []
```

## normalize

Normalizes a string by optionally collapsing whitespace, stripping diacritics, and lowercasing. Transformations are applied in order: spaces → diacritics → case.

### Signature

```js
string.normalize (str, options = {})
```

### Parameters

| Name | Type | Required | Default | Description |
|---|---|---|---|---|
| `str` | `string` | yes | — | The string to normalize |
| `options` | `object` | no | `{}` | Normalization options |
| `options.ignoreSpaces` | `boolean` | no | `false` | Collapse consecutive whitespace and trim |
| `options.ignoreDiacritics` | `boolean` | no | `false` | Strip diacritics using NFKD decomposition |
| `options.ignoreCase` | `boolean` | no | `false` | Convert to lowercase |
| `options.locale` | `string` | no | — | Locale passed to `toLocaleLowerCase` (e.g. `'fr-FR'`). Defaults to system locale |

### Returns

| Type | Description |
|------|-------------|
| `string` | The normalized string |

### Throws

Development assertions raise an `AssertionError` if `str` is not a string, or if `options` does not conform to the expected schema (e.g. wrong option type).

### Examples

```js
string.normalize('  Héllo   World  ', { ignoreSpaces: true })
// 'Héllo World'

string.normalize('éàü', { ignoreDiacritics: true })
// 'eau'

string.normalize('Hello', { ignoreCase: true })
// 'hello'

string.normalize('  Héllo  ', { ignoreSpaces: true, ignoreDiacritics: true, ignoreCase: true })
// 'hello'
```

## compare

Compares two strings for sorting purposes, using locale-aware collation (`String.prototype.localeCompare`) rather than raw Unicode code point comparison. This ensures accented characters sort in their expected linguistic position (e.g. `'été'` sorts before `'zoo'`, not after).

Internally normalizes both strings via `string.normalize` before comparing. Unlike `normalize`, diacritics and case are ignored by default, since this reflects the typical intent when sorting user-facing labels.

Can be passed directly as the callback to `Array.prototype.sort`.

### Signature

```js
string.compare (str1, str2, options = {})
```

### Parameters

| Name | Type | Required | Default | Description |
|---|---|---|---|---|
| `str1` | `string` | yes | — | The first string to compare |
| `str2` | `string` | yes | — | The second string to compare |
| `options` | `object` | no | `{}` | Comparison options |
| `options.ignoreSpaces` | `boolean` | no | `false` | Collapse consecutive whitespace and trim before comparing |
| `options.ignoreDiacritics` | `boolean` | no | `true` | Ignore diacritics when comparing |
| `options.ignoreCase` | `boolean` | no | `true` | Ignore case when comparing |
| `options.locale` | `string` | no | — | Locale passed to `localeCompare` (e.g. `'fr-FR'`). Defaults to system locale |

### Returns

| Type | Description |
|------|-------------|
| `number` | A negative number if `str1` sorts before `str2`, a positive number if after, `0` if equal under the given options |

### Throws

Development assertions raise an `AssertionError` if `str1` or `str2` is not a string, or if `options` does not conform to the expected schema.

### Examples

```js
string.compare('été', 'zoo')
// negative — 'été' sorts before 'zoo'

string.compare('Hello', 'hello')
// 0 — case is ignored by default

string.compare('été', 'ete', { ignoreDiacritics: false })
// non-zero — diacritics are distinguished

;['zèbre', 'étoile', 'abricot'].sort(string.compare)
// ['abricot', 'étoile', 'zèbre']
```

## makeDiacriticPattern

Converts a string into a regex-compatible pattern where each character is expanded to match all its diacritic variants. Useful for building case/accent-insensitive search patterns.

By default (`reverse: false`), only base characters (e.g. `a`) are expanded to their variants (`[aáàäâã]`). With `reverse: true`, any diacritic variant in the pattern is also expanded.

### Signature

```js
string.makeDiacriticPattern (pattern, options = {})
```

### Parameters

| Name | Type | Required | Default | Description |
|---|---|---|---|---|
| `pattern` | `string` | yes | — | The string to convert into a diacritic pattern |
| `options` | `object` | no | `{}` | Options |
| `options.reverse` | `boolean` | no | `false` | If `true`, expands diacritic variants back to their family |

### Returns

| Type | Description |
|------|-------------|
| `string` | A regex-compatible pattern string |

### Throws

Development assertions raise an `AssertionError` if `pattern` is not a string.

### Examples

```js
string.makeDiacriticPattern('cafe')
// 'c[cç][aáàäâã]f[eéëèê]'

string.makeDiacriticPattern('café', { reverse: true })
// 'c[cç][aáàäâã]f[eéëèê]'

// Use in a regex
const pattern = string.makeDiacriticPattern('cafe')
new RegExp(pattern, 'i').test('Café') // true
```

## slugify

Converts a string into a URL-friendly slug by stripping diacritics, lowercasing, and replacing non-alphanumeric characters with a separator. Leading and trailing separators are removed.

### Signature

```js
string.slugify (str, separator = '-')
```

### Parameters

| Name | Type | Required | Default | Description |
|---|---|---|---|---|
| `str` | `string` | yes | — | The string to slugify |
| `separator` | `string` | no | `'-'` | A single character used as separator |

### Returns

| Type | Description |
|------|-------------|
| `string` | The slugified string |

### Throws

Development assertions raise an `AssertionError` if `str` is not a string or if `separator` is not a single character.

### Examples

```js
string.slugify('Hello World')
// 'hello-world'

string.slugify('Héllo Wörld')
// 'hello-world'

string.slugify('  Hello   World  ')
// 'hello-world'

string.slugify('Hello World', '_')
// 'hello_world'
```

## initials

Extracts the initials of a string by taking the first character of each word, uppercased.

### Signature

```js
string.initials (str, options = {})
```

### Parameters

| Name | Type | Required | Default | Description |
|---|---|---|---|---|
| `str` | `string` | yes | — | The string to extract initials from |
| `options` | `object` | no | `{}` | Options |
| `options.max` | `number` | no | — | Maximum number of initials to return |

### Returns

| Type | Description |
|------|-------------|
| `string` | The initials, uppercased and concatenated |

### Throws

Development assertions raise an `AssertionError` if `str` is not a string.

### Examples

```js
string.initials('John Doe')                        // 'JD'
string.initials('Jean Pierre Dupont')              // 'JPD'
string.initials('Jean Pierre Dupont', { max: 2 }) // 'JP'
string.initials('john doe')                        // 'JD'
```

## words

Splits a string into words using Unicode-aware rules.

The function recognizes words from common naming conventions such as camel case, Pascal case, acronyms, separators, spaces, and digits.

### Signature

```js
string.words (str)
```

### Parameters

| Name | Type | Required | Default | Description |
|---|---|---|---|---|
| `str` | `string` | yes | — | The string to split into words |

### Returns

| Type       | Description        |
| ---------- | ------------------ |
| `string[]` | The detected words |

### Throws

Development assertions raise an `AssertionError` if `str` is not a string.

### Examples

```js
string.words('roundedRect')
// ['rounded', 'Rect']

string.words('XMLHttpRequest')
// ['XML', 'Http', 'Request']

string.words('triangle-down')
// ['triangle', 'down']

string.words('hello_world')
// ['hello', 'world']

string.words('star5')
// ['star', '5']
```

## capitalize

Capitalizes the first character of a string and lowercases the remaining characters.

### Signature

```js
string.capitalize (str)
```

### Parameters

| Name | Type | Required | Default | Description |
|---|---|---|---|---|
| `str` | `string` | yes | — | The string to capitalize |

### Returns

| Type     | Description            |
| -------- | ---------------------- |
| `string` | The capitalized string |

### Throws

Development assertions raise an `AssertionError` if `str` is not a string.

### Examples

```js
string.capitalize('hello')
// 'Hello'

string.capitalize('HELLO')
// 'Hello'

string.capitalize('hELLO')
// 'Hello'
```

## camelCase

Converts a string to camel case.

The input is split using `string.words`. Detected words are normalized by removing diacritics.
The first word is lowercased and subsequent words are capitalized.

### Signature

```js
string.camelCase (str)
```

### Parameters

| Name | Type | Required | Default | Description |
|---|---|---|---|---|
| `str` | `string` | yes | — | The string to convert |

### Returns

| Type     | Description           |
| -------- | --------------------- |
| `string` | The camel-case string |

### Throws

Development assertions raise an `AssertionError` if `str` is not a string.

### Examples

```js
string.camelCase('rounded-rect')
// 'roundedRect'

string.camelCase('XML HTTP parser')
// 'xmlHttpParser'

string.camelCase('Éléphant Bleu')
// 'elephantBleu'
```

## pascalCase

Converts a string to Pascal case.

The input is split using `string.words`. Detected words are normalized by removing diacritics
and each word is capitalized.

### Signature

```js
string.pascalCase (str)
```

### Parameters

| Name | Type | Required | Default | Description |
|---|---|---|---|---|
| `str` | `string` | yes | — | The string to convert |

### Returns

| Type     | Description            |
| -------- | ---------------------- |
| `string` | The Pascal-case string |

### Throws

Development assertions raise an `AssertionError` if `str` is not a string.

### Examples

```js
string.pascalCase('rounded-rect')
// 'RoundedRect'

string.pascalCase('XML HTTP parser')
// 'XmlHttpParser'

string.pascalCase('éléphant bleu')
// 'ElephantBleu'
```

## kebabCase

Converts a string to kebab case.

The input is split using `string.words`. Detected words are normalized by removing
diacritics, lowercased, and joined with `-`.

### Signature

```js
string.kebabCase (str)
```

### Parameters

| Name | Type | Required | Default | Description |
|---|---|---|---|---|
| `str` | `string` | yes | — | The string to convert |

### Returns

| Type     | Description           |
| -------- | --------------------- |
| `string` | The kebab-case string |

### Throws

Development assertions raise an `AssertionError` if `str` is not a string.

### Examples

```js
string.kebabCase('roundedRect')
// 'rounded-rect'

string.kebabCase('XMLHttpRequest')
// 'xml-http-request'

string.kebabCase('ÉléphantBleu')
// 'elephant-bleu'
```

## snakeCase

Converts a string to snake case.

The input is split using `string.words`. Detected words are normalized by
removing diacritics, lowercased, and joined with `_`.

### Signature

```js
string.snakeCase (str)
```

### Parameters

| Name | Type | Required | Default | Description |
|---|---|---|---|---|
| `str` | `string` | yes | — | The string to convert |

### Returns

| Type     | Description           |
| -------- | --------------------- |
| `string` | The snake-case string |

### Throws

Development assertions raise an `AssertionError` if `str` is not a string.

### Examples

```js
string.snakeCase('roundedRect')
// 'rounded_rect'

string.snakeCase('triangle-down')
// 'triangle_down'

string.snakeCase('ÉléphantBleu')
// 'elephant_bleu'
```

## constantCase

Converts a string to constant case.

The input is split using `string.words`. Detected words are normalized by
removing diacritics, uppercased, and joined with `_`.

### Signature

```js
string.constantCase (str)
```

### Parameters

| Name | Type | Required | Default | Description |
|---|---|---|---|---|
| `str` | `string` | yes | — | The string to convert |

### Returns

| Type     | Description              |
| -------- | ------------------------ |
| `string` | The constant-case string |

### Throws

Development assertions raise an `AssertionError` if `str` is not a string.

### Examples

```js
string.constantCase('roundedRect')
// 'ROUNDED_RECT'

string.constantCase('triangle-down')
// 'TRIANGLE_DOWN'

string.constantCase('ÉléphantBleu')
// 'ELEPHANT_BLEU'
```

## dotCase

Converts a string to dot case.

The input is split using `string.words`. Detected words are normalized by
removing diacritics, lowercased, and joined with `.`.

### Signature

```js
string.dotCase (str)
```

### Parameters

| Name | Type | Required | Default | Description |
|---|---|---|---|---|
| `str` | `string` | yes | — | The string to convert |

### Returns

| Type     | Description         |
| -------- | ------------------- |
| `string` | The dot-case string |

### Throws

Development assertions raise an `AssertionError` if `str` is not a string.

### Examples

```js
string.dotCase('roundedRect')
// 'rounded.rect'

string.dotCase('triangle-down')
// 'triangle.down'

string.dotCase('ÉléphantBleu')
// 'elephant.bleu'
```

## upperCase

Converts a string to upper case.

### Signature

```js
string.upperCase(str)
```

### Parameters

| Name | Type | Required | Default | Description |
|---|---|---|---|---|
| `str` | `string` | yes | — | String to convert |

### Returns

| Type     | Description           |
| -------- | --------------------- |
| `string` | The upper-case string |

### Throws

Development assertions raise an `AssertionError` if `str` is not a string.

### Examples

```js
string.upperCase('Hello World')
// 'HELLO WORLD'

string.upperCase('éléphant')
// 'ÉLÉPHANT'
```

## lowerCase

Converts a string to lower case.

### Signature

```js
string.lowerCase(str)
```

### Parameters

| Name | Type | Required | Default | Description |
|---|---|---|---|---|
| `str` | `string` | yes | — | String to convert |

### Returns

| Type     | Description           |
| -------- | --------------------- |
| `string` | The lower-case string |

### Throws

Development assertions raise an `AssertionError` if `str` is not a string.

### Examples

```js
string.lowerCase('Hello World')
// 'hello world'

string.lowerCase('ÉLÉPHANT')
// 'éléphant'
```

## startCase

Converts a string to start case.

The input is split using `string.words()`. The first character of each detected word is uppercased and words are joined with spaces.

Unlike the other case conversion helpers based on `transformWords`, `startCase()` preserves diacritics and does not lowercase the remaining characters.

### Signature

```js
string.startCase(str)
```

### Parameters

| Name | Type | Required | Default | Description |
|---|---|---|---|---|
| `str` | `string` | yes | — | String to convert |

### Returns

| Type     | Description           |
| -------- | --------------------- |
| `string` | The start-case string |

### Throws

Development assertions raise an `AssertionError` if `str` is not a string.

### Examples

```js
string.startCase('roundedRect')
// 'Rounded Rect'

string.startCase('hello_world')
// 'Hello World'

string.startCase('triangle-down')
// 'Triangle Down'

string.startCase('éléphantBleu')
// 'Éléphant Bleu'

string.startCase('XML HTTP parser')
// 'XML HTTP Parser'
```
