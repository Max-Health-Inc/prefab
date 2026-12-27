/**
 * Table component renderers — Table, TableHead, TableBody, TableRow, DataTable, etc.
 *
 * prefab names the `<thead>` section TableHead and the `<th>` cell TableHeader, the
 * reverse of shadcn/ui. Generated payloads use either, so each of the two renders by
 * shape: with children it is the section, with only `content` it is the cell.
 */

import { registerComponent, renderChildren, renderNode, resolveStr, resolveValue, el, makeDispatchCtx } from '../engine.js'
import type { ComponentNode, RenderContext } from '../engine.js'
import { dispatchActions, fireAndForget } from '../actions.js'
import { stringifyValue } from '../../core/stringify.js'
import { isRecord, optionalString, recordList } from '../../core/guards.js'
import { isComponentNode, nodeList } from '../node-guard.js'

export function registerTableComponents(): void {
  registerComponent('Table', renderTable)
  registerComponent('TableHead', (node, ctx) => isSection(node) ? renderSection('thead', node, ctx) : renderHeaderCell(node, ctx))
  registerComponent('TableHeader', (node, ctx) => isSection(node) ? renderSection('thead', node, ctx) : renderHeaderCell(node, ctx))
  registerComponent('TableBody', (node, ctx) => renderSection('tbody', node, ctx))
  registerComponent('TableFooter', (node, ctx) => renderSection('tfoot', node, ctx))
  registerComponent('TableRow', renderTableRow)
  registerComponent('TableCell', renderTableCell)
  registerComponent('TableCaption', renderTableCaption)
  registerComponent('ExpandableRow', renderExpandableRow)
  registerComponent('DataTable', renderDataTable)
}

function isSection(node: ComponentNode): boolean {
  return (node.children?.length ?? 0) > 0
}

function renderTable(node: ComponentNode, ctx: RenderContext): HTMLElement {
  const table = document.createElement('table')
  table.className = node.striped === true ? 'pf-table pf-table-striped' : 'pf-table'
  renderChildren(node, table, ctx)
  const caption = Array.from(table.children).find(c => c.tagName === 'CAPTION')
  if (caption && caption !== table.firstChild) table.insertBefore(caption, table.firstChild)
  return table
}

function renderSection(tag: 'thead' | 'tbody' | 'tfoot', node: ComponentNode, ctx: RenderContext): HTMLElement {
  const e = document.createElement(tag)
  e.className = `pf-${tag}`
  renderChildren(node, e, ctx)
  return e
}

function renderTableRow(node: ComponentNode, ctx: RenderContext): HTMLElement {
  const tr = document.createElement('tr')
  tr.className = 'pf-table-row'
  renderChildren(node, tr, ctx)
  return tr
}

function renderHeaderCell(node: ComponentNode, ctx: RenderContext): HTMLElement {
  const th = document.createElement('th')
  th.className = 'pf-table-header'
  th.setAttribute('scope', 'col')
  th.textContent = resolveStr(node.content, ctx)
  return th
}

function renderTableCell(node: ComponentNode, ctx: RenderContext): HTMLElement {
  const td = document.createElement('td')
  td.className = 'pf-table-cell'
  if (node.colSpan != null) td.colSpan = Number(node.colSpan)
  if (node.rowSpan != null) td.rowSpan = Number(node.rowSpan)
  if (node.content != null && !isSection(node)) td.textContent = resolveStr(node.content, ctx)
  else renderChildren(node, td, ctx)
  return td
}

function renderTableCaption(node: ComponentNode, ctx: RenderContext): HTMLElement {
  const caption = document.createElement('caption')
  caption.className = 'pf-table-caption'
  caption.textContent = resolveStr(node.content, ctx)
  return caption
}

function renderExpandableRow(node: ComponentNode, ctx: RenderContext): HTMLElement {
  const wrapper = el('div', 'pf-expandable-row')
  const summary = el('div', 'pf-expandable-row-summary')
  summary.setAttribute('role', 'button')
  summary.setAttribute('aria-expanded', 'false')
  summary.tabIndex = 0

  summary.appendChild(el('span', 'pf-expandable-arrow'))
  if (typeof node.summary === 'string') {
    const text = el('span')
    text.textContent = resolveStr(node.summary, ctx)
    summary.appendChild(text)
  } else {
    for (const sn of nodeList(node.summary)) summary.appendChild(renderNode(sn, ctx))
  }

  const detail = el('div', 'pf-expandable-row-detail')
  detail.style.display = 'none'
  renderChildren(node, detail, ctx)

  let expanded = false
  const toggle = (): void => {
    expanded = !expanded
    detail.style.display = expanded ? 'block' : 'none'
    summary.setAttribute('aria-expanded', expanded ? 'true' : 'false')
  }
  summary.addEventListener('click', toggle)
  summary.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      toggle()
    }
  })

  wrapper.appendChild(summary)
  wrapper.appendChild(detail)
  return wrapper
}

interface ColumnSpec {
  key: string
  header: string | undefined
  format: string | undefined
  accessor: string | undefined
}

function columnSpecs(node: ComponentNode): ColumnSpec[] {
  return recordList(node.columns).map(c => ({
    key: stringifyValue(c.key),
    header: c.header != null ? stringifyValue(c.header) : undefined,
    format: optionalString(c.format),
    accessor: optionalString(c.accessor),
  }))
}

function cellValue(col: ColumnSpec, row: unknown, ctx: RenderContext): unknown {
  const scope = { ...ctx.scope, $item: row }
  if (col.accessor) return resolveValue(`{{ $item.${col.accessor} }}`, { ...ctx, scope })
  const value = isRecord(row) ? row[col.key] : row === null || typeof row !== 'object' ? row : undefined
  if (col.format && value != null) {
    return resolveValue(`{{ __fmtVal | ${col.format} }}`, { ...ctx, scope: { ...ctx.scope, __fmtVal: value } })
  }
  return value
}

/** The toggle's accessible name: `expandLabel` resolved against the row, else "row". */
function expandName(node: ComponentNode, row: Record<string, unknown>, ctx: RenderContext): string {
  if (node.expandLabel == null) return 'row'
  const name = resolveStr(node.expandLabel, { ...ctx, scope: { ...ctx.scope, ...row, $item: row } })
  return name || 'row'
}

function expandToggle(name: string, detailRow: HTMLTableRowElement): HTMLButtonElement {
  const button = document.createElement('button')
  button.type = 'button'
  button.className = 'pf-datatable-expand'
  button.appendChild(el('span', 'pf-datatable-expand-icon'))
  const setExpanded = (expanded: boolean): void => {
    button.setAttribute('aria-expanded', expanded ? 'true' : 'false')
    button.setAttribute('aria-label', `${expanded ? 'Collapse' : 'Expand'} ${name}`)
    detailRow.hidden = !expanded
  }
  setExpanded(false)
  button.addEventListener('click', (e) => {
    e.stopPropagation()
    setExpanded(button.getAttribute('aria-expanded') !== 'true')
  })
  return button
}

function headerRow(cols: ColumnSpec[], expandable: boolean): HTMLTableSectionElement {
  const thead = document.createElement('thead')
  const tr = document.createElement('tr')
  const headers = expandable ? [undefined, ...cols] : cols
  for (const col of headers) {
    const th = document.createElement('th')
    th.className = col ? 'pf-datatable-th' : 'pf-datatable-th pf-datatable-expand-th'
    th.setAttribute('scope', 'col')
    th.textContent = col ? col.header ?? col.key : ''
    tr.appendChild(th)
  }
  thead.appendChild(tr)
  return thead
}

function searchInput(node: ComponentNode, tbody: HTMLTableSectionElement, ctx: RenderContext): HTMLInputElement {
  const input = document.createElement('input')
  input.type = 'text'
  input.placeholder = node.searchPlaceholder != null ? resolveStr(node.searchPlaceholder, ctx) : 'Search...'
  input.className = 'pf-datatable-search'
  input.setAttribute('aria-label', 'Search table')
  input.addEventListener('input', () => {
    const q = input.value.toLowerCase()
    for (const tr of tbody.querySelectorAll<HTMLTableRowElement>('tr.pf-datatable-row')) {
      const match = tr.textContent.toLowerCase().includes(q)
      tr.style.display = match ? '' : 'none'
      const detail = tr.nextElementSibling
      if (detail instanceof HTMLTableRowElement && detail.classList.contains('pf-datatable-detail-row')) {
        detail.style.display = match ? '' : 'none'
      }
    }
  })
  return input
}

function renderDataTable(node: ComponentNode, ctx: RenderContext): HTMLElement {
  const wrapper = el('div', 'pf-datatable-wrapper')
  const table = document.createElement('table')
  table.className = 'pf-datatable'

  const cols = columnSpecs(node)
  const rows = resolveValue(node.rows, ctx)
  const list: unknown[] = Array.isArray(rows) ? rows : []
  const expandable = list.some(row => isRecord(row) && isComponentNode(row._detail))
  const rowKey = optionalString(node.rowKey)
  const selectedExpr = optionalString(node.selected)
  const selectedVal = selectedExpr != null ? resolveValue(selectedExpr, ctx) : undefined
  table.appendChild(headerRow(cols, expandable))

  const tbody = document.createElement('tbody')
  list.forEach((row, index) => {
    const tr = document.createElement('tr')
    tr.className = 'pf-datatable-row'
    const rec = isRecord(row) ? row : {}

    if (rowKey && selectedVal != null && rec[rowKey] != null && stringifyValue(rec[rowKey]) === stringifyValue(selectedVal)) {
      tr.classList.add('pf-datatable-row-selected')
    }

    if (node.onRowClick != null && rowKey) {
      tr.classList.add('pf-datatable-row-clickable')
      tr.addEventListener('click', () => {
        const dispCtx = makeDispatchCtx({ ...ctx, scope: { ...ctx.scope, $item: row, $index: index } })
        fireAndForget(dispatchActions(node.onRowClick, dispCtx), 'onRowClick')
      })
    }

    let detailRow: HTMLTableRowElement | undefined
    if (expandable) {
      const toggleCell = document.createElement('td')
      toggleCell.className = 'pf-datatable-td pf-datatable-expand-td'
      if (isComponentNode(rec._detail)) {
        detailRow = document.createElement('tr')
        detailRow.className = 'pf-datatable-detail-row'
        const detailCell = document.createElement('td')
        detailCell.className = 'pf-datatable-detail'
        detailCell.colSpan = cols.length + 1
        detailCell.appendChild(renderNode(rec._detail, ctx))
        detailRow.appendChild(detailCell)
        toggleCell.appendChild(expandToggle(expandName(node, rec, ctx), detailRow))
      }
      tr.appendChild(toggleCell)
    }

    for (const col of cols) {
      const td = document.createElement('td')
      td.className = 'pf-datatable-td'
      td.textContent = stringifyValue(cellValue(col, row, ctx))
      tr.appendChild(td)
    }
    tbody.appendChild(tr)
    if (detailRow) tbody.appendChild(detailRow)
  })
  if (list.length === 0) {
    const tr = document.createElement('tr')
    const td = document.createElement('td')
    td.className = 'pf-datatable-empty'
    td.colSpan = Math.max(1, cols.length)
    td.textContent = 'No results'
    tr.appendChild(td)
    tbody.appendChild(tr)
  }
  table.appendChild(tbody)

  if (node.search === true) wrapper.appendChild(searchInput(node, tbody, ctx))

  const scroll = el('div', 'pf-datatable-scroll')
  scroll.appendChild(table)
  wrapper.appendChild(scroll)
  return wrapper
}
