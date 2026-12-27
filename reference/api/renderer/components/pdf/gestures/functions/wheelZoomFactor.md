---
url: >-
  /prefab/reference/api/renderer/components/pdf/gestures/functions/wheelZoomFactor.md
---
[@maxhealth.tech/prefab](../../../../../index.md) / [renderer/components/pdf/gestures](../index.md) / wheelZoomFactor

# Function: wheelZoomFactor()

```ts
function wheelZoomFactor(deltaY, deltaMode): number;
```

Defined in: [renderer/components/pdf/gestures.ts:57](https://github.com/Max-Health-Inc/prefab/blob/2772e9c7944ca294d8db0fa07be180814f73bdd5/src/renderer/components/pdf/gestures.ts#L57)

Zoom factor for one wheel event; equal deltas in and out cancel, and a mouse-wheel notch is capped.

## Parameters

| Parameter | Type |
| ------ | ------ |
| `deltaY` | `number` |
| `deltaMode` | `number` |

## Returns

`number`
