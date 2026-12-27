---
url: >-
  /prefab/reference/api/renderer/components/pdf/gestures/type-aliases/KeyCommand.md
---
[@maxhealth.tech/prefab](../../../../../index.md) / [renderer/components/pdf/gestures](../index.md) / KeyCommand

# Type Alias: KeyCommand

```ts
type KeyCommand = 
  | {
  kind: "pan";
  dx: number;
  dy: number;
}
  | {
  kind: "zoom";
  factor: number;
}
  | {
  kind: "fit";
}
  | {
  kind: "page";
  delta: number;
}
  | {
  kind: "page-edge";
  edge: "first" | "last";
};
```

Defined in: [renderer/components/pdf/gestures.ts:27](https://github.com/Max-Health-Inc/prefab/blob/089f807cd1af2397f94c9b2277ff75820c2bea6e/src/renderer/components/pdf/gestures.ts#L27)
