---
title: request
description: Create a URL-bound HTTP request with retry, timeout and cancellation support.
---

# request

Creates an HTTP request operation bound to a single URL. It delegates execution, retries, timeouts
and cancellation to the [requester](../runtime/requester.md) runtime.

The operation can execute multiple `fetch()` calls against the same URL, using shared defaults and
a shared cancellation signal. Each call may override its options and returns a native `Response`.

::: tip

Use `createRequester()` instead when requests need to target different URLs.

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

See [createRequester](../runtime/requester.md#createrequester) for retry, timeout and cancellation options.

Other options (`method`, `headers`, `body`, etc.) are forwarded to native `fetch`. Per-call options
override these defaults; headers are merged by name.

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
