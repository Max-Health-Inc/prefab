---
url: /prefab/reference/api/actions/interfaces/DownloadFileOpts.md
---
[@maxhealth.tech/prefab](../../index.md) / [actions](../index.md) / DownloadFileOpts

# Interface: DownloadFileOpts

Defined in: [actions/mcp.ts:109](https://github.com/Max-Health-Inc/prefab/blob/2772e9c7944ca294d8db0fa07be180814f73bdd5/src/actions/mcp.ts#L109)

## Extends

* [`HostActionOpts`](HostActionOpts.md)

## Properties

### resultKey?

```ts
optional resultKey?: string;
```

Defined in: [actions/mcp.ts:81](https://github.com/Max-Health-Inc/prefab/blob/2772e9c7944ca294d8db0fa07be180814f73bdd5/src/actions/mcp.ts#L81)

State key that receives the result.

#### Inherited from

[`HostActionOpts`](HostActionOpts.md).[`resultKey`](HostActionOpts.md#resultkey)

***

### onSuccess?

```ts
optional onSuccess?: Action | Action[];
```

Defined in: [actions/mcp.ts:82](https://github.com/Max-Health-Inc/prefab/blob/2772e9c7944ca294d8db0fa07be180814f73bdd5/src/actions/mcp.ts#L82)

#### Inherited from

[`HostActionOpts`](HostActionOpts.md).[`onSuccess`](HostActionOpts.md#onsuccess)

***

### onError?

```ts
optional onError?: Action | Action[];
```

Defined in: [actions/mcp.ts:83](https://github.com/Max-Health-Inc/prefab/blob/2772e9c7944ca294d8db0fa07be180814f73bdd5/src/actions/mcp.ts#L83)

#### Inherited from

[`HostActionOpts`](HostActionOpts.md).[`onError`](HostActionOpts.md#onerror)

***

### filename

```ts
filename: RxStr;
```

Defined in: [actions/mcp.ts:111](https://github.com/Max-Health-Inc/prefab/blob/2772e9c7944ca294d8db0fa07be180814f73bdd5/src/actions/mcp.ts#L111)

Suggested filename without a directory.

***

### mimeType?

```ts
optional mimeType?: RxStr;
```

Defined in: [actions/mcp.ts:113](https://github.com/Max-Health-Inc/prefab/blob/2772e9c7944ca294d8db0fa07be180814f73bdd5/src/actions/mcp.ts#L113)

Media type of the file.

***

### data?

```ts
optional data?: RxStr;
```

Defined in: [actions/mcp.ts:115](https://github.com/Max-Health-Inc/prefab/blob/2772e9c7944ca294d8db0fa07be180814f73bdd5/src/actions/mcp.ts#L115)

Base64 contents without a data URI prefix. Pass this or `url`.

***

### url?

```ts
optional url?: RxStr;
```

Defined in: [actions/mcp.ts:117](https://github.com/Max-Health-Inc/prefab/blob/2772e9c7944ca294d8db0fa07be180814f73bdd5/src/actions/mcp.ts#L117)

HTTPS link for the host to download. Pass this or `data`.
