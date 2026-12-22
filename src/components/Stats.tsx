import { useState } from 'react'
import type { Purchase } from '../types'
import { formatPrice, pluralize } from '../lib/format'
import { categorySpending, monthlySpending, spendingCurrencies } from '../lib/stats'
import styles from './Stats.module.css'

const MONTHS_SHOWN = 6

function monthLabel(key: string): string {
  const [year, month] = key.split('-').map(Number)
  const label = new Date(year, month - 1, 1).toLocaleDateString('es-CL', { month: 'long', year: 'numeric' })
  return label.charAt(0).toUpperCase() + label.slice(1)
}

/** Barras de una sola serie: cada una con su importe escrito. */
function Bars({ rows, currency, selected, onSelect }: {
  rows: { key: string; label: string; total: number }[]
  currency: string
  selected?: string
  onSelect?: (key: string) => void
}) {
  const max = Math.max(...rows.map((row) => row.total), 0)
  return <ul className={styles.bars}>
    {rows.map((row) => {
      const content = <>
        <span className={styles.barTop}><span>{row.label}</span><strong>{formatPrice(row.total, currency)}</strong></span>
        <span className={styles.track} aria-hidden="true"><span className={styles.fill} style={{ width: max ? `${(row.total / max) * 100}%` : 0 }} /></span>
      </>
      return <li key={row.key}>
        {onSelect
          ? <button type="button" className={`${styles.bar} ${selected === row.key ? styles.barSelected : ''}`} aria-pressed={selected === row.key} onClick={() => onSelect(row.key)}>{content}</button>
          : <div className={styles.bar}>{content}</div>}
      </li>
    })}
  </ul>
}

export function Stats({ purchases }: { purchases: Purchase[] }) {
  const currencies = spendingCurrencies(purchases)
  const [chosenCurrency, setCurrency] = useState<string>()
  const [chosenMonth, setMonth] = useState<string>()
  const currency = chosenCurrency && currencies.includes(chosenCurrency) ? chosenCurrency : currencies[0]

  if (!currency) return <div className="empty"><div className="empty-art">📊</div><p className="empty-title">Todavía no hay gastos</p><p>Aparecerán cuando finalices tus primeras compras.</p></div>

  const months = monthlySpending(purchases, currency).slice(0, MONTHS_SHOWN)
  const month = months.find((row) => row.key === chosenMonth) ?? months[0]
  const categories = categorySpending(purchases, currency, month.key)

  return <div className={styles.stats}>
    {currencies.length > 1 && <div className="chip-scroll" role="group" aria-label="Moneda">
      {currencies.map((code) => <button key={code} type="button" className={`chip ${code === currency ? 'chip-selected' : ''}`} aria-pressed={code === currency} onClick={() => setCurrency(code)}>{code}</button>)}
    </div>}
    <section className={styles.card}>
      <p className={styles.caption}>{monthLabel(month.key)}</p>
      <p className={styles.total}>{formatPrice(month.total, currency)} {currency}</p>
      <p className={styles.caption}>
        {pluralize(month.count, 'compra', 'compras')}
        {month.overBudget > 0 && ` · ${pluralize(month.overBudget, 'sobre el presupuesto', 'sobre el presupuesto')}`}
        {month.unpriced > 0 && ` · ${pluralize(month.unpriced, 'producto sin precio', 'productos sin precio')} (total incompleto)`}
      </p>
    </section>
    <section className={styles.card}>
      <h2>Por mes</h2>
      <Bars currency={currency} selected={month.key} onSelect={setMonth} rows={months.map((row) => ({ key: row.key, label: monthLabel(row.key), total: row.total }))} />
    </section>
    {categories.length > 0 && <section className={styles.card}>
      <h2>Por categoría · {monthLabel(month.key)}</h2>
      <Bars currency={currency} rows={categories.map((row) => ({ key: row.name, label: row.name, total: row.total }))} />
    </section>}
  </div>
}
