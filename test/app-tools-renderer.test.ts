import { describe, it, expect, afterEach } from 'bun:test'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { PrefabRenderer } from '../src/renderer/index'
import type { MountedApp, PrefabWireData } from '../src/renderer/index'
import { AppToolRegistry } from '../src/renderer/tools/registry'
import type { ToolCallResult } from '../src/renderer/tools/registry'
import { dispatchActions } from '../src/renderer/actions'
import type { McpTransport } from '../src/renderer/actions'
import type { ComponentNode } from '../src/renderer/engine'
import { isRecord, recordList } from '../src/core/guards'
import { makeDispatchCtx, mockTransport } from './helpers/render'

interface Call { name: string; args: Record<string, unknown> }

/** A transport whose answers the test releases one at a time. */
function deferredTransport(): McpTransport & { calls: Call[]; answer: (result: unknown) => void; failNext: (error: Error) => void } {
  const calls: Call[] = []
  const pending: { resolve: (v: unknown) => void; reject: (e: Error) => void }[] = []
  return {
    calls,
    callTool: (name, args) => {
      calls.push({ name, args })
      return new Promise((resolve, reject) => { pending.push({ resolve, reject }) })
    },
    sendMessage: () => Promise.resolve(),
    answer: (result) => { pending.shift()?.resolve(result) },
    failNext: (error) => { pending.shift()?.reject(error) },
  }
}

function golden(): PrefabWireData {
  const parsed: unknown = JSON.parse(readFileSync(join(import.meta.dir, 'fixtures', 'golden', '11-app-tools.json'), 'utf-8'))
  if (!isRecord(parsed) || !PrefabRenderer.isPrefabData(parsed)) throw new Error('golden is not a $prefab payload')
  return parsed
}

function counterTools(extra: Record<string, unknown>[] = []): Record<string, unknown>[] {
  return [
    { name: 'get_count', inputSchema: { type: 'object', properties: {}, additionalProperties: false }, actions: [], result: { count: '{{ count }}' } },
    {
      name: 'increment',
      inputSchema: { type: 'object', properties: { amount: { type: 'integer', minimum: 1 } }, required: ['amount'], additionalProperties: false },
      actions: { action: 'setState', key: 'count', value: '{{ count + $event.amount }}' },
      result: { count: '{{ count }}' },
    },
    ...extra,
  ]
}

function payload(tools: Record<string, unknown>[], state: Record<string, unknown> = { count: 0 }, view?: ComponentNode): PrefabWireData {
  return { $prefab: { version: '0.3' }, view: view ?? { type: 'Text', content: '{{ count }}' }, state, tools }
}

const mounted: MountedApp[] = []

function mount(data: PrefabWireData, transport?: McpTransport, onChange?: () => void): { app: MountedApp; tools: AppToolRegistry; root: HTMLElement } {
  const root = document.createElement('div')
  document.body.appendChild(root)
  const tools = new AppToolRegistry(onChange)
  const app = PrefabRenderer.mount(root, data, { transport, appTools: tools, themeToggle: false, validate: false })
  mounted.push(app)
  return { app, tools, root }
}

function text(result: ToolCallResult): string {
  return result.content.map(block => block.text).join('\n')
}

function click(root: HTMLElement, label: string): void {
  const button = [...root.querySelectorAll('button')].find(b => b.textContent.includes(label))
  if (!button) throw new Error(`no button ${label}`)
  button.click()
}

async function settle(): Promise<void> {
  for (let i = 0; i < 20; i++) await Promise.resolve()
}

afterEach(() => {
  for (const app of mounted.splice(0)) app.destroy()
  document.body.innerHTML = ''
})

describe('app tools: discovery and browser-only execution', () => {
  it('lists only the name, description and input schema of each tool', () => {
    const { tools } = mount(golden())
    const listed = tools.list()
    expect(listed.map(tool => tool.name)).toEqual(['get_count', 'add', 'increment'])
    expect(listed[1]).toEqual({
      name: 'add',
      description: 'Add to the local tally',
      inputSchema: { type: 'object', properties: { amount: { type: 'integer', minimum: 1 } }, required: ['amount'], additionalProperties: false },
    })
    for (const tool of listed) expect(Object.keys(tool).sort()).toEqual(tool.description ? ['description', 'inputSchema', 'name'] : ['inputSchema', 'name'])
  })

  it('runs browser-only tools without a host and returns the explicit result as structured content and JSON text', async () => {
    const { tools, app } = mount(payload(counterTools(), { count: 0, secret: 'hidden' }))
    const result = await tools.call('increment', { amount: 2 })
    expect(result).toEqual({ content: [{ type: 'text', text: '{"count":2}' }], structuredContent: { count: 2 } })
    expect(app.store.get('count')).toBe(2)
    expect(await tools.call('get_count')).toMatchObject({ structuredContent: { count: 2 } })
  })

  it('shares one state between a button and the host', async () => {
    const { tools, root, app } = mount(golden())
    click(root, 'Add two')
    await settle()
    expect(app.store.get('tally')).toBe(2)
    expect((await tools.call('add', { amount: 3 })).structuredContent).toEqual({ tally: 5 })
  })

  it('validates arguments against the schema without coercion', async () => {
    const { tools, app } = mount(payload(counterTools()))
    expect(text(await tools.call('increment', { amount: '1' }))).toBe('Invalid arguments for increment: /amount: must be integer, got string')
    expect(text(await tools.call('increment', { amount: 0 }))).toContain('/amount: must be >= 1')
    expect(text(await tools.call('increment', {}))).toContain('missing required property amount')
    expect(text(await tools.call('increment', { amount: 1, extra: true }))).toContain('unexpected property extra')
    expect(text(await tools.call('nope'))).toBe('Unknown app tool: nope')
    expect(app.store.get('count')).toBe(0)
  })

  it('preserves nested arrays in results without evaluating templates found in state', async () => {
    const tools = counterTools([{
      name: 'rows',
      inputSchema: { type: 'object' },
      actions: { action: 'setState', key: 'rows', value: [['{{ $event.a }}', 2], [3]] },
      result: { rows: '{{ rows }}', literal: [['{{ label }}']] },
    }])
    const { tools: registry } = mount(payload(tools, { count: 0, label: '{{ count }}' }))
    expect((await registry.call('rows', { a: 1 })).structuredContent).toEqual({ rows: [[1, 2], [3]], literal: [['{{ count }}']] })
  })

  it('replaces the whole tool set on remount and clears it on destroy', () => {
    const changes: number[] = []
    const { tools, app } = mount(payload(counterTools()), undefined, () => { changes.push(changes.length) })
    expect(tools.list()).toHaveLength(2)
    app.destroy()
    expect(tools.list()).toEqual([])
    expect(changes.length).toBeGreaterThanOrEqual(2)
  })

  it('installs nothing from an invalid tool set', () => {
    const { tools } = mount(payload([...counterTools(), { name: 'increment', inputSchema: { type: 'object' }, result: {} }]))
    expect(tools.list()).toEqual([])
  })
})

describe('app tools: registered backend functions', () => {
  const backendTool = {
    name: 'increment',
    inputSchema: { type: 'object', properties: { amount: { type: 'integer', default: 1 } }, required: [], additionalProperties: false },
    bind: { counter_id: '{{ counter_id }}' },
    actions: {
      action: 'toolCall',
      tool: 'counters_increment_abc123',
      arguments: '{{ $event }}',
      unwrapResult: true,
      onSuccess: { action: 'setState', key: 'count', value: '{{ $result.count }}' },
      onError: { action: 'setState', key: 'error', value: '{{ $error }}' },
    },
    result: { count: '{{ count }}' },
  }
  const state = { counter_id: 'counter-a', count: 0, error: '' }

  it('binds live state, applies the response, then evaluates the result', async () => {
    const transport = mockTransport({ content: [{ type: 'text', text: '{"result":{"count":5}}' }], structuredContent: { result: { count: 5 } } })
    const { tools, app } = mount(payload([backendTool], state), transport)
    const result = await tools.call('increment', { amount: 4 })
    expect(transport.calls).toEqual([{ name: 'counters_increment_abc123', args: { amount: 4, counter_id: 'counter-a' } }])
    expect(app.store.get('count')).toBe(5)
    expect(result.structuredContent).toEqual({ count: 5 })
  })

  it('leaves omitted optional parameters absent so backend defaults apply', async () => {
    const transport = mockTransport({ structuredContent: { result: { count: 1 } }, content: [] })
    const { tools } = mount(payload([backendTool], state), transport)
    await tools.call('increment', {})
    expect(transport.calls[0]?.args).toEqual({ counter_id: 'counter-a' })
  })

  it('rejects callers that supply a bound argument', async () => {
    const transport = mockTransport()
    const { tools } = mount(payload([backendTool], state), transport)
    expect(text(await tools.call('increment', { counter_id: 'other' }))).toBe('Bound argument cannot be overridden: counter_id')
    expect(transport.calls).toEqual([])
  })

  it('runs onError and returns the backend failure', async () => {
    const transport = mockTransport({ isError: true, content: [{ type: 'text', text: 'counter locked' }] })
    const { tools, app } = mount(payload([backendTool], state), transport)
    const result = await tools.call('increment', {})
    expect(result).toEqual({ isError: true, content: [{ type: 'text', text: 'counter locked' }] })
    expect(String(app.store.get('error'))).toContain('counter locked')
  })

  it('reports a failing response action with its actual error', async () => {
    const tool = { ...backendTool, actions: { ...backendTool.actions, onSuccess: { action: 'toolCall', tool: 'audit' } } }
    const transport: McpTransport = {
      callTool: (name) => name === 'audit' ? Promise.reject(new Error('audit offline')) : Promise.resolve({ structuredContent: { result: { count: 1 } }, content: [] }),
      sendMessage: () => Promise.resolve(),
    }
    const { tools } = mount(payload([tool], state), transport)
    expect(text(await tools.call('increment', {}))).toBe('audit offline')
  })

  it('fails without a host connection instead of pretending to succeed', async () => {
    const { tools } = mount(payload([backendTool], state))
    expect(text(await tools.call('increment', {}))).toBe('Calling a server tool requires an MCP host connection (counters_increment_abc123)')
  })

  it('serializes human and host invocations in one queue', async () => {
    const transport = deferredTransport()
    const view = { type: 'Button', label: 'Increment', onClick: { action: 'invokeAppTool', tool: 'increment', arguments: { amount: 1 } } }
    const { tools, root } = mount(payload([backendTool], state, view), transport)
    click(root, 'Increment')
    const host = tools.call('increment', { amount: 2 })
    await settle()
    expect(transport.calls).toHaveLength(1)
    transport.answer({ structuredContent: { result: { count: 1 } }, content: [] })
    await settle()
    expect(transport.calls.map(call => call.args.amount)).toEqual([1, 2])
    transport.answer({ structuredContent: { result: { count: 3 } }, content: [] })
    expect((await host).structuredContent).toEqual({ count: 3 })
  })

  it('invalidates pending invocations when the app is replaced', async () => {
    const transport = deferredTransport()
    const { tools, app } = mount(payload([backendTool], state), transport)
    const first = tools.call('increment', { amount: 1 })
    const queued = tools.call('increment', { amount: 2 })
    await settle()
    tools.replace(counterTools(), { store: app.store, rerender: () => undefined })
    expect(text(await first)).toBe('App tool invocation is no longer active')
    expect(text(await queued)).toBe('App tool invocation is no longer active')
    transport.answer({ structuredContent: { result: { count: 99 } }, content: [] })
    await settle()
    expect(app.store.get('count')).toBe(0)
    expect(transport.calls).toHaveLength(1)
  })

  it('aborts an invocation the host cancels', async () => {
    const transport = deferredTransport()
    const { tools, app } = mount(payload([backendTool], state), transport)
    const controller = new AbortController()
    const call = tools.call('increment', {}, { signal: controller.signal })
    await settle()
    controller.abort()
    expect((await call).isError).toBe(true)
    transport.answer({ structuredContent: { result: { count: 7 } }, content: [] })
    await settle()
    expect(app.store.get('count')).toBe(0)
  })
})

describe('app tools: local invocation', () => {
  it('runs nested app tools inside the caller without rejoining its queue', async () => {
    const tools = counterTools([{
      name: 'double_increment',
      inputSchema: { type: 'object' },
      actions: [
        { action: 'invokeAppTool', tool: 'increment', arguments: { amount: 1 } },
        { action: 'invokeAppTool', tool: 'increment', arguments: { amount: 1 } },
      ],
      result: { count: '{{ count }}' },
    }])
    const { tools: registry } = mount(payload(tools))
    expect((await registry.call('double_increment')).structuredContent).toEqual({ count: 2 })
  })

  it('bounds recursive invocations and returns the failure', async () => {
    const loop = { name: 'loop', inputSchema: { type: 'object' }, actions: { action: 'invokeAppTool', tool: 'loop' }, result: {} }
    const { tools } = mount(payload([loop]))
    const result = await tools.call('loop')
    expect(result.isError).toBe(true)
    expect(text(result)).toContain('depth limit')
  })

  it('hands a button its result as $result and a failure as $error', async () => {
    const view = {
      type: 'Column',
      children: [
        { type: 'Button', label: 'Good', onClick: { action: 'invokeAppTool', tool: 'increment', arguments: { amount: '{{ step }}' }, onSuccess: { action: 'setState', key: 'seen', value: '{{ $result.count }}' } } },
        { type: 'Button', label: 'Bad', onClick: { action: 'invokeAppTool', tool: 'increment', arguments: { amount: 0 }, onError: { action: 'setState', key: 'failure', value: '{{ $error }}' } } },
      ],
    }
    const { root, app } = mount(payload(counterTools(), { count: 0, step: 3 }, view))
    click(root, 'Good')
    await settle()
    expect(app.store.get('seen')).toBe(3)
    click(root, 'Bad')
    await settle()
    expect(String(app.store.get('failure'))).toContain('must be >= 1')
  })

  it('fails an invokeAppTool with no registry', async () => {
    const ctx = makeDispatchCtx({})
    expect(await dispatchActions({ action: 'invokeAppTool', tool: 'x' }, ctx)).toBe(false)
  })
})

describe('toolCall results and gateways', () => {
  it('sends the nested gateway call once even when the dispatcher reports a missing tool', async () => {
    const transport = mockTransport({ isError: true, content: [{ type: 'text', text: 'Unknown tool' }] })
    const ctx = makeDispatchCtx({ name: 'Ada' }, transport)
    const ok = await dispatchActions({
      action: 'toolCall',
      tool: 'execute',
      arguments: { tool_id: 'contacts/save', arguments: { name: '{{ name }}' } },
      onError: { action: 'setState', key: 'message', value: '{{ $error }}' },
    }, ctx)
    expect(ok).toBe(false)
    expect(transport.calls).toEqual([{ name: 'execute', args: { tool_id: 'contacts/save', arguments: { name: 'Ada' } } }])
    expect(String(ctx.store.get('message'))).toContain('Unknown tool')
  })

  it('forwards a whole argument object from one expression', async () => {
    const transport = mockTransport()
    const ctx = { ...makeDispatchCtx({}, transport), scope: { $event: { amount: 2, note_id: 'n1' } } }
    await dispatchActions({ action: 'toolCall', tool: 'save', arguments: '{{ $event }}' }, ctx)
    expect(transport.calls).toEqual([{ name: 'save', args: { amount: 2, note_id: 'n1' } }])
  })

  it('keeps snake_case keys inside argument data', async () => {
    const transport = mockTransport()
    await dispatchActions({ action: 'toolCall', tool: 'get', arguments: { user_id: 1, nested: { page_size: 2 } }, result_key: 'out' }, makeDispatchCtx({}, transport))
    expect(transport.calls[0]?.args).toEqual({ user_id: 1, nested: { page_size: 2 } })
  })

  it('gives onSuccess the structured content of an MCP result, unwrapped when asked', async () => {
    const ctx = makeDispatchCtx({}, mockTransport({ content: [{ type: 'text', text: '{}' }], structuredContent: { result: { n: 1 } } }))
    await dispatchActions({ action: 'toolCall', tool: 't', unwrapResult: true, resultKey: 'out', onSuccess: { action: 'setState', key: 'n', value: '{{ $result.n }}' } }, ctx)
    expect(ctx.store.get('out')).toEqual({ n: 1 })
    expect(ctx.store.get('n')).toBe(1)
  })

  it('stops an action list at the first failure', async () => {
    const ctx = makeDispatchCtx({}, mockTransport({ isError: true, content: [{ type: 'text', text: 'no' }] }))
    expect(await dispatchActions([{ action: 'toolCall', tool: 't' }, { action: 'setState', key: 'after', value: true }], ctx)).toBe(false)
    expect(ctx.store.get('after')).toBeUndefined()
  })

  it('mounts the Python golden and serves its tools with the gateway', async () => {
    const transport = mockTransport({ structuredContent: {}, content: [] })
    const { root } = mount(golden(), transport)
    click(root, 'Save')
    await settle()
    expect(transport.calls).toEqual([{ name: 'execute', args: { tool_id: 'notes.save', arguments: { text: 'hi' } } }])
    expect(recordList(golden().tools)).toHaveLength(3)
  })
})
