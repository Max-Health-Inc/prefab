---
url: /prefab/reference/api/actions/classes/RequestDisplayMode.md
---
[@maxhealth.tech/prefab](../../index.md) / [actions](../index.md) / RequestDisplayMode

# Class: RequestDisplayMode

Defined in: [actions/mcp.ts:129](https://github.com/Max-Health-Inc/prefab/blob/ea9eb8731d07e59a6db5f1f1fc0f28d42cc7aaec/src/actions/mcp.ts#L129)

Base interface all actions implement

## Implements

* [`Action`](../interfaces/Action.md)

## Constructors

### Constructor

```ts
new RequestDisplayMode(mode): RequestDisplayMode;
```

Defined in: [actions/mcp.ts:130](https://github.com/Max-Health-Inc/prefab/blob/ea9eb8731d07e59a6db5f1f1fc0f28d42cc7aaec/src/actions/mcp.ts#L130)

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

Defined in: [actions/mcp.ts:130](https://github.com/Max-Health-Inc/prefab/blob/ea9eb8731d07e59a6db5f1f1fc0f28d42cc7aaec/src/actions/mcp.ts#L130)

## Methods

### toJSON()

```ts
toJSON(): ActionJSON;
```

Defined in: [actions/mcp.ts:132](https://github.com/Max-Health-Inc/prefab/blob/ea9eb8731d07e59a6db5f1f1fc0f28d42cc7aaec/src/actions/mcp.ts#L132)

#### Returns

[`ActionJSON`](../interfaces/ActionJSON.md)

#### Implementation of

[`Action`](../interfaces/Action.md).[`toJSON`](../interfaces/Action.md#tojson)
