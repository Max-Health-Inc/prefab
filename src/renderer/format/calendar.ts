const CIVIL_DATE = /^\d{4}-\d{2}-\d{2}$/

export function isCivilDate(value: string): boolean {
  return CIVIL_DATE.test(value)
}

/** The civil day of `value`, or `''` when it is not a real calendar date or ISO timestamp. */
export function localDate(value: unknown): string {
  if (typeof value !== 'string') return ''
  const day = /^\d{4}-\d{2}-\d{2}(?=T|$)/.exec(value)?.[0]
  if (!day) return ''
  const civil = new Date(day)
  if (Number.isNaN(civil.getTime()) || !civil.toISOString().startsWith(`${day}T`)) return ''
  return value === day ? day : formatLocalDay(new Date(value))
}

/** The calendar day of `date` in the browser's time zone. */
function formatLocalDay(date: Date): string {
  const year = date.getFullYear()
  if (!(year >= 0 && year <= 9999)) return ''
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${String(year).padStart(4, '0')}-${month}-${day}`
}

function formatCivilDay(date: Date): string {
  const year = date.getUTCFullYear()
  return year >= 0 && year <= 9999 ? date.toISOString().slice(0, 10) : ''
}

// Held at UTC midnight so arithmetic never crosses a daylight-saving change.
function civilDay(value: unknown): Date {
  return new Date(localDate(value))
}

function wholeNumber(amount: unknown): amount is number {
  return typeof amount === 'number' && Number.isSafeInteger(amount)
}

export function addDays(value: unknown, amount: unknown): string {
  if (!wholeNumber(amount)) return ''
  const date = civilDay(value)
  date.setUTCDate(date.getUTCDate() + amount)
  return formatCivilDay(date)
}

export function addMonths(value: unknown, amount: unknown): string {
  if (!wholeNumber(amount)) return ''
  const date = civilDay(value)
  const dayOfMonth = date.getUTCDate()
  date.setUTCMonth(date.getUTCMonth() + amount + 1, 0)
  date.setUTCDate(Math.min(dayOfMonth, date.getUTCDate()))
  return formatCivilDay(date)
}

export function startOfMonth(value: unknown): string {
  const date = civilDay(value)
  date.setUTCDate(1)
  return formatCivilDay(date)
}

/** The value of a clock variable at this moment, or undefined for any other name. */
export function clockValue(name: string): string | undefined {
  if (name === '$today') return formatLocalDay(new Date())
  if (name === '$now') return new Date().toISOString()
  return undefined
}
