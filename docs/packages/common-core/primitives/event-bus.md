---
title: event-bus
description: EventBus class with independent subscriptions and synchronous dispatch.
---

# EventBus

`EventBus` dispatches events synchronously in subscription order. Subscriptions are independent, even when the same callback is registered several times. Listener errors and rejected promises are logged without interrupting other listeners.

## Constructor

### Signature

```js
new EventBus()
```

## Properties

| Name | Type | Readonly | Description |
|---|---|---|---|
| `destroyed` | `boolean` | yes | Destruction state. |

## Methods

### on

Adds an independent subscription, even if the same callback is already registered.

#### Signature

```js
bus.on(event, callback)
```

#### Parameters

| Name | Type | Required | Default | Description |
|---|---|---|---|---|
| `event` | `string \| symbol` | yes | — | Non-empty event name or symbol. |
| `callback` | `function` | yes | — | Listener receiving the event envelope. |

#### Returns

| Type | Description |
|---|---|
| `function` | Unsubscribe function that removes only this subscription. |

#### Throws

Throws `Error` after destruction. Development assertions reject invalid event names and callbacks.

### once

Removes this subscription before invoking the callback, including during nested emissions.

#### Signature

```js
bus.once(event, callback)
```

#### Parameters

| Name | Type | Required | Default | Description |
|---|---|---|---|---|
| `event` | `string \| symbol` | yes | — | Non-empty event name or symbol. |
| `callback` | `function` | yes | — | Listener receiving the event envelope. |

#### Returns

| Type | Description |
|---|---|
| `function` | Unsubscribe function that removes only this subscription. |

#### Throws

Throws `Error` after destruction. Development assertions reject invalid event names and callbacks.

### off

Removes the first matching subscription, including one registered with `once()`.

#### Signature

```js
bus.off(event, callback)
```

#### Parameters

| Name | Type | Required | Default | Description |
|---|---|---|---|---|
| `event` | `string \| symbol` | yes | — | Non-empty event name or symbol. |
| `callback` | `function` | yes | — | Listener receiving the event envelope. |

### offAll

Removes every subscription for the event.

#### Signature

```js
bus.offAll(event)
```

#### Parameters

| Name | Type | Required | Default | Description |
|---|---|---|---|---|
| `event` | `string \| symbol` | yes | — | Non-empty event name or symbol. |

### emit

Calls listeners synchronously with `{ type: event, timestamp: Date.now(), data }`. New listeners wait for the next emission. Listeners removed before their turn are skipped. The bus logs exceptions and promise rejections without awaiting callbacks.

#### Signature

```js
bus.emit(event, data)
```

#### Parameters

| Name | Type | Required | Default | Description |
|---|---|---|---|---|
| `event` | `string \| symbol` | yes | — | Non-empty event name or symbol. |
| `data` | `any` | no | `undefined` | Payload delivered to listeners. |

### listenerCount

Counts current subscriptions for one event.

#### Signature

```js
bus.listenerCount(event)
```

#### Parameters

| Name | Type | Required | Default | Description |
|---|---|---|---|---|
| `event` | `string \| symbol` | yes | — | Non-empty event name or symbol. |

#### Returns

| Type | Description |
|---|---|
| `number` | Active subscriptions, including duplicates. |

### destroy

Clears all subscriptions and stops any emission in progress. Further emissions are ignored. The bus cannot be restarted.

#### Signature

```js
bus.destroy()
```

## Examples

```js
import { EventBus } from '@kalisio/common-core/primitives'

const bus = new EventBus()
const stop = bus.on('layer:added', ({ data }) => {
  console.log(data.layerId)
})

bus.emit('layer:added', { layerId: 'roads' })
stop()
bus.destroy()
```

Applications can pass a bus to the [locale manager](../runtime/locales.md#createlocales). To subscribe to several events or await the next matching emission, see the [event utilities](../utilities/event.md).

`EventBus` is still exported by `@kalisio/common-core/runtime` during the transition; import it from `@kalisio/common-core/primitives`.

The [event bus of the application](../runtime/event-bus.md), shared by its packages, is an instance of this class created by [setup](../setup.md).
