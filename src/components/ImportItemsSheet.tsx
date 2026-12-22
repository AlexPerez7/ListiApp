import { useState, type FormEvent } from 'react'
import type { ShoppingList } from '../types'
import { pluralize } from '../lib/format'
import { BottomSheet } from './BottomSheet'

const NEW_LIST = ''

export function ImportItemsSheet({ names, lists, onImport, onClose }: {
  names: string[]
  lists: ShoppingList[]
  /** Sin `listId` crea una lista nueva. */
  onImport: (listId?: string) => void
  onClose: () => void
}) {
  const [target, setTarget] = useState(NEW_LIST)
  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    onImport(target || undefined)
  }
  return (
    <BottomSheet title="Agregar texto compartido" onClose={onClose}>
      <form className="field" onSubmit={handleSubmit}>
        <p>{pluralize(names.length, 'ítem', 'ítems')}: {names.slice(0, 8).join(', ')}{names.length > 8 ? '…' : ''}</p>
        <label className="field">
          <span className="field-label">Agregar a</span>
          <select className="input" value={target} onChange={(event) => setTarget(event.target.value)}>
            <option value={NEW_LIST}>Una lista nueva</option>
            {lists.filter((list) => !list.isTemplate).map((list) => <option key={list.id} value={list.id}>{list.name}</option>)}
          </select>
        </label>
        <button type="submit" className="btn btn-accent btn-block">Agregar</button>
      </form>
    </BottomSheet>
  )
}
