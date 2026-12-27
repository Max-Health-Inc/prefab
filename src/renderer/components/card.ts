/**
 * Card component renderers — Card, CardHeader, CardTitle, etc.
 */

import { registerComponent, renderChildren, resolveStr, el } from '../engine.js'
import type { ComponentNode, RenderContext } from '../engine.js'
import { optionalString } from '../../core/guards.js'

export function registerCardComponents(): void {
  registerComponent('Card', renderCard)
  registerComponent('CardHeader', renderCardSection('pf-card-header'))
  registerComponent('CardTitle', renderCardText('pf-card-title', 'h3'))
  registerComponent('CardDescription', renderCardText('pf-card-description', 'p'))
  registerComponent('CardContent', renderCardSection('pf-card-content'))
  registerComponent('CardFooter', renderCardSection('pf-card-footer'))
}

function renderCard(node: ComponentNode, ctx: RenderContext): HTMLElement {
  const variant = optionalString(node.variant)
  const e = el('div', variant && variant !== 'default' ? `pf-card pf-card-variant-${variant}` : 'pf-card')
  renderChildren(node, e, ctx)
  return e
}

function renderCardSection(cls: string) {
  return (node: ComponentNode, ctx: RenderContext): HTMLElement => {
    const e = el('div', cls)
    renderChildren(node, e, ctx)
    return e
  }
}

function renderCardText(cls: string, tag: string) {
  return (node: ComponentNode, ctx: RenderContext): HTMLElement => {
    const e = document.createElement(tag)
    e.className = cls
    e.textContent = resolveStr(node.content, ctx)
    return e
  }
}
