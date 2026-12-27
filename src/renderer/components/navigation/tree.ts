import { el, makeDispatchCtx, registerComponent, resolveStr, resolveValue } from '../../engine.js'
import type { ComponentNode, RenderContext } from '../../engine.js'
import { dispatchActions, fireAndForget } from '../../actions.js'
import { isRecord, optionalString } from '../../../core/guards.js'
import { stringifyValue } from '../../../core/stringify.js'
import { isRxExpression } from '../../rx.js'
import { fillIcon } from '../../icons.js'
import { createWidgetMemory, markWidget, refocusAfter } from './widget-memory.js'

interface Branch {
  id: string
  label: string
  icon: string | undefined
  selectable: boolean
  children: Branch[]
  parent: Branch | undefined
}

interface Forest {
  roots: Branch[]
  invalid: boolean
}

/** Link complete rows in input order; malformed, duplicate, orphaned and cyclic rows are left out and flagged. */
export function buildForest(nodes: unknown, label: (value: unknown) => string = stringifyValue): Forest {
  const roots: Branch[] = []
  if (!Array.isArray(nodes)) return { roots, invalid: nodes != null && !isRxExpression(nodes) }
  let invalid = false
  const branches = new Map<string, Branch>()
  const parentIds = new Map<string, string>()
  for (const node of nodes) {
    const text = isRecord(node) && node.label != null ? label(node.label) : ''
    if (
      !isRecord(node) || typeof node.id !== 'string' || !node.id || !text.trim()
      || (node.parentId != null && typeof node.parentId !== 'string')
      || (node.selectable !== undefined && typeof node.selectable !== 'boolean')
      || branches.has(node.id)
    ) {
      invalid = true
      continue
    }
    branches.set(node.id, { id: node.id, label: text, icon: optionalString(node.icon), selectable: node.selectable !== false, children: [], parent: undefined })
    if (typeof node.parentId === 'string') parentIds.set(node.id, node.parentId)
  }
  for (const branch of branches.values()) {
    const parentId = parentIds.get(branch.id)
    const parent = parentId === undefined ? undefined : branches.get(parentId)
    if (parent) {
      branch.parent = parent
      parent.children.push(branch)
    } else if (parentId === undefined) {
      roots.push(branch)
    } else {
      invalid = true
    }
  }
  if (!invalid) invalid = flatten(roots).length !== branches.size
  return { roots, invalid }
}

/** Depth-first rows, descending only into open branches when `expanded` is given. */
export function flatten(roots: Branch[], expanded?: ReadonlySet<string>): Branch[] {
  const ordered: Branch[] = []
  const pending = [...roots].reverse()
  for (let branch = pending.pop(); branch !== undefined; branch = pending.pop()) {
    ordered.push(branch)
    if (expanded === undefined || expanded.has(branch.id)) {
      for (let i = branch.children.length - 1; i >= 0; i--) pending.push(branch.children[i])
    }
  }
  return ordered
}

interface TreeMemory {
  expanded: Set<string> | undefined
  selected: string | undefined
}

const treeMemory = createWidgetMemory<TreeMemory>(() => ({ expanded: undefined, selected: undefined }))

function treeKey(node: ComponentNode, forest: Forest): string {
  return `tree:${optionalString(node.name) ?? node.id ?? flatten(forest.roots).map(b => b.id).join('|')}`
}

function renderTree(node: ComponentNode, ctx: RenderContext): HTMLElement {
  const forest = buildForest(resolveValue(node.nodes, ctx), (value) => resolveStr(value, ctx))
  const collapsible = node.collapsible !== false
  const showCarets = collapsible && node.showCarets !== false
  const name = optionalString(node.name)
  const key = treeKey(node, forest)
  const memory = treeMemory.get(ctx.store, key)
  memory.expanded ??= new Set(Array.isArray(node.defaultExpanded) ? node.defaultExpanded.filter((id): id is string => typeof id === 'string') : [])
  const expanded = memory.expanded
  const initial = node.value != null ? resolveStr(node.value, ctx) : ''
  const selectedId = (): string | undefined => {
    const stored = name ? ctx.store.get(name) : memory.selected
    if (stored != null && stored !== '') return stringifyValue(stored)
    return initial === '' ? undefined : initial
  }

  const wrapper = el('div', showCarets ? 'pf-tree' : 'pf-tree pf-tree-no-carets')
  markWidget(wrapper, key)
  const list = el('ul', 'pf-tree-list')
  list.setAttribute('role', 'tree')
  const labelledBy = optionalString(node.ariaLabelledBy)
  if (labelledBy) list.setAttribute('aria-labelledby', labelledBy)
  else list.setAttribute('aria-label', node.ariaLabel != null ? resolveStr(node.ariaLabel, ctx) : 'Tree')
  wrapper.appendChild(list)

  const rows = new Map<string, HTMLLIElement>()
  let focusedId: string | undefined
  let typeahead = { query: '', time: 0 }
  const isOpen = (branch: Branch): boolean => branch.children.length > 0 && (!collapsible || expanded.has(branch.id))
  const visible = (): Branch[] => flatten(forest.roots, collapsible ? expanded : undefined)
  const focusRow = (id: string | undefined): void => { if (id !== undefined) rows.get(id)?.focus() }

  const toggle = (branch: Branch): void => {
    if (!collapsible || branch.children.length === 0) return
    if (!expanded.delete(branch.id)) expanded.add(branch.id)
    draw()
    focusRow(branch.id)
  }

  const activate = (branch: Branch): void => {
    if (branch.children.length > 0 && (!showCarets || !branch.selectable)) toggle(branch)
    if (!branch.selectable || branch.id === selectedId()) return
    memory.selected = branch.id
    if (name) ctx.store.set(name, branch.id)
    draw()
    focusRow(branch.id)
    if (node.onChange != null) {
      refocusAfter(key, root => root.querySelector<HTMLElement>('[role="treeitem"][tabindex="0"]'))
      fireAndForget(dispatchActions(node.onChange, { ...makeDispatchCtx(ctx), scope: { ...ctx.scope, $event: branch.id } }), 'onChange')
    }
  }

  const onKeyDown = (event: KeyboardEvent, branch: Branch): void => {
    if (event.target !== event.currentTarget || event.altKey || event.ctrlKey || event.metaKey || event.isComposing) return
    const order = visible()
    const index = order.findIndex(b => b.id === branch.id)
    switch (event.key) {
      case 'ArrowDown': focusRow(order[index + 1]?.id); break
      case 'ArrowUp': focusRow(order[index - 1]?.id); break
      case 'ArrowRight':
        if (isOpen(branch)) focusRow(branch.children[0]?.id)
        else toggle(branch)
        break
      case 'ArrowLeft':
        if (isOpen(branch) && collapsible) toggle(branch)
        else focusRow(branch.parent?.id)
        break
      case 'Home': focusRow(order[0]?.id); break
      case 'End': focusRow(order[order.length - 1]?.id); break
      case 'Enter':
      case ' ':
        activate(branch)
        break
      default: {
        if (event.key.length !== 1) return
        const char = event.key.toLocaleLowerCase()
        const query = event.timeStamp - typeahead.time < 500 && typeahead.query !== char ? typeahead.query + char : char
        typeahead = { query, time: event.timeStamp }
        for (let offset = 1; offset <= order.length; offset++) {
          const next = order[(index + offset) % order.length]
          if (next.label.toLocaleLowerCase().startsWith(query)) {
            focusRow(next.id)
            break
          }
        }
        event.preventDefault()
        return
      }
    }
    typeahead = { query: '', time: 0 }
    event.preventDefault()
  }

  const item = (branch: Branch, tabStop: string | undefined, selected: string | undefined): HTMLLIElement => {
    const li = document.createElement('li')
    li.className = 'pf-tree-item'
    li.setAttribute('role', 'treeitem')
    li.setAttribute('aria-label', branch.label)
    li.dataset.nodeId = branch.id
    if (branch.selectable) li.setAttribute('aria-selected', branch.id === selected ? 'true' : 'false')
    const open = isOpen(branch)
    if (branch.children.length > 0) li.setAttribute('aria-expanded', open ? 'true' : 'false')
    li.tabIndex = branch.id === tabStop ? 0 : -1
    li.addEventListener('focus', (e) => { if (e.target === li) focusedId = branch.id })
    li.addEventListener('keydown', (e) => { onKeyDown(e, branch) })
    rows.set(branch.id, li)

    const row = el('div', 'pf-tree-row')
    if (branch.selectable || (branch.children.length > 0 && collapsible)) row.dataset.interactive = 'true'
    row.addEventListener('click', () => {
      focusRow(branch.id)
      activate(branch)
    })
    if (showCarets) {
      const caret = el('span', 'pf-tree-chevron')
      caret.setAttribute('aria-hidden', 'true')
      if (branch.children.length > 0) {
        caret.dataset.branch = 'true'
        caret.addEventListener('click', (e) => {
          e.stopPropagation()
          toggle(branch)
        })
      }
      row.appendChild(caret)
    }
    const icon = el('span', 'pf-tree-icon')
    icon.setAttribute('aria-hidden', 'true')
    const glyph = branch.icon ?? (branch.children.length > 0 ? 'folder' : undefined)
    if (glyph !== undefined) fillIcon(icon, glyph)
    row.appendChild(icon)
    const text = el('span', 'pf-tree-label')
    text.textContent = branch.label
    row.appendChild(text)
    li.appendChild(row)

    if (open) {
      const group = el('ul', 'pf-tree-group')
      group.setAttribute('role', 'group')
      for (const child of branch.children) group.appendChild(item(child, tabStop, selected))
      li.appendChild(group)
    }
    return li
  }

  function draw(): void {
    rows.clear()
    const order = visible()
    const selected = selectedId()
    const shown = new Set(order.map(b => b.id))
    const tabStop = focusedId !== undefined && shown.has(focusedId)
      ? focusedId
      : selected !== undefined && shown.has(selected) ? selected : order[0]?.id
    list.replaceChildren(...forest.roots.map(root => item(root, tabStop, selected)))
  }

  list.addEventListener('focusout', (e) => {
    if (!(e.relatedTarget instanceof Node) || !list.contains(e.relatedTarget)) focusedId = undefined
  })
  draw()

  if (forest.invalid) {
    const message = el('p', 'pf-tree-message')
    message.setAttribute('role', 'status')
    message.textContent = 'The tree contains invalid items.'
    wrapper.appendChild(message)
  }
  return wrapper
}

export function registerTreeComponents(): void {
  registerComponent('Tree', renderTree)
}
