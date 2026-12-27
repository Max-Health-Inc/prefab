---
url: >-
  /prefab/reference/api/renderer/components/pdf/gestures/functions/wheelZoomFactor.md
---
[@maxhealth.tech/prefab](../../../../../index.md) / [renderer/components/pdf/gestures](../index.md) / wheelZoomFactor

# Function: wheelZoomFactor()

```ts
function wheelZoomFactor(deltaY, deltaMode): number;
```

Defined in: [renderer/components/pdf/gestures.ts:57](https://github.com/Max-Health-Inc/prefab/blob/ea9eb8731d07e59a6db5f1f1fc0f28d42cc7aaec/src/renderer/components/pdf/gestures.ts#L57)

Zoom factor for one wheel event; equal deltas in and out cancel, and a mouse-wheel notch is capped.

## Parameters

| Parameter | Type |
| ------ | ------ |
| `deltaY` | `number` |
| `deltaMode` | `number` |

## Returns

`number`
