---
title: common-authorization
description: Permission management for the Kalisio ekosystem
---

# common-authorization

*Permission management for the Kalisio ekosystem.*

## Overview

`@kalisio/common-authorization` provides utilities and models for defining, managing, and evaluating authorization rules across frontend applications, backend services, and MCP servers.

::: tip
`common-authorization` builds on [CASL](https://casl.js.org/) and provides a [MongoDB-compatible condition matcher](./utilities/conditions-matcher.md) for consistent permission evaluation and query generation within its supported subset.
:::

It is organized around two modules:

- [utilities](./utilities/abilities.md) — Stateless helpers for creating and manipulating [abilities](./utilities/abilities.md), evaluating [permissions](./utilities/permissions.md), and generating MongoDB queries.
- Models — [RoleRegistry](./models/role-registry.md) manages role hierarchies, and [Authorization](./models/authorization.md) computes abilities with optional caching.

The authorization model relies on the following concepts:

| Concept | Description |
|---------|-------------|
| Actor | The identity performing an action, such as a user, service, application, or agent. |
| Ability | A set of authorization rules associated with an actor. |
| Rule | A definition allowing or denying an action on a subject. |
| Action | The operation to perform. |
| Subject type | The type of resource targeted by an action. |
| Subject | The resource instance targeted by an action. |
| Conditions | Constraints determining whether a rule applies to a subject. |
| Fields | Subject properties targeted by a rule. |
| Role | A named responsibility that can inherit from other roles. |
| Attributes | Additional subject properties supplied during permission evaluation. |

::: info
The package exposes native CASL abilities and builders with a common configuration for condition matching, field matching, and action resolution.
:::

### Role inheritance and hooks

A role definition is a plain object with an optional `inherits` array of existing role names. Additional metadata may be included. The registry stores a shallow frozen copy of the definition and a frozen copy of its parent list. Nested metadata is not recursively frozen.

Parents must already exist. Self-inheritance and cycles are rejected. These invariants also apply in production.

Hooks contribute rules to a shared builder and can be synchronous or asynchronous. Their signature is:

```js
(actor, { can, cannot, defineRoleAbilities }, context) => {}
```

`actor` is the identity supplied by the caller (which may be null for anonymous access). `context` is the object supplied to ability computation, defaulting to `{}`. It is not automatically added to rule conditions.

`can` and `cannot` are CASL rule-definition functions. `defineRoleAbilities(roles, definitions, scope)` delegates to [abilities.defineRoleAbilities()](./utilities/abilities.md#defineroleabilities) using the instance's builder and registry. A scope is a condition object or a function of each generated rule, combined with that rule's conditions.

Hooks run sequentially in registration order. Rules from later hooks take precedence when applicable. Hooks registered during a computation apply only to subsequent computations. Errors from hooks, role definitions, and scope functions reject the ability computation.

Authorization waits for role calls started by each hook before moving to the next hook, even if the hook omits `await`. Role calls on the same builder run in call order. Await pending role calls before adding direct rules in the same hook. The rule-definition functions `can` and `cannot` throw while role calls are pending. Return or await any other asynchronous work that contributes rules so it completes within the hook. Once the hook returns or its returned promise settles, its rule-definition functions reject further calls by throwing. Use an awaited loop or return the promise for asynchronous membership processing.

`actor.memberships.forEach(async membership => { … })` discards the promises returned by its callbacks. A callback that defines rules after the hook has finished throws into a detached promise. Under Node.js's default unhandled-rejection behavior, that can terminate the process. Use `for...of` and await the work inside the hook.

### Ability caching

- The cache stores promises for private copies of the rules. Concurrent lookups for the same live entry share one computation. Each caller receives its own copied rules and ability.
- A failed computation removes its entry if it is still current. Completion cannot restore an invalidated, expired, or evicted entry.
- Entries are evicted in least-recently-used order when the size limit is exceeded. TTL is measured from insertion of the pending promise. Access and completion leave the expiration time unchanged. It defaults to one minute: a safety net, not a revocation mechanism.
- Changes to role definitions or hooks cause stale entries to be recomputed on the next access.
- Changes to an actor's memberships, permissions or external policy data require explicit invalidation, an appropriate key change, or expiration.

::: warning
The cache key must include the trusted actor identity and every context field that affects hook results. Return each value as a separate part to let Authorization validate and encode it. Parts can be non-empty strings, finite numbers, or BSON ObjectIds. Missing parts are rejected, including in production. Numbers and their string representations share a key, including `-0`, `0`, and `'0'`. A BSON ObjectId shares a key with its canonical lowercase hexadecimal string. If two identifier namespaces can contain the same text, include the namespace as its own key part. Use a separate key for anonymous access.

Invalidation affects future lookups. Callers already awaiting a computation still receive its result or error, and previously returned abilities remain usable. The cache is local to the process: in multi-process deployments, the application is responsible for invalidating the abilities of every instance, for instance on changes to users or their permissions, and for computing them from an up-to-date actor.
:::

## Installation

Node.js applications require Node.js 24 or later. The peer dependencies are `@kalisio/common-core` and `@casl/ability`.

::: code-group

```bash [pnpm]
pnpm add @kalisio/common-authorization
```

```bash [npm]
npm install @kalisio/common-authorization
```

```bash [yarn]
yarn add @kalisio/common-authorization
```

:::

```js
import {
  abilities, permissions,
  RoleRegistry, Authorization
} from '@kalisio/common-authorization'
```

## Usage

### Defining abilities

Use [abilities](./utilities/abilities.md) to create and update authorization abilities, define action aliases, and combine conditions.

```js
const aliases = {
  read: ['get', 'find'],
  update: ['patch']
}
const { can, cannot, build } = abilities.createBuilder({ aliases })

can('read', 'projects')
can('update', 'projects', { ownerId: 'user-1' })
cannot('update', 'projects', { locked: true })

const ability = build()
```

Rules support [MongoDB-style conditions](./utilities/conditions-matcher.md), logical operators, and field-level restrictions. The last applicable rule takes precedence.

### Evaluating permissions

Use [permissions](./utilities/permissions.md) to evaluate authorization rules against resource types, resource instances, or individual fields.

```js
const project = { ownerId: 'user-1', locked: false }

permissions.can(ability, 'find', 'projects') // true
permissions.can(ability, 'patch', 'projects', project) // true
permissions.cannot(ability, 'remove', 'projects', project) // true
```

Additional attributes can enrich a subject without modifying the original object.

### Generating MongoDB queries

Use [permissions.toMongoQuery()](./utilities/permissions.md#tomongoquery) to restrict database queries to authorized documents.

```js
const query = permissions.toMongoQuery(ability, 'update', 'projects')
```

- `null` — No document is authorized; do not execute the query.
- `{}` — All documents are authorized for this action (and field, if specified).
- A non-empty MongoDB filter — Only matching documents are authorized.

Authorization filters can be combined with application filters using `$and`.

### Managing roles

Use [RoleRegistry](./models/role-registry.md) to define and resolve role hierarchies.

```js
const roles = new RoleRegistry()

roles.register('member', {})
roles.register('manager', { inherits: ['member'] })
roles.register('owner', { inherits: ['manager'] })

roles.resolve(['owner'])
// ['member', 'manager', 'owner']
```

Roles support multiple inheritance. Each role is resolved once, with ancestors preceding their descendants.

### Managing authorization

Use [Authorization](./models/authorization.md) to centralize role management and ability computation. Authorization hooks allow application modules to contribute permission rules independently.

```js
const authorization = new Authorization({
  aliases: {
    read: ['get', 'find'],
    update: ['patch']
  },
  cache: {
    key: actor => [actor._id],
    max: 1000,
    ttl: 60000
  }
})

authorization.roles.register('member', {})
authorization.roles.register('manager', { inherits: ['member'] })

authorization.registerHook('projects', async (actor, { defineRoleAbilities }) => {
  for (const organization of actor.organizations) {
    await defineRoleAbilities(organization.role, {
      member: ({ can }) => can('read', 'projects'),
      manager: ({ can }) => can('update', 'projects')
    }, { organizationId: organization._id })
  }
})

const actor = {
  _id: 'user-1',
  organizations: [
    { _id: 'org-1', role: 'manager' },
    { _id: 'org-2', role: 'member' }
  ]
}

const actorAbility = await authorization.getAbility(actor)

permissions.can(actorAbility, 'patch', 'projects', {
  organizationId: 'org-1'
}) // true

permissions.can(actorAbility, 'patch', 'projects', {
  organizationId: 'org-2'
}) // false
```

Authorization supports synchronous and asynchronous hooks, scoped permissions, and optional caching with LRU eviction
and expiration. Changes to roles or hooks make cached rules stale. Applications can explicitly invalidate
cached rules when an actor's permissions change.
