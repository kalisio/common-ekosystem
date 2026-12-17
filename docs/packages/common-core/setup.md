---
title: setup
description: Configure the shared event bus, logger and locale manager for an application.
---

# setup

Configures the shared runtime services used by `common-core` and other packages. The application can supply a logger factory and locale configuration.

The first call also creates the [event bus of the application](./runtime/event-bus.md), which packages retrieve with `getEventBus()`. Later calls keep it, for instance when only the logger is updated.

## Signature

```js
setup(options = {})
```

## Parameters

| Name | Type | Required | Default | Description |
|---|---|---|---|---|
| `options` | `object` | no | `{}` | Shared service configuration. Omitted services keep their current settings. |
| `options.logger` | `function` | no | — | Logger factory receiving a category path and returning a logger implementation. |
| `options.locales` | `object` | no | — | [Locale options](./runtime/locales.md#createlocales) for the initial locale, fallback and optional event bus. |

When both options are present, `setup()` creates the locale manager before installing the [logger factory](./runtime/logger.md). You can update the logger later by passing only `options.logger`.

## Throws

Passing `options.locales` after the manager has been created throws `AssertionError` and leaves the logger unchanged. Development assertions also check the options before configuring either service.

## Examples

```js
import { setup } from '@kalisio/common-core/setup'
import { EventBus } from '@kalisio/common-core/primitives'
import { getLogger, getLocales } from '@kalisio/common-core/runtime'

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
