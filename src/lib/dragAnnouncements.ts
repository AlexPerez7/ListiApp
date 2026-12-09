import type { Announcements, ScreenReaderInstructions } from '@dnd-kit/core'

/** Elemento arrastrado: su nombre y el orden actual del grupo donde se reordena. */
export interface DragSubject { name: string; ids: string[] }

// @dnd-kit usa textos en inglés por defecto; estos se leen en español con lectores de pantalla.
export const dragInstructions: ScreenReaderInstructions = {
  draggable: 'Para mover este elemento, presiona la barra espaciadora. Cambia su posición con las flechas arriba y abajo. Vuelve a presionar espacio para soltarlo o Escape para cancelar.',
}

export function createDragAnnouncements(find: (id: string) => DragSubject | undefined): Announcements {
  const position = (subject: DragSubject, id: string) => `Posición ${subject.ids.indexOf(id) + 1} de ${subject.ids.length}.`
  return {
    onDragStart({ active }) {
      const subject = find(String(active.id))
      if (subject) return `Tomaste «${subject.name}». ${position(subject, String(active.id))}`
    },
    onDragOver({ active, over }) {
      const subject = find(String(active.id))
      if (!subject) return
      if (!over || !subject.ids.includes(String(over.id))) return `«${subject.name}» ya no está sobre otro elemento.`
      return `«${subject.name}» está sobre «${find(String(over.id))?.name ?? 'otro elemento'}». ${position(subject, String(over.id))}`
    },
    onDragEnd({ active, over }) {
      const subject = find(String(active.id))
      if (!subject) return
      if (!over || !subject.ids.includes(String(over.id)) || over.id === active.id) return `Soltaste «${subject.name}» en su posición original.`
      return `Soltaste «${subject.name}». Nueva posición: ${subject.ids.indexOf(String(over.id)) + 1} de ${subject.ids.length}.`
    },
    onDragCancel({ active }) {
      const subject = find(String(active.id))
      if (subject) return `Cancelaste el movimiento. «${subject.name}» vuelve a la posición ${subject.ids.indexOf(String(active.id)) + 1} de ${subject.ids.length}.`
    },
  }
}
