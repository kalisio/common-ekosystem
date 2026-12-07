---
title: execute
description: Run dynamically submitted tasks in FIFO order with a concurrency limit.
---

# execute

## Signature

```js
execute(options = {})
```

## Description

Creates a runner for synchronous or asynchronous task functions. `run(task)` queues a function and invokes it without arguments in a microtask once a slot is available. Tasks start in submission order. With more than one slot, they can finish in a different order. The runner continues processing tasks after a failure.

The concurrency limit accepts a positive safe integer or `Infinity` for unlimited concurrency.

`settle()` returns an already fulfilled promise if called while idle. A pending call waits for all tasks regardless of outcome, including tasks submitted during the wait and synchronous submissions from the idle notification. The runner provides no cancellation or timeout. A task that never settles retains its slot and keeps pending settlement promises waiting.

**State notifications**

`onChange` runs synchronously when the published `pending` or `running` count changes. It receives a fresh snapshot of `pending`, `running`, `size` and `idle`. The first notification follows the first submission. The runner fills available slots before notifying observers, including when a task finishes and queued work can take its slot.

The callback may submit tasks with `run()`. The runner processes those submissions after the callback returns. It proceeds without awaiting the callback's return value and reports thrown errors and asynchronous rejections through the [runtime logger](../runtime/logger.md).

## Parameters

| Name | Type | Required | Description |
|------|------|----------|-------------|
| `options` | `object` | no | Plain object with runner options |
| `options.concurrency` | `number` | no | Maximum number of occupied execution slots. Defaults to `1` |
| `options.onChange` | `(state) => any` | no | State change callback |

## Returns

A runner with the methods and read-only properties below.

| Method | Returns | Description |
|---|---|---|
| `run(task)` | `Promise` | Fulfills with the task's result or rejects with its thrown error or rejection reason. |
| `settle()` | `Promise<undefined>` | Fulfills when the runner is idle. |

| Property | Type | Description |
|---|---|---|
| `pending` | `number` | Number of tasks waiting for a slot. |
| `running` | `number` | Number of occupied slots, including tasks scheduled to start in a microtask. |
| `size` | `number` | Sum of `pending` and `running`. |
| `idle` | `boolean` | Whether `size` is zero. |

## Throws

Invalid concurrency values throw a `TypeError` in all environments. Development assertions raise an `AssertionError` if `options` is invalid, if a supplied `onChange` is invalid, or if `run()` receives a value other than a function.

## Examples

```js
import { execute } from '@kalisio/common-core/operators/execute'

const runner = execute({ concurrency: 2 })
const first = runner.run(() => 'first')
const second = runner.run(async () => 'second')
const third = runner.run(() => 'third')

runner.running // 2
runner.pending // 1

await Promise.all([first, second, third]) // ['first', 'second', 'third']
await runner.settle() // undefined
runner.idle // true
```
