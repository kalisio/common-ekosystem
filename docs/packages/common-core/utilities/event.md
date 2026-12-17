---
title: event
description: Generic helpers for subscribing to events and waiting for event emissions.
---

# event

Generic helpers for subscribing to events and waiting for event emissions.

These helpers work with any emitter implementing `on(event, callback)` and returning an unsubscribe function, including `EventBus` and `Clock`.

## listen

Subscribes multiple handlers to their respective events and returns a function that removes all subscriptions.

Supports string and symbol event names, automatic cleanup through an `AbortSignal`, and rollback if a subscription fails.

### Signature

```js
event.listen(emitter, handlers, options = {})
```

### Parameters

| Name | Type | Required | Default | Description |
|---|---|---|---|---|
| `emitter` | `object` | yes | — | An emitter implementing `on(event, callback)` |
| `handlers` | `object` | yes | — | Map of event names to callback functions |
| `options.signal` | `AbortSignal` | no | — | Signal used to automatically remove subscriptions |

### Returns

| Type | Description |
|------|-------------|
| `function` | Function that removes all subscriptions. Can be called multiple times |

### Examples

```js
import { event } from '@kalisio/common-core/utilities'

const stop = event.listen(emitter, {
  connected: (payload) => console.log('Connected', payload),
  disconnected: () => console.log('Disconnected')
})

// Remove all subscriptions
stop()
```

Using an `AbortSignal`:

```js
const controller = new AbortController()

event.listen(emitter, {
  connected: onConnected,
  disconnected: onDisconnected
}, { signal: controller.signal })

// Automatically remove all subscriptions
controller.abort()
```

## waitFor

Returns a promise that resolves with the payload of the next emission of an event matching an optional synchronous filter.

The promise rejects if the filter throws an error or the provided `AbortSignal` is aborted.

The subscription is automatically removed when the promise settles.

### Signature

```js
event.waitFor(emitter, name, options = {})
```

### Parameters

| Name | Type | Required | Default | Description |
|---|---|---|---|---|
| `emitter` | `object` | yes | — | An emitter implementing `on(event, callback)` |
| `name` | `string \| symbol` | yes | — | Name of the event to wait for |
| `options.filter` | `function` | no | — | Synchronous predicate receiving the event payload |
| `options.signal` | `AbortSignal` | no | — | Signal used to cancel the wait |

### Returns

| Type | Description |
|------|-------------|
| `Promise<any>` | Resolves with the matching event payload or rejects on cancellation or filter error |

### Examples

Wait for an event:

```js
import { event } from '@kalisio/common-core/utilities'

const payload = await event.waitFor(emitter, 'connected')
```

Wait for an event matching a condition:

```js
const payload = await event.waitFor(emitter, 'status', {
  filter: (status) => status.ready === true
})
```

Wait with a timeout:

```js
const payload = await event.waitFor(emitter, 'connected', {
  signal: AbortSignal.timeout(5000)
})
```

Cancel an ongoing wait:

```js
const controller = new AbortController()

const pending = event.waitFor(emitter, 'connected', {
  signal: controller.signal
})

controller.abort()

await pending // Rejects with the signal's abort reason
```
