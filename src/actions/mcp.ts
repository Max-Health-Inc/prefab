/**
 * MCP transport actions — require server roundtrip via MCP protocol.
 */

import type { Action, ActionJSON } from './types.js'
import { serializeCallbacks } from './types.js'
import { serializeValue, type RxStr } from '../core/component.js'
import type { DisplayMode } from '../core/display-mode.js'
import { applyResolvedTool, getToolResolver, toolRefName, type ToolRef } from '../tool-resolver.js'

// ── CallTool ─────────────────────────────────────────────────────────────────

export interface CallToolOpts {
  arguments?: Record<string, unknown>
  resultKey?: string
  onSuccess?: Action | Action[]
  onError?: Action | Action[]
}

/**
 * Invoke an MCP tool from the UI.
 * Used in Form.onSubmit or Button.onClick to call backend tools.
 *
 * `tool` is a name or the registered function. A `toolResolver` passed to the
 * app's `toJSON()` resolves either, and can route the call through a
 * {@link ToolGateway} as one call to the gateway tool.
 */
export class CallTool implements Action {
  constructor(
    readonly tool: ToolRef,
    private readonly opts?: CallToolOpts,
  ) {}

  toJSON(): ActionJSON {
    const json: ActionJSON = { action: 'toolCall', tool: toolRefName(this.tool) }
    if (this.opts?.arguments) json.arguments = serializeValue(this.opts.arguments)
    const resolver = getToolResolver()
    if (resolver) applyResolvedTool(resolver(this.tool), json)
    if (this.opts?.resultKey) json.resultKey = this.opts.resultKey
    if (this.opts?.onSuccess) json.onSuccess = serializeCallbacks(this.opts.onSuccess)
    if (this.opts?.onError) json.onError = serializeCallbacks(this.opts.onError)
    return json
  }
}

// ── SendMessage ──────────────────────────────────────────────────────────────

export class SendMessage implements Action {
  constructor(readonly content: RxStr) {}

  toJSON(): ActionJSON {
    return { action: 'sendMessage', content: serializeValue(this.content) }
  }
}

// ── UpdateContext ─────────────────────────────────────────────────────────────

export interface UpdateContextOpts {
  /** Text the model reads on its next turn. */
  content?: RxStr
  /** Data the host keeps in the model's context. */
  structuredContent?: Record<string, unknown>
}

/** Replace what this view has told the model, without starting a turn (MCP Apps `ui/update-model-context`). */
export class UpdateContext implements Action {
  constructor(readonly opts: UpdateContextOpts) {}

  toJSON(): ActionJSON {
    const json: ActionJSON = { action: 'updateContext' }
    if (this.opts.content !== undefined) json.content = serializeValue(this.opts.content)
    if (this.opts.structuredContent !== undefined) json.structuredContent = serializeValue(this.opts.structuredContent)
    return json
  }
}

// ── ReadResource / DownloadFile ──────────────────────────────────────────────

export interface HostActionOpts {
  /** State key that receives the result. */
  resultKey?: string
  onSuccess?: Action | Action[]
  onError?: Action | Action[]
}

function withCallbacks(json: ActionJSON, opts: HostActionOpts | undefined): ActionJSON {
  if (opts?.resultKey) json.resultKey = opts.resultKey
  if (opts?.onSuccess) json.onSuccess = serializeCallbacks(opts.onSuccess)
  if (opts?.onError) json.onError = serializeCallbacks(opts.onError)
  return json
}

/**
 * Read an MCP resource through the host. `$result` in `onSuccess` is the list of
 * text and blob content blocks. Needs a host that proxies server resources;
 * otherwise `onError` runs.
 */
export class ReadResource implements Action {
  constructor(
    readonly uri: RxStr,
    private readonly opts?: HostActionOpts,
  ) {}

  toJSON(): ActionJSON {
    return withCallbacks({ action: 'readResource', uri: serializeValue(this.uri) }, this.opts)
  }
}

export interface DownloadFileOpts extends HostActionOpts {
  /** Suggested filename without a directory. */
  filename: RxStr
  /** Media type of the file. */
  mimeType?: RxStr
  /** Base64 contents without a data URI prefix. Pass this or `url`. */
  data?: RxStr
  /** HTTPS link for the host to download. Pass this or `data`. */
  url?: RxStr
}

/** Ask the host to save a file from base64 data or an HTTPS link. A declined request runs `onError`. */
export class DownloadFile implements Action {
  constructor(private readonly opts: DownloadFileOpts) {
    if ((opts.data === undefined) === (opts.url === undefined)) throw new Error('Pass exactly one of data or url')
  }

  toJSON(): ActionJSON {
    const { filename, mimeType, data, url } = this.opts
    return withCallbacks({
      action: 'downloadFile',
      filename: serializeValue(filename),
      ...(mimeType !== undefined && { mimeType: serializeValue(mimeType) }),
      ...(data !== undefined && { data: serializeValue(data) }),
      ...(url !== undefined && { url: serializeValue(url) }),
    }, this.opts)
  }
}

// ── RequestDisplayMode ───────────────────────────────────────────────────────

export class RequestDisplayMode implements Action {
  constructor(readonly mode: DisplayMode) {}

  toJSON(): ActionJSON {
    return { action: 'requestDisplayMode', mode: this.mode }
  }
}
