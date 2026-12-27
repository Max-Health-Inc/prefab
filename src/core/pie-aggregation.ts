/** The label of the slice that collects the grouped rows. */
export const PIE_OTHER_LABEL = 'Other'

export function isPieValue(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0
}

/** What is wrong with a pie's grouping options, independent of its rows. */
export function pieAggregationOptionsError(
  below: unknown,
  except: unknown,
  dataKey: string | undefined,
  nameKey: string | undefined,
): string | undefined {
  if (below == null && except == null) return undefined
  if (below != null && except != null) return 'Pie aggregation options are mutually exclusive'
  if (below != null && (typeof below !== 'number' || !Number.isFinite(below) || below < 0 || below > 1)) {
    return 'Pie aggregateBelow must be a finite fraction from 0 to 1'
  }
  if (dataKey === nameKey) return 'Pie aggregation requires different dataKey and nameKey'
  return undefined
}

/**
 * Group rows below a fraction of the original total (`below`) or outside a list
 * of labels (`except`) into one `Other` row, keeping the total. Rows pass through
 * untouched unless one of the options is set; existing `Other` rows join the new one.
 */
export function aggregatePieData(
  rows: Record<string, unknown>[],
  dataKey: string,
  nameKey: string,
  below?: unknown,
  except?: unknown,
): Record<string, unknown>[] {
  if (below == null && except == null) return rows
  const optionsError = pieAggregationOptionsError(below, except, dataKey, nameKey)
  if (optionsError !== undefined) throw new Error(optionsError)
  if (except != null && (!Array.isArray(except) || except.some(label => typeof label !== 'string'))) {
    throw new Error('Pie aggregateExcept must resolve to a list of labels')
  }
  let total = 0
  for (const row of rows) {
    const value = row[dataKey]
    if (!isPieValue(value)) throw new Error('Pie aggregation requires finite non-negative numeric values')
    total += value
  }
  if (!Number.isFinite(total)) throw new Error('Pie aggregation requires a finite total')
  if (typeof below === 'number' && total === 0) return rows
  const labels = new Set<unknown>(Array.isArray(except) ? except : [])
  const keep = (row: Record<string, unknown>): boolean =>
    typeof below === 'number' ? Number(row[dataKey]) / total >= below : labels.has(row[nameKey])
  if (rows.every(keep)) return rows
  const kept: Record<string, unknown>[] = []
  let other = 0
  for (const row of rows) {
    if (keep(row) && row[nameKey] !== PIE_OTHER_LABEL) kept.push(row)
    else other += Number(row[dataKey])
  }
  const existingOther = rows.find(row => row[nameKey] === PIE_OTHER_LABEL)
  return [...kept, { ...existingOther, [nameKey]: PIE_OTHER_LABEL, [dataKey]: other }]
}
