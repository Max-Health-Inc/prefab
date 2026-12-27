---
url: /prefab/reference/api/renderer/interfaces/McpTransport.md
---
[@maxhealth.tech/prefab](../../index.md) / [renderer](../index.md) / McpTransport

# Interface: McpTransport

Defined in: [renderer/actions.ts:48](https://github.com/Max-Health-Inc/prefab/blob/089f807cd1af2397f94c9b2277ff75820c2bea6e/src/renderer/actions.ts#L48)

MCP transport interface — injected at mount time

## Properties

### capabilities?

```ts
readonly optional capabilities?: object;
```

Defined in: [renderer/actions.ts:62](https://github.com/Max-Health-Inc/prefab/blob/089f807cd1af2397f94c9b2277ff75820c2bea6e/src/renderer/actions.ts#L62)

Transport capabilities discovered during handshake.

#### subscriptions?

```ts
optional subscriptions?: boolean;
```

#### serverResources?

```ts
optional serverResources?: boolean;
```

#### downloadFile?

```ts
optional downloadFile?: boolean;
```

## Methods

### callTool()

```ts
callTool(name, args): Promise<unknown>;
```

Defined in: [renderer/actions.ts:49](https://github.com/Max-Health-Inc/prefab/blob/089f807cd1af2397f94c9b2277ff75820c2bea6e/src/renderer/actions.ts#L49)

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `name` | `string` |
| `args` | `Record`<`string`, `unknown`> |

#### Returns

`Promise`<`unknown`>

***

### sendMessage()

```ts
sendMessage(message): Promise<void>;
```

Defined in: [renderer/actions.ts:50](https://github.com/Max-Health-Inc/prefab/blob/089f807cd1af2397f94c9b2277ff75820c2bea6e/src/renderer/actions.ts#L50)

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `message` | `string` |

#### Returns

`Promise`<`void`>

***

### updateModelContext()?

```ts
optional updateModelContext(update): Promise<void>;
```

Defined in: [renderer/actions.ts:52](https://github.com/Max-Health-Inc/prefab/blob/089f807cd1af2397f94c9b2277ff75820c2bea6e/src/renderer/actions.ts#L52)

Replace what this view has told the model, without starting a turn.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `update` | [`ModelContextUpdate`](ModelContextUpdate.md) |

#### Returns

`Promise`<`void`>

***

### subscribe()?

```ts
optional subscribe(
   uri, 
   onData, 
   onError?): () => void;
```

Defined in: [renderer/actions.ts:54](https://github.com/Max-Health-Inc/prefab/blob/089f807cd1af2397f94c9b2277ff75820c2bea6e/src/renderer/actions.ts#L54)

Subscribe to a resource URI for push updates; `onError` hears a refused subscription. Returns an unsubscribe function.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `uri` | `string` |
| `onData` | (`data`) => `void` |
| `onError?` | (`error`) => `void` |

#### Returns

() => `void`

***

### requestDisplayMode()?

```ts
optional requestDisplayMode(mode): void;
```

Defined in: [renderer/actions.ts:56](https://github.com/Max-Health-Inc/prefab/blob/089f807cd1af2397f94c9b2277ff75820c2bea6e/src/renderer/actions.ts#L56)

Ask the host to show this view in another display mode.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `mode` | `"inline"` | `"fullscreen"` | `"pip"` |

#### Returns

`void`

***

### readResource()?

```ts
optional readResource(uri): Promise<unknown[]>;
```

Defined in: [renderer/actions.ts:58](https://github.com/Max-Health-Inc/prefab/blob/089f807cd1af2397f94c9b2277ff75820c2bea6e/src/renderer/actions.ts#L58)

Read a server resource through the host (`resources/read`), resolving to its content blocks.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `uri` | `string` |

#### Returns

`Promise`<`unknown`\[]>

***

### downloadFile()?

```ts
optional downloadFile(contents): Promise<void>;
```

Defined in: [renderer/actions.ts:60](https://github.com/Max-Health-Inc/prefab/blob/089f807cd1af2397f94c9b2277ff75820c2bea6e/src/renderer/actions.ts#L60)

Ask the host to save files (`ui/download-file`); rejects when the host declines.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `contents` | [`DownloadContent`](../type-aliases/DownloadContent.md)\[] |

#### Returns

`Promise`<`void`>
