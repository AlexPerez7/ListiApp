import type { Category, Item, QuantityUnit, ShoppingList } from '../types'
import type { RealtimePayload } from '../hooks/useSyncedCollection'

export interface DbItem {
  id: string
  list_id: string
  name: string
  quantity: string | null
  quantity_value: number | null
  quantity_unit: QuantityUnit | null
  unit_price: number | null
  category_id: string | null
  price: number | null
  image_url: string | null
  icon_key: string | null
  position: number
  done: boolean
  created_at: string
}

export interface DbListRow {
  id: string
  user_id: string
  name: string
  created_at: string
  is_template: boolean
  budget: number | null
  budget_currency: string | null
  currency: string | null
  archived_at: string | null
}

export interface DbList extends DbListRow {
  items: DbItem[]
  list_members: { user_id: string }[]
}

export function mapItem(row: DbItem): Item {
  return {
    id: row.id,
    name: row.name,
    quantity: row.quantity ?? undefined,
    quantityValue: row.quantity_value ?? undefined,
    quantityUnit: row.quantity_unit ?? undefined,
    unitPrice: row.unit_price ?? undefined,
    categoryId: row.category_id ?? undefined,
    price: row.price ?? undefined,
    imageUrl: row.image_url ?? undefined,
    iconKey: row.icon_key ?? undefined,
    done: row.done,
    position: row.position,
    createdAt: new Date(row.created_at).getTime(),
  }
}

export function mapList(row: DbList, userId: string, categories: Category[]): ShoppingList {
  const sharedWithMe = row.user_id !== userId
  return {
    id: row.id,
    name: row.name,
    createdAt: new Date(row.created_at).getTime(),
    isTemplate: row.is_template,
    budget: row.budget ?? undefined,
    budgetCurrency: row.budget_currency ?? undefined,
    currency: row.currency ?? undefined,
    ...(sharedWithMe
      ? { sharedWithMe, sharedCategories: categories }
      : row.list_members.length > 0 ? { memberIds: row.list_members.map((member) => member.user_id) } : {}),
    items: row.items
      .slice()
      .sort((a, b) => a.position - b.position)
      .map(mapItem),
  }
}

export function itemToRow(listId: string, item: Item) {
  return {
    id: item.id,
    list_id: listId,
    name: item.name,
    quantity: item.quantity ?? null,
    quantity_value: item.quantityValue ?? null,
    quantity_unit: item.quantityUnit ?? null,
    unit_price: item.unitPrice ?? null,
    category_id: item.categoryId ?? null,
    price: item.price ?? null,
    image_url: item.imageUrl ?? null,
    icon_key: item.iconKey ?? null,
    position: item.position,
    done: item.done,
    created_at: new Date(item.createdAt).toISOString(),
  }
}

export function listToRow(list: ShoppingList) {
  return {
    id: list.id,
    name: list.name,
    is_template: list.isTemplate,
    budget: list.budget ?? null,
    budget_currency: list.budgetCurrency ?? null,
    currency: list.currency ?? null,
    created_at: new Date(list.createdAt).toISOString(),
  }
}

export function applyListChange(prev: ShoppingList[], payload: RealtimePayload, userId: string): ShoppingList[] {
  if (payload.eventType === 'DELETE') {
    const deletedId = (payload.old as Partial<DbListRow>).id
    return prev.filter((list) => list.id !== deletedId)
  }

  const row = payload.new as unknown as DbListRow
  if (row.archived_at) return prev.filter((list) => list.id !== row.id)
  const fields = { name: row.name, createdAt: new Date(row.created_at).getTime(), isTemplate: row.is_template,
    budget: row.budget ?? undefined, budgetCurrency: row.budget_currency ?? undefined, currency: row.currency ?? undefined }
  const exists = prev.some((list) => list.id === row.id)
  // Una lista ajena llega completa (ítems y categorías) con la próxima lectura.
  if (!exists && row.user_id !== userId) return prev
  const next = exists
    ? prev.map((list) => (list.id === row.id ? { ...list, ...fields } : list))
    : [{ id: row.id, items: [], ...fields }, ...prev]
  return next.sort((a, b) => b.createdAt - a.createdAt)
}

export function applyItemChange(prev: ShoppingList[], payload: RealtimePayload): ShoppingList[] {
  if (payload.eventType === 'DELETE') {
    const deletedId = (payload.old as Partial<DbItem>).id
    return prev.map((list) =>
      list.items.some((item) => item.id === deletedId)
        ? { ...list, items: list.items.filter((item) => item.id !== deletedId) }
        : list,
    )
  }

  const row = payload.new as unknown as DbItem
  const mapped = mapItem(row)
  return prev.map((list) => {
    if (list.id !== row.list_id) return list
    const exists = list.items.some((item) => item.id === row.id)
    const items = exists
      ? list.items.map((item) => (item.id === row.id ? mapped : item))
      : [...list.items, mapped].sort((a, b) => a.position - b.position)
    return { ...list, items }
  })
}

/** Dejar de tener acceso quita la lista; si sale otra persona, se actualiza quiénes la comparten. */
export function applyMemberChange(prev: ShoppingList[], payload: RealtimePayload, userId: string): ShoppingList[] {
  if (payload.eventType !== 'DELETE') return prev
  const { list_id: listId, user_id: memberId } = payload.old as { list_id?: string; user_id?: string }
  if (memberId === userId) return prev.filter((list) => list.id !== listId || !list.sharedWithMe)
  return prev.map((list) => list.id === listId && list.memberIds
    ? { ...list, memberIds: list.memberIds.filter((id) => id !== memberId) } : list)
}
