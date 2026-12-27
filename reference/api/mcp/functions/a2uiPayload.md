---
url: /prefab/reference/api/mcp/functions/a2uiPayload.md
---
[@maxhealth.tech/prefab](../../index.md) / [mcp](../index.md) / a2uiPayload

# Function: a2uiPayload()

```ts
function a2uiPayload(messages): A2uiMessageList;
```

Defined in: [mcp/a2ui.ts:29](https://github.com/Max-Health-Inc/prefab/blob/ea9eb8731d07e59a6db5f1f1fc0f28d42cc7aaec/src/mcp/a2ui.ts#L29)

Wrap messages in the list envelope A2UI defines for non-streaming transports.

## Parameters

| Parameter | Type |
| ------ | ------ |
| `messages` | `A2uiMessage`\[] |

## Returns

`A2uiMessageList`
