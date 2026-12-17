---
title: setup
description: Make dates follow the current locale of the application.
---

# setup

Registers the Moment locales of English (`en`) and French (`fr`, loaded on demand) under the `common-time` namespace, and a [locale handler](../common-core/runtime/locales.md#registerhandler) that loads the Moment locale of each new locale before it becomes current. Dates then follow the [time locale](./runtime/locales.md).

First call [createLocales()](../common-core/runtime/locales.md#createlocales) or pass a locale configuration to [common-core setup](../common-core/setup.md). Call `setup()` during the initialization of the application, before the locale can change.

## Signature

```js
await setup()
```

## Returns

| Type | Description |
|---|---|
| `Promise<void>` | Resolves once the Moment locale of the current locale has been loaded. |

## Throws

Rejects with `AssertionError` if the locales have not been created, with an error on a second call, and with the error of the Moment locale loading.

## Examples

```js
import { setup as setupCore } from '@kalisio/common-core/setup'
import { getLocales } from '@kalisio/common-core/runtime'
import { setup } from '@kalisio/common-time/setup'
import { date } from '@kalisio/common-time'

setupCore({ locales: { default: 'en', fallback: 'en' } })
getLocales().register('fr')
await setup()

date.format('2026-11-20T13:00:00Z', 'MMMM') // 'November'
await getLocales().setCurrent('fr')
date.format('2026-11-20T13:00:00Z', 'MMMM') // 'novembre'
```
