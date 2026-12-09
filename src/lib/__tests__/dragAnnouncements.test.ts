import { describe, expect, it } from 'vitest'
import { createDragAnnouncements, dragInstructions } from '../dragAnnouncements'

const names: Record<string, string> = { a: 'Leche', b: 'Pan', c: 'Queso' }
const ids = ['a', 'b', 'c']
const announce = createDragAnnouncements((id) => (id in names ? { name: names[id], ids } : undefined))
const event = (active: string, over: string | null) => ({ active: { id: active }, over: over ? { id: over } : null }) as never

describe('anuncios de arrastre en español', () => {
  it('anuncia inicio, desplazamiento, soltado y cancelación con la posición', () => {
    expect(announce.onDragStart!(event('a', null))).toBe('Tomaste «Leche». Posición 1 de 3.')
    expect(announce.onDragOver!(event('a', 'c'))).toBe('«Leche» está sobre «Queso». Posición 3 de 3.')
    expect(announce.onDragOver!(event('a', null))).toBe('«Leche» ya no está sobre otro elemento.')
    expect(announce.onDragEnd!(event('a', 'c'))).toBe('Soltaste «Leche». Nueva posición: 3 de 3.')
    expect(announce.onDragEnd!(event('b', 'b'))).toBe('Soltaste «Pan» en su posición original.')
    expect(announce.onDragEnd!(event('b', null))).toBe('Soltaste «Pan» en su posición original.')
    expect(announce.onDragCancel!(event('c', null))).toBe('Cancelaste el movimiento. «Queso» vuelve a la posición 3 de 3.')
  })
  it('calla si el elemento no se conoce y las instrucciones están en español', () => {
    expect(announce.onDragStart!(event('x', null))).toBeUndefined()
    expect(announce.onDragEnd!(event('x', 'a'))).toBeUndefined()
    expect(dragInstructions.draggable).toMatch(/barra espaciadora/)
  })
})
