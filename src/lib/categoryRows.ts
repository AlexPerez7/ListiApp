import type { Category } from '../types'
import type { RealtimePayload } from '../hooks/useSyncedCollection'

export function byPosition(a: Category, b: Category): number {
  return a.position - b.position
}

export function applyCategoryChange(prev: Category[], payload: RealtimePayload): Category[] {
  if (payload.eventType === 'DELETE') {
    return prev.filter((category) => category.id !== (payload.old as Partial<Category>).id)
  }
  const row = payload.new as unknown as Category
  const mapped: Category = { id: row.id, name: row.name, icon: row.icon, position: row.position }
  const exists = prev.some((category) => category.id === mapped.id)
  const next = exists ? prev.map((category) => (category.id === mapped.id ? mapped : category)) : [...prev, mapped]
  return next.sort(byPosition)
}
