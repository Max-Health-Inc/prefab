/** The one tool-result envelope every `display_*` helper returns. `resultType` (SEP-2322) is left to the SDK, which stamps it on encode. */

import type { McpDisplayResult, McpToolResult } from './types.js'
import { PREFAB_VIEW_META_KEY } from '../core/version.js'

export interface ToolResultOptions {
  /** Flag the result as failed (hosts render it as a tool error). */
  isError?: boolean
}

/**
 * Wrap a JSON payload as an MCP tool result: serialized into `content[0].text` and passed through as `structuredContent`.
 *
 * @example
 * ```ts
 * import { toolResult } from '@maxhealth.tech/prefab/mcp'
 *
 * // Returning pre-built wire JSON from your own tool handler:
 * return toolResult(wireJson)
 * ```
 */
export function toolResult<T>(payload: T, options?: ToolResultOptions): McpDisplayResult<T> {
  const result: McpDisplayResult<T> = {
    content: [{ type: 'text', text: JSON.stringify(payload) }],
    structuredContent: payload,
  }
  if (options?.isError) result.isError = true
  return result
}

/** What the model reads from a lean view result; at least one of the two is required. */
export type LeanResultOptions = ToolResultOptions &
  ({ summary: string; facts?: Record<string, unknown> } | { summary?: string; facts: Record<string, unknown> })

/**
 * A lean view result: `content` holds `summary` and the serialized `facts`, `structuredContent` holds `facts`, and the
 * view travels in `_meta`, which MCP Apps hosts hand to the iframe but keep out of model context.
 *
 * @example
 * ```ts
 * return leanResult(app.toJSON(), { summary: 'Board shown. White to move.', facts: { gameId, turn: 'w' } })
 * ```
 */
export function leanResult(wire: unknown, options: LeanResultOptions): McpToolResult<Record<string, unknown>> {
  const texts = [options.summary, options.facts && JSON.stringify(options.facts)].filter(text => text !== undefined)
  const result: McpToolResult<Record<string, unknown>> = {
    content: texts.map(text => ({ type: 'text', text })),
    _meta: { [PREFAB_VIEW_META_KEY]: wire },
  }
  if (options.facts) result.structuredContent = options.facts
  if (options.isError) result.isError = true
  return result
}
