/**
 * @happy-dom
 */

import { afterEach, beforeEach, describe, expect, it } from 'bun:test'
import { dispatchActions } from '../src/renderer/actions'
import type { McpTransport } from '../src/renderer/actions'
import type { DownloadContent } from '../src/renderer/mcp/host-files'
import { downloadContent } from '../src/renderer/mcp/host-files'
import { Bridge } from '../src/renderer/bridge'
import { withDeclaredDisplayModes } from '../src/renderer/host-context'
import { rendererHtml, registerViewerResource, type ResourceReadHandler } from '../src/mcp/resource'
import { DownloadFile, ReadResource, SetState } from '../src/index'
import { makeDispatchCtx, mockTransport } from './helpers/render'

function fileTransport(opts: {
  contents?: unknown[]
  decline?: boolean
  serverResources?: boolean
  downloadFile?: boolean
} = {}): McpTransport & { reads: string[]; saved: DownloadContent[][] } {
  const reads: string[] = []
  const saved: DownloadContent[][] = []
  return {
    ...mockTransport(),
    reads,
    saved,
    readResource: (uri: string) => {
      reads.push(uri)
      return Promise.resolve(opts.contents ?? [])
    },
    downloadFile: (contents: DownloadContent[]) => {
      saved.push(contents)
      return opts.decline ? Promise.reject(new Error('Download declined by host')) : Promise.resolve()
    },
    capabilities: { serverResources: opts.serverResources ?? true, downloadFile: opts.downloadFile ?? true },
  }
}

describe('readResource and downloadFile actions', () => {
  it('reads resource blocks and passes a blob to the host without losing its MIME type', async () => {
    const uri = 'report://sales/42'
    const contents = [{ uri, text: 'Summary' }, { uri, blob: 'YWJj', mimeType: 'application/pdf' }]
    const transport = fileTransport({ contents })
    const ctx = makeDispatchCtx({ id: '42' }, transport)
    await dispatchActions({
      action: 'readResource',
      uri: 'report://sales/{{ id }}',
      onSuccess: [
        { action: 'setState', key: 'blocks', value: '{{ $result }}' },
        { action: 'downloadFile', filename: 'Report {{ id }}.pdf', data: '{{ $result.1.blob }}', mimeType: '{{ $result.1.mimeType }}' },
      ],
    }, ctx)
    expect(transport.reads).toEqual([uri])
    expect(ctx.store.get('blocks')).toEqual(contents)
    expect(transport.saved).toEqual([[{
      type: 'resource',
      resource: { uri: 'file:///Report%2042.pdf', blob: 'YWJj', mimeType: 'application/pdf' },
    }]])
  })

  it('passes an HTTPS link once and runs onError if the user declines', async () => {
    const transport = fileTransport({ decline: true })
    const ctx = makeDispatchCtx({}, transport)
    await dispatchActions({
      action: 'downloadFile',
      filename: 'a.txt',
      url: 'https://example.com/a.txt',
      onError: { action: 'setState', key: 'message', value: '{{ $error.message }}' },
    }, ctx)
    expect(transport.saved).toEqual([[{ type: 'resource_link', name: 'a.txt', uri: 'https://example.com/a.txt' }]])
    expect(String(ctx.store.get('message'))).toMatch(/declined/)
  })

  it.each([
    { url: 'http://example.com' },
    { url: 'https://user:pw@example.com' },
    { url: 'https://example.com', data: 'YWJj' },
    { data: 'YWJj', filename: 'a/b' },
    { data: 'YWJj', filename: '..' },
    {},
  ])('rejects an invalid download %o', async (source) => {
    const transport = fileTransport()
    const ctx = makeDispatchCtx({}, transport)
    await dispatchActions({
      action: 'downloadFile',
      filename: 'a.txt',
      ...source,
      onError: { action: 'setState', key: 'failed', value: true },
    }, ctx)
    expect(transport.saved).toEqual([])
    expect(ctx.store.get('failed')).toBe(true)
  })

  it.each([
    { action: 'readResource', uri: 'doc://file' },
    { action: 'downloadFile', filename: 'a.txt', data: 'YWJj' },
  ])('reports missing host capabilities for $action', async (action) => {
    const ctx = makeDispatchCtx({}, fileTransport({ serverResources: false, downloadFile: false }))
    await dispatchActions({ ...action, onError: { action: 'setState', key: 'message', value: '{{ $error.message }}' } }, ctx)
    expect(String(ctx.store.get('message'))).toMatch(/host does not support/)
  })

  it('stores the contents under resultKey', async () => {
    const contents = [{ uri: 'doc://a', text: 'A' }]
    const ctx = makeDispatchCtx({}, fileTransport({ contents }))
    await dispatchActions({ action: 'readResource', uri: 'doc://a', resultKey: 'doc' }, ctx)
    expect(ctx.store.get('doc')).toEqual(contents)
    expect(ctx.rerendered).toBe(1)
  })

  it('names an octet stream when the mime type is omitted', () => {
    expect(downloadContent({ filename: 'x.bin', data: 'AA==' })).toEqual({
      type: 'resource',
      resource: { uri: 'file:///x.bin', mimeType: 'application/octet-stream', blob: 'AA==' },
    })
  })
})

describe('ReadResource and DownloadFile authoring', () => {
  it('serializes the upstream wire fields', () => {
    expect(new ReadResource('doc://{{ id }}', { onSuccess: new SetState('doc', '{{ $result }}') }).toJSON()).toEqual({
      action: 'readResource',
      uri: 'doc://{{ id }}',
      onSuccess: { action: 'setState', key: 'doc', value: '{{ $result }}' },
    })
    expect(new DownloadFile({ filename: 'r.pdf', mimeType: 'application/pdf', data: '{{ blob }}' }).toJSON()).toEqual({
      action: 'downloadFile',
      filename: 'r.pdf',
      mimeType: 'application/pdf',
      data: '{{ blob }}',
    })
  })

  it('requires exactly one of data and url', () => {
    expect(() => new DownloadFile({ filename: 'a' })).toThrow(/exactly one/)
    expect(() => new DownloadFile({ filename: 'a', data: 'x', url: 'https://e.x' })).toThrow(/exactly one/)
  })
})

describe('bridge file methods', () => {
  let bridge: Bridge
  let respond: ((event: MessageEvent) => void) | undefined

  beforeEach(() => { bridge = new Bridge('*') })
  afterEach(() => {
    if (respond) window.removeEventListener('message', respond)
    respond = undefined
    bridge.disconnect()
  })

  async function connect(hostCapabilities: Record<string, unknown>, answers: Record<string, unknown>): Promise<{ seen: Record<string, unknown>[] }> {
    const seen: Record<string, unknown>[] = []
    respond = (event: MessageEvent): void => {
      const msg = event.data
      if (msg?.jsonrpc !== '2.0' || msg.id == null || typeof msg.method !== 'string') return
      seen.push(msg)
      const result = msg.method === 'ui/initialize'
        ? { protocolVersion: '2026-01-26', hostInfo: { name: 'Host', version: '1' }, hostCapabilities, hostContext: {} }
        : answers[msg.method]
      if (result !== undefined) window.postMessage({ jsonrpc: '2.0', id: msg.id, result }, '*')
    }
    window.addEventListener('message', respond)
    bridge.connect()
    await bridge.initialize({ toolInput: true, displayModes: ['inline', 'fullscreen'] })
    return { seen }
  }

  it('reads resources and requests downloads over JSON-RPC when the host offers them', async () => {
    const contents = [{ uri: 'doc://a', text: 'A' }]
    const { seen } = await connect(
      { serverResources: {}, downloadFile: {} },
      { 'resources/read': { contents }, 'ui/download-file': {} },
    )
    const transport = bridge.createTransport()
    expect(transport.capabilities).toMatchObject({ serverResources: true, downloadFile: true })
    expect(await transport.readResource?.('doc://a')).toEqual(contents)
    const file = downloadContent({ filename: 'a.txt', data: 'YQ==' })
    await transport.downloadFile?.([file])
    expect(seen.find(m => m.method === 'resources/read')?.params).toEqual({ uri: 'doc://a' })
    expect(seen.find(m => m.method === 'ui/download-file')?.params).toEqual({ contents: [file] })
    expect(seen.find(m => m.method === 'ui/initialize')?.params).toMatchObject({
      appCapabilities: { availableDisplayModes: ['inline', 'fullscreen'] },
    })
  })

  it('treats an isError download result as declined and reports missing capabilities', async () => {
    await connect({}, { 'ui/download-file': { isError: true } })
    const transport = bridge.createTransport()
    expect(transport.capabilities).toMatchObject({ serverResources: false, downloadFile: false })
    let declined: unknown
    try {
      await transport.downloadFile?.([downloadContent({ filename: 'a', data: 'YQ==' })])
    } catch (err) {
      declined = err
    }
    expect(String(declined)).toMatch(/declined/)
  })
})

describe('startup display modes, title and icon', () => {
  const head = (html: string): string => html.split('<script', 1)[0] ?? ''

  it('keeps the default head unchanged', () => {
    const page = head(rendererHtml())
    expect(page.match(/<title>/g)).toHaveLength(1)
    expect(page).toContain('<title>Prefab</title>')
    expect(page).not.toContain('rel="icon"')
    expect(page).not.toContain('prefab-display-modes')
  })

  it('writes an escaped title, the icon and the de-duplicated modes', () => {
    const page = head(rendererHtml({
      displayModes: ['fullscreen', 'inline', 'fullscreen'],
      title: 'A & <B>',
      icon: 'data:image/svg+xml,%3Csvg%2F%3E',
    }))
    expect(page.match(/<title>/g)).toHaveLength(1)
    expect(page).toContain('<title>A &amp; &lt;B&gt;</title>')
    expect(page).toContain('<link rel="icon" href="data:image/svg+xml,%3Csvg%2F%3E">')
    expect(page).toContain('<meta name="prefab-display-modes" content="fullscreen,inline">')
  })

  it('keeps the default title next to an icon', () => {
    const page = head(rendererHtml({ icon: 'data:image/png;base64,AAAA' }))
    expect(page).toContain('<title>Prefab</title>')
    expect(page).toContain('rel="icon"')
  })

  it('rejects empty or unknown modes and non-image icons', () => {
    expect(() => rendererHtml({ displayModes: [] })).toThrow(/inline/)
    expect(() => rendererHtml({ displayModes: JSON.parse('["unknown"]') })).toThrow(/inline/)
    expect(() => rendererHtml({ icon: 'https://example.org/icon.png' })).toThrow(/image data URI/)
    expect(() => rendererHtml({ icon: 'data:image/,' })).toThrow(/image data URI/)
  })

  it('passes modes and icon through registerViewerResource', async () => {
    let handler: ResourceReadHandler | undefined
    registerViewerResource({ registerResource: (_n, _u, _c, h) => { handler = h } }, { displayModes: ['pip'], declareCapability: false })
    const read = await handler?.(new URL('ui://prefab/viewer'))
    expect(read?.contents[0]?.text).toContain('content="pip"')
  })

  it('announces the modes the page head declares, in their order', () => {
    const meta = document.createElement('meta')
    meta.name = 'prefab-display-modes'
    meta.content = 'fullscreen,inline,bogus'
    document.head.append(meta)
    try {
      expect(withDeclaredDisplayModes({ toolInput: true })).toEqual({ toolInput: true, displayModes: ['fullscreen', 'inline'] })
      expect(withDeclaredDisplayModes({ displayModes: ['pip'] })).toEqual({ displayModes: ['pip'] })
    } finally {
      meta.remove()
    }
    expect(withDeclaredDisplayModes({ toolInput: true })).toEqual({ toolInput: true })
  })
})
