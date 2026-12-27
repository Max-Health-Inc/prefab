/**
 * App-provided tools: the operations one mounted view exposes to its MCP host
 * (`tools/list`, `tools/call`) and to its own `invokeAppTool` actions.
 *
 * Host and human invocations share one ordered queue per registry. Replacing
 * or clearing the tool set aborts every pending invocation, so an old call can
 * never write into the view that replaced it.
 */

import { dispatchActions, type DispatchContext } from '../actions.js'
import { evaluateNested } from '../rx.js'
import { isRecord, optionalString } from '../../core/guards.js'
import { log } from '../../core/logger.js'
import { validateJsonSchema } from './json-schema.js'

/** A tool as `tools/list` describes it (the core MCP `Tool` shape). */
export interface ToolDefinition {
  name: string
  description?: string
  inputSchema: Record<string, unknown>
}

/** What a `tools/call` answers (the core MCP `CallToolResult` shape). */
export interface ToolCallResult {
  content: { type: 'text'; text: string }[]
  structuredContent?: Record<string, unknown>
  isError?: boolean
}

export interface AppToolCallOptions {
  /** Aborts the invocation, as a host `notifications/cancelled` does. */
  signal?: AbortSignal
  /** Action nesting depth of the caller; bounds recursive invocations. */
  depth?: number
}

/** Runs app tools for `invokeAppTool` actions. Rejects with {@link InactiveAppToolError} once the view is replaced. */
export interface AppToolInvoker {
  invoke(name: string, args: unknown, options?: AppToolCallOptions): Promise<ToolCallResult>
}

export class InactiveAppToolError extends Error {
  constructor() {
    super('App tool invocation is no longer active')
  }
}

interface ToolSpec extends ToolDefinition {
  bind: Record<string, unknown>
  actions: unknown
  result: Record<string, unknown>
}

const TOOL_NAME = /^[a-zA-Z0-9_.-]{1,128}$/
const MAX_DEPTH = 10

export function toolError(message: string): ToolCallResult {
  return { isError: true, content: [{ type: 'text', text: message }] }
}

function parseSpec(raw: unknown): ToolSpec {
  if (!isRecord(raw)) throw new Error('App tool must be an object')
  const name = optionalString(raw.name)
  if (name === undefined || !TOOL_NAME.test(name)) throw new Error(`Invalid app tool name: ${String(name)}`)
  const inputSchema = raw.inputSchema
  if (!isRecord(inputSchema) || inputSchema.type !== 'object') throw new Error(`App tool ${name}: inputSchema must describe an object`)
  if (!isRecord(raw.result)) throw new Error(`App tool ${name}: result must be an object`)
  const bind = raw.bind ?? {}
  if (!isRecord(bind)) throw new Error(`App tool ${name}: bind must be an object`)
  if (raw.description !== undefined && typeof raw.description !== 'string') throw new Error(`App tool ${name}: description must be a string`)
  return { name, description: raw.description, inputSchema, bind, actions: raw.actions ?? [], result: raw.result }
}

function abortable<T>(promise: Promise<T>, signal: AbortSignal): Promise<T> {
  if (signal.aborted) return Promise.reject(new InactiveAppToolError())
  return new Promise<T>((resolve, reject) => {
    const onAbort = (): void => { reject(new InactiveAppToolError()) }
    signal.addEventListener('abort', onAbort, { once: true })
    promise.then(resolve, reject).finally(() => { signal.removeEventListener('abort', onAbort) })
  })
}

export class AppToolRegistry implements AppToolInvoker {
  private specs = new Map<string, ToolSpec>()
  private queue: Promise<unknown> = Promise.resolve()
  private generation = new AbortController()
  private context: DispatchContext | undefined

  /** `onChange` hears every change to the tool set, for `notifications/tools/list_changed`. */
  constructor(private readonly onChange?: () => void) {}

  /** The current tools, as `tools/list` answers them. */
  list(): ToolDefinition[] {
    return [...this.specs.values()].map(({ name, description, inputSchema }) => (
      description === undefined ? { name, inputSchema } : { name, description, inputSchema }
    ))
  }

  /** Run a tool after every invocation queued before it, as `tools/call` does. Never rejects. */
  call(name: string, args: unknown = {}, options: AppToolCallOptions = {}): Promise<ToolCallResult> {
    const spec = this.specs.get(name)
    if (!spec) return Promise.resolve(toolError(`Unknown app tool: ${name}`))
    const input = structuredClone(args)
    const generation = this.generation.signal
    const run = this.queue.then(() => this.run(spec, input, options, generation))
    this.queue = run.catch(() => undefined)
    return run
  }

  invoke(name: string, args: unknown, options: AppToolCallOptions = {}): Promise<ToolCallResult> {
    const generation = this.generation.signal
    return this.call(name, args, options).then(result => {
      if (generation.aborted) throw new InactiveAppToolError()
      return result
    })
  }

  /** Install the tools of a newly mounted payload, dropping every earlier one. Invalid sets install nothing. */
  replace(raw: unknown, context: DispatchContext): void {
    this.reset()
    this.context = context
    try {
      const specs = new Map<string, ToolSpec>()
      for (const item of Array.isArray(raw) ? raw : []) {
        const spec = parseSpec(item)
        if (specs.has(spec.name)) throw new Error(`Duplicate app tool: ${spec.name}`)
        specs.set(spec.name, spec)
      }
      this.specs = specs
    } catch (err) {
      log.warn('Invalid app tools; tools cleared:', err)
    }
    this.onChange?.()
  }

  /** Drop every tool and abort pending invocations, as unmounting does. */
  clear(): void {
    this.reset()
    this.context = undefined
    this.onChange?.()
  }

  private reset(): void {
    this.generation.abort()
    this.generation = new AbortController()
    this.specs = new Map()
    this.queue = Promise.resolve()
  }

  private async run(spec: ToolSpec, rawArgs: unknown, options: AppToolCallOptions, generation: AbortSignal): Promise<ToolCallResult> {
    const context = this.context
    const controller = new AbortController()
    const abort = (): void => { controller.abort() }
    for (const signal of [generation, options.signal]) {
      if (signal?.aborted) abort()
      else signal?.addEventListener('abort', abort, { once: true })
    }
    let running = true
    try {
      if (controller.signal.aborted || !context) return toolError(new InactiveAppToolError().message)
      if ((options.depth ?? 0) > MAX_DEPTH) return toolError('Action callback depth limit exceeded')
      if (isRecord(rawArgs)) {
        const bound = Object.keys(spec.bind).find(key => Object.hasOwn(rawArgs, key))
        if (bound !== undefined) return toolError(`Bound argument cannot be overridden: ${bound}`)
      }
      const errors = validateJsonSchema(spec.inputSchema, rawArgs)
      if (errors.length > 0) return toolError(`Invalid arguments for ${spec.name}: ${errors.join('; ')}`)
      const bindings = evaluateNested(spec.bind, context.store)
      const args = structuredClone({ ...(isRecord(rawArgs) ? rawArgs : {}), ...(isRecord(bindings) ? bindings : {}) })
      const appTools: AppToolInvoker = {
        invoke: (name, input, invokeOptions = {}) => {
          if (!running) return this.invoke(name, input, invokeOptions)
          if (controller.signal.aborted) return Promise.reject(new InactiveAppToolError())
          const target = this.specs.get(name)
          if (!target) return Promise.resolve(toolError(`Unknown app tool: ${name}`))
          return this.run(target, structuredClone(input), invokeOptions, controller.signal)
        },
      }
      let failure: string | undefined
      const ok = await abortable(dispatchActions(spec.actions, {
        ...context,
        scope: { $event: args },
        appTools,
        depth: options.depth ?? 0,
        execution: {
          signal: controller.signal,
          propagateCallbackFailures: true,
          reportError: (message) => { failure ??= message },
        },
      }), controller.signal)
      if (!ok) return toolError(failure ?? `Action execution failed in app tool: ${spec.name}`)
      const text = JSON.stringify(evaluateNested(spec.result, context.store, { $event: args }))
      const structuredContent: unknown = JSON.parse(text)
      return { content: [{ type: 'text', text }], structuredContent: isRecord(structuredContent) ? structuredContent : {} }
    } catch (err) {
      return toolError(err instanceof Error ? err.message : String(err))
    } finally {
      running = false
      options.signal?.removeEventListener('abort', abort)
    }
  }
}
