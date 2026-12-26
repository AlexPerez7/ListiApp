import { useEffect, useState, type FormEvent } from 'react'
import { joinList, previewInvite, type InvitePreview } from '../lib/sharing'
import { useOnlineStatus } from '../hooks/useOnlineStatus'
import { BottomSheet } from './BottomSheet'
import styles from './ShareSheet.module.css'

interface JoinListSheetProps {
  token: string
  suggestedName: string
  onJoined: (listId: string) => void
  onClose: () => void
}

export function JoinListSheet({ token, suggestedName, onJoined, onClose }: JoinListSheetProps) {
  // undefined: cargando · null: el enlace ya no sirve
  const [preview, setPreview] = useState<InvitePreview | null | undefined>(undefined)
  const [name, setName] = useState(suggestedName)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [attempt, setAttempt] = useState(0)
  const online = useOnlineStatus()

  useEffect(() => {
    if (!online) return
    let active = true
    previewInvite(token)
      .then((result) => { if (active) { setPreview(result); setError(null) } })
      .catch((err: unknown) => { if (active) setError(err instanceof Error ? err.message : 'No se pudo revisar la invitación.') })
    return () => { active = false }
  }, [token, online, attempt])

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    if (busy || !name.trim()) return
    setBusy(true)
    setError(null)
    try {
      onJoined(await joinList(token, name.trim()))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo entrar a la lista.')
      setBusy(false)
    }
  }

  return (
    <BottomSheet title="Invitación a una lista" onClose={busy ? () => {} : onClose}>
      <div className={styles.content}>
        {!online ? (
          <p role="status">Necesitas conexión para aceptar la invitación. La guardamos hasta que vuelvas a estar en línea.</p>
        ) : preview === null ? (
          <>
            <p role="alert">Esta invitación ya no es válida. Pide que te envíen un enlace nuevo.</p>
            <button type="button" className="btn btn-block" onClick={onClose}>Entendido</button>
          </>
        ) : preview === undefined ? (
          error ? (
            <>
              <p className={styles.error} role="alert">{error}</p>
              <button type="button" className="btn btn-block" onClick={() => { setError(null); setAttempt((prev) => prev + 1) }}>Reintentar</button>
            </>
          ) : <p role="status">Revisando la invitación…</p>
        ) : preview.joined ? (
          <>
            <p>Ya tienes acceso a <strong>«{preview.name}»</strong>.</p>
            <button type="button" className="btn btn-primary btn-block" onClick={() => onJoined(preview.listId)}>Abrir la lista</button>
          </>
        ) : (
          <form className={styles.section} onSubmit={(event) => void handleSubmit(event)}>
            <p>Te invitaron a <strong>«{preview.name}»</strong>. Podrás ver, agregar y marcar sus ítems.</p>
            <label className="field">
              <span className="field-label">Tu nombre (lo verá quien te invitó)</span>
              <input className="input" type="text" value={name} maxLength={40} autoComplete="name" enterKeyHint="done" onChange={(event) => setName(event.target.value)} />
            </label>
            {error && <p className={styles.error} role="alert">{error}</p>}
            <button type="submit" className="btn btn-accent btn-block" disabled={busy || !name.trim()}>{busy ? 'Entrando…' : 'Unirme a la lista'}</button>
          </form>
        )}
      </div>
    </BottomSheet>
  )
}
