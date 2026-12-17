---
title: time locales
description: Moment locale that follows the current locale of the application.
---

# time locales

common-time follows the current locale of the [common-core locales](../../common-core/runtime/locales.md). Its [setup](../setup.md) registers the Moment locales of English and French, and a [locale handler](../../common-core/runtime/locales.md#registerhandler) that loads the Moment locale of each new locale before it becomes current. A locale without a Moment locale, such as `de`, uses the one of the fallback locale.

Date parsing, formatting and week boundaries of [date](../utilities/date.md), [timezone](../utilities/timezone.md) and [DateTime](../models/date-time.md) use the current time locale by default. An explicit `locale` option takes precedence. Without common-core locales, common-time works in English.

```js
import { getTimeLocale } from '@kalisio/common-time'
```

## getTimeLocale

Returns the Moment locale prepared for the current locale, read at each call.

### Signature

```js
getTimeLocale()
```

### Returns

| Type | Description |
|------|-------------|
| `string` | Moment locale code, or `'en'` when the common-core locales have not been created. |

### Throws

Throws `AssertionError` when the common-core locales exist but no time locale was prepared for the current locale, because the [setup](../setup.md) has not been run.

### Examples

```js
import { setup as setupCore } from '@kalisio/common-core/setup'
import { getLocales } from '@kalisio/common-core/runtime'
import { setup } from '@kalisio/common-time/setup'
import { DateTime, getTimeLocale } from '@kalisio/common-time'

setupCore({ locales: { default: 'fr-CA', fallback: 'en' } })
await setup()

getTimeLocale() // 'fr'
DateTime.from('2026-11-20').format('MMMM') // 'novembre'

getLocales().register('de')
await getLocales().setCurrent('de')
getTimeLocale() // 'en'
```
