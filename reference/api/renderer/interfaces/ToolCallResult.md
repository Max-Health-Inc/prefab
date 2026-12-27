---
url: /prefab/reference/api/renderer/interfaces/ToolCallResult.md
---
[@maxhealth.tech/prefab](../../index.md) / [renderer](../index.md) / ToolCallResult

# Interface: ToolCallResult

Defined in: [renderer/tools/registry.ts:24](https://github.com/Max-Health-Inc/prefab/blob/089f807cd1af2397f94c9b2277ff75820c2bea6e/src/renderer/tools/registry.ts#L24)

What a `tools/call` answers (the core MCP `CallToolResult` shape).

## Properties

### content

```ts
content: object[];
```

Defined in: [renderer/tools/registry.ts:25](https://github.com/Max-Health-Inc/prefab/blob/089f807cd1af2397f94c9b2277ff75820c2bea6e/src/renderer/tools/registry.ts#L25)

#### type

```ts
type: "text";
```

#### text

```ts
text: string;
```

***

### structuredContent?

```ts
optional structuredContent?: Record<string, unknown>;
```

Defined in: [renderer/tools/registry.ts:26](https://github.com/Max-Health-Inc/prefab/blob/089f807cd1af2397f94c9b2277ff75820c2bea6e/src/renderer/tools/registry.ts#L26)

***

### isError?

```ts
optional isError?: boolean;
```

Defined in: [renderer/tools/registry.ts:27](https://github.com/Max-Health-Inc/prefab/blob/089f807cd1af2397f94c9b2277ff75820c2bea6e/src/renderer/tools/registry.ts#L27)
