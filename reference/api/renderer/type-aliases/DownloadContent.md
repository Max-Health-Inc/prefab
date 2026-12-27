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

Defined in: [renderer/mcp/host-files.ts:13](https://github.com/Max-Health-Inc/prefab/blob/2772e9c7944ca294d8db0fa07be180814f73bdd5/src/renderer/mcp/host-files.ts#L13)

One `ui/download-file` content block: an embedded base64 resource or a link the host fetches.
