import { useState, type FormEvent } from 'react'
import { useOnlineStatus } from '../hooks/useOnlineStatus'
import { BottomSheet } from './BottomSheet'

const CONFIRM_WORD = 'ELIMINAR'

interface DeleteAccountSheetProps {
  onDelete: () => Promise<void>
  onClose: () => void
}

export function DeleteAccountSheet({ onDelete, onClose }: DeleteAccountSheetProps) {
  const [word, setWord] = useState('')
  const [busy, setBusy] = useState(false)
  const online = useOnlineStatus()
  const ready = word.trim().toUpperCase() === CONFIRM_WORD && online && !busy

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    if (!ready) return
    setBusy(true)
    await onDelete()
    setBusy(false)
  }

  return (
    <BottomSheet title="Eliminar cuenta" onClose={busy ? () => {} : onClose}>
      <form className="field" onSubmit={(event) => void handleSubmit(event)}>
        <p>Se borrarán para siempre tu cuenta, listas, historial, categorías, productos y fotos. <strong>No se puede deshacer.</strong></p>
        <p>Si quieres conservar una copia, cierra este panel y usa «Exportar respaldo» antes.</p>
        <label className="field-label" htmlFor="delete-account-word">Escribe {CONFIRM_WORD} para confirmar</label>
        <input id="delete-account-word" className="input" type="text" value={word} autoComplete="off" autoCapitalize="characters" onChange={(event) => setWord(event.target.value)} />
        {!online && <p role="status">Necesitas conexión para eliminar tu cuenta.</p>}
        <button type="submit" className="btn btn-danger btn-block" disabled={!ready}>{busy ? 'Eliminando…' : 'Eliminar mi cuenta'}</button>
      </form>
    </BottomSheet>
  )
}
