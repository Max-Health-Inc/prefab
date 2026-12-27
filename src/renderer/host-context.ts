import { isRecord, optionalRecord, optionalString } from '../core/guards.js'
import { DISPLAY_MODES, DISPLAY_MODES_META, declaredDisplayModes, type DisplayMode } from '../core/display-mode.js'

export interface BridgeMessage<T extends string = string> {
  type: T
  id?: string
  payload?: Record<string, unknown>
}

export interface AppCapabilities {
  /** App-provided tools the host can list and call. */
  tools?: { listChanged?: boolean }
  toolInput?: boolean
  partialInput?: boolean
  displayModes?: DisplayMode[]
  version?: string
}

export interface HostCapabilities {
  toast?: boolean
  clipboard?: boolean
  navigation?: boolean
  displayModes?: DisplayMode[]
  messaging?: boolean
}

export interface HostContext {
  hostName?: string
  hostVersion?: string
  capabilities: HostCapabilities
  theme?: HostTheme
  toolInput?: Record<string, unknown>
  meta?: Record<string, unknown>
}

export interface HostTheme {
  variables?: Record<string, string>
  colorScheme?: 'light' | 'dark' | 'auto'
  /** Raw CSS for @font-face / @import rules (from MCP Apps styles.css.fonts) */
  fontCss?: string
}

const COLOR_SCHEMES: readonly NonNullable<HostTheme['colorScheme']>[] = ['light', 'dark', 'auto']

export interface JsonRpcRequest {
  jsonrpc: '2.0'
  id?: number | string
  method: string
  params?: Record<string, unknown>
}

export interface JsonRpcResponse {
  jsonrpc: '2.0'
  id: number | string
  result?: unknown
  error?: { code: number; message: string }
}

export type JsonRpcMessage = JsonRpcRequest | JsonRpcResponse

/** Type guard: is this a JSON-RPC 2.0 envelope? */
export function isJsonRpcEnvelope(msg: unknown): msg is JsonRpcMessage {
  return isRecord(msg) && msg.jsonrpc === '2.0'
}

export function isBridgeMessage(msg: unknown): msg is BridgeMessage {
  return isRecord(msg)
    && typeof msg.type === 'string'
    && (msg.id === undefined || typeof msg.id === 'string')
    && (msg.payload === undefined || isRecord(msg.payload))
}

function optionalBoolean(value: unknown): boolean | undefined {
  return typeof value === 'boolean' ? value : undefined
}

/** A `prefab:init-response` payload as a host context, keeping only fields of the right type. */
export function prefabHostContext(payload: Record<string, unknown>): HostContext {
  const caps = optionalRecord(payload.capabilities) ?? {}
  const theme = optionalRecord(payload.theme)
  const toolInput = optionalRecord(payload.toolInput)
  const meta = optionalRecord(payload.meta)
  return {
    hostName: optionalString(payload.hostName),
    hostVersion: optionalString(payload.hostVersion),
    capabilities: {
      toast: optionalBoolean(caps.toast),
      clipboard: optionalBoolean(caps.clipboard),
      navigation: optionalBoolean(caps.navigation),
      messaging: optionalBoolean(caps.messaging),
      displayModes: availableDisplayModes(caps.displayModes),
    },
    ...(theme && { theme: prefabTheme(theme) }),
    ...(toolInput && { toolInput }),
    ...(meta && { meta }),
  }
}

/** A prefab-protocol theme, which already has the {@link HostTheme} shape. */
function prefabTheme(theme: Record<string, unknown>): HostTheme {
  const fontCss = optionalString(theme.fontCss)
  return {
    ...parseHostTheme({ theme: theme.colorScheme, styles: { variables: theme.variables } }),
    ...(fontCss != null && { fontCss }),
  }
}

/** The capabilities with the display modes the page head declares, unless they already name some. */
export function withDeclaredDisplayModes(capabilities: AppCapabilities): AppCapabilities {
  if (capabilities.displayModes !== undefined || typeof document === 'undefined') return capabilities
  const meta = document.querySelector(`meta[name="${DISPLAY_MODES_META}"]`)
  const displayModes = declaredDisplayModes(meta?.getAttribute('content'))
  return displayModes.length > 0 ? { ...capabilities, displayModes } : capabilities
}

export function availableDisplayModes(value: unknown): DisplayMode[] {
  const listed: unknown[] = Array.isArray(value) ? value : []
  return DISPLAY_MODES.filter(mode => listed.includes(mode))
}

/** The theme in an MCP Apps host context (`theme`, `styles.variables`, `styles.css.fonts`), keeping only applicable values. */
export function parseHostTheme(context: Record<string, unknown>): HostTheme {
  const theme: HostTheme = {}
  const scheme = COLOR_SCHEMES.find(s => s === context.theme)
  if (scheme) theme.colorScheme = scheme
  const styles = optionalRecord(context.styles)
  const variables = optionalRecord(styles?.variables)
  if (variables) {
    theme.variables = Object.fromEntries(
      Object.entries(variables).filter((entry): entry is [string, string] => typeof entry[1] === 'string'),
    )
  }
  const fonts = optionalString(optionalRecord(styles?.css)?.fonts)
  if (fonts != null) theme.fontCss = fonts
  return theme
}

// ── Host Theme → CSS Variables ───────────────────────────────────────────────

export function applyHostTheme(root: HTMLElement, hostTheme: HostTheme): void {
  if (hostTheme.variables) {
    for (const [key, value] of Object.entries(hostTheme.variables)) {
      root.style.setProperty(key.startsWith('--') ? key : `--${key}`, value)
    }
  }

  if (hostTheme.colorScheme && hostTheme.colorScheme !== 'auto') {
    root.setAttribute('data-theme', hostTheme.colorScheme)
  }

  if (hostTheme.fontCss) {
    applyHostFonts(hostTheme.fontCss)
  }
}

/** Inject host-provided @font-face / @import CSS (idempotent). */
function applyHostFonts(fontCss: string): void {
  const styleId = '__prefab-host-fonts'
  if (document.getElementById(styleId)) return
  const style = document.createElement('style')
  style.id = styleId
  style.textContent = fontCss
  document.head.appendChild(style)
}

// ── Environment Detection ────────────────────────────────────────────────────

export function isIframe(): boolean {
  if (typeof window === 'undefined') return false
  try {
    return window.self !== window.top
  } catch {
    return true
  }
}

/** Detect VS Code webview API (acquireVsCodeApi). Returns the API object or undefined. */
export function detectVsCodeApi(): { postMessage: (msg: unknown) => void } | undefined {
  if (typeof window === 'undefined') return undefined
  const acquire: unknown = Reflect.get(window, 'acquireVsCodeApi')
  if (typeof acquire === 'function') {
    try {
      const api: unknown = Reflect.apply(acquire, undefined, [])
      if (isRecord(api) && typeof api.postMessage === 'function') {
        const post = api.postMessage
        return { postMessage: (msg: unknown) => { Reflect.apply(post, api, [msg]) } }
      }
    } catch {
      return undefined
    }
  }
  return undefined
}
