---
url: /prefab/reference/api/mcp/functions/leanResult.md
---
[@maxhealth.tech/prefab](../../index.md) / [mcp](../index.md) / leanResult

# Function: leanResult()

```ts
function leanResult(wire, options): McpToolResult<Record<string, unknown>>;
```

Defined in: [mcp/result.ts:44](https://github.com/Max-Health-Inc/prefab/blob/ea9eb8731d07e59a6db5f1f1fc0f28d42cc7aaec/src/mcp/result.ts#L44)

A lean view result: the model reads `summary` (or the JSON of `facts`), hosts that read `structuredContent` get `facts`,
and the view travels in `_meta`, which MCP Apps hosts hand to the iframe but keep out of model context.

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
