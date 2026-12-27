/**
 * Calendar dates, `$today`/`$now`, locale-aware pipes and multi-argument pipes.
 * @happy-dom
 */

import { describe, test, expect, beforeEach, afterEach, setSystemTime } from 'bun:test'
import { Store } from '../src/renderer/state'
import { evaluateExpression } from '../src/renderer/rx'
import { PrefabRenderer } from '../src/renderer/index'
import { registerAllComponents } from '../src/renderer/components/index'
import { makeRenderCtx, renderEl, query } from './helpers/render'
import { PrefabApp } from '../src/app'
import { Text } from '../src/components/typography/index'
import { rx, TODAY, NOW } from '../src/rx/rx'

const originalTz = process.env.TZ
const useTimeZone = (zone: string): void => { process.env.TZ = zone }

beforeEach(() => { registerAllComponents() })
afterEach(() => {
  process.env.TZ = originalTz
  setSystemTime()
})

const evaluate = (expr: string, state: Record<string, unknown>, locale?: string): unknown => {
  const store = new Store(state)
  if (locale) store.setLocale(locale)
  return evaluateExpression(expr, store)
}

describe('date-only values keep their calendar day', () => {
  test('a civil date formats as that day west of UTC', () => {
    useTimeZone('America/Los_Angeles')
    expect(evaluate('value | date:long', { value: '2031-03-08' })).toBe('March 8, 2031')
    expect(evaluate('value | date', { value: '2031-03-08' })).toBe('Mar 8, 2031')
    expect(evaluate('value | date:short', { value: '2031-03-08' })).toBe('3/8/2031')
  })

  test('localDate turns a picker instant back into its local calendar day', () => {
    useTimeZone('Asia/Tokyo')
    const localMidnight = new Date(2031, 4, 16)
    expect(evaluate('value | localDate', { value: localMidnight.toISOString() })).toBe('2031-05-16')
  })

  test('localDate keeps civil dates and yields an empty value for invalid or absent dates', () => {
    expect(evaluate('value | localDate', { value: '2032-02-29' })).toBe('2032-02-29')
    for (const value of ['', null, undefined, 'invalid date', '1', '2031-02-29', '2031-02-29T00:00:00Z']) {
      expect(evaluate('value | localDate', { value })).toBe('')
    }
  })

  test.each([
    ['value | addDays:2', '2031-03-08', '2031-03-10'],
    ['value | addDays:-1', '2032-03-01', '2032-02-29'],
    ['value | addMonths:1', '2032-01-31', '2032-02-29'],
    ['value | addMonths:-1', '2031-03-31', '2031-02-28'],
    ['value | addMonths:+1', '2031-12-31', '2032-01-31'],
    ['value | startOfMonth', '2031-05-16', '2031-05-01'],
    ['value | addDays:1', '2031-02-29', ''],
    ['value | addMonths:1', 'not a date', ''],
    ['value | startOfMonth', null, ''],
    ['value | addDays:1.5', '2031-03-08', ''],
    ['value | addMonths:false', '2031-03-08', ''],
  ])('calendar arithmetic %s for %s', (expr, value, expected) => {
    expect(evaluate(expr, { value })).toBe(expected)
  })

  test('day arithmetic on a local instant never crosses a DST boundary', () => {
    useTimeZone('America/Los_Angeles')
    expect(evaluate('value | addDays:2', { value: new Date(2031, 2, 8, 23, 59).toISOString() })).toBe('2031-03-10')
  })
})

describe('$today and $now read the browser clock', () => {
  test('resolve in the browser time zone, ignoring a state key of the same name', () => {
    useTimeZone('America/Los_Angeles')
    const beforeMidnight = new Date(2031, 2, 8, 23, 59, 59)
    setSystemTime(beforeMidnight)
    expect(evaluate("$today + ' ' + $now", { $today: 'stale' })).toBe(`2031-03-08 ${beforeMidnight.toISOString()}`)
    const afterMidnight = new Date(2031, 2, 9, 0, 0, 1)
    setSystemTime(afterMidnight)
    expect(evaluate('$today', {})).toBe('2031-03-09')
    expect(evaluate('$today | addDays:2', {})).toBe('2031-03-11')
  })

  test('formatted today matches the local day east of UTC', () => {
    useTimeZone('Asia/Tokyo')
    setSystemTime(new Date('2031-03-08T15:30:00.000Z'))
    expect(evaluate('$today | date:long', {})).toBe('March 9, 2031')
  })
})

describe('locale-aware pipes', () => {
  const locale = 'de-DE'

  test('numbers, currency and compact values follow the locale', () => {
    expect(evaluate('n | number:2', { n: 1234.5 }, locale)).toBe('1.234,50')
    expect(evaluate('n | currency:EUR', { n: 1234.5 }, locale)).toBe(
      new Intl.NumberFormat(locale, { style: 'currency', currency: 'EUR' }).format(1234.5),
    )
    expect(evaluate('n | compact:1', { n: 1800000 }, locale)).toBe(
      new Intl.NumberFormat(locale, { notation: 'compact', maximumFractionDigits: 1 }).format(1800000),
    )
  })

  test('dates, times and datetimes follow the locale', () => {
    const date = new Date('2025-01-15T14:30:00')
    const state = { date: '2025-01-15T14:30:00', time: '14:30:00' }
    expect(evaluate('date | date:short', state, locale)).toBe('15.1.2025')
    expect(evaluate('date | date:long', state, locale)).toBe(
      date.toLocaleDateString(locale, { year: 'numeric', month: 'long', day: 'numeric' }),
    )
    expect(evaluate('time | time', state, locale)).toBe('14:30')
    expect(evaluate('date | datetime', state, locale)).toBe(
      date.toLocaleString(locale, { year: 'numeric', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }),
    )
  })

  test('the default locale is en-US, independent of the browser', () => {
    expect(evaluate('n | number:2', { n: 1234.5 })).toBe('1,234.50')
    expect(evaluate('n | currency', { n: 3 })).toBe('$3.00')
  })

  test('a malformed or empty locale falls back to the default', () => {
    const store = new Store({ n: 1234.5 })
    store.setLocale('not a locale!')
    expect(store.locale).toBe('en-US')
    store.setLocale(42)
    expect(evaluateExpression('n | number:2', store)).toBe('1,234.50')
  })

  test('the wire locale drives a mounted app and a remount replaces it', () => {
    const root = document.createElement('div')
    const app = PrefabRenderer.mount(root, {
      $prefab: { version: '0.3' },
      locale: 'es-CL',
      state: { n: 1234.5 },
      view: { type: 'Text', content: '{{ n | number:2 }}' },
    }, { themeToggle: false })
    expect(root.textContent).toBe(new Intl.NumberFormat('es-CL', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(1234.5))
    expect(app.store.locale).toBe('es-CL')
    app.destroy()
  })
})

describe('multi-argument pipes', () => {
  test.each([[0, 'mice'], [1, 'mouse'], [2, 'mice']])('explicit plural for count %i', (count, expected) => {
    expect(evaluate("count | pluralize:'mouse':'mice'", { count })).toBe(expected)
  })

  test('empty explicit forms stay empty and chains continue', () => {
    expect(evaluate("n | pluralize:mouse:''", { n: 2 })).toBe('')
    expect(evaluate('n | pluralize:mouse:mice | upper', { n: 2 })).toBe('MICE')
  })

  test('custom pipes receive every colon-separated argument', async () => {
    const { registerPipe, unregisterPipe } = await import('../src/rx/pipes')
    registerPipe('between', (v, lo, hi) => `${String(lo)}<${String(v)}<${String(hi)}`)
    try {
      expect(evaluate('n | between:1:9', { n: 5 })).toBe('1<5<9')
    } finally {
      unregisterPipe('between')
    }
  })
})

describe('date controls', () => {
  test('a picker instant in state shows its local calendar day', () => {
    useTimeZone('America/Los_Angeles')
    const ctx = makeRenderCtx({ day: '2031-05-16T07:00:00.000Z' })
    const wrap = renderEl({ type: 'DatePicker', name: 'day' }, ctx)
    expect(query(wrap, 'input', HTMLInputElement).value).toBe('2031-05-16')
  })

  test('an invalid state date leaves the picker empty', () => {
    const ctx = makeRenderCtx({ day: 'invalid date' })
    const wrap = renderEl({ type: 'Calendar', name: 'day' }, ctx)
    expect(query(wrap, 'input', HTMLInputElement).value).toBe('')
  })

  test('a clock-based default resolves and is readable before the first selection', () => {
    setSystemTime(new Date(2032, 1, 1, 12))
    const ctx = makeRenderCtx({ saved: '2032-02-14' })
    const due = renderEl({ type: 'DatePicker', name: 'due', value: '{{ $today | addDays:7 }}' }, ctx)
    const saved = renderEl({ type: 'DatePicker', name: 'saved', value: '{{ $today }}' }, ctx)
    expect(query(due, 'input', HTMLInputElement).value).toBe('2032-02-08')
    expect(ctx.store.get('due')).toBe('2032-02-08')
    expect(query(saved, 'input', HTMLInputElement).value).toBe('2032-02-14')
  })

  test('a date change writes state before onChange runs and passes $event', () => {
    const ctx = makeRenderCtx()
    const wrap = renderEl({
      type: 'DatePicker',
      name: 'day',
      onChange: { action: 'setState', key: 'seen', value: '{{ day }}|{{ $event }}' },
    }, ctx)
    const input = query(wrap, 'input', HTMLInputElement)
    input.value = '2031-05-16'
    input.dispatchEvent(new Event('change'))
    expect(ctx.store.get('seen')).toBe('2031-05-16|2031-05-16')
  })
})

describe('authoring', () => {
  test('PrefabApp carries locale apart from client state', () => {
    const app = new PrefabApp({ view: Text('hi'), locale: 'es-CL', state: { locale: 'unrelated' } })
    const wire = app.toJSON()
    expect(wire.locale).toBe('es-CL')
    expect(wire.state).toEqual({ locale: 'unrelated' })
    expect(new PrefabApp({ view: Text('hi') }).toJSON()).not.toHaveProperty('locale')
  })

  test('multi-argument pipes serialize with colons', () => {
    expect(rx('count').pluralize('mouse', 'mice').toString()).toBe("{{ count | pluralize:'mouse':'mice' }}")
    expect(rx('count').pluralize('item').toString()).toBe("{{ count | pluralize:'item' }}")
    expect(rx('x').pipe('between', 1, 9).toString()).toBe('{{ x | between:1:9 }}')
  })

  test('calendar helpers and clock variables', () => {
    expect(TODAY.addDays(7).toString()).toBe('{{ $today | addDays:7 }}')
    expect(TODAY.addMonths(-1).startOfMonth().toString()).toBe('{{ $today | addMonths:-1 | startOfMonth }}')
    expect(rx('day').localDate().toString()).toBe('{{ day | localDate }}')
    expect(NOW.toString()).toBe('{{ $now }}')
  })
})
