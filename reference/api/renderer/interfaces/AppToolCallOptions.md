---
url: /prefab/reference/api/renderer/interfaces/AppToolCallOptions.md
---
[@maxhealth.tech/prefab](../../index.md) / [renderer](../index.md) / AppToolCallOptions

# Interface: AppToolCallOptions

Defined in: [renderer/tools/registry.ts:30](https://github.com/Max-Health-Inc/prefab/blob/ea9eb8731d07e59a6db5f1f1fc0f28d42cc7aaec/src/renderer/tools/registry.ts#L30)

## Properties

### signal?

```ts
optional signal?: AbortSignal;
```

Defined in: [renderer/tools/registry.ts:32](https://github.com/Max-Health-Inc/prefab/blob/ea9eb8731d07e59a6db5f1f1fc0f28d42cc7aaec/src/renderer/tools/registry.ts#L32)

Aborts the invocation, as a host `notifications/cancelled` does.

***

### depth?

```ts
optional depth?: number;
```

Defined in: [renderer/tools/registry.ts:34](https://github.com/Max-Health-Inc/prefab/blob/ea9eb8731d07e59a6db5f1f1fc0f28d42cc7aaec/src/renderer/tools/registry.ts#L34)

Action nesting depth of the caller; bounds recursive invocations.
