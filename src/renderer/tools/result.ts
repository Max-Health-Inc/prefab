/**
 * Reading MCP tool results: the `$prefab` envelopes a result can carry, and the
 * data an action's `onSuccess` sees as `$result`.
 */

import { isRecord, optionalRecord, recordList } from '../../core/guards.js'
import { PREFAB_VIEW_META_KEY } from '../../core/version.js'

type PrefabEnvelope = Record<string, unknown> & { $prefab: unknown }

interface PrefabUpdateEnvelope extends PrefabEnvelope {
  update: Record<string, unknown> & { state: unknown }
}

/** A tool call that answered with `isError: true`; `message` joins its text content. */
export class ToolResultError extends Error {
  override readonly name = 'ToolResultError'
}

function parseJsonText(text: string): unknown {
  try {
    const parsed: unknown = JSON.parse(text)
    return parsed
  } catch {
    return undefined
  }
}

function contentText(result: Record<string, unknown>, separator: string): string {
  return recordList(result.content)
    .flatMap(block => block.type === 'text' && typeof block.text === 'string' && block.text !== '' ? [block.text] : [])
    .join(separator)
}

function isCallToolResult(value: Record<string, unknown>): boolean {
  return Array.isArray(value.content) || 'structuredContent' in value || typeof value.isError === 'boolean'
}

/**
 * The value `onSuccess` receives as `$result` for a raw tool result.
 *
 * An MCP `CallToolResult` yields its `structuredContent`, unwrapped from a
 * `{ result }` envelope when the action set `unwrapResult` or the server marked
 * it with `_meta.fastmcp.wrap_result`, and otherwise its text content parsed as
 * JSON when it is JSON. Anything else, such as an HTTP transport's already
 * parsed body, is returned as is. Throws {@link ToolResultError} for `isError`.
 */
export function toolResultData(raw: unknown, unwrapResult = false): unknown {
  if (!isRecord(raw) || !isCallToolResult(raw)) return raw
  if (raw.isError === true) throw new ToolResultError(contentText(raw, '\n') || 'Unknown error')
  const structured = raw.structuredContent
  if (structured != null) {
    const wrapped = unwrapResult || optionalRecord(optionalRecord(raw._meta)?.fastmcp)?.wrap_result === true
    return wrapped && isRecord(structured) && 'result' in structured ? structured.result : structured
  }
  const text = contentText(raw, '')
  if (text === '') return undefined
  return parseJsonText(text) ?? text
}

function findPrefabEnvelope<T extends Record<string, unknown>>(
  result: unknown,
  match: (value: Record<string, unknown>) => value is T,
): T | null {
  if (!isRecord(result)) return null
  if (match(result)) return result

  const meta = optionalRecord(result._meta)?.[PREFAB_VIEW_META_KEY]
  if (isRecord(meta) && match(meta)) return meta

  const sc = result.structuredContent
  if (isRecord(sc) && match(sc)) return sc

  for (const block of recordList(result.content)) {
    if (block.type !== 'text' || typeof block.text !== 'string') continue
    const parsed = parseJsonText(block.text)
    if (isRecord(parsed) && match(parsed)) return parsed
  }
  return null
}

function isPrefabView(value: Record<string, unknown>): value is PrefabEnvelope {
  return '$prefab' in value && 'view' in value
}

function isPrefabUpdate(value: Record<string, unknown>): value is PrefabUpdateEnvelope {
  return '$prefab' in value && isRecord(value.update) && 'state' in value.update
}

/**
 * Extract a prefab wire payload from a tool call result.
 *
 * Checks the result itself, the lean view in `_meta`, and `structuredContent` for a `$prefab` marker.
 * Also inspects MCP content arrays for JSON text blocks containing `$prefab`.
 */
export function extractPrefabPayload(result: unknown): Record<string, unknown> | null {
  return findPrefabEnvelope(result, isPrefabView)
}

/**
 * Extract a prefab state-update payload (`{ $prefab, update: { state } }`, the
 * shape produced by `display_update()`) from a tool call result.
 */
export function extractPrefabUpdate(result: unknown): PrefabUpdateEnvelope | null {
  return findPrefabEnvelope(result, isPrefabUpdate)
}
