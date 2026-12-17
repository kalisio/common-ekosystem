---
title: Locales
description: Shared runtime management of supported locales and localized resources.
---

# Locales

`Locales` manages supported locale codes, the current locale, locale resolution, and localized resource contributions. Locale codes are normalized with `Intl.getCanonicalLocales()` (BCP 47).

Create the shared manager once at application startup with `createLocales(options)` or [`setup({ locales: options })`](../setup.md). Calling `setup()` without locale options leaves the manager unchanged. Packages retrieve it with `getLocales()` and contribute resources by namespace.

## createLocales

Creates and returns the shared manager. If initialization fails, you can retry with corrected options.

### Signature

```js
createLocales(options = {})
```

### Parameters

| Name | Type | Required | Default | Description |
|---|---|---|---|---|
| `options` | `object` | no | `{}` | Locale configuration. |
| `options.default` | `string` | no | `'en'` | Initially selected locale. |
| `options.fallback` | `string` | no | `'en'` | Fallback locale used in resolution and resource lookup. |
| `options.bus` | `EventBus` | no | `undefined` | Event bus used to emit `locale:changed`. |

The default and fallback locales are automatically registered when the instance is created. Register additional locale codes through the shared manager.

### Returns

| Type | Description |
|---|---|
| `object` | The shared locale manager returned by `getLocales()`. |

### Throws

A second call throws `AssertionError` and preserves the existing manager and its resources. Development assertions reject non-plain options and invalid event buses. Malformed locale tags throw `RangeError`.

### Examples

```js
import { createLocales } from '@kalisio/common-core/runtime'

const locales = createLocales()
locales.register('fr', { label: 'Français' })

locales.list() // ['en', 'fr']
```

## register

Registers a supported locale and optional plain-object metadata. Throws when the normalized locale is already registered. Returns the metadata.

### Signature

```js
locales.register(code, metadata = {})
```

### Parameters

| Name | Type | Required | Default | Description |
|---|---|---|---|---|
| `code` | `string` | yes | — | Locale tag. |
| `metadata` | `object` | no | `{}` | Plain object of locale metadata. |

### Returns

| Type | Description |
|---|---|
| `object` | Registered metadata. |

## list

Returns the registered locale codes in insertion order (`string[]`).

### Signature

```js
locales.list()
```

### Returns

| Type | Description |
|---|---|
| `string[]` | Registered locale codes in insertion order. |

## getCurrent

Returns the current normalized locale code.

### Signature

```js
locales.getCurrent()
```

### Returns

| Type | Description |
|---|---|
| `string` | Current locale code. |

## setCurrent

Selects a previously registered locale. Throws `RangeError` for an unknown locale. Does nothing if the locale is already current.

When a bus is configured for this manager, a successful change emits `locale:changed` with data `{ locale, previous }`. Listeners receive the standard event envelope `{ type, timestamp, data }`. Without a bus, the locale changes without emitting an event.

### Signature

```js
locales.setCurrent(code)
```

### Parameters

| Name | Type | Required | Default | Description |
|---|---|---|---|---|
| `code` | `string` | yes | — | Locale tag. |

## getFallback

Returns the normalized fallback locale code configured at initialization. The default fallback is `'en'`.

### Signature

```js
locales.getFallback()
```

### Returns

| Type | Description |
|---|---|
| `string` | Configured fallback locale. |

## resolve

Resolves the first supported locale by trying each requested preference and its parent tags in order, followed by the configured fallback. Invalid preferences are skipped. Without arguments, starts with the current locale.

### Signature

```js
locales.resolve(...codes)
```

### Parameters

| Name | Type | Required | Default | Description |
|---|---|---|---|---|
| `...codes` | `string[]` | no | `locales.getCurrent()` | Locale preferences in priority order. |

### Returns

| Type | Description |
|---|---|
| `string` | First supported locale in preference order. |

### Examples

```js
locales.resolve('fr-CA') // 'fr'
locales.resolve('de', 'fr-FR') // 'fr'
locales.resolve('de') // 'en'

locales.setCurrent('fr')
locales.getCurrent() // 'fr'
locales.getFallback() // 'en'
```

## registerResources

Registers a contribution under a non-empty namespace. `resources` must be a plain object whose keys are BCP 47 locale identifiers and whose values are defined resources. Locale keys within a contribution must be unique after normalization. A namespace can receive multiple contributions, including application overrides. The corresponding locale does not need to be registered as a selectable locale.

### Signature

```js
locales.registerResources(namespace, resources)
```

### Parameters

| Name | Type | Required | Default | Description |
|---|---|---|---|---|
| `namespace` | `string` | yes | — | Non-empty package namespace. |
| `resources` | `object` | yes | — | Resources keyed by locale tag. |

## getResources

Returns an array of `{ locale, resource }` contributions for the requested locale and its parent tags, followed by the fallback locale and its parent tags. Each locale appears once in the lookup order, with its contributions returned newest first. An unknown namespace returns an empty array.

### Signature

```js
locales.getResources(namespace, code = locales.getCurrent())
```

### Parameters

| Name | Type | Required | Default | Description |
|---|---|---|---|---|
| `namespace` | `string` | yes | — | Non-empty package namespace. |
| `code` | `string` | no | `locales.getCurrent()` | Locale tag. |

### Returns

| Type | Description |
|---|---|
| `Array<{ locale: string, resource: any }>` | Resolved contributions, or an empty array. |

### Examples

```js
locales.registerResources('messages', {
  en: { greeting: 'Hello' },
  fr: { greeting: 'Bonjour' },
  'fr-CA': { greeting: 'Allô' }
})
locales.registerResources('messages', {
  fr: { greeting: 'Salut' }
})

locales.getResources('messages', 'fr-CA')
// [
//   { locale: 'fr-CA', resource: { greeting: 'Allô' } },
//   { locale: 'fr', resource: { greeting: 'Salut' } },
//   { locale: 'fr', resource: { greeting: 'Bonjour' } },
//   { locale: 'en', resource: { greeting: 'Hello' } }
// ]
```

## getLocales

Retrieves the manager created at startup.

### Signature

```js
getLocales()
```

### Returns

| Type | Description |
|---|---|
| `object` | The same locale manager on every call. |

### Throws

Throws `AssertionError` if creation has not completed successfully.

### Examples

```js
import { setup } from '@kalisio/common-core/setup'
import { EventBus } from '@kalisio/common-core/primitives'
import { getLocales } from '@kalisio/common-core/runtime'

const bus = new EventBus()
bus.on('locale:changed', ({ data }) => {
  console.log(data.locale, data.previous)
})

setup({ locales: { default: 'en', fallback: 'en', bus } })
const locales = getLocales()
locales.register('fr', { label: 'Français' })
locales.setCurrent('fr')
```

The application owns the event bus and can pass it to other components. See [EventBus](../primitives/event-bus.md) and [setup](../setup.md).

## hasLocales

Tells whether the manager has been created, without throwing. Use `getLocales()` when a module requires the locales, so that a missing configuration is visible; use `hasLocales()` only when the module can work without them and has a fallback behavior.

### Signature

```js
hasLocales()
```

### Returns

| Type | Description |
|---|---|
| `boolean` | `true` once creation has completed successfully. |

### Examples

```js
import { getLocales, hasLocales } from '@kalisio/common-core/runtime'

const locale = hasLocales() ? getLocales().getCurrent() : 'en'
```
