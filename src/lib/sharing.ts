// Listas compartidas: invitaciones por enlace y personas con acceso.
//
// Estas llamadas no pasan por la cola: conceden o quitan acceso, necesitan la
// respuesta del servidor y no hay datos que perder si fallan. Lo que se edita
// dentro de una lista compartida (y salir de ella) sí pasa por la cola.
import { supabase } from './supabaseClient'
import { getPendingCount } from './outbox'
import { normalizeProductName } from './productCatalog'
import type { ItemMemory } from './itemSuggestions'
import type { Category, Item, ShoppingList } from '../types'

const KEY = 'listiapp-invite'
const INVITE_HASH = /^#\/invitacion\/([0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12})$/i

export interface Invite { token: string; expiresAt: number }
export interface Member { userId: string; name: string }
export interface InvitePreview { listId: string; name: string; joined: boolean }

/**
 * Guarda la invitación del enlace abierto y la saca de la URL. Va a localStorage
 * porque confirmar el correo de una cuenta nueva abre otra pestaña.
 */
export function captureInvite(): string | null {
  const token = window.location.hash.match(INVITE_HASH)?.[1]
  if (!token) return null
  try {
    localStorage.setItem(KEY, token)
  } catch {
    // sin almacenamiento sirve igual si la sesión ya está abierta
  }
  window.history.replaceState(null, '', '#/')
  return token
}

export function readInvite(): string | null {
  try {
    return localStorage.getItem(KEY)
  } catch {
    return null
  }
}

export function clearInvite(): void {
  try {
    localStorage.removeItem(KEY)
  } catch {
    // nada que limpiar
  }
}

export function inviteUrl(token: string): string {
  return new URL(`${import.meta.env.BASE_URL}#/invitacion/${token}`, window.location.origin).href
}

function fail(error: { message: string; code?: string }, fallback: string): never {
  console.error(fallback, error.message)
  if (!navigator.onLine) throw new Error('Necesitas conexión a internet.')
  // Mensajes propios de la base de datos, ya escritos para la persona.
  if (error.code === 'P0002' || error.code === '23514') throw new Error(error.message)
  throw new Error(fallback)
}

interface InviteRow { token: string; expires_at: string }
const mapInvite = (row: InviteRow): Invite => ({ token: row.token, expiresAt: new Date(row.expires_at).getTime() })

export async function fetchSharing(listId: string): Promise<{ invite: Invite | null; members: Member[] }> {
  const [invites, members] = await Promise.all([
    supabase.from('list_invites').select('token, expires_at').eq('list_id', listId).gt('expires_at', new Date().toISOString()),
    supabase.from('list_members').select('user_id, name').eq('list_id', listId).order('joined_at'),
  ])
  const error = invites.error ?? members.error
  if (error) fail(error, 'No se pudo cargar con quién compartes la lista.')
  const invite = (invites.data as InviteRow[])[0]
  return {
    invite: invite ? mapInvite(invite) : null,
    members: (members.data as { user_id: string; name: string }[]).map((row) => ({ userId: row.user_id, name: row.name })),
  }
}

export async function createInvite(listId: string): Promise<Invite> {
  // Una lista recién creada puede no haber llegado todavía al servidor.
  if (getPendingCount() > 0) throw new Error('Espera a que se sincronicen tus cambios e intenta de nuevo.')
  const { data, error } = await supabase.rpc('create_list_invite', { p_list_id: listId })
  if (error) fail(error, 'No se pudo crear el enlace. Intenta de nuevo.')
  return mapInvite((data as InviteRow[])[0])
}

export async function revokeInvite(listId: string): Promise<void> {
  const { error } = await supabase.from('list_invites').delete().eq('list_id', listId)
  if (error) fail(error, 'No se pudo desactivar el enlace. Intenta de nuevo.')
}

export async function removeMember(listId: string, userId: string): Promise<void> {
  const { error } = await supabase.from('list_members').delete().eq('list_id', listId).eq('user_id', userId)
  if (error) fail(error, 'No se pudo quitar a esta persona. Intenta de nuevo.')
}

/** null: el enlace no existe, se desactivó o caducó. */
export async function previewInvite(token: string): Promise<InvitePreview | null> {
  const { data, error } = await supabase.rpc('preview_list_invite', { p_token: token })
  if (error) fail(error, 'No se pudo revisar la invitación. Intenta de nuevo.')
  const row = (data as { list_id: string; name: string; joined: boolean }[])[0]
  return row ? { listId: row.list_id, name: row.name, joined: row.joined } : null
}

export async function joinList(token: string, name: string): Promise<string> {
  const { data, error } = await supabase.rpc('join_list', { p_token: token, p_name: name })
  if (error) fail(error, 'No se pudo entrar a la lista. Intenta de nuevo.')
  return data as string
}

/** Correspondencia de categorías por nombre entre dos personas. */
function categoryMap(from: Category[], to: Category[]): (id: string | undefined) => string | undefined {
  const target = new Map(to.map((category) => [normalizeProductName(category.name), category.id]))
  const map = new Map(from.map((category) => [category.id, target.get(normalizeProductName(category.name))]))
  return (id) => (id ? map.get(id) : undefined)
}

/** Ítems de una lista ajena con las categorías propias (para copiarla o recordar sus productos). */
export function withOwnCategories(list: ShoppingList, own: Category[]): Item[] {
  if (!list.sharedWithMe) return list.items
  const translate = categoryMap(list.sharedCategories ?? [], own)
  return list.items.map((item) => ({ ...item, categoryId: translate(item.categoryId) }))
}

/** Lo que recuerda la app, expresado en las categorías de una lista ajena. */
export function memoryForSharedList(memory: ItemMemory, own: Category[], list: ShoppingList): ItemMemory {
  const translate = categoryMap(own, list.sharedCategories ?? [])
  const categoryByName = new Map<string, string>()
  for (const [name, id] of memory.categoryByName) {
    const translated = translate(id)
    if (translated) categoryByName.set(name, translated)
  }
  return { ...memory, categoryByName }
}
