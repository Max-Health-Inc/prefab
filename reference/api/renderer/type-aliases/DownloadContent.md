---
url: /prefab/reference/api/renderer/type-aliases/DownloadContent.md
---
[@maxhealth.tech/prefab](../../index.md) / [renderer](../index.md) / DownloadContent

# Type Alias: DownloadContent

```ts
type DownloadContent = 
  | {
  type: "resource";
  resource: {
     uri: string;
     mimeType: string;
     blob: string;
  };
}
  | {
  type: "resource_link";
  name: string;
  uri: string;
  mimeType?: string;
};
```

Defined in: [renderer/mcp/host-files.ts:13](https://github.com/Max-Health-Inc/prefab/blob/ea9eb8731d07e59a6db5f1f1fc0f28d42cc7aaec/src/renderer/mcp/host-files.ts#L13)

One `ui/download-file` content block: an embedded base64 resource or a link the host fetches.
