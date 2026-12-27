---
url: /prefab/reference/api/actions/classes/DownloadFile.md
---
[@maxhealth.tech/prefab](../../index.md) / [actions](../index.md) / DownloadFile

# Class: DownloadFile

Defined in: [actions/mcp.ts:121](https://github.com/Max-Health-Inc/prefab/blob/089f807cd1af2397f94c9b2277ff75820c2bea6e/src/actions/mcp.ts#L121)

Ask the host to save a file from base64 data or an HTTPS link. A declined request runs `onError`.

## Implements

* [`Action`](../interfaces/Action.md)

## Constructors

### Constructor

```ts
new DownloadFile(opts): DownloadFile;
```

Defined in: [actions/mcp.ts:122](https://github.com/Max-Health-Inc/prefab/blob/089f807cd1af2397f94c9b2277ff75820c2bea6e/src/actions/mcp.ts#L122)

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `opts` | [`DownloadFileOpts`](../interfaces/DownloadFileOpts.md) |

#### Returns

`DownloadFile`

## Methods

### toJSON()

```ts
toJSON(): ActionJSON;
```

Defined in: [actions/mcp.ts:126](https://github.com/Max-Health-Inc/prefab/blob/089f807cd1af2397f94c9b2277ff75820c2bea6e/src/actions/mcp.ts#L126)

#### Returns

[`ActionJSON`](../interfaces/ActionJSON.md)

#### Implementation of

[`Action`](../interfaces/Action.md).[`toJSON`](../interfaces/Action.md#tojson)
