---
url: /prefab/reference/api/actions/classes/SetInterval.md
---
[@maxhealth.tech/prefab](../../index.md) / [actions](../index.md) / SetInterval

# Class: SetInterval

Defined in: [actions/client.ts:140](https://github.com/Max-Health-Inc/prefab/blob/2772e9c7944ca294d8db0fa07be180814f73bdd5/src/actions/client.ts#L140)

Base interface all actions implement

## Implements

* [`Action`](../interfaces/Action.md)

## Constructors

### Constructor

```ts
new SetInterval(intervalMs, onTick): SetInterval;
```

Defined in: [actions/client.ts:141](https://github.com/Max-Health-Inc/prefab/blob/2772e9c7944ca294d8db0fa07be180814f73bdd5/src/actions/client.ts#L141)

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `intervalMs` | `number` |
| `onTick` | | [`Action`](../interfaces/Action.md) | [`Action`](../interfaces/Action.md)\[] |

#### Returns

`SetInterval`

## Properties

### intervalMs

```ts
readonly intervalMs: number;
```

Defined in: [actions/client.ts:142](https://github.com/Max-Health-Inc/prefab/blob/2772e9c7944ca294d8db0fa07be180814f73bdd5/src/actions/client.ts#L142)

***

### onTick

```ts
readonly onTick: 
  | Action
  | Action[];
```

Defined in: [actions/client.ts:143](https://github.com/Max-Health-Inc/prefab/blob/2772e9c7944ca294d8db0fa07be180814f73bdd5/src/actions/client.ts#L143)

## Methods

### toJSON()

```ts
toJSON(): ActionJSON;
```

Defined in: [actions/client.ts:146](https://github.com/Max-Health-Inc/prefab/blob/2772e9c7944ca294d8db0fa07be180814f73bdd5/src/actions/client.ts#L146)

#### Returns

[`ActionJSON`](../interfaces/ActionJSON.md)

#### Implementation of

[`Action`](../interfaces/Action.md).[`toJSON`](../interfaces/Action.md#tojson)
