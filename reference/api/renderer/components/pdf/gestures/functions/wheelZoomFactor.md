---
url: >-
  /prefab/reference/api/renderer/components/pdf/gestures/functions/wheelZoomFactor.md
---
[@maxhealth.tech/prefab](../../../../../index.md) / [renderer/components/pdf/gestures](../index.md) / wheelZoomFactor

# Function: wheelZoomFactor()

```ts
function wheelZoomFactor(deltaY, deltaMode): number;
```

Defined in: [renderer/components/pdf/gestures.ts:57](https://github.com/Max-Health-Inc/prefab/blob/089f807cd1af2397f94c9b2277ff75820c2bea6e/src/renderer/components/pdf/gestures.ts#L57)

Zoom factor for one wheel event; equal deltas in and out cancel, and a mouse-wheel notch is capped.

## Parameters

| Parameter | Type |
| ------ | ------ |
| `deltaY` | `number` |
| `deltaMode` | `number` |

## Returns

`number`
