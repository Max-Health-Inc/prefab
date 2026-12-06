/** MCP Apps display modes: `inline` in the conversation, `fullscreen`, or `pip` floating over the page. */
export const DISPLAY_MODES = ['inline', 'fullscreen', 'pip'] as const

export type DisplayMode = (typeof DISPLAY_MODES)[number]

export function isDisplayMode(value: unknown): value is DisplayMode {
  return DISPLAY_MODES.some(mode => mode === value)
}
