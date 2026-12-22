import { supabase } from './supabaseClient'

const BUCKET = 'item-images'
const BATCH = 100

/** Borra todos los archivos de una carpeta de Storage, por tandas. */
async function removeFolder(folder: string): Promise<void> {
  for (;;) {
    const { data, error } = await supabase.storage.from(BUCKET).list(folder, { limit: BATCH })
    if (error) throw new Error('No se pudieron revisar tus fotos. Intenta de nuevo.')
    // Las subcarpetas vienen sin id: no son archivos.
    const paths = data.filter((entry) => entry.id !== null).map((entry) => `${folder}/${entry.name}`)
    if (paths.length === 0) return
    const removed = await supabase.storage.from(BUCKET).remove(paths)
    // Sin avance no tiene sentido repetir: evita un bucle sin fin.
    if (removed.error || removed.data.length === 0) throw new Error('No se pudieron borrar tus fotos. Intenta de nuevo.')
  }
}

/**
 * Elimina las fotos y luego la cuenta con todos sus datos. Las fotos van primero
 * porque sin cuenta ya no habría permiso ni forma de reintentar.
 */
export async function deleteAccount(userId: string): Promise<void> {
  if (!navigator.onLine) throw new Error('Necesitas conexión para eliminar tu cuenta.')
  await removeFolder(userId)
  await removeFolder(`${userId}/catalog`)
  const { error } = await supabase.rpc('delete_account')
  if (error) {
    console.error('deleteAccount:', error)
    throw new Error('No se pudo eliminar la cuenta. Intenta de nuevo.')
  }
}
