---
url: /prefab/reference/api/actions/classes/AppendState.md
---
[@maxhealth.tech/prefab](../../index.md) / [actions](../index.md) / AppendState

# Class: AppendState

Defined in: [actions/client.ts:48](https://github.com/Max-Health-Inc/prefab/blob/089f807cd1af2397f94c9b2277ff75820c2bea6e/src/actions/client.ts#L48)

Base interface all actions implement

## Implements

* [`Action`](../interfaces/Action.md)

## Constructors

### Constructor

```ts
new AppendState(
   key, 
   value, 
   index?): AppendState;
```

Defined in: [actions/client.ts:49](https://github.com/Max-Health-Inc/prefab/blob/089f807cd1af2397f94c9b2277ff75820c2bea6e/src/actions/client.ts#L49)

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `key` | `string` |
| `value` | `unknown` |
| `index?` | `number` |

#### Returns

`AppendState`

## Properties

### key

```ts
readonly key: string;
```

Defined in: [actions/client.ts:50](https://github.com/Max-Health-Inc/prefab/blob/089f807cd1af2397f94c9b2277ff75820c2bea6e/src/actions/client.ts#L50)

***

### value

```ts
readonly value: unknown;
```

Defined in: [actions/client.ts:51](https://github.com/Max-Health-Inc/prefab/blob/089f807cd1af2397f94c9b2277ff75820c2bea6e/src/actions/client.ts#L51)

***

### index?

```ts
readonly optional index?: number;
```

Defined in: [actions/client.ts:52](https://github.com/Max-Health-Inc/prefab/blob/089f807cd1af2397f94c9b2277ff75820c2bea6e/src/actions/client.ts#L52)

## Methods

### toJSON()

```ts
toJSON(): ActionJSON;
```

Defined in: [actions/client.ts:55](https://github.com/Max-Health-Inc/prefab/blob/089f807cd1af2397f94c9b2277ff75820c2bea6e/src/actions/client.ts#L55)

#### Returns

[`ActionJSON`](../interfaces/ActionJSON.md)

#### Implementation of

[`Action`](../interfaces/Action.md).[`toJSON`](../interfaces/Action.md#tojson)
