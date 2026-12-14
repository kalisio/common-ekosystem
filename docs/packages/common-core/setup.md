---
title: setup
description: Configure the shared logger and locale manager for an application.
---

# setup

Configures the shared runtime services used by `common-core` and other packages. The application can supply a logger factory and locale configuration.

## Signature

```js
setup(options = {})
```

## Parameters

| Name | Type | Required | Default | Description |
|---|---|---|---|---|
| `logger` | `function` | no | — | Logger factory receiving a category path and returning a logger implementation. |
| `locales` | `object` | no | — | Options for a new locale manager. Both `default` and `fallback` default to `'en'`. |
| `locales.bus` | `EventBus` | no | — | Event bus used by the locale manager to emit `locale:changed`. |

Each defined option configures its corresponding shared service. Supplying `locales` calls [`createLocales()`](./runtime/locales.md#createlocales) and throws `AssertionError` if the manager already exists. Omit `locales` on subsequent calls. Development assertions validate the options object before configuring services.

## Examples

```js
import { setup } from '@kalisio/common-core/setup'
import { EventBus, getLogger, getLocales } from '@kalisio/common-core/runtime'

const bus = new EventBus()
bus.on('locale:changed', ({ data }) => {
  console.log(data.locale)
})

setup({
  logger: () => console,
  locales: { default: 'en', fallback: 'en', bus }
})

getLogger('app').info('Application ready')
const locales = getLocales()
locales.register('fr', { label: 'Français' })
locales.setCurrent('fr')
```
