import { describe, it, expect, afterEach } from 'bun:test'
import { app } from '../src/renderer/app'
import type { PrefabApp } from '../src/renderer/app'
import type { PrefabWireData } from '../src/renderer/index'
import { isRecord, optionalRecord } from '../src/core/guards'

const seen: Record<string, unknown>[] = []
const listeners: ((event: MessageEvent) => void)[] = []
let ui: PrefabApp | undefined

function listen(fn: (msg: Record<string, unknown>) => void): void {
  const handler = (event: MessageEvent): void => { if (isRecord(event.data)) fn(event.data) }
  listeners.push(handler)
  window.addEventListener('message', handler)
}

/** A same-window MCP Apps host: answers ui/initialize and records what the view sends. */
async function connect(): Promise<PrefabApp> {
  listen((msg) => {
    seen.push(msg)
    if (msg.method === 'ui/initialize' && msg.id != null) {
      window.postMessage({ jsonrpc: '2.0', id: msg.id, result: { protocolVersion: '2026-01-26', hostInfo: { name: 'Host' }, hostCapabilities: { serverTools: {} }, hostContext: {} } }, '*')
    }
  })
  ui = await app({ mode: 'bridge', hostOrigin: '*' })
  return ui
}

/** Send a host → app request and resolve with the app's response envelope. */
function request(id: string, method: string, params: Record<string, unknown> = {}): Promise<Record<string, unknown>> {
  return new Promise((resolve) => {
    listen((msg) => { if (msg.id === id && !('method' in msg)) resolve(msg) })
    window.postMessage({ jsonrpc: '2.0', id, method, params }, '*')
  })
}

async function settle(ms = 20): Promise<void> {
  await new Promise(resolve => setTimeout(resolve, ms))
}

const COUNTER: PrefabWireData = {
  $prefab: { version: '0.3' },
  view: { type: 'Text', content: '{{ count }}' },
  state: { count: 0 },
  tools: [
    {
      name: 'increment',
      description: 'Add to the counter',
      inputSchema: { type: 'object', properties: { amount: { type: 'integer' } }, required: ['amount'], additionalProperties: false },
      actions: { action: 'setState', key: 'count', value: '{{ count + $event.amount }}' },
      result: { count: '{{ count }}' },
    },
    {
      name: 'slow',
      inputSchema: { type: 'object' },
      actions: { action: 'toolCall', tool: 'server_slow' },
      result: {},
    },
  ],
}

afterEach(() => {
  ui?.destroy()
  ui = undefined
  for (const handler of listeners.splice(0)) window.removeEventListener('message', handler)
  seen.length = 0
  document.body.innerHTML = ''
})

describe('app-provided tools over the MCP Apps bridge', () => {
  it('declares the tools capability in ui/initialize, before any payload arrives', async () => {
    await connect()
    const init = seen.find(msg => msg.method === 'ui/initialize')
    expect(optionalRecord(optionalRecord(init?.params)?.appCapabilities)?.tools).toEqual({ listChanged: true })
    expect(await request('h-list-empty', 'tools/list')).toMatchObject({ result: { tools: [] } })
  })

  it('lists and calls the mounted view tools, and announces list changes', async () => {
    const view = await connect()
    const root = document.createElement('div')
    document.body.appendChild(root)
    const mounted = view.mount(root, COUNTER, { themeToggle: false })
    await settle()
    expect(seen.some(msg => msg.method === 'notifications/tools/list_changed')).toBe(true)

    const listed = await request('h-list', 'tools/list')
    expect(listed).toEqual({
      jsonrpc: '2.0',
      id: 'h-list',
      result: {
        tools: [
          { name: 'increment', description: 'Add to the counter', inputSchema: { type: 'object', properties: { amount: { type: 'integer' } }, required: ['amount'], additionalProperties: false } },
          { name: 'slow', inputSchema: { type: 'object' } },
        ],
      },
    })

    const called = await request('h-call', 'tools/call', { name: 'increment', arguments: { amount: 3 } })
    expect(called.result).toEqual({ content: [{ type: 'text', text: '{"count":3}' }], structuredContent: { count: 3 } })
    expect(mounted.store.get('count')).toBe(3)

    const invalid = await request('h-bad', 'tools/call', { name: 'increment', arguments: { amount: 'x' } })
    expect(optionalRecord(invalid.result)?.isError).toBe(true)
  })

  it('aborts a call the host cancels with notifications/cancelled', async () => {
    const view = await connect()
    const root = document.createElement('div')
    document.body.appendChild(root)
    view.mount(root, COUNTER, { themeToggle: false })
    const answer = request('h-slow', 'tools/call', { name: 'slow', arguments: {} })
    await settle()
    expect(seen.some(msg => msg.method === 'tools/call' && optionalRecord(msg.params)?.name === 'server_slow')).toBe(true)
    window.postMessage({ jsonrpc: '2.0', method: 'notifications/cancelled', params: { requestId: 'h-slow' } }, '*')
    const response = await answer
    expect(optionalRecord(response.result)?.isError).toBe(true)
  })

  it('stops serving tools once the view is destroyed', async () => {
    const view = await connect()
    const root = document.createElement('div')
    document.body.appendChild(root)
    view.mount(root, COUNTER, { themeToggle: false }).destroy()
    expect(await request('h-after', 'tools/list')).toMatchObject({ result: { tools: [] } })
  })
})
