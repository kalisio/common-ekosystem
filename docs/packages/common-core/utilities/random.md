---

title: random
description: Utilities for generating random values, shuffling arrays, and creating cryptographically secure UUIDs and passwords.
---

# random

Utilities for generating random values, shuffling arrays, and creating cryptographically secure UUIDs and passwords.


::: warning Security considerations

`random.integer()`, `random.number()`, `random.choice()`, and `random.shuffle()` use `Math.random()` and are suitable for tasks such as data sampling and test fixtures. `random.sample()` uses the caller's generator.

`random.uuid()` and `random.password()` use native Web Crypto for cryptographically secure generation. Both throw if their required API is unavailable.

:::


## integer

Returns a random integer between `min` and `max`, both inclusive.

### Signature

```js
random.integer(min, max)
```

### Parameters

| Name | Type | Required | Default | Description |
|---|---|---|---|---|
| `min` | `number` | yes | — | Minimum integer value |
| `max` | `number` | yes | — | Maximum integer value |

### Returns

A random integer between `min` and `max`, inclusive.

### Examples

```js
const value = random.integer(1, 10)
// => an integer between 1 and 10
```

## number

Returns a random number between `min` and `max`.

### Signature

```js
random.number(min, max)
```

### Parameters

| Name | Type | Required | Default | Description |
|---|---|---|---|---|
| `min` | `number` | yes | — | Minimum value |
| `max` | `number` | yes | — | Maximum value |

### Returns

A number in `[min, max)` for distinct bounds. Equal bounds return that value.

### Examples

```js
const value = random.number(0, 1)
// => a number >= 0 and < 1
```

## choice

Returns a randomly selected element from a non-empty array.

### Signature

```js
random.choice(array)
```

### Parameters

| Name | Type | Required | Default | Description |
|---|---|---|---|---|
| `array` | `Array` | yes | — | Non-empty array to select from |

### Returns

A randomly selected element from `array`.

### Examples

```js
const value = random.choice(['red', 'green', 'blue'])
// => 'red', 'green', or 'blue'
```

## sample

Generates an array of random values by invoking a generator function a given number of times.

### Signature

```js
random.sample(generator, count)
```

### Parameters

| Name | Type | Required | Default | Description |
|---|---|---|---|---|
| `generator` | `Function` | yes | — | Function invoked to generate each value |
| `count` | `number` | yes | — | Number of values to generate. Must be a non-negative integer |

### Returns

An array containing `count` generated values.

### Examples

```js
const values = random.sample(() => random.integer(1, 6), 3)
// => for example [2, 6, 4]
```

When `count` is `0`, an empty array is returned.

## shuffle

Returns a randomly shuffled copy of an array using the Fisher-Yates algorithm.
The input array is not modified.

### Signature

```js
random.shuffle(array)
```

### Parameters

| Name | Type | Required | Default | Description |
|---|---|---|---|---|
| `array` | `Array` | yes | — | Array to shuffle |

### Returns

A new array containing the same elements in randomized order.

### Examples

```js
const source = [1, 2, 3, 4]
const result = random.shuffle(source)
// source remains [1, 2, 3, 4]
// result contains the same values in a random order
```


## uuid

Returns a cryptographically secure version 4 UUID as a 36-character string using `globalThis.crypto.randomUUID()`.

Browsers require a secure context, such as a page served over HTTPS. [MDN reference for randomUUID](https://developer.mozilla.org/en-US/docs/Web/API/Crypto/randomUUID)

### Signature

```js
random.uuid()
```

### Returns

| Type | Description |
|---|---|
| `string` | Version 4 UUID |

### Examples

```js
const id = random.uuid()
```

## password

Returns a cryptographically secure password string using `globalThis.crypto.getRandomValues()`. This browser API is available in both secure and insecure contexts. [MDN reference for getRandomValues](https://developer.mozilla.org/en-US/docs/Web/API/Crypto/getRandomValues)

### Signature

```js
random.password(options = {})
```

### Parameters

| Name | Type | Required | Default | Description |
|---|---|---|---|---|
| `length` | Integer | no | `20` | Total number of characters |
| `lowercase` | Boolean | no | `true` | Enable ASCII lowercase letters (`a-z`) |
| `uppercase` | Boolean | no | `true` | Enable ASCII uppercase letters (`A-Z`) |
| `digits` | Boolean | no | `true` | Enable ASCII digits (`0-9`) |
| `symbols` | Boolean | no | `true` | Enable the 32 printable ASCII punctuation characters |

The password includes at least one character from each enabled category. Remaining characters are drawn from the combined enabled character sets. Rejection sampling avoids modulo bias, and a secure Fisher-Yates shuffle randomizes character positions.

### Returns

| Type | Description |
|---|---|
| `string` | Generated password. |

### Throws

The optional argument must be a plain object. The length must be a positive integer and category options must be booleans. At least one category must be enabled, and the length must be at least the number of enabled categories.

### Examples

```js
random.password()
random.password({ length: 24 })
random.password({ length: 8, lowercase: false, uppercase: false, symbols: false })
```
