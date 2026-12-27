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

Defined in: [renderer/components/pdf/gestures.ts:27](https://github.com/Max-Health-Inc/prefab/blob/ea9eb8731d07e59a6db5f1f1fc0f28d42cc7aaec/src/renderer/components/pdf/gestures.ts#L27)
