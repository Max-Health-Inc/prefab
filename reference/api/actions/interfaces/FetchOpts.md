---
url: /prefab/reference/api/actions/interfaces/FetchOpts.md
---
[@maxhealth.tech/prefab](../../index.md) / [actions](../index.md) / FetchOpts

# Interface: FetchOpts

Defined in: [actions/client.ts:157](https://github.com/Max-Health-Inc/prefab/blob/ea9eb8731d07e59a6db5f1f1fc0f28d42cc7aaec/src/actions/client.ts#L157)

## Properties

### method?

```ts
optional method?: "GET" | "POST" | "PUT" | "DELETE" | "PATCH";
```

Defined in: [actions/client.ts:158](https://github.com/Max-Health-Inc/prefab/blob/ea9eb8731d07e59a6db5f1f1fc0f28d42cc7aaec/src/actions/client.ts#L158)

***

### headers?

```ts
optional headers?: Record<string, string>;
```

Defined in: [actions/client.ts:159](https://github.com/Max-Health-Inc/prefab/blob/ea9eb8731d07e59a6db5f1f1fc0f28d42cc7aaec/src/actions/client.ts#L159)

***

### body?

```ts
optional body?: unknown;
```

Defined in: [actions/client.ts:160](https://github.com/Max-Health-Inc/prefab/blob/ea9eb8731d07e59a6db5f1f1fc0f28d42cc7aaec/src/actions/client.ts#L160)

***

### resultKey?

```ts
optional resultKey?: string;
```

Defined in: [actions/client.ts:161](https://github.com/Max-Health-Inc/prefab/blob/ea9eb8731d07e59a6db5f1f1fc0f28d42cc7aaec/src/actions/client.ts#L161)

***

### onSuccess?

```ts
optional onSuccess?: Action | Action[];
```

Defined in: [actions/client.ts:162](https://github.com/Max-Health-Inc/prefab/blob/ea9eb8731d07e59a6db5f1f1fc0f28d42cc7aaec/src/actions/client.ts#L162)

***

### onError?

```ts
optional onError?: Action | Action[];
```

Defined in: [actions/client.ts:163](https://github.com/Max-Health-Inc/prefab/blob/ea9eb8731d07e59a6db5f1f1fc0f28d42cc7aaec/src/actions/client.ts#L163)
