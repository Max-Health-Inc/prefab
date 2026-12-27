/**
 * Field state, validation errors, Focus, accessible names, control ids and
 * change-handler ordering.
 * @happy-dom
 */

import { describe, test, expect, beforeEach } from 'bun:test'
import type { ComponentNode } from '../src/renderer/engine'
import { registerAllComponents } from '../src/renderer/components/index'
import { PrefabRenderer } from '../src/renderer/index'
import { dispatchActions } from '../src/renderer/actions'
import { makeRenderCtx, makeDispatchCtx, renderEl, query, queryAll } from './helpers/render'
import { Focus, SetState } from '../src/actions/index'
import { rx } from '../src/rx/rx'
import { Field, Input, Card } from '../src/index'

beforeEach(() => { registerAllComponents() })

function mount(view: ComponentNode, state?: Record<string, unknown>): { root: HTMLElement; destroy: () => void; store: ReturnType<typeof PrefabRenderer.mount>['store'] } {
  const root = document.createElement('div')
  document.body.appendChild(root)
  const app = PrefabRenderer.mount(root, { $prefab: { version: '0.3' }, view, ...(state && { state }) }, { themeToggle: false })
  return { root, store: app.store, destroy: () => { app.destroy(); root.remove() } }
}

const byId = <T extends HTMLElement>(root: HTMLElement, id: string, type: abstract new (...args: never[]) => T): T => {
  const found = root.querySelector(`[id="${id}"]`)
  if (!(found instanceof type)) throw new Error(`no ${type.name} with id ${id}`)
  return found
}

describe('Field disabled state', () => {
  const view: ComponentNode = {
    type: 'Column',
    children: [
      { type: 'Button', label: 'Toggle lock', id: 'lock', onClick: { action: 'toggleState', key: 'locked' } },
      {
        type: 'Field',
        disabled: '{{ locked }}',
        children: [{
          type: 'Field',
          children: [
            { type: 'Input', name: 'reason', id: 'reason' },
            { type: 'Checkbox', name: 'accepted', label: 'Accept', id: 'accepted' },
            { type: 'Checkbox', name: 'fixed', label: 'Always locked', id: 'fixed', disabled: true },
          ],
        }],
      },
    ],
  }

  test('disables nested controls until the field is enabled, keeping each control its own setting', () => {
    const app = mount(view, { locked: true })
    expect(byId(app.root, 'reason', HTMLInputElement).disabled).toBe(true)
    expect(byId(app.root, 'accepted', HTMLInputElement).disabled).toBe(true)
    expect(app.root.querySelector('.pf-field')?.getAttribute('data-disabled')).toBe('true')

    byId(app.root, 'lock', HTMLButtonElement).click()
    expect(byId(app.root, 'reason', HTMLInputElement).disabled).toBe(false)
    expect(byId(app.root, 'accepted', HTMLInputElement).disabled).toBe(false)
    expect(byId(app.root, 'fixed', HTMLInputElement).disabled).toBe(true)
    app.destroy()
  })

  test('a reactive disabled flag on a control is honored', () => {
    const ctx = makeRenderCtx({ busy: true })
    const wrap = renderEl({ type: 'Input', name: 'q', disabled: '{{ busy }}' }, ctx)
    expect(query(wrap, 'input', HTMLInputElement).disabled).toBe(true)
  })

  test('a disabled ChoiceCard ignores clicks', async () => {
    const ctx = makeRenderCtx({ locked: true })
    const card = renderEl({
      type: 'ChoiceCard', value: 'pro', label: 'Pro', disabled: '{{ locked }}',
      onClick: { action: 'setState', key: 'plan', value: 'pro' },
    }, ctx)
    card.click()
    await Promise.resolve()
    expect(ctx.store.get('plan')).toBeUndefined()
    expect(card.getAttribute('aria-disabled')).toBe('true')
  })
})

describe('Field validation errors', () => {
  const view = (accepted: boolean): ComponentNode => ({
    type: 'Form',
    children: [{
      type: 'Field',
      invalid: '{{ !accepted }}',
      children: [
        { type: 'Label', text: 'Terms', forId: 'terms-control' },
        { type: 'Checkbox', id: 'terms-control', name: 'accepted', checked: accepted },
        { type: 'FieldError', id: 'terms-error', content: 'Accept the terms.' },
        { type: 'FieldError', content: 'Required before continuing.' },
      ],
    }],
  })

  test('an invalid field marks its controls and describes them with its visible errors', () => {
    const app = mount(view(false), { accepted: false })
    const checkbox = byId(app.root, 'terms-control', HTMLInputElement)
    expect(checkbox.getAttribute('aria-invalid')).toBe('true')
    const errors = queryAll(app.root, '.pf-field-error')
    expect(errors).toHaveLength(2)
    expect(errors[0].id).toBe('terms-error')
    expect(errors[1].id).not.toBe('')
    expect(checkbox.getAttribute('aria-describedby')).toBe(`terms-error ${errors[1].id}`)
    expect(errors.every(e => !e.hidden)).toBe(true)
    expect(app.root.querySelector('label')?.htmlFor).toBe('terms-control')
    app.destroy()
  })

  test('a valid field hides its errors and drops the association', () => {
    const app = mount(view(true), { accepted: true })
    const checkbox = byId(app.root, 'terms-control', HTMLInputElement)
    expect(checkbox.hasAttribute('aria-invalid')).toBe(false)
    expect(checkbox.hasAttribute('aria-describedby')).toBe(false)
    expect(queryAll(app.root, '.pf-field-error').every(e => e.hidden)).toBe(true)
    app.destroy()
  })

  test('a field without an invalid flag leaves its errors visible', () => {
    const ctx = makeRenderCtx()
    const field = renderEl({ type: 'Field', children: [{ type: 'FieldError', content: 'Always shown' }] }, ctx)
    expect(query(field, '.pf-field-error').hidden).toBe(false)
  })

  test('authoring emits invalid and disabled', () => {
    const json = Field({ invalid: rx('!email'), disabled: true, children: [Input({ name: 'email' })] }).toJSON()
    expect(json.invalid).toBe('{{ !email }}')
    expect(json.disabled).toBe(true)
  })
})

describe('Focus action', () => {
  test('moves focus to the control after a validation update', async () => {
    const app = mount({
      type: 'Column',
      children: [
        { type: 'Field', invalid: '{{ show }}', children: [{ type: 'Textarea', name: 'reason', id: 'reason' }] },
        {
          type: 'Button', id: 'go', label: 'Show error',
          onClick: [{ action: 'setState', key: 'show', value: true }, { action: 'focus', targetId: 'reason' }],
        },
      ],
    }, { show: false })
    byId(app.root, 'go', HTMLButtonElement).click()
    await new Promise(r => setTimeout(r, 0))
    expect(document.activeElement?.id).toBe('reason')
    expect(byId(app.root, 'reason', HTMLTextAreaElement).getAttribute('aria-invalid')).toBe('true')
    app.destroy()
  })

  test('a disabled or missing target leaves focus where it is and the chain continues', async () => {
    const app = mount({ type: 'Input', name: 'off', id: 'off', disabled: true })
    const ctx = makeDispatchCtx()
    await dispatchActions([
      { action: 'focus', targetId: 'off' },
      { action: 'focus', targetId: 'missing' },
      { action: 'setState', key: 'after', value: 1 },
    ], ctx)
    expect(document.activeElement?.id).not.toBe('off')
    expect(ctx.store.get('after')).toBe(1)
    app.destroy()
  })

  test('serializes with the upstream wire field and accepts a reactive id', () => {
    expect(new Focus('reason').toJSON()).toEqual({ action: 'focus', targetId: 'reason' })
    expect(new Focus(rx('invalid_id')).toJSON()).toEqual({ action: 'focus', targetId: '{{ invalid_id }}' })
    expect(() => new Focus('')).toThrow()
    expect([new SetState('show', true), new Focus('reason')].map(a => a.toJSON().action)).toEqual(['setState', 'focus'])
  })
})

describe('accessible names and control ids', () => {
  test('an explicit id lands on the semantic control so a Label forId names it', () => {
    const app = mount({
      type: 'Column',
      children: [
        { type: 'Label', text: 'Email', forId: 'email' },
        { type: 'Input', name: 'email', id: 'email' },
        { type: 'Label', text: 'Plan', forId: 'plan' },
        { type: 'Select', name: 'plan', id: 'plan', children: [{ type: 'SelectOption', value: 'a', label: 'A' }] },
      ],
    })
    expect(byId(app.root, 'email', HTMLInputElement).name).toBe('email')
    expect(byId(app.root, 'plan', HTMLSelectElement).name).toBe('plan')
    const labels = queryAll(app.root, 'label.pf-label')
    expect(labels.map(l => [l.textContent, l.getAttribute('for')])).toEqual([['Email', 'email'], ['Plan', 'plan']])
    expect(app.root.querySelectorAll('[id="email"]')).toHaveLength(1)
    app.destroy()
  })

  test('a field label points at a control with an explicit id', () => {
    const ctx = makeRenderCtx()
    const wrap = renderEl({ type: 'Input', name: 'n', id: 'n-input', label: 'Name' }, ctx)
    expect(query(wrap, 'label', HTMLLabelElement).htmlFor).toBe('n-input')
  })

  test('ariaLabel and ariaLabelledBy are reactive and reach the control', () => {
    const ctx = makeRenderCtx({ what: 'Search orders' })
    const input = query(renderEl({ type: 'Input', name: 'q', ariaLabel: '{{ what }}' }, ctx), 'input', HTMLInputElement)
    expect(input.getAttribute('aria-label')).toBe('Search orders')
    const slider = query(renderEl({ type: 'Slider', name: 's', ariaLabelledBy: 'vol-label' }, ctx), 'input', HTMLInputElement)
    expect(slider.getAttribute('aria-labelledby')).toBe('vol-label')
    const card = renderEl({ type: 'Card', ariaLabel: 'Revenue' }, ctx)
    expect(card.getAttribute('aria-label')).toBe('Revenue')
  })

  test('authoring emits the upstream accessible-name fields', () => {
    const json = Input({ name: 'q', ariaLabel: 'Search', ariaLabelledBy: 'search-label' }).toJSON()
    expect(json.ariaLabel).toBe('Search')
    expect(json.ariaLabelledBy).toBe('search-label')
  })

  test('radio ids stay on the native radio, read the upstream option field and honor the group value', () => {
    const app = mount({
      type: 'Column',
      children: [
        { type: 'Label', text: 'Plan', id: 'plan-label' },
        {
          type: 'RadioGroup', name: 'plan', id: 'plan', value: 'basic', ariaLabelledBy: 'plan-label',
          children: [
            { type: 'Radio', option: 'basic', label: 'Basic', id: 'basic-option' },
            { type: 'Radio', option: 'pro', label: 'Pro', id: 'pro-option' },
          ],
        },
      ],
    })
    const group = byId(app.root, 'plan', HTMLFieldSetElement)
    expect(group.getAttribute('aria-labelledby')).toBe('plan-label')
    const basic = byId(app.root, 'basic-option', HTMLInputElement)
    const pro = byId(app.root, 'pro-option', HTMLInputElement)
    expect([basic.type, basic.value, basic.checked]).toEqual(['radio', 'basic', true])
    expect([pro.value, pro.checked]).toEqual(['pro', false])
    app.destroy()
  })
})

describe('change handlers run after named state syncs', () => {
  test('RadioGroup writes state, then runs onChange with $event', () => {
    const ctx = makeRenderCtx()
    const group = renderEl({
      type: 'RadioGroup', name: 'plan',
      onChange: { action: 'setState', key: 'seen', value: '{{ plan }}/{{ $event }}' },
      children: [{ type: 'Radio', value: 'a', label: 'A' }, { type: 'Radio', value: 'b', label: 'B' }],
    }, ctx)
    const b = queryAll(group, 'input', HTMLInputElement)[1]
    b.checked = true
    b.dispatchEvent(new Event('change', { bubbles: true }))
    expect(ctx.store.get('seen')).toBe('b/b')
  })

  const tabs = (onChange?: unknown): ComponentNode => ({
    type: 'Tabs',
    name: 'active',
    value: 'a',
    ...(onChange !== undefined && { onChange }),
    children: [
      { type: 'Tab', title: 'Alpha', value: 'a', children: [{ type: 'Text', content: 'Alpha panel' }] },
      { type: 'Tab', title: 'Beta', value: 'b', children: [{ type: 'Text', content: 'Beta panel' }] },
    ],
  })
  const chooseBeta = (root: HTMLElement): void => { queryAll(root, '[role="tab"]', HTMLButtonElement)[1].click() }
  const visiblePanel = (root: HTMLElement): string =>
    queryAll(root, '[role="tabpanel"]').find(p => p.style.display !== 'none')?.textContent ?? ''

  test('Tabs write the selected value to named state before onChange runs', async () => {
    const app = mount(tabs([
      { action: 'setState', key: 'calls', value: '{{ calls + 1 }}' },
      { action: 'setState', key: 'seen', value: '{{ active }}' },
      { action: 'setState', key: 'event', value: '{{ $event }}' },
    ]), { active: 'a', calls: 0 })
    chooseBeta(app.root)
    await new Promise(r => setTimeout(r, 0))
    expect(app.store.get('active')).toBe('b')
    expect(app.store.get('calls')).toBe(1)
    expect(app.store.get('seen')).toBe('b')
    expect(app.store.get('event')).toBe('b')
    expect(visiblePanel(app.root)).toBe('Beta panel')
    app.destroy()
  })

  test('an explicit handler can override the selection, and named state alone keeps it', async () => {
    const override = mount(tabs({ action: 'setState', key: 'active', value: 'a' }), { active: 'a' })
    chooseBeta(override.root)
    await new Promise(r => setTimeout(r, 0))
    expect(override.store.get('active')).toBe('a')
    expect(visiblePanel(override.root)).toBe('Alpha panel')
    override.destroy()

    const plain = mount(tabs(), { active: 'a' })
    chooseBeta(plain.root)
    expect(plain.store.get('active')).toBe('b')
    plain.destroy()
  })

  test('the initial tab comes from state, then value', () => {
    const fromState = mount(tabs(), { active: 'b' })
    expect(visiblePanel(fromState.root)).toBe('Beta panel')
    fromState.destroy()
    const fromValue = mount(tabs())
    expect(visiblePanel(fromValue.root)).toBe('Alpha panel')
    fromValue.destroy()
  })

  test('a nested onSuccess failure does not stop the outer chain', async () => {
    const ctx = makeDispatchCtx({ loading: true }, {
      callTool: (name: string) => name === 'fail' ? Promise.reject(new Error('Validation failed')) : Promise.resolve({ ok: true }),
      sendMessage: () => Promise.resolve(),
    })
    await dispatchActions([
      {
        action: 'toolCall', tool: 'ok',
        onSuccess: { action: 'toolCall', tool: 'fail', onError: { action: 'setState', key: 'handled', value: true } },
      },
      { action: 'setState', key: 'loading', value: false },
    ], ctx)
    expect(ctx.store.get('handled')).toBe(true)
    expect(ctx.store.get('loading')).toBe(false)
  })
})

describe('Card variants', () => {
  test('a variant compiles to the upstream card class', () => {
    expect(Card({ variant: 'muted' }).toJSON()).toEqual({ type: 'Card', cssClass: 'pf-card-variant-muted' })
    expect(Card({ variant: 'outline', cssClass: 'p-4' }).toJSON()).toEqual({ type: 'Card', cssClass: 'pf-card-variant-outline p-4' })
    expect(Card({ variant: 'default' }).toJSON()).toEqual({ type: 'Card' })
  })

  test('the renderer styles upstream classes and older variant fields alike', () => {
    const ctx = makeRenderCtx()
    expect(renderEl({ type: 'Card', cssClass: 'pf-card-variant-destructive' }, ctx).className).toBe('pf-card pf-card-variant-destructive')
    expect(renderEl({ type: 'Card', variant: 'outline' }, ctx).className).toBe('pf-card pf-card-variant-outline')
  })
})
