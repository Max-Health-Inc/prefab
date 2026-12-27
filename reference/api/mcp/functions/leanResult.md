---
url: /prefab/reference/api/mcp/functions/leanResult.md
---
[@maxhealth.tech/prefab](../../index.md) / [mcp](../index.md) / leanResult

# Function: leanResult()

```ts
function leanResult(wire, options): McpToolResult<Record<string, unknown>>;
```

Defined in: [mcp/result.ts:44](https://github.com/Max-Health-Inc/prefab/blob/089f807cd1af2397f94c9b2277ff75820c2bea6e/src/mcp/result.ts#L44)

A lean view result: `content` holds `summary` and the serialized `facts`, `structuredContent` holds `facts`, and the
view travels in `_meta`, which MCP Apps hosts hand to the iframe but keep out of model context.

## Parameters

| Parameter | Type |
| ------ | ------ |
| `wire` | `unknown` |
| `options` | [`LeanResultOptions`](../type-aliases/LeanResultOptions.md) |

## Returns

[`McpToolResult`](../type-aliases/McpToolResult.md)<`Record`<`string`, `unknown`>>

## Example

```ts
return leanResult(app.toJSON(), { summary: 'Board shown. White to move.', facts: { gameId, turn: 'w' } })
```
