/**
 * Action dispatcher — executes serialized actions at runtime.
 *
 * Client actions (setState, showToast, etc.) run locally.
 * MCP actions (toolCall, sendMessage) delegate to the transport layer.
 * A list of actions stops at the first one that fails.
 */

import type { Store } from './state.js'
import type { EvalScope } from './rx.js'
import { evaluateNested, evaluateTemplate, isRxExpression } from './rx.js'
import { toCamelCase } from '../core/component.js'
import { stringifyValue } from '../core/stringify.js'
import { log } from '../core/logger.js'
import { isRecord, optionalNumber, optionalRecord, optionalString, recordOrList, scalarStringRecord } from '../core/guards.js'
import { isDisplayMode, type DisplayMode } from '../core/display-mode.js'
import { extractPrefabPayload, extractPrefabUpdate, toolResultData } from './tools/result.js'
import { InactiveAppToolError, type AppToolInvoker } from './tools/registry.js'
import { downloadHostFile, readHostResource, type DownloadContent, type DownloadFileRequest } from './mcp/host-files.js'

/** Callback keys (`onSuccess`, `onClick`, ...) hold actions; every other value is data and keeps its keys. */
export function isCallbackKey(key: string): boolean {
  return /^on[A-Z]/.test(key)
}

/** Normalise action keys from snake_case to camelCase, in nested callback actions too. */
function normalizeAction(action: ActionJSON): ActionJSON {
  const result: ActionJSON = {}
  for (const [k, v] of Object.entries(action)) {
    const key = k.startsWith('$') ? k : toCamelCase(k)
    if (!isCallbackKey(key)) result[key] = v
    else if (Array.isArray(v)) result[key] = v.map((item: unknown) => isRecord(item) ? normalizeAction(item) : item)
    else result[key] = isRecord(v) ? normalizeAction(v) : v
  }
  return result
}

/** What the host adds to the model's context for its next turn (MCP Apps `ui/update-model-context`). */
export interface ModelContextUpdate {
  /** Text the model reads. */
  content?: { type: 'text'; text: string }[]
  /** Machine-readable data for the host. */
  structuredContent?: Record<string, unknown>
}

/** MCP transport interface — injected at mount time */
export interface McpTransport {
  callTool(name: string, args: Record<string, unknown>): Promise<unknown>
  sendMessage(message: string): Promise<void>
  /** Replace what this view has told the model, without starting a turn. */
  updateModelContext?(update: ModelContextUpdate): Promise<void>
  /** Subscribe to a resource URI for push updates; `onError` hears a refused subscription. Returns an unsubscribe function. */
  subscribe?(uri: string, onData: (data: unknown) => void, onError?: (error: unknown) => void): () => void
  /** Ask the host to show this view in another display mode. */
  requestDisplayMode?(mode: DisplayMode): void
  /** Read a server resource through the host (`resources/read`), resolving to its content blocks. */
  readResource?(uri: string): Promise<unknown[]>
  /** Ask the host to save files (`ui/download-file`); rejects when the host declines. */
  downloadFile?(contents: DownloadContent[]): Promise<void>
  /** Transport capabilities discovered during handshake. */
  readonly capabilities?: { subscriptions?: boolean; serverResources?: boolean; downloadFile?: boolean }
}

/** Toast event — emitted for showToast actions */
export interface ToastEvent {
  message: string
  description?: string
  variant?: string
  duration?: number
}

/** Cancellation and failure reporting for actions an app tool runs. */
export interface ActionExecution {
  signal?: AbortSignal
  /** A failing `onSuccess` fails its parent action; ordinary UI keeps the parent's outcome. */
  propagateCallbackFailures?: boolean
  reportError?: (message: string) => void
}

/** Action dispatcher context */
export interface DispatchContext {
  store: Store
  transport?: McpTransport
  scope?: EvalScope
  rerender: () => void
  onToast?: (toast: ToastEvent) => void
  /** Replace the current view with a new prefab wire payload (server-rendered pattern). */
  remount?: (data: Record<string, unknown>) => void
  /** The app tools of this view, for `invokeAppTool`. */
  appTools?: AppToolInvoker
  /** Callback nesting depth. */
  depth?: number
  execution?: ActionExecution
}

export type ActionJSON = Record<string, unknown>

const MAX_DEPTH = 10

/**
 * Dispatch one or more serialized actions from their raw wire value.
 * Resolves `false` as soon as one fails; the rest of the list does not run.
 */
export async function dispatchActions(
  actions: unknown,
  ctx: DispatchContext,
): Promise<boolean> {
  for (const action of recordOrList(actions)) {
    if (!await dispatchOne(action, ctx)) return false
  }
  return true
}

/**
 * Run a promise fire-and-forget, but route any rejection to the logger instead
 * of swallowing it. Use for event handlers (onClick, onMount, intervals) that
 * have no caller to await — a throwing action must not vanish silently.
 */
export function fireAndForget(promise: Promise<unknown>, label: string): void {
  void promise.catch((err: unknown) => log.error(`${label} failed:`, err))
}

function errorMessage(err: unknown): string {
  return err instanceof Error ? err.message : stringifyValue(err)
}

/** Whether this action runs for an invocation that was cancelled or whose view was replaced. */
function isInactive(ctx: DispatchContext): boolean {
  return ctx.execution?.signal?.aborted === true
}

function fail(ctx: DispatchContext, message: string): false {
  ctx.execution?.reportError?.(message)
  return false
}

/**
 * Report an async action failure and resolve `false`. If the author wired an
 * `onError`, run it and log at debug (traceable when debugging); otherwise
 * surface at warn so an unhandled failure is never fully silent.
 */
async function reportActionError(
  label: string,
  err: unknown,
  onError: unknown,
  ctx: DispatchContext,
): Promise<false> {
  if (err instanceof InactiveAppToolError || isInactive(ctx)) return fail(ctx, errorMessage(err))
  ctx.execution?.reportError?.(errorMessage(err))
  if (onError != null) {
    log.debug(`${label} failed:`, err)
    await runCallbacks(onError, ctx, { $error: err })
  } else {
    log.warn(`${label} failed:`, err)
  }
  return false
}

/** Run `onSuccess` with `$result`; its failure fails the action only for app tools. */
function succeed(action: ActionJSON, ctx: DispatchContext, result?: unknown): boolean | Promise<boolean> {
  if (action.onSuccess == null) return true
  return runCallbacks(action.onSuccess, ctx, result === undefined ? undefined : { $result: result })
    .then(ok => ok || ctx.execution?.propagateCallbackFailures !== true)
}

async function dispatchOne(raw: ActionJSON, ctx: DispatchContext): Promise<boolean> {
  if (isInactive(ctx)) return fail(ctx, new InactiveAppToolError().message)
  if ((ctx.depth ?? 0) > MAX_DEPTH) {
    log.warn('Action callback depth limit exceeded')
    return fail(ctx, 'Action callback depth limit exceeded')
  }
  const action = normalizeAction(raw)
  switch (optionalString(action.action)) {
    case 'setState':
      return handleSetState(action, ctx)
    case 'toggleState':
      handleToggleState(action, ctx); break
    case 'appendState':
      handleAppendState(action, ctx); break
    case 'popState':
      handlePopState(action, ctx); break
    case 'showToast':
      handleShowToast(action, ctx); break
    case 'closeOverlay':
      handleCloseOverlay(action, ctx); break
    case 'focus':
      handleFocus(action, ctx); break
    case 'openLink':
      handleOpenLink(action); break
    case 'setInterval':
      handleSetInterval(action, ctx); break
    case 'toolCall':
    case 'callTool':
      return handleToolCall(action, ctx)
    case 'invokeAppTool':
      return handleInvokeAppTool(action, ctx)
    case 'sendMessage':
      return handleSendMessage(action, ctx)
    case 'updateContext':
      handleUpdateContext(action, ctx); break
    case 'fetch':
      return handleFetch(action, ctx)
    case 'openFilePicker':
      handleOpenFilePicker(action, ctx); break
    case 'callHandler':
      return handleCallHandler(action, ctx)
    case 'requestDisplayMode':
      handleRequestDisplayMode(action, ctx); break
    case 'readResource':
      return runHostAction('readResource', action, ctx, () => readHostResource(ctx.transport, resolveStr(action.uri, ctx)))
    case 'downloadFile':
      return runHostAction('downloadFile', action, ctx, () => downloadHostFile(ctx.transport, downloadRequest(action, ctx)))
    case 'subscribe':
      handleSubscribe(action, ctx); break
    case 'unsubscribe':
      handleUnsubscribe(action); break
    default:
      log.warn(`Unknown action: ${stringifyValue(action.action)}`)
      return fail(ctx, `Unknown action: ${stringifyValue(action.action)}`)
  }
  return true
}

// ── Client Actions ───────────────────────────────────────────────────────────

function stateKey(action: ActionJSON, name: string): string | undefined {
  const key = optionalString(action.key)
  if (key === undefined) log.warn(`${name}: missing key`)
  return key
}

function handleSetState(action: ActionJSON, ctx: DispatchContext): boolean | Promise<boolean> {
  const key = stateKey(action, 'setState')
  if (key === undefined) return fail(ctx, 'setState: missing key')
  ctx.store.set(key, evaluateNested(action.value, ctx.store, ctx.scope))
  ctx.rerender()
  return succeed(action, ctx)
}

function handleToggleState(action: ActionJSON, ctx: DispatchContext): void {
  const key = stateKey(action, 'toggleState')
  if (key === undefined) return
  ctx.store.toggle(key)
  ctx.rerender()
}

function handleAppendState(action: ActionJSON, ctx: DispatchContext): void {
  const key = stateKey(action, 'appendState')
  if (key === undefined) return
  ctx.store.append(key, evaluateNested(action.value ?? action.item, ctx.store, ctx.scope), optionalNumber(action.index))
  ctx.rerender()
}

function handlePopState(action: ActionJSON, ctx: DispatchContext): void {
  const key = stateKey(action, 'popState')
  if (key === undefined) return
  const index = isRxExpression(action.index) ? evaluateTemplate(action.index, ctx.store, ctx.scope) : action.index
  if (typeof index !== 'number' && typeof index !== 'string') {
    log.warn('popState: missing index')
    return
  }
  ctx.store.pop(key, index)
  ctx.rerender()
}

function handleShowToast(action: ActionJSON, ctx: DispatchContext): void {
  ctx.onToast?.({
    message: resolveStr(action.message, ctx),
    description: action.description != null ? resolveStr(action.description, ctx) : undefined,
    variant: optionalString(action.variant),
    duration: optionalNumber(action.duration),
  })
}

function handleCloseOverlay(_action: ActionJSON, _ctx: DispatchContext): void {
  // Close any open dialog/popover — dispatched as custom event
  if (typeof document !== 'undefined') {
    document.dispatchEvent(new CustomEvent('prefab:close-overlay'))
  }
}

/** Focus the control with `targetId`; a missing, hidden or disabled one leaves focus where it is. */
function handleFocus(action: ActionJSON, ctx: DispatchContext): void {
  if (typeof document === 'undefined') return
  const id = resolveStr(action.targetId, ctx)
  const target = id ? document.getElementById(id) : null
  if (target instanceof HTMLElement && !target.closest(":disabled, [aria-disabled='true'], [inert], [hidden], [aria-hidden='true']")) {
    target.focus()
  }
}

function handleOpenLink(action: ActionJSON): void {
  if (typeof window !== 'undefined') {
    const url = optionalString(action.url)
    if (!url) {
      log.warn('openLink: missing url')
      return
    }
    if (!isSafeUrl(url)) {
      log.warn(`Blocked unsafe URL scheme: ${url}`)
      return
    }
    window.open(url, optionalString(action.target) ?? '_blank')
  }
}

/** Active interval IDs for cleanup. */
const activeIntervals = new Set<ReturnType<typeof setInterval>>()
const MAX_INTERVALS = 20
const MIN_INTERVAL_MS = 100

function handleSetInterval(action: ActionJSON, ctx: DispatchContext): void {
  const ms = Math.max(optionalNumber(action.intervalMs) ?? MIN_INTERVAL_MS, MIN_INTERVAL_MS)
  const onTick = recordOrList(action.onTick)
  if (typeof globalThis.setInterval !== 'function') return
  if (onTick.length === 0) {
    log.warn('setInterval: missing onTick')
    return
  }
  if (activeIntervals.size >= MAX_INTERVALS) {
    log.warn('Max intervals reached, ignoring new setInterval')
    return
  }
  const tickCtx: DispatchContext = { ...ctx, execution: ctx.execution && { signal: ctx.execution.signal } }
  const id = globalThis.setInterval(() => fireAndForget(dispatchActions(onTick, tickCtx), 'interval action'), ms)
  activeIntervals.add(id)
}

/** Clear all active intervals (called on destroy). */
export function clearAllIntervals(): void {
  for (const id of activeIntervals) globalThis.clearInterval(id)
  activeIntervals.clear()
}

// ── MCP Actions ──────────────────────────────────────────────────────────────

async function applyCallResult(action: ActionJSON, raw: unknown, ctx: DispatchContext, result: unknown = raw): Promise<boolean> {
  const resultKey = optionalString(action.resultKey)
  if (resultKey !== undefined) {
    ctx.store.set(resultKey, result)
  }

  // Server-rendered pattern: if the result contains a new prefab view, remount it
  const wireData = extractPrefabPayload(raw)
  if (wireData && ctx.remount) {
    ctx.remount(wireData)
  } else {
    // State delta pattern: if the result is a display_update(), merge state
    applyPrefabUpdate(raw, ctx)
    ctx.rerender()
  }

  return succeed(action, ctx, result)
}

async function callTransportTool(
  label: string,
  name: string | undefined,
  action: ActionJSON,
  ctx: DispatchContext,
): Promise<boolean> {
  try {
    if (!ctx.transport) throw new Error('Calling a server tool requires an MCP host connection')
    if (name === undefined) throw new Error(`${label}: missing tool name`)
    const args = evaluateNested(action.arguments ?? {}, ctx.store, ctx.scope)
    if (!isRecord(args)) throw new Error('Tool arguments must resolve to an object')
    const raw = await ctx.transport.callTool(name, args)
    if (isInactive(ctx)) return fail(ctx, new InactiveAppToolError().message)
    return await applyCallResult(action, raw, ctx, toolResultData(raw, action.unwrapResult === true))
  } catch (err) {
    return reportActionError(label, err, action.onError, ctx)
  }
}

function handleToolCall(action: ActionJSON, ctx: DispatchContext): Promise<boolean> {
  return callTransportTool('toolCall', optionalString(action.tool), action, ctx)
}

async function handleInvokeAppTool(action: ActionJSON, ctx: DispatchContext): Promise<boolean> {
  const name = optionalString(action.tool) ?? ''
  try {
    if (!ctx.appTools) throw new Error(`No app tool dispatcher for ${name}`)
    const args = evaluateNested(action.arguments ?? {}, ctx.store, ctx.scope)
    const result = await ctx.appTools.invoke(name, args, { signal: ctx.execution?.signal, depth: (ctx.depth ?? 0) + 1 })
    if (result.isError === true) throw new Error(result.content.map(block => block.text).join('\n') || 'Unknown error')
    return await succeed(action, ctx, result.structuredContent)
  } catch (err) {
    return reportActionError('invokeAppTool', err, action.onError, ctx)
  }
}

async function handleSendMessage(action: ActionJSON, ctx: DispatchContext): Promise<boolean> {
  if (!ctx.transport) {
    log.warn('No MCP transport configured for sendMessage')
    return fail(ctx, 'Sending a message requires an MCP host connection')
  }
  await ctx.transport.sendMessage(resolveStr(action.message, ctx))
  return true
}

function handleUpdateContext(action: ActionJSON, ctx: DispatchContext): void {
  const context = optionalRecord(action.context)
  if (context != null) {
    ctx.store.merge(context)
    ctx.rerender()
  }
}

async function handleFetch(action: ActionJSON, ctx: DispatchContext): Promise<boolean> {
  const url = resolveStr(action.url, ctx)
  if (!isSafeUrl(url)) {
    log.warn(`Blocked unsafe URL in fetch: ${url}`)
    return fail(ctx, `Blocked unsafe URL in fetch: ${url}`)
  }

  const method = optionalString(action.method) ?? 'GET'
  const headers = scalarStringRecord(action.headers)
  const body = action.body !== undefined ? JSON.stringify(action.body) : undefined

  try {
    const resp = await globalThis.fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json', ...headers },
      ...(body && { body }),
    })
    const result: unknown = await resp.json().catch(() => resp.text())
    if (isInactive(ctx)) return fail(ctx, new InactiveAppToolError().message)
    return await applyCallResult(action, result, ctx)
  } catch (err) {
    return reportActionError('fetch', err, action.onError, ctx)
  }
}

function handleOpenFilePicker(action: ActionJSON, ctx: DispatchContext): void {
  if (typeof document === 'undefined') return

  const input = document.createElement('input')
  input.type = 'file'
  const accept = optionalString(action.accept)
  if (accept !== undefined) input.accept = accept
  if (action.multiple === true) input.multiple = true

  input.addEventListener('change', () => {
    const files = Array.from(input.files ?? [])
    const resultKey = optionalString(action.resultKey)
    if (resultKey !== undefined) {
      ctx.store.set(resultKey, files)
    }
    ctx.rerender()
    void runCallbacks(action.onSuccess, ctx, { $result: files })
  })
  input.click()
}

function handleCallHandler(action: ActionJSON, ctx: DispatchContext): Promise<boolean> {
  const handler = optionalString(action.handler)
  if (!ctx.transport) log.warn(`No transport configured for callHandler: ${handler ?? ''}`)
  return callTransportTool('callHandler', handler, action, ctx)
}

function handleRequestDisplayMode(action: ActionJSON, ctx: DispatchContext): void {
  const mode = action.mode
  if (!isDisplayMode(mode)) {
    log.warn(`requestDisplayMode: unknown mode ${stringifyValue(mode)}`)
    return
  }
  ctx.transport?.requestDisplayMode?.(mode)
  if (typeof document !== 'undefined') {
    document.dispatchEvent(new CustomEvent('prefab:request-display-mode', { detail: { mode } }))
  }
}

async function runHostAction(label: string, action: ActionJSON, ctx: DispatchContext, run: () => Promise<unknown>): Promise<boolean> {
  try {
    const result = await run()
    if (isInactive(ctx)) return fail(ctx, new InactiveAppToolError().message)
    const resultKey = optionalString(action.resultKey)
    if (resultKey !== undefined) {
      ctx.store.set(resultKey, result)
      ctx.rerender()
    }
    return await succeed(action, ctx, result)
  } catch (err) {
    return reportActionError(label, err, action.onError, ctx)
  }
}

function optionalResolved(value: unknown, ctx: DispatchContext): string | undefined {
  return value == null ? undefined : resolveStr(value, ctx)
}

function downloadRequest(action: ActionJSON, ctx: DispatchContext): DownloadFileRequest {
  const mimeType = optionalResolved(action.mimeType, ctx)
  const data = optionalResolved(action.data, ctx)
  const url = optionalResolved(action.url, ctx)
  return {
    filename: resolveStr(action.filename, ctx),
    ...(mimeType !== undefined && { mimeType }),
    ...(data !== undefined && { data }),
    ...(url !== undefined && { url }),
  }
}

// ── Subscriptions ────────────────────────────────────────────────────────────

/** Active subscription cleanups keyed by resource URI. */
const activeSubscriptions = new Map<string, () => void>()
const MAX_SUBSCRIPTIONS = 50
const DEFAULT_FALLBACK_INTERVAL = 2000

function handleSubscribe(action: ActionJSON, ctx: DispatchContext): void {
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

  const onDataCallback = (data: unknown): void => {
    // Full view replacement: $prefab + view
    const wireData = extractPrefabPayload(data)
    if (wireData && ctx.remount) {
      ctx.remount(wireData)
    } else {
      // State delta: $prefab + update.state — skip raw store.set when delta was merged
      const merged = applyPrefabUpdate(data, ctx)
      if (!merged) ctx.store.set(targetKey, data)
      ctx.rerender()
    }
    void runCallbacks(action.onData, ctx, { $data: data })
  }

  // Push path: transport supports native subscriptions and the action allows it
  if (action.push !== false && ctx.transport?.subscribe && ctx.transport.capabilities?.subscriptions) {
    const unsubscribe = ctx.transport.subscribe(uri, onDataCallback, (err: unknown) => {
      if (activeSubscriptions.get(uri) === unsubscribe) activeSubscriptions.delete(uri)
      void reportActionError('subscribe', err, action.onError, ctx)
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
        void reportActionError('subscribe', err, action.onError, ctx)
      }
    })()
  }, ms)

  activeSubscriptions.set(uri, () => globalThis.clearInterval(id))
}

function handleUnsubscribe(action: ActionJSON): void {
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

// ── Helpers ──────────────────────────────────────────────────────────────────

/** If a result contains a display_update() payload, merge its state into the store and fire actions. Returns true if a state delta was applied. */
function applyPrefabUpdate(result: unknown, ctx: DispatchContext): boolean {
  const updateData = extractPrefabUpdate(result)
  if (!updateData) return false
  const state = optionalRecord(updateData.update.state)
  if (state) ctx.store.merge(state)
  if (updateData.update.actions != null) {
    fireAndForget(dispatchActions(updateData.update.actions, ctx), 'update action')
  }
  return true
}

/** Blocked URL schemes that can execute code. */
const UNSAFE_SCHEME_RE = /^\s*(javascript|vbscript|data):/i

function isSafeUrl(url: string): boolean {
  return !UNSAFE_SCHEME_RE.test(url)
}

function resolveStr(val: unknown, ctx: DispatchContext): string {
  if (isRxExpression(val)) {
    const result = evaluateTemplate(val, ctx.store, ctx.scope)
    return stringifyValue(result)
  }
  return stringifyValue(val)
}

async function runCallbacks(
  callbacks: unknown,
  ctx: DispatchContext,
  extraScope?: EvalScope,
): Promise<boolean> {
  if (callbacks == null) return true
  const merged = { ...ctx.scope, ...extraScope }
  return dispatchActions(callbacks, { ...ctx, scope: merged, depth: (ctx.depth ?? 0) + 1 })
}
