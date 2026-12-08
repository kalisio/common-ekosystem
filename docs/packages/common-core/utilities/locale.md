---
title: locale
description: Utilities for retrieving and normalizing locales, resolving locale candidates, and localizing file paths.
---

# locale

Utilities for retrieving and normalizing locales, resolving locale candidates, and localizing file paths.

## get

### Signature

```js
locale.get()
```

### Description

Returns `navigator.languages[0]` or `navigator.language` when `navigator` is available. Otherwise, it uses `Intl.DateTimeFormat().resolvedOptions().locale`.

### Returns

| Type | Description |
|------|-------------|
| `string` | The current locale string (e.g. `'fr-FR'`, `'en-US'`) |

### Examples

```js
locale.get() // 'fr-FR'
```

---

## getCodes

### Signature

```js
locale.getCodes()
```

### Description

Parses the current locale and returns its components as an object.

### Returns

| Type | Description |
|------|-------------|
| `object` | An object with the locale components |
| `result.language` | `string` — The language code (e.g. `'fr'`, `'en'`) |
| `result.script` | `string \| undefined` — The script code if present (e.g. `'Latn'`) |
| `result.region` | `string \| undefined` — The region code if present (e.g. `'FR'`, `'US'`) |

### Examples

```js
locale.getCodes() // { language: 'fr', script: undefined, region: 'FR' }
locale.getCodes() // { language: 'zh', script: 'Hans', region: 'CN' }
```

---

## normalize

### Signature

```js
locale.normalize(code)
```

### Description

Canonicalizes a locale tag with `Intl.getCanonicalLocales()`, including subtag casing and locale aliases.

### Parameters

| Name | Type | Required | Description |
|------|------|----------|-------------|
| `code` | `string` | yes | A non-empty locale tag |

### Returns

| Type | Description |
|------|-------------|
| `string` | The canonical locale tag |

### Throws

Development assertions raise an `AssertionError` for empty strings and non-string inputs. Malformed locale tags raise a `RangeError`.

### Examples

```js
locale.normalize('zh-hant-tw') // 'zh-Hant-TW'
locale.normalize('iw-il') // 'he-IL'
```

---

## candidates

### Signature

```js
locale.candidates(requested, fallback, { skipInvalid = false } = {})
```

### Description

Canonicalizes the requested locale tags and expands each tag from most to least specific by removing trailing subtags. It then expands the fallback the same way and keeps the first occurrence of each candidate.

### Parameters

| Name | Type | Required | Description |
|------|------|----------|-------------|
| `requested` | `string \| string[]` | yes | A locale tag or an array of locale tags in preference order |
| `fallback` | `string` | yes | The fallback locale tag |
| `options.skipInvalid` | `boolean` | no | Skip invalid requested tags. Defaults to `false` |

### Returns

| Type | Description |
|------|-------------|
| `string[]` | Unique locale candidates in lookup order |

### Throws

An invalid requested tag throws unless `skipInvalid` is enabled. An invalid fallback always throws.

### Examples

```js
locale.candidates('fr-FR', 'en')
// ['fr-FR', 'fr', 'en']

locale.candidates('fr-CA', 'fr')
// ['fr-CA', 'fr']
```

---

## localize

### Signature

```js
locale.localize(path, requested, fallback, options)
```

### Description

Uses `locale.candidates()` to generate localized file paths in lookup order. It preserves the directory portion and its original separators. It inserts the locale suffix between the basename and the full extension returned by `file.parse()`. A single-dot hidden filename such as `.profile` has no extension, so the suffix goes at the end. For `.profile.md`, the full name is treated as the extension, so the suffix goes at the start. A trailing dot is included in the extension.

### Parameters

| Name | Type | Required | Description |
|------|------|----------|-------------|
| `path` | `string` | yes | The original file path |
| `requested` | `string \| string[]` | yes | A locale tag or an array of locale tags in preference order |
| `fallback` | `string` | yes | The fallback locale tag |
| `options` | `object` | no | Options passed to `locale.candidates()` |

### Returns

| Type | Description |
|------|-------------|
| `string[]` | Unique localized file paths followed by the original path |

### Examples

```js
locale.localize('help/profile.md', 'fr-FR', 'en')
// ['help/profile_fr-FR.md', 'help/profile_fr.md', 'help/profile_en.md', 'help/profile.md']

locale.localize('help/.profile', 'fr', 'fr')
// ['help/.profile_fr', 'help/.profile']

locale.localize('downloads/archive.tar.gz', 'fr', 'fr')
// ['downloads/archive_fr.tar.gz', 'downloads/archive.tar.gz']
```
