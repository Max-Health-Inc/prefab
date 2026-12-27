/**
 * Component render engine — takes JSON component trees and produces DOM.
 *
 * The engine uses a registry of render functions keyed by component type.
 * Each render function receives the JSON node and a render context,
 * and returns an HTMLElement (or DocumentFragment).
 */

import type { Store } from './state.js'
import type { EvalScope } from './rx.js'
import type { DispatchContext, McpTransport, ToastEvent, ActionJSON } from './actions.js'
import type { AppToolInvoker } from './tools/registry.js'
import { evaluateTemplate, isRxExpression } from './rx.js'
import { log } from '../core/logger.js'
import { dispatchActions, fireAndForget, isCallbackKey } from './actions.js'
import { toCamelCase } from '../core/component.js'
import { stringifyValue } from '../core/stringify.js'
import { isRecord, optionalString } from '../core/guards.js'
import { isActionValue, nodeList } from './node-guard.js'

// ── Key normalisation ────────────────────────────────────────────────────────

/** Props holding the app's own records, whose keys are data and stay as written. */
const RECORD_PROPS = new Set(['data', 'rows'])

/**
 * Recursively normalise object keys from snake_case to camelCase.
 * Accepts both formats so the renderer works with TS and Python output.
 * Keys starting with '$' or '_' and the records under `data` and `rows` are left unchanged. Actions (`onClick`, ...) pass
 * through as written: the dispatcher normalises their own keys, not their data.
 */
export function normalizeNode(node: Record<string, unknown>): Record<string, unknown> {
  const result: Record<string, unknown> = {}
  for (const [k, v] of Object.entries(node)) {
    const key = k.startsWith('$') || k.startsWith('_') ? k : toCamelCase(k)
    if (isCallbackKey(key) || RECORD_PROPS.has(key)) {
      result[key] = v
    } else if (Array.isArray(v)) {
      result[key] = v.map((item: unknown) =>
        isRecord(item) ? normalizeNode(item) : item,
      )
    } else if (isRecord(v)) {
      result[key] = normalizeNode(v)
    } else {
      result[key] = v
    }
  }
  return result
}

function normalizeComponent(node: ComponentNode): ComponentNode {
  const { id, cssClass, onMount, children, ...props } = normalizeNode(node)
  const n: ComponentNode = { ...props, type: node.type }
  if (typeof id === 'string') n.id = id
  if (typeof cssClass === 'string') n.cssClass = cssClass
  if (isActionValue(onMount)) n.onMount = onMount
  if (Array.isArray(children)) n.children = nodeList(children)
  return n
}

// ── Types ────────────────────────────────────────────────────────────────────

export interface ComponentNode {
  type: string
  id?: string
  cssClass?: string
  onMount?: ActionJSON | ActionJSON[]
  children?: ComponentNode[]
  [key: string]: unknown
}

export interface RenderContext {
  store: Store
  scope: EvalScope
  transport?: McpTransport
  rerender: () => void
  onToast?: (toast: ToastEvent) => void
  /** Replace the current view with a new prefab wire payload (server-rendered pattern). */
  remount?: (data: Record<string, unknown>) => void
  defs?: Record<string, ComponentNode>
  templates?: Record<string, ComponentNode[]>
  slots?: Record<string, ComponentNode[]>
  destroyRegistry?: DestroyRegistry
  /** The app tools of this view, for `invokeAppTool`. */
  appTools?: AppToolInvoker
}

/** Result of a render function that includes a cleanup callback. */
export interface RenderResult {
  element: HTMLElement | DocumentFragment
  destroy: () => void
}

export type RenderFnReturn = HTMLElement | DocumentFragment | RenderResult

export type RenderFn = (node: ComponentNode, ctx: RenderContext) => RenderFnReturn

// ── Destroy registry ─────────────────────────────────────────────────────────

/** Tracks destroy callbacks for mounted components within a render cycle. */
export class DestroyRegistry {
  private callbacks: (() => void)[] = []

  /** Register a destroy callback. */
  track(cb: () => void): void {
    this.callbacks.push(cb)
  }

  /** Call all registered destroy callbacks and clear the list. */
  flush(): void {
    for (const cb of this.callbacks) {
      try { cb() } catch (e) { log.warn('destroy callback error:', e) }
    }
    this.callbacks = []
  }

  /** Number of registered callbacks (for testing). */
  get size(): number {
    return this.callbacks.length
  }
}

// ── Registry ─────────────────────────────────────────────────────────────────

/** Type guard: does the render function return include a destroy callback? */
function isRenderResult(value: RenderFnReturn): value is RenderResult {
  return typeof value === 'object' && 'element' in value
}

const registry = new Map<string, RenderFn>()

/** Register a render function for a component type */
export function registerComponent(type: string, fn: RenderFn): void {
  if (registry.has(type)) {
    log.warn(`overriding existing renderer for "${type}"`)
  }
  registry.set(type, fn)
}

/**
 * Every component type the renderer can currently render.
 *
 * The registry is the authority on this. Anything that restates the set (the
 * wire-format validator's strict mode, docs, tooling) can be checked against
 * this instead of being maintained in parallel and drifting.
 */
export function registeredComponentTypes(): string[] {
  return [...registry.keys()].sort()
}

/**
 * The types `registerAllComponents()` contributed, as opposed to everything the
 * registry currently holds.
 *
 * The registry is a process-wide singleton and `registerComponent` is public, so
 * anything running in the same process can add to it. That is fine for the
 * renderer and wrong for the two consumers that mean "the components this
 * package ships": the `component-types.ts` generator, and the test asserting the
 * generated file is in sync with it. Reading the whole registry made both
 * depend on whether some other module had registered a component first, which is
 * load order — a test file registering `MyWidget` inside a test body made the
 * sync check fail or pass depending on which file the runner reached first.
 */
const builtins = new Set<string>()

/** Record the built-in set. Called once by `registerAllComponents()`. */
export function setBuiltinComponentTypes(types: Iterable<string>): void {
  builtins.clear()
  for (const t of types) builtins.add(t)
}

/** Every component type this package ships a renderer for. */
export function builtinComponentTypes(): string[] {
  return [...builtins].sort()
}

/** Get a render function (or fallback) */
export function getRenderer(type: string): RenderFn | undefined {
  return registry.get(type)
}

// ── Core render ──────────────────────────────────────────────────────────────

/**
 * Render a component node to DOM.
 * Looks up the renderer by type; falls back to a generic div.
 */
export function renderNode(node: ComponentNode, ctx: RenderContext): HTMLElement | DocumentFragment {
  // Normalise keys (snake_case → camelCase) so renderer works with both formats
  const n = normalizeComponent(node)

  // Resolve defs: if node.type matches a def, substitute
  if (ctx.defs?.[n.type]) {
    const defNode = { ...ctx.defs[n.type], ...n, type: ctx.defs[n.type].type }
    return renderNode(defNode, ctx)
  }

  const renderFn = registry.get(n.type)
  let el: HTMLElement | DocumentFragment

  if (renderFn) {
    const result = renderFn(n, ctx)
    if (isRenderResult(result)) {
      el = result.element
      ctx.destroyRegistry?.track(result.destroy)
    } else {
      el = result
    }
  } else {
    // Fallback: generic div with data-type
    el = document.createElement('div')
    ;(el).setAttribute('data-prefab-type', n.type)
    if (n.children) {
      for (const child of n.children) {
        el.appendChild(renderNode(child, ctx))
      }
    }
  }

  // Apply common props
  if (el instanceof HTMLElement) {
    const target = semanticTarget(n.type, el)
    if (n.id) target.id = n.id
    applyAccessibleName(target, n, ctx)
    if (n.cssClass) {
      const cls = resolveStr(n.cssClass, ctx)
      if (cls) el.className = (el.className ? el.className + ' ' : '') + cls
    }
    if (n.onClick != null) {
      el.addEventListener('click', () => {
        if (el.getAttribute('aria-disabled') === 'true') return
        fireAndForget(dispatchActions(n.onClick, makeDispatchCtx(ctx)), 'onClick')
      })
      if (el.tagName !== 'BUTTON' && el.tagName !== 'A') {
        el.setAttribute('role', 'button')
        el.setAttribute('tabindex', '0')
        el.addEventListener('keydown', (e) => {
          if ((e.key === 'Enter' || e.key === ' ') && el.getAttribute('aria-disabled') !== 'true') {
            e.preventDefault()
            fireAndForget(dispatchActions(n.onClick, makeDispatchCtx(ctx)), 'onClick')
          }
        })
      }
    }
  }

  // Run onMount actions
  if (n.onMount) {
    const onMount = n.onMount
    const dispCtx = makeDispatchCtx(ctx)
    queueMicrotask(() => fireAndForget(dispatchActions(onMount, dispCtx), 'onMount'))
  }

  return el
}

/**
 * Render all children of a node into a parent element.
 * Handles If/Elif/Else chains: only the first matching branch renders.
 */
export function renderChildren(node: ComponentNode, parent: HTMLElement, ctx: RenderContext): void {
  if (!node.children) return
  renderChildArray(node.children, parent, ctx)
}

/**
 * Render an array of child nodes into a parent, handling If/Elif/Else chains.
 * Exported so ForEach and other manual-loop renderers can use it.
 */
export function renderChildArray(
  children: ComponentNode[],
  parent: HTMLElement | DocumentFragment,
  ctx: RenderContext,
): void {
  let i = 0
  while (i < children.length) {
    const child = children[i]
    if (child.type === 'If') {
      i = renderConditionalChain(children, i, parent, ctx)
    } else if (child.type === 'Elif' || child.type === 'Else') {
      // Orphaned Elif/Else outside an If chain — skip silently
      i++
    } else {
      parent.appendChild(renderNode(child, ctx))
      i++
    }
  }
}

/**
 * Consume an If / Elif* / Else? chain starting at index `start`.
 * Returns the index of the first child AFTER the chain.
 */
function renderConditionalChain(
  children: ComponentNode[],
  start: number,
  parent: HTMLElement | DocumentFragment,
  ctx: RenderContext,
): number {
  let matched = false
  let i = start

  // Evaluate the If node
  const ifNode = children[i]
  if (evalCondition(optionalString(ifNode.condition) ?? '', ctx)) {
    renderBranchChildren(ifNode, parent, ctx)
    matched = true
  }
  i++

  // Consume consecutive Elif / Else siblings
  while (i < children.length) {
    const sibling = children[i]
    if (sibling.type === 'Elif') {
      if (!matched && evalCondition(optionalString(sibling.condition) ?? '', ctx)) {
        renderBranchChildren(sibling, parent, ctx)
        matched = true
      }
      i++
    } else if (sibling.type === 'Else') {
      if (!matched) {
        renderBranchChildren(sibling, parent, ctx)
      }
      i++
      break // Else always terminates the chain
    } else {
      break // Non-conditional sibling — chain ends
    }
  }

  return i
}

/** Evaluate a condition string to boolean (used by the chain handler). */
function evalCondition(condition: string, ctx: RenderContext): boolean {
  if (!condition) return false
  if (isRxExpression(condition)) {
    return Boolean(evaluateTemplate(condition, ctx.store, ctx.scope))
  }
  return Boolean(ctx.store.get(condition))
}

/** Render a branch node's children into the parent. */
function renderBranchChildren(
  node: ComponentNode,
  parent: HTMLElement | DocumentFragment,
  ctx: RenderContext,
): void {
  if (!node.children) return
  renderChildArray(node.children, parent, ctx)
}

// ── Helpers for renderers ────────────────────────────────────────────────────

/** Resolve a possibly-reactive string value */
export function resolveStr(value: unknown, ctx: RenderContext): string {
  if (isRxExpression(value)) {
    const result = evaluateTemplate(value, ctx.store, ctx.scope)
    return stringifyValue(result)
  }
  return stringifyValue(value)
}

/** Resolve a possibly-reactive value, keeping original type */
export function resolveValue(value: unknown, ctx: RenderContext): unknown {
  if (isRxExpression(value)) {
    return evaluateTemplate(value, ctx.store, ctx.scope)
  }
  return value
}

/** Resolve a boolean prop that may be a literal or an expression such as `{{ locked }}`. */
export function resolveFlag(value: unknown, ctx: RenderContext): boolean {
  const resolved = resolveValue(value, ctx)
  return typeof resolved === 'string' ? resolved === 'true' : Boolean(resolved)
}

/** Components whose `id` and accessible name belong on the native control they wrap. */
export const FORM_CONTROL_TYPES: ReadonlySet<string> = new Set([
  'Input', 'Textarea', 'Checkbox', 'Switch', 'Radio', 'Select', 'Combobox', 'Slider', 'DatePicker', 'Calendar',
])

export const NATIVE_CONTROLS = 'input, select, textarea'

function semanticTarget(type: string, element: HTMLElement): HTMLElement {
  if (!FORM_CONTROL_TYPES.has(type) || element.matches(NATIVE_CONTROLS)) return element
  return element.querySelector<HTMLElement>(NATIVE_CONTROLS) ?? element
}

function applyAccessibleName(target: HTMLElement, node: ComponentNode, ctx: RenderContext): void {
  if (node.ariaLabel != null) target.setAttribute('aria-label', resolveStr(node.ariaLabel, ctx))
  const labelledBy = node.ariaLabelledBy ?? node.ariaLabelledby
  if (labelledBy != null) target.setAttribute('aria-labelledby', resolveStr(labelledBy, ctx))
}

/** Create a DispatchContext from RenderContext */
export function makeDispatchCtx(ctx: RenderContext): DispatchContext {
  return {
    store: ctx.store,
    transport: ctx.transport,
    scope: ctx.scope,
    rerender: ctx.rerender,
    onToast: ctx.onToast,
    remount: ctx.remount,
    appTools: ctx.appTools,
  }
}

/** Create an element with a CSS class */
export function el(tag: string, className?: string): HTMLElement {
  const e = document.createElement(tag)
  if (className) e.className = className
  return e
}

/** Set text content on an element */
export function text(element: HTMLElement, content: string): HTMLElement {
  element.textContent = content
  return element
}
