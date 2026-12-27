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

Defined in: [renderer/components/pdf/gestures.ts:49](https://github.com/Max-Health-Inc/prefab/blob/2772e9c7944ca294d8db0fa07be180814f73bdd5/src/renderer/components/pdf/gestures.ts#L49)

The scroll offset that puts the anchor's page point back under its client point once the canvas is drawn at `scale`.

## Parameters

| Parameter | Type |
| ------ | ------ |
| `anchor` | [`ZoomAnchor`](../interfaces/ZoomAnchor.md) |
| `canvasRect` | `RectLike` |
| `scale` | `number` |

## Returns

[`Point`](../interfaces/Point.md)
