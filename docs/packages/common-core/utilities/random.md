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

| Parameter | Type     | Description           |
| --------- | -------- | --------------------- |
| `min`     | `number` | Minimum integer value |
| `max`     | `number` | Maximum integer value |

### Returns

A random integer between `min` and `max`, inclusive.

### Example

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

| Parameter | Type     | Description   |
| --------- | -------- | ------------- |
| `min`     | `number` | Minimum value |
| `max`     | `number` | Maximum value |

### Returns

A random number greater than or equal to `min` and lower than `max`.

### Example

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

| Parameter | Type    | Description                    |
| --------- | ------- | ------------------------------ |
| `array`   | `Array` | Non-empty array to select from |

### Returns

A randomly selected element from `array`.

### Example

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

| Parameter   | Type       | Description                                                  |
| ----------- | ---------- | ------------------------------------------------------------ |
| `generator` | `Function` | Function invoked to generate each value                      |
| `count`     | `number`   | Number of values to generate. Must be a non-negative integer |

### Returns

An array containing `count` generated values.

### Example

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

| Parameter | Type    | Description      |
| --------- | ------- | ---------------- |
| `array`   | `Array` | Array to shuffle |

### Returns

A new array containing the same elements in randomized order.

### Example

```js
const source = [1, 2, 3, 4]
const result = random.shuffle(source)
// source remains [1, 2, 3, 4]
// result contains the same values in a random order
```


## uuid

Returns a cryptographically secure version 4 UUID as a 36-character string using `globalThis.crypto.randomUUID()`.

Browsers require a secure context, such as a page served over HTTPS. [MDN reference for randomUUID](https://developer.mozilla.org/en-US/docs/Web/API/Crypto/randomUUID)

### Example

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

| Option | Type | Default | Description |
|---|---|---|---|
| `length` | Integer | `20` | Total number of characters |
| `lowercase` | Boolean | `true` | Enable ASCII lowercase letters (`a-z`) |
| `uppercase` | Boolean | `true` | Enable ASCII uppercase letters (`A-Z`) |
| `digits` | Boolean | `true` | Enable ASCII digits (`0-9`) |
| `symbols` | Boolean | `true` | Enable the 32 printable ASCII punctuation characters |

The password includes at least one character from each enabled category. Remaining characters are drawn from the combined enabled character sets. Rejection sampling avoids modulo bias, and a secure Fisher-Yates shuffle randomizes character positions.

### Examples

```js
random.password()
random.password({ length: 24 })
random.password({ length: 8, lowercase: false, uppercase: false, symbols: false })
```

### Validation

The optional argument must be a plain object. The length must be a positive integer and category options must be booleans. At least one category must be enabled, and the length must be at least the number of enabled categories.
