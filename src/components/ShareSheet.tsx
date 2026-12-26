import { useEffect, useState } from 'react'
import type { ShoppingList } from '../types'
import { createInvite, fetchSharing, inviteUrl, removeMember, revokeInvite, type Invite, type Member } from '../lib/sharing'
import { confirmDialog } from '../lib/confirm'
import { showToast } from '../lib/toast'
import { useOnlineStatus } from '../hooks/useOnlineStatus'
import { BottomSheet } from './BottomSheet'
import { Icon } from './Icon'
import styles from './ShareSheet.module.css'

interface ShareSheetProps {
  list: ShoppingList
  onShareText: () => void
  /** Cambió quién tiene acceso: hay que volver a leer la lista. */
  onChanged: () => void
  onClose: () => void
}

const message = (err: unknown) => (err instanceof Error ? err.message : 'Algo salió mal. Intenta de nuevo.')

export function ShareSheet({ list, onShareText, onChanged, onClose }: ShareSheetProps) {
  const [invite, setInvite] = useState<Invite | null>(null)
  const [members, setMembers] = useState<Member[]>([])
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const online = useOnlineStatus()

  useEffect(() => {
    if (!online) return
    let active = true
    fetchSharing(list.id)
      .then((sharing) => {
        if (!active) return
        setInvite(sharing.invite)
        setMembers(sharing.members)
        setError(null)
      })
      .catch((err: unknown) => { if (active) setError(message(err)) })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [list.id, online])

  async function run(action: () => Promise<void>) {
    if (busy) return
    setBusy(true)
    setError(null)
    try {
      await action()
    } catch (err) {
      setError(message(err))
    } finally {
      setBusy(false)
    }
  }

  async function sendInvite(url: string) {
    if (navigator.share) {
      try {
        await navigator.share({ title: list.name, text: `Te comparto mi lista «${list.name}» en ListiApp. Ábrela aquí:`, url })
      } catch {
        // la persona canceló el diálogo de compartir
      }
      return
    }
    await copy(url)
  }

  async function copy(url: string) {
    try {
      await navigator.clipboard.writeText(url)
      showToast({ kind: 'success', message: 'Enlace copiado' })
    } catch {
      setError('No se pudo copiar. Mantén presionado el enlace para copiarlo.')
    }
  }

  async function handleRemove(member: Member) {
    const confirmed = await confirmDialog({
      title: `¿Quitar a ${member.name}?`,
      message: 'Dejará de ver esta lista. El enlace actual también se desactivará.',
      confirmLabel: 'Quitar',
    })
    if (!confirmed) return
    await run(async () => {
      await removeMember(list.id, member.userId)
      setMembers((prev) => prev.filter((entry) => entry.userId !== member.userId))
      setInvite(null)
      onChanged()
    })
  }

  const url = invite && inviteUrl(invite.token)

  return (
    <BottomSheet title="Compartir lista" onClose={onClose}>
      <div className={styles.content}>
        <section className={styles.section}>
          <h3 className="section-label">Comprar entre varios</h3>
          <p className={styles.hint}>Quien abra el enlace y entre con su cuenta podrá ver esta lista y agregar, editar y marcar ítems. Solo tú puedes finalizar la compra.</p>
          {!online ? (
            <p role="status">Necesitas conexión para invitar a alguien.</p>
          ) : loading ? (
            <p role="status">Cargando…</p>
          ) : url ? (
            <>
              <input className="input" type="text" readOnly value={url} aria-label="Enlace de invitación" onFocus={(event) => event.target.select()} />
              <p className={styles.hint}>Vence el {new Date(invite.expiresAt).toLocaleDateString('es-CL', { day: 'numeric', month: 'long' })}. Envíalo solo a quien quieras invitar.</p>
              <button type="button" className="btn btn-accent btn-block" onClick={() => void sendInvite(url)}>
                <Icon name="share" size={18} />
                Enviar enlace
              </button>
              <div className="btn-row">
                <button type="button" className="btn" onClick={() => void copy(url)}>Copiar</button>
                <button type="button" className="btn btn-danger-soft" disabled={busy} onClick={() => void run(async () => {
                  await revokeInvite(list.id)
                  setInvite(null)
                })}>
                  Desactivar
                </button>
              </div>
            </>
          ) : (
            <button type="button" className="btn btn-accent btn-block" disabled={busy} onClick={() => void run(async () => setInvite(await createInvite(list.id)))}>
              <Icon name="users" size={18} />
              {busy ? 'Creando…' : 'Crear enlace de invitación'}
            </button>
          )}
          {error && <p className={styles.error} role="alert">{error}</p>}
        </section>

        {members.length > 0 && (
          <section className={styles.section}>
            <h3 className="section-label">Con acceso</h3>
            <ul className={styles.members}>
              {members.map((member) => (
                <li key={member.userId} className={styles.member}>
                  <Icon name="user" size={20} />
                  <span className={styles.memberName}>{member.name}</span>
                  <button type="button" className="icon-btn" disabled={busy || !online} aria-label={`Quitar a ${member.name}`} onClick={() => void handleRemove(member)}>
                    <Icon name="close" size={18} />
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}

        <section className={styles.section}>
          <h3 className="section-label">Enviar una copia</h3>
          <button type="button" className="btn btn-block" onClick={() => { onClose(); onShareText() }}>
            <Icon name="list" size={18} />
            Enviar como texto
          </button>
        </section>
      </div>
    </BottomSheet>
  )
}
