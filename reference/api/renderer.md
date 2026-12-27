---
url: /prefab/reference/api/renderer.md
---
[@maxhealth.tech/prefab](../index.md) / renderer

# renderer

## Classes

| Class | Description |
| ------ | ------ |
| [Bridge](classes/Bridge.md) | - |
| [DestroyRegistry](classes/DestroyRegistry.md) | Tracks destroy callbacks for mounted components within a render cycle. |
| [InactiveAppToolError](classes/InactiveAppToolError.md) | - |
| [AppToolRegistry](classes/AppToolRegistry.md) | Runs app tools for `invokeAppTool` actions. Rejects with [InactiveAppToolError](classes/InactiveAppToolError.md) once the view is replaced. |

## Interfaces

| Interface | Description |
| ------ | ------ |
| [Logger](interfaces/Logger.md) | - |
| [ModelContextUpdate](interfaces/ModelContextUpdate.md) | What the host adds to the model's context for its next turn (MCP Apps `ui/update-model-context`). |
| [McpTransport](interfaces/McpTransport.md) | MCP transport interface — injected at mount time |
| [AppOptions](interfaces/AppOptions.md) | - |
| [PrefabApp](interfaces/PrefabApp.md) | - |
| [MountHandle](interfaces/MountHandle.md) | - |
| [ComponentNode](interfaces/ComponentNode.md) | - |
| [RenderContext](interfaces/RenderContext.md) | - |
| [RenderResult](interfaces/RenderResult.md) | Result of a render function that includes a cleanup callback. |
| [BridgeMessage](interfaces/BridgeMessage.md) | - |
| [AppCapabilities](interfaces/AppCapabilities.md) | - |
| [HostCapabilities](interfaces/HostCapabilities.md) | - |
| [HostContext](interfaces/HostContext.md) | - |
| [HostTheme](interfaces/HostTheme.md) | - |
| [PrefabWireData](interfaces/PrefabWireData.md) | - |
| [PrefabUpdateData](interfaces/PrefabUpdateData.md) | - |
| [MountOptions](interfaces/MountOptions.md) | - |
| [MountedApp](interfaces/MountedApp.md) | - |
| [ThemeToggleOptions](interfaces/ThemeToggleOptions.md) | - |
| [ToolDefinition](interfaces/ToolDefinition.md) | A tool as `tools/list` describes it (the core MCP `Tool` shape). |
| [ToolCallResult](interfaces/ToolCallResult.md) | What a `tools/call` answers (the core MCP `CallToolResult` shape). |
| [AppToolCallOptions](interfaces/AppToolCallOptions.md) | - |
| [AppToolInvoker](interfaces/AppToolInvoker.md) | Runs app tools for `invokeAppTool` actions. Rejects with [InactiveAppToolError](classes/InactiveAppToolError.md) once the view is replaced. |

## Type Aliases

| Type Alias | Description |
| ------ | ------ |
| [LogLevel](type-aliases/LogLevel.md) | The one sink for prefab's console output, with a runtime level a host can raise or mute: |
| [RenderFnReturn](type-aliases/RenderFnReturn.md) | - |
| [RenderFn](type-aliases/RenderFn.md) | - |
| [DownloadContent](type-aliases/DownloadContent.md) | One `ui/download-file` content block: an embedded base64 resource or a link the host fetches. |

## Variables

| Variable | Description |
| ------ | ------ |
| [DISPLAY\_MODES](variables/DISPLAY_MODES.md) | MCP Apps display modes: `inline` in the conversation, `fullscreen`, or `pip` floating over the page. |
| [log](variables/log.md) | Default unscoped logger — `[prefab] …`. |
| [PrefabRenderer](variables/PrefabRenderer.md) | - |

## Functions

| Function | Description |
| ------ | ------ |
| [isDisplayMode](functions/isDisplayMode.md) | - |
| [setLogLevel](functions/setLogLevel.md) | - |
| [getLogLevel](functions/getLogLevel.md) | - |
| [createLogger](functions/createLogger.md) | Create a scoped logger. Output is prefixed `[prefab]` (no scope) or `[prefab:<scope>]`, matching prefab's existing console convention. |
| [validateWireFormat](functions/validateWireFormat.md) | Validate a wire format payload. Returns `{ valid: true, errors: [] }` if OK, or `{ valid: false, errors: [...] }` with details about what's wrong. |
| [isValidWireFormat](functions/isValidWireFormat.md) | Quick boolean check — returns true if data looks like valid $prefab wire format. |
| [app](functions/app.md) | Create a prefab app. Auto-detects iframe vs standalone. |
| [registerComponent](functions/registerComponent.md) | Register a render function for a component type |
| [applyHostTheme](functions/applyHostTheme.md) | - |
| [isIframe](functions/isIframe.md) | - |
| [createThemeToggle](functions/createThemeToggle.md) | Create a theme toggle button inside a prefab root element. |
| [validateJsonSchema](functions/validateJsonSchema.md) | Every violation of `schema` by `value`, each as `<instance location>: <reason>`. Empty when valid. |

## References

### registerPipe

Re-exports [registerPipe](../rx/functions/registerPipe.md)

***

### unregisterPipe

Re-exports [unregisterPipe](../rx/functions/unregisterPipe.md)

***

### listPipes

Re-exports [listPipes](../rx/functions/listPipes.md)

***

### PipeFn

Re-exports [PipeFn](../rx/type-aliases/PipeFn.md)

***

### DisplayMode

Re-exports [DisplayMode](../actions/type-aliases/DisplayMode.md)
