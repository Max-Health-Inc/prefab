import type { Store } from '../../state.js'

/**
 * UI state that outlives a re-render, such as open tree branches, kept per store
 * and per widget key without entering app state.
 */
export interface WidgetMemory<T> {
  get(store: Store, key: string): T
}

export function createWidgetMemory<T>(init: () => T): WidgetMemory<T> {
  const byStore = new WeakMap<Store, Map<string, T>>()
  return {
    get(store, key) {
      let entries = byStore.get(store)
      if (!entries) {
        entries = new Map()
        byStore.set(store, entries)
      }
      let entry = entries.get(key)
      if (entry === undefined) {
        entry = init()
        entries.set(key, entry)
      }
      return entry
    },
  }
}

/** Mark `root` as the widget `key`, so focus can find its replacement after a re-render. */
export function markWidget(root: HTMLElement, key: string): void {
  root.dataset.pfWidget = key
}

/**
 * Focus an element of widget `key` once the current dispatch settles. An action
 * that re-renders replaces the widget, so the lookup runs on whatever DOM is current then.
 */
export function refocusAfter(key: string, pick: (root: HTMLElement) => HTMLElement | null | undefined): void {
  queueMicrotask(() => {
    const root = Array.from(document.querySelectorAll<HTMLElement>('[data-pf-widget]')).find(e => e.dataset.pfWidget === key)
    if (root) pick(root)?.focus()
  })
}
