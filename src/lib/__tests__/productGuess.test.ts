import { describe, expect, it } from 'vitest'
import { DEFAULT_PRODUCT_CATALOG, normalizeProductName } from '../productCatalog'
import { ALL_ICON_KEYS, DRAWINGS, drawingHalo } from '../productDrawings'
import { guessIconKey } from '../productGuess'

describe('guessIconKey', () => {
  it.each([
    ['Pantalones', 'pants'], ['pantalón negro talla 42', 'pants'], ['Poleras', 'tshirt'], ['Refrigerador', 'fridge'],
    ['hervidor eléctrico', 'kettle'], ['Ampolletas LED', 'bulb'], ['celulares', 'phone'], ['Lápices de colores', 'pencil'],
    ['Audífonos bluetooth', 'headphones'], ['Snack max', 'chips'], ['Jugo en caja', 'juiceBox'], ['Remedios papá', 'medicine'],
  ])('reconoce «%s»', (name, key) => expect(guessIconKey(name)).toBe(key))

  it.each([
    ['pasta de dientes', 'toothpaste'], ['Comida para perros', 'petFood'], ['toallas higiénicas', 'pads'], ['toalla', 'towel'],
    ['papas fritas', 'chips'], ['papas', 'potato'], ['crema de manos', 'lotion'], ['crema', 'cream'], ['bolsas de basura', 'trashBag'],
    ['llave inglesa', 'wrench'], ['aceite de motor', 'car'], ['secador de pelo', 'hairdryer'], ['cepillo de dientes', 'toothbrush'],
  ])('prefiere la frase completa en «%s»', (name, key) => expect(guessIconKey(name)).toBe(key))

  it.each([
    ['Jugo en caja', 'juiceBox'], ['Arnés Max (Perro)', 'harness'], ['Queso', 'cheese'], ['Jamón', 'ham'], ['Desloratadina', 'pills'],
    ['Aerosol nasal', 'nasalSpray'], ['Crema para pelo', 'lotion'], ['Arreglar tarjeta banco', 'card'], ['Sabanas plaza y media', 'blanket'],
    ['Snack max', 'chips'], ['Leche condensada', 'can'], ['Mostaza', 'mustard'], ['Servilletas', 'napkin'], ['Piña enlatada', 'can'],
    ['Jugo Piña', 'juice'], ['Leche', 'milk'], ['Pan', 'bread'],
  ])('acierta en una compra real: «%s»', (name, key) => expect(guessIconKey(name)).toBe(key))

  it('distingue la crema de cocina y las conservas', () => {
    expect(guessIconKey('Crema para batir')).toBe('cream')
    expect(guessIconKey('Duraznos en conserva')).toBe('can')
    expect(guessIconKey('Atún enlatado')).toBe('tuna')
  })

  it('usa el producto del catálogo si el nombre trae más palabras', () => {
    expect(guessIconKey('Leche descremada 1 L')).toBe('milk')
    expect(guessIconKey('Jugo de naranja')).toBe('juice')
    expect(guessIconKey('Galletas de avena')).toBe('cookie')
  })

  it('no se deja llevar por lo que va después de «sin», «para» o «con»', () => {
    expect(guessIconKey('shampoo sin sal')).toBe('shampoo')
    expect(guessIconKey('repuesto raro para lavadora')).toBe('car')
    expect(guessIconKey('Xyz para lavadora')).toBeUndefined()
  })

  it('sin coincidencia deja la inicial', () => {
    expect(guessIconKey('Zzyx')).toBeUndefined()
    expect(guessIconKey('')).toBeUndefined()
  })
})

describe('dibujos', () => {
  it('ninguna palabra se repite entre dibujos ni tapa un producto del catálogo', () => {
    const seen = new Map(DEFAULT_PRODUCT_CATALOG.map(({ name, iconKey }) => [normalizeProductName(name), iconKey]))
    const repeated: string[] = []
    for (const [key, { words }] of Object.entries(DRAWINGS)) {
      for (const word of words.map(normalizeProductName)) {
        if (seen.has(word) && seen.get(word) !== key) repeated.push(`${word}: ${seen.get(word)} / ${key}`)
        seen.set(word, key)
      }
    }
    expect(repeated).toEqual([])
  })

  it('todo producto del catálogo tiene dibujo, también las claves guardadas en cuentas antiguas', () => {
    for (const { name, iconKey } of DEFAULT_PRODUCT_CATALOG) expect(DRAWINGS[iconKey], name).toBeDefined()
    expect(DRAWINGS.pastry).toBeDefined()
  })

  it('cada etiqueta encuentra su propio dibujo y todos se pueden elegir', () => {
    for (const [key, { words, shapes }] of Object.entries(DRAWINGS)) {
      expect(guessIconKey(words[0]), words[0]).toBe(key)
      expect(ALL_ICON_KEYS.filter((option) => option === key)).toHaveLength(1)
      expect(shapes.map((shape) => shape.d).join('')).not.toMatch(/NaN|undefined/)
      expect(drawingHalo(key).shapes + drawingHalo(key).strokes.length).not.toBe('0')
    }
  })
})
