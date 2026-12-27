/**
 * Chart components — BarChart, LineChart, AreaChart, PieChart, WaterfallChart, Sparkline, etc.
 */

import { Component, serializeValue } from '../../core/component.js'
import type { ComponentProps, RxStr } from '../../core/component.js'
import { containsBinding } from '../../core/guards.js'
import { isPieValue, pieAggregationOptionsError } from '../../core/pie-aggregation.js'

// ── ChartSeries ──────────────────────────────────────────────────────────────

export interface ChartSeries {
  dataKey: string
  label?: string
  color?: string
  /** Which Y-axis this series binds to: 'left' (default) or 'right'. */
  yAxisId?: 'left' | 'right'
  /** Pipe expression for this series' value in the tooltip (e.g. "currency:'EUR'"). Overrides yAxisFormat. */
  tooltipFormat?: string
}

/** Row data, or a reactive reference resolving to it. */
export type ChartData = unknown[] | RxStr

/** Height in pixels, or a reactive expression resolving to pixels. */
export type ChartHeight = number | RxStr

/**
 * `animate` as set, else `false` when any of `reactive` binds state: replaying the
 * entry animation on every update is noise. Literal data keeps the renderer default.
 */
function animateProp(animate: boolean | undefined, ...reactive: unknown[]): { animate?: boolean } {
  if (animate !== undefined) return { animate }
  return reactive.some(value => containsBinding(serializeValue(value))) ? { animate: false } : {}
}

// ── Common chart props ───────────────────────────────────────────────────────

export interface BaseChartProps extends ComponentProps {
  data: ChartData
  series: ChartSeries[]
  xAxis?: string
  /** Data key used for the tooltip category label instead of xAxis. */
  tooltipXKey?: string
  /** Pipe expression applied to x-axis tick labels (e.g. "date", "truncate:10"). */
  xAxisFormat?: string
  /** Pipe expression applied to the category label in tooltips (e.g. "datetime"). Defaults to raw value. */
  tooltipXFormat?: string
  height?: ChartHeight
  showLegend?: boolean
  showTooltip?: boolean
  showGrid?: boolean
  showYAxis?: boolean
  /** Pipe format for value-axis ticks and tooltip values (e.g. "compact", "currency", "percent:1"); `"auto"` means none. */
  valueFormat?: string
  /** Left-axis format override for dual-axis charts (TS extension). Overrides `valueFormat`. */
  yAxisFormat?: string
  /** Show a secondary Y-axis on the right for series with yAxisId:'right'. */
  showYAxisRight?: boolean
  /** Right-axis format for dual-axis charts (TS extension). */
  yAxisRightFormat?: string
  /** Animate transitions. Defaults to `false` for reactive data. */
  animate?: boolean
}

/** Axis titles for charts with a category and a value axis. */
export interface AxisLabelProps {
  /** Title of the category axis, shown when `xAxis` is set. */
  xAxisLabel?: RxStr
  /** Title of the value axis, hidden with `showYAxis: false`. */
  yAxisLabel?: RxStr
}

type SeriesChartProps = Omit<BaseChartProps, 'series'> & { series: ChartSeries[] | RxStr }

function chartGetProps(props: SeriesChartProps, extra?: Record<string, unknown>): Record<string, unknown> {
  return {
    data: props.data,
    series: props.series,
    ...(props.xAxis && { xAxis: props.xAxis }),
    ...(props.tooltipXKey && { tooltipXKey: props.tooltipXKey }),
    ...(props.xAxisFormat && { xAxisFormat: props.xAxisFormat }),
    ...(props.tooltipXFormat && { tooltipXFormat: props.tooltipXFormat }),
    ...(props.height !== undefined && { height: props.height }),
    ...(props.showLegend !== undefined && { showLegend: props.showLegend }),
    ...(props.showTooltip !== undefined && { showTooltip: props.showTooltip }),
    ...(props.showGrid !== undefined && { showGrid: props.showGrid }),
    ...(props.showYAxis !== undefined && { showYAxis: props.showYAxis }),
    ...(props.valueFormat && { valueFormat: props.valueFormat }),
    ...(props.yAxisFormat && { yAxisFormat: props.yAxisFormat }),
    ...(props.showYAxisRight !== undefined && { showYAxisRight: props.showYAxisRight }),
    ...(props.yAxisRightFormat && { yAxisRightFormat: props.yAxisRightFormat }),
    ...animateProp(props.animate, props.data),
    ...extra,
  }
}

function axisLabelProps(props: AxisLabelProps): Record<string, unknown> {
  return {
    ...(props.xAxisLabel !== undefined && { xAxisLabel: props.xAxisLabel }),
    ...(props.yAxisLabel !== undefined && { yAxisLabel: props.yAxisLabel }),
  }
}

// ── Categorical charts (Pie, Radial) ───────────────────────────────────────────

/**
 * Props for categorical charts that plot one numeric value per data row
 * (Pie, Radial): upstream's `dataKey` (value) + `nameKey` (label). The legacy
 * `series`/`xAxis` inputs still map onto them.
 */
export interface CategoricalChartProps extends ComponentProps {
  data: ChartData
  /** Numeric value field (upstream canonical). */
  dataKey?: string
  /** Slice/segment label field (upstream canonical). */
  nameKey?: string
  /** Legacy series-based input — `series[0].dataKey` becomes the value field. Prefer `dataKey`. */
  series?: ChartSeries[]
  /** Legacy label field. Prefer `nameKey`. */
  xAxis?: string
  /** Legacy label key. Prefer `nameKey`. */
  tooltipXKey?: string
  height?: ChartHeight
  showLegend?: boolean
  showTooltip?: boolean
  /** Animate transitions. Defaults to `false` for reactive data. */
  animate?: boolean
  /** Value format pipe for tooltip values (e.g. "currency", "percent:1"). */
  valueFormat?: string
}

function categoricalKeys(props: CategoricalChartProps): { dataKey: string | undefined; nameKey: string | undefined } {
  return {
    dataKey: props.dataKey ?? props.series?.[0]?.dataKey,
    nameKey: props.nameKey ?? props.tooltipXKey ?? props.xAxis,
  }
}

function categoricalGetProps(
  props: CategoricalChartProps,
  extra?: Record<string, unknown>,
  reactive: unknown[] = [],
): Record<string, unknown> {
  const { dataKey, nameKey } = categoricalKeys(props)
  return {
    data: props.data,
    ...(dataKey && { dataKey }),
    ...(nameKey && { nameKey }),
    ...(props.height !== undefined && { height: props.height }),
    ...(props.showLegend !== undefined && { showLegend: props.showLegend }),
    ...(props.showTooltip !== undefined && { showTooltip: props.showTooltip }),
    ...animateProp(props.animate, props.data, ...reactive),
    ...(props.valueFormat && { valueFormat: props.valueFormat }),
    ...extra,
  }
}

// ── BarChart ─────────────────────────────────────────────────────────────────

export interface BarChartProps extends BaseChartProps, AxisLabelProps {
  stacked?: boolean
  horizontal?: boolean
  barRadius?: number
}

export function BarChart(props: BarChartProps): Component {
  const c = new Component('BarChart', props)
  c.getProps = () => chartGetProps(props, {
    ...axisLabelProps(props),
    ...(props.stacked && { stacked: true }),
    ...(props.horizontal && { horizontal: true }),
    ...(props.barRadius !== undefined && { barRadius: props.barRadius }),
  })
  return c
}

// ── LineChart ────────────────────────────────────────────────────────────────

export interface LineChartProps extends Omit<BaseChartProps, 'series'>, AxisLabelProps {
  /** Series to draw, or a sole `{{ … }}` reference such as a visibility-filtered list in state. */
  series: ChartSeries[] | RxStr
}

export function LineChart(props: LineChartProps): Component {
  const c = new Component('LineChart', props)
  c.getProps = () => chartGetProps(props, axisLabelProps(props))
  return c
}

// ── AreaChart ────────────────────────────────────────────────────────────────

export function AreaChart(props: BaseChartProps): Component {
  const c = new Component('AreaChart', props)
  c.getProps = () => chartGetProps(props)
  return c
}

// ── PieChart ─────────────────────────────────────────────────────────────────

export interface PieChartProps extends CategoricalChartProps {
  innerRadius?: number
  showLabel?: boolean
  paddingAngle?: number
  /** Group slices below this fraction of the original total into one `Other` slice. */
  aggregateBelow?: number
  /** Keep these labels as their own slices and group the rest into `Other`. Accepts a reactive list. */
  aggregateExcept?: string[] | RxStr
}

function validatePieAggregation(props: PieChartProps): void {
  const { dataKey, nameKey } = categoricalKeys(props)
  const error = pieAggregationOptionsError(props.aggregateBelow, props.aggregateExcept, dataKey, nameKey)
  if (error !== undefined) throw new Error(error)
  if ((props.aggregateBelow === undefined && props.aggregateExcept === undefined) || !Array.isArray(props.data) || dataKey === undefined) return
  let total = 0
  for (const row of props.data) {
    const value: unknown = row != null && typeof row === 'object' ? Reflect.get(row, dataKey) : undefined
    if (containsBinding(serializeValue(value))) return
    if (!isPieValue(value)) throw new Error('Pie aggregation requires finite non-negative numeric values')
    total += value
  }
  if (!Number.isFinite(total)) throw new Error('Pie aggregation requires a finite total')
}

export function PieChart(props: PieChartProps): Component {
  validatePieAggregation(props)
  const c = new Component('PieChart', props)
  c.getProps = () => categoricalGetProps(props, {
    ...(props.aggregateBelow !== undefined && { aggregateBelow: props.aggregateBelow }),
    ...(props.aggregateExcept !== undefined && { aggregateExcept: props.aggregateExcept }),
    ...(props.innerRadius !== undefined && { innerRadius: props.innerRadius }),
    ...(props.showLabel !== undefined && { showLabel: props.showLabel }),
    ...(props.paddingAngle !== undefined && { paddingAngle: props.paddingAngle }),
  }, [props.aggregateExcept])
  return c
}

// ── RadarChart ───────────────────────────────────────────────────────────────

export interface RadarChartProps extends BaseChartProps {
  /** Data key for angular axis (spoke) labels — upstream `axisKey`; falls back to `xAxis`. */
  axisKey?: string
  /** Fill the radar polygons (default true; set false for outline only). */
  filled?: boolean
  /** Show dots at polygon vertices. */
  showDots?: boolean
}

export function RadarChart(props: RadarChartProps): Component {
  const c = new Component('RadarChart', props)
  const axisKey = props.axisKey ?? props.xAxis
  c.getProps = () => chartGetProps(props, {
    ...(axisKey && { axisKey }),
    ...(props.filled !== undefined && { filled: props.filled }),
    ...(props.showDots !== undefined && { showDots: props.showDots }),
  })
  return c
}

// ── ScatterChart ─────────────────────────────────────────────────────────────

export interface ScatterChartProps extends BaseChartProps {
  /** Data key for y-axis values (upstream). */
  yAxis?: string
  /** Data key for bubble size (upstream, optional). */
  zAxis?: string
}

export function ScatterChart(props: ScatterChartProps): Component {
  const c = new Component('ScatterChart', props)
  c.getProps = () => chartGetProps(props, {
    ...(props.yAxis && { yAxis: props.yAxis }),
    ...(props.zAxis && { zAxis: props.zAxis }),
  })
  return c
}

// ── WaterfallChart ───────────────────────────────────────────────────────────

export interface WaterfallChartProps extends ComponentProps {
  data: ChartData
  /** Signed change per row; on a total row, the total itself. */
  dataKey: string
  /** Category label field. */
  nameKey: string
  /** Boolean field marking rows that show a running total instead of a change. */
  totalKey?: string
  height?: ChartHeight
  increaseColor?: string
  decreaseColor?: string
  totalColor?: string
  barRadius?: number
  /** Dashed lines joining each bar's end to the next bar. */
  showConnectors?: boolean
  showLegend?: boolean
  showTooltip?: boolean
  /** Animate transitions. Defaults to `false` for reactive data. */
  animate?: boolean
  showGrid?: boolean
  showYAxis?: boolean
  valueFormat?: string
}

export function WaterfallChart(props: WaterfallChartProps): Component {
  const c = new Component('WaterfallChart', props)
  c.getProps = () => ({
    data: props.data,
    dataKey: props.dataKey,
    nameKey: props.nameKey,
    ...(props.totalKey && { totalKey: props.totalKey }),
    ...(props.height !== undefined && { height: props.height }),
    ...(props.increaseColor && { increaseColor: props.increaseColor }),
    ...(props.decreaseColor && { decreaseColor: props.decreaseColor }),
    ...(props.totalColor && { totalColor: props.totalColor }),
    ...(props.barRadius !== undefined && { barRadius: props.barRadius }),
    ...(props.showConnectors !== undefined && { showConnectors: props.showConnectors }),
    ...(props.showLegend !== undefined && { showLegend: props.showLegend }),
    ...(props.showTooltip !== undefined && { showTooltip: props.showTooltip }),
    ...animateProp(props.animate, props.data),
    ...(props.showGrid !== undefined && { showGrid: props.showGrid }),
    ...(props.showYAxis !== undefined && { showYAxis: props.showYAxis }),
    ...(props.valueFormat && { valueFormat: props.valueFormat }),
  })
  return c
}

// ── Sparkline ────────────────────────────────────────────────────────────────

export interface SparklineProps extends ComponentProps {
  data: number[] | RxStr
  variant?: string
  fill?: boolean
  curve?: 'linear' | 'smooth' | 'step'
  mode?: 'line' | 'bar'
  /** SVG width in px. @default 120 */
  width?: number
  /** SVG height in px, or a reactive expression. @default 32 */
  height?: ChartHeight
}

export function Sparkline(props: SparklineProps): Component {
  const c = new Component('Sparkline', props)
  c.getProps = () => ({
    data: props.data,
    ...(props.variant && { variant: props.variant }),
    ...(props.fill !== undefined && { fill: props.fill }),
    ...(props.curve && { curve: props.curve }),
    ...(props.mode && { mode: props.mode }),
    ...(props.width !== undefined && { width: props.width }),
    ...(props.height !== undefined && { height: props.height }),
  })
  return c
}

// ── RadialChart ──────────────────────────────────────────────────────────────

export interface RadialChartProps extends CategoricalChartProps {
  innerRadius?: number
  startAngle?: number
  endAngle?: number
}

export function RadialChart(props: RadialChartProps): Component {
  const c = new Component('RadialChart', props)
  c.getProps = () => categoricalGetProps(props, {
    ...(props.innerRadius !== undefined && { innerRadius: props.innerRadius }),
    ...(props.startAngle !== undefined && { startAngle: props.startAngle }),
    ...(props.endAngle !== undefined && { endAngle: props.endAngle }),
  })
  return c
}

// ── Histogram ────────────────────────────────────────────────────────────────

export interface HistogramProps extends ComponentProps {
  data: number[]
  bins?: number
  color?: string
  height?: number
  showXAxis?: boolean
  showYAxis?: boolean
}

export function Histogram(props: HistogramProps): Component {
  const c = new Component('Histogram', props)
  c.getProps = () => ({
    data: props.data,
    ...(props.bins !== undefined && { bins: props.bins }),
    ...(props.color && { color: props.color }),
    ...(props.height !== undefined && { height: props.height }),
    ...(props.showXAxis !== undefined && { showXAxis: props.showXAxis }),
    ...(props.showYAxis !== undefined && { showYAxis: props.showYAxis }),
  })
  return c
}
