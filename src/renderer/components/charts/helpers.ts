/**
 * Shared chart rendering helpers: colors, axes, SVG primitives, legend,
 * value formatting.
 */

import { resolveValue, el } from '../../engine.js'
import type { ComponentNode, RenderContext, RenderFnReturn } from '../../engine.js'
import { stringifyValue } from '../../../core/stringify.js'
import { optionalString } from '../../../core/guards.js'

export const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899']
export const AXIS_COLOR = 'var(--muted-foreground, #6b7280)'
export const GRID_COLOR = 'var(--border, #e5e7eb)'
export const AXIS_FONT = '11'

export interface SeriesEntry {
  dataKey: string
  label?: string
  color?: string
  yAxisId?: 'left' | 'right'
  tooltipFormat?: string
}

// ── Layout ───────────────────────────────────────────────────────────────────

export interface ChartLayout {
  /** Usable plot area after axis padding */
  plotLeft: number
  plotRight: number
  plotTop: number
  plotBottom: number
  plotWidth: number
  plotHeight: number
}

/** Room an axis title takes beside its tick labels. */
const AXIS_TITLE_SPACE = 18

export interface AxisTitles {
  /** Title under the category axis. */
  bottom?: string
  /** Title left of the value axis, read bottom to top. */
  left?: string
}

/** Compute chart layout accounting for optional Y-axis label space and axis titles. */
export function chartLayout(
  svgWidth: number,
  svgHeight: number,
  hasYAxis: boolean,
  hasYAxisRight = false,
  titles: AxisTitles = {},
): ChartLayout {
  const plotLeft = (hasYAxis ? 44 : 0) + (titles.left ? AXIS_TITLE_SPACE : 0)
  const plotRight = svgWidth - (hasYAxisRight ? 44 : 0)
  const plotTop = 10
  const plotBottom = svgHeight - 24 - (titles.bottom ? AXIS_TITLE_SPACE : 0)
  return {
    plotLeft,
    plotRight,
    plotTop,
    plotBottom,
    plotWidth: plotRight - plotLeft,
    plotHeight: plotBottom - plotTop,
  }
}

/** A 1-2-5 step that splits `range` into about `count` intervals. */
function niceStep(range: number, count: number): number {
  const rawStep = range / count
  const magnitude = Math.pow(10, Math.floor(Math.log10(rawStep)))
  const residual = rawStep / magnitude
  return (residual <= 1.5 ? 1 : residual <= 3 ? 2 : residual <= 7 ? 5 : 10) * magnitude
}

/** Nice round tick values for a 0..max range, returning ~tickCount values. */
function niceYTicks(max: number, tickCount = 5): number[] {
  if (max <= 0) return [0]
  return niceTicks(0, max, tickCount)
}

/** Nice round ticks covering min..max, extended outward to whole steps. */
export function niceTicks(min: number, max: number, tickCount = 4): number[] {
  const hiIn = max > min ? max : min + 1
  const step = niceStep(hiIn - min, tickCount)
  const lo = Math.floor(min / step) * step
  const ticks: number[] = []
  for (let v = lo; v <= hiIn + step * 0.01 || ticks.length < 2; v += step) {
    ticks.push(Math.round(v * 1000) / 1000)
  }
  return ticks
}

// ── Axes ─────────────────────────────────────────────────────────────────────

/** Draw Y-axis labels + optional horizontal grid lines into SVG. */
export function drawYAxis(
  svg: SVGSVGElement,
  layout: ChartLayout,
  max: number,
  showGrid: boolean,
  format?: string,
): void {
  const ticks = niceYTicks(max)
  for (const tick of ticks) {
    const y = layout.plotBottom - (max > 0 ? (tick / max) * layout.plotHeight : 0)

    const label = svgEl('text', {
      x: layout.plotLeft - 6, y: y + 3, 'text-anchor': 'end', 'font-size': AXIS_FONT, fill: AXIS_COLOR,
    })
    label.textContent = formatYValue(tick, format)
    svg.appendChild(label)

    if (showGrid && tick > 0) {
      svg.appendChild(svgEl('line', {
        x1: layout.plotLeft, y1: y, x2: layout.plotRight, y2: y,
        stroke: GRID_COLOR, 'stroke-width': 1, 'stroke-dasharray': '4 3',
      }))
    }
  }
}

/** Draw secondary Y-axis labels on the right side of the plot. */
export function drawYAxisRight(
  svg: SVGSVGElement,
  layout: ChartLayout,
  max: number,
  format?: string,
): void {
  const ticks = niceYTicks(max)
  for (const tick of ticks) {
    const y = layout.plotBottom - (max > 0 ? (tick / max) * layout.plotHeight : 0)
    const label = svgEl('text', {
      x: layout.plotRight + 6, y: y + 3, 'text-anchor': 'start', 'font-size': AXIS_FONT, fill: AXIS_COLOR,
    })
    label.textContent = formatYValue(tick, format)
    svg.appendChild(label)
  }
}

/** Draw X-axis labels under the plot area. */
export function drawXAxisLabels(
  svg: SVGSVGElement,
  data: Record<string, unknown>[],
  xAxisKey: string,
  getX: (index: number) => number,
  yBase: number,
  format?: (raw: unknown) => string,
): void {
  const texts = data.map(row => {
    const val = row[xAxisKey]
    return val == null ? '' : (format ? format(val) : stringifyValue(val))
  })
  const span = data.length > 1 ? Math.abs(getX(data.length - 1) - getX(0)) / (data.length - 1) : Infinity
  const widest = Math.max(1, ...texts.map(t => t.length)) * Number(AXIS_FONT) * 0.6 + 8
  const every = Math.max(1, Math.ceil(widest / span))
  for (let i = 0; i < data.length; i++) {
    if (i % every !== 0) continue
    const label = svgEl('text', {
      x: getX(i), y: yBase + 14, 'text-anchor': 'middle', 'font-size': AXIS_FONT, fill: AXIS_COLOR,
    })
    label.textContent = texts[i]
    svg.appendChild(label)
  }
}

/** Draw the axis titles a layout made room for. */
export function drawAxisTitles(svg: SVGSVGElement, layout: ChartLayout, svgHeight: number, titles: AxisTitles): void {
  const attrs = { 'text-anchor': 'middle', 'font-size': AXIS_FONT, fill: AXIS_COLOR, class: 'pf-chart-axis-title' }
  if (titles.bottom) {
    svg.appendChild(svgText({ ...attrs, x: (layout.plotLeft + layout.plotRight) / 2, y: svgHeight - 4 }, titles.bottom))
  }
  if (titles.left) {
    const x = 12
    const y = (layout.plotTop + layout.plotBottom) / 2
    svg.appendChild(svgText({ ...attrs, x, y, transform: `rotate(-90 ${String(x)} ${String(y)})` }, titles.left))
  }
}

/** Draw a baseline (X-axis line) at the bottom of the plot. */
export function drawBaseline(svg: SVGSVGElement, layout: ChartLayout): void {
  svg.appendChild(svgEl('line', {
    x1: layout.plotLeft, y1: layout.plotBottom, x2: layout.plotRight, y2: layout.plotBottom,
    stroke: AXIS_COLOR, 'stroke-width': 1,
  }))
}

// ── Value formatting ─────────────────────────────────────────────────────────

/** Apply a pipe expression to a value using the Rx engine. */
export function applyPipeFormat(value: unknown, pipe: string, ctx: RenderContext): string {
  if (value == null) return ''
  const result = resolveValue(`{{ __v | ${pipe} }}`, { ...ctx, scope: { ...ctx.scope, __v: value } })
  return stringifyValue(result ?? value)
}

export function formatYValue(value: number, format?: string): string {
  if (format === 'currency') return `$${value.toLocaleString()}`
  if (format === 'percent') return `${value}%`
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1)}M`
  if (value >= 1_000) return `${(value / 1_000).toFixed(1)}K`
  return String(value)
}

/**
 * Effective value-axis / tooltip format for a chart node.
 *
 * `valueFormat` (protocol 0.3 / upstream PR #454) is the canonical field;
 * `yAxisFormat` remains a TS-only override for the left axis of dual-axis
 * charts. `"auto"` (upstream's default) means "no explicit format".
 */
export function resolveValueFormat(node: ComponentNode): string | undefined {
  const fmt = optionalString(node.yAxisFormat) ?? optionalString(node.valueFormat)
  return fmt && fmt !== 'auto' ? fmt : undefined
}

/** Formats a value with the node's value format, or with `fallback` when it has none. */
export function valueFormatter(
  node: ComponentNode,
  ctx: RenderContext,
  fallback: (v: number) => string = String,
): (v: number) => string {
  const valueFmt = resolveValueFormat(node)
  return (v: number): string => valueFmt ? applyPipeFormat(v, valueFmt, ctx) : fallback(v)
}

/** Create a format callback for tooltip entries that handles per-axis formats + null. */
export function makeTooltipFormatter(
  ctx: RenderContext,
  yAxisFormat?: string,
  yAxisRightFormat?: string,
): (raw: unknown, s: SeriesEntry) => string {
  return (raw, s) => {
    if (raw === null || raw === undefined) return '—'
    // Per-series tooltipFormat overrides axis format
    if (s.tooltipFormat) return applyPipeFormat(raw, s.tooltipFormat, ctx)
    const fmt = s.yAxisId === 'right' ? yAxisRightFormat : yAxisFormat
    return formatYValue(Number(raw), fmt)
  }
}

// ── SVG primitives ───────────────────────────────────────────────────────────

export function createSvg(width: number, height: number, chartType?: string): SVGSVGElement {
  return svgEl('svg', {
    width, height, viewBox: `0 0 ${width} ${height}`, role: 'img',
    ...(chartType ? { 'aria-label': `${chartType} chart` } : {}),
  })
}

export const DEFAULT_CHART_WIDTH = 400
const MIN_CHART_WIDTH = 160

export type SizedChartRender = (node: ComponentNode, ctx: RenderContext, width: number) => HTMLElement

/**
 * Draw a chart at its container's real width, so axis text keeps its size and the
 * requested height holds. The first draw uses DEFAULT_CHART_WIDTH (no layout yet);
 * each resize swaps in a chart drawn for the new width.
 */
export function responsiveChart(render: SizedChartRender): (node: ComponentNode, ctx: RenderContext) => RenderFnReturn {
  return (node, ctx) => {
    let current = render(node, ctx, DEFAULT_CHART_WIDTH)
    if (typeof ResizeObserver === 'undefined') return current
    let drawnWidth = DEFAULT_CHART_WIDTH
    let frame = 0
    const redraw = (width: number): void => {
      if (!current.isConnected) return
      drawnWidth = width
      const next = render(node, ctx, width)
      observer.unobserve(current)
      current.replaceWith(next)
      current = next
      observer.observe(current)
    }
    const observer = new ResizeObserver((entries) => {
      const width = Math.floor(entries[0]?.contentRect.width ?? 0)
      if (width < MIN_CHART_WIDTH || Math.abs(width - drawnWidth) < 1) return
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => { redraw(width) })
    })
    observer.observe(current)
    return { element: current, destroy: () => { cancelAnimationFrame(frame); observer.disconnect() } }
  }
}

/** Create an SVG element with string-coerced attributes. */
export function svgEl<K extends keyof SVGElementTagNameMap>(
  tag: K,
  attrs: Record<string, string | number>,
): SVGElementTagNameMap[K] {
  const node = document.createElementNS('http://www.w3.org/2000/svg', tag)
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v))
  return node
}

/** Create an SVG <text> element with content. */
export function svgText(attrs: Record<string, string | number>, text: string): SVGTextElement {
  const t = svgEl('text', attrs)
  t.textContent = text
  return t
}

/** Polar → SVG coords (degrees, math convention with screen y flipped). */
export function polar(cx: number, cy: number, r: number, angleDeg: number): { x: number; y: number } {
  const a = (angleDeg * Math.PI) / 180
  return { x: cx + r * Math.cos(a), y: cy - r * Math.sin(a) }
}

/** Sampled arc stroke path between two angles — avoids large-arc/sweep flag math. */
export function arcPath(cx: number, cy: number, r: number, a1: number, a2: number): string {
  const steps = Math.max(2, Math.ceil(Math.abs(a2 - a1) / 4))
  const parts: string[] = []
  for (let i = 0; i <= steps; i++) {
    const p = polar(cx, cy, r, a1 + ((a2 - a1) * i) / steps)
    parts.push(`${i === 0 ? 'M' : 'L'} ${p.x.toFixed(2)} ${p.y.toFixed(2)}`)
  }
  return parts.join(' ')
}

// ── Legend ───────────────────────────────────────────────────────────────────

export function addLegend(wrapper: HTMLElement, series: SeriesEntry[], show: boolean): void {
  if (!show || series.length <= 1) return
  const legend = el('div', 'pf-chart-legend')

  for (let i = 0; i < series.length; i++) {
    const item = el('div', 'pf-chart-legend-item')

    const dot = el('span', 'pf-chart-legend-dot')
    dot.style.backgroundColor = series[i].color ?? COLORS[i % COLORS.length]

    const label = el('span')
    label.textContent = series[i].label ?? series[i].dataKey

    item.appendChild(dot)
    item.appendChild(label)
    legend.appendChild(item)
  }
  wrapper.appendChild(legend)
}
