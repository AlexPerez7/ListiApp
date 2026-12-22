import type { Purchase, QuantityUnit } from '../types'
import { canonicalProductName } from './productCatalog'
import { itemTotal } from './pricing'

// Los importes nunca se convierten: cada cálculo es de una sola moneda.

export interface SpendingRow {
  key: string
  total: number
  /** Compras incluidas. */
  count: number
  /** Productos comprados sin precio: el total real es mayor. */
  unpriced: number
  /** Compras que superaron su presupuesto (en la misma moneda). */
  overBudget: number
}

export const monthKey = (time: number): string => {
  const date = new Date(time)
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
}

export function spendingCurrencies(purchases: Purchase[]): string[] {
  const count = new Map<string, number>()
  for (const entry of purchases) count.set(entry.currency, (count.get(entry.currency) ?? 0) + 1)
  return [...count].sort((a, b) => b[1] - a[1]).map(([currency]) => currency)
}

const toCents = (value: number) => Math.round(value * 100)

/** Gasto por mes, del más reciente al más antiguo. */
export function monthlySpending(purchases: Purchase[], currency: string): SpendingRow[] {
  const months = new Map<string, SpendingRow>()
  for (const entry of purchases) {
    if (entry.currency !== currency) continue
    const key = monthKey(entry.completedAt)
    const row = months.get(key) ?? { key, total: 0, count: 0, unpriced: 0, overBudget: 0 }
    row.total = (toCents(row.total) + toCents(entry.total)) / 100
    row.count++
    row.unpriced += entry.unpricedCount
    if (entry.budget !== undefined && (entry.budgetCurrency ?? entry.currency) === currency && entry.total > entry.budget) row.overBudget++
    months.set(key, row)
  }
  return [...months.values()].sort((a, b) => b.key.localeCompare(a.key))
}

/** Gasto de un mes por categoría, de mayor a menor. */
export function categorySpending(purchases: Purchase[], currency: string, month: string): { name: string; total: number }[] {
  const totals = new Map<string, number>()
  for (const entry of purchases) {
    if (entry.currency !== currency || monthKey(entry.completedAt) !== month) continue
    for (const item of entry.items) {
      const total = item.done ? itemTotal(item) : undefined
      if (total === undefined) continue
      const name = item.categoryName ?? 'Sin categoría'
      totals.set(name, (totals.get(name) ?? 0) + toCents(total))
    }
  }
  return [...totals].map(([name, cents]) => ({ name, total: cents / 100 })).sort((a, b) => b.total - a.total)
}

export interface LastPrice {
  price: number
  mode: 'unit' | 'total'
  unit?: QuantityUnit
  date: number
}

/** Último precio pagado por un producto en esa moneda. */
export function lastPrice(purchases: Purchase[], name: string, currency: string): LastPrice | undefined {
  const key = canonicalProductName(name)
  if (!key) return undefined
  let found: LastPrice | undefined
  for (const entry of purchases) {
    if (entry.currency !== currency || (found && entry.completedAt <= found.date)) continue
    const item = entry.items.find((candidate) => candidate.done && canonicalProductName(candidate.name) === key
      && (candidate.unitPrice !== undefined || candidate.price !== undefined))
    if (!item) continue
    found = item.unitPrice !== undefined
      ? { price: item.unitPrice, mode: 'unit', unit: item.quantityUnit, date: entry.completedAt }
      : { price: item.price!, mode: 'total', date: entry.completedAt }
  }
  return found
}
