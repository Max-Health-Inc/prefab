/**
 * Form component renderers — Form, Input, Textarea, Button, Checkbox, Switch,
 * Slider, Field and the date controls. The controls that offer a fixed set of
 * choices live in `choice.ts` and share the helpers exported from here.
 */

import { registerComponent, renderChildren, resolveStr, resolveValue, resolveFlag, el, makeDispatchCtx, NATIVE_CONTROLS } from '../engine.js'
import type { ComponentNode, RenderContext } from '../engine.js'
import { dispatchActions, fireAndForget } from '../actions.js'
import { stringifyValue } from '../../core/stringify.js'
import { optionalString } from '../../core/guards.js'
import { localDate } from '../format/calendar.js'

export function registerFormComponents(): void {
  registerComponent('Form', renderForm)
  registerComponent('Input', renderInput)
  registerComponent('Textarea', withLabel(renderTextarea))
  registerComponent('Button', renderButton)
  registerComponent('ButtonGroup', renderContainerDiv('pf-button-group'))
  registerComponent('Checkbox', renderToggle('pf-checkbox'))
  registerComponent('Switch', renderToggle('pf-switch'))
  registerComponent('Slider', withLabel(renderSlider))
  registerComponent('Calendar', withLabel(renderDateInput('pf-calendar')))
  registerComponent('DatePicker', withLabel(renderDateInput('pf-datepicker')))
  registerComponent('Field', renderField)
  registerComponent('FieldTitle', renderTextSpan('pf-field-title'))
  registerComponent('FieldDescription', renderTextSpan('pf-field-description'))
  registerComponent('FieldContent', renderContainerDiv('pf-field-content'))
  registerComponent('FieldError', renderFieldError)
}

function renderForm(node: ComponentNode, ctx: RenderContext): HTMLElement {
  const form = document.createElement('form')
  form.className = 'pf-form'

  form.addEventListener('submit', (e) => {
    e.preventDefault()
    // A multi-select contributes one entry per chosen option, so it is read
    // through getAll and stays an array even when a single option is chosen.
    const data = new FormData(form)
    const values: Record<string, unknown> = {}
    for (const key of new Set(data.keys())) {
      const all = data.getAll(key)
      const field = form.elements.namedItem(key)
      const isList = (field instanceof HTMLSelectElement && field.multiple) || all.length > 1
      values[key] = isList ? all : all[0]
    }
    for (const toggle of form.querySelectorAll<HTMLInputElement>('input[type="checkbox"][name]')) {
      values[toggle.name] = toggle.checked
    }

    ctx.store.merge(values)

    if (node.onSubmit != null) {
      const dispCtx = makeDispatchCtx(ctx)
      dispCtx.scope = { ...ctx.scope, ...values }
      fireAndForget(dispatchActions(node.onSubmit, dispCtx), 'onSubmit')
    }
  })

  renderChildren(node, form, ctx)
  return form
}

let uid = 0

/** A document-unique id; the field name keeps it readable in devtools. */
export function controlId(kind: string, name?: string): string {
  uid += 1
  return `pf-${kind}-${name ?? 'field'}-${String(uid)}`
}

/** The control's own `id` when the author gave one, so a `Label` can point at it; otherwise a generated one. */
export function fieldControlId(node: ComponentNode, kind: string): string {
  return optionalString(node.id) ?? controlId(kind, optionalString(node.name))
}

/** Write a control's new value to its named state, then run its onChange with `$event`. */
export function commitChange(node: ComponentNode, ctx: RenderContext, name: string | undefined, value: unknown): void {
  if (name) ctx.store.set(name, value)
  if (node.onChange != null) {
    fireAndForget(dispatchActions(node.onChange, { ...makeDispatchCtx(ctx), scope: { ...ctx.scope, $event: value } }), 'onChange')
  }
}

function prependLabel(wrapper: HTMLElement, node: ComponentNode, ctx: RenderContext): void {
  if (node.label == null) return
  const label = document.createElement('label')
  label.className = 'pf-input-label'
  label.textContent = resolveStr(node.label, ctx)
  const control = wrapper.querySelector(NATIVE_CONTROLS)
  if (control) {
    if (!control.id) control.id = fieldControlId(node, 'control')
    label.htmlFor = control.id
  }
  if (node.required === true) label.setAttribute('data-required', '')
  wrapper.insertBefore(label, wrapper.firstChild)
}

/** Show `error` under the control and point the control's description at it. */
function appendError(wrapper: HTMLElement, node: ComponentNode, ctx: RenderContext): void {
  if (node.error == null || node.error === false || node.error === '') return
  const control = wrapper.querySelector(NATIVE_CONTROLS)
  control?.setAttribute('aria-invalid', 'true')
  if (node.error === true) return
  const message = el('p', 'pf-field-error')
  message.id = controlId('error', optionalString(node.name))
  message.textContent = resolveStr(node.error, ctx)
  control?.setAttribute('aria-describedby', message.id)
  wrapper.appendChild(message)
}

/**
 * Wrap a renderer that lays its control out vertically with label and error support.
 * Checkbox, Switch, Radio, RadioGroup and ChoiceCard place their own label beside the
 * control, so they are deliberately not wrapped.
 */
export function withLabel(
  fn: (node: ComponentNode, ctx: RenderContext) => HTMLElement,
): (node: ComponentNode, ctx: RenderContext) => HTMLElement {
  return (node, ctx) => {
    const element = fn(node, ctx)
    element.classList.add('pf-labeled')
    prependLabel(element, node, ctx)
    appendError(element, node, ctx)
    return element
  }
}

/**
 * Mark a control as required, on the element and for assistive technology.
 * `aria-required` is also the only marker Combobox and RadioGroup can carry.
 */
export function markRequired(element: HTMLElement, node: ComponentNode): void {
  if (node.required !== true) return
  if (element instanceof HTMLInputElement || element instanceof HTMLSelectElement || element instanceof HTMLTextAreaElement) {
    element.required = true
  }
  element.setAttribute('aria-required', 'true')
}

interface BindOptions {
  event?: 'input' | 'change'
  read?: () => unknown
  show?: (stored: unknown) => string
}

/** Seed a text-like control from state and write every edit back, firing onChange. */
export function bindValue(
  control: HTMLInputElement | HTMLTextAreaElement,
  node: ComponentNode,
  ctx: RenderContext,
  { event = 'input', read = () => control.value, show = stringifyValue }: BindOptions = {},
): void {
  const name = optionalString(node.name) ?? (control.name || undefined)
  if (!name) return
  const stateVal = ctx.store.get(name)
  if (stateVal != null) control.value = show(stateVal)
  control.addEventListener(event, () => { commitChange(node, ctx, name, read()) })
}

function renderInput(node: ComponentNode, ctx: RenderContext): HTMLElement {
  const wrapper = el('div', 'pf-input-wrapper')

  const input = document.createElement('input')
  input.className = 'pf-input'
  input.type = optionalString(node.inputType) ?? 'text'
  if (node.name != null) input.name = stringifyValue(node.name)
  input.id = fieldControlId(node, 'input')
  if (node.placeholder != null) input.placeholder = resolveStr(node.placeholder, ctx)
  if (resolveFlag(node.disabled, ctx)) input.disabled = true
  markRequired(input, node)
  bindValue(input, node, ctx)

  wrapper.appendChild(input)
  prependLabel(wrapper, node, ctx)
  appendError(wrapper, node, ctx)
  return wrapper
}

function renderTextarea(node: ComponentNode, ctx: RenderContext): HTMLElement {
  const wrapper = el('div', 'pf-textarea-wrapper')

  const textarea = document.createElement('textarea')
  textarea.className = 'pf-textarea'
  if (node.name != null) textarea.name = stringifyValue(node.name)
  textarea.id = fieldControlId(node, 'textarea')
  if (node.placeholder != null) textarea.placeholder = resolveStr(node.placeholder, ctx)
  if (node.rows != null) textarea.rows = Number(node.rows)
  if (resolveFlag(node.disabled, ctx)) textarea.disabled = true
  markRequired(textarea, node)
  bindValue(textarea, node, ctx)

  wrapper.appendChild(textarea)
  return wrapper
}

function renderButton(node: ComponentNode, ctx: RenderContext): HTMLElement {
  const btn = document.createElement('button')
  btn.className = 'pf-button'
  btn.type = node.submit === true ? 'submit' : 'button'
  btn.textContent = resolveStr(node.label, ctx)
  btn.setAttribute('data-variant', optionalString(node.variant) ?? 'default')
  if (node.size != null) btn.setAttribute('data-size', stringifyValue(node.size))
  if (resolveFlag(node.disabled, ctx)) btn.disabled = true
  return btn
}

function renderToggle(className: 'pf-checkbox' | 'pf-switch') {
  return (node: ComponentNode, ctx: RenderContext): HTMLElement => {
    const wrapper = el('label', `${className}-wrapper`)

    const input = document.createElement('input')
    input.type = 'checkbox'
    input.className = className
    if (className === 'pf-switch') input.setAttribute('role', 'switch')
    if (node.name != null) input.name = stringifyValue(node.name)
    if (node.checked === true) input.checked = true
    if (resolveFlag(node.disabled, ctx)) input.disabled = true

    const name = optionalString(node.name)
    if (name) {
      const stateVal = ctx.store.get(name)
      if (typeof stateVal === 'boolean') input.checked = stateVal
      input.addEventListener('change', () => { commitChange(node, ctx, name, input.checked) })
    }

    wrapper.appendChild(input)
    if (node.label != null) {
      const span = el('span')
      span.textContent = resolveStr(node.label, ctx)
      wrapper.appendChild(span)
    }
    return wrapper
  }
}

function sliderFill(input: HTMLInputElement): void {
  const min = Number(input.min || 0)
  const max = Number(input.max || 100)
  const pct = max > min ? ((Number(input.value) - min) / (max - min)) * 100 : 0
  input.style.setProperty('--pf-fill', `${String(Math.round(Math.max(0, Math.min(100, pct)) * 100) / 100)}%`)
}

function renderSlider(node: ComponentNode, ctx: RenderContext): HTMLElement {
  const wrapper = el('div', 'pf-slider-wrapper')

  const input = document.createElement('input')
  input.type = 'range'
  input.className = 'pf-slider'
  if (node.name != null) input.name = stringifyValue(node.name)
  if (node.min != null) input.min = stringifyValue(node.min)
  if (node.max != null) input.max = stringifyValue(node.max)
  if (node.step != null) input.step = stringifyValue(node.step)
  if (resolveFlag(node.disabled, ctx)) input.disabled = true

  bindValue(input, node, ctx, { read: () => Number(input.value) })
  sliderFill(input)
  input.addEventListener('input', () => { sliderFill(input) })

  wrapper.appendChild(input)
  return wrapper
}

// ── Field ────────────────────────────────────────────────────────────────────

function renderField(node: ComponentNode, ctx: RenderContext): HTMLElement {
  const e = el('div', 'pf-field')
  e.setAttribute('data-slot', 'field')
  renderChildren(node, e, ctx)
  applyFieldState(e, node, ctx)
  return e
}

function renderFieldError(node: ComponentNode, ctx: RenderContext): HTMLElement {
  const e = el('span', 'pf-field-error')
  e.setAttribute('data-slot', 'field-error')
  e.textContent = resolveStr(node.content, ctx)
  return e
}

function disableControl(control: Element): void {
  if (
    control instanceof HTMLInputElement || control instanceof HTMLSelectElement
    || control instanceof HTMLTextAreaElement || control instanceof HTMLButtonElement
  ) control.disabled = true
}

/** Disable every control in the field; when `invalid` is set, mark its own controls and show and link its FieldErrors. */
export function applyFieldState(field: HTMLElement, node: ComponentNode, ctx: RenderContext): void {
  if (resolveFlag(node.disabled, ctx)) {
    field.setAttribute('data-disabled', 'true')
    field.querySelectorAll(`${NATIVE_CONTROLS}, button`).forEach(disableControl)
  }
  if (node.invalid === undefined) return
  const invalid = resolveFlag(node.invalid, ctx)
  if (invalid) field.setAttribute('data-invalid', 'true')
  const own = (element: Element): boolean => element.closest('[data-slot="field"]') === field
  const errors = Array.from(field.querySelectorAll<HTMLElement>('[data-slot="field-error"]')).filter(own)
  for (const error of errors) {
    error.hidden = !invalid
    if (!error.id) error.id = controlId('error')
  }
  if (!invalid) return
  const describedBy = errors.map(error => error.id)
  for (const control of field.querySelectorAll(NATIVE_CONTROLS)) {
    if (!own(control) || (control instanceof HTMLInputElement && control.type === 'hidden')) continue
    control.setAttribute('aria-invalid', 'true')
    if (describedBy.length === 0) continue
    const existing = control.getAttribute('aria-describedby')?.split(/\s+/).filter(Boolean) ?? []
    control.setAttribute('aria-describedby', [...new Set([...existing, ...describedBy])].join(' '))
  }
}

// ── Generic helpers for simple container/text renderers ──────────────────────

export function renderContainerDiv(className: string): (node: ComponentNode, ctx: RenderContext) => HTMLElement {
  return (node, ctx) => {
    const e = el('div', className)
    renderChildren(node, e, ctx)
    return e
  }
}

export function renderTextSpan(className: string): (node: ComponentNode, ctx: RenderContext) => HTMLElement {
  return (node, ctx) => {
    const e = el('span', className)
    e.textContent = resolveStr(node.content, ctx)
    return e
  }
}

export function renderSeparatorHr(): HTMLElement {
  const hr = document.createElement('hr')
  hr.className = 'pf-separator'
  return hr
}

// ── Calendar & DatePicker ────────────────────────────────────────────────────

const CLOCK_TEMPLATE = /^\s*\{\{\s*\$(today|now)\s*(?:\||\}\})/

function renderDateInput(className: 'pf-calendar' | 'pf-datepicker') {
  return (node: ComponentNode, ctx: RenderContext): HTMLElement => {
    const e = el('div', className)
    const input = document.createElement('input')
    input.type = 'date'
    input.className = 'pf-input'
    input.name = resolveStr(node.name, ctx)
    input.id = fieldControlId(node, 'date')
    markRequired(input, node)
    if (node.placeholder != null) input.placeholder = resolveStr(node.placeholder, ctx)
    if (node.minDate != null) input.min = localDate(resolveValue(node.minDate, ctx))
    if (node.maxDate != null) input.max = localDate(resolveValue(node.maxDate, ctx))
    if (resolveFlag(node.disabled, ctx)) input.disabled = true

    const initial = node.value === undefined ? '' : localDate(resolveValue(node.value, ctx))
    input.value = initial
    if (initial && input.name && typeof node.value === 'string' && CLOCK_TEMPLATE.test(node.value) && ctx.store.get(input.name) == null) {
      ctx.store.set(input.name, initial)
    }
    bindValue(input, node, ctx, { event: 'change', show: localDate })

    e.appendChild(input)
    return e
  }
}
