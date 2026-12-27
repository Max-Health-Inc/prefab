---
url: /prefab/reference/api/actions/classes/CallHandler.md
---
[@maxhealth.tech/prefab](../../index.md) / [actions](../index.md) / CallHandler

# Class: CallHandler

Defined in: [actions/client.ts:215](https://github.com/Max-Health-Inc/prefab/blob/089f807cd1af2397f94c9b2277ff75820c2bea6e/src/actions/client.ts#L215)

Base interface all actions implement

## Implements

* [`Action`](../interfaces/Action.md)

## Constructors

### Constructor

```ts
new CallHandler(handler, opts?): CallHandler;
```

Defined in: [actions/client.ts:216](https://github.com/Max-Health-Inc/prefab/blob/089f807cd1af2397f94c9b2277ff75820c2bea6e/src/actions/client.ts#L216)

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `handler` | `string` |
| `opts?` | [`CallHandlerOpts`](../interfaces/CallHandlerOpts.md) |

#### Returns

`CallHandler`

## Properties

### handler

```ts
readonly handler: string;
```

Defined in: [actions/client.ts:217](https://github.com/Max-Health-Inc/prefab/blob/089f807cd1af2397f94c9b2277ff75820c2bea6e/src/actions/client.ts#L217)

## Methods

### toJSON()

```ts
toJSON(): ActionJSON;
```

Defined in: [actions/client.ts:221](https://github.com/Max-Health-Inc/prefab/blob/089f807cd1af2397f94c9b2277ff75820c2bea6e/src/actions/client.ts#L221)

#### Returns

[`ActionJSON`](../interfaces/ActionJSON.md)

#### Implementation of

[`Action`](../interfaces/Action.md).[`toJSON`](../interfaces/Action.md#tojson)
