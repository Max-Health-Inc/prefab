import type { ActionJSON, DispatchContext } from './actions.js'
import { evaluateNested } from './rx.js'
import { log } from '../core/logger.js'
import { isRecord, optionalNumber, optionalRecord, optionalString } from '../core/guards.js'

/** Floor for any timer the renderer runs, intervals and subscription polling alike. */
export const MIN_INTERVAL_MS = 100

/** How a subscription hands its data and failures back to the dispatcher. */
export interface SubscriptionHooks {
  onData(data: unknown, stateKey: string): void
  onError(err: unknown): void
}

/** Active subscription cleanups keyed by resource URI. */
const activeSubscriptions = new Map<string, () => void>()
const MAX_SUBSCRIPTIONS = 50
const DEFAULT_FALLBACK_INTERVAL = 2000

export function handleSubscribe(action: ActionJSON, ctx: DispatchContext, hooks: SubscriptionHooks): void {
  const uri = optionalString(action.uri)
  const targetKey = optionalString(action.stateKey)

  if (!uri || !targetKey) {
    log.warn('subscribe: missing uri or stateKey')
    return
  }

  // Prevent duplicate subscriptions to the same URI
  if (activeSubscriptions.has(uri)) {
    return
  }

  if (activeSubscriptions.size >= MAX_SUBSCRIPTIONS) {
    log.warn('Max subscriptions reached, ignoring new subscribe')
    return
  }

  const onDataCallback = (data: unknown): void => { hooks.onData(data, targetKey) }

  // Push path: transport supports native subscriptions and the action allows it
  if (action.push !== false && ctx.transport?.subscribe && ctx.transport.capabilities?.subscriptions) {
    const unsubscribe = ctx.transport.subscribe(uri, onDataCallback, (err: unknown) => {
      if (activeSubscriptions.get(uri) === unsubscribe) activeSubscriptions.delete(uri)
      hooks.onError(err)
    })
    activeSubscriptions.set(uri, unsubscribe)
    return
  }

  // Fallback path: poll via SetInterval + CallTool
  const fallbackTool = optionalString(action.fallbackTool)
  const fallbackInterval = optionalNumber(action.fallbackInterval) ?? DEFAULT_FALLBACK_INTERVAL

  if (!fallbackTool) {
    log.warn('subscribe: host lacks subscriptions and no fallbackTool specified')
    return
  }

  if (!ctx.transport) {
    log.warn('No MCP transport configured for subscribe fallback')
    return
  }

  const rawFallbackArgs = optionalRecord(action.fallbackArgs) ?? {}
  const ms = Math.max(fallbackInterval, MIN_INTERVAL_MS)
  const transport = ctx.transport

  const id = globalThis.setInterval(() => {
    void (async () => {
      try {
        const resolvedArgs = evaluateNested(rawFallbackArgs, ctx.store, ctx.scope)
        if (!isRecord(resolvedArgs)) throw new Error('Tool arguments must resolve to an object')
        const result = await transport.callTool(fallbackTool, resolvedArgs)
        onDataCallback(result)
      } catch (err) {
        hooks.onError(err)
      }
    })()
  }, ms)

  activeSubscriptions.set(uri, () => globalThis.clearInterval(id))
}

export function handleUnsubscribe(action: ActionJSON): void {
  const uri = optionalString(action.uri)
  if (!uri) {
    log.warn('unsubscribe: missing uri')
    return
  }
  const cleanup = activeSubscriptions.get(uri)
  if (cleanup) {
    cleanup()
    activeSubscriptions.delete(uri)
  }
}

/** Clear all active subscriptions (called on destroy). */
export function clearAllSubscriptions(): void {
  for (const [uri, cleanup] of activeSubscriptions) {
    try {
      cleanup()
    } catch (err) {
      log.warn(`Error cleaning up subscription '${uri}':`, err)
    }
  }
  activeSubscriptions.clear()
}
