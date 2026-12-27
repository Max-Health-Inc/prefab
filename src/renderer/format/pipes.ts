import { addDays, addMonths, isCivilDate, localDate, startOfMonth } from './calendar.js'

export type FormatPipe = (value: unknown, args: unknown[], locale: string) => unknown

function toDate(value: unknown): Date | undefined {
  const date = value instanceof Date ? value
    : typeof value === 'string' || typeof value === 'number' ? new Date(value)
    : undefined
  return date && !Number.isNaN(date.getTime()) ? date : undefined
}

function decimals(arg: unknown): number | undefined {
  const n = typeof arg === 'number' ? Math.trunc(arg) : typeof arg === 'string' ? parseInt(arg, 10) : NaN
  return Number.isNaN(n) ? undefined : n
}

function formatNumber(value: unknown, locale: string, options: Intl.NumberFormatOptions): string {
  const num = Number(value)
  if (Number.isNaN(num)) return String(value)
  try {
    return num.toLocaleString(locale, options)
  } catch {
    return String(value)
  }
}

const TIME: Intl.DateTimeFormatOptions = { hour: 'numeric', minute: '2-digit' }

/** Pipes whose output depends on the app locale or the calendar. */
export const FORMAT_PIPES: Readonly<Record<string, FormatPipe>> = {
  number: (value, [arg], locale) => {
    const digits = decimals(arg)
    return formatNumber(value, locale, { minimumFractionDigits: digits, maximumFractionDigits: digits })
  },
  compact: (value, [arg], locale) =>
    formatNumber(value, locale, { notation: 'compact', maximumFractionDigits: decimals(arg) ?? 1 }),
  currency: (value, [arg], locale) =>
    formatNumber(value, locale, { style: 'currency', currency: typeof arg === 'string' && arg ? arg : 'USD' }),
  date: (value, [style], locale) => {
    const date = toDate(value)
    if (!date) return value
    const zone: Intl.DateTimeFormatOptions = typeof value === 'string' && isCivilDate(value) ? { timeZone: 'UTC' } : {}
    if (style === 'short') return date.toLocaleDateString(locale, zone)
    return date.toLocaleDateString(locale, { ...zone, year: 'numeric', month: style === 'long' ? 'long' : 'short', day: 'numeric' })
  },
  time: (value, _args, locale) => {
    const date = toDate(value) ?? (typeof value === 'string' ? toDate(`1970-01-01T${value}`) : undefined)
    return date ? date.toLocaleTimeString(locale, TIME) : value
  },
  datetime: (value, _args, locale) => {
    const date = toDate(value)
    return date ? date.toLocaleString(locale, { year: 'numeric', month: 'short', day: 'numeric', ...TIME }) : value
  },
  localDate: (value) => localDate(value),
  addDays: (value, [amount]) => addDays(value, amount),
  addMonths: (value, [amount]) => addMonths(value, amount),
  startOfMonth: (value) => startOfMonth(value),
}
