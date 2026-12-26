import { supabase } from '../lib/supabaseClient'
import { DEFAULT_CATEGORIES } from '../lib/categories'
import { enqueue } from '../lib/outbox'
import type { Category } from '../types'
import { useSyncedCollection } from './useSyncedCollection'
import { readAllPages } from '../lib/pagination'
import { applyCategoryChange, byPosition } from '../lib/categoryRows'

const COLUMNS = 'id, name, icon, position'

export async function fetchCategories(userId: string): Promise<Category[] | null> {
  try {
    // También se pueden leer las categorías de quien comparte una lista: acá no van.
    return (await readAllPages<Category>((from, to) => supabase.from('categories')
      .select(COLUMNS).eq('user_id', userId).order('id').range(from, to))).sort(byPosition)
  } catch (error) {
    console.error('Error al cargar categorías:', error)
    return null
  }
}

// Cuenta nueva: crea las categorías por defecto y las devuelve.
async function seedIfEmpty(rows: Category[]): Promise<Category[]> {
  if (rows.length > 0) return rows
  const { data, error } = await supabase
    .from('categories')
    .insert(DEFAULT_CATEGORIES.map((category, index) => ({ ...category, position: index })))
    .select(COLUMNS)
  if (error) {
    console.error('Error al crear categorías iniciales:', error.message)
    return rows
  }
  return ((data ?? []) as Category[]).sort(byPosition)
}

const REALTIME = [{ table: 'categories', byUser: true, apply: applyCategoryChange }]

export function useCategories(userId: string) {
  const { data: categories, setData: setCategories, loading } = useSyncedCollection<Category>({
    userId,
    name: 'categories',
    fetchAll: () => fetchCategories(userId),
    realtime: REALTIME,
    afterFirstFetch: seedIfEmpty,
  })

  function createCategory(name: string, icon: string, restoredPosition?: number): Category {
    const id = crypto.randomUUID()
    const position = restoredPosition ?? (categories.length > 0 ? Math.max(...categories.map((c) => c.position)) + 1 : 0)
    setCategories((prev) => [...prev, { id, name, icon, position }])
    enqueue('crear la categoría', { kind: 'upsert', table: 'categories', values: { id, name, icon, position } })
    return { id, name, icon, position }
  }

  function updateCategory(categoryId: string, name: string, icon: string) {
    setCategories((prev) =>
      prev.map((category) => (category.id === categoryId ? { ...category, name, icon } : category)),
    )
    enqueue('editar la categoría', {
      kind: 'update',
      table: 'categories',
      values: { name, icon },
      match: { id: categoryId },
    })
  }

  function reorderCategories(orderedCategoryIds: string[]) {
    const positionById = new Map(orderedCategoryIds.map((id, index) => [id, index]))
    setCategories((prev) =>
      prev
        .map((category) =>
          positionById.has(category.id) ? { ...category, position: positionById.get(category.id)! } : category,
        )
        .sort(byPosition),
    )
    enqueue('reordenar las categorías', { kind: 'rpc', fn: 'reorder_categories', args: { p_ids: orderedCategoryIds } })
  }

  function deleteCategory(categoryId: string) {
    setCategories((prev) => prev.filter((category) => category.id !== categoryId))
    enqueue('eliminar la categoría', { kind: 'delete', table: 'categories', match: { id: categoryId } })
  }

  return { categories, loading, createCategory, updateCategory, deleteCategory, reorderCategories }
}
