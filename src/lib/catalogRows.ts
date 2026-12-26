import type { ProductCatalogEntry } from '../types'
import type { RealtimePayload } from '../hooks/useSyncedCollection'

export interface DbProductCatalogEntry {
  id: string
  name: string
  icon_key: string
  image_url: string | null
}

export function mapEntry(row: DbProductCatalogEntry): ProductCatalogEntry {
  return { id: row.id, name: row.name, iconKey: row.icon_key, imageUrl: row.image_url ?? undefined }
}

export function sortEntries(entries: ProductCatalogEntry[]): ProductCatalogEntry[] {
  return [...entries].sort((a, b) => a.name.localeCompare(b.name, 'es'))
}

export function applyCatalogChange(prev: ProductCatalogEntry[], payload: RealtimePayload): ProductCatalogEntry[] {
  if (payload.eventType === 'DELETE') {
    return prev.filter((entry) => entry.id !== (payload.old as Partial<DbProductCatalogEntry>).id)
  }
  const mapped = mapEntry(payload.new as unknown as DbProductCatalogEntry)
  const exists = prev.some((entry) => entry.id === mapped.id)
  return sortEntries(exists ? prev.map((entry) => (entry.id === mapped.id ? mapped : entry)) : [...prev, mapped])
}
