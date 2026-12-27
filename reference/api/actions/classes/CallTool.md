---
url: /prefab/reference/api/actions/classes/CallTool.md
---
[@maxhealth.tech/prefab](../../index.md) / [actions](../index.md) / CallTool

# Class: CallTool

Defined in: [actions/mcp.ts:28](https://github.com/Max-Health-Inc/prefab/blob/2772e9c7944ca294d8db0fa07be180814f73bdd5/src/actions/mcp.ts#L28)

Invoke an MCP tool from the UI.
Used in Form.onSubmit or Button.onClick to call backend tools.

`tool` is a name or the registered function. A `toolResolver` passed to the
app's `toJSON()` resolves either, and can route the call through a
ToolGateway as one call to the gateway tool.

## Implements

* [`Action`](../interfaces/Action.md)

## Constructors

### Constructor

```ts
new CallTool(tool, opts?): CallTool;
```

Defined in: [actions/mcp.ts:29](https://github.com/Max-Health-Inc/prefab/blob/2772e9c7944ca294d8db0fa07be180814f73bdd5/src/actions/mcp.ts#L29)

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `tool` | `ToolRef` |
| `opts?` | [`CallToolOpts`](../interfaces/CallToolOpts.md) |

#### Returns

`CallTool`

## Properties

### tool

```ts
readonly tool: ToolRef;
```

Defined in: [actions/mcp.ts:30](https://github.com/Max-Health-Inc/prefab/blob/2772e9c7944ca294d8db0fa07be180814f73bdd5/src/actions/mcp.ts#L30)

## Methods

### toJSON()

```ts
toJSON(): ActionJSON;
```

Defined in: [actions/mcp.ts:34](https://github.com/Max-Health-Inc/prefab/blob/2772e9c7944ca294d8db0fa07be180814f73bdd5/src/actions/mcp.ts#L34)

#### Returns

[`ActionJSON`](../interfaces/ActionJSON.md)

#### Implementation of

[`Action`](../interfaces/Action.md).[`toJSON`](../interfaces/Action.md#tojson)
