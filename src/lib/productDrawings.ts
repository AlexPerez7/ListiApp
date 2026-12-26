// Dibujos con contorno para productos sin foto en el catálogo (ropa, hogar,
// tecnología, etc.). Los pinta components/ProductIcon.tsx y productGuess.ts
// los elige según el nombre del producto.
//
// Cada dibujo ocupa un cuadro de 48×48, con margen de 4 para el contorno.
// `words` son los nombres que lo identifican: el primero es su etiqueta.

/** b: forma con contorno · d: detalle sin contorno · s: sombra · h: brillo · l: línea · t: trazo grueso con contorno */
export type Shape = { t: 'b' | 'd' | 's' | 'h' | 'l' | 't'; d: string; c?: string; w?: number }
export interface Drawing { words: string[]; shapes: Shape[] }

const b = (d: string, c: string): Shape => ({ t: 'b', d, c })
const d = (path: string, c: string): Shape => ({ t: 'd', d: path, c })
const s = (d: string): Shape => ({ t: 's', d })
const h = (d: string): Shape => ({ t: 'h', d })
const l = (d: string, c?: string): Shape => ({ t: 'l', d, c })
const t = (d: string, c: string, w = 3): Shape => ({ t: 't', d, c, w })
/** Rectángulo redondeado. */
const R = (x: number, y: number, w: number, hh: number, r = 0) =>
  `M${x + r} ${y}h${w - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}v${hh - 2 * r}a${r} ${r} 0 0 1 ${-r} ${r}h${2 * r - w}a${r} ${r} 0 0 1 ${-r} ${-r}v${2 * r - hh}a${r} ${r} 0 0 1 ${r} ${-r}z`
/** Elipse; sin `ry`, círculo. */
const C = (x: number, y: number, rx: number, ry = rx) =>
  `M${x - rx} ${y}a${rx} ${ry} 0 1 0 ${2 * rx} 0a${rx} ${ry} 0 1 0 ${-2 * rx} 0z`
const on = (words: string, ...shapes: Shape[]): Drawing => ({ words: words.split(', '), shapes })

const RED = '#e8604f', ORANGE = '#ff8a5c', YELLOW = '#ffd451', GOLD = '#f6b93b', GREEN = '#4caf93', LEAF = '#6cbf5a'
const SKY = '#a9d3e8', BLUE = '#4f86d9', NAVY = '#3567b5', PURPLE = '#8f7ce8', PINK = '#ef7f9b', BROWN = '#a9713f', TAN = '#e2b67c'
const WHITE = '#ffffff', PALE = '#eef3f8', GRAY = '#b9c7d6', STEEL = '#8f9baa', DARK = '#59636f', BLACK = '#3d4757'

export const DRAWINGS: Record<string, Drawing> = {
  // Ropa y accesorios
  pants: on('pantalón, pantalones, jeans, jean, calzas, buzo, leggins', b('M14 6h20l3 35a1.5 1.5 0 0 1-1.5 1.5h-7.5a1.5 1.5 0 0 1-1.5-1.3L24 21l-2.5 20.2a1.5 1.5 0 0 1-1.5 1.3h-7.5a1.5 1.5 0 0 1-1.5-1.5z', BLUE), s('M29 11h5.4l2.6 30a1.5 1.5 0 0 1-1.5 1.5H32z'), b('M14 6h20l.4 5H13.6z', NAVY), l('M24 11v7M15 16c3 0 4.5-2 4.8-5M33 16c-3 0-4.5-2-4.8-5')),
  shorts: on('shorts, short, bermudas, traje de baño', b('M11 10h26l4 25-14 2-3-12-3 12-14-2z', GREEN), s('M31 15h6.8L41 35l-6 .9z'), b('M11 10h26l.8 5H10.2z', '#378e75'), l('M24 15v9M21 18l-1.5 4M27 18l1.5 4', WHITE)),
  tshirt: on('polera, camiseta, playera, remera, musculosa, pijama', b('M17 7c2 4 12 4 14 0l5 2 7 8.5-6 5.5-3-3v20a2 2 0 0 1-2 2H16a2 2 0 0 1-2-2V20l-3 3-6-5.5L12 9z', ORANGE), s('M29 42h3a2 2 0 0 0 2-2V20l3 3 6-5.5L36 9l-3-1.2c-1 12-2 24-4 34.2z'), l('M14 20v-4M34 20v-4')),
  shirt: on('camisa, blusa', b('M17 6l7 5 7-5 5 3 7 10-6 5-3-4v20a2 2 0 0 1-2 2H16a2 2 0 0 1-2-2V20l-3 4-6-5L12 9z', SKY), s('M30 42h2a2 2 0 0 0 2-2V20l3 4 6-5-7-10-3-1.8z'), b('M17 6l7 6-5 6-4-10zM31 6l-7 6 5 6 4-10z', WHITE), l('M24 12v30'), d(C(27, 23, 1.2) + C(27, 30, 1.2) + C(27, 37, 1.2), BLACK)),
  hoodie: on('polerón, chaleco, suéter, sweater, jersey, chomba, poleron con gorro', b('M15 10l-5 3-5 23 6 2 3-12v16h20V26l3 12 6-2-5-23-5-3z', PURPLE), s('M30 42h4V26l3 12 6-2-5-23-4-2.3z'), b('M15 11c0-8 18-8 18 0-1 6-5 9-9 9s-8-3-9-9z', '#7461d0'), b('M18 31h12l2 7H16z', '#7461d0'), l('M21 19v6M27 19v6', WHITE)),
  jacket: on('chaqueta, abrigo, parka, casaca, polar, impermeable, cortaviento', b('M17 6h14l6 4 5 25-6 2-2-11v17H14V26l-2 11-6-2 5-25z', '#c98a2e'), s('M29 43h5V26l2 11 6-2-5-25-4-2.6z'), b('M17 6h14l-2 7H19z', '#8d5c1c'), l('M24 13v30M17 32h3.5M27.5 32H31'), h('M15 14l-1 7')),
  dress: on('vestido', b('M17 6l2 4c2 3 8 3 10 0l2-4 3 12-4 6 8 18c-9 3-19 3-28 0l8-18-4-6z', PINK), s('M31 6l3 12-4 6 8 18c-3 1-6 1.7-9 2-.5-8-2-14-4-20 3-6 5-12 6-18z'), b('M18.5 21.5h11L30.5 25h-13z', '#c9557a')),
  skirt: on('falda', b('M15 9h18l9 28c-11 5-25 5-36 0z', RED), s('M29 14h5.6L42 37c-3 1.4-6 2.3-9 3z'), b('M15 9h18l1.6 5H13.4z', '#b84436'), l('M20 18l-3 17M25 18v18')),
  underwear: on('calzoncillo, boxer, bóxer, calzón, calzones, colaless, ropa interior', b('M7 13h34l-2 18-10 5c0-5-10-5-10 0L9 31z', SKY), s('M34 18h6.5L39 31l-6 3z'), b('M7 13h34l-.6 5H7.6z', NAVY), l('M20 18c0 6 2 9 4 11 2-2 4-5 4-11')),
  bra: on('sostén, sostenes, brasier, corpiño, bikini', t('M11 22L15 8M37 22L33 8', PINK, 2), b('M5 25l6-6c6 0 10 3 13 8 3-5 7-8 13-8l6 6c-2 10-14 13-19 4-5 9-17 6-19-4z', PINK), l('M22.5 27h3'), h('M11 24c2-.5 4 0 5.5 1.2')),
  socks: on('calcetines, calcetín, medias, soquetes, pantys', b('M17 6h13v20l6 6c4 5-3 12-8 9L16 32c-1-1-1-2-1-4z', WHITE), b('M17 6h13v6H16.7z', RED), l('M16.5 17h13.5M16 21.5h14', RED), b('M15 26c5-1 7 5 4 8.5l-3-2.5c-1-1-1-3-1-6z', RED), b('M36 32c4 5-3 12-8 9 0-5 3-9 8-9z', RED)),
  sneaker: on('zapatillas, zapatilla, tenis, zapatos, zapato', b('M5 17c3 2 7 2 9.5-2 3 6 9 10 16 11.5 7 1.5 12 3 12.5 8.5H5z', GREEN), s('M5 29h33c3 1.5 4.8 3.3 5 6H5z'), b(R(4, 33.5, 40, 5.5, 2.7), WHITE), l('M20 24l3.5-3.5M24.5 26.5l3.2-3.5'), h('M8 21c2 .3 4 0 5.5-1')),
  boot: on('botas, bota, botines, bototos', b('M13 6h15v19l10 4c4 2 5 5 5 9H13z', BROWN), s('M23 6h5v19l10 4c4 2 5 5 5 9H30z'), b('M12 37h31v5H25l-2-2-2 2h-9z', BLACK), l('M24 15h4M24 20h4'), h('M17 11v11')),
  sandal: on('sandalias, sandalia, chalas, hawaianas, condoritos, pantuflas', b(C(17, 24, 8, 18), YELLOW), b(C(33, 24, 8, 18), YELLOW), t('M10.5 25c2-6 4.5-9 6.5-11 2 2 4.5 5 6.5 11M26.5 25c2-6 4.5-9 6.5-11 2 2 4.5 5 6.5 11', RED, 2)),
  cap: on('jockey, gorra, visera, sombrero', b('M8 28C8 7 38 7 38 28z', BLUE), s('M30 14c5 3 8 8 8 14h-6c0-5-.5-10-2-14z'), b('M8 28h30c4 1 7 3 7 6-10-3-28-1-37-1z', NAVY), l('M23 12c-4 4-5 10-5 16'), b(C(23, 11, 2), NAVY)),
  beanie: on('gorro, gorro de lana', b('M9 32C8 12 40 12 39 32z', RED), s('M31 18c5 3 8 8 8 14h-6c0-5-.5-10-2-14z'), b(C(24, 11, 5), WHITE), b(R(7, 29, 34, 10, 3), WHITE), l('M14 32v4M20.5 32v4M27.5 32v4M34 32v4')),
  glove: on('guantes, guante', b('M14 25V12a3 3 0 0 1 6 0V9a3 3 0 0 1 6 0v3a3 3 0 0 1 6 0v12l3-4c2-3 7 0 5 3l-8 13H15z', GOLD), s('M29 36h3l8-13c1-2-1-4-3-4-1 7-4 13-8 17z'), b(R(13, 34, 20, 8, 2), RED), l('M20 12v10M26 12v10')),
  scarf: on('bufanda, pañuelo, chal', b('M27 22h9l3 19H28z', '#c9493a'), b(C(23, 17, 16, 9), RED), b(C(23, 14, 8, 3.5), '#a83a2d'), b('M12 22h11l-2 21H10z', RED), l('M11 32l11 1M10.5 37l11 1', WHITE)),
  belt: on('cinturón, correa', b('M4 18h40v12H4z', BROWN), s('M4 26h40v4H4z'), b(R(14, 14, 15, 20, 3), GOLD), b(R(18, 18.5, 7, 11, 1), BROWN), t('M20 24h9', GOLD, 1.5), d(C(34, 24, 1.3) + C(39, 24, 1.3), BLACK)),
  glasses: on('lentes, anteojos, gafas, lentes de sol', l('M7 19l3-6M41 19l-3-6M20 24c2-2.5 6-2.5 8 0'), b(C(13, 26, 8), BLACK), b(C(35, 26, 8), BLACK), d('M8 24a6 6 0 0 1 6-4L9 29zM30 24a6 6 0 0 1 6-4l-5 9z', '#7f93ab')),
  umbrella: on('paraguas, quitasol, sombrilla', t('M24 24v14c0 5-7 5-7 0', BROWN, 2), b('M5 25C6 1 42 1 43 25c-4-3-9-3-12 0-4-3-10-3-14 0-3-3-8-3-12 0z', PURPLE), s('M31 8c7 3 12 9 12 17-4-3-9-3-12 0 1-6 1-12 0-17z'), l('M17 25c0-8 3-14 7-18 4 4 7 10 7 18')),
  handbag: on('cartera, bolso, bolsa de género, banano', t('M16 20c0-14 16-14 16 0', '#c9557a', 2.5), b('M10 18h28l4 20a3 3 0 0 1-3 4H9a3 3 0 0 1-3-4z', PINK), s('M33 18h5l4 20a3 3 0 0 1-3 4h-5z'), l('M9 25h30'), b(R(21, 23, 6, 6, 1.5), GOLD)),
  backpack: on('mochila, estuche', t('M18 9c0-6 12-6 12 0', DARK, 2), b('M10 20c0-16 28-16 28 0v20a3 3 0 0 1-3 3H13a3 3 0 0 1-3-3z', BLUE), s('M32 10c4 2 6 5 6 10v20a3 3 0 0 1-3 3h-3z'), b(R(14, 26, 20, 13, 3), NAVY), l('M14 31h20M17 19h14')),
  suitcase: on('maleta, equipaje', t('M18 13V6h12v7', DARK, 2), b(R(8, 12, 32, 28, 4), GREEN), s('M34 12h2a4 4 0 0 1 4 4v20a4 4 0 0 1-4 4h-2z'), l('M16 12v28M32 12v28'), b(C(14, 42, 2), DARK), b(C(34, 42, 2), DARK)),
  ring: on('anillo, joya, joyas, aros, collar, pulsera', b(C(24, 30, 14), GOLD), b(C(24, 30, 9), WHITE), b('M17 6h14l4 6-11 9-11-9z', SKY), l('M13 12h22M20 12l4 8 4-8')),
  watch: on('reloj', b('M17 4h14l2 12H15zM15 32h18l-2 12H17z', BROWN), b(C(24, 24, 12), PALE), l('M24 17v7l5 3'), b(R(35.5, 22, 3, 4, 1), GOLD)),

  // Electrodomésticos
  washer: on('lavadora, secadora, lavavajillas', b(R(8, 5, 32, 38, 4), PALE), s('M34 5h2a4 4 0 0 1 4 4v30a4 4 0 0 1-4 4h-2z'), l('M8 14h32'), b(C(24, 28, 10), GRAY), b(C(24, 28, 6.5), '#5fb3e0'), h('M20 27c.7-2 2-3 4-3'), d(C(34, 9.6, 1.9), '#ff7a45'), l('M13 9.6h8')),
  fridge: on('refrigerador, refri, congelador, frigobar, nevera', b(R(12, 4, 24, 40, 4), SKY), s('M30 4h2a4 4 0 0 1 4 4v32a4 4 0 0 1-4 4h-2z'), l('M12 18h24M17 9.5V14M17 23v8'), h('M22 8.5h5')),
  kettle: on('hervidor, tetera, termo', t('M33 17h5c2 0 3 1 3 3v8c0 2-1 3-3 3h-4', DARK, 2.5), b('M15.2 15L8 18l5.8 5z', '#c9493a'), b('M15 12h17l3 25H12z', RED), s('M27 12h5l3 25h-6z'), b(R(10.5, 36.5, 26, 5.5, 2.5), DARK), b(R(20.5, 7, 6, 5, 2), DARK), h('M18.5 18l-1 11')),
  microwave: on('microondas', b(R(4, 11, 40, 27, 3), PALE), b(R(8, 15, 23, 19, 2), BLACK), h('M12 20l4-2'), d(C(37.5, 18, 2) + C(37.5, 25, 2) + R(35, 30, 5, 3, 1), STEEL), l('M9 40h4M35 40h4')),
  stove: on('cocina, horno, horno eléctrico, encimera, anafe', b(R(8, 8, 32, 35, 3), PALE), s('M34 8h3a3 3 0 0 1 3 3v29a3 3 0 0 1-3 3h-3z'), l('M8 17h32'), d(C(14, 12.5, 2) + C(21, 12.5, 2) + C(28, 12.5, 2), RED), b(R(13, 24, 22, 14, 2), BLACK), l('M15 20.5h18'), d('M24 27c4 4 3 8 0 8s-4-4 0-8z', ORANGE)),
  toaster: on('tostador, tostadora, sandwichera, waflera', b('M13 20V9c0-4 9-4 9 0v11zM25 20V9c0-4 9-4 9 0v11z', TAN), b(R(6, 17, 34, 23, 6), RED), s('M33 17h1a6 6 0 0 1 6 6v11a6 6 0 0 1-6 6h-1z'), b(R(38, 22, 6, 5, 1.5), DARK), l('M10 42h4M32 42h4'), h('M12 23v6')),
  blender: on('licuadora, juguera, batidora, minipimer, procesadora', b('M13 8h20l-3 22H16z', SKY), d('M15 18h16.5l-1.6 11H16.5z', PINK), t('M34 12h5v10h-5', DARK, 2), b(R(12, 4, 22, 5, 2), DARK), b('M14 30h18l4 13H10z', RED), d(C(23, 37, 2.5), WHITE)),
  airfryer: on('freidora, freidora de aire, airfryer, olla eléctrica, arrocera', b('M9 14c0-12 30-12 30 0v26a3 3 0 0 1-3 3H12a3 3 0 0 1-3-3z', BLACK), l('M9 22h30', STEEL), b(R(12, 25, 24, 13, 2), DARK), b(R(20, 28, 8, 9, 2), GRAY), d(C(24, 13, 3.5), GREEN)),
  coffeemaker: on('cafetera, máquina de café, filtro de café', b('M9 5h28v9H20v24h19v5H9z', RED), b('M23 21h13l-2 16h-9z', SKY), d('M24.2 28h10.6l-1 8h-8.7z', '#6b452c'), t('M36 24h4v8h-4.5', DARK, 1.5), h('M13 10v10')),
  vacuum: on('aspiradora, robot aspirador', t('M21 25C18 8 34 4 35 14l3 24', DARK, 2.5), b(C(17, 32, 11), RED), b(C(17, 32, 5), PALE), b(R(31, 37, 13, 6, 2), DARK), l('M10 43h14')),
  iron: on('plancha', t('M16 20c0-9 8-10 21-9v13', DARK, 3), b('M4 35c3-11 12-15 20-15h15l4 15z', BLUE), s('M4 35c1-2 2-4 3-5h35l1 5z'), b(R(4, 34.5, 40, 5, 2), PALE), d(C(27, 27, 2), WHITE)),
  fan: on('ventilador, aire acondicionado', b('M22 30h4v10h8v4H14v-4h8z', DARK), b(C(24, 20, 15), PALE), d('M24 20c-9-2-10-10-3-11 3 2 4 7 3 11zM24 20c6-7 13-3 11 3-3 2-8 1-11-3zM24 20c3 8-4 13-9 8 0-4 4-8 9-8z', '#5fb3e0'), b(C(24, 20, 2.5), DARK)),
  heater: on('estufa, calefactor, calefont, oleoeléctrico', b(R(6, 12, 36, 26, 4), PALE), b(R(11, 17, 26, 16, 2), '#6b3a2c'), l('M14 21h20M14 25h20M14 29h20', '#ff9d4d'), l('M12 38v4M36 38v4'), l('M18 8c-2-2 2-3 0-5M24 8c-2-2 2-3 0-5M30 8c-2-2 2-3 0-5')),
  hairdryer: on('secador, secador de pelo, alisador, plancha de pelo', b('M21 26h10l2 15a2 2 0 0 1-2 2h-6a2 2 0 0 1-2-2z', '#c9557a'), b('M20 7h12c12 0 12 21 0 21H20l-9-4V11z', PINK), b('M11 10v15l-6 2V8z', DARK), b(C(32, 17.5, 4), WHITE)),

  // Tecnología
  phone: on('celular, teléfono, iphone, smartphone, tablet, carcasa', b(R(13, 3.5, 22, 41, 5), BLACK), d(R(16, 9, 16, 27, 1.5), PURPLE), s('M32 20v14.5a1.5 1.5 0 0 1-1.5 1.5H18z'), d(C(24, 40.2, 1.6), '#cfd6de'), h('M19 13h5M19 17h3')),
  laptop: on('notebook, computador, laptop, pc, macbook', b(R(9, 9, 30, 22, 3), BLACK), d(R(12, 12, 24, 16, 1), '#5fb3e0'), h('M15 16l4-1.5'), b('M4 32h40l-2 6a2 2 0 0 1-2 1H8a2 2 0 0 1-2-1z', GRAY), l('M20 35h8')),
  tv: on('televisor, tele, tv, televisión, monitor, pantalla, smart tv', b(R(4, 8, 40, 27, 3), BLACK), d(R(7.5, 11.5, 33, 20, 1), GREEN), s('M40.5 14v17.5H18z'), l('M24 35v5M15 41h18'), h('M12 16l5-1.5')),
  headphones: on('audífonos, audifono, auriculares, airpods, parlante, parlantes', t('M9 28C7 2 41 2 39 28', BLACK, 3), b(R(5, 25, 11, 17, 4), RED), b(R(32, 25, 11, 17, 4), RED), h('M9 30v5')),
  charger: on('cargador, cable, cable usb, enchufe, alargador, adaptador', t('M24 30v6c0 8 14 8 14-1V22', DARK, 2), l('M19 5v8M29 5v8'), b('M13 12h22v8c0 7-5 11-11 11s-11-4-11-11z', PALE), d('M25.5 14l-6 8h4l-1 6 6-8h-4z', GOLD), b(R(34, 14, 8, 9, 2), GRAY)),
  battery: on('pilas, pila, batería, power bank', b(R(19, 4, 10, 6, 1.5), GRAY), b(R(13, 8, 22, 36, 4), GREEN), b(R(13, 8, 22, 11, 3), BLACK), s('M30 19h5v21a4 4 0 0 1-4 4h-1z'), d('M25.5 22l-7 10h5l-1 8 7-10h-5z', YELLOW)),
  mouse: on('mouse, ratón', l('M24 11c0-5 6-3 6-8'), b(R(12, 11, 24, 33, 12), PALE), l('M12 25h24M24 11v14'), b(R(22, 15, 4, 7, 2), RED)),
  keyboard: on('teclado', b(R(3.5, 13, 41, 23, 4), PALE), d([9, 15, 21, 27, 33].map((x) => R(x, 18, 4, 4, 1) + R(x + 1.5, 24, 4, 4, 1)).join('') + R(14, 30, 20, 3, 1), STEEL)),
  camera: on('cámara, gopro', b(R(14, 7, 14, 9, 2), DARK), b(R(4, 12, 40, 28, 4), BLACK), d('M4 19h40v4H4z', RED), b(C(24, 26, 10), GRAY), b(C(24, 26, 6), '#5fb3e0'), d(C(38, 16, 1.8), YELLOW)),
  gamepad: on('joystick, control, playstation, xbox, nintendo, videojuego, consola, control remoto', b('M13 14h22c7 0 10 23 6 24-4 1-7-7-10-7H17c-3 0-6 8-10 7-4-1-1-24 6-24z', PURPLE), l('M15 19v8M11 23h8', WHITE), d(C(33, 19.5, 2), YELLOW), d(C(36, 25, 2), RED), d(C(30, 25, 2), '#a8f0d8')),
  printer: on('impresora, tinta, cartucho, tóner', b('M13 5h22v13H13z', WHITE), b(R(5, 16, 38, 19, 4), GRAY), b('M12 28h24v15H12z', WHITE), l('M17 34h14M17 38h9'), d(C(37, 21.5, 1.8), GREEN)),

  // Muebles y hogar
  chair: on('silla, piso, pisito, taburete', b('M13 5h22v20H13z', TAN), l('M20 5v20M28 5v20'), b(R(9, 24, 30, 6, 2), BROWN), t('M13 31v11M35 31v11', BROWN, 2)),
  sofa: on('sofá, sillón, futón', b(R(9, 11, 30, 18, 5), BLUE), l('M24 12v14'), b(R(4, 20, 9, 18, 4), NAVY), b(R(35, 20, 9, 18, 4), NAVY), b(R(11, 26, 26, 12, 2), BLUE), l('M9 38v4M39 38v4')),
  bed: on('cama, colchón, camarote', t('M5 10v31M43 24v17', BROWN, 2.5), b('M6 24h36v11H6z', BLUE), b(R(8, 17, 14, 8, 3), WHITE), s('M6 31h36v4H6z')),
  table: on('mesa, escritorio, velador, mueble, repisa, estante', t('M10 19v22M38 19v22', BROWN, 3), b(R(4, 12, 40, 7, 2), TAN), l('M10 24h28')),
  pillow: on('almohada, cojín, funda de almohada', b('M7 12c5 2 29 2 34 0 3 0 3 3 1 5 2 5 2 9 0 14 2 2 2 5-1 5-5-2-29-2-34 0-3 0-3-3-1-5-2-5-2-9 0-14-2-2-2-5 1-5z', PALE), s('M41 12c3 0 3 3 1 5 2 5 2 9 0 14 2 2 2 5-1 5l-5-1c2-7 2-15 0-22z'), l('M12 18l4 2M36 30l-4-2')),
  towel: on('toalla, toallas, bata', t('M5 8h38', STEEL, 2), b('M12 7h24v34H12z', SKY), s('M30 7h6v34h-6z'), l('M12 32h24M12 36h24', NAVY), h('M17 13v11')),
  blanket: on('frazada, manta, sábana, sábanas, cobertor, plumón, cubrecama', b(R(6, 29, 36, 11, 4), PURPLE), b(R(6, 19, 36, 11, 4), PINK), b(R(6, 9, 36, 11, 4), YELLOW), l('M35 14.5h7M35 24.5h7M35 34.5h7')),
  rug: on('alfombra, limpiapiés, bajada de cama', b('M9 11h30v26H9z', RED), b('M14 15h20v18H14z', TAN), b('M24 18l6 6-6 6-6-6z', NAVY), l('M9 14H5M9 20H5M9 28H5M9 34H5M39 14h4M39 20h4M39 28h4M39 34h4')),
  curtain: on('cortina, cortinas, roller', t('M4 8h40', BROWN, 2), b('M7 9h15c0 14-4 22-9 25l1 8H7z', GREEN), b('M41 9H26c0 14 4 22 9 25l-1 8h7z', GREEN), l('M13 12c0 8-1 14-3 20M35 12c0 8 1 14 3 20')),
  mirror: on('espejo', b(C(24, 22, 15, 18), GOLD), b(C(24, 22, 11, 14), SKY), h('M18 20l6-7M19 27l11-12'), b('M17 38h14l2 6H15z', BROWN)),
  lamp: on('lámpara, velador de luz', t('M24 25v14', DARK, 2), b('M16 6h16l7 20H9z', YELLOW), s('M28 6h4l7 20h-7z'), b(R(14, 38, 20, 5, 2.5), DARK), l('M32 26v6')),
  bulb: on('ampolleta, ampolletas, bombilla, foco, luces, luz led', b('M24 4a14 14 0 0 0-8 25.5c1.5 1.2 2 2.5 2 4.5h12c0-2 .5-3.3 2-4.5A14 14 0 0 0 24 4z', YELLOW), s('M27 4.3a14 14 0 0 1 5 25.2c-1.5 1.2-2 2.5-2 4.5h-4c5-8 6-20 1-29.7z'), b(R(18, 34, 12, 8.5, 3), STEEL), l('M18.5 38h11M20.5 20l3.5 3.5 3.5-3.5M24 23.5v10'), h('M15 17c.5-3 2-5 4.5-6.2')),
  candle: on('vela, velas, incienso', b('M24 4c5 6 5 11 0 11s-5-5 0-11z', ORANGE), l('M24 14v5'), b(R(16, 18, 16, 22, 2), PALE), d('M17 19h14v4c-1 3-3 3-4 0-1 5-4 5-5 0-1 2-4 2-5 0z', GOLD), b(R(9, 38, 30, 5, 2.5), GOLD)),
  pot: on('olla, ollas, cacerola', b(R(4, 20, 7, 6, 2), DARK), b(R(37, 20, 7, 6, 2), DARK), b('M9 18h30v18a5 5 0 0 1-5 5H14a5 5 0 0 1-5-5z', RED), s('M33 18h6v18a5 5 0 0 1-5 5h-1z'), b('M8 18c2-9 30-9 32 0z', GRAY), b(C(24, 9, 2.5), DARK), h('M14 23v8')),
  pan: on('sartén, sartenes, wok, parrilla', t('M31 31l11 11', BROWN, 4), b(C(20, 20, 16), BLACK), b(C(20, 20, 11.5), DARK), b('M13 20c-1-6 6-9 9-5 6 0 7 7 3 9-4 5-12 3-12-4z', WHITE), d(C(19.5, 20, 3.2), GOLD)),
  knife: on('cuchillo, cuchillos, cortacartón', b('M30 5c6 8 6 16 2 23h-8z', PALE), l('M29 12l-2 12'), b('M24 27h9l-2 5-1 9a3 3 0 0 1-3 2h-2a3 3 0 0 1-3-3z', BROWN)),
  cutlery: on('cubiertos, tenedor, tenedores, cuchara, cucharas, servicio', b('M10 5h2v9h2V5h2v9h2V5h2v13c0 2-1 4-3 4v20h-4V22c-2 0-3-2-3-4z', GRAY), b('M33 5c6 0 8 14 2 17v20h-4V22c-6-3-4-17 2-17z', GRAY)),
  plate: on('plato, platos, vajilla, bandeja, fuente', b(C(24, 24, 19), WHITE), b(C(24, 24, 12), SKY), h('M17 23c1-3 3-5 6-5.5')),
  glass: on('vaso, vasos, copa, copas', b('M11 6h26l-4 37H15z', '#d4ebf5'), d('M12.7 18h22.6l-2.6 24H16z', '#5fb3e0'), h('M18 22l1.5 14')),
  mug: on('taza, tazas, tazón, mug, mamut', t('M33 18h5c5 0 5 14-1 14h-4', GOLD, 2.5), b('M8 12h26v24a6 6 0 0 1-6 6H14a6 6 0 0 1-6-6z', GOLD), s('M28 12h6v24a6 6 0 0 1-6 6z'), h('M13 18v10')),
  tupper: on('tupper, pote, potes, contenedor, lonchera, caja organizadora, caja', b('M8 18h32l-3 22a2 2 0 0 1-2 2H13a2 2 0 0 1-2-2z', SKY), s('M34 18h6l-3 22a2 2 0 0 1-2 2h-3z'), b(R(5, 11, 38, 8, 3), GREEN), h('M15 24l1 9')),
  foil: on('papel aluminio, aluminio, alusa, alusa plast, papel mantequilla, film', b('M21 15h22v24c-5 3-8-2-12 0-4 2-6 1-10 0z', PALE), b(R(5, 9, 36, 11, 5.5), GRAY), b(C(10, 14.5, 2.5), BROWN), l('M27 26h10M27 31h7')),
  napkin: on('servilletas, servilleta, pañuelos, pañuelos desechables, toallitas húmedas, toallitas', b('M15 22c-2-9 3-7 5-15 4 4 9-2 12 3 2 4-1 8 1 12z', WHITE), b(R(5, 21, 38, 21, 3), PINK), s('M36 21h4a3 3 0 0 1 3 3v15a3 3 0 0 1-3 3h-4z'), l('M15 21c4 3 14 3 18 0'), h('M10 27h6')),

  // Aseo
  broom: on('escoba, escobillón, pala', t('M33 5L24 22', BROWN, 2.5), b('M18 20l11 5-3 6-12-6z', RED), b('M14 24l12 6-6 13c-6 0-12-3-15-7z', GOLD), l('M16 30l-5 9M21 32l-5 10')),
  mop: on('trapeador, trapero, mopa', t('M24 4v24', BROWN, 2.5), b(R(17, 24, 14, 6, 2), RED), b('M17 30h14l5 11c-3 3-5 0-6 0-2 3-4 3-6 0-2 3-4 3-6 0-1 0-3 3-6 0z', PALE), l('M21 32l-2 8M27 32l2 8')),
  bucket: on('balde, cubeta, lavatorio', t('M9 16C10 1 38 1 39 16', STEEL, 1.5), b('M8 15h32l-4 25a3 3 0 0 1-3 3H15a3 3 0 0 1-3-3z', BLUE), s('M33 15h7l-4 25a3 3 0 0 1-3 3h-3z'), b(R(6, 13, 36, 6, 3), NAVY), h('M14 24l1.5 10')),
  sponge: on('esponja, esponjas, paño, paños, virutilla, trapo', b(R(5, 14, 38, 13, 4), YELLOW), b('M5 25h38v7a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4z', GREEN), d(C(13, 19, 1.8) + C(22, 21.5, 1.3) + C(29, 18.5, 2) + C(37, 21, 1.3), '#d9a520')),
  trashBag: on('bolsas de basura, bolsa de basura, basurero, tacho', b('M20 13C4 21 4 34 8 41c2 3 30 3 32 0 4-7 4-20-12-28z', BLACK), b('M20 13L15 6l6 2 3-4 3 4 6-2-5 7z', DARK), l('M20 13h8', RED), h('M13 26c-1 3-1 6 0 9')),
  bag: on('bolsa, bolsas, bolsas reutilizables', t('M17 17V11c0-8 14-8 14 0v6', BROWN, 1.8), b('M9 15h30l3 28H6z', TAN), s('M33 15h6l3 28h-7z'), d('M24 24c6 2 8 8 0 13-8-5-6-11 0-13z', GREEN)),
  spray: on('limpiavidrios, desinfectante, lysoform, aerosol, desengrasante, quitamanchas, aromatizante, insecticida, raid', b('M14 6h18l4 7H24v6h-8v-5z', RED), l('M17 14l-4 6'), b('M15 19h12l6 9v12a3 3 0 0 1-3 3H15a3 3 0 0 1-3-3V26z', '#7cc8e8'), b(R(12, 28, 21, 9, 0.1), WHITE), l('M40 6l4-2M40 10h4M40 14l3 2')),
  clothespin: on('pinzas de ropa, perros de ropa, colgador, colgadores, tendedero', t('M24 18v-4c6-1 5-9 0-9-3 0-4 2-4 4', STEEL, 1.5), b('M24 17l19 14c2 2 1 5-2 5H7c-3 0-4-3-2-5zM24 23L12 31h24z', TAN)),

  // Herramientas y ferretería
  hammer: on('martillo, combo', t('M24 19v23', BROWN, 4), b('M10 9c6-5 14-4 18-3h8v13H18c0-5-4-6-8-10z', STEEL), b(R(34, 6, 6, 13, 2), DARK)),
  drill: on('taladro, atornillador, herramientas, herramienta, brocas', b('M3 14.7h6v2.6H3z', STEEL), b('M20 22h10l3 15H22z', '#e09a1d'), b(R(20, 36, 16, 6, 2), DARK), b(R(14, 9, 27, 14, 4), GOLD), s('M14 18h27v1a4 4 0 0 1-4 4H18a4 4 0 0 1-4-4z'), b('M14 11.5L9 13v6l5 1.5z', DARK), l('M30 13v5M34 13v5')),
  screwdriver: on('destornillador, llave allen', b('M22 24h4v15l-2 5-2-5z', GRAY), b('M18 4h12v15l-3 6h-6l-3-6z', RED), l('M22 8v9M26 8v9')),
  wrench: on('llave inglesa, alicate, llave de agua, cañería, llave francesa', b('M31 5l-5 8 9 8 8-5c1 9-6 14-14 12L16 42c-5 5-14-3-9-9l14-12C18 12 24 4 31 5z', STEEL), b(C(12, 37, 2), WHITE)),
  screw: on('tornillos, tornillo, clavos, clavo, tuerca, pernos, tarugos', b('M20 14h8v23l-4 7-4-7z', GRAY), b('M12 13c0-11 24-11 24 0z', STEEL), l('M19 21l10-3M19 27l10-3M19 33l10-3M24 6v4')),
  saw: on('serrucho, sierra', b('M4 16l27-3v18L4 23z', PALE), l('M6 24l3 3 2-2 3 3 2-2 3 3 2-2 3 3 2-2 3 3'), b('M30 10h9c6 5 6 19 0 24h-9zM35 17v10h3c1-3 1-7 0-10z', BROWN)),
  paint: on('pintura, látex, barniz, esmalte sintético, óleo', t('M9 16C10 2 38 2 39 16', STEEL, 1.5), b('M9 15h30v25a3 3 0 0 1-3 3H12a3 3 0 0 1-3-3z', PALE), s('M34 15h5v25a3 3 0 0 1-3 3h-2z'), b('M7 12h34v6c-2 0-2 9-5 9s-1-6-4-6-1 13-5 13-1-13-4-13-2 5-5 5-2-8-11-8z', PURPLE)),
  brush: on('brocha, pincel, rodillo, pinceles', b('M20 4h8v14h-8z', BROWN), b(R(11, 17, 26, 10, 2), GRAY), b('M12 27h24l-2 15-4-3-3 5-4-5-4 4-3-4-3 2z', RED)),
  tape: on('cinta adhesiva, scotch, huincha, huincha aisladora, cinta, masking', b('M24 41h20v-6H32z', TAN), b(C(21, 24, 17), TAN), b(C(21, 24, 10.5), BROWN), b(C(21, 24, 7.5), WHITE), h('M8 21c1-4 4-7 7-8')),
  key: on('llaves, llave, copia de llave, llavero', b('M21 21h23v7h-4v5h-5v-5h-3v4h-5v-4h-6z', GOLD), b(C(14, 24, 10.5), GOLD), b(C(12, 24, 4), WHITE)),
  lock: on('candado, cerradura, chapa', t('M15 23v-7C15 2 33 2 33 16v7', STEEL, 3), b(R(9, 21, 30, 22, 4), GOLD), s('M33 21h2a4 4 0 0 1 4 4v14a4 4 0 0 1-4 4h-2z'), d(C(24, 30, 3) + R(22.7, 31, 2.6, 7, 1), BLACK)),
  ladder: on('escalera, piso escalera', t('M15 43L18 5M33 43L30 5', GOLD, 2.5), t('M18 13h12M17 21h14M16.5 29h15M16 37h16', GOLD, 1.5)),
  hose: on('manguera, riego, regadera', t('M36 41H22a13 13 0 1 1 13-13c0 9-13 9-13 0', GREEN, 3.5), b('M35 37l9-2v12l-9-2z', GOLD)),
  car: on('auto, bencina, repuesto, aceite de motor, aceite de auto, neumático, limpiaparabrisas', b('M5 25l6-2 5-11c.5-1 1-1 2-1h13c1 0 2 0 3 1l5 11 4 3v9H5z', RED), d('M16 22l3-7h5v7zM27 15h4l3 7h-7z', SKY), b(C(14, 35, 5.5), BLACK), b(C(35, 35, 5.5), BLACK), d(C(14, 35, 2) + C(35, 35, 2), GRAY)),

  // Farmacia y cuidado personal
  medicine: on('remedios, remedio, medicamento, medicamentos, paracetamol, ibuprofeno, aspirina, vitaminas, vitamina, suplemento, omeprazol', b(R(13, 5, 22, 9, 2.5), WHITE), b(R(11, 13, 26, 30, 5), PINK), s('M31 13h1a5 5 0 0 1 5 5v20a5 5 0 0 1-5 5h-1z'), b(R(11, 20, 26, 15, 0.1), WHITE), d('M22 22h4v3.5h3.5v4H26V33h-4v-3.5h-3.5v-4H22z', RED), l('M19 7.5v3M24 7.5v3M29 7.5v3')),
  pills: on('pastillas, pastilla, cápsulas, antibiótico, antialérgico, loratadina, desloratadina, cetirizina, levocetirizina, losartán, metformina, atorvastatina, diclofenaco, ketorolaco, naproxeno, amoxicilina, tapsin, trioval, anticonceptivos', b('M7 29L25 11c9-6 18 4 12 12L19 41C10 46 2 37 7 29z', WHITE), b('M7 29l9-9 12 12-9 9C10 46 2 37 7 29z', RED), h('M26 15c2-1.5 4-1.5 6-.5')),
  syrup: on('jarabe, alcohol, alcohol gel, povidona, agua oxigenada, suero', b(R(18, 4, 12, 8, 2), WHITE), b('M19 12h10v4c5 2 7 5 7 9v15a3 3 0 0 1-3 3H15a3 3 0 0 1-3-3V25c0-4 2-7 7-9z', '#b5652f'), s('M31 17c4 2 5 5 5 8v15a3 3 0 0 1-3 3h-3z'), b(R(12, 26, 24, 11, 0.1), WHITE), l('M17 30h14M17 33.5h8')),
  nasalSpray: on('aerosol nasal, spray nasal, spray para la nariz, descongestionante, gotas, gotas para los ojos, lágrimas artificiales, colirio, inhalador, salbutamol', b(R(21, 4, 6, 14, 2.5), WHITE), b(R(14, 16, 20, 7, 2), SKY), b(R(13, 22, 22, 21, 4), WHITE), s('M30 22h1a4 4 0 0 1 4 4v13a4 4 0 0 1-4 4h-1z'), d(R(14.1, 28, 19.8, 8, 0.1), BLUE), l('M17 5l-4-2M16 10h-5M31 5l4-2M32 10h5')),
  bandage: on('parche curita, parches, curitas, vendas, venda, gasa, botiquín', b('M9 26L26 9c8-7 20 5 13 13L22 39C14 46 2 34 9 26z', TAN), b('M24 15l9 9-9 9-9-9z', '#f4dcb8'), d(C(24, 20, 1.2) + C(20, 24, 1.2) + C(28, 24, 1.2) + C(24, 28, 1.2), BROWN)),
  thermometer: on('termómetro', b('M19 10a5 5 0 0 1 10 0v17a9 9 0 1 1-10 0z', WHITE), d(C(24, 35, 5.5) + R(22.5, 14, 3, 20, 1.5), RED), l('M33 12h4M33 18h4M33 24h4')),
  mask: on('mascarilla, mascarillas', l('M10 19C2 17 2 32 11 31M38 19c8-2 8 13-1 12'), b('M10 17c6-1 9-4 14-4s8 3 14 4v13c-4 5-9 7-14 7s-10-2-14-7z', SKY), l('M16 22h16M16 27h16')),
  toothbrush: on('cepillo de dientes, cepillos de dientes, hilo dental, enjuague bucal', b('M18 5h9v13h-9z', WHITE), l('M18 9.5h9M18 13.5h9'), b('M27 4h4a2 2 0 0 1 2 2v13l-2 6v16a3 3 0 0 1-6 0V25l2-6z', GREEN)),
  toothpaste: on('pasta de dientes, pasta dental, dentífrico', b('M12 7h24l-4 27H16z', WHITE), d('M13 14h22l-1.8 12H14.8z', RED), h('M18 20h11'), b(R(17, 34, 14, 9, 2), GREEN), l('M21 37v3M27 37v3'), b(R(10, 5, 28, 4, 1), GRAY)),
  perfume: on('perfume, colonia', b(R(20, 9, 8, 7, 1), GOLD), b(R(18, 4, 12, 6, 2), DARK), b(R(9, 15, 30, 28, 6), '#f3bfd0'), s('M33 15a6 6 0 0 1 6 6v16a6 6 0 0 1-6 6z'), b(R(16, 24, 16, 11, 1), WHITE), l('M20 29.5h8')),
  lotion: on('crema de manos, crema para, crema de peinar, crema de cara, crema de cuerpo, crema de pelo, crema corporal, crema facial, crema hidratante, bloqueador, bloqueador solar, protector solar, acondicionador, bálsamo, gel, gel de ducha, exfoliante', b('M12 9h24l-3 25H15z', YELLOW), s('M30 9h6l-3 25h-4z'), d(C(23.5, 20, 5), ORANGE), b(R(15, 34, 18, 9, 2), WHITE), b(R(10, 5, 28, 5, 1), WHITE)),
  razor: on('afeitadora, máquina de afeitar, prestobarba, gillette, hojas de afeitar, rasuradora, espuma de afeitar', t('M24 18v22', BLUE, 4.5), b(R(9, 7, 30, 11, 3), GRAY), l('M13 11h22M13 14.5h22'), h('M23 26v6')),
  pads: on('toallas higiénicas, toalla higiénica, protectores diarios, protector diario, tampones, tampón, copa menstrual', b('M17 6h14c3 4 2 7 1 10h8v14h-8c1 4 2 8-1 12H17c-3-4-2-8-1-12H8V16h8c-1-3-2-6 1-10z', '#f8cddb'), b(R(20, 12, 8, 24, 4), WHITE)),
  makeup: on('labial, maquillaje, rouge, esmalte de uñas, rímel, base de maquillaje', b('M18 21V11l11-6v16z', RED), b('M16 20h15v8H16z', GOLD), b(R(13, 27, 21, 16, 2), BLACK), h('M17 32v6')),
  comb: on('peineta, peine, cepillo, cepillo de pelo, colet, colets, pinches', b('M5 12h38v10h-2v14h-4V22h-3v14h-4V22h-3v14h-4V22h-3v14h-4V22h-3v14H9V22H5z', PURPLE), h('M10 16.5h12')),
  cotton: on('algodón, cotonitos, cotones, discos de algodón', b('M14 26c-9-1-8-13 1-12 2-9 16-10 18-1 10-1 11 12 2 13z', WHITE), b('M9 25h30l-3 15a3 3 0 0 1-3 3H15a3 3 0 0 1-3-3z', BLUE), s('M33 25h6l-3 15a3 3 0 0 1-3 3h-2z'), l('M20 14c2-1 4 0 4 2')),

  // Bebés, juguetes y regalos
  babyBottle: on('mamadera, biberón, chupete, fórmula, leche en polvo, nan', b('M20 11c0-9 8-9 8 0z', TAN), b(R(14, 10, 20, 7, 2), PINK), b('M15 17h18l2 23a3 3 0 0 1-3 3H16a3 3 0 0 1-3-3z', '#d4ebf5'), d('M15 26h18.7l1 13c0 2-1 3-2 3H15.5c-1 0-2-1-1.8-3z', WHITE), l('M27 24h6M27 30h7M27 36h7')),
  ball: on('pelota, balón, pelotas', b(C(24, 24, 18), WHITE), b('M24 6a18 18 0 0 1 15.6 9L24 24z', '#ff7a45'), b('M39.6 33A18 18 0 0 1 24 42V24z', GREEN), b('M8.4 33a18 18 0 0 1 0-18L24 24z', YELLOW), s('M36 10.6a18 18 0 0 1-22 28.3 20 20 0 0 0 22-28.3z'), h('M13 14c1.5-2 3-3 5-3.8')),
  teddy: on('juguete, juguetes, peluche, muñeca, oso, lego', b(C(12, 13, 6), BROWN), b(C(36, 13, 6), BROWN), b(C(24, 25, 17), '#c58a55'), b(C(24, 31, 8, 6.5), '#f4dcb8'), d(C(17, 22, 2) + C(31, 22, 2) + C(24, 28, 2.5, 1.8), BLACK), l('M24 30v2c-1 2-3 2-4 1M24 32c1 2 3 2 4 1')),
  gift: on('regalo, regalos, papel de regalo', b(R(8, 20, 32, 23, 2), PINK), b(R(5, 13, 38, 9, 2), PINK), d('M21 14h6v28h-6z', YELLOW), b('M24 13C10 15 12 1 24 13zM24 13c14 2 12-12 0 0z', YELLOW)),
  balloon: on('globos, globo, cumpleaños, piñata, decoración, serpentina', l('M24 34c-3 4 3 5 0 10'), b('M24 5c18 0 15 21 0 27C9 26 6 5 24 5z', RED), b('M24 31l4 5h-8z', RED), h('M16 17c0-3 2-5 4-6')),

  // Escolares y oficina
  notebookPaper: on('cuaderno, cuadernos, croquera, agenda, libreta, block, resma, hojas', b(R(10, 5, 30, 38, 3), BLUE), s('M34 5h3a3 3 0 0 1 3 3v32a3 3 0 0 1-3 3h-3z'), b(R(18, 12, 16, 10, 1), WHITE), l('M21 17h10'), t('M7 12h6M7 20h6M7 28h6M7 36h6', GRAY, 1)),
  pencil: on('lápiz, lápices, lapicera, lápiz pasta, plumón de pizarra, plumones, destacador, goma, sacapuntas', b('M33 5l10 10-25 25-13 3 3-13z', GOLD), b('M33 5l10 10-5 5-10-10z', PINK), b('M8 30l10 10-13 3z', '#f4dcb8'), d('M6.5 37l4.5 4.5L5 43z', BLACK), l('M13 35L33 15')),
  book: on('libro, libros, revista, diccionario, cómic, manga', b('M10 8a4 4 0 0 1 4-4h25v33H14a4 4 0 0 0-4 4z', RED), b('M10 41a4 4 0 0 1 4-4h25v7H14a4 4 0 0 1-4-3z', WHITE), l('M16 4v33'), b(R(21, 11, 13, 8, 1), GOLD)),
  scissors: on('tijeras, tijera, cortaúñas', b('M13 4l15 25-4 4L11 9zM35 4L20 29l4 4L37 9z', GRAY), t(C(15, 36, 5.5), RED, 2.5), t(C(33, 36, 5.5), RED, 2.5), d(C(24, 25, 1.5), BLACK)),
  glue: on('pegamento, cola fría, stick fix, silicona, la gotita, adhesivo', b('M22 4h4l3 11H19z', RED), b('M17 14h14l3 6v20a3 3 0 0 1-3 3H17a3 3 0 0 1-3-3V20z', WHITE), s('M29 14h2l3 6v20a3 3 0 0 1-3 3h-2z'), d(R(15.1, 24, 17.8, 11, 0.1), BLUE), h('M19 29.5h9')),
  ruler: on('regla, escuadra, compás, calculadora', b('M33 4l11 11-29 29L4 33z', YELLOW), l('M28 9l4 4M23 14l6 6M18 19l4 4M13 24l6 6M8 29l4 4')),

  // Mascotas y jardín
  petFood: on('comida de perro, comida para perro, comida de gato, comida para gato, alimento de perro, alimento de gato, alimento para perro, alimento para gato, pellet, pellets, croquetas, dog chow, whiskas, master dog', b('M10 7h28l-2 6 3 27a3 3 0 0 1-3 3H12a3 3 0 0 1-3-3l3-27z', ORANGE), s('M32 7h6l-2 6 3 27a3 3 0 0 1-3 3h-3z'), l('M12 13h24'), b(C(24, 28, 9), WHITE), d(C(24, 31, 4, 3) + C(19, 27, 1.7) + C(22, 23.5, 1.7) + C(26, 23.5, 1.7) + C(29, 27, 1.7), BROWN)),
  bone: on('hueso, snack para perro, snack de perro, premios de perro, juguete de perro, perro', b('M15 22L26 11c-3-8 7-10 8-3 7 0 7 10-2 9L22 28 21 29c3 8-7 11-9 4-7 0-7-10 3-11z', '#f7ecd6'), h('M20 23l7-7')),
  harness: on('arnés, collar de perro, correa de perro, collar para perro, correa para perro, collar de gato, bozal', t('M24 13C27 3 42 4 41 14c-1 6-5 8-9 9', BLUE, 2), b(C(22, 28, 15), RED), b(C(22, 28, 9.5), WHITE), b(R(17, 10, 11, 8, 2), DARK), b(C(22, 40, 4.5), GOLD), h('M10 26c.5-3 2-5 4-6.5')),
  catLitter: on('arena de gato, arena para gato, arena gato, arena sanitaria, gato, juguete de gato', b('M9 20L10 5l9 7c3-1 7-1 10 0l9-7 1 15c3 11-5 20-15 20S6 31 9 20z', '#9aa7b5'), d(C(17, 23, 2.2, 3) + C(31, 23, 2.2, 3), BLACK), d('M21.5 29h5L24 32z', PINK), l('M24 32c-1 3-4 3-5 1M24 32c1 3 4 3 5 1M4 26l7 1M4 32l7-1M44 26l-7 1M44 32l-7-1')),
  plant: on('planta, plantas, macetero, tierra, tierra de hojas, semillas, cactus, abono', t('M24 28V17', '#3f8a45', 1.5), b('M24 20C8 21 7 9 9 6c11 0 16 5 15 14z', LEAF), b('M24 18c0-10 7-13 16-12 1 9-5 14-16 12z', '#4fa04d'), b('M12 27h24l-3 14a2 2 0 0 1-2 2H17a2 2 0 0 1-2-2z', '#c9713f'), b(R(10, 24, 28, 7, 2), '#e08a55')),
  flower: on('flores, flor, rosas, ramo', t('M24 26v17', '#3f8a45', 2), b('M24 39c0-7 6-10 13-9 0 7-5 11-13 9z', LEAF), b([[24, 8], [33, 14.5], [29.5, 25], [18.5, 25], [15, 14.5]].map(([x, y]) => C(x, y, 6)).join(''), PINK), b(C(24, 17, 5), YELLOW)),
  bicycle: on('bicicleta, bici, scooter', t(C(12, 31, 8.5) + C(36, 31, 8.5), BLACK, 1.5), t('M12 31l7-15h12l5 15M19 16l5 15 7-13M12 31h12', RED, 2), l('M16 12h7M29 11h6'), d(C(24, 31, 2.2), GOLD)),

  // Alimentos sin foto en el catálogo
  juiceBox: on('jugo en caja, jugos en caja, jugo individual, leche en caja individual, colación, colaciones', t('M29 13l3-7h5', '#ff7a45', 2), b('M12 12h24v30a2 2 0 0 1-2 2H14a2 2 0 0 1-2-2z', '#ffb347'), s('M30 12h6v30a2 2 0 0 1-2 2h-4z'), b(R(12, 11, 24, 6, 1), GREEN), d(C(23, 30, 7.5), '#ff7a1f'), h('M19 28c.7-1.7 1.8-2.5 3.5-2.8'), d('M23 23c1-3 4-3.5 6-3-.5 2.5-3 4-6 3z', '#2f8a5c')),
  chips: on('snack, snacks, aros de cebolla, papas fritas, ramitas, doritos, cheetos, suflitos, lays, nachos, picoteo, cabritas, palomitas', b('M11 5l3 2 3-2 3 2 4-2 4 2 3-2 3 2 3-2-1 8 2 25-1 5-3-2-3 2-3-2-4 2-4-2-3 2-3-2-3 2-1-5 2-25z', RED), s('M34 7l3-2-1 8 2 25-1 5-3-2c1-11 1-23 0-34z'), d('M15 22c6-7 13-7 18-1-3 8-13 10-18 1z', YELLOW), l('M19 23c3-2 6-2 9-1'), l('M13 12h22', WHITE)),
  candy: on('dulces, dulce, caramelos, caramelo, chicle, chicles, gomitas, golosinas, chupete helado, manjar, calugas, marshmallows', b('M15 21L5 13l-1 11 1 11 10-8zM33 21l10-8 1 11-1 11-10-8z', PINK), b(C(24, 24, 11), RED), d('M20 14c-3 6-3 13 0 20l4 1c-3-7-3-14 0-22zM29 14c-2 6-2 13 0 20l3-2c-2-5-2-10 0-16z', WHITE)),
  can: on('conserva, conservas, enlatado, enlatada, leche condensada, leche evaporada, crema en tarro, lata, tarro, duraznos en conserva, salsa de tomate, salsa, porotos en tarro', b('M10 11v28c0 6 28 6 28 0V11z', GRAY), d('M11 17c5 4 21 4 26 0v18c-5 4-21 4-26 0z', RED), b(C(24, 10, 14, 5), PALE), d('M24 23c5 0 6 4 5 7-1 4-9 4-10 0-1-3 0-7 5-7z', YELLOW)),
  jar: on('mermelada, miel, aceitunas, pepinillos, nutella, frasco, pebre', b('M13 13h22c3 2 4 4 4 8v18a4 4 0 0 1-4 4H13a4 4 0 0 1-4-4V21c0-4 1-6 4-8z', '#d9508a'), s('M33 13h2c3 2 4 4 4 8v18a4 4 0 0 1-4 4h-2z'), b(R(11, 5, 26, 9, 2), GOLD), b(R(15, 23, 18, 12, 1), WHITE), l('M19 29h10')),
  cereal: on('cereal, cereales, granola, barra de cereal, barras de cereal, barritas, chocapic', b('M10 5h28v38H10z', GOLD), s('M32 5h6v38h-6z'), l('M10 12h28'), b('M14 27h20c0 13-20 13-20 0z', BLUE), d(C(18, 24, 2.2) + C(24, 22.5, 2.2) + C(30, 24, 2.2), BROWN)),
  legumes: on('porotos, lentejas, garbanzos, legumbres, arvejas, quínoa, quinoa, cuscús, mote', b('M12 11c8 3 16 3 24 0 7 11 8 23 3 32H9C4 34 5 22 12 11z', TAN), b('M11 6l6 2 7-3 7 3 6-2-1 6c-8 3-16 3-24 0z', '#c99755'), d(C(19, 27, 3.5, 2.5) + C(28, 25, 3.5, 2.5) + C(24, 33, 3.5, 2.5) + C(33, 33, 3, 2.2), '#7a4a26')),
  soup: on('sopa, sopas, caldo, caldos, cazuela, crema de verduras, sopa para uno', l('M17 14c-3-3 3-5 0-9M24 14c-3-3 3-5 0-9M31 14c-3-3 3-5 0-9'), b('M5 21h38c0 12-6 18-12 20H17C11 39 5 33 5 21z', BLUE), s('M36 21h7c0 12-6 18-12 20h-4c5-4 8-11 9-20z'), b(C(24, 21, 19, 4), ORANGE)),
  spice: on('orégano, condimento, condimentos, especias, pimienta, comino, merkén, canela, aliño, aliños, curry, ajo en polvo, laurel', b(R(15, 4, 18, 10, 3), RED), d(C(20, 8.5, 1.2) + C(24, 8.5, 1.2) + C(28, 8.5, 1.2), WHITE), b('M14 14h20l2 26a3 3 0 0 1-3 3H15a3 3 0 0 1-3-3z', '#d4ebf5'), d('M14 24h20l1 15c0 2-1 3-2 3H15c-1 0-2-1-2-3z', '#6f9a3d')),
  pizza: on('pizza, pizzas', b('M5 12c10-8 28-8 38 0l-4 5H9z', '#c98a4a'), b('M9 16c9-5 21-5 30 0L24 44z', YELLOW), d(C(20, 21, 3.2) + C(29, 23, 3.2) + C(24, 32, 3), RED)),
  empanada: on('empanada, empanadas, masa, masas, masa de empanadas, sopaipillas', b('M4 32C6 6 42 6 44 32c-2 5-38 5-40 0z', '#e8b465'), s('M4 32c1-3 2-4 2-4 10 4 26 4 36 0l2 4c-2 5-38 5-40 0z'), l('M9 31l1-4M15 33l.5-4M21 34v-4M27 34v-4M33 33l-.5-4M39 31l-1-4'), h('M14 19c2-3 5-4 8-4')),
  spirits: on('pisco, ron, whisky, vodka, gin, licor, espumante, champaña, tequila', b(R(20, 3.5, 8, 8, 1), GOLD), b('M20 11h8v7c5 3 7 5 7 9v14a3 3 0 0 1-3 3H16a3 3 0 0 1-3-3V27c0-4 2-6 7-9z', '#7fb08a'), s('M30 19c4 2 5 5 5 8v14a3 3 0 0 1-3 3h-2z'), b(R(13, 27, 22, 11, 0.1), WHITE), l('M18 32.5h12')),
  mushroom: on('champiñones, champiñón, hongos, setas', b('M17 23h14l2 16c-4 5-14 5-18 0z', '#f7ecd6'), b('M4 25C5 0 43 0 44 25c-6 4-34 4-40 0z', '#c58a55'), d(C(16, 15, 3) + C(27, 11, 3.5) + C(35, 19, 2.5), WHITE)),
  pumpkin: on('zapallo, calabaza, zapallo italiano, zapallitos', t('M24 13c0-4 1-6 4-7', '#3f8a45', 2.5), b('M24 13C6 7 2 24 7 34c4 9 11 8 17 8s13 1 17-8c5-10 1-27-17-21z', '#ff9a3d'), l('M18 14c-6 7-6 20-1 27M30 14c6 7 6 20 1 27'), h('M11 20c-1 3-1 5 0 8')),
  cherry: on('cerezas, cereza, guindas, arándanos, arándano, frambuesas, frambuesa, moras', t('M15 30c0-12 5-20 15-24M34 31c0-11-2-18-4-25', '#3f8a45', 1.5), b('M30 6c6-4 11-1 13 3-5 4-10 2-13-3z', LEAF), b(C(14, 34, 9), RED), b(C(34, 35, 8.5), '#d14436'), h('M9 32c.5-2 1.5-3 3-3.5M29.5 33c.5-1.5 1-2 2.5-3')),
  peach: on('durazno, duraznos, damasco, damascos, nectarín, nectarines, mango, papaya, ciruela, ciruelas', b('M24 13C8 6 3 19 7 29c3 9 10 14 17 14s14-5 17-14c4-10-1-23-17-16z', '#ffa06b'), s('M35 11c9 3 9 11 6 18-3 9-10 14-17 14 10-7 14-19 11-32z'), l('M24 13c-4 7-4 14 0 21'), b('M24 13c0-7 6-10 14-8-1 7-7 10-14 8z', LEAF)),
  kiwi: on('kiwi, kiwis', b(C(24, 24, 19, 17), '#8a6238'), b(C(24, 24, 15, 13), '#9ccc4f'), d(C(24, 24, 5, 4), '#f1f6cf'), d(C(16, 24, 1.3) + C(32, 24, 1.3) + C(24, 16.5, 1.3) + C(24, 31.5, 1.3) + C(18.5, 18.5, 1.3) + C(29.5, 18.5, 1.3) + C(18.5, 29.5, 1.3) + C(29.5, 29.5, 1.3), BLACK)),
  melon: on('melón, melones, melón tuna', b(C(24, 25, 19, 17), '#c9dd7f'), s('M36 12c9 6 9 20 0 26-4 3-8 4-12 4 10-6 15-17 12-30z'), l('M24 8c-9 8-9 26 0 34M24 8c9 8 9 26 0 34M13 11c-6 8-6 20 0 28M35 11c6 8 6 20 0 28', '#7d9440'), t('M24 9c0-2 1-4 3-5', '#3f8a45', 1.5)),
  beet: on('betarraga, betarragas, rábano, rábanos, remolacha', b('M23 16C14 14 12 7 14 4c6 1 9 5 10 11 1-7 5-10 11-11 2 5-3 11-10 12z', LEAF), b('M24 15c22-1 19 22 0 24l-1 6-2-6C4 36 3 16 24 15z', '#a8326b'), h('M13 24c1-2 2-3 5-4')),

  // Otros
  charcoal: on('carbón, leña, briquetas', b('M10 6h28l3 37H7z', '#c9a06b'), s('M32 6h6l3 37h-7z'), b('M14 33l5-9 6 3 5-5 6 8-2 8H15z', BLACK), l('M19 24l3 7M30 22l-2 8'), l('M10 12h28')),
  lighter: on('fósforos, encendedor, fosforos, cigarros, cigarrillos', b('M24 4c6 6 5 11 0 11s-6-5 0-11z', ORANGE), b(R(17, 15, 14, 8, 1.5), GRAY), b(R(15, 22, 18, 21, 3), RED), h('M20 27v9')),
  card: on('tarjeta, tarjeta de crédito, tarjeta de débito, banco, tarjeta bip', b(R(4, 10, 40, 28, 4), PURPLE), s('M37 10h3a4 4 0 0 1 4 4v20a4 4 0 0 1-4 4h-3z'), d('M5 16h38v6H5z', BLACK), b(R(9, 26, 9, 6, 1.5), GOLD), l('M24 31h13', WHITE)),
  coin: on('plata, dinero, pagar, pago, cuenta, cuentas, recarga, recarga bip, entradas, entrada', b(C(24, 24, 18), GOLD), b(C(24, 24, 13), YELLOW), l('M29 19c-3-3-9-2-9 1.5 0 4 9 2.5 9 7 0 3.5-7 4-10 .5M24 14v20')),
}

/** Color de las líneas y del contorno. */
export const DRAWING_INK = '#2b2f3a'

const HALO = new Map<string, { shapes: string; strokes: { d: string; w: number }[] }>()
/** Silueta unida del dibujo, para el borde claro del modo oscuro. */
export function drawingHalo(key: string) {
  let halo = HALO.get(key)
  if (!halo) {
    const { shapes } = DRAWINGS[key]
    halo = {
      shapes: shapes.filter((shape) => shape.t === 'b').map((shape) => shape.d).join(''),
      strokes: shapes.filter(({ t }) => t === 't' || t === 'l').map(({ t, d, w = 3 }) => ({ d, w: t === 'l' ? 5.1 : w + 7.2 })),
    }
    HALO.set(key, halo)
  }
  return halo
}
