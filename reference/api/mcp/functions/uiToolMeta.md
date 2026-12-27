---
url: /prefab/reference/api/mcp/functions/uiToolMeta.md
---
[@maxhealth.tech/prefab](../../index.md) / [mcp](../index.md) / uiToolMeta

# Function: uiToolMeta()

```ts
function uiToolMeta(resourceUri?): object;
```

Defined in: [mcp/resource.ts:116](https://github.com/Max-Health-Inc/prefab/blob/089f807cd1af2397f94c9b2277ff75820c2bea6e/src/mcp/resource.ts#L116)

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
