---
title: event bus
description: The event bus shared by the packages of an application, one per process.
---

# event bus

The event bus of the application is an [EventBus](../primitives/event-bus.md) instance shared by its packages, one per process. It is created once, usually by [setup](../setup.md), and packages retrieve it with `getEventBus()` instead of receiving it as an option.

Use `getEventBus()` when a module requires the bus: if the application forgot to create it, the error is visible. Use `hasEventBus()` only when the module can work without the bus and has a fallback behavior.

## createEventBus

Creates the event bus of the process. Applications that do not call [setup](../setup.md) create it themselves before initializing the packages that use it.

### Signature

```js
createEventBus()
```

### Returns

| Type | Description |
|---|---|
| `EventBus` | The event bus of the process. |

### Throws

Throws `AssertionError` if the bus already exists; the existing bus is kept. The check is also active in production.

## getEventBus

Retrieves the event bus of the process.

### Signature

```js
getEventBus()
```

### Returns

| Type | Description |
|---|---|
| `EventBus` | The same event bus on every call. |

### Throws

Throws `AssertionError` if the bus has not been created. The check is also active in production, so that a package loaded twice, e.g. through both its ESM and CJS builds, fails visibly instead of using another bus.

## hasEventBus

Tells whether the event bus of the process has been created, without throwing.

### Signature

```js
hasEventBus()
```

### Returns

| Type | Description |
|---|---|
| `boolean` | `true` once the bus has been created. |

## Examples

```js
import { setup } from '@kalisio/common-core/setup'
import { getEventBus, hasEventBus } from '@kalisio/common-core/runtime'

setup()

const stop = getEventBus().on('layer:added', ({ data }) => {
  console.log(data.layerId)
})
getEventBus().emit('layer:added', { layerId: 'roads' })
stop()

// In a module whose notifications are optional
if (hasEventBus()) getEventBus().emit('cache:cleared')
```
