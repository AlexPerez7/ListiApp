import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { createDatabase } from './helpers/db'

const a = '00000000-0000-4000-8000-000000000001', b = '00000000-0000-4000-8000-000000000002'
let ctx: Awaited<ReturnType<typeof createDatabase>>
beforeAll(async () => {
  ctx = await createDatabase()
  await ctx.rerun('_user_prefs_and_error_log.sql')
  await ctx.db.exec(`insert into auth.users values('${a}'),('${b}')`)
}, 60000)
afterAll(async () => ctx.db.close())

const upsert = (theme: string, currency: string) => ctx.db.query(
  'insert into user_prefs(theme,currency) values($1,$2) on conflict(user_id) do update set theme=excluded.theme, currency=excluded.currency', [theme, currency])
const report = () => ctx.db.query("insert into client_errors(version,message) values('1','fallo')")

describe('preferencias y registro de errores', () => {
  it('cada persona guarda y ve solo sus preferencias', async () => {
    await ctx.asUser(a)
    await upsert('dark', 'CLP'); await upsert('light', 'USD')
    expect((await ctx.db.query('select theme,currency from user_prefs')).rows).toEqual([{ theme: 'light', currency: 'USD' }])
    await expect(upsert('rosa', 'CLP')).rejects.toThrow('check')
    await ctx.asUser(b)
    expect((await ctx.db.query('select * from user_prefs')).rows).toHaveLength(0)
  })
  it('permite registrar errores sin poder leerlos, con un máximo diario', async () => {
    await ctx.asUser(a)
    for (let index = 0; index < 60; index++) await report()
    await expect(ctx.db.query('select * from client_errors')).rejects.toThrow('permission denied')
    await expect(ctx.db.query("insert into client_errors(user_id,version,message) values($1,'1','x')", [b])).rejects.toThrow('permission denied')
    await ctx.db.exec('reset role')
    expect((await ctx.db.query('select 1 from client_errors where user_id=$1', [a])).rows).toHaveLength(50)
  })
  it('eliminar la cuenta borra también estos datos', async () => {
    await ctx.asUser(a)
    await ctx.db.query('select delete_account()')
    await ctx.db.exec('reset role')
    for (const table of ['user_prefs', 'client_errors']) {
      expect((await ctx.db.query(`select 1 from ${table} where user_id=$1`, [a])).rows, table).toHaveLength(0)
    }
  })
})
