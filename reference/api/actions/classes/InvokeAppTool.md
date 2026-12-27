---
url: /prefab/reference/api/actions/classes/InvokeAppTool.md
---
[@maxhealth.tech/prefab](../../index.md) / [actions](../index.md) / InvokeAppTool

# Class: InvokeAppTool

Defined in: [actions/app-tool.ts:25](https://github.com/Max-Health-Inc/prefab/blob/2772e9c7944ca294d8db0fa07be180814f73bdd5/src/actions/app-tool.ts#L25)

Prefer `appTool.invoke({ amount: 1 })`, which keeps the definition's identity
until serialization. A string name serves JSON-authored interactions. The
tool must be in the app's `appTools`. `onSuccess` sees its result as `$result`.

## Implements

* [`Action`](../interfaces/Action.md)

## Constructors

### Constructor

```ts
new InvokeAppTool(
   tool, 
   args?, 
   opts?): InvokeAppTool;
```

Defined in: [actions/app-tool.ts:26](https://github.com/Max-Health-Inc/prefab/blob/2772e9c7944ca294d8db0fa07be180814f73bdd5/src/actions/app-tool.ts#L26)

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `tool` | `string` | [`AppToolName`](../interfaces/AppToolName.md) |
| `args` | `Record`<`string`, `unknown`> |
| `opts?` | [`InvokeAppToolOpts`](../interfaces/InvokeAppToolOpts.md) |

#### Returns

`InvokeAppTool`

## Properties

### tool

```ts
readonly tool: string | AppToolName;
```

Defined in: [actions/app-tool.ts:27](https://github.com/Max-Health-Inc/prefab/blob/2772e9c7944ca294d8db0fa07be180814f73bdd5/src/actions/app-tool.ts#L27)

***

### args

```ts
readonly args: Record<string, unknown> = {};
```

Defined in: [actions/app-tool.ts:28](https://github.com/Max-Health-Inc/prefab/blob/2772e9c7944ca294d8db0fa07be180814f73bdd5/src/actions/app-tool.ts#L28)

## Methods

### toJSON()

```ts
toJSON(): ActionJSON;
```

Defined in: [actions/app-tool.ts:32](https://github.com/Max-Health-Inc/prefab/blob/2772e9c7944ca294d8db0fa07be180814f73bdd5/src/actions/app-tool.ts#L32)

#### Returns

[`ActionJSON`](../interfaces/ActionJSON.md)

#### Implementation of

[`Action`](../interfaces/Action.md).[`toJSON`](../interfaces/Action.md#tojson)
