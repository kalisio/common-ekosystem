---
title: common-time
description: Time utilities for the Kalisio ekosystem
---

# common-time

*Time utilities for the Kalisio ekosystem.*

## Overview

`@kalisio/common-time` provides utilities and models for dates, durations, time ranges, timezones, and application clocks.

It is organized around three modules:

- [utilities](./utilities/date.md) — Stateless helpers for dates, durations, timezones, and time series.
- [models](./models/date-time.md) — Immutable temporal values and ranges.
- [runtime](./runtime/clock.md) — Clocks, event listeners, and locale integration.

To enable localized parsing or formatting, initialize the common-core locale registry and [register the time locale resources](./runtime/locales.md).

The API uses native JavaScript values, ISO 8601 strings, and the temporal models below.

### Instants, intervals and playback

A [DateTime](./models/date-time.md) represents an instant in a timezone. A [TimeRange](./models/time-range.md) includes its start and excludes its end, so adjacent ranges can share a boundary. Its elapsed [Duration](./models/duration.md) can vary across daylight saving transitions.

The [Clock](./runtime/clock.md) follows real time or simulates playback. Its window moves with the current instant, while its bounds limit playback. [Time series utilities](./utilities/time-series.md) locate samples around a given instant in an ascending series.

## Installation

::: code-group

```bash [pnpm]
pnpm add @kalisio/common-time
```

```bash [npm]
npm install @kalisio/common-time
```

```bash [yarn]
yarn add @kalisio/common-time
```

:::

Node.js 24 or later is required when running in Node.js. The package declares `@kalisio/common-core`, `moment`, and `moment-timezone` as peer dependencies.

```js
import {
  DateTime, Duration, TimeRange,
  date, duration, timezone, timeSeries,
  Clock,
  registerTimeLocales, loadTimeLocale
} from '@kalisio/common-time'
```

## Usage

### Using time utilities

Use stateless utility functions to manipulate standard JavaScript values:

- [date](./utilities/date.md) — Date parsing, formatting, and manipulation.
- [duration](./utilities/duration.md) — Duration parsing, conversion, and manipulation.
- [timezone](./utilities/timezone.md) — Timezone-related operations.
- [timeSeries](./utilities/time-series.md) — Time series operations.

### Working with temporal models

Use immutable temporal models to represent and manipulate time values:

- [DateTime](./models/date-time.md) — An instant associated with an IANA timezone.
- [Duration](./models/duration.md) — A fixed time amount or calendar period.
- [TimeRange](./models/time-range.md) — A half-open temporal range.

```js
const start = DateTime.from('2026-11-20T10:00:00Z')
const elapsed = Duration.from('PT3H')
const end = start.add(elapsed)

const range = new TimeRange(start.toISOString(), end.toISOString())

range.duration.toISOString() // 'PT3H'
range.contains('2026-11-20T11:00:00Z') // true
```

Operations on temporal models return new instances without modifying the original values.

### Using a clock

Use [Clock](./runtime/clock.md) to manage application time, either in realtime or simulated mode.

Clocks support configurable playback speed, temporal windows, bounds, looping, and event notifications.

```js
const clock = new Clock({
  timezone: 'Europe/Paris',
  tickInterval: 1000,
  window: { start: '-PT3H', end: 'PT0S' }
})

const unsubscribe = clock.on('tick', ({ time, range }) => {
  console.log(time.toISOString(), range)
})

function stopClock () {
  unsubscribe()
  clock.dispose()
}
```
