---
title: requester
description: HTTP runtime with configurable retries, per-attempt timeouts and cancellation.
---

# requester

Provides a stateful wrapper around native `fetch` for multiple HTTP requests sharing default options and a
cancellation lifecycle. It supports configurable retry policies, exponential backoff with jitter, `Retry-After`,
per-attempt timeouts and per-call overrides.

Successful responses are never retried. Retry diagnostics use the shared logger category
`['common-core', 'requester']`; errors returned to the caller are not systematically logged.

## Functions

### createRequester

Creates a reusable HTTP requester. See [HTTP requests](../index.md#http-requests) for the shared retry and cancellation rules.

#### Signature

```js
createRequester(options = {})
```

#### Parameters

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

#### Returns

| Member | Signature | Description |
|---|---|---|
| `fetch` | `fetch(input, options = {})` | Executes a request using native `fetch` |
| `abort` | `abort(reason)` | Cancels the requester and its ongoing requests |
| `signal` | `AbortSignal` | Read-only combined requester signal |
| `aborted` | `boolean` | Read-only cancellation state |

`abort()` is permanent. An aborted requester cannot be reused. Per-call signals and the signal of a `Request`
input are also respected.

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
import { shouldRetryByDefault } from '@kalisio/common-core/runtime'

shouldRetryByDefault({ method: 'GET', response: new Response(null, { status: 503 }) }) // true
```

## Examples

### Shared defaults and per-call overrides

```js
import { createRequester } from '@kalisio/common-core/runtime'

const client = createRequester({ retries: 3, timeout: 5000 })
const users = await client.fetch('/api/users')
const projects = await client.fetch('/api/projects', { timeout: 10000, retries: 1 })
```

### Extend the default retry policy

```js
import { createRequester, shouldRetryByDefault } from '@kalisio/common-core/runtime'

const client = createRequester({
  retries: 2,
  shouldRetry: (context) =>
    shouldRetryByDefault(context) || context.response?.status === 409
})
```

### Cancel requests

```js
const client = createRequester()
const pending = client.fetch('/api/data')
client.abort(new Error('Cancelled'))
await pending // Rejects with the cancellation reason.
```
