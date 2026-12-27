---
url: /prefab/reference/api/renderer/classes/Bridge.md
---
[@maxhealth.tech/prefab](../../index.md) / [renderer](../index.md) / Bridge

# Class: Bridge

Defined in: [renderer/bridge.ts:25](https://github.com/Max-Health-Inc/prefab/blob/089f807cd1af2397f94c9b2277ff75820c2bea6e/src/renderer/bridge.ts#L25)

## Constructors

### Constructor

```ts
new Bridge(hostOrigin?): Bridge;
```

Defined in: [renderer/bridge.ts:45](https://github.com/Max-Health-Inc/prefab/blob/089f807cd1af2397f94c9b2277ff75820c2bea6e/src/renderer/bridge.ts#L45)

#### Parameters

| Parameter | Type | Default value |
| ------ | ------ | ------ |
| `hostOrigin` | `string` | `'*'` |

#### Returns

`Bridge`

## Accessors

### supportsSubscriptions

#### Get Signature

```ts
get supportsSubscriptions(): boolean;
```

Defined in: [renderer/bridge.ts:240](https://github.com/Max-Health-Inc/prefab/blob/089f807cd1af2397f94c9b2277ff75820c2bea6e/src/renderer/bridge.ts#L240)

Whether the host indicated subscription support during handshake.

##### Returns

`boolean`

***

### activeProtocol

#### Get Signature

```ts
get activeProtocol(): "prefab" | "jsonrpc";
```

Defined in: [renderer/bridge.ts:276](https://github.com/Max-Health-Inc/prefab/blob/089f807cd1af2397f94c9b2277ff75820c2bea6e/src/renderer/bridge.ts#L276)

Which protocol is active after initialize().

##### Returns

`"prefab"` | `"jsonrpc"`

## Methods

### connect()

```ts
connect(): void;
```

Defined in: [renderer/bridge.ts:50](https://github.com/Max-Health-Inc/prefab/blob/089f807cd1af2397f94c9b2277ff75820c2bea6e/src/renderer/bridge.ts#L50)

Start listening for messages (prefab:\* and JSON-RPC ui/\*).

#### Returns

`void`

***

### initialize()

```ts
initialize(appCapabilities): Promise<HostContext>;
```

Defined in: [renderer/bridge.ts:99](https://github.com/Max-Health-Inc/prefab/blob/089f807cd1af2397f94c9b2277ff75820c2bea6e/src/renderer/bridge.ts#L99)

Init handshake: races prefab:init and ui/initialize; the first protocol to answer wins.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `appCapabilities` | [`AppCapabilities`](../interfaces/AppCapabilities.md) |

#### Returns

`Promise`<[`HostContext`](../interfaces/HostContext.md)>

***

### createTransport()

```ts
createTransport(): McpTransport;
```

Defined in: [renderer/bridge.ts:116](https://github.com/Max-Health-Inc/prefab/blob/089f807cd1af2397f94c9b2277ff75820c2bea6e/src/renderer/bridge.ts#L116)

Create an McpTransport that routes through the active protocol.

#### Returns

[`McpTransport`](../interfaces/McpTransport.md)

***

### serve()

```ts
serve(method, handler): void;
```

Defined in: [renderer/bridge.ts:121](https://github.com/Max-Health-Inc/prefab/blob/089f807cd1af2397f94c9b2277ff75820c2bea6e/src/renderer/bridge.ts#L121)

Answer a host request (`tools/list`, `tools/call`) with `handler`; `undefined` stops answering it.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `method` | `string` |
| `handler` | `HostRequestHandler` | `undefined` |

#### Returns

`void`

***

### notifyToolListChanged()

```ts
notifyToolListChanged(): void;
```

Defined in: [renderer/bridge.ts:126](https://github.com/Max-Health-Inc/prefab/blob/089f807cd1af2397f94c9b2277ff75820c2bea6e/src/renderer/bridge.ts#L126)

Tell the host the app's tools changed (`notifications/tools/list_changed`). Ignored before init.

#### Returns

`void`

***

### requestMode()

```ts
requestMode(mode): void;
```

Defined in: [renderer/bridge.ts:133](https://github.com/Max-Health-Inc/prefab/blob/089f807cd1af2397f94c9b2277ff75820c2bea6e/src/renderer/bridge.ts#L133)

Request a display mode change.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `mode` | `"inline"` | `"fullscreen"` | `"pip"` |

#### Returns

`void`

***

### openLink()

```ts
openLink(url, target?): void;
```

Defined in: [renderer/bridge.ts:142](https://github.com/Max-Health-Inc/prefab/blob/089f807cd1af2397f94c9b2277ff75820c2bea6e/src/renderer/bridge.ts#L142)

Request the host to open a URL.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `url` | `string` |
| `target?` | `string` |

#### Returns

`void`

***

### updateContext()

```ts
updateContext(context): void;
```

Defined in: [renderer/bridge.ts:151](https://github.com/Max-Health-Inc/prefab/blob/089f807cd1af2397f94c9b2277ff75820c2bea6e/src/renderer/bridge.ts#L151)

Send context updates to the host.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `context` | `Record`<`string`, `unknown`> |

#### Returns

`void`

***

### setupAutoResize()

```ts
setupAutoResize(el): () => void;
```

Defined in: [renderer/bridge.ts:160](https://github.com/Max-Health-Inc/prefab/blob/089f807cd1af2397f94c9b2277ff75820c2bea6e/src/renderer/bridge.ts#L160)

Send the element's size to the host on every change (ext-apps `autoResize`); returns the teardown.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `el` | `HTMLElement` |

#### Returns

() => `void`

***

### notifyPreferredSize()

```ts
notifyPreferredSize(layout): void;
```

Defined in: [renderer/bridge.ts:200](https://github.com/Max-Health-Inc/prefab/blob/089f807cd1af2397f94c9b2277ff75820c2bea6e/src/renderer/bridge.ts#L200)

Send the wire format's layout hints once at mount, so the host can pre-allocate space.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `layout` | { `preferredHeight?`: `number`; `minHeight?`: `number`; `maxHeight?`: `number`; } |
| `layout.preferredHeight?` | `number` |
| `layout.minHeight?` | `number` |
| `layout.maxHeight?` | `number` |

#### Returns

`void`

***

### subscribe()

```ts
subscribe(
   uri, 
   onData, 
   onError?): () => void;
```

Defined in: [renderer/bridge.ts:212](https://github.com/Max-Health-Inc/prefab/blob/089f807cd1af2397f94c9b2277ff75820c2bea6e/src/renderer/bridge.ts#L212)

Subscribe to push updates for a resource URI via `resources/subscribe` (JSON-RPC) or `prefab:subscribe`.
`onError` receives a refused or timed-out JSON-RPC subscription. Returns the unsubscribe function.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `uri` | `string` |
| `onData` | (`data`) => `void` |
| `onError?` | (`error`) => `void` |

#### Returns

() => `void`

***

### on()

```ts
on(type, handler): void;
```

Defined in: [renderer/bridge.ts:245](https://github.com/Max-Health-Inc/prefab/blob/089f807cd1af2397f94c9b2277ff75820c2bea6e/src/renderer/bridge.ts#L245)

Register a handler for a message type (prefab:\* or internal).

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `type` | `string` |
| `handler` | (`payload`) => `void` |

#### Returns

`void`

***

### off()

```ts
off(type, handler): void;
```

Defined in: [renderer/bridge.ts:254](https://github.com/Max-Health-Inc/prefab/blob/089f807cd1af2397f94c9b2277ff75820c2bea6e/src/renderer/bridge.ts#L254)

Remove a handler.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `type` | `string` |
| `handler` | (`payload`) => `void` |

#### Returns

`void`

***

### disconnect()

```ts
disconnect(): void;
```

Defined in: [renderer/bridge.ts:259](https://github.com/Max-Health-Inc/prefab/blob/089f807cd1af2397f94c9b2277ff75820c2bea6e/src/renderer/bridge.ts#L259)

Disconnect and clean up.

#### Returns

`void`
