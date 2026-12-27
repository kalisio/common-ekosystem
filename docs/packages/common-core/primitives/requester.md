---
title: Requester
description: HTTP client with configurable retries, per-attempt timeouts and cancellation.
---

# Requester

`Requester` is a stateful wrapper around native `fetch` for multiple HTTP requests sharing default options and a
cancellation lifecycle. It supports configurable retry policies, exponential backoff with jitter, `Retry-After`,
per-attempt timeouts and per-call overrides.

Successful responses are never retried. Retry diagnostics use the shared logger category
`['common-core', 'requester']`; errors returned to the caller are not systematically logged.

See [HTTP requests](../index.md#http-requests) for the shared retry and cancellation rules.

## Constructor

### Signature

```js
new Requester(options = {})
```

### Parameters

| Name | Type | Required | Default | Description |
|---|---|---|---|---|
| `retries` | Integer | no | `3` | Additional attempts after the first request |
| `retryDelay` | Integer or Function | no | Exponential backoff | Delay in milliseconds or `(retry) => milliseconds`; retry starts at `1` |
| `maxRetryAfter` | Integer | no | `60000` | Maximum accepted `Retry-After` delay in milliseconds |
| `shouldRetry` | Function | no | `shouldRetryByDefault` | Policy receiving `{ error, response, method, headers, attempt }` |
| `timeout` | Integer or Function | no | `undefined` | Positive timeout in milliseconds per attempt, or `(attempt) => milliseconds` |
| `signal` | AbortSignal | no | `undefined` | External cancellation signal for the entire requester |

Other options (`method`, `headers`, `body`, etc.) are forwarded as default `fetch` options. Options passed to
`fetch(input, options)` override requester defaults. Headers are merged by name, with per-call values taking
precedence over defaults and headers inherited from a `Request` input.

A timeout function may return `undefined` to disable the timeout for an attempt. `timeout: 0` is invalid.

The configuration is private to the instance.

## Redirects and retries

Per-call options override requester defaults, which override the input `Request` redirect mode.
Fetch defaults to `follow`. Custom authentication headers such as `X-API-Key` can reach another
origin when Fetch follows a redirect. Use `redirect: 'error'` for authenticated requests to block
all redirects, including those within the same origin.

- `follow` delegates redirect handling to Fetch.
- `manual` returns the native response under the usual retry policy. Browsers can hide the
  redirect target and status behind an `opaqueredirect` response.
- `error` uses manual handling internally. Status 301, 302, 303, 307 or 308 and
  `opaqueredirect` reject with `error.code === 'REDIRECT_BLOCKED'` before any call to
  `shouldRetry`. A 304 remains an ordinary HTTP response.

Invalid URLs, headers and options detected during request construction fail before retries.
A network failure can also surface as a `TypeError`, so failures during Fetch remain subject to
the retry policy and cancellation rules. The default policy retries eligible idempotent requests
and requests with a non-empty `Idempotency-Key`. Transport errors can omit native messages and
nested causes to protect credentials. Avoid logging the URL or the policy's headers.

## Properties

| Name | Type | Readonly | Description |
|---|---|---|---|
| `signal` | `AbortSignal` | yes | Combined requester signal. |
| `aborted` | `boolean` | yes | Cancellation state. |

## Methods

### fetch

Executes a request using native `fetch`, with the requester defaults and the per-call options.

#### Signature

```js
requester.fetch(input, options = {})
```

### abort

Cancels the requester and its ongoing requests.

#### Signature

```js
requester.abort(reason)
```

`abort()` is permanent. An aborted requester cannot be reused. Per-call signals and the signal of a `Request`
input are also respected.

As with any class, `fetch` and `abort` rely on `this`: call them on the instance rather than detached.

## Functions

### shouldRetryByDefault

Exposes the default retry policy so it can be composed with a custom one.

#### Signature

```js
shouldRetryByDefault({ error, response, method, headers })
```

#### Parameters

| Name | Type | Required | Default | Description |
|---|---|---|---|---|
| `method` | `string` | yes | — | Uppercase HTTP method. |
| `headers` | `Headers` | no | — | Headers checked for an idempotency key. |
| `response` | `Response` | no | — | HTTP response. Its status takes precedence over an error. |
| `error` | `Error` | no | — | Request failure when there is no response. |

#### Returns

| Type | Description |
|---|---|
| `boolean` | Whether the method and response or failure qualify for retry. The requester enforces the retry limit separately. |

#### Examples

```js
import { shouldRetryByDefault } from '@kalisio/common-core/primitives'

shouldRetryByDefault({ method: 'GET', response: new Response(null, { status: 503 }) }) // true
```

## Examples

### Shared defaults and per-call overrides

```js
import { Requester } from '@kalisio/common-core/primitives'

const client = new Requester({ retries: 3, timeout: 5000 })
const users = await client.fetch('/api/users')
const projects = await client.fetch('/api/projects', { timeout: 10000, retries: 1 })
```

### Extend the default retry policy

```js
import { Requester, shouldRetryByDefault } from '@kalisio/common-core/primitives'

const client = new Requester({
  retries: 2,
  shouldRetry: (context) =>
    shouldRetryByDefault(context) || context.response?.status === 409
})
```

### Cancel requests

```js
const client = new Requester()
const pending = client.fetch('/api/data')
client.abort(new Error('Cancelled'))
await pending // Rejects with the cancellation reason.
```
