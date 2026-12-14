---
title: Clock
description: Runtime clock supporting realtime and simulated time, temporal windows, bounds, and events.
---

# Clock

`Clock` is a mutable temporal reference that follows wall-clock time or progresses at a configurable speed. It supports temporal windows, playback bounds, looping, and notifications. Time is calculated on demand; a timer is created only when needed for event observers.

```js
import { Clock } from '@kalisio/common-time'
```

## Constructor

Creates a running clock. In `realtime` mode, it follows system time and ignores `initialTime`. In `simulated` mode, it starts at `initialTime` and progresses using a monotonic reference. A non-unit speed selects simulated mode automatically unless `mode` is explicitly specified.

### Signature

```js
new Clock(config, initialTime)
```

### Parameters

| Name | Type | Required | Default | Description |
|---|---|---|---|---|
| `config` | `object` | no | `{}` | Clock configuration. |
| `initialTime` | `DateTime \| Date \| number \| string \| object` | no | `Date.now()` | Simulated starting instant. |

### Clock configuration

These options control playback and event timing.

#### Options

| Name | Type | Required | Default | Description |
|---|---|---|---|---|
| `mode` | `string` | no | `'realtime'` | `'realtime'` or `'simulated'`. |
| `timezone` | `string` | no | `'UTC'` | IANA timezone for parsing and representing instants. |
| `speed` | `number` | no | `1` | Finite nonzero multiplier; negative values reverse simulated time. Realtime requires `1`. |
| `tickInterval` | `number` | no | `1000` | Integer from 0 to 2147483647 in real milliseconds. Zero disables the periodic timer. |
| `window` | `object \| null` | no | `null` | `{ start, end }` offsets relative to the current instant, as ISO duration strings or `Duration` instances. |
| `bounds` | `object \| null` | no | `null` | `{ start, end }` instants restricting playback. The end must be strictly later than the start, even when looping is disabled. |
| `loop` | `boolean` | no | `false` | Wrap at bounds rather than end; requires nonempty bounds. |

`window` uses **time-based** ISO 8601 durations, such as `-PT3H` and `PT0S`. Calendar offsets (`P1D`, `P1M`, etc.) are not supported. Offsets must be ordered. The `bounds` range is half-open, `[start, end)`. With looping disabled, reaching `end` or crossing below `start` ends playback and leaves the clock at the corresponding bound.

### Throws

`TypeError` for invalid option shapes or types; `RangeError` for unknown option names or invalid modes, speed, tick intervals, timezone, window, bounds or starting time.

### Examples

```js
const realtime = new Clock({ timezone: 'Europe/Paris' })

const playback = new Clock({
  mode: 'simulated',
  speed: 60,
  window: { start: '-PT3H', end: 'PT0S' },
  bounds: {
    start: '2026-11-20T09:00:00Z',
    end: '2026-11-20T15:00:00Z'
  },
  loop: true
}, '2026-11-20T12:00:00Z')

const range = playback.range() // TimeRange for the rolling three-hour window
```

## Properties

| Name | Type | Readonly | Description |
|---|---|---|---|
| `disposed` | `boolean` | yes | Whether `dispose()` has been called. |

## Methods

### config

Returns a copy of the normalized configuration. Nested `window` and `bounds` objects are also copied; changing the result does not reconfigure the clock.

#### Signature

```js
clock.config()
```

#### Returns

| Type | Description |
|------|-------------|
| `object` | Clock configuration. |

#### Examples

```js
realtime.config()
// { mode: 'realtime', timezone: 'Europe/Paris', speed: 1,
//   tickInterval: 1000, window: null, bounds: null, loop: false }
```

### state

Returns a frozen snapshot. The snapshot and its `DateTime` / `TimeRange` values are immutable; the clock itself is mutable.

#### Signature

```js
clock.state()
```

#### Returns

| Property | Type | Description |
|----------|------|-------------|
| `time` | `DateTime` | Current instant. |
| `range` | `TimeRange \| null` | Resolved temporal window, or `null` when no window is set. |
| `status` | `string` | `'running'`, `'paused'`, or `'ended'`. |

#### Examples

```js
const { time, range, status } = playback.state()
range.duration.toISOString() // 'PT3H'
```

### now

Returns the current `DateTime` in the configured timezone. Realtime clocks follow wall time; simulated clocks use elapsed monotonic time multiplied by speed.

#### Signature

```js
clock.now()
```

#### Returns

| Type | Description |
|------|-------------|
| `DateTime` | Current instant. |

#### Examples

```js
playback.now().toISOString()
```

### range

Resolves the configured `window` offsets against the current instant. `range` is a `TimeRange`, not a tick period; it is `null` when `window` is not configured.

#### Signature

```js
clock.range()
```

#### Returns

| Type | Description |
|------|-------------|
| `TimeRange \| null` | Current resolved time range. |

#### Examples

```js
const clock = new Clock({
  mode: 'simulated',
  window: { start: '-PT3H', end: 'PT0S' }
}, '2026-11-20T12:00:00Z')

clock.range().toString()
// '2026-11-20T09:00:00.000Z/2026-11-20T12:00:00.000Z'
clock.dispose()
```

### configure

Validates and applies partial configuration changes without replacing the instance. `undefined` values leave options unchanged; `window: null` or `bounds: null` clear those options. Switching to `realtime` without specifying a speed resets the speed to `1`. Setting a speed other than `1` without specifying a mode selects `simulated`. Validation failure keeps the previous configuration. A valid reconfiguration of an ended clock preserves its ended status. A successful change emits `change`, and may emit `end` if new bounds are reached.

#### Signature

```js
clock.configure(changes)
```

#### Parameters

| Name | Type | Required | Default | Description |
|---|---|---|---|---|
| `changes` | `object` | yes | — | Partial configuration using constructor options. |

#### Returns

| Type | Description |
|------|-------------|
| `Clock` | Current instance. |

#### Examples

```js
playback.configure({ speed: -2 })
playback.configure({ window: { start: '-PT1H', end: 'PT0S' } })
playback.configure({ window: null })
```

### set

Sets the clock instant. Realtime clocks become simulated. Running/paused status is preserved; setting an ended clock makes it paused. An out-of-bounds instant is rejected when `loop` is false, or wrapped when `loop` is true. Emits `change` on success.

#### Signature

```js
clock.set(value)
```

#### Parameters

| Name | Type | Required | Default | Description |
|---|---|---|---|---|
| `value` | `DateTime \| Date \| number \| string \| object` | yes | — | New instant. |

#### Returns

| Type | Description |
|------|-------------|
| `Clock` | Current instance. |

#### Examples

```js
realtime.set('2026-11-20T12:00:00Z')
realtime.config().mode // 'simulated'
```

### pause

Stops progression at the current instant. A successful transition emits `pause`, then `change`; it has no effect if already paused or ended.

#### Signature

```js
clock.pause()
```

#### Returns

| Type | Description |
|------|-------------|
| `Clock` | Current instance. |

### resume

Resumes a paused clock. An ended clock must first be moved using `set()` or `reset()`. A successful transition emits `resume`, then `change`. A realtime clock returns to wall-clock time when resumed. If that puts it outside its non-looping bounds, it emits `end`.

#### Signature

```js
clock.resume()
```

#### Returns

| Type | Description |
|------|-------------|
| `Clock` | Current instance. |

#### Examples

```js
playback.pause()
playback.resume()
```

### speed

Gets the configured multiplier or sets it and switches to simulated mode. Negative speeds run backward. Zero and non-finite speeds are rejected.

#### Signature

```js
clock.speed()
clock.speed(value)
```

#### Parameters

| Name | Type | Required | Default | Description |
|---|---|---|---|---|
| `value` | `number` | no | — | Finite nonzero speed to set. |

#### Returns

| Type | Description |
|------|-------------|
| `number` | Speed when called without arguments. |
| `Clock` | Current instance when setting speed. |

#### Examples

```js
playback.speed(10)
playback.speed() // 10
```

### reset

Restores a running realtime clock at the current system time, with `speed: 1`, `bounds: null`, and `loop: false`. Preserves the configured timezone, tick interval, and temporal window. Emits `reset`, then `change`.

#### Signature

```js
clock.reset()
```

#### Returns

| Type | Description |
|------|-------------|
| `Clock` | Current instance. |

#### Examples

```js
playback.reset()
playback.config().mode // 'realtime'
```

### dispose

Stops the timer and destroys the event bus. Idempotent. Most methods reject calls after disposal; `off()` and `dispose()` may still be called.

#### Signature

```js
clock.dispose()
```

#### Returns

| Type | Description |
|------|-------------|
| `undefined` | No return value. |

#### Examples

```js
realtime.dispose()
realtime.disposed // true
```

## Events

Callbacks receive the event payload directly. `on()` subscribes, `once()` subscribes for one notification, and `off()` removes one matching subscription. `on()` and `once()` return unsubscribe functions.

| Event | Payload | Description |
|-------|---------|-------------|
| `tick` | `{ time, range }` | Periodic notification while running. |
| `change` | `{ time, range, status }` | Explicit clock modification. |
| `pause` | `{ time, range, status }` | Paused. |
| `resume` | `{ time, range, status }` | Resumed. |
| `reset` | `{ time, range, status }` | Reset to realtime. |
| `end` | `{ time, range, status }` | Reached a playback bound and stopped. |
| `loop` | `{ time, cycles, direction }` | Crossed playback bounds; `cycles` is positive and `direction` is `1` or `-1`. |

`time` is a `DateTime`; `range` is a `TimeRange` or `null`. Periodic timers run only while the clock is running, `tickInterval > 0`, and at least one `tick`, `loop`, or `end` observer exists. `tickInterval` is measured in real milliseconds, regardless of simulation speed. Other changes are still computed on demand.

### Signature

```js
clock.on(event, callback)
clock.once(event, callback)
clock.off(event, callback)
```

### Parameters

| Name | Type | Required | Default | Description |
|---|---|---|---|---|
| `event` | `string \| symbol` | yes | — | Event name. Built-in clock events use the strings listed above. |
| `callback` | `function` | yes | — | Receives the corresponding payload. |

### Returns

| Method | Type | Description |
|--------|------|-------------|
| `on`, `once` | `function` | Unsubscribe function. |
| `off` | `undefined` | Removes the first matching subscription. |

### Examples

```js
const clock = new Clock({ window: { start: '-PT3H', end: 'PT0S' } })

const unsubscribe = clock.on('tick', ({ time, range }) => {
  console.log(time.toISOString(), range.toString())
})

unsubscribe()
clock.dispose()
```
