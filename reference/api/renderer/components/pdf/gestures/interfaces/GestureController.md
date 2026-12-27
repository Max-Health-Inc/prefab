---
url: >-
  /prefab/reference/api/renderer/components/pdf/gestures/interfaces/GestureController.md
---
[@maxhealth.tech/prefab](../../../../../index.md) / [renderer/components/pdf/gestures](../index.md) / GestureController

# Interface: GestureController

Defined in: [renderer/components/pdf/gestures.ts:108](https://github.com/Max-Health-Inc/prefab/blob/ea9eb8731d07e59a6db5f1f1fc0f28d42cc7aaec/src/renderer/components/pdf/gestures.ts#L108)

## Properties

### refresh

```ts
refresh: () => void;
```

Defined in: [renderer/components/pdf/gestures.ts:110](https://github.com/Max-Health-Inc/prefab/blob/ea9eb8731d07e59a6db5f1f1fc0f28d42cc7aaec/src/renderer/components/pdf/gestures.ts#L110)

Call after a re-render swaps the canvas or the container resizes.

#### Returns

`void`

***

### zoomBy

```ts
zoomBy: (factor) => void;
```

Defined in: [renderer/components/pdf/gestures.ts:112](https://github.com/Max-Health-Inc/prefab/blob/ea9eb8731d07e59a6db5f1f1fc0f28d42cc7aaec/src/renderer/components/pdf/gestures.ts#L112)

Zoom by `factor` around the middle of the visible area.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `factor` | `number` |

#### Returns

`void`

***

### centerAnchor

```ts
centerAnchor: () => ZoomAnchor;
```

Defined in: [renderer/components/pdf/gestures.ts:113](https://github.com/Max-Health-Inc/prefab/blob/ea9eb8731d07e59a6db5f1f1fc0f28d42cc7aaec/src/renderer/components/pdf/gestures.ts#L113)

#### Returns

[`ZoomAnchor`](ZoomAnchor.md)

***

### destroy

```ts
destroy: () => void;
```

Defined in: [renderer/components/pdf/gestures.ts:114](https://github.com/Max-Health-Inc/prefab/blob/ea9eb8731d07e59a6db5f1f1fc0f28d42cc7aaec/src/renderer/components/pdf/gestures.ts#L114)

#### Returns

`void`
