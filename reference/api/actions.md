---
url: /prefab/reference/api/actions.md
---
[@maxhealth.tech/prefab](../index.md) / actions

# actions

## Classes

| Class | Description |
| ------ | ------ |
| [InvokeAppTool](classes/InvokeAppTool.md) | Prefer `appTool.invoke({ amount: 1 })`, which keeps the definition's identity until serialization. A string name serves JSON-authored interactions. The tool must be in the app's `appTools`. `onSuccess` sees its result as `$result`. |
| [SetState](classes/SetState.md) | Base interface all actions implement |
| [ToggleState](classes/ToggleState.md) | Base interface all actions implement |
| [AppendState](classes/AppendState.md) | Base interface all actions implement |
| [PopState](classes/PopState.md) | Base interface all actions implement |
| [ShowToast](classes/ShowToast.md) | Base interface all actions implement |
| [CloseOverlay](classes/CloseOverlay.md) | Base interface all actions implement |
| [Focus](classes/Focus.md) | Move keyboard focus to a rendered control by its component `id`, such as after a validation error. |
| [OpenLink](classes/OpenLink.md) | Base interface all actions implement |
| [SetInterval](classes/SetInterval.md) | Base interface all actions implement |
| [Fetch](classes/Fetch.md) | Base interface all actions implement |
| [OpenFilePicker](classes/OpenFilePicker.md) | Base interface all actions implement |
| [CallHandler](classes/CallHandler.md) | Base interface all actions implement |
| [CallTool](classes/CallTool.md) | Invoke an MCP tool from the UI. Used in Form.onSubmit or Button.onClick to call backend tools. |
| [SendMessage](classes/SendMessage.md) | Base interface all actions implement |
| [UpdateContext](classes/UpdateContext.md) | Replace what this view has told the model, without starting a turn (MCP Apps `ui/update-model-context`). |
| [ReadResource](classes/ReadResource.md) | Read an MCP resource through the host. `$result` in `onSuccess` is the list of text and blob content blocks. Needs a host that proxies server resources; otherwise `onError` runs. |
| [DownloadFile](classes/DownloadFile.md) | Ask the host to save a file from base64 data or an HTTPS link. A declined request runs `onError`. |
| [RequestDisplayMode](classes/RequestDisplayMode.md) | Base interface all actions implement |
| [Subscribe](classes/Subscribe.md) | Subscribe to a resource URI: push when the host supports resource subscriptions, otherwise poll `fallbackTool`. |
| [Unsubscribe](classes/Unsubscribe.md) | Unsubscribe from a resource URI; the renderer also unsubscribes everything on destroy. |

## Interfaces

| Interface | Description |
| ------ | ------ |
| [AppToolName](interfaces/AppToolName.md) | A tool definition whose final name is known only at serialization (an `AppTool`). |
| [InvokeAppToolOpts](interfaces/InvokeAppToolOpts.md) | - |
| [SetStateOpts](interfaces/SetStateOpts.md) | - |
| [ShowToastOpts](interfaces/ShowToastOpts.md) | - |
| [FetchOpts](interfaces/FetchOpts.md) | - |
| [OpenFilePickerOpts](interfaces/OpenFilePickerOpts.md) | - |
| [CallHandlerOpts](interfaces/CallHandlerOpts.md) | - |
| [CallToolOpts](interfaces/CallToolOpts.md) | - |
| [HostActionOpts](interfaces/HostActionOpts.md) | - |
| [DownloadFileOpts](interfaces/DownloadFileOpts.md) | - |
| [SubscribeOpts](interfaces/SubscribeOpts.md) | - |
| [ActionJSON](interfaces/ActionJSON.md) | Serialized action JSON |
| [Action](interfaces/Action.md) | Base interface all actions implement |

## Type Aliases

| Type Alias | Description |
| ------ | ------ |
| [ToastVariant](type-aliases/ToastVariant.md) | - |
| [StateTarget](type-aliases/StateTarget.md) | Anything that resolves to a state key: Signal, Collection, or raw string. |
| [DisplayMode](type-aliases/DisplayMode.md) | - |

## Functions

| Function | Description |
| ------ | ------ |
| [set](functions/set.md) | Set a state value. `set(signal, value)` → `new SetState(signal.key, value)` |
| [toggle](functions/toggle.md) | Toggle a boolean state value. `toggle(signal)` → `new ToggleState(signal.key)` |
| [append](functions/append.md) | Append an item to an array state value. Optionally specify insertion index. |
| [pop](functions/pop.md) | Remove an element from an array by index or value. Defaults to last element (-1). |
| [serializeCallbacks](functions/serializeCallbacks.md) | Serialize one or more actions to their JSON form. |
