---
url: /prefab/reference/api/renderer/functions/validateJsonSchema.md
---
[@maxhealth.tech/prefab](../../index.md) / [renderer](../index.md) / validateJsonSchema

# Function: validateJsonSchema()

```ts
function validateJsonSchema(schema, value): string[];
```

Defined in: [renderer/tools/json-schema.ts:24](https://github.com/Max-Health-Inc/prefab/blob/089f807cd1af2397f94c9b2277ff75820c2bea6e/src/renderer/tools/json-schema.ts#L24)

Every violation of `schema` by `value`, each as `<instance location>: <reason>`. Empty when valid.

## Parameters

| Parameter | Type |
| ------ | ------ |
| `schema` | `unknown` |
| `value` | `unknown` |

## Returns

`string`\[]
