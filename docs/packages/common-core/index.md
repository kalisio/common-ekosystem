---
title: common-core
description: Core utilities for the Kalisio ecosystem.
---

# common-core

_Core utilities for the Kalisio ecosystem_

## Overview

`@kalisio/common-core` provides reusable utilities, data structures, runtime components, parsers, and operators for Node.js and browser applications.

It is organized around six modules:

- [predicates](./predicates/assert.md) — Value checks, assertions, and schema validation.
- [utilities](./utilities/byte.md) — General-purpose stateless helpers.
- [primitives](./primitives/registry.md) — Registries, factories, in-memory caches, queues, and event buses.
- [runtime](./runtime/locales.md) — Application-level services with explicit lifecycle management.
- [io](./io/csv.md) — Reading and parsing external data formats.
- [operators](./operators/compare.md) — Higher-order operations on data.

Application-level services can be installed through [setup](./setup.md).

### Shared services

| Service | Access | Behavior |
|---|---|---|
| Logger | `getLogger(category)` | Returns a facade forwarding calls to the configured logger factory. Defaults to `console`. |
| Locales | `getLocales()` | Returns the shared locale manager or throws `AssertionError` before initialization. |
| Event bus | `getEventBus()` | Returns the event bus of the application, created by `setup()`, or throws `AssertionError` before creation. |

Configure shared services before initializing dependent packages. Dependent packages can retrieve the configured services with `getLogger()`, `getLocales()` and `getEventBus()`. `hasLocales()` and `hasEventBus()` tell whether a service exists without throwing, for modules that can work without it.

See [logger](./runtime/logger.md), [Locales](./runtime/locales.md), and [event bus](./runtime/event-bus.md).

### HTTP requests

Use [request](./operators/request.md) for a single URL or a [Requester](./primitives/requester.md) for multiple targets. Both accept shared defaults and per-call overrides. The retry count excludes the initial attempt, so `retries: 2` allows three attempts.

The default policy only retries eligible methods (`GET`, `HEAD`, `OPTIONS`, `PUT`, `DELETE`) or requests with
a non-empty `Idempotency-Key`. The server must actually enforce that key for non-idempotent methods.

Eligible requests are retried on `408`, `429`, `500`, `502`, `503`, `504`, network failures and timeouts.
A custom `shouldRetry` replaces the default policy; compose with `shouldRetryByDefault` to extend it.

The default backoff doubles between attempts, is capped at 30 seconds, and uses 50–100% jitter. A valid
`Retry-After` header takes precedence over `retryDelay`. If its delay exceeds `maxRetryAfter`, the response
is returned without retrying.

With retries enabled, the body must be replayable: string, `ArrayBuffer`, typed array, `Blob`, `URLSearchParams`,
`FormData` or no body. Streams and a `Request` input already carrying a body are rejected with a `TypeError`,
in production too.

`timeout` only covers waiting for the response headers, not subsequent body consumption. To bound the complete
exchange, pass a signal such as `AbortSignal.timeout(5000)`.

The timeout applies separately to each attempt. A signal supplied to `fetch()` cancels only that call. A signal supplied at creation or a call to `abort()` permanently cancels the shared operation, including active response streams and retry delays. Create another operation to resume making requests.

### Path syntax and object safety

The [path utilities](./utilities/path.md) parse and compare paths without accessing the target object.

A syntactically valid path can contain any property name, including `__proto__`, `constructor`,
`prototype` or names inherited from `Object.prototype` such as `toString`. These functions do not
reject them, since they only describe paths: `path.parse('__proto__.polluted')` returns
`['__proto__', 'polluted']`.

The [object utilities](./utilities/object.md) document how they handle property access and mutation.
When implementing your own property access, apply the following rules:

- Before assigning a property, reject at least `__proto__`, whose assignment replaces the prototype
instead of creating a property.
- When reading or traversing, only follow own properties, for instance with `Object.hasOwn()`, so
that `constructor`, `prototype` or `toString` never resolve to inherited values.
- [`is.safePropertyName()`](./predicates/is.md#safepropertyname) rejects these names, the empty name
and names inherited from `Object.prototype`. It suits keys chosen by the program, but rejects names
that are valid in JSON data, such as `''` or `toString`.

Filesystem predicates such as [`is.safePathSegment()`](./predicates/is.md#safepathsegment) do not
apply to property paths: `.`, `..`, `/` and `\` are valid property names.

### Locale selection and resources

[Create the shared locale manager](./runtime/locales.md#createlocales) once. A selectable locale and a translation catalog serve different purposes. Registration makes a locale selectable, while a resource contribution makes data available to a package. Resource lookup tries specific tags before their parents and then the fallback. For each matching tag, the most recent contribution comes first.

The [geospatial catalogs](../common-geospatial/setup.md) provide direction labels and validation messages. [Time locales](../common-time/runtime/locales.md) supply formatting resources on demand.

## Installation

::: code-group

```bash [pnpm]
pnpm add @kalisio/common-core
```

```bash [npm]
npm install @kalisio/common-core
```

```bash [yarn]
yarn add @kalisio/common-core
```

:::

Node.js 24 or later is required when running in Node.js.

## Usage

Each module is exposed through dedicated package subpaths. There is no root `@kalisio/common-core` entry point.

### Predicates

```js
import { is, has, assert, ensure, conform, optional, match } from '@kalisio/common-core/predicates'
```

See [predicates](./predicates/is.md).

### Utilities

```js
import { url, string, object, path, promise, schedule, schema, event } from '@kalisio/common-core/utilities'
```

Use [event utilities](./utilities/event.md) to subscribe several handlers at once or await the next matching emission of any emitter, such as an `EventBus` or a `Clock`.
See [URL utilities](./utilities/url.md) and [promise utilities](./utilities/promise.md), including the [synchronous result check](./utilities/promise.md#checknotthenable).
Use [schema utilities](./utilities/schema.md) to infer schemas, project properties, look up subschemas, and apply declared defaults.
Use [path utilities](./utilities/path.md) to parse, convert and compare property paths written as JSON Pointers, dot and bracket notation or arrays of segments.

### Primitives

```js
import { Registry, Factory, Cache, Queue, EventBus, Requester } from '@kalisio/common-core/primitives'
```

`Registry` stores named entries, `Factory` registers creator functions, and `Cache` adds LRU eviction and optional TTL expiration.

`Queue` stores values in first-in, first-out order, `EventBus` dispatches events synchronously to independent subscriptions, and `Requester` wraps `fetch` with retries, timeouts and cancellation.

`@kalisio/common-core/structures` remains an alias of `@kalisio/common-core/primitives` during the transition.

See [Registry](./primitives/registry.md), [Factory](./primitives/factory.md), [Cache](./primitives/cache.md), [Queue](./primitives/queue.md), [EventBus](./primitives/event-bus.md), and [Requester](./primitives/requester.md).

### Runtime

```js
import {
  createEventBus, getEventBus, hasEventBus,
  createLocales, getLocales, hasLocales,
  getLogger
} from '@kalisio/common-core/runtime'
```

Runtime features include the event bus of the application, locale management, and logging.

See [event bus](./runtime/event-bus.md), [Locales](./runtime/locales.md), and [logger](./runtime/logger.md).


### IO

```js
import { json } from '@kalisio/common-core/io/json'
import { csv } from '@kalisio/common-core/io/csv'
import { xml } from '@kalisio/common-core/io/xml'
import { yaml } from '@kalisio/common-core/io/yaml'
```

Some IO modules use optional peer dependencies:

| Module | Package |
|---|---|
| [`io/csv`](./io/csv.md) | `papaparse`, `ajv`, `ajv-formats`, `ajv-keywords`, `ajv-i18n` |
| [`io/xml`](./io/xml.md) | `fast-xml-parser`. Install `@xmldom/xmldom` for DOM output when neither a native nor a custom DOM parser is available. |
| [`io/yaml`](./io/yaml.md) | `js-yaml` |

Install the dependencies needed by the formats you use.

### Operators

```js
import { compare } from '@kalisio/common-core/operators/compare'
import { execute } from '@kalisio/common-core/operators/execute'
import { quantify } from '@kalisio/common-core/operators/quantify'
import { request } from '@kalisio/common-core/operators/request'
import { sanitize } from '@kalisio/common-core/operators/sanitize'
import { transform } from '@kalisio/common-core/operators/transform'
import { validate } from '@kalisio/common-core/operators/validate'
```

Some operators use optional peer dependencies:

| Operator | Package |
|---|---|
| [`sanitize`](./operators/sanitize.md) | `sanitize-html` |
| [`transform`](./operators/transform.md) | `lodash-es`, `mathjs`, `moment`, `sift` |
| [`validate`](./operators/validate.md) | `ajv`, `ajv-formats`, `ajv-keywords`, `ajv-i18n` |

See each operator's page for signatures, options, and examples.

### Application setup

```js
import { setup } from '@kalisio/common-core/setup'
import { EventBus } from '@kalisio/common-core/primitives'
import { getLocales } from '@kalisio/common-core/runtime'

const bus = new EventBus()
setup({ locales: { default: 'en', fallback: 'en', bus } })
getLocales().register('fr', { label: 'Français' })
```

`setup()` may also receive a logger factory, and creates the [event bus of the application](./runtime/event-bus.md). Initialize `common-core` before setting up other packages that use these shared services.

See [setup](./setup.md).
