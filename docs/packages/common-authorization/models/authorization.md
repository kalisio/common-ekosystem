---
title: Authorization
description: Authorization hooks, role management and ability caching.
---

# Authorization

Manages an authorization policy for an application. Each instance owns its [RoleRegistry](./role-registry.md), its authorization hooks, and an optional cache of computed rules. It does not authenticate actors or enforce access on application resources by itself.

See [role inheritance and hooks](../index.md#role-inheritance-and-hooks) and [ability caching](../index.md#ability-caching) before configuring a policy.

## Constructor

Creates an independent authorization instance. Aliases are copied at construction. Caching is disabled unless a cache configuration is supplied.

### Signature

```js
new Authorization(options = {})
```

### Parameters

| Name | Type | Required | Default | Description |
|---|---|---|---|---|
| `options` | `Object` | no | `{}` | Authorization options |
| `options.aliases` | `Object` | no | — | Action aliases as arrays of action names |
| `options.cache` | `Object` | no | — | Enables rule caching |
| `options.cache.key` | `Function` | yes, if cache is enabled | — | `(actor, context) => Array<string \| number \| ObjectId>`, returning a non-empty list of key parts |
| `options.cache.max` | `number` | no | `Infinity` | Maximum entry count. Use a positive integer or `Infinity` |
| `options.cache.ttl` | `number` | no | `60000` | Entry lifetime in milliseconds. Use `0` to disable expiration |

### Examples

```js
import { Authorization, permissions } from '@kalisio/common-authorization'

const authorization = new Authorization({
  aliases: { read: ['get', 'find'] },
  cache: {
    key: actor => actor == null ? ['anonymous'] : ['actor', actor._id],
    max: 1000,
    ttl: 60000
  }
})
```

## Properties

| Name | Type | Readonly | Description |
|---|---|---|---|
| `roles` | `RoleRegistry` | yes | Role registry owned by the instance |

## Methods

### registerHook

Registers a named hook. Names must be unique. Registration makes previously cached rules stale.

#### Signature

```js
authorization.registerHook(name, hook)
```

#### Parameters

| Name | Type | Required | Default | Description |
|---|---|---|---|---|
| `name` | `string` | yes | — | Hook name |
| `hook` | `Function` | yes | — | Rule-definition hook |

#### Returns

| Type | Description |
|------|-------------|
| `void` | No return value |

#### Examples

```js
authorization.registerHook('public', (actor, { can }) => {
  can('read', 'publications')
})
```

### unregisterHook

Removes a named hook. Successful removal makes previously cached rules stale.

#### Signature

```js
authorization.unregisterHook(name)
```

#### Parameters

| Name | Type | Required | Default | Description |
|---|---|---|---|---|
| `name` | `string` | yes | — | Hook name |

#### Returns

| Type | Description |
|------|-------------|
| `boolean` | Whether a hook was removed |

#### Examples

```js
authorization.unregisterHook('public')
```

### defineAbility

Runs the registered hooks and builds a new CASL ability. Always computes rules directly, bypassing the cache.

#### Signature

```js
authorization.defineAbility(actor, context) // Promise<Ability>
```

#### Parameters

| Name | Type | Required | Default | Description |
|---|---|---|---|---|
| `actor` | `any` | yes | — | Actor supplied to hooks |
| `context` | `Object` | no | `{}` | Hook context |

#### Returns

| Type | Description |
|------|-------------|
| `Promise<Ability>` | Resolves to a new ability |

#### Examples

```js
const ability = await authorization.defineAbility({ _id: 'user-1' })
```

### getAbility

Retrieves rules from the cache or computes them on a miss. When caching is disabled, it delegates to `defineAbility()`. Each call returns an independent ability, even when several calls share cached rules.

#### Signature

```js
authorization.getAbility(actor, context) // Promise<Ability>
```

#### Parameters

| Name | Type | Required | Default | Description |
|---|---|---|---|---|
| `actor` | `any` | yes | — | Actor supplied to hooks |
| `context` | `Object` | no | `{}` | Hook context |

#### Returns

| Type | Description |
|------|-------------|
| `Promise<Ability>` | Resolves to a new ability with the computed or cached rules |

#### Examples

```js
const ability = await authorization.getAbility({ _id: 'user-1' })
```

### invalidateAbility

Removes the cached entry for the key computed from the actor and context. Returns false when no cache is configured or no entry was removed.

#### Signature

```js
authorization.invalidateAbility(actor, context)
```

#### Parameters

| Name | Type | Required | Default | Description |
|---|---|---|---|---|
| `actor` | `any` | yes | — | Actor supplied to hooks |
| `context` | `Object` | no | `{}` | Hook context |

#### Returns

| Type | Description |
|------|-------------|
| `boolean` | Whether a cache entry was removed |

#### Examples

```js
authorization.invalidateAbility({ _id: 'user-1' })
```

### clearAbilities

Clears the entire rule cache. Has no effect when caching is disabled.

#### Signature

```js
authorization.clearAbilities()
```

#### Returns

| Type | Description |
|------|-------------|
| `void` | No return value |

#### Examples

```js
authorization.clearAbilities()
```

## Examples

Wait for each membership scope before defining the next set of rules.

```js
authorization.registerHook('memberships', async (actor, { defineRoleAbilities }) => {
  for (const membership of actor.memberships) {
    const scope = await loadMembershipScope(membership)
    await defineRoleAbilities(membership.role, roleDefinitions, scope)
  }
})
```

Apply different role definitions to each organization.

```js
const authorization = new Authorization()
authorization.roles.register('member', {})
authorization.roles.register('manager', { inherits: ['member'] })

authorization.registerHook('projects', async (actor, { defineRoleAbilities }) => {
  for (const organization of actor.organizations ?? []) {
    await defineRoleAbilities(organization.role, {
      member: ({ can }) => can('read', 'projects'),
      manager: ({ can }) => can('update', 'projects')
    }, { organizationId: organization._id })
  }
})

const ability = await authorization.getAbility({
  organizations: [{ _id: 'org-1', role: 'manager' }]
})

permissions.can(ability, 'update', 'projects', { organizationId: 'org-1' })
// true
```

When the organization in the hook context affects rule generation:

```js
const authorization = new Authorization({
  cache: {
    key: (actor, context) => actor == null
      ? ['anonymous', context.organizationId]
      : ['actor', actor._id, context.organizationId],
    max: 1000,
    ttl: 60000
  }
})
```

The example assumes authenticated actors have unique, trusted IDs and the organization ID is the only context dimension that affects the policy.
