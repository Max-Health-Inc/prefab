---
url: /prefab/reference/api/renderer/classes/AppToolRegistry.md
---
[@maxhealth.tech/prefab](../../index.md) / [renderer](../index.md) / AppToolRegistry

# Class: AppToolRegistry

Defined in: [renderer/tools/registry.ts:83](https://github.com/Max-Health-Inc/prefab/blob/089f807cd1af2397f94c9b2277ff75820c2bea6e/src/renderer/tools/registry.ts#L83)

Runs app tools for `invokeAppTool` actions. Rejects with [InactiveAppToolError](InactiveAppToolError.md) once the view is replaced.

## Implements

* [`AppToolInvoker`](../interfaces/AppToolInvoker.md)

## Constructors

### Constructor

```ts
new AppToolRegistry(onChange?): AppToolRegistry;
```

Defined in: [renderer/tools/registry.ts:90](https://github.com/Max-Health-Inc/prefab/blob/089f807cd1af2397f94c9b2277ff75820c2bea6e/src/renderer/tools/registry.ts#L90)

`onChange` hears every change to the tool set, for `notifications/tools/list_changed`.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `onChange?` | () => `void` |

#### Returns

`AppToolRegistry`

## Methods

### list()

```ts
list(): ToolDefinition[];
```

Defined in: [renderer/tools/registry.ts:93](https://github.com/Max-Health-Inc/prefab/blob/089f807cd1af2397f94c9b2277ff75820c2bea6e/src/renderer/tools/registry.ts#L93)

The current tools, as `tools/list` answers them.

#### Returns

[`ToolDefinition`](../interfaces/ToolDefinition.md)\[]

***

### call()

```ts
call(
   name, 
   args?, 
options?): Promise<ToolCallResult>;
```

Defined in: [renderer/tools/registry.ts:100](https://github.com/Max-Health-Inc/prefab/blob/089f807cd1af2397f94c9b2277ff75820c2bea6e/src/renderer/tools/registry.ts#L100)

Run a tool after every invocation queued before it, as `tools/call` does. Never rejects.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `name` | `string` |
| `args` | `unknown` |
| `options` | [`AppToolCallOptions`](../interfaces/AppToolCallOptions.md) |

#### Returns

`Promise`<[`ToolCallResult`](../interfaces/ToolCallResult.md)>

***

### invoke()

```ts
invoke(
   name, 
   args, 
options?): Promise<ToolCallResult>;
```

Defined in: [renderer/tools/registry.ts:110](https://github.com/Max-Health-Inc/prefab/blob/089f807cd1af2397f94c9b2277ff75820c2bea6e/src/renderer/tools/registry.ts#L110)

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `name` | `string` |
| `args` | `unknown` |
| `options` | [`AppToolCallOptions`](../interfaces/AppToolCallOptions.md) |

#### Returns

`Promise`<[`ToolCallResult`](../interfaces/ToolCallResult.md)>

#### Implementation of

[`AppToolInvoker`](../interfaces/AppToolInvoker.md).[`invoke`](../interfaces/AppToolInvoker.md#invoke)

***

### replace()

```ts
replace(raw, context): void;
```

Defined in: [renderer/tools/registry.ts:119](https://github.com/Max-Health-Inc/prefab/blob/089f807cd1af2397f94c9b2277ff75820c2bea6e/src/renderer/tools/registry.ts#L119)

Install the tools of a newly mounted payload, dropping every earlier one. Invalid sets install nothing.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `raw` | `unknown` |
| `context` | `DispatchContext` |

#### Returns

`void`

***

### clear()

```ts
clear(): void;
```

Defined in: [renderer/tools/registry.ts:137](https://github.com/Max-Health-Inc/prefab/blob/089f807cd1af2397f94c9b2277ff75820c2bea6e/src/renderer/tools/registry.ts#L137)

Drop every tool and abort pending invocations, as unmounting does.

#### Returns

`void`
