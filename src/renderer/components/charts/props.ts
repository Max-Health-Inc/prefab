import { resolveStr, resolveValue } from '../../engine.js'
import type { ComponentNode, RenderContext } from '../../engine.js'
import { isRecord, optionalString, recordList } from '../../../core/guards.js'
import type { SeriesEntry } from './helpers.js'

export type ChartRow = Record<string, unknown>

export function chartRows(node: ComponentNode, ctx: RenderContext): ChartRow[] {
  return recordList(resolveValue(node.data, ctx))
}

export function chartValues(node: ComponentNode, ctx: RenderContext): number[] | undefined {
  const raw = resolveValue(node.data, ctx)
  if (!Array.isArray(raw)) return undefined
  const values = raw.filter((v): v is number => typeof v === 'number' && Number.isFinite(v))
  return values.length > 0 ? values : undefined
}

function parseYAxisId(value: unknown): SeriesEntry['yAxisId'] {
  return value === 'left' || value === 'right' ? value : undefined
}

function parseSeriesEntry(value: unknown): SeriesEntry | undefined {
  if (!isRecord(value) || typeof value.dataKey !== 'string') return undefined
  const label = optionalString(value.label)
  const color = optionalString(value.color)
  const yAxisId = parseYAxisId(value.yAxisId)
  const tooltipFormat = optionalString(value.tooltipFormat)
  return {
    dataKey: value.dataKey,
    ...(label !== undefined && { label }),
    ...(color !== undefined && { color }),
    ...(yAxisId !== undefined && { yAxisId }),
    ...(tooltipFormat !== undefined && { tooltipFormat }),
  }
}

/** The series list, literal or resolved from a `{{ … }}` reference; malformed entries are dropped. */
export function chartSeries(node: ComponentNode, ctx: RenderContext): SeriesEntry[] {
  const series = resolveValue(node.series, ctx)
  if (!Array.isArray(series)) return []
  return series.flatMap((entry: unknown) => {
    const parsed = parseSeriesEntry(entry)
    return parsed ? [parsed] : []
  })
}

/** The height in pixels, literal or resolved from a reactive expression; anything else is `fallback`. */
export function chartHeight(node: ComponentNode, fallback: number, ctx: RenderContext): number {
  const height = Number(resolveValue(node.height, ctx) ?? Number.NaN)
  return Number.isFinite(height) && height > 0 ? height : fallback
}

export function seriesMax(rows: ChartRow[], series: SeriesEntry[]): number {
  return Math.max(...rows.flatMap(d => series.map(s => Number(d[s.dataKey] ?? 0))), 1)
}

export interface CategoricalKeys {
  valueKey: string | undefined
  nameKey: string | undefined
}

export function categoricalKeys(node: ComponentNode, series: SeriesEntry[]): CategoricalKeys {
  return {
    valueKey: optionalString(node.dataKey) ?? series[0]?.dataKey,
    nameKey: optionalString(node.nameKey) ?? optionalString(node.tooltipXKey) ?? optionalString(node.xAxis),
  }
}

export interface CartesianProps {
  rows: ChartRow[]
  series: SeriesEntry[]
  height: number
  showYAxis: boolean
  showGrid: boolean
  showYAxisRight: boolean
  showTooltip: boolean
  showLegend: boolean
  xAxisKey: string | undefined
  tooltipXKey: string | undefined
  xAxisFormat: string | undefined
  tooltipXFormat: string | undefined
  yAxisRightFormat: string | undefined
  xAxisLabel: string | undefined
  yAxisLabel: string | undefined
}

function axisTitle(value: unknown, ctx: RenderContext): string | undefined {
  if (value == null) return undefined
  const title = resolveStr(value, ctx)
  return title === '' ? undefined : title
}

export function cartesianProps(node: ComponentNode, ctx: RenderContext): CartesianProps {
  return {
    rows: chartRows(node, ctx),
    series: chartSeries(node, ctx),
    height: chartHeight(node, 300, ctx),
    showYAxis: node.showYAxis !== false,
    showGrid: node.showGrid === true,
    showYAxisRight: node.showYAxisRight === true,
    showTooltip: node.showTooltip !== false,
    showLegend: node.showLegend !== false,
    xAxisKey: optionalString(node.xAxis),
    tooltipXKey: optionalString(node.tooltipXKey),
    xAxisFormat: optionalString(node.xAxisFormat),
    tooltipXFormat: optionalString(node.tooltipXFormat),
    yAxisRightFormat: optionalString(node.yAxisRightFormat),
    xAxisLabel: node.xAxis == null ? undefined : axisTitle(node.xAxisLabel, ctx),
    yAxisLabel: node.showYAxis === false ? undefined : axisTitle(node.yAxisLabel, ctx),
  }
}
