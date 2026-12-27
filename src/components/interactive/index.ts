/**
 * Interactive components — Tabs, Accordion, Dialog, Popover, DropdownMenu, Tree, Tooltip, etc.
 */

import { Component, ContainerComponent, mergeCssClass } from '../../core/component.js'
import type { ComponentProps, ContainerProps, RxStr } from '../../core/component.js'
import type { Action } from '../../actions/types.js'
import { serializeCallbacks } from '../../actions/types.js'

/** Preferred side of the trigger for a floating surface. */
export type OverlaySide = 'top' | 'right' | 'bottom' | 'left'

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
  side?: OverlaySide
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

// ── DropdownMenu + DropdownMenuItem ──────────────────────────────────────────

export interface DropdownMenuProps extends ContainerProps {
  /** Preferred side of the trigger for the menu. Defaults to the bottom. */
  side?: OverlaySide
}

/** A button-triggered menu of contextual actions: the first child is the trigger, then `DropdownMenuItem`s. */
export function DropdownMenu(props?: DropdownMenuProps): ContainerComponent {
  const c = new ContainerComponent('DropdownMenu', props)
  c.getProps = () => ({ ...(props?.side && { side: props.side }) })
  return c
}

export interface DropdownMenuItemProps extends ComponentProps {
  /** Optional Lucide icon name. */
  icon?: string
  /** Whether the item can be activated. Accepts a reactive expression. */
  disabled?: boolean | RxStr
}

/** An action in a DropdownMenu; selecting it runs `onClick` and closes the menu. */
export function DropdownMenuItem(label: RxStr, props?: DropdownMenuItemProps): Component {
  const c = new Component('DropdownMenuItem', props)
  c.getProps = () => ({
    label,
    ...(props?.icon && { icon: props.icon }),
    disabled: props?.disabled ?? false,
  })
  return c
}

// ── Tree ─────────────────────────────────────────────────────────────────────

/** A labeled record in a tree, identified independently of its position. */
export interface TreeNode {
  /** Unique ID within the tree. */
  id: string
  /** Text shown for the row. Sibling labels can repeat. */
  label: RxStr
  /** ID of the parent. Omit for a root. */
  parentId?: string
  /** Lucide icon name. Defaults to folders for branches and documents for leaves. */
  icon?: string
  /** Set to false for a branch that only opens and closes. */
  selectable?: boolean
}

export interface TreeProps extends ComponentProps {
  /** Flat parent and child records, or a reactive list of them. */
  nodes: TreeNode[] | RxStr
  /** State key that holds the selected node ID. */
  name?: string
  /** Initial selected node ID. */
  value?: RxStr
  /** IDs of branches open on first render. */
  defaultExpanded?: string[]
  /** Set to false to keep every branch open. */
  collapsible?: boolean
  /** Show expansion carets. When hidden, activating a branch toggles it. */
  showCarets?: boolean
  /** Show folder, document and custom icons. */
  showIcons?: boolean
  /** Draw connecting lines between parents and children. */
  showLines?: boolean
  /** Actions to run when the selection changes; `$event` is the selected ID. */
  onChange?: Action | Action[]
}

/** Throws on duplicate IDs, empty labels, unknown parents and cycles; parents may follow their children. */
function validateTreeNodes(nodes: TreeNode[]): void {
  const parents = new Map<string, string | undefined>()
  for (const node of nodes) {
    if (!node.id) throw new Error('Tree node IDs must not be empty')
    if (typeof node.label === 'string' && !node.label.trim()) throw new Error('Tree labels must contain text')
    if (parents.has(node.id)) throw new Error('Tree node IDs must be unique')
    parents.set(node.id, node.parentId)
  }
  const checked = new Set<string>()
  for (const id of parents.keys()) {
    const path = new Set<string>()
    let current: string | undefined = id
    while (current !== undefined && !checked.has(current)) {
      if (!parents.has(current)) throw new Error(`Unknown tree parent "${current}"`)
      if (path.has(current)) throw new Error(`Cycle in tree at "${current}"`)
      path.add(current)
      current = parents.get(current)
    }
    for (const visited of path) checked.add(visited)
  }
}

/** Browse a hierarchy of records and select one by ID. */
export function Tree(props: TreeProps): Component {
  if (Array.isArray(props.nodes)) validateTreeNodes(props.nodes)
  const cssClass = mergeCssClass(
    props.showIcons === false && 'pf-tree-no-icons',
    props.showLines === false && 'pf-tree-no-lines',
    props.cssClass,
  )
  const c = new Component('Tree', { ...props, cssClass })
  c.getProps = () => ({
    nodes: props.nodes,
    ...(props.name !== undefined && { name: props.name }),
    ...(props.value !== undefined && { value: props.value }),
    ...(props.defaultExpanded !== undefined && { defaultExpanded: props.defaultExpanded }),
    ...(props.collapsible !== undefined && { collapsible: props.collapsible }),
    ...(props.showCarets !== undefined && { showCarets: props.showCarets }),
    ...(props.onChange && { onChange: serializeCallbacks(props.onChange) }),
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
