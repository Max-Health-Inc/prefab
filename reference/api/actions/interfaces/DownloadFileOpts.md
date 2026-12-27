---
url: /prefab/reference/api/actions/interfaces/DownloadFileOpts.md
---
[@maxhealth.tech/prefab](../../index.md) / [actions](../index.md) / DownloadFileOpts

# Interface: DownloadFileOpts

Defined in: [actions/mcp.ts:98](https://github.com/Max-Health-Inc/prefab/blob/ea9eb8731d07e59a6db5f1f1fc0f28d42cc7aaec/src/actions/mcp.ts#L98)

## Extends

* [`HostActionOpts`](HostActionOpts.md)

## Properties

### resultKey?

```ts
optional resultKey?: string;
```

Defined in: [actions/mcp.ts:70](https://github.com/Max-Health-Inc/prefab/blob/ea9eb8731d07e59a6db5f1f1fc0f28d42cc7aaec/src/actions/mcp.ts#L70)

State key that receives the result.

#### Inherited from

[`HostActionOpts`](HostActionOpts.md).[`resultKey`](HostActionOpts.md#resultkey)

***

### onSuccess?

```ts
optional onSuccess?: Action | Action[];
```

Defined in: [actions/mcp.ts:71](https://github.com/Max-Health-Inc/prefab/blob/ea9eb8731d07e59a6db5f1f1fc0f28d42cc7aaec/src/actions/mcp.ts#L71)

#### Inherited from

[`HostActionOpts`](HostActionOpts.md).[`onSuccess`](HostActionOpts.md#onsuccess)

***

### onError?

```ts
optional onError?: Action | Action[];
```

Defined in: [actions/mcp.ts:72](https://github.com/Max-Health-Inc/prefab/blob/ea9eb8731d07e59a6db5f1f1fc0f28d42cc7aaec/src/actions/mcp.ts#L72)

#### Inherited from

[`HostActionOpts`](HostActionOpts.md).[`onError`](HostActionOpts.md#onerror)

***

### filename

```ts
filename: RxStr;
```

Defined in: [actions/mcp.ts:100](https://github.com/Max-Health-Inc/prefab/blob/ea9eb8731d07e59a6db5f1f1fc0f28d42cc7aaec/src/actions/mcp.ts#L100)

Suggested filename without a directory.

***

### mimeType?

```ts
optional mimeType?: RxStr;
```

Defined in: [actions/mcp.ts:102](https://github.com/Max-Health-Inc/prefab/blob/ea9eb8731d07e59a6db5f1f1fc0f28d42cc7aaec/src/actions/mcp.ts#L102)

Media type of the file.

***

### data?

```ts
optional data?: RxStr;
```

Defined in: [actions/mcp.ts:104](https://github.com/Max-Health-Inc/prefab/blob/ea9eb8731d07e59a6db5f1f1fc0f28d42cc7aaec/src/actions/mcp.ts#L104)

Base64 contents without a data URI prefix. Pass this or `url`.

***

### url?

```ts
optional url?: RxStr;
```

Defined in: [actions/mcp.ts:106](https://github.com/Max-Health-Inc/prefab/blob/ea9eb8731d07e59a6db5f1f1fc0f28d42cc7aaec/src/actions/mcp.ts#L106)

HTTPS link for the host to download. Pass this or `data`.
