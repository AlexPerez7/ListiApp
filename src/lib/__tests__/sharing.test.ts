// @vitest-environment happy-dom
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { captureInvite, clearInvite, inviteUrl, memoryForSharedList, readInvite, withOwnCategories } from '../sharing'
import { detectAndroidApp, inAndroidApp, widgetIntentUrl } from '../widgetLink'
import { applyListChange, applyMemberChange } from '../../hooks/useShoppingLists'
import type { RealtimePayload } from '../../hooks/useSyncedCollection'
import type { Category, Item, ShoppingList } from '../../types'

const token = '6249456d-2eac-4b9b-808c-efd3b665d770'
const own: Category[] = [{ id: 'mia-pan', name: 'Panadería', icon: '🥖', position: 0 }, { id: 'mia-aseo', name: 'Aseo', icon: '🧽', position: 1 }]
const theirs: Category[] = [{ id: 'suya-pan', name: 'panaderia', icon: '🍞', position: 0 }, { id: 'suya-asado', name: 'Asado', icon: '🥩', position: 1 }]
const item = (id: string, categoryId?: string): Item => ({ id, name: id, categoryId, done: false, position: 0, createdAt: 0 })
const shared: ShoppingList = { id: 'l1', name: 'Súper', createdAt: 1, isTemplate: false, sharedWithMe: true, sharedCategories: theirs,
  items: [item('Pan', 'suya-pan'), item('Carne', 'suya-asado'), item('Té')] }
const mine: ShoppingList = { id: 'l2', name: 'Feria', createdAt: 2, isTemplate: false, memberIds: ['mama', 'tia'], items: [item('Pan', 'mia-pan')] }
const event = (payload: unknown) => payload as RealtimePayload

describe('enlace de invitación', () => {
  beforeEach(() => { clearInvite(); window.history.replaceState(null, '', '#/') })
  it('se guarda para después de iniciar sesión y sale de la URL', () => {
    window.history.replaceState(null, '', new URL(inviteUrl(token)).hash)
    expect(captureInvite()).toBe(token)
    expect(window.location.hash).toBe('#/')
    expect(readInvite()).toBe(token)
  })
  it('ignora otras rutas y códigos mal formados', () => {
    for (const hash of ['#/lista/abc', '#/invitacion/abc', `#/invitacion/${token}/x`]) {
      window.history.replaceState(null, '', hash)
      expect(captureInvite()).toBeNull()
    }
    expect(readInvite()).toBeNull()
  })
})

describe('categorías entre personas', () => {
  it('al copiar una lista ajena usa las categorías propias del mismo nombre', () => {
    expect(withOwnCategories(shared, own).map((entry) => entry.categoryId)).toEqual(['mia-pan', undefined, undefined])
    expect(withOwnCategories(mine, own)).toBe(mine.items)
  })
  it('sugiere en una lista ajena las categorías de su dueño', () => {
    const memory = { names: ['Pan'], categoryByName: new Map([['pan', 'mia-pan'], ['cloro', 'mia-aseo']]) }
    expect(memoryForSharedList(memory, own, shared)).toEqual({ names: ['Pan'], categoryByName: new Map([['pan', 'suya-pan']]) })
  })
})

describe('avisos de Realtime', () => {
  it('quita la lista ajena al perder el acceso, nunca una propia', () => {
    const lists = [mine, shared]
    expect(applyMemberChange(lists, event({ eventType: 'DELETE', old: { list_id: 'l1', user_id: 'yo' } }), 'yo')).toEqual([mine])
    expect(applyMemberChange(lists, event({ eventType: 'DELETE', old: { list_id: 'l2', user_id: 'yo' } }), 'yo')).toEqual(lists)
  })
  it('actualiza con quién comparto una lista e ignora las desconocidas', () => {
    const removed = event({ eventType: 'DELETE', old: { list_id: 'l2', user_id: 'tia' } })
    const once = applyMemberChange([mine], removed, 'yo')
    expect(once[0].memberIds).toEqual(['mama'])
    expect(applyMemberChange(once, removed, 'yo')[0].memberIds).toEqual(['mama'])
    expect(applyMemberChange([mine], event({ eventType: 'DELETE', old: { list_id: 'otra', user_id: 'tia' } }), 'yo')).toEqual([mine])
  })
  it('renombra una lista ajena conservando sus datos y no agrega una incompleta', () => {
    const row = { id: 'l1', user_id: 'dueña', name: 'Asado', created_at: '2026-12-26T00:00:00Z', is_template: false, archived_at: null }
    const [renamed] = applyListChange([shared], event({ eventType: 'UPDATE', new: row }), 'yo')
    expect(renamed).toMatchObject({ name: 'Asado', sharedWithMe: true, sharedCategories: theirs, items: shared.items })
    expect(applyListChange([], event({ eventType: 'UPDATE', new: row }), 'yo')).toEqual([])
    expect(applyListChange([], event({ eventType: 'INSERT', new: { ...row, user_id: 'yo' } }), 'yo')).toHaveLength(1)
  })
})

describe('vinculación del widget', () => {
  it('reconoce la app de Android por su origen', () => {
    detectAndroidApp()
    expect(inAndroidApp()).toBe(false)
    const referrer = vi.spyOn(document, 'referrer', 'get').mockReturnValue('android-app://io.github.alexperez7.listiapp/')
    detectAndroidApp()
    referrer.mockRestore()
    expect(inAndroidApp()).toBe(true)
  })
  it('fija el paquete que puede recibir el código', () => {
    const url = widgetIntentUrl('abc', { supabaseUrl: 'https://x.supabase.co', key: 'sb_publishable_x' })
    expect(url).toMatch(/^intent:\/\/vincular\?token=abc&api=https%3A%2F%2Fx\.supabase\.co&key=/)
    expect(url).toMatch(/#Intent;scheme=listiapp-widget;package=io\.github\.alexperez7\.listiapp;end$/)
  })
})
