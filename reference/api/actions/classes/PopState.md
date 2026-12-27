---
url: /prefab/reference/api/actions/classes/PopState.md
---
[@maxhealth.tech/prefab](../../index.md) / [actions](../index.md) / PopState

# Class: PopState

Defined in: [actions/client.ts:68](https://github.com/Max-Health-Inc/prefab/blob/ea9eb8731d07e59a6db5f1f1fc0f28d42cc7aaec/src/actions/client.ts#L68)

Base interface all actions implement

## Implements

* [`Action`](../interfaces/Action.md)

## Constructors

### Constructor

```ts
new PopState(key, index): PopState;
```

Defined in: [actions/client.ts:69](https://github.com/Max-Health-Inc/prefab/blob/ea9eb8731d07e59a6db5f1f1fc0f28d42cc7aaec/src/actions/client.ts#L69)

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `key` | `string` |
| `index` | `string` | `number` |

#### Returns

`PopState`

## Properties

### key

```ts
readonly key: string;
```

Defined in: [actions/client.ts:70](https://github.com/Max-Health-Inc/prefab/blob/ea9eb8731d07e59a6db5f1f1fc0f28d42cc7aaec/src/actions/client.ts#L70)

***

### index

```ts
readonly index: string | number;
```

Defined in: [actions/client.ts:71](https://github.com/Max-Health-Inc/prefab/blob/ea9eb8731d07e59a6db5f1f1fc0f28d42cc7aaec/src/actions/client.ts#L71)

## Methods

### toJSON()

```ts
toJSON(): ActionJSON;
```

Defined in: [actions/client.ts:74](https://github.com/Max-Health-Inc/prefab/blob/ea9eb8731d07e59a6db5f1f1fc0f28d42cc7aaec/src/actions/client.ts#L74)

#### Returns

[`ActionJSON`](../interfaces/ActionJSON.md)

#### Implementation of

[`Action`](../interfaces/Action.md).[`toJSON`](../interfaces/Action.md#tojson)
