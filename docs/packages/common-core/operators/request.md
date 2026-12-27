---
title: request
description: Create a URL-bound HTTP request with retry, timeout and cancellation support.
---

# request

Creates an HTTP request operation bound to a single URL. It delegates execution, retries, timeouts
and cancellation to the [Requester](../primitives/requester.md).

The operation can execute multiple `fetch()` calls against the same URL, using shared defaults and
a shared cancellation signal. Each call may override its options and returns a native `Response`.

::: tip

Use a `Requester` instead when requests need to target different URLs.

:::

See [HTTP requests](../index.md#http-requests) for retry and cancellation rules. Each call to `fetch(options)` targets the bound URL.

## Signature

```js
request(url, options = {})
```

## Parameters

| Name | Type | Required | Default | Description |
|---|---|---|---|---|
| `url` | `string \| URL` | yes | — | Fetch-compatible URL bound to the operation. See [`is.fetchableUrl`](../predicates/is.md#fetchableurl) for accepted schemes and relative references. |
| `options` | `object` | no | `{}` | Default requester and native fetch options |

See [Requester](../primitives/requester.md#constructor) for retry, timeout and cancellation options.

Other options (`method`, `headers`, `body`, etc.) are forwarded to native `fetch`. Per-call options
override these defaults; headers are merged by name.

## Redirects and retries

Set `redirect` on the operation or override it in `fetch(options)`.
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

## Returns

An operation exposing:

| Member | Signature | Description |
|---|---|---|
| `url` | `string \| URL` | Read-only URL bound to the operation |
| `fetch` | `fetch(options = {})` | Fetches the bound URL and returns a `Promise<Response>` |
| `abort` | `abort(reason)` | Cancels all active calls and prevents further use |
| `signal` | `AbortSignal` | Read-only shared cancellation signal |
| `aborted` | `boolean` | Read-only cancellation state |

## Throws

| Condition | Error |
|---|---|
| Invalid URL | AssertionError: `url must be a valid url` |
| Invalid requester or per-call options | AssertionError: `options must be a valid options object` |
| A non-replayable body with retries enabled | `TypeError` in all environments |

The URL and options assertions run outside production.

## Examples

```js
import { request } from '@kalisio/common-core/operators/request'

const req = request('https://example.com/api/resources', { retries: 2 })
const response = await req.fetch()
const data = await response.json()
```

The bound URL can be inspected and reused with different options:

```js
console.log(req.url) // 'https://example.com/api/resources'

await req.fetch()
await req.fetch({ method: 'HEAD', retries: 0 })
```

### Default and per-call options

```js
import { request } from '@kalisio/common-core/operators/request'

const req = request('https://example.com/api/resources', {
  retries: 3,
  timeout: 5000,
  headers: { 'x-client': 'common-core' }
})

const response = await req.fetch({
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ name: 'roads' }),
  retries: 0
})
```

### Custom retry policy

```js
import { request } from '@kalisio/common-core/operators/request'
import { shouldRetryByDefault } from '@kalisio/common-core/runtime'

const req = request('https://example.com/api/resources', {
  retries: 2,
  shouldRetry: (context) => shouldRetryByDefault(context) || context.response?.status === 409
})

await req.fetch()
```

### Cancellation

```js
import { request } from '@kalisio/common-core/operators/request'

const req = request('https://example.com/api/resources', { retries: 2 })

const loading = req.fetch()
// From a separate event handler:
req.abort(new Error('cancelled'))

await loading // Rejects with the cancellation reason.
```

### Streaming

```js
import { request } from '@kalisio/common-core/operators/request'

const req = request('https://example.com/api/download')
const response = await req.fetch()
const reader = response.body.getReader()

while (true) {
  const { done, value } = await reader.read()
  if (done) break
  process(value)
}
```

Calling `abort()` also interrupts an active response stream.
