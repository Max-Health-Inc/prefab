import { textOf } from '../core/guards.js'
import type { Mapper } from './catalog.js'

/** A DropdownMenu reads as a Modal: its trigger opens a column of the items, each a Button. */
export const MENU_MAPPERS: Record<string, Mapper> = {
  DropdownMenu: (node, ctx) => {
    const children = Array.isArray(node.children) ? node.children : []
    const triggerNode = children.at(0)
    const content = ctx.single(children.slice(1))
    if (content == null) {
      ctx.note('unsupported', 'DropdownMenu', 'no menu item could be rendered')
      return undefined
    }
    const label = (triggerNode ? textOf(triggerNode, 'label', 'content') : undefined) ?? 'Menu'
    const trigger = (triggerNode ? ctx.child(triggerNode) : undefined)
      ?? ctx.push({ component: 'Text', text: ctx.dyn(label) ?? label })
    ctx.note('degraded', 'DropdownMenu', 'rendered as a Modal of buttons; A2UI Basic has no menu')
    return { component: 'Modal', trigger, content }
  },
}
