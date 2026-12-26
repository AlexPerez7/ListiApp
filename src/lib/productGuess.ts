// Elige un ícono según el nombre del producto cuando no está en el catálogo:
// "pantalón negro talla 42" → pantalón, "pasta de dientes" → pasta de dientes
// (y no fideos). Funciona sin conexión y no guarda nada.
import { DEFAULT_PRODUCT_CATALOG, normalizeProductName } from './productCatalog'
import { DRAWINGS } from './productDrawings'

// Otros nombres para los productos que ya tienen foto.
const PHOTO_WORDS: Record<string, string> = {
  paper: 'confort, papel absorbente, toalla nova, toalla de papel, toallas de papel, papel de cocina',
  cleaning: 'lavaloza, lavalozas, suavizante, limpiapisos, limpiador, cera, omo, quix, detergente',
  soda: 'coca cola, coca, sprite, fanta, pepsi, bilz, pap, energética, red bull, gaseosa',
  bread: 'pan de completo, pan de hamburguesa, pan pita, tortillas, baguette',
  chicken: 'trutro, trutros, alitas, pavo', steak: 'lomo, posta, carne, filete, cerdo, chuleta, chuletas, vacuno',
  sausage: 'vienesas, salchicha, salchichas, longaniza, longanizas, chorizo, choricillo',
  ham: 'salame, mortadela, tocino, fiambre', fish: 'salmón, merluza, reineta, mariscos, camarones',
  tuna: 'jurel', cheese: 'quesillo, mozzarella, parmesano', butter: 'margarina', pasta: 'tallarines, espagueti, lasaña, ñoquis, ravioles',
  leafy: 'espinaca, acelga, repollo, rúcula, cilantro, perejil, albahaca, cebollín', pepper: 'pimiento, morrón',
  pastry: 'medialuna, medialunas, croissant, berlín, berlines, kuchen', cake: 'queque, bizcocho, pie, cupcake',
  mixedNuts: 'nueces, nuez, almendras, maní, pistachos, castañas', sugar: 'endulzante, stevia', oil: 'vinagre, aceite de oliva',
  cream: 'crema de leche, crema para cocinar, crema para batir, crema ácida',
  corn: 'maíz', soap: 'jabones', meat: 'molida', citrus: 'mandarinas, clementina, pomelo', avocado: 'aguacate', banana: 'banana, plátanos',
  peanutButter: 'mantequilla de maní, crema de maní', mate: 'mate, yerba', yogurt: 'yogur', potato: 'puré, camote', bleach: 'clorinda',
  chia: 'semillas de chía',
  milk: 'leche sin lactosa, leche de almendras, leche descremada',
}

/** Singular aproximado: "celulares" y "celular" quedan iguales. */
function stem(word: string): string {
  return word.length > 3 ? word.replace(/s$/, '').replace(/e$/, '') : word
}

const tokens = (name: string) => normalizeProductName(name).split(/[^a-z0-9]+/).filter(Boolean).map(stem)

let index: Map<string, string> | null = null
let longest = 1

function wordIndex(): Map<string, string> {
  if (index) return index
  index = new Map()
  const add = (words: string[], key: string) => {
    for (const word of words) {
      const parts = tokens(word)
      const phrase = parts.join(' ')
      longest = Math.max(longest, parts.length)
      if (!index!.has(phrase)) index!.set(phrase, key)
    }
  }
  for (const { name, iconKey } of DEFAULT_PRODUCT_CATALOG) add([name], iconKey)
  for (const [key, words] of Object.entries(PHOTO_WORDS)) add(words.split(', '), key)
  for (const [key, { words }] of Object.entries(DRAWINGS)) add(words, key)
  return index
}

// El envase manda sobre el contenido: "piña enlatada" es una conserva. El atún ya tiene su foto.
const CANNED = new Set(['enlatado', 'enlatada', 'conserva'])

// Lo que sigue describe otra cosa: "shampoo sin sal", "bolsa para pan".
const STOP = new Set(['sin', 'para', 'con'])
const cache = new Map<string, string | undefined>()

/** Clave del ícono que mejor describe el nombre: la frase más larga y, si empatan, la primera. */
export function guessIconKey(name: string): string | undefined {
  if (cache.has(name)) return cache.get(name)
  const words = tokens(name)
  const known = wordIndex()
  const stop = words.findIndex((word, position) => position > 0 && STOP.has(word))
  let found: string | undefined
  for (let size = Math.min(longest, words.length); size > 0 && !found; size--) {
    for (let start = 0; start + size <= words.length && !found; start++) {
      if (stop !== -1 && start > stop) break
      // Palabras muy cortas ("té", "pc") solo cuentan al comienzo.
      if (size === 1 && start > 0 && words[start].length < 3) continue
      found = known.get(words.slice(start, start + size).join(' '))
    }
  }
  if (found !== 'tuna' && words.some((word) => CANNED.has(word))) found = 'can'
  if (cache.size > 2000) cache.clear()
  cache.set(name, found)
  return found
}
