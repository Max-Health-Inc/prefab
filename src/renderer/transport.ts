/**
 * Default MCP transport — sends tool calls via HTTP POST.
 */

import type { McpTransport } from './actions.js'
import { log } from '../core/logger.js'
import { optionalRecord, optionalString, recordList } from '../core/guards.js'

export interface McpTransportOptions {
  /** Base URL for the MCP endpoint. Defaults to window location origin. */
  baseUrl?: string
  /** Custom headers for MCP requests. */
  headers?: Record<string, string>
  /** Custom fetch function (for testing). */
  fetch?: typeof globalThis.fetch
}

/**
 * Create an HTTP-based MCP transport.
 *
 * Sends tool calls as POST to `{baseUrl}/mcp/tools/call` with the
 * standard MCP JSON-RPC format.
 */
export function createHttpTransport(opts?: McpTransportOptions): McpTransport {
  const baseUrl = opts?.baseUrl ?? (typeof window !== 'undefined' ? window.location.origin : '')
  const headers = { 'Content-Type': 'application/json', ...opts?.headers }
  const fetchFn = opts?.fetch ?? globalThis.fetch.bind(globalThis)

  return {
    async callTool(name: string, args: Record<string, unknown>): Promise<unknown> {
      const response = await fetchFn(`${baseUrl}/mcp/tools/call`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          jsonrpc: '2.0',
          method: 'tools/call',
          params: { name, arguments: args },
        }),
      })

      if (!response.ok) {
        throw new Error(`MCP tool call failed: ${response.status} ${response.statusText}`)
      }

      const body: unknown = await response.json()
      const result = optionalRecord(body)
      if (!result) return body
      const failed = Boolean(result.error)
      if (failed) throw new Error(optionalString(optionalRecord(result.error)?.message) ?? 'MCP tool call returned error')

      const content = recordList(optionalRecord(result.result)?.content ?? result.content)
      for (const block of content) {
        if (block.type === 'text' && typeof block.text === 'string') {
          try {
            const parsed: unknown = JSON.parse(block.text)
            return parsed
          } catch { /* not JSON — return raw text */ }
          return block.text
        }
      }
      return result.result ?? result
    },

    async sendMessage(message: string): Promise<void> {
      await fetchFn(`${baseUrl}/mcp/messages`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ message }),
      })
    },
  }
}

/** Transport for standalone rendering without MCP: tool calls fail, so `onError` runs. */
export function createNoopTransport(): McpTransport {
  return {
    callTool(name: string): Promise<unknown> {
      return Promise.reject(new Error(`Calling a server tool requires an MCP host connection (${name})`))
    },
    sendMessage(message: string): Promise<void> {
      log.warn(`No MCP transport: sendMessage ignored`, message)
      return Promise.resolve()
    },
  }
}
