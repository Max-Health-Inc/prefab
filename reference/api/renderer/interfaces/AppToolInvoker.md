---
url: /prefab/reference/api/renderer/interfaces/AppToolInvoker.md
---
[@maxhealth.tech/prefab](../../index.md) / [renderer](../index.md) / AppToolInvoker

# Interface: AppToolInvoker

Defined in: [renderer/tools/registry.ts:38](https://github.com/Max-Health-Inc/prefab/blob/ea9eb8731d07e59a6db5f1f1fc0f28d42cc7aaec/src/renderer/tools/registry.ts#L38)

Runs app tools for `invokeAppTool` actions. Rejects with [InactiveAppToolError](../classes/InactiveAppToolError.md) once the view is replaced.

## Methods

### invoke()

```ts
invoke(
   name, 
   args, 
options?): Promise<ToolCallResult>;
```

Defined in: [renderer/tools/registry.ts:39](https://github.com/Max-Health-Inc/prefab/blob/ea9eb8731d07e59a6db5f1f1fc0f28d42cc7aaec/src/renderer/tools/registry.ts#L39)

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `name` | `string` |
| `args` | `unknown` |
| `options?` | [`AppToolCallOptions`](AppToolCallOptions.md) |

#### Returns

`Promise`<[`ToolCallResult`](ToolCallResult.md)>
