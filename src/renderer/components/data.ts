/**
 * Data display renderers — Badge, Metric, Progress, Separator, Sparkline, etc.
 */

import { registerComponent, resolveStr, resolveValue, el } from '../engine.js'
import type { ComponentNode, RenderContext } from '../engine.js'
import { optionalNumber, optionalString } from '../../core/guards.js'
import { svgEl } from './charts/helpers.js'
import { chartHeight, chartValues } from './charts/props.js'
import { fillIcon } from '../icons.js'

export function registerDataComponents(): void {
  registerComponent('Badge', renderBadge)
  registerComponent('Dot', renderDot)
  registerComponent('Metric', renderMetric)
  registerComponent('Ring', renderRing)
  registerComponent('Progress', renderProgress)
  registerComponent('Separator', renderSeparator)
  registerComponent('Loader', renderLoader)
  registerComponent('Icon', renderIcon)
  registerComponent('Sparkline', renderSparkline)
}

function renderBadge(node: ComponentNode, ctx: RenderContext): HTMLElement {
  const e = el('span', 'pf-badge')
  const variant = optionalString(node.variant) ?? 'default'
  e.setAttribute('data-variant', variant)
  e.textContent = resolveStr(node.label ?? node.content, ctx)
  return e
}

function renderDot(node: ComponentNode, _ctx: RenderContext): HTMLElement {
  const e = el('span', 'pf-dot')
  const color = optionalString(node.color)
  if (color != null) e.style.backgroundColor = color
  return e
}

function renderMetric(node: ComponentNode, ctx: RenderContext): HTMLElement {
  const e = el('div', 'pf-metric')

  const label = el('div', 'pf-metric-label')
  label.textContent = resolveStr(node.label, ctx)
  e.appendChild(label)

  const row = el('div', 'pf-metric-row')
  const value = el('div', 'pf-metric-value')
  value.textContent = resolveStr(node.value, ctx)
  row.appendChild(value)

  if (node.delta != null) {
    const delta = el('span', 'pf-metric-delta')
    const trend = optionalString(node.trend)
    const arrow = trend === 'up' ? '↑ ' : trend === 'down' ? '↓ ' : ''
    delta.textContent = arrow + resolveStr(node.delta, ctx)
    delta.setAttribute('data-sentiment', optionalString(node.trendSentiment) ?? 'neutral')
    row.appendChild(delta)
  }
  e.appendChild(row)

  if (node.description != null) {
    const desc = el('div', 'pf-metric-desc')
    desc.textContent = resolveStr(node.description, ctx)
    e.appendChild(desc)
  }

  return e
}

function renderRing(node: ComponentNode, ctx: RenderContext): HTMLElement {
  const e = el('div', 'pf-ring')
  e.setAttribute('data-variant', optionalString(node.variant) ?? 'default')
  const size = optionalNumber(node.size) ?? 80
  const thickness = optionalNumber(node.thickness) ?? 8
  const rawValue = Number(resolveValue(node.value, ctx) ?? 0)
  const value = Math.max(0, Math.min(100, rawValue))
  const radius = (size - thickness) / 2
  const circumference = 2 * Math.PI * radius
  const offset = circumference * (1 - value / 100)

  const svg = svgEl('svg', { width: size, height: size, viewBox: `0 0 ${size} ${size}` })
  const ring = { cx: size / 2, cy: size / 2, r: radius, fill: 'none', 'stroke-width': thickness }
  const bgCircle = svgEl('circle', { ...ring, class: 'pf-ring-track', stroke: 'var(--muted, #e5e7eb)' })
  const fgCircle = svgEl('circle', {
    ...ring,
    class: 'pf-ring-fill',
    stroke: 'var(--primary, #3b82f6)',
    'stroke-dasharray': circumference,
    'stroke-dashoffset': offset,
    'stroke-linecap': 'round',
  })

  svg.appendChild(bgCircle)
  svg.appendChild(fgCircle)
  e.appendChild(svg)
  e.setAttribute('role', 'img')
  e.setAttribute('aria-label', `${String(value)}%`)

  if (node.label != null) {
    const label = el('div', 'pf-ring-label')
    label.textContent = resolveStr(node.label, ctx)
    e.appendChild(label)
  }
  return e
}

function renderProgress(node: ComponentNode, ctx: RenderContext): HTMLElement {
  const e = el('div', 'pf-progress')
  e.setAttribute('role', 'progressbar')
  e.setAttribute('data-variant', optionalString(node.variant) ?? 'default')
  const value = Number(resolveValue(node.value, ctx) ?? 0)
  const max = optionalNumber(node.max) ?? 100
  const pct = max > 0 ? Math.max(0, Math.min(100, (value / max) * 100)) : 0
  e.setAttribute('aria-valuenow', String(value))
  e.setAttribute('aria-valuemin', '0')
  e.setAttribute('aria-valuemax', String(max))

  const fill = el('div', 'pf-progress-fill')
  fill.style.width = `${pct}%`
  e.appendChild(fill)

  return e
}

function renderSeparator(node: ComponentNode, _ctx: RenderContext): HTMLElement {
  const e = document.createElement('hr')
  e.className = 'pf-separator'
  if (node.orientation === 'vertical') {
    e.setAttribute('data-orientation', 'vertical')
    e.setAttribute('aria-orientation', 'vertical')
  }
  return e
}

function renderLoader(_node: ComponentNode, _ctx: RenderContext): HTMLElement {
  const e = el('div', 'pf-loader')
  e.setAttribute('role', 'status')
  e.setAttribute('aria-label', 'Loading')
  return e
}

function renderIcon(node: ComponentNode, ctx: RenderContext): HTMLElement {
  const e = el('span', 'pf-icon')
  fillIcon(e, resolveStr(node.name ?? node.content, ctx))
  return e
}

function renderSparkline(node: ComponentNode, ctx: RenderContext): HTMLElement {
  const e = el('div', 'pf-sparkline')
  const data = chartValues(node, ctx) ?? []
  if (data.length === 0) return e

  const w = optionalNumber(node.width) ?? 120
  const h = chartHeight(node, 32, ctx)
  const max = Math.max(...data)
  const min = Math.min(...data)
  const range = max - min || 1

  const svg = svgEl('svg', { width: w, height: h, viewBox: `0 0 ${w} ${h}` })

  const divisor = data.length > 1 ? data.length - 1 : 1
  const points = data.map((v, i) => {
    const x = (i / divisor) * w
    const y = h - ((v - min) / range) * (h - 4) - 2
    return `${x},${y}`
  }).join(' ')

  svg.appendChild(svgEl('polyline', { points, fill: 'none', stroke: 'var(--primary, #3b82f6)', 'stroke-width': 1.5 }))
  e.appendChild(svg)

  return e
}
