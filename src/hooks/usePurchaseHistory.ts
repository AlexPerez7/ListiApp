import { useEffect, useRef } from 'react'
import type { Purchase, PurchaseItem } from '../types'
import { supabase } from '../lib/supabaseClient'
import { readAllPages } from '../lib/pagination'
import { enqueue } from '../lib/outbox'
import { useSyncedCollection, type RealtimePayload } from './useSyncedCollection'

interface DbPurchase {
  id: string; name: string; completed_at: string; currency: string; total: number
  purchased_count: number; unpriced_count: number; budget: number | null; budget_currency: string | null; items: PurchaseItem[]
}
const COLUMNS = 'id,name,completed_at,currency,total,purchased_count,unpriced_count,budget,budget_currency,items'
function mapPurchase(row: DbPurchase): Purchase {
  return { id: row.id, name: row.name, completedAt: new Date(row.completed_at).getTime(), currency: row.currency,
    total: row.total, purchasedCount: row.purchased_count, unpricedCount: row.unpriced_count,
    budget: row.budget ?? undefined, budgetCurrency: row.budget_currency ?? undefined, items: row.items }
}
const sort = (entries: Purchase[]) => [...entries].sort((a, b) => b.completedAt - a.completedAt)
const BATCH = 100

async function readHistory(known: Purchase[]): Promise<Purchase[]> {
  // Las compras no se modifican: las que ya están confirmadas en la copia local
  // no se vuelven a descargar, solo se comprueba que sigan existiendo.
  const saved = new Map(known.filter((entry) => !entry.pending).map((entry) => [entry.id, entry]))
  if (saved.size === 0) {
    return (await readAllPages<DbPurchase>((from, to) => supabase.from('purchase_history')
      .select(COLUMNS).order('id').range(from, to))).map(mapPurchase)
  }
  const ids = (await readAllPages<{ id: string }>((from, to) => supabase.from('purchase_history')
    .select('id').order('id').range(from, to))).map((row) => row.id)
  const missing = ids.filter((id) => !saved.has(id))
  const fetched = new Map<string, Purchase>()
  for (let from = 0; from < missing.length; from += BATCH) {
    const { data, error } = await supabase.from('purchase_history').select(COLUMNS).in('id', missing.slice(from, from + BATCH))
    if (error) throw new Error(error.message)
    for (const row of data as DbPurchase[]) fetched.set(row.id, mapPurchase(row))
  }
  return ids.flatMap((id) => saved.get(id) ?? fetched.get(id) ?? [])
}
/** Sin `known` descarga todo (p. ej. para exportar un respaldo). */
export async function fetchPurchaseHistory(known: Purchase[] = []): Promise<Purchase[] | null> {
  try {
    return sort(await readHistory(known))
  } catch (error) { console.error('No se pudo cargar el historial:', error); return null }
}
const REALTIME = [{ table: 'purchase_history', byUser: true, apply: (previous: Purchase[], payload: RealtimePayload) => {
  if (payload.eventType === 'DELETE') return previous.filter((entry) => entry.id !== payload.old.id)
  const row = mapPurchase(payload.new as unknown as DbPurchase)
  return sort([row, ...previous.filter((entry) => entry.id !== row.id)])
} }]
export function usePurchaseHistory(userId: string) {
  const knownRef = useRef<Purchase[]>([])
  const { data: purchases, setData, loading } = useSyncedCollection<Purchase>({ userId, name: 'purchases', fetchAll: () => fetchPurchaseHistory(knownRef.current), realtime: REALTIME })
  useEffect(() => { knownRef.current = purchases }, [purchases])
  function addPreview(entry: Purchase) { setData((previous) => sort([entry, ...previous.filter((row) => row.id !== entry.id)])) }
  function importPurchases(entries: Purchase[]) {
    for (const entry of entries) {
      const id = crypto.randomUUID()
      addPreview({ ...entry, id, pending: true })
      enqueue(`restaurar la compra «${entry.name}»`, { kind: 'upsert', table: 'purchase_history', ignoreDuplicates: true,
        values: { id, source_list_id: null, name: entry.name, completed_at: new Date(entry.completedAt).toISOString(),
          currency: entry.currency, total: entry.total, budget: entry.budget ?? null, budget_currency: entry.budgetCurrency ?? null,
          items: entry.items },
      })
    }
  }
  function deletePurchase(purchase: Purchase) {
    setData((previous) => previous.filter((row) => row.id !== purchase.id))
    enqueue(`eliminar la compra «${purchase.name}»`, { kind: 'delete', table: 'purchase_history', match: { id: purchase.id } })
  }
  return { purchases, loading, addPreview, importPurchases, deletePurchase }
}
