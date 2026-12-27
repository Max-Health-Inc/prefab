---
url: /prefab/reference/api/actions/classes/ReadResource.md
---
[@maxhealth.tech/prefab](../../index.md) / [actions](../index.md) / ReadResource

# Class: ReadResource

Defined in: [actions/mcp.ts:87](https://github.com/Max-Health-Inc/prefab/blob/ea9eb8731d07e59a6db5f1f1fc0f28d42cc7aaec/src/actions/mcp.ts#L87)

Read an MCP resource through the host. `$result` in `onSuccess` is the list of
text and blob content blocks. Needs a host that proxies server resources;
otherwise `onError` runs.

## Implements

* [`Action`](../interfaces/Action.md)

## Constructors

### Constructor

```ts
new ReadResource(uri, opts?): ReadResource;
```

Defined in: [actions/mcp.ts:88](https://github.com/Max-Health-Inc/prefab/blob/ea9eb8731d07e59a6db5f1f1fc0f28d42cc7aaec/src/actions/mcp.ts#L88)

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `uri` | `RxStr` |
| `opts?` | [`HostActionOpts`](../interfaces/HostActionOpts.md) |

#### Returns

`ReadResource`

## Properties

### uri

```ts
readonly uri: RxStr;
```

Defined in: [actions/mcp.ts:89](https://github.com/Max-Health-Inc/prefab/blob/ea9eb8731d07e59a6db5f1f1fc0f28d42cc7aaec/src/actions/mcp.ts#L89)

## Methods

### toJSON()

```ts
toJSON(): ActionJSON;
```

Defined in: [actions/mcp.ts:93](https://github.com/Max-Health-Inc/prefab/blob/ea9eb8731d07e59a6db5f1f1fc0f28d42cc7aaec/src/actions/mcp.ts#L93)

#### Returns

[`ActionJSON`](../interfaces/ActionJSON.md)

#### Implementation of

[`Action`](../interfaces/Action.md).[`toJSON`](../interfaces/Action.md#tojson)
