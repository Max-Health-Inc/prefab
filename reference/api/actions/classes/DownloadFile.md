---
url: /prefab/reference/api/actions/classes/DownloadFile.md
---
[@maxhealth.tech/prefab](../../index.md) / [actions](../index.md) / DownloadFile

# Class: DownloadFile

Defined in: [actions/mcp.ts:110](https://github.com/Max-Health-Inc/prefab/blob/ea9eb8731d07e59a6db5f1f1fc0f28d42cc7aaec/src/actions/mcp.ts#L110)

Ask the host to save a file from base64 data or an HTTPS link. A declined request runs `onError`.

## Implements

* [`Action`](../interfaces/Action.md)

## Constructors

### Constructor

```ts
new DownloadFile(opts): DownloadFile;
```

Defined in: [actions/mcp.ts:111](https://github.com/Max-Health-Inc/prefab/blob/ea9eb8731d07e59a6db5f1f1fc0f28d42cc7aaec/src/actions/mcp.ts#L111)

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

Defined in: [actions/mcp.ts:115](https://github.com/Max-Health-Inc/prefab/blob/ea9eb8731d07e59a6db5f1f1fc0f28d42cc7aaec/src/actions/mcp.ts#L115)

#### Returns

[`ActionJSON`](../interfaces/ActionJSON.md)

#### Implementation of

[`Action`](../interfaces/Action.md).[`toJSON`](../interfaces/Action.md#tojson)
