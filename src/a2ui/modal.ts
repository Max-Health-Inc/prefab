import type { ComponentJSON } from '../core/component.js'
import { textOf, toComponentJSON } from '../core/guards.js'
import type { EmitContext, Mapper } from './catalog.js'

/**
 * The Modal trigger for a prefab trigger node. A trigger Button has no onClick,
 * which the Button mapper refuses, so its label as Text keeps the Modal.
 */
function modalTrigger(triggerNode: ComponentJSON | undefined, fallback: string, ctx: EmitContext): string {
  const label = (triggerNode ? textOf(triggerNode, 'label', 'content') : undefined) ?? fallback
  return (triggerNode ? ctx.child(triggerNode) : undefined) ?? ctx.push({ component: 'Text', text: ctx.dyn(label) ?? label })
}

/** Dialogs and DropdownMenus read as A2UI Modals: a trigger that opens their content. */
export const MODAL_MAPPERS: Record<string, Mapper> = {
  Dialog: (node, ctx) => {
    const content = ctx.single(node.children)
    if (content == null) {
      ctx.note('unsupported', 'Dialog', 'no dialog body to render')
      return undefined
    }
    const trigger = modalTrigger(toComponentJSON(node.trigger), textOf(node, 'title') ?? 'Open', ctx)
    return { component: 'Modal', trigger, content }
  },
  DropdownMenu: (node, ctx) => {
    const children = Array.isArray(node.children) ? node.children : []
    const content = ctx.single(children.slice(1))
    if (content == null) {
      ctx.note('unsupported', 'DropdownMenu', 'no menu item could be rendered')
      return undefined
    }
    ctx.note('degraded', 'DropdownMenu', 'rendered as a Modal of buttons; A2UI Basic has no menu')
    return { component: 'Modal', trigger: modalTrigger(children.at(0), 'Menu', ctx), content }
  },
}
