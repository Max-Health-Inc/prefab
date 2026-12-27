import { el, registerComponent, renderChildArray, resolveStr, resolveValue } from '../../engine.js'
import type { ComponentNode, RenderContext, RenderResult } from '../../engine.js'
import { renderTrigger } from '../interactive.js'
import { optionalString } from '../../../core/guards.js'
import { fillIcon } from '../../icons.js'
import { markWidget, refocusAfter } from './widget-memory.js'

const SIDES = ['top', 'right', 'bottom', 'left'] as const
const MENU_ITEM = '[role="menuitem"]'

let menuCount = 0

function menuKey(node: ComponentNode): string {
  if (node.id) return `menu:${node.id}`
  return `menu:${(node.children ?? []).map(child => optionalString(child.label) ?? child.type).join('|')}`
}

function renderDropdownMenu(node: ComponentNode, ctx: RenderContext): RenderResult {
  const wrapper = el('div', 'pf-dropdown-menu')
  const key = menuKey(node)
  markWidget(wrapper, key)
  const [triggerNode, ...itemNodes] = node.children ?? []
  const trigger = renderTrigger(triggerNode, ctx)
  const content = el('div', 'pf-dropdown-menu-content')
  content.id = `pf-menu-${String(++menuCount)}`
  content.setAttribute('role', 'menu')
  content.dataset.side = SIDES.find(side => side === node.side) ?? 'bottom'
  content.hidden = true
  renderChildArray(itemNodes, content, ctx)

  const labelledBy = optionalString(node.ariaLabelledBy)
  if (node.ariaLabel != null) content.setAttribute('aria-label', resolveStr(node.ariaLabel, ctx))
  else if (labelledBy) content.setAttribute('aria-labelledby', labelledBy)
  else if (trigger) {
    trigger.id ||= `${content.id}-trigger`
    content.setAttribute('aria-labelledby', trigger.id)
  }

  const items = (): HTMLButtonElement[] =>
    Array.from(content.querySelectorAll<HTMLButtonElement>(MENU_ITEM)).filter(item => !item.disabled)
  const isOpen = (): boolean => content.hidden !== true
  const setOpen = (open: boolean): void => {
    content.hidden = !open
    trigger?.setAttribute('aria-expanded', open ? 'true' : 'false')
  }
  const openAt = (pick: (list: HTMLButtonElement[]) => HTMLButtonElement | undefined): void => {
    setOpen(true)
    pick(items())?.focus()
  }
  const close = (returnFocus: boolean): void => {
    if (!isOpen()) return
    setOpen(false)
    if (returnFocus) trigger?.focus()
  }
  const move = (step: number): void => {
    const list = items()
    if (list.length === 0) return
    const current = list.findIndex(item => item === document.activeElement)
    list[(current + step + list.length) % list.length]?.focus()
  }

  if (trigger) {
    trigger.setAttribute('aria-haspopup', 'menu')
    trigger.setAttribute('aria-controls', content.id)
    trigger.setAttribute('aria-expanded', 'false')
    trigger.addEventListener('click', (e) => {
      e.stopPropagation()
      if (isOpen()) close(false)
      else openAt(list => list[0])
    })
    trigger.addEventListener('keydown', (e) => {
      if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return
      e.preventDefault()
      openAt(list => e.key === 'ArrowDown' ? list[0] : list[list.length - 1])
    })
    wrapper.appendChild(trigger)
  }

  content.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown') move(1)
    else if (e.key === 'ArrowUp') move(-1)
    else if (e.key === 'Home') items()[0]?.focus()
    else if (e.key === 'End') items().at(-1)?.focus()
    else if (e.key === 'Escape') close(true)
    else if (e.key === 'Tab') { close(false); return }
    else if (e.key.length === 1 && e.key !== ' ' && !e.ctrlKey && !e.metaKey && !e.altKey) {
      const list = items()
      const start = list.findIndex(item => item === document.activeElement)
      const char = e.key.toLocaleLowerCase()
      for (let offset = 1; offset <= list.length; offset++) {
        const next = list[(start + offset) % list.length]
        if (next.textContent.trim().toLocaleLowerCase().startsWith(char)) {
          next.focus()
          break
        }
      }
    } else return
    e.preventDefault()
  })
  content.addEventListener('click', (e) => {
    const item = e.target instanceof Element ? e.target.closest(MENU_ITEM) : null
    if (!(item instanceof HTMLButtonElement) || item.disabled) return
    close(true)
    refocusAfter(key, root => root.querySelector<HTMLElement>('[aria-haspopup="menu"]'))
  })
  wrapper.appendChild(content)

  const onDocumentClick = (e: MouseEvent): void => {
    if (e.target instanceof Node && !wrapper.contains(e.target)) close(false)
  }
  const onCloseOverlay = (): void => { close(false) }
  document.addEventListener('click', onDocumentClick)
  document.addEventListener('prefab:close-overlay', onCloseOverlay)
  return {
    element: wrapper,
    destroy: () => {
      document.removeEventListener('click', onDocumentClick)
      document.removeEventListener('prefab:close-overlay', onCloseOverlay)
    },
  }
}

function renderDropdownMenuItem(node: ComponentNode, ctx: RenderContext): HTMLElement {
  const item = document.createElement('button')
  item.type = 'button'
  item.className = 'pf-dropdown-menu-item'
  item.setAttribute('role', 'menuitem')
  item.tabIndex = -1
  const disabled = resolveValue(node.disabled, ctx)
  item.disabled = disabled === true || disabled === 'true'
  const icon = optionalString(node.icon)
  if (icon) {
    const glyph = el('span', 'pf-dropdown-menu-icon')
    glyph.setAttribute('aria-hidden', 'true')
    fillIcon(glyph, icon)
    item.appendChild(glyph)
  }
  item.appendChild(document.createTextNode(resolveStr(node.label, ctx)))
  if (node.ariaLabel != null) item.setAttribute('aria-label', resolveStr(node.ariaLabel, ctx))
  return item
}

export function registerMenuComponents(): void {
  registerComponent('DropdownMenu', renderDropdownMenu)
  registerComponent('DropdownMenuItem', renderDropdownMenuItem)
}
