/**
 * Tool resolution at serialization: turning a tool reference into the address a
 * `toolCall` uses, optionally through a host-visible dispatcher tool.
 *
 * Mirrors the Python package's `ResolvedTool`, `ToolGateway` and
 * `to_json(tool_resolver=...)`, so both emit the same wire payload.
 */

import type { ActionJSON } from './actions/types.js'

/** A function a server registered as a tool. Serialization never calls it. */
export type ToolFunction = (...args: never[]) => unknown

/** What `CallTool` and `AppTool` accept as a tool: its name, or the registered function. */
export type ToolRef = string | ToolFunction

/** A host-visible tool that takes a backend tool id and that tool's arguments, and runs it. */
export class ToolGateway {
  readonly toolIdParam: string
  readonly argumentsParam: string

  constructor(readonly name: string, opts: { toolIdParam?: string; argumentsParam?: string } = {}) {
    this.toolIdParam = opts.toolIdParam ?? 'tool_id'
    this.argumentsParam = opts.argumentsParam ?? 'arguments'
    if (![name, this.toolIdParam, this.argumentsParam].every(part => part.trim() !== '')) {
      throw new Error('Gateway and parameter names cannot be empty')
    }
    if (this.toolIdParam === this.argumentsParam) throw new Error('Gateway parameter names must be distinct')
  }
}

/** A resolver's answer for one tool reference. */
export interface ResolvedTool {
  /** Backend address, including routing prefixes. */
  name: string
  /** Extract `result` from a `{ result }` envelope in the tool's structured output. */
  unwrapResult?: boolean
  /** Registered name before routing; names a callable-backed `AppTool`. */
  localName?: string
  /** Registered description, used by a callable-backed `AppTool`. */
  description?: string
  /** Registered JSON Schema for the arguments, used by a callable-backed `AppTool`. */
  inputSchema?: Record<string, unknown>
  /** Call this gateway once, with `name` as the tool id and the arguments nested beside it. */
  callVia?: ToolGateway
}

export type ToolResolver = (ref: ToolRef) => ResolvedTool

/** Options every `toJSON` of a `PrefabApp` accepts. */
export interface SerializeOptions {
  /** Resolves tool references for this serialization only. May run more than once per reference. */
  toolResolver?: ToolResolver
}

let activeResolver: ToolResolver | undefined

/** Run `serialize` with `resolver` active, restoring the previous one afterwards. */
export function withToolResolver<T>(resolver: ToolResolver | undefined, serialize: () => T): T {
  if (resolver === undefined) return serialize()
  const previous = activeResolver
  activeResolver = resolver
  try {
    return serialize()
  } finally {
    activeResolver = previous
  }
}

/** The resolver of the serialization in progress, if any. */
export function getToolResolver(): ToolResolver | undefined {
  return activeResolver
}

/** Point one `toolCall` action at a resolved tool: its address, or its gateway with the arguments nested. */
export function applyResolvedTool(resolved: ResolvedTool, action: ActionJSON): void {
  const gateway = resolved.callVia
  action.tool = gateway ? gateway.name : resolved.name
  if (gateway) {
    action.arguments = {
      [gateway.toolIdParam]: resolved.name,
      [gateway.argumentsParam]: action.arguments ?? {},
    }
  }
  if (resolved.unwrapResult === true) action.unwrapResult = true
}

/** The name a tool reference serializes to when no resolver is active. */
export function toolRefName(ref: ToolRef): string {
  return typeof ref === 'string' ? ref : ref.name
}
