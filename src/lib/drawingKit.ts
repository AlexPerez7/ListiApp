// Piezas para los dibujos de productos: cuadro de 48×48, con margen de 4 para el contorno.
/** b: forma con contorno · d: detalle sin contorno · s: sombra · h: brillo · l: línea · t: trazo grueso con contorno */
export type Shape = { t: 'b' | 'd' | 's' | 'h' | 'l' | 't'; d: string; c?: string; w?: number }
export interface Drawing { words: string[]; shapes: Shape[] }

export const b = (d: string, c: string): Shape => ({ t: 'b', d, c })
export const d = (path: string, c: string): Shape => ({ t: 'd', d: path, c })
export const s = (d: string): Shape => ({ t: 's', d })
export const h = (d: string): Shape => ({ t: 'h', d })
export const l = (d: string, c?: string): Shape => ({ t: 'l', d, c })
export const t = (d: string, c: string, w = 3): Shape => ({ t: 't', d, c, w })
/** Rectángulo redondeado. */
export const R = (x: number, y: number, w: number, hh: number, r = 0) =>
  `M${x + r} ${y}h${w - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}v${hh - 2 * r}a${r} ${r} 0 0 1 ${-r} ${r}h${2 * r - w}a${r} ${r} 0 0 1 ${-r} ${-r}v${2 * r - hh}a${r} ${r} 0 0 1 ${r} ${-r}z`
/** Elipse; sin `ry`, círculo. */
export const C = (x: number, y: number, rx: number, ry = rx) =>
  `M${x - rx} ${y}a${rx} ${ry} 0 1 0 ${2 * rx} 0a${rx} ${ry} 0 1 0 ${-2 * rx} 0z`
export const on = (words: string, ...shapes: Shape[]): Drawing => ({ words: words.split(', '), shapes })

export const RED = '#e8604f', ORANGE = '#ff8a5c', YELLOW = '#ffd451', GOLD = '#f6b93b', GREEN = '#4caf93', LEAF = '#6cbf5a'
export const SKY = '#a9d3e8', BLUE = '#4f86d9', NAVY = '#3567b5', PURPLE = '#8f7ce8', PINK = '#ef7f9b', BROWN = '#a9713f', TAN = '#e2b67c'
export const WHITE = '#ffffff', PALE = '#eef3f8', GRAY = '#b9c7d6', STEEL = '#8f9baa', DARK = '#59636f', BLACK = '#3d4757'
