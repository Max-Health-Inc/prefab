---
url: /prefab/reference/api/renderer/interfaces/AppToolInvoker.md
---
[@maxhealth.tech/prefab](../../index.md) / [renderer](../index.md) / AppToolInvoker

# Interface: AppToolInvoker

Defined in: [renderer/tools/registry.ts:38](https://github.com/Max-Health-Inc/prefab/blob/089f807cd1af2397f94c9b2277ff75820c2bea6e/src/renderer/tools/registry.ts#L38)

Runs app tools for `invokeAppTool` actions. Rejects with [InactiveAppToolError](../classes/InactiveAppToolError.md) once the view is replaced.

## Methods

### invoke()

```ts
invoke(
   name, 
   args, 
options?): Promise<ToolCallResult>;
```

Defined in: [renderer/tools/registry.ts:39](https://github.com/Max-Health-Inc/prefab/blob/089f807cd1af2397f94c9b2277ff75820c2bea6e/src/renderer/tools/registry.ts#L39)

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `name` | `string` |
| `args` | `unknown` |
| `options?` | [`AppToolCallOptions`](AppToolCallOptions.md) |

#### Returns

`Promise`<[`ToolCallResult`](ToolCallResult.md)>
