/**
 * InvokeAppTool — run one of the app's own tools from the UI, through the same
 * queue the host's `tools/call` uses.
 */

import type { Action, ActionJSON } from './types.js'
import { serializeCallbacks } from './types.js'
import { serializeValue } from '../core/component.js'

/** A tool definition whose final name is known only at serialization (an `AppTool`). */
export interface AppToolName {
  resolveName(): string
}

export interface InvokeAppToolOpts {
  onSuccess?: Action | Action[]
  onError?: Action | Action[]
}

/**
 * Prefer `appTool.invoke({ amount: 1 })`, which keeps the definition's identity
 * until serialization. A string name serves JSON-authored interactions. The
 * tool must be in the app's `appTools`. `onSuccess` sees its result as `$result`.
 */
export class InvokeAppTool implements Action {
  constructor(
    readonly tool: string | AppToolName,
    readonly args: Record<string, unknown> = {},
    private readonly opts?: InvokeAppToolOpts,
  ) {}

  toJSON(): ActionJSON {
    const json: ActionJSON = {
      action: 'invokeAppTool',
      tool: typeof this.tool === 'string' ? this.tool : this.tool.resolveName(),
      arguments: serializeValue(this.args) ?? {},
    }
    if (this.opts?.onSuccess) json.onSuccess = serializeCallbacks(this.opts.onSuccess)
    if (this.opts?.onError) json.onError = serializeCallbacks(this.opts.onError)
    return json
  }
}
