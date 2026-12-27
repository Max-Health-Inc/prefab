import { el } from '../../engine.js'
import type { ComponentNode, RenderContext } from '../../engine.js'
import { optionalNumber, optionalString } from '../../../core/guards.js'
import { stringifyValue } from '../../../core/stringify.js'
import { bindTooltip, createTooltip } from './tooltip.js'
import {
  AXIS_COLOR, AXIS_FONT, GRID_COLOR, DEFAULT_CHART_WIDTH,
  addLegend, chartLayout, createSvg, drawXAxisLabels, formatYValue, niceTicks, svgEl, svgText, valueFormatter,
} from './helpers.js'
import type { ChartLayout, SeriesEntry } from './helpers.js'
import { chartHeight, chartRows } from './props.js'
import type { ChartRow } from './props.js'

export type WaterfallCategory = 'increase' | 'decrease' | 'total'

export interface WaterfallBar {
  row: ChartRow
  start: number
  end: number
  /** The change a row adds, or the value of a total row. */
  delta: number
  category: WaterfallCategory
}

const CATEGORY_LABEL: Record<WaterfallCategory, string> = { increase: 'Increase', decrease: 'Decrease', total: 'Total' }
const CATEGORY_ORDER: readonly WaterfallCategory[] = ['increase', 'decrease', 'total']

/** Each row's floating bar from a running total; a total row resets the total instead of stacking on it. */
export function waterfallBars(rows: ChartRow[], dataKey: string, totalKey: string | undefined): WaterfallBar[] {
  let running = 0
  return rows.map((row) => {
    const isTotal = totalKey !== undefined && Boolean(row[totalKey])
    const raw = Number(row[dataKey] ?? 0)
    const delta = Number.isFinite(raw) ? raw : 0
    const start = isTotal ? 0 : running
    const end = isTotal ? delta : running + delta
    running = end
    return { row, start, end, delta, category: isTotal ? 'total' : delta >= 0 ? 'increase' : 'decrease' }
  })
}

function categoryColors(node: ComponentNode): Record<WaterfallCategory, string> {
  return {
    increase: optionalString(node.increaseColor) ?? 'var(--success, #16a34a)',
    decrease: optionalString(node.decreaseColor) ?? 'var(--destructive, #ef4444)',
    total: optionalString(node.totalColor) ?? 'var(--info, #0284c7)',
  }
}

function drawValueAxis(svg: SVGSVGElement, layout: ChartLayout, ticks: number[], y: (v: number) => number, node: ComponentNode, fmt: (v: number) => string): void {
  for (const tick of ticks) {
    const ty = y(tick)
    if (node.showYAxis !== false) {
      svg.appendChild(svgText({ x: layout.plotLeft - 6, y: ty + 3, 'text-anchor': 'end', 'font-size': AXIS_FONT, fill: AXIS_COLOR }, fmt(tick)))
    }
    if (node.showGrid !== false) {
      svg.appendChild(svgEl('line', { x1: layout.plotLeft, y1: ty, x2: layout.plotRight, y2: ty, stroke: GRID_COLOR, 'stroke-width': 1, 'stroke-dasharray': '4 3' }))
    }
  }
}

export function renderWaterfallChart(node: ComponentNode, ctx: RenderContext, width = DEFAULT_CHART_WIDTH): HTMLElement {
  const wrapper = el('div', 'pf-chart pf-waterfall-chart')
  const dataKey = optionalString(node.dataKey)
  const bars = dataKey ? waterfallBars(chartRows(node, ctx), dataKey, optionalString(node.totalKey)) : []
  if (bars.length === 0) {
    wrapper.textContent = 'No chart data'
    return wrapper
  }

  const height = chartHeight(node, 300, ctx)
  const layout = chartLayout(width, height, node.showYAxis !== false)
  const svg = createSvg(width, height, 'Waterfall')
  const edges = bars.flatMap(b => [b.start, b.end])
  const ticks = niceTicks(Math.min(0, ...edges), Math.max(0, ...edges), 5)
  const lo = ticks[0] ?? 0
  const hi = ticks[ticks.length - 1] ?? 1
  const y = (v: number): number => layout.plotBottom - ((v - lo) / (hi - lo || 1)) * layout.plotHeight
  const fmt = valueFormatter(node, ctx, formatYValue)
  drawValueAxis(svg, layout, ticks, y, node, fmt)
  svg.appendChild(svgEl('line', { x1: layout.plotLeft, y1: y(0), x2: layout.plotRight, y2: y(0), stroke: AXIS_COLOR, 'stroke-width': 1 }))

  const colors = categoryColors(node)
  const slot = layout.plotWidth / bars.length
  const barWidth = slot * 0.6
  const radius = Math.min(optionalNumber(node.barRadius) ?? 4, barWidth / 2)
  const ttCtx = node.showTooltip !== false ? createTooltip(wrapper, svg) : undefined
  const nameKey = optionalString(node.nameKey)
  bars.forEach((bar, i) => {
    const x = layout.plotLeft + i * slot + (slot - barWidth) / 2
    const top = y(Math.max(bar.start, bar.end))
    const rect = svgEl('rect', {
      x, y: top, width: barWidth, height: Math.max(1, Math.abs(y(bar.start) - y(bar.end))),
      rx: radius, fill: colors[bar.category], class: 'pf-waterfall-bar', 'data-category': bar.category,
    })
    svg.appendChild(rect)
    if (node.showConnectors !== false && i < bars.length - 1) {
      svg.appendChild(svgEl('line', {
        x1: x + barWidth, y1: y(bar.end), x2: x + slot, y2: y(bar.end),
        stroke: AXIS_COLOR, 'stroke-width': 1.5, 'stroke-dasharray': '4 4', class: 'pf-waterfall-connector',
      }))
    }
    if (ttCtx) {
      const title = nameKey && bar.row[nameKey] != null ? stringifyValue(bar.row[nameKey]) : undefined
      const sign = bar.category === 'increase' ? '+' : ''
      bindTooltip(rect, ttCtx, x + barWidth / 2, top, title, [
        { label: CATEGORY_LABEL[bar.category], value: `${sign}${fmt(bar.delta)}`, color: colors[bar.category] },
      ])
    }
  })

  if (nameKey) drawXAxisLabels(svg, bars.map(b => b.row), nameKey, i => layout.plotLeft + i * slot + slot / 2, layout.plotBottom)

  const present = new Set(bars.map(b => b.category))
  const legend: SeriesEntry[] = CATEGORY_ORDER.filter(c => present.has(c)).map(c => ({ dataKey: c, label: CATEGORY_LABEL[c], color: colors[c] }))
  addLegend(wrapper, legend, node.showLegend !== false)
  wrapper.appendChild(svg)
  return wrapper
}
