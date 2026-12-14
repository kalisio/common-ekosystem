---
title: axes
description: Constants and validators for geographic coordinate axes.
---

# axes

## Constants

### AXES

Enum-like object of supported coordinate axis identifiers.

```js
AXES = {
  LATITUDE: 'LAT',
  LONGITUDE: 'LON',
  ALTITUDE: 'ALT'
}
```

## isValidAxis

Returns `true` if `axis` is a recognized axis value from `AXES`.

### Signature

```js
isValidAxis(axis)
```

### Parameters

| Name | Type | Required | Default | Description |
|---|---|---|---|---|
| `axis` | `string` | yes | — | Value to check |

### Returns

| Type | Description |
|------|-------------|
| `boolean` | `true` if the value is a valid axis |

### Throws

Throws if `axis` is not a string.

### Examples

```js
isValidAxis('LAT')     // true
isValidAxis('LON')     // true
isValidAxis('ALT')     // true
isValidAxis('X')       // false
```

## isLatitude

Returns `true` if `axis` is the latitude axis (`'LAT'`).

### Signature

```js
isLatitude(axis)
```

### Parameters

| Name | Type | Required | Default | Description |
|---|---|---|---|---|
| `axis` | `string` | yes | — | Value to check |

### Returns

| Type | Description |
|------|-------------|
| `boolean` | `true` if the axis is latitude |

### Throws

Throws if `axis` is not a string.

### Examples

```js
isLatitude('LAT')   // true
isLatitude('LON')   // false
```

## isLongitude

Returns `true` if `axis` is the longitude axis (`'LON'`).

### Signature

```js
isLongitude(axis)
```

### Parameters

| Name | Type | Required | Default | Description |
|---|---|---|---|---|
| `axis` | `string` | yes | — | Value to check |

### Returns

| Type | Description |
|------|-------------|
| `boolean` | `true` if the axis is longitude |

### Throws

Throws if `axis` is not a string.

### Examples

```js
isLongitude('LON')   // true
isLongitude('LAT')   // false
```

## isAltitude

Returns `true` if `axis` is the altitude axis (`'ALT'`).

### Signature

```js
isAltitude(axis)
```

### Parameters

| Name | Type | Required | Default | Description |
|---|---|---|---|---|
| `axis` | `string` | yes | — | Value to check |

### Returns

| Type | Description |
|------|-------------|
| `boolean` | `true` if the axis is altitude |

### Throws

Throws if `axis` is not a string.

### Examples

```js
isAltitude('ALT')   // true
isAltitude('LAT')   // false
```
