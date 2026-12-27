---
url: /prefab/reference/api/mcp/functions/uiToolMeta.md
---
[@maxhealth.tech/prefab](../../index.md) / [mcp](../index.md) / uiToolMeta

# Function: uiToolMeta()

```ts
function uiToolMeta(resourceUri?): object;
```

Defined in: [mcp/resource.ts:116](https://github.com/Max-Health-Inc/prefab/blob/ea9eb8731d07e59a6db5f1f1fc0f28d42cc7aaec/src/mcp/resource.ts#L116)

The tool-definition `_meta` that points an MCP Apps host at a `ui://` renderer, the prefab viewer by default.

## Parameters

| Parameter | Type | Default value |
| ------ | ------ | ------ |
| `resourceUri` | `string` | `PREFAB_RESOURCE_URI` |

## Returns

`object`

### ui

```ts
ui: object;
```

#### ui.resourceUri

```ts
resourceUri: string;
```
