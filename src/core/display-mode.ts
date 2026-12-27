/** MCP Apps display modes: `inline` in the conversation, `fullscreen`, or `pip` floating over the page. */
export const DISPLAY_MODES = ['inline', 'fullscreen', 'pip'] as const

export type DisplayMode = (typeof DISPLAY_MODES)[number]

/** The `<meta>` name through which the viewer HTML declares the modes the app announces in `ui/initialize`. */
export const DISPLAY_MODES_META = 'prefab-display-modes'

export function isDisplayMode(value: unknown): value is DisplayMode {
  return DISPLAY_MODES.some(mode => mode === value)
}

/** The display modes in a list or a comma-separated string, in their order, without repeats or unknown names. */
export function declaredDisplayModes(value: unknown): DisplayMode[] {
  const listed: unknown[] = typeof value === 'string' ? value.split(',').map(mode => mode.trim()) : Array.isArray(value) ? value : []
  return [...new Set(listed.filter(isDisplayMode))]
}
