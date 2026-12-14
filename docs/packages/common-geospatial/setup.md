---
title: setup
description: Register shared geospatial locale resources.
---

# setup

Registers the catalogs used for cardinal directions and validation messages. First call [createLocales()](../common-core/runtime/locales.md#createlocales) or pass a locale configuration to [common-core setup](../common-core/setup.md). Geospatial setup retrieves that shared registry automatically.

## Signature

```js
setup(options = {})
```

## Parameters

| Name | Type | Required | Default | Description |
|---|---|---|---|---|
| `options` | `object` | no | `{}` | Catalog configuration |
| `options.messages` | `object` | no | — | Additional catalogs keyed by locale code. |

`setup()` registers the built-in English and French catalogs under the `common-geospatial` namespace. Custom contributions take priority over built-in resources for the same locale. Catalogs are resolved as whole resources. Provide all four entries under `DIRECTIONS` when a custom catalog is used by direction helpers.

Register each selectable locale with `locales.register(code)` before calling `locales.setCurrent(code)`. Catalog registration supplies resources for those locales.

## Throws

Calling `setup()` before creating the shared registry throws `AssertionError`. Development assertions also reject invalid options.

## Examples

```js
import { createLocales } from '@kalisio/common-core/runtime'
import { getWest } from '@kalisio/common-geospatial'
import { setup } from '@kalisio/common-geospatial/setup'

const registry = createLocales({ default: 'en', fallback: 'en' })
registry.register('fr')
setup()

registry.setCurrent('fr')
getWest() // { label: 'Ouest', symbol: 'O' }
```

See [locales](./utilities/locales.md) for catalog lookup, [directions](./foundation/directions.md) for direction labels, and [localized validation messages](./operators/validation-rules.md#localized-messages) for validation codes.
