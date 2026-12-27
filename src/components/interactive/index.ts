/**
 * Interactive components — Tabs, Accordion, Dialog, Popover, Tooltip, etc.
 */

import { ContainerComponent, type Component } from '../../core/component.js'
import type { ContainerProps, RxStr } from '../../core/component.js'
import type { Action } from '../../actions/types.js'
import { serializeCallbacks } from '../../actions/types.js'

// ── Tabs + Tab ───────────────────────────────────────────────────────────────

export interface TabsProps extends ContainerProps {
  /** Tab open on first render: a `Tab` title, or a 0-based index. Defaults to the first. */
  defaultTab?: string | number
  /** State key holding the active tab's `value`; written before `onChange` runs. */
  name?: string
  /** `value` of the tab open when `name` holds nothing yet. */
  value?: string
  /** Runs after the active tab changes; `$event` is the new tab's value. */
  onChange?: Action | Action[]
}

export function Tabs(props?: TabsProps): ContainerComponent {
  const c = new ContainerComponent('Tabs', props)
  c.getProps = () => ({
    ...(props?.defaultTab !== undefined && { defaultTab: props.defaultTab }),
    ...(props?.name !== undefined && { name: props.name }),
    ...(props?.value !== undefined && { value: props.value }),
    ...(props?.onChange && { onChange: serializeCallbacks(props.onChange) }),
  })
  return c
}

export interface TabProps extends ContainerProps {
  title: string
  /** Identifies the tab in `Tabs` state; defaults to the title. */
  value?: string
}

export function Tab(props: TabProps): ContainerComponent {
  const c = new ContainerComponent('Tab', props)
  c.getProps = () => ({ title: props.title, ...(props.value !== undefined && { value: props.value }) })
  return c
}

// ── Accordion + AccordionItem ────────────────────────────────────────────────

export function Accordion(props?: ContainerProps): ContainerComponent {
  return new ContainerComponent('Accordion', props)
}

export interface AccordionItemProps extends ContainerProps {
  title: string
}

export function AccordionItem(props: AccordionItemProps): ContainerComponent {
  const c = new ContainerComponent('AccordionItem', props)
  c.getProps = () => ({ title: props.title })
  return c
}

// ── Dialog ───────────────────────────────────────────────────────────────────

export interface DialogProps extends ContainerProps {
  title?: string
  description?: string
  trigger?: Component
  name?: string
  dismissible?: boolean
}

export function Dialog(props: DialogProps): ContainerComponent {
  const c = new ContainerComponent('Dialog', props)
  c.getProps = () => ({
    ...(props.title && { title: props.title }),
    ...(props.description && { description: props.description }),
    ...(props.trigger && { trigger: props.trigger.toJSON() }),
    ...(props.name && { name: props.name }),
    ...(props.dismissible !== undefined && { dismissible: props.dismissible }),
  })
  return c
}

// ── Popover ──────────────────────────────────────────────────────────────────

export interface PopoverProps extends ContainerProps {
  title?: string
  description?: string
  side?: 'top' | 'right' | 'bottom' | 'left'
}

export function Popover(props: PopoverProps): ContainerComponent {
  const c = new ContainerComponent('Popover', props)
  c.getProps = () => ({
    ...(props.title && { title: props.title }),
    ...(props.description && { description: props.description }),
    ...(props.side && { side: props.side }),
  })
  return c
}

// ── Tooltip ──────────────────────────────────────────────────────────────────

export function Tooltip(content: RxStr, props?: ContainerProps): ContainerComponent {
  const c = new ContainerComponent('Tooltip', props)
  c.getProps = () => ({ content: String(content) })
  return c
}

// ── HoverCard ────────────────────────────────────────────────────────────────

export function HoverCard(content: RxStr, props?: ContainerProps): ContainerComponent {
  const c = new ContainerComponent('HoverCard', props)
  c.getProps = () => ({ content: String(content) })
  return c
}

// ── Carousel ─────────────────────────────────────────────────────────────────

export function Carousel(props?: ContainerProps): ContainerComponent {
  return new ContainerComponent('Carousel', props)
}
