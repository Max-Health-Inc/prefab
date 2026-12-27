import { isRecord, recordList } from '../../core/guards.js'

type PrefabEnvelope = Record<string, unknown> & { $prefab: unknown }

export interface PrefabUpdateEnvelope extends PrefabEnvelope {
  update: Record<string, unknown> & { state: unknown }
}

function parseJsonText(text: string): unknown {
  try {
    const parsed: unknown = JSON.parse(text)
    return parsed
  } catch {
    return undefined
  }
}

function findPrefabEnvelope<T extends Record<string, unknown>>(
  result: unknown,
  match: (value: Record<string, unknown>) => value is T,
): T | null {
  if (!isRecord(result)) return null
  if (match(result)) return result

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

/** A prefab view (`{ $prefab, view }`) in a tool result, itself, its `structuredContent` or a JSON text block. */
export function extractPrefabPayload(result: unknown): Record<string, unknown> | null {
  return findPrefabEnvelope(result, isPrefabView)
}

/** A `display_update()` payload (`{ $prefab, update: { state } }`) in a tool result, found the same way. */
export function extractPrefabUpdate(result: unknown): PrefabUpdateEnvelope | null {
  return findPrefabEnvelope(result, isPrefabUpdate)
}
