---
url: /prefab/guide/app-tools.md
description: >-
  App-provided tools — let the model list and call operations on a running
  prefab view, with the same definitions driving its buttons.
---

# App Tools

A rendered view is usually opaque to the model: it sees the tool result that produced the view, and nothing the user does afterwards. An **app tool** is an operation the running view exposes to its MCP host. The host lists it with `tools/list` and calls it with `tools/call` against that view's live state, as defined by the [MCP Apps spec](https://github.com/modelcontextprotocol/ext-apps). The same definition backs the view's own buttons, so the model and the user drive one interaction.

## Browser-only tools

Give the tool a name, the actions to run, and the result to return. The arguments arrive as `$event`.

```ts
import { AppTool, Button, Column, PrefabApp, SetState, STATE, Text } from '@maxhealth.tech/prefab'

const increment = new AppTool('increment', {
  description: 'Add to the counter',
  inputSchema: {
    type: 'object',
    properties: { amount: { type: 'integer', minimum: 1 } },
    required: ['amount'],
    additionalProperties: false,
  },
  actions: new SetState('count', '{{ count + $event.amount }}'),
  result: { count: STATE.count },
})

const app = new PrefabApp({
  view: Column({ children: [Text(STATE.count), Button('Add one', { onClick: increment.invoke({ amount: 1 }) })] }),
  state: { count: 0 },
  appTools: [new AppTool('get_count', { result: { count: STATE.count } }), increment],
})
```

`result` is required and is the only state the host sees: the renderer evaluates it after the actions finish and returns it as `structuredContent` and as JSON text. Arguments are validated against `inputSchema` (JSON Schema, no type coercion) before anything runs.

## Tools backed by a server function

Pass the function your MCP server registered instead of a name. Serialization never calls it: a `toolResolver` given to `toJSON()` / `toMcpResult()` supplies its address, name and schema, and the tool compiles to one `toolCall`.

```ts
import { AppTool, Button, ERROR, PrefabApp, RESULT, SetState, STATE, Text } from '@maxhealth.tech/prefab'
import type { ToolResolver } from '@maxhealth.tech/prefab'

function increment(counterId: string, amount = 1): { count: number } {
  return { count: counterId.length + amount }
}

const tool = new AppTool(increment, {
  bind: { counter_id: STATE.counter_id },
  onSuccess: new SetState('count', RESULT.dot('count')),
  onError: new SetState('error', ERROR),
  result: { count: STATE.count },
})

const resolve: ToolResolver = () => ({
  name: 'counters_increment',
  localName: 'increment',
  description: 'Increment this counter',
  inputSchema: {
    type: 'object',
    properties: { counter_id: { type: 'string' }, amount: { type: 'integer', default: 1 } },
    required: ['counter_id'],
  },
})

const app = new PrefabApp({
  view: Button('Increment', { onClick: tool.invoke({ amount: 1 }) }),
  state: { counter_id: 'counter-a', count: 0, error: '' },
  appTools: [tool],
})
const result = app.toMcpResult({ toolResolver: resolve })
```

`bind` fills backend parameters from live state. Bound keys are removed from the schema the host sees, and a caller that supplies one is rejected. Omitted optional arguments stay absent, so the server's defaults apply. `onSuccess` sees the server's structured result as `$result`; with `unwrapResult` on the resolved tool it is unwrapped from a `{ result }` envelope.

## Routing calls through a dispatcher tool

Some hosts expose one dispatcher tool instead of every backend tool. Return `callVia` from the resolver and every `CallTool` and callable `AppTool` sends a single call to it, with the backend tool id and the original arguments nested inside:

```ts
import { CallTool, ToolGateway } from '@maxhealth.tech/prefab'
import type { ToolResolver } from '@maxhealth.tech/prefab'

const viaGateway: ToolResolver = () => ({ name: 'contacts/save', callVia: new ToolGateway('execute') })
const save = new CallTool('save_contact', { arguments: { name: '{{ name }}' } })
// app.toJSON({ toolResolver: viaGateway }) serializes `save` as
// { action: 'toolCall', tool: 'execute', arguments: { tool_id: 'contacts/save', arguments: { name: '{{ name }}' } } }
```

`ToolGateway` takes the parameter names as options (`toolIdParam`, `argumentsParam`; defaults `tool_id` and `arguments`).

## How the renderer runs them

* **One queue per view.** Button invocations and host calls run in order, one at a time. A tool that invokes another runs it inside its own slot.
* **Not transactional.** Actions run in sequence and stop at the first failure, which comes back as `isError: true`. Earlier state changes stay.
* **Bounded to the view.** Mounting a new payload or destroying the view drops its tools, aborts pending calls and announces `notifications/tools/list_changed`. A host `notifications/cancelled` aborts the call it names. A cancelled call cannot write into the view that replaced it, but the server work it already started is not undone.
* **Works without a host.** `PrefabRenderer.mount` keeps a local registry, so browser-only tools behind buttons run standalone. Tools that call the server need a host connection.

`prefab.app()` advertises the `tools` capability in `ui/initialize` before any payload arrives and serves `tools/list` / `tools/call` from the mounted view.

→ The wire shapes are in the [Wire Format reference](/reference/wire-format#app-tools); the JSON-RPC messages in [MCP Apps](/reference/mcp-apps#tools-the-view-provides).
