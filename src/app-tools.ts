/**
 * AppTool — an operation a running view exposes to its MCP host and to its own
 * UI. The renderer lists it over `tools/list`, runs its actions against the
 * view's live state on `tools/call`, and returns its explicit `result`.
 *
 * Mirrors the Python package's `AppTool`, so both emit the same wire payload.
 */

import type { Action, ActionJSON } from './actions/types.js'
import { serializeCallbacks } from './actions/types.js'
import { InvokeAppTool, type AppToolName, type InvokeAppToolOpts } from './actions/app-tool.js'
import { serializeValue } from './core/component.js'
import { isRecord } from './core/guards.js'
import { applyResolvedTool, getToolResolver, type ResolvedTool, type ToolFunction } from './tool-resolver.js'

const TOOL_NAME = /^[a-zA-Z0-9_.-]{1,128}$/

/** Root keywords that relate parameters to each other; removing bound parameters could not keep them sound. */
const CROSS_PARAMETER_KEYWORDS = [
  '$ref', 'allOf', 'anyOf', 'oneOf', 'not', 'if', 'then', 'else', 'dependentRequired', 'dependentSchemas',
  'dependencies', 'minProperties', 'maxProperties', 'patternProperties', 'propertyNames',
]

export interface AppToolOptions {
  /** Tool name; overrides the resolver's `localName` for a registered function. */
  name?: string
  /** Description for the model; overrides the resolver's for a registered function. */
  description?: string
  /** JSON Schema of the arguments, an object schema. Taken from the resolver for a registered function. */
  inputSchema?: Record<string, unknown>
  /** Backend parameters filled from live state, hidden from and not overridable by callers. */
  bind?: Record<string, unknown>
  /** Browser-only actions, with the arguments as `$event`. Not allowed for a registered function. */
  actions?: Action | Action[]
  /** Actions applying a registered function's response, which they see as `$result`. */
  onSuccess?: Action | Action[]
  /** Actions handling a registered function's failure, which they see as `$error`. */
  onError?: Action | Action[]
  /** The explicit result object, evaluated after the actions finish. */
  result: Record<string, unknown>
}

/** An app tool on the wire, in the `tools` array of a `$prefab` payload. */
export interface AppToolJSON {
  name: string
  description?: string
  inputSchema: Record<string, unknown>
  bind?: Record<string, unknown>
  actions: ActionJSON | ActionJSON[]
  result: Record<string, unknown>
}

function checkName(name: string): string {
  if (!TOOL_NAME.test(name)) throw new Error(`Invalid app tool name ${JSON.stringify(name)}: use 1-128 of [a-zA-Z0-9_.-]`)
  return name
}

function objectSchema(schema: unknown): Record<string, unknown> {
  if (!isRecord(schema) || schema.type !== 'object') throw new Error('inputSchema must describe an object')
  return structuredClone(schema)
}

/** The schema callers see: bound parameters removed, and rejected even where extra properties are allowed. */
export function exposedSchema(schema: Record<string, unknown>, bind: Record<string, unknown>): Record<string, unknown> {
  const exposed = objectSchema(schema)
  const bound = Object.keys(bind)
  if (bound.length === 0) return exposed
  const unsupported = CROSS_PARAMETER_KEYWORDS.filter(key => key in exposed).sort()
  if (unsupported.length > 0) {
    throw new Error(`Cannot infer bound app tool inputs with top-level constraints ${JSON.stringify(unsupported)}; use a named AppTool with explicit schema/actions`)
  }
  const properties = isRecord(exposed.properties) ? exposed.properties : {}
  const unknown = bound.filter(key => !(key in properties)).sort()
  if (unknown.length > 0) throw new Error(`Unknown bound backend parameters: ${JSON.stringify(unknown)}`)
  exposed.properties = Object.fromEntries(Object.entries(properties).filter(([key]) => !bound.includes(key)))
  if (Array.isArray(exposed.required)) exposed.required = exposed.required.filter(key => typeof key !== 'string' || !bound.includes(key))
  if (exposed.additionalProperties !== false) exposed.not = { anyOf: bound.map(key => ({ required: [key] })) }
  return exposed
}

/**
 * Define an interaction both the model and the UI can invoke.
 *
 * With a name, the tool runs browser-only `actions`. With a registered function,
 * it compiles to one `toolCall` addressed by the `toolResolver` given to the
 * app's `toJSON()`, which also supplies its name and schema; the function itself
 * is never called. Actions run in order but are not transactional.
 *
 * @example
 * ```ts
 * const increment = new AppTool('increment', {
 *   actions: new SetState('count', '{{ count + 1 }}'),
 *   result: { count: STATE.count },
 * })
 * const app = new PrefabApp({
 *   view: Button('Increment', { onClick: increment.invoke() }),
 *   state: { count: 0 },
 *   appTools: [increment],
 * })
 * ```
 */
export class AppTool implements AppToolName {
  private readonly toolRef: ToolFunction | undefined
  private readonly opts: AppToolOptions

  constructor(tool: string | ToolFunction, opts: AppToolOptions) {
    if (!isRecord(opts.result)) throw new Error('AppTool requires a result object')
    if (opts.inputSchema !== undefined) objectSchema(opts.inputSchema)
    if (opts.name !== undefined) checkName(opts.name)
    if (typeof tool === 'string') {
      if (opts.name !== undefined) throw new Error('Supply a browser tool name only once')
      checkName(tool)
      if (opts.onSuccess !== undefined || opts.onError !== undefined) throw new Error('Put browser-only callbacks on the individual actions')
      this.opts = { ...opts, name: tool }
      this.toolRef = undefined
    } else {
      if (opts.actions !== undefined) throw new Error('Callable AppTool generates its own actions')
      this.opts = opts
      this.toolRef = tool
    }
  }

  /** The explicit name, or `undefined` while it awaits the resolver. */
  get name(): string | undefined {
    return this.opts.name
  }

  /** An action invoking this tool locally with `args`, which may hold reactive expressions. */
  invoke(args: Record<string, unknown> = {}, opts?: InvokeAppToolOpts): InvokeAppTool {
    return new InvokeAppTool(this, args, opts)
  }

  resolveName(): string {
    if (this.opts.name !== undefined) return this.opts.name
    return checkName(this.resolve().localName ?? missing('localName, or specify name'))
  }

  toJSON(): AppToolJSON {
    const bind = this.opts.bind ?? {}
    const json: AppToolJSON = this.toolRef ? this.callableJSON(bind) : {
      name: this.resolveName(),
      ...(this.opts.description !== undefined && { description: this.opts.description }),
      inputSchema: objectSchema(this.opts.inputSchema ?? { type: 'object', properties: {}, additionalProperties: false }),
      actions: this.opts.actions ? serializeCallbacks(this.opts.actions) : [],
      result: {},
    }
    if (Object.keys(bind).length > 0) json.bind = serializedRecord(bind)
    json.result = serializedRecord(this.opts.result)
    return json
  }

  private callableJSON(bind: Record<string, unknown>): AppToolJSON {
    const resolved = this.resolve()
    const description = this.opts.description ?? resolved.description
    const action: ActionJSON = { action: 'toolCall', arguments: '{{ $event }}' }
    applyResolvedTool(resolved, action)
    if (this.opts.onSuccess) action.onSuccess = serializeCallbacks(this.opts.onSuccess)
    if (this.opts.onError) action.onError = serializeCallbacks(this.opts.onError)
    return {
      name: this.resolveName(),
      ...(description !== undefined && { description }),
      inputSchema: exposedSchema(this.opts.inputSchema ?? resolved.inputSchema ?? missing('inputSchema, or specify inputSchema'), bind),
      actions: action,
      result: {},
    }
  }

  private resolve(): ResolvedTool {
    const resolver = getToolResolver()
    if (!this.toolRef || !resolver) throw new Error('Callable AppTool requires a toolResolver during serialization')
    return resolver(this.toolRef)
  }
}

function missing(what: string): never {
  throw new Error(`AppTool resolver must supply ${what}`)
}

function serializedRecord(value: Record<string, unknown>): Record<string, unknown> {
  const serialized = serializeValue(value)
  return isRecord(serialized) ? serialized : {}
}
