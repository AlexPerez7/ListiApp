/// <reference types="node" />
import { PGlite } from '@electric-sql/pglite'
import { pgcrypto } from '@electric-sql/pglite/contrib/pgcrypto'
import { pg_trgm } from '@electric-sql/pglite/contrib/pg_trgm'
import { readdirSync, readFileSync } from 'node:fs'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

const db = new PGlite({ extensions: { pgcrypto, pg_trgm } })
const uid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`
const a = uid(1), b = uid(2)
let counter = 100
const dir = new URL('../../../supabase/migrations/', import.meta.url)

beforeAll(async () => {
  await db.exec(`create role anon; create role authenticated; create schema auth;
    create table auth.users(id uuid primary key);
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
    create schema storage;
    create table storage.buckets(id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
    create table storage.objects(bucket_id text, name text);
    create function storage.foldername(name text) returns text[] language sql as $$ select string_to_array(name,'/') $$;
    create publication supabase_realtime;
    grant usage on schema public,auth to authenticated, anon;
    alter default privileges in schema public grant all on tables to authenticated;`)
  const files = readdirSync(dir).filter((file) => file.endsWith('.sql')).sort()
  for (const file of files) await db.exec(readFileSync(new URL(file, dir), 'utf8'))
  await db.exec(readFileSync(new URL(files.find((file) => file.endsWith('_privacy_deletions.sql'))!, dir), 'utf8'))
  await db.exec(readFileSync(new URL(files.find((file) => file.endsWith('_archived_items_category_delete.sql'))!, dir), 'utf8'))
}, 60000)
afterAll(async () => db.close())

const count = async (table: string, user: string) => {
  await db.exec('reset role')
  const sql = table === 'items'
    ? 'select 1 from items i join lists l on l.id=i.list_id where l.user_id=$1'
    : `select 1 from ${table} where user_id=$1`
  return (await db.query(sql, [user])).rows.length
}
async function asUser(user: string) { await db.exec(`reset role; select set_config('request.jwt.claim.sub','${user}',false); set role authenticated;`) }
/** Cuenta con datos en todas las tablas y una compra finalizada con categoría. */
async function seed(user: string) {
  const list = uid(counter++), active = uid(counter++), category = uid(counter++), purchase = uid(counter++), item = uid(counter++)
  await db.exec(`reset role; insert into auth.users values('${user}') on conflict do nothing;
    insert into categories(id,user_id,name) values('${category}','${user}','Pan');
    insert into lists(id,user_id,name) values('${list}','${user}','Compra'),('${active}','${user}','Activa');
    insert into items(id,list_id,category_id,name,done,price) values('${item}','${list}','${category}','Pan',true,100);
    insert into product_catalog(user_id,name,icon_key) values('${user}','Pan ${list}','pan');
    insert into product_photos(user_id,name_key,image_url) values('${user}','${list}','x');`)
  await asUser(user)
  await db.query('select finish_purchase($1,$2,$3,$4)', [list, purchase, 'CLP',
    JSON.stringify({ name: 'Compra', items: [{ id: item, name: 'Pan', price: 100, done: true }] })])
  return { list, active, purchase }
}

describe('privacidad en PostgreSQL con permisos de usuario', () => {
  it('borra una compra propia junto a su lista archivada, sin tocar el resto', async () => {
    const entry = await seed(a)
    await expect(db.exec(`update purchase_history set name='Otro' where id='${entry.purchase}'`)).rejects.toThrow('permission denied')
    await asUser(uid(9))
    await db.query('delete from purchase_history where id=$1', [entry.purchase])
    expect(await count('purchase_history', a)).toBe(1)
    await asUser(a)
    await db.query('delete from purchase_history where id=$1', [entry.purchase])
    await db.exec('reset role')
    expect((await db.query('select id from lists where id=$1', [entry.list])).rows).toHaveLength(0)
    expect((await db.query('select id from lists where id=$1', [entry.active])).rows).toHaveLength(1)
    expect((await db.query('select id from items where list_id=$1', [entry.list])).rows).toHaveLength(0)
  })
  it('permite borrar una categoría usada en una compra finalizada sin alterar lo demás', async () => {
    const entry = await seed(uid(3))
    await expect(db.query('update items set category_id=null, name=$1 where list_id=$2', ['Otro', entry.list])).rejects.toThrow('finalizada')
    await db.query('delete from categories where user_id=$1', [uid(3)])
    expect((await db.query<{ category_id: string | null }>('select category_id from items where list_id=$1', [entry.list])).rows).toEqual([{ category_id: null }])
    const saved = await db.query<{ items: { categoryName: string }[] }>('select items from purchase_history where id=$1', [entry.purchase])
    expect(saved.rows[0].items[0].categoryName).toBe('Pan')
  })
  it('elimina toda la cuenta propia y conserva la de otra persona', async () => {
    await seed(a); await seed(b)
    await asUser(a)
    await db.query('select delete_account()')
    for (const table of ['lists', 'items', 'categories', 'product_catalog', 'product_photos', 'purchase_history']) {
      expect(await count(table, a), table).toBe(0)
      expect(await count(table, b), table).toBeGreaterThan(0)
    }
    expect((await db.query('select id from auth.users where id=$1', [a])).rows).toHaveLength(0)
  })
  it('exige sesión y no se puede llamar como anónimo', async () => {
    await asUser('')
    await expect(db.query('select delete_account()')).rejects.toThrow('Inicia sesión')
    await db.exec('reset role; set role anon')
    await expect(db.query('select delete_account()')).rejects.toThrow('permission denied')
  })
})
