---
title: RoleRegistry
description: Registry of roles and their inheritance relationships.
---

# RoleRegistry

A specialized [Registry](../../common-core/structures/registry.md) that stores role definitions and resolves their inheritance. It does not associate roles with actors or define permission rules. Use [Authorization](./authorization.md) or [abilities.defineRoleAbilities()](../utilities/abilities.md#defineroleabilities) to translate roles into rules.

See [role inheritance and hooks](../index.md#role-inheritance-and-hooks) for parent constraints.

## Constructor

### Signature

```js
new RoleRegistry(name = 'roles')
```

### Parameters

| Name | Type | Required | Default | Description |
|---|---|---|---|---|
| `name` | `string` | no | `'roles'` | Registry name |

### Examples

```js
import { RoleRegistry } from '@kalisio/common-authorization'

const roles = new RoleRegistry()
roles.register('member', {})
roles.register('editor', { inherits: ['member'] })
roles.register('reviewer', { inherits: ['member'] })
roles.register('manager', { inherits: ['editor', 'reviewer'] })
```

## Properties

| Name | Type | Readonly | Description |
|---|---|---|---|
| `name` | `string` | yes | Registry name |
| `size` | `number` | yes | Number of registered roles |
| `version` | `number` | yes | Mutation counter, initially zero; changes after registration, replacement, successful removal or clearing |

## Methods

The following read operations retain the behavior of [Registry](../../common-core/structures/registry.md):

| Signature | Returns | Description |
|-----------|---------|-------------|
| `roles.get(name)` | `Object \| undefined` | Stored definition or undefined |
| `roles.has(name)` | `boolean` | Whether a role exists |
| `roles.keys()` | `string[]` | Role names in registration order |
| `roles.values()` | `Object[]` | Stored definitions in registration order |
| `roles.entries()` | `Array` | Name-definition pairs in registration order |

### register

Registers a new role. Duplicate names and invalid inheritance are rejected.

#### Signature

```js
roles.register(name, definition)
```

#### Parameters

| Name | Type | Required | Default | Description |
|---|---|---|---|---|
| `name` | `string` | yes | — | Unique role name |
| `definition` | `Object` | yes | — | Role definition |
| `definition.inherits` | `string[]` | no | `[]` | Parent roles in precedence order |

#### Returns

| Type | Description |
|------|-------------|
| `Object` | Stored role definition |

#### Examples

```js
roles.register('owner', { inherits: ['manager'] })
```

### replace

Replaces the definition of an existing role without changing its registration order. The replacement must preserve an acyclic hierarchy.

#### Signature

```js
roles.replace(name, definition)
```

#### Parameters

| Name | Type | Required | Default | Description |
|---|---|---|---|---|
| `name` | `string` | yes | — | Existing role name |
| `definition` | `Object` | yes | — | New role definition |

#### Returns

| Type | Description |
|------|-------------|
| `Object` | Stored role definition |

#### Examples

```js
roles.replace('manager', { inherits: ['reviewer', 'editor'] })
```

### unregister

Removes a role. A role inherited directly or indirectly by another role cannot be removed until its descendants no longer depend on it.

#### Signature

```js
roles.unregister(name)
```

#### Parameters

| Name | Type | Required | Default | Description |
|---|---|---|---|---|
| `name` | `string` | yes | — | Role name |

#### Returns

| Type | Description |
|------|-------------|
| `boolean` | Whether a role was removed |

#### Examples

```js
roles.unregister('owner')
```

### clear

Removes all roles and increments the registry version.

#### Signature

```js
roles.clear()
```

#### Returns

| Type | Description |
|------|-------------|
| `void` | No return value |

#### Examples

```js
roles.clear()
```

### resolve

Resolves the requested roles and their ancestors in rule definition order. Parents are traversed in their declared order, then the child. Multiple requested roles are traversed in input order. Each role appears once, even when reached through several inheritance paths. Unknown roles are rejected. Later emitted rules have higher CASL priority when applicable. For unrelated roles with conflicting rules, the order in the supplied list decides precedence. Supply the least authoritative role first when the more authoritative role should override it.

#### Signature

```js
roles.resolve(names)
```

#### Parameters

| Name | Type | Required | Default | Description |
|---|---|---|---|---|
| `names` | `string[]` | yes | — | Role names to resolve |

#### Returns

| Type | Description |
|------|-------------|
| `string[]` | Resolved roles in definition order |

#### Examples

```js
roles.resolve(['manager'])
// ['member', 'editor', 'reviewer', 'manager']
```

### inherits

Tests direct or transitive inheritance. A role is considered to inherit itself.

#### Signature

```js
roles.inherits(name, ancestor)
```

#### Parameters

| Name | Type | Required | Default | Description |
|---|---|---|---|---|
| `name` | `string` | yes | — | Role name |
| `ancestor` | `string` | yes | — | Ancestor role name |

#### Returns

| Type | Description |
|------|-------------|
| `boolean` | Whether the relationship exists |

#### Examples

```js
roles.inherits('manager', 'member') // true
roles.inherits('editor', 'reviewer') // false
```

### getAncestors

Lists ancestors without duplicates, excluding the role itself, in reverse resolution order.

#### Signature

```js
roles.getAncestors(name)
```

#### Parameters

| Name | Type | Required | Default | Description |
|---|---|---|---|---|
| `name` | `string` | yes | — | Role name |

#### Returns

| Type | Description |
|------|-------------|
| `string[]` | Ancestor names |

#### Examples

```js
roles.getAncestors('manager')
// ['reviewer', 'editor', 'member']
```

### getDescendants

Lists direct and indirect descendants, excluding the role itself, in registration order.

#### Signature

```js
roles.getDescendants(name)
```

#### Parameters

| Name | Type | Required | Default | Description |
|---|---|---|---|---|
| `name` | `string` | yes | — | Role name |

#### Returns

| Type | Description |
|------|-------------|
| `string[]` | Descendant names |

#### Examples

```js
roles.getDescendants('member')
// ['editor', 'reviewer', 'manager']
```
