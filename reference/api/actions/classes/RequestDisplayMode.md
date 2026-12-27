---
url: /prefab/reference/api/actions/classes/RequestDisplayMode.md
---
[@maxhealth.tech/prefab](../../index.md) / [actions](../index.md) / RequestDisplayMode

# Class: RequestDisplayMode

Defined in: [actions/mcp.ts:140](https://github.com/Max-Health-Inc/prefab/blob/089f807cd1af2397f94c9b2277ff75820c2bea6e/src/actions/mcp.ts#L140)

Base interface all actions implement

## Implements

* [`Action`](../interfaces/Action.md)

## Constructors

### Constructor

```ts
new RequestDisplayMode(mode): RequestDisplayMode;
```

Defined in: [actions/mcp.ts:141](https://github.com/Max-Health-Inc/prefab/blob/089f807cd1af2397f94c9b2277ff75820c2bea6e/src/actions/mcp.ts#L141)

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `mode` | `"inline"` | `"fullscreen"` | `"pip"` |

#### Returns

`RequestDisplayMode`

## Properties

### mode

```ts
readonly mode: "inline" | "fullscreen" | "pip";
```

Defined in: [actions/mcp.ts:141](https://github.com/Max-Health-Inc/prefab/blob/089f807cd1af2397f94c9b2277ff75820c2bea6e/src/actions/mcp.ts#L141)

## Methods

### toJSON()

```ts
toJSON(): ActionJSON;
```

Defined in: [actions/mcp.ts:143](https://github.com/Max-Health-Inc/prefab/blob/089f807cd1af2397f94c9b2277ff75820c2bea6e/src/actions/mcp.ts#L143)

#### Returns

[`ActionJSON`](../interfaces/ActionJSON.md)

#### Implementation of

[`Action`](../interfaces/Action.md).[`toJSON`](../interfaces/Action.md#tojson)
