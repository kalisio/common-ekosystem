---
title: Queue
description: A first-in, first-out queue for JavaScript values.
---

# Queue

Stores values in first-in, first-out (FIFO) order. The queue accepts any JavaScript value, including `null` and `undefined`, and preserves object references. Each queue operation takes O(1) time, and storage is O(n) for n queued values.

## Constructor

Creates an independent, empty queue. The constructor takes no parameters.

### Signature

```js
new Queue()
```

### Examples

```js
import { Queue } from '@kalisio/common-core/primitives'

const queue = new Queue()
```

## Properties

| Name | Type | Readonly | Description |
|---|---|---|---|
| `size` | `number` | yes | Number of queued values. |

## Methods

### enqueue

#### Signature

```js
queue.enqueue(value)
```

#### Parameters

| Name | Type | Required | Default | Description |
|---|---|---|---|---|
| `value` | `any` | no | — | Value to add to the back of the queue. Omitting it queues `undefined`. |

#### Returns

`undefined`.

### dequeue and peek

#### Signature

```js
queue.dequeue()
queue.peek()
```

#### Returns

Both methods return the oldest queued value, or `undefined` when the queue is empty. Only `dequeue()` removes the value. Check `isEmpty()` before reading when you need to distinguish an empty queue from a queued `undefined`.

#### Examples

```js
queue.enqueue('first')
queue.enqueue('second')

queue.peek() // 'first'
queue.size // 2
queue.dequeue() // 'first'
queue.dequeue() // 'second'
queue.isEmpty() // true
```

### isEmpty and clear

#### Signature

```js
queue.isEmpty()
queue.clear()
```

#### Returns

`isEmpty()` returns `true` when the queue contains no values and `false` otherwise. `clear()` removes all queued values and returns `undefined`. The queue can be reused immediately.
