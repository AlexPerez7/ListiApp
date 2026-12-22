import { describe, expect, it } from 'vitest'
import type { Purchase } from '../../types'
import { categorySpending, lastPrice, monthlySpending, spendingCurrencies } from '../stats'
import { parseItemLines } from '../sharedText'

const purchase = (day: string, extra: Partial<Purchase> = {}): Purchase => ({ id: day, name: 'Compra', completedAt: new Date(`${day}T12:00:00`).getTime(),
  currency: 'CLP', total: 3000, purchasedCount: 1, unpricedCount: 0,
  items: [{ id: 'i', name: 'Leche', done: true, price: 3000, unitPrice: 1500, quantityValue: 2, quantityUnit: 'l', position: 0, categoryName: 'Lácteos' }], ...extra })
const history = [
  purchase('2026-11-30'),
  purchase('2026-12-01', { total: 0.3, budget: 0.1, currency: 'USD', items: [] }),
  purchase('2026-12-05', { budget: 1000 }),
  purchase('2026-12-20', { total: 500, unpricedCount: 1, items: [{ id: 'p', name: 'Pan', done: true, price: 500, position: 0 },
    { id: 'n', name: 'Leche', done: false, price: 9999, position: 1 }] }),
]

describe('estadísticas de gasto', () => {
  it('agrupa por mes sin mezclar monedas', () => {
    expect(spendingCurrencies(history)).toEqual(['CLP', 'USD'])
    expect(monthlySpending(history, 'CLP')).toEqual([
      { key: '2026-12', total: 3500, count: 2, unpriced: 1, overBudget: 1 },
      { key: '2026-11', total: 3000, count: 1, unpriced: 0, overBudget: 0 },
    ])
  })
  it('reparte por categoría solo lo comprado', () => {
    expect(categorySpending(history, 'CLP', '2026-12')).toEqual([{ name: 'Lácteos', total: 3000 }, { name: 'Sin categoría', total: 500 }])
  })
  it('recuerda el último precio pagado en la misma moneda', () => {
    expect(lastPrice(history, 'leche', 'CLP')).toMatchObject({ price: 1500, mode: 'unit', unit: 'l', date: history[2].completedAt })
    expect(lastPrice(history, 'Pan', 'CLP')).toMatchObject({ price: 500, mode: 'total' })
    expect(lastPrice(history, 'Leche', 'USD')).toBeUndefined()
  })
})

describe('texto compartido', () => {
  it('convierte líneas en ítems y entiende una lista compartida por la app', () => {
    expect(parseItemLines('🛒 Súper\n\n☐ Leche (2 l)\n- Pan integral\n[x] Huevos\n3. Arroz\n2 kg papas\nhttps://x.cl\n')).toEqual([
      { name: 'Leche', quantity: '2 l' }, { name: 'Pan integral' }, { name: 'Huevos' }, { name: 'Arroz' }, { name: '2 kg papas' },
    ])
  })
})
