---
url: /prefab/reference/api/mcp/type-aliases/LeanResultOptions.md
---
[@maxhealth.tech/prefab](../../index.md) / [mcp](../index.md) / LeanResultOptions

# Type Alias: LeanResultOptions

```ts
type LeanResultOptions = ToolResultOptions & 
  | {
  summary: string;
  facts?: Record<string, unknown>;
}
  | {
  summary?: string;
  facts: Record<string, unknown>;
};
```

Defined in: [mcp/result.ts:32](https://github.com/Max-Health-Inc/prefab/blob/2772e9c7944ca294d8db0fa07be180814f73bdd5/src/mcp/result.ts#L32)

What the model reads from a lean view result; at least one of the two is required.
