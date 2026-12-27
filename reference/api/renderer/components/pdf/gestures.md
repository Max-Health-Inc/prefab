---
url: /prefab/reference/api/renderer/components/pdf/gestures.md
---
[@maxhealth.tech/prefab](../../../../index.md) / renderer/components/pdf/gestures

# renderer/components/pdf/gestures

## Interfaces

| Interface | Description |
| ------ | ------ |
| [Point](interfaces/Point.md) | - |
| [ZoomAnchor](interfaces/ZoomAnchor.md) | A point on the page in unscaled PDF units, and the client point it should sit under. |
| [Tap](interfaces/Tap.md) | - |
| [KeyInput](interfaces/KeyInput.md) | - |
| [ScrollBox](interfaces/ScrollBox.md) | - |
| [GestureHost](interfaces/GestureHost.md) | - |
| [GestureController](interfaces/GestureController.md) | - |
| [GestureOptions](interfaces/GestureOptions.md) | - |

## Type Aliases

| Type Alias | Description |
| ------ | ------ |
| [KeyCommand](type-aliases/KeyCommand.md) | - |

## Variables

| Variable | Description |
| ------ | ------ |
| [ZOOM\_STEP](variables/ZOOM_STEP.md) | Pan, pinch, wheel, double-tap and keyboard input for a zoomable scroll container; framework-free, exported as `@maxhealth.tech/prefab/gestures`. |
| [MIN\_SCALE](variables/MIN_SCALE.md) | - |
| [MAX\_SCALE](variables/MAX_SCALE.md) | - |
| [KEY\_PAN\_STEP](variables/KEY_PAN_STEP.md) | - |

## Functions

| Function | Description |
| ------ | ------ |
| [clampScale](functions/clampScale.md) | - |
| [clampScroll](functions/clampScroll.md) | - |
| [anchorAt](functions/anchorAt.md) | - |
| [anchorScrollDelta](functions/anchorScrollDelta.md) | The scroll offset that puts the anchor's page point back under its client point once the canvas is drawn at `scale`. |
| [wheelZoomFactor](functions/wheelZoomFactor.md) | Zoom factor for one wheel event; equal deltas in and out cancel, and a mouse-wheel notch is capped. |
| [isDoubleTap](functions/isDoubleTap.md) | - |
| [keyCommand](functions/keyCommand.md) | - |
| [overflows](functions/overflows.md) | - |
| [attachGestures](functions/attachGestures.md) | - |
