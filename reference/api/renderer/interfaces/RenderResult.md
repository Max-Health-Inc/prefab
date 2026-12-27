---
url: /prefab/reference/api/renderer/interfaces/RenderResult.md
---
[@maxhealth.tech/prefab](../../index.md) / [renderer](../index.md) / RenderResult

# Interface: RenderResult

Defined in: [renderer/engine.ts:89](https://github.com/Max-Health-Inc/prefab/blob/ea9eb8731d07e59a6db5f1f1fc0f28d42cc7aaec/src/renderer/engine.ts#L89)

Result of a render function that includes a cleanup callback.

## Properties

### element

```ts
element: HTMLElement | DocumentFragment;
```

Defined in: [renderer/engine.ts:90](https://github.com/Max-Health-Inc/prefab/blob/ea9eb8731d07e59a6db5f1f1fc0f28d42cc7aaec/src/renderer/engine.ts#L90)

***

### destroy

```ts
destroy: () => void;
```

Defined in: [renderer/engine.ts:91](https://github.com/Max-Health-Inc/prefab/blob/ea9eb8731d07e59a6db5f1f1fc0f28d42cc7aaec/src/renderer/engine.ts#L91)

#### Returns

`void`
