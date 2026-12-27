/**
 * @happy-dom
 */

import { afterEach, beforeEach, describe, expect, it } from 'bun:test'
import { DataTable, DropdownMenu, DropdownMenuItem, Tree, Button, SetState, Text } from '../src/index'
import { renderNode } from '../src/renderer/engine'
import type { ComponentNode, RenderContext } from '../src/renderer/engine'
import { registerAllComponents } from '../src/renderer/components/index'
import { buildForest } from '../src/renderer/components/navigation/tree'
import { emitA2UI } from '../src/a2ui/emit'
import { expectNode, keydown, makeRenderCtx, query, queryAll } from './helpers/render'

beforeEach(() => { registerAllComponents() })
afterEach(() => { document.body.replaceChildren() })

/** Mount a view the way the app does: every rerender rebuilds the whole tree from state. */
function mount(view: ComponentNode, state: Record<string, unknown> = {}): { root: HTMLElement; ctx: RenderContext } {
  const root = document.createElement('div')
  document.body.appendChild(root)
  const base = makeRenderCtx(state)
  const ctx: RenderContext = { ...base, rerender: () => { root.replaceChildren(renderNode(view, ctx)) } }
  root.appendChild(renderNode(view, ctx))
  return { root, ctx }
}

const flush = (): Promise<void> => new Promise(resolve => setTimeout(resolve, 0))
const item = (root: ParentNode, label: string, index = 0): HTMLElement =>
  queryAll(root, `[role="treeitem"][aria-label="${label}"]`)[index]

const BRANCHES = [
  { id: 'notes', label: 'Notes', parentId: 'library' },
  { id: 'library', label: 'Library', selectable: false },
  { id: 'draft', label: 'Draft', parentId: 'library' },
  { id: 'archive', label: 'Archive' },
  { id: 'old-notes', label: 'Notes', parentId: 'archive' },
  { id: 'other-notes', label: 'Notes', parentId: 'archive' },
]

describe('Tree', () => {
  it('navigates and expands without selecting until activation', async () => {
    const { root, ctx } = mount(expectNode({
      type: 'Tree', id: 'library-tree', ariaLabel: 'Documents', nodes: BRANCHES, name: 'active',
      onChange: { action: 'setState', key: 'dispatched', value: '{{ $event }}' },
    }), { active: '' })
    const tree = query(root, '[role="tree"]')
    expect(tree.getAttribute('aria-label')).toBe('Documents')
    expect(query(root, '.pf-tree').id).toBe('library-tree')
    const library = item(root, 'Library')
    expect(library.tabIndex).toBe(0)
    expect(library.hasAttribute('aria-selected')).toBe(false)
    expect(library.getAttribute('aria-expanded')).toBe('false')

    library.focus()
    keydown(library, 'ArrowRight')
    expect(item(root, 'Library').getAttribute('aria-expanded')).toBe('true')
    expect(document.activeElement).toBe(item(root, 'Library'))
    keydown(item(root, 'Library'), 'ArrowRight')
    expect(document.activeElement).toBe(item(root, 'Notes'))
    expect(item(root, 'Notes').getAttribute('aria-selected')).toBe('false')
    keydown(item(root, 'Notes'), 'ArrowDown')
    expect(document.activeElement).toBe(item(root, 'Draft'))
    keydown(item(root, 'Draft'), 'ArrowUp')
    expect(document.activeElement).toBe(item(root, 'Notes'))
    keydown(item(root, 'Notes'), 'ArrowDown')
    keydown(item(root, 'Draft'), ' ')
    await flush()
    expect(ctx.store.get('active')).toBe('draft')
    expect(ctx.store.get('dispatched')).toBe('draft')
    expect(item(root, 'Draft').getAttribute('aria-selected')).toBe('true')
    expect(document.activeElement).toBe(item(root, 'Draft'))

    keydown(item(root, 'Draft'), 'ArrowLeft')
    expect(document.activeElement).toBe(item(root, 'Library'))
    keydown(item(root, 'Library'), 'ArrowLeft')
    expect(item(root, 'Library').getAttribute('aria-expanded')).toBe('false')
    expect(queryAll(root, '[aria-label="Draft"]')).toHaveLength(0)
    keydown(item(root, 'Library'), 'End')
    expect(document.activeElement).toBe(item(root, 'Archive'))
    keydown(item(root, 'Archive'), 'l')
    expect(document.activeElement).toBe(item(root, 'Library'))
    keydown(item(root, 'Library'), 'Home')
    expect(document.activeElement).toBe(item(root, 'Library'))
  })

  it('clicks branch rows and carets independently of selection', () => {
    const { root } = mount(expectNode({ type: 'Tree', ariaLabel: 'Documents', nodes: BRANCHES }))
    query(item(root, 'Library'), '.pf-tree-row').click()
    expect(item(root, 'Library').getAttribute('aria-expanded')).toBe('true')
    query(item(root, 'Archive'), '.pf-tree-chevron').click()
    expect(item(root, 'Archive').getAttribute('aria-expanded')).toBe('true')
    expect(item(root, 'Archive').getAttribute('aria-selected')).toBe('false')
    query(item(root, 'Archive'), '.pf-tree-row').click()
    expect(item(root, 'Archive').getAttribute('aria-selected')).toBe('true')
    expect(item(root, 'Archive').getAttribute('aria-expanded')).toBe('true')
    query(item(root, 'Notes', 2), '.pf-tree-row').click()
    expect(queryAll(root, '[aria-label="Notes"]').map(n => n.getAttribute('aria-selected'))).toEqual(['false', 'false', 'true'])
  })

  it('keeps expansion and selection by ID when reactive nodes are replaced, and flags invalid rows', () => {
    const view = expectNode({ type: 'Tree', ariaLabel: 'Documents', nodes: '{{ items }}', name: 'picked', defaultExpanded: ['archive'] })
    const { root, ctx } = mount(view, { items: BRANCHES })
    query(item(root, 'Notes', 0), '.pf-tree-row').click()
    expect(ctx.store.get('picked')).toBe('old-notes')
    ctx.store.set('items', [
      { id: 'cyclic-a', label: 'Cycle A', parentId: 'cyclic-b' },
      { id: 'cyclic-b', label: 'Cycle B', parentId: 'cyclic-a' },
      ...[...BRANCHES].reverse(),
      { id: 'orphan', label: 'Orphan', parentId: 'pending' },
    ])
    ctx.rerender()
    expect(item(root, 'Archive').getAttribute('aria-expanded')).toBe('true')
    const notes = queryAll(item(root, 'Archive'), '[aria-label="Notes"]')
    expect(notes.find(n => n.dataset.nodeId === 'old-notes')?.getAttribute('aria-selected')).toBe('true')
    expect(queryAll(root, '[aria-label="Orphan"], [aria-label^="Cycle"]')).toHaveLength(0)
    expect(query(root, '[role="status"]').textContent).toBe('The tree contains invalid items.')
  })

  it('keeps every branch open when not collapsible', () => {
    const { root } = mount(expectNode({ type: 'Tree', nodes: BRANCHES, collapsible: false }))
    expect(queryAll(root, '[role="treeitem"]')).toHaveLength(BRANCHES.length)
    expect(queryAll(root, '.pf-tree-chevron')).toHaveLength(0)
  })

  it('renders nothing for an unresolved reference and flags non-list nodes', () => {
    expect(buildForest('{{ later }}')).toEqual({ roots: [], invalid: false })
    expect(buildForest(42).invalid).toBe(true)
  })

  it('validates the hierarchy when authored and serializes the wire fields', () => {
    expect(() => Tree({ nodes: [{ id: 'a', label: 'A' }, { id: 'a', label: 'B' }] })).toThrow(/unique/)
    expect(() => Tree({ nodes: [{ id: 'x', label: 'X', parentId: 'unknown' }] })).toThrow(/Unknown tree parent/)
    expect(() => Tree({ nodes: [{ id: 'a', label: 'A', parentId: 'b' }, { id: 'b', label: 'B', parentId: 'a' }] })).toThrow(/Cycle/)
    expect(() => Tree({ nodes: [{ id: 'n', label: '  ' }] })).toThrow(/labels must contain text/)
    const deep = Array.from({ length: 1500 }, (_, n) => ({ id: String(n), label: String(n), ...(n > 0 && { parentId: String(n - 1) }) })).reverse()
    expect(() => Tree({ nodes: deep })).not.toThrow()
    expect(Tree({
      name: 'current', value: 'task', defaultExpanded: ['team'], showIcons: false,
      nodes: [{ id: 'task', parentId: 'team', label: 'Planning' }, { id: 'team', label: 'Planning', selectable: false }],
      onChange: new SetState('opened', '{{ $event }}'),
    }).toJSON()).toEqual({
      type: 'Tree', cssClass: 'pf-tree-no-icons', name: 'current', value: 'task', defaultExpanded: ['team'],
      nodes: [{ id: 'task', parentId: 'team', label: 'Planning' }, { id: 'team', label: 'Planning', selectable: false }],
      onChange: { action: 'setState', key: 'opened', value: '{{ $event }}' },
    })
    expect(Tree({ nodes: '{{ records }}' }).toJSON().nodes).toBe('{{ records }}')
  })
})

describe('DropdownMenu', () => {
  const MENU = expectNode({
    type: 'Column',
    children: [
      {
        type: 'DropdownMenu',
        children: [
          { type: 'Button', label: 'Document actions', size: 'icon', icon: 'moreHoriz' },
          { type: 'DropdownMenuItem', label: 'Rename' },
          {
            type: 'DropdownMenuItem', label: 'Archive',
            onClick: [
              { action: 'setState', key: 'status', value: 'Archived' },
              { action: 'setState', key: 'count', value: '{{ count + 1 }}' },
            ],
          },
          { type: 'DropdownMenuItem', label: 'Publish', disabled: '{{ !canPublish }}', onClick: { action: 'setState', key: 'status', value: 'Published' } },
        ],
      },
      { type: 'Text', content: '{{ status }} ({{ count }})' },
    ],
  })
  const trigger = (root: ParentNode): HTMLButtonElement => query(root, '[aria-haspopup="menu"]', HTMLButtonElement)
  const menuItem = (root: ParentNode, label: string): HTMLButtonElement => {
    const found = queryAll(root, '[role="menuitem"]', HTMLButtonElement).find(i => i.textContent === label)
    if (!found) throw new TypeError(`no menu item ${label}`)
    return found
  }

  it('supports keyboard actions and restores trigger focus', async () => {
    const { root, ctx } = mount(MENU, { status: 'No action selected', count: 0, canPublish: false })
    const menu = query(root, '[role="menu"]')
    expect(trigger(root).getAttribute('aria-expanded')).toBe('false')
    expect(menu.getAttribute('aria-labelledby')).toBe(trigger(root).id)
    trigger(root).focus()
    keydown(trigger(root), 'ArrowDown')
    expect(menu.hidden).toBe(false)
    expect(document.activeElement).toBe(menuItem(root, 'Rename'))
    keydown(menuItem(root, 'Rename'), 'ArrowDown')
    expect(document.activeElement).toBe(menuItem(root, 'Archive'))
    expect(menuItem(root, 'Publish').disabled).toBe(true)
    keydown(menuItem(root, 'Archive'), 'ArrowDown')
    expect(document.activeElement).toBe(menuItem(root, 'Rename'))
    keydown(menuItem(root, 'Rename'), 'Escape')
    expect(menu.hidden).toBe(true)
    expect(document.activeElement).toBe(trigger(root))

    trigger(root).click()
    keydown(menuItem(root, 'Rename'), 'a')
    expect(document.activeElement).toBe(menuItem(root, 'Archive'))
    menuItem(root, 'Archive').click()
    await flush()
    expect(ctx.store.get('status')).toBe('Archived')
    expect(query(root, '.pf-text').textContent).toBe('Archived (1)')
    expect(query(root, '[role="menu"]').hidden).toBe(true)
    expect(document.activeElement).toBe(trigger(root))

    trigger(root).click()
    menuItem(root, 'Publish').click()
    await flush()
    expect(ctx.store.get('status')).toBe('Archived')
  })

  it('opens on ArrowUp at the last enabled item, closes on outside clicks and honours side', () => {
    const { root } = mount(expectNode({
      type: 'DropdownMenu', side: 'left',
      children: [{ type: 'Button', label: 'More' }, { type: 'DropdownMenuItem', label: 'One' }, { type: 'DropdownMenuItem', label: 'Two' }],
    }))
    const menu = query(root, '[role="menu"]')
    expect(menu.dataset.side).toBe('left')
    keydown(trigger(root), 'ArrowUp')
    expect(document.activeElement).toBe(menuItem(root, 'Two'))
    document.body.click()
    expect(menu.hidden).toBe(true)
  })

  it('serializes the upstream wire shape', () => {
    const json = DropdownMenu({ side: 'left', children: [
      Button('Actions'),
      DropdownMenuItem('Archive', { onClick: new SetState('archived', true) }),
      DropdownMenuItem('Rename', { icon: 'pencil', disabled: true }),
    ] }).toJSON()
    expect(json.side).toBe('left')
    expect(json.children?.slice(1)).toEqual([
      { type: 'DropdownMenuItem', label: 'Archive', disabled: false, onClick: { action: 'setState', key: 'archived', value: true } },
      { type: 'DropdownMenuItem', label: 'Rename', icon: 'pencil', disabled: true },
    ])
    expect(DropdownMenuItem('Send', { disabled: '{{ !ready }}' }).toJSON().disabled).toBe('{{ !ready }}')
  })

  it('emits an A2UI Modal of buttons', () => {
    const { messages, diagnostics } = emitA2UI({ $prefab: { version: '0.3' }, view: DropdownMenu({ children: [
      Button('Actions'),
      DropdownMenuItem('Archive', { onClick: new SetState('archived', true) }),
    ] }).toJSON() })
    expect(JSON.stringify(messages)).toContain('"component":"Modal"')
    expect(diagnostics.some(d => d.subject === 'DropdownMenu' && d.kind === 'degraded')).toBe(true)
  })
})

describe('DataTable row details and search placeholder', () => {
  const columns = [{ key: 'name', header: 'Name' }]

  it('names the expand toggle from the row, not state, and tracks expansion', () => {
    const { root } = mount(expectNode({
      type: 'DataTable', columns, expandLabel: 'crew member {{ name }}',
      rows: [{ name: 'Arthur Dent', _detail: { type: 'Text', content: 'Towel owner' } }, { name: 'Ford' }],
    }), { name: 'Zaphod' })
    const toggles = queryAll(root, 'button[aria-expanded]', HTMLButtonElement)
    expect(toggles).toHaveLength(1)
    const toggle = toggles[0]
    const detail = query(root, '.pf-datatable-detail-row')
    expect(toggle.getAttribute('aria-label')).toBe('Expand crew member Arthur Dent')
    expect(toggle.getAttribute('aria-expanded')).toBe('false')
    expect(detail.hidden).toBe(true)
    toggle.click()
    expect(toggle.getAttribute('aria-label')).toBe('Collapse crew member Arthur Dent')
    expect(toggle.getAttribute('aria-expanded')).toBe('true')
    expect(detail.hidden).toBe(false)
    expect(detail.textContent).toBe('Towel owner')
  })

  it('keeps snake_case and underscore keys of row records as written', () => {
    const { root } = mount(expectNode({ type: 'DataTable', columns: [{ key: 'first_name' }, { key: '_id' }], rows: [{ first_name: 'Ada', _id: 7 }] }))
    expect(queryAll(root, '.pf-datatable-td').map(td => td.textContent)).toEqual(['Ada', '7'])
  })

  it('names the toggle generically without a label', () => {
    const { root } = mount(expectNode({ type: 'DataTable', columns, expandLabel: null, rows: [{ name: 'A', _detail: { type: 'Text' } }] }))
    expect(query(root, 'button[aria-expanded]').getAttribute('aria-label')).toBe('Expand row')
  })

  it('uses searchPlaceholder and serializes both fields', () => {
    const { root } = mount(expectNode({ type: 'DataTable', columns, rows: [], search: true, searchPlaceholder: 'Buscar contactos...' }))
    expect(query(root, '.pf-datatable-search', HTMLInputElement).placeholder).toBe('Buscar contactos...')
    const json = DataTable({ columns, rows: [{ name: 'Alice', _detail: Text('Details') }], searchPlaceholder: 'Find', expandLabel: '{{ name }}' }).toJSON()
    expect(json.searchPlaceholder).toBe('Find')
    expect(json.expandLabel).toBe('{{ name }}')
    expect(json.rows).toEqual([{ name: 'Alice', _detail: { type: 'Text', content: 'Details' } }])
    expect('expandLabel' in DataTable({ columns, rows: [] }).toJSON()).toBe(false)
  })
})
