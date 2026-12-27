---
url: /prefab/reference/api/actions/classes/Focus.md
---
[@maxhealth.tech/prefab](../../index.md) / [actions](../index.md) / Focus

# Class: Focus

Defined in: [actions/client.ts:115](https://github.com/Max-Health-Inc/prefab/blob/ea9eb8731d07e59a6db5f1f1fc0f28d42cc7aaec/src/actions/client.ts#L115)

Move keyboard focus to a rendered control by its component `id`, such as after a validation error.

## Implements

* [`Action`](../interfaces/Action.md)

## Constructors

### Constructor

```ts
new Focus(targetId): Focus;
```

Defined in: [actions/client.ts:116](https://github.com/Max-Health-Inc/prefab/blob/ea9eb8731d07e59a6db5f1f1fc0f28d42cc7aaec/src/actions/client.ts#L116)

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `targetId` | `string` | [`Rx`](../../rx/classes/Rx.md) |

#### Returns

`Focus`

## Properties

### targetId

```ts
readonly targetId: string | Rx;
```

Defined in: [actions/client.ts:116](https://github.com/Max-Health-Inc/prefab/blob/ea9eb8731d07e59a6db5f1f1fc0f28d42cc7aaec/src/actions/client.ts#L116)

## Methods

### toJSON()

```ts
toJSON(): ActionJSON;
```

Defined in: [actions/client.ts:120](https://github.com/Max-Health-Inc/prefab/blob/ea9eb8731d07e59a6db5f1f1fc0f28d42cc7aaec/src/actions/client.ts#L120)

#### Returns

[`ActionJSON`](../interfaces/ActionJSON.md)

#### Implementation of

[`Action`](../interfaces/Action.md).[`toJSON`](../interfaces/Action.md#tojson)
