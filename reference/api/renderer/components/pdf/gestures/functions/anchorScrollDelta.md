---
url: >-
  /prefab/reference/api/renderer/components/pdf/gestures/functions/anchorScrollDelta.md
---
[@maxhealth.tech/prefab](../../../../../index.md) / [renderer/components/pdf/gestures](../index.md) / anchorScrollDelta

# Function: anchorScrollDelta()

```ts
function anchorScrollDelta(
   anchor, 
   canvasRect, 
   scale): Point;
```

Defined in: [renderer/components/pdf/gestures.ts:49](https://github.com/Max-Health-Inc/prefab/blob/ea9eb8731d07e59a6db5f1f1fc0f28d42cc7aaec/src/renderer/components/pdf/gestures.ts#L49)

The scroll offset that puts the anchor's page point back under its client point once the canvas is drawn at `scale`.

## Parameters

| Parameter | Type |
| ------ | ------ |
| `anchor` | [`ZoomAnchor`](../interfaces/ZoomAnchor.md) |
| `canvasRect` | `RectLike` |
| `scale` | `number` |

## Returns

[`Point`](../interfaces/Point.md)
