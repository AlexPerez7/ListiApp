// @vitest-environment happy-dom
/// <reference types="node" />
import { readdirSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { CURRENCIES } from '../currencies'
import { REGION_CURRENCY } from '../prefs'

const codes = CURRENCIES.map((entry) => entry.code).sort()
const dir = 'supabase/migrations/'

describe('lista de monedas', () => {
  it('coincide con todas las restricciones de las migraciones', () => {
    const sql = readdirSync(dir).filter((file) => file.endsWith('.sql')).map((file) => readFileSync(dir + file, 'utf8')).join('\n')
    const lists = [...sql.matchAll(/in\s*\(\s*('[A-Z]{3}'(?:\s*,\s*'[A-Z]{3}')+)\s*\)/g)]
    expect(lists.length).toBeGreaterThan(0)
    for (const [, list] of lists) expect([...list.matchAll(/[A-Z]{3}/g)].map((match) => match[0]).sort()).toEqual(codes)
  })
  it('la moneda sugerida por región siempre está disponible', () => {
    for (const code of Object.values(REGION_CURRENCY)) expect(codes).toContain(code)
  })
})
