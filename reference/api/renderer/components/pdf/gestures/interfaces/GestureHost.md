---
url: >-
  /prefab/reference/api/renderer/components/pdf/gestures/interfaces/GestureHost.md
---
[@maxhealth.tech/prefab](../../../../../index.md) / [renderer/components/pdf/gestures](../index.md) / GestureHost

# Interface: GestureHost

Defined in: [renderer/components/pdf/gestures.ts:93](https://github.com/Max-Health-Inc/prefab/blob/ea9eb8731d07e59a6db5f1f1fc0f28d42cc7aaec/src/renderer/components/pdf/gestures.ts#L93)

## Properties

### canvas

```ts
canvas: () => HTMLElement;
```

Defined in: [renderer/components/pdf/gestures.ts:95](https://github.com/Max-Health-Inc/prefab/blob/ea9eb8731d07e59a6db5f1f1fc0f28d42cc7aaec/src/renderer/components/pdf/gestures.ts#L95)

The canvas currently on screen.

#### Returns

`HTMLElement`

***

### renderedScale

```ts
renderedScale: () => number;
```

Defined in: [renderer/components/pdf/gestures.ts:97](https://github.com/Max-Health-Inc/prefab/blob/ea9eb8731d07e59a6db5f1f1fc0f28d42cc7aaec/src/renderer/components/pdf/gestures.ts#L97)

The scale that canvas was drawn at.

#### Returns

`number`

***

### preview

```ts
preview: (scale) => void;
```

Defined in: [renderer/components/pdf/gestures.ts:99](https://github.com/Max-Health-Inc/prefab/blob/ea9eb8731d07e59a6db5f1f1fc0f28d42cc7aaec/src/renderer/components/pdf/gestures.ts#L99)

Show `scale` in the toolbar while a gesture previews it.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `scale` | `number` |

#### Returns

`void`

***

### zoomTo

```ts
zoomTo: (scale, anchor) => void;
```

Defined in: [renderer/components/pdf/gestures.ts:101](https://github.com/Max-Health-Inc/prefab/blob/ea9eb8731d07e59a6db5f1f1fc0f28d42cc7aaec/src/renderer/components/pdf/gestures.ts#L101)

Re-render at `scale`, then scroll so the anchor stays put.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `scale` | `number` |
| `anchor` | [`ZoomAnchor`](ZoomAnchor.md) |

#### Returns

`void`

***

### doubleTap

```ts
doubleTap: (anchor) => void;
```

Defined in: [renderer/components/pdf/gestures.ts:103](https://github.com/Max-Health-Inc/prefab/blob/ea9eb8731d07e59a6db5f1f1fc0f28d42cc7aaec/src/renderer/components/pdf/gestures.ts#L103)

Double-click or double-tap at the anchor.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `anchor` | [`ZoomAnchor`](ZoomAnchor.md) |

#### Returns

`void`

***

### command

```ts
command: (cmd) => void;
```

Defined in: [renderer/components/pdf/gestures.ts:105](https://github.com/Max-Health-Inc/prefab/blob/ea9eb8731d07e59a6db5f1f1fc0f28d42cc7aaec/src/renderer/components/pdf/gestures.ts#L105)

Keyboard commands other than panning and stepped zoom.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `cmd` | | { `kind`: `"fit"`; } | { `kind`: `"page"`; `delta`: `number`; } | { `kind`: `"page-edge"`; `edge`: `"first"` | `"last"`; } |

#### Returns

`void`
