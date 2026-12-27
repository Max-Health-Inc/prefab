---
url: /prefab/reference/api/actions/classes/UpdateContext.md
---
[@maxhealth.tech/prefab](../../index.md) / [actions](../index.md) / UpdateContext

# Class: UpdateContext

Defined in: [actions/mcp.ts:66](https://github.com/Max-Health-Inc/prefab/blob/089f807cd1af2397f94c9b2277ff75820c2bea6e/src/actions/mcp.ts#L66)

Replace what this view has told the model, without starting a turn (MCP Apps `ui/update-model-context`).

## Implements

* [`Action`](../interfaces/Action.md)

## Constructors

### Constructor

```ts
new UpdateContext(opts): UpdateContext;
```

Defined in: [actions/mcp.ts:67](https://github.com/Max-Health-Inc/prefab/blob/089f807cd1af2397f94c9b2277ff75820c2bea6e/src/actions/mcp.ts#L67)

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `opts` | `UpdateContextOpts` |

#### Returns

`UpdateContext`

## Properties

### opts

```ts
readonly opts: UpdateContextOpts;
```

Defined in: [actions/mcp.ts:67](https://github.com/Max-Health-Inc/prefab/blob/089f807cd1af2397f94c9b2277ff75820c2bea6e/src/actions/mcp.ts#L67)

## Methods

### toJSON()

```ts
toJSON(): ActionJSON;
```

Defined in: [actions/mcp.ts:69](https://github.com/Max-Health-Inc/prefab/blob/089f807cd1af2397f94c9b2277ff75820c2bea6e/src/actions/mcp.ts#L69)

#### Returns

[`ActionJSON`](../interfaces/ActionJSON.md)

#### Implementation of

[`Action`](../interfaces/Action.md).[`toJSON`](../interfaces/Action.md#tojson)
