/** Locale for formatting pipes when the app names none, independent of the host or browser. */
export const DEFAULT_LOCALE = 'en-US'

/** A supported BCP 47 tag for `value`, or the default when it is missing or malformed. */
export function resolveLocale(value: unknown): string {
  if (typeof value !== 'string' || !value) return DEFAULT_LOCALE
  try {
    return Intl.NumberFormat.supportedLocalesOf(value)[0] ?? DEFAULT_LOCALE
  } catch {
    return DEFAULT_LOCALE
  }
}
