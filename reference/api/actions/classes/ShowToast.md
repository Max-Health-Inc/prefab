---
url: /prefab/reference/api/actions/classes/ShowToast.md
---
[@maxhealth.tech/prefab](../../index.md) / [actions](../index.md) / ShowToast

# Class: ShowToast

Defined in: [actions/client.ts:89](https://github.com/Max-Health-Inc/prefab/blob/089f807cd1af2397f94c9b2277ff75820c2bea6e/src/actions/client.ts#L89)

Base interface all actions implement

## Implements

* [`Action`](../interfaces/Action.md)

## Constructors

### Constructor

```ts
new ShowToast(message, opts?): ShowToast;
```

Defined in: [actions/client.ts:90](https://github.com/Max-Health-Inc/prefab/blob/089f807cd1af2397f94c9b2277ff75820c2bea6e/src/actions/client.ts#L90)

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `message` | `string` |
| `opts?` | [`ShowToastOpts`](../interfaces/ShowToastOpts.md) |

#### Returns

`ShowToast`

## Properties

### message

```ts
readonly message: string;
```

Defined in: [actions/client.ts:91](https://github.com/Max-Health-Inc/prefab/blob/089f807cd1af2397f94c9b2277ff75820c2bea6e/src/actions/client.ts#L91)

## Methods

### toJSON()

```ts
toJSON(): ActionJSON;
```

Defined in: [actions/client.ts:95](https://github.com/Max-Health-Inc/prefab/blob/089f807cd1af2397f94c9b2277ff75820c2bea6e/src/actions/client.ts#L95)

#### Returns

[`ActionJSON`](../interfaces/ActionJSON.md)

#### Implementation of

[`Action`](../interfaces/Action.md).[`toJSON`](../interfaces/Action.md#tojson)
