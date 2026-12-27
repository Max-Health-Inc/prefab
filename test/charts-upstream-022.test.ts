/**
 * @happy-dom
 */

import { beforeEach, describe, expect, it } from 'bun:test'
import { BarChart, LineChart, PieChart, Sparkline, WaterfallChart } from '../src/components/charts'
import { rx } from '../src/rx/rx'
import { aggregatePieData } from '../src/core/pie-aggregation'
import { waterfallBars } from '../src/renderer/components/charts/waterfall'
import { registerAllComponents } from '../src/renderer/components/index'
import { expectNode, makeRenderCtx, query, queryAll, renderEl } from './helpers/render'

beforeEach(() => { registerAllComponents() })

const SAMPLE = [{ month: 'Jan', desktop: 186, mobile: 80 }, { month: 'Feb', desktop: 305, mobile: 200 }]
const SERIES = [{ dataKey: 'desktop', label: 'Desktop' }, { dataKey: 'mobile', label: 'Mobile' }]

describe('animation defaults for reactive data', () => {
  it('leaves animate unset for literal data', () => {
    expect('animate' in BarChart({ data: SAMPLE, series: SERIES }).toJSON()).toBe(false)
  })

  it.each([rx('chart_data'), '{{ chart_data }}'])('turns animation off for reactive data %p', (data) => {
    expect(BarChart({ data, series: SERIES }).toJSON().animate).toBe(false)
    expect(WaterfallChart({ data, dataKey: 'value', nameKey: 'label' }).toJSON().animate).toBe(false)
    expect(PieChart({ data, dataKey: 'desktop', nameKey: 'month' }).toJSON().animate).toBe(false)
  })

  it('turns animation off for nested bindings and a reactive pie selection', () => {
    expect(LineChart({ data: [{ month: 'Jan', desktop: rx('value') }], series: SERIES }).toJSON().animate).toBe(false)
    expect(PieChart({ data: SAMPLE, dataKey: 'desktop', nameKey: 'month', aggregateExcept: '{{ picked }}' }).toJSON().animate).toBe(false)
  })

  it('keeps an explicit animate', () => {
    expect(BarChart({ data: rx('chart_data'), series: SERIES, animate: true }).toJSON().animate).toBe(true)
  })
})

describe('axis labels', () => {
  it('serializes xAxisLabel and yAxisLabel on Bar and Line charts', () => {
    for (const chart of [BarChart, LineChart]) {
      const json = chart({ data: SAMPLE, series: SERIES, xAxis: 'month', xAxisLabel: 'Month', yAxisLabel: 'Users' }).toJSON()
      expect(json.xAxisLabel).toBe('Month')
      expect(json.yAxisLabel).toBe('Users')
    }
  })

  it('draws both titles, and hides them without an x axis or with the y axis off', () => {
    const titles = (extra: Record<string, unknown>): string[] => queryAll(renderEl(expectNode({
      type: 'BarChart', data: SAMPLE, series: SERIES, xAxisLabel: 'Month', yAxisLabel: '{{ unit }}', ...extra,
    }), makeRenderCtx({ unit: 'Users' })), '.pf-chart-axis-title', SVGElement).map(t => t.textContent)
    expect(titles({ xAxis: 'month' })).toEqual(['Month', 'Users'])
    expect(titles({})).toEqual(['Users'])
    expect(titles({ xAxis: 'month', showYAxis: false })).toEqual(['Month'])
  })
})

describe('reactive series and heights', () => {
  it('serializes a reactive LineChart series', () => {
    expect(LineChart({ data: SAMPLE, series: "{{ chart_series | selectattr:'visible' }}", xAxis: 'month' }).toJSON().series)
      .toBe("{{ chart_series | selectattr:'visible' }}")
  })

  it('draws the series a state reference resolves to', () => {
    const el = renderEl(expectNode({ type: 'LineChart', data: SAMPLE, series: '{{ shown }}', xAxis: 'month' }), makeRenderCtx({ shown: [SERIES[0]] }))
    expect(queryAll(el, 'path[stroke-width="2"]', SVGElement)).toHaveLength(1)
  })

  it('resolves a reactive height', () => {
    const el = renderEl(expectNode({ type: 'BarChart', data: SAMPLE, series: SERIES, height: '{{ rows * 30 }}' }), makeRenderCtx({ rows: 5 }))
    expect(query(el, 'svg', SVGElement).getAttribute('height')).toBe('150')
    expect(BarChart({ data: SAMPLE, series: SERIES, height: '{{ rows * 30 }}' }).toJSON().height).toBe('{{ rows * 30 }}')
  })

  it('resolves Sparkline data and height from state', () => {
    const el = renderEl(expectNode({ type: 'Sparkline', data: '{{ points }}', height: '{{ h }}' }), makeRenderCtx({ points: [1, 3, 2], h: 40 }))
    expect(query(el, 'svg', SVGElement).getAttribute('height')).toBe('40')
    expect(Sparkline({ data: '{{ points }}' }).toJSON().data).toBe('{{ points }}')
  })
})

describe('pie aggregation', () => {
  const data = [{ label: 'A', amount: 60, note: 'keep' }, { label: 'B', amount: 20 }, { label: 'C', amount: 15 }, { label: 'D', amount: 5 }]

  it('uses original totals and includes threshold boundaries without mutating rows', () => {
    const result = aggregatePieData(data, 'amount', 'label', 0.2)
    expect(result).toEqual([data[0], data[1], { label: 'Other', amount: 20 }])
    expect(result[0]).toBe(data[0])
    expect(data).toHaveLength(4)
  })

  it('keeps selected labels, including an empty selection', () => {
    expect(aggregatePieData(data, 'amount', 'label', undefined, ['C'])).toEqual([data[2], { label: 'Other', amount: 85 }])
    expect(aggregatePieData(data, 'amount', 'label', undefined, [])).toEqual([{ label: 'Other', amount: 100 }])
  })

  it('handles empty input, zero totals and the 0 and 1 thresholds', () => {
    expect(aggregatePieData([], 'amount', 'label', 0.2)).toEqual([])
    expect(aggregatePieData(data, 'amount', 'label', 0)).toEqual(data)
    expect(aggregatePieData(data, 'amount', 'label', 1)).toEqual([{ label: 'Other', amount: 100 }])
    const zeros = [{ label: 'A', amount: 0 }, { label: 'B', amount: 0 }]
    expect(aggregatePieData(zeros, 'amount', 'label', 0.1)).toEqual(zeros)
  })

  it.each([-1, NaN, Infinity, '10', true, null, undefined])('rejects value %p only when grouping is on', (amount) => {
    const rows = [{ label: 'A', amount }]
    expect(() => aggregatePieData(rows, 'amount', 'label', 0.2)).toThrow(/finite non-negative/)
    expect(aggregatePieData(rows, 'amount', 'label')).toBe(rows)
  })

  it('rejects non-finite totals and equal keys, and merges existing Other rows keeping the first one\'s fields', () => {
    expect(() => aggregatePieData([{ label: 'A', amount: Number.MAX_VALUE }, { label: 'B', amount: Number.MAX_VALUE }], 'amount', 'label', 0.2)).toThrow(/total/)
    expect(() => aggregatePieData([], 'x', 'x', 0.2)).toThrow(/different/)
    const rows = [{ label: 'Other', amount: 10, note: 'first' }, { label: 'A', amount: 70 }, { label: 'Other', amount: 5, note: 'second' }, { label: 'B', amount: 15 }]
    expect(aggregatePieData(rows, 'amount', 'label', undefined, ['A', 'Other'])).toEqual([rows[1], { label: 'Other', amount: 30, note: 'first' }])
  })

  it('validates options when the chart is authored', () => {
    expect(() => PieChart({ data, dataKey: 'amount', nameKey: 'label', aggregateBelow: 0.2, aggregateExcept: [] })).toThrow(/mutually exclusive/)
    expect(() => PieChart({ data, dataKey: 'amount', nameKey: 'label', aggregateBelow: 2 })).toThrow(/fraction/)
    expect(() => PieChart({ data, dataKey: 'label', nameKey: 'label', aggregateBelow: 0.2 })).toThrow(/different/)
    expect(() => PieChart({ data: [{ label: 'A', amount: -1 }], dataKey: 'amount', nameKey: 'label', aggregateBelow: 0.2 })).toThrow(/non-negative/)
    expect(() => PieChart({ data: [{ label: '{{ l }}', amount: '{{ a }}' }], dataKey: 'amount', nameKey: 'label', aggregateBelow: 0.2 })).not.toThrow()
    expect(PieChart({ data, dataKey: 'amount', nameKey: 'label', aggregateExcept: '{{ picked }}' }).toJSON().aggregateExcept).toBe('{{ picked }}')
  })

  it('renders an Other slice from a reactive selection and an alert for bad rows', () => {
    const node = expectNode({ type: 'PieChart', data, dataKey: 'amount', nameKey: 'label', aggregateExcept: '{{ picked }}' })
    expect(queryAll(renderEl(node, makeRenderCtx({ picked: ['A'] })), 'path', SVGElement)).toHaveLength(2)
    const bad = renderEl(expectNode({ type: 'PieChart', data: [{ label: 'A', amount: 'x' }], dataKey: 'amount', nameKey: 'label', aggregateBelow: 0.2 }), makeRenderCtx())
    expect(bad.getAttribute('role')).toBe('alert')
  })
})

describe('WaterfallChart', () => {
  const data = [
    { label: 'Start', value: 10, total: true },
    { label: 'Sales', value: 5 },
    { label: 'Costs', value: -8 },
    { label: 'Reset', value: 4, total: true },
    { label: 'Loss', value: -6 },
    { label: 'End', value: 1, total: true },
  ]

  it('floats each change on the running total and resets at totals', () => {
    expect(waterfallBars(data, 'value', 'total').map(b => [b.start, b.end, b.category])).toEqual([
      [0, 10, 'total'], [10, 15, 'increase'], [15, 7, 'decrease'], [0, 4, 'total'], [4, -2, 'decrease'], [0, 1, 'total'],
    ])
  })

  it('serializes the upstream wire fields', () => {
    expect(WaterfallChart({ data, dataKey: 'value', nameKey: 'label', totalKey: 'total', increaseColor: '#111', showConnectors: false, valueFormat: 'currency' }).toJSON()).toEqual({
      type: 'WaterfallChart', data, dataKey: 'value', nameKey: 'label', totalKey: 'total', increaseColor: '#111', showConnectors: false, valueFormat: 'currency',
    })
  })

  it('draws one bar per row with category colors, connectors between bars and a category legend', () => {
    const el = renderEl(expectNode({ type: 'WaterfallChart', data, dataKey: 'value', nameKey: 'label', totalKey: 'total', increaseColor: '#111111', decreaseColor: '#222222', totalColor: '#333333' }), makeRenderCtx())
    const bars = queryAll(el, '.pf-waterfall-bar', SVGElement)
    expect(bars.map(b => b.getAttribute('fill'))).toEqual(['#333333', '#111111', '#222222', '#333333', '#222222', '#333333'])
    expect(queryAll(el, '.pf-waterfall-connector', SVGElement)).toHaveLength(data.length - 1)
    expect(queryAll(el, '.pf-chart-legend-item').map(i => i.textContent)).toEqual(['Increase', 'Decrease', 'Total'])
  })

  it('places a bar that crosses zero on both sides of the baseline', () => {
    const el = renderEl(expectNode({ type: 'WaterfallChart', data: [{ label: 'a', value: 3 }, { label: 'b', value: -5 }], dataKey: 'value', nameKey: 'label', showConnectors: false }), makeRenderCtx())
    const [up, down] = queryAll(el, '.pf-waterfall-bar', SVGElement).map(b => ({ y: Number(b.getAttribute('y')), h: Number(b.getAttribute('height')) }))
    expect(down.y).toBeLessThan(up.y + up.h + 0.001)
    expect(down.h).toBeGreaterThan(up.h)
    expect(queryAll(el, '.pf-waterfall-connector', SVGElement)).toHaveLength(0)
  })
})
