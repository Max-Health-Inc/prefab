---
url: /prefab/reference/api/renderer/interfaces/AppToolCallOptions.md
---
[@maxhealth.tech/prefab](../../index.md) / [renderer](../index.md) / AppToolCallOptions

# Interface: AppToolCallOptions

Defined in: [renderer/tools/registry.ts:30](https://github.com/Max-Health-Inc/prefab/blob/2772e9c7944ca294d8db0fa07be180814f73bdd5/src/renderer/tools/registry.ts#L30)

## Properties

### signal?

```ts
optional signal?: AbortSignal;
```

Defined in: [renderer/tools/registry.ts:32](https://github.com/Max-Health-Inc/prefab/blob/2772e9c7944ca294d8db0fa07be180814f73bdd5/src/renderer/tools/registry.ts#L32)

Aborts the invocation, as a host `notifications/cancelled` does.

***

### depth?

```ts
optional depth?: number;
```

Defined in: [renderer/tools/registry.ts:34](https://github.com/Max-Health-Inc/prefab/blob/2772e9c7944ca294d8db0fa07be180814f73bdd5/src/renderer/tools/registry.ts#L34)

Action nesting depth of the caller; bounds recursive invocations.
