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

Defined in: [renderer/components/pdf/gestures.ts:27](https://github.com/Max-Health-Inc/prefab/blob/2772e9c7944ca294d8db0fa07be180814f73bdd5/src/renderer/components/pdf/gestures.ts#L27)
