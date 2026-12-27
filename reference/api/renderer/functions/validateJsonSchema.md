---
url: /prefab/reference/api/renderer/functions/validateJsonSchema.md
---
[@maxhealth.tech/prefab](../../index.md) / [renderer](../index.md) / validateJsonSchema

# Function: validateJsonSchema()

```ts
function validateJsonSchema(schema, value): string[];
```

Defined in: [renderer/tools/json-schema.ts:24](https://github.com/Max-Health-Inc/prefab/blob/ea9eb8731d07e59a6db5f1f1fc0f28d42cc7aaec/src/renderer/tools/json-schema.ts#L24)

Every violation of `schema` by `value`, each as `<instance location>: <reason>`. Empty when valid.

## Parameters

| Parameter | Type |
| ------ | ------ |
| `schema` | `unknown` |
| `value` | `unknown` |

## Returns

`string`\[]
