/**
 * Card components — Card, CardHeader, CardTitle, CardContent, CardFooter, etc.
 */

import { ContainerComponent, Component } from '../../core/component.js'
import type { ContainerProps, ComponentProps, RxStr } from '../../core/component.js'

class CardTextComponent extends Component {
  constructor(type: string, readonly content: RxStr, props?: ComponentProps) {
    super(type, props)
  }
  getProps(): Record<string, unknown> {
    return { content: String(this.content) }
  }
}

// ── Card variants ────────────────────────────────────────────────────────────

export type CardVariant = 'default' | 'outline' | 'muted' | 'destructive' | 'ghost' | 'elevated'

export interface CardProps extends ContainerProps {
  /** Surface style, sent as the `pf-card-variant-*` class upstream renderers style too. */
  variant?: CardVariant
}

export function Card(props?: CardProps): ContainerComponent {
  const c = new ContainerComponent('Card', props)
  if (props?.variant && props.variant !== 'default') {
    const variantClass = `pf-card-variant-${props.variant}`
    c.cssClass = props.cssClass == null ? variantClass : `${variantClass} ${String(props.cssClass)}`
  }
  return c
}

export function CardHeader(props?: ContainerProps): ContainerComponent {
  return new ContainerComponent('CardHeader', props)
}

export function CardTitle(content: RxStr, props?: ComponentProps): Component {
  return new CardTextComponent('CardTitle', content, props)
}

export function CardDescription(content: RxStr, props?: ComponentProps): Component {
  return new CardTextComponent('CardDescription', content, props)
}

export function CardContent(props?: ContainerProps): ContainerComponent {
  return new ContainerComponent('CardContent', props)
}

export function CardFooter(props?: ContainerProps): ContainerComponent {
  return new ContainerComponent('CardFooter', props)
}
