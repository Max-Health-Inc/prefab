---
url: /prefab/reference/api/actions/classes/ReadResource.md
---
[@maxhealth.tech/prefab](../../index.md) / [actions](../index.md) / ReadResource

# Class: ReadResource

Defined in: [actions/mcp.ts:98](https://github.com/Max-Health-Inc/prefab/blob/089f807cd1af2397f94c9b2277ff75820c2bea6e/src/actions/mcp.ts#L98)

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

Defined in: [actions/mcp.ts:99](https://github.com/Max-Health-Inc/prefab/blob/089f807cd1af2397f94c9b2277ff75820c2bea6e/src/actions/mcp.ts#L99)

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

Defined in: [actions/mcp.ts:100](https://github.com/Max-Health-Inc/prefab/blob/089f807cd1af2397f94c9b2277ff75820c2bea6e/src/actions/mcp.ts#L100)

## Methods

### toJSON()

```ts
toJSON(): ActionJSON;
```

Defined in: [actions/mcp.ts:104](https://github.com/Max-Health-Inc/prefab/blob/089f807cd1af2397f94c9b2277ff75820c2bea6e/src/actions/mcp.ts#L104)

#### Returns

[`ActionJSON`](../interfaces/ActionJSON.md)

#### Implementation of

[`Action`](../interfaces/Action.md).[`toJSON`](../interfaces/Action.md#tojson)
