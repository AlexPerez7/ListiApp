/// <reference types="node" />
import { PGlite } from '@electric-sql/pglite'
import { readFileSync } from 'node:fs'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
const db = new PGlite()
const uid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`
const a = uid(1), b = uid(2), listA = uid(10), listA2 = uid(11), listB = uid(12)
const itemIds = [uid(20), uid(21), uid(22)]
beforeAll(async () => {
  await db.exec(`create role anon; create role authenticated; create schema auth;
    create table auth.users(id uuid primary key);
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
    create table lists(id uuid primary key,user_id uuid not null references auth.users(id));
    create table categories(id uuid primary key,user_id uuid not null,position bigint not null default 0);
    create table items(id uuid primary key,list_id uuid not null references lists(id),position bigint not null default 0);
    insert into auth.users values('${a}'),('${b}');
    insert into lists values('${listA}','${a}'),('${listA2}','${a}'),('${listB}','${b}');
    insert into items values('${itemIds[0]}','${listA}',0),('${itemIds[1]}','${listA}',1),('${itemIds[2]}','${listA}',2),
      ('${uid(23)}','${listA2}',7),('${uid(24)}','${listB}',5);
    insert into categories values('${uid(30)}','${a}',0),('${uid(31)}','${a}',1),('${uid(32)}','${b}',9);
    grant usage on schema public,auth to authenticated;
    grant select,update on lists,items,categories to authenticated;
    alter table lists enable row level security; alter table items enable row level security; alter table categories enable row level security;
    create policy own_lists on lists to authenticated using(user_id=(select auth.uid()));
    create policy own_items on items to authenticated using(exists(select 1 from lists where lists.id=list_id and lists.user_id=(select auth.uid())));
    create policy own_categories on categories to authenticated using(user_id=(select auth.uid()));`)
  const migration = readFileSync(new URL('../../../supabase/migrations/20261208130000_reorder_rpcs.sql', import.meta.url), 'utf8')
  await db.exec(migration); await db.exec(migration)
}, 30000)
afterAll(async () => db.close())
async function asUser(user = a) { await db.exec(`reset role; select set_config('request.jwt.claim.sub','${user}',false); set role authenticated;`) }
const positions = async (table: string, where = 'true') => Object.fromEntries((await db.query<{ id: string; position: string }>(`select id, position from ${table} where ${where}`)).rows.map((row) => [row.id, Number(row.position)]))
describe('reordenar con una sola llamada', () => {
  it('asigna posiciones secuenciales solo a los ítems de esa lista', async () => {
    await asUser()
    await db.query('select reorder_items($1, $2)', [listA, [itemIds[2], itemIds[0], itemIds[1]]])
    expect(await positions('items', `list_id='${listA}'`)).toEqual({ [itemIds[2]]: 0, [itemIds[0]]: 1, [itemIds[1]]: 2 })
    expect(await positions('items', `list_id='${listA2}'`)).toEqual({ [uid(23)]: 7 })
  })
  it('ignora ids ausentes, de otra lista o ajenos, y es idempotente', async () => {
    await asUser()
    await db.query('select reorder_items($1, $2)', [listA, [uid(99), uid(23), itemIds[1], uid(24), itemIds[0]]])
    await db.query('select reorder_items($1, $2)', [listA, [uid(99), uid(23), itemIds[1], uid(24), itemIds[0]]])
    const mine = await positions('items', `list_id='${listA}'`)
    expect(mine[itemIds[1]]).toBe(2); expect(mine[itemIds[0]]).toBe(4)
    expect((await positions('items', `list_id='${listA2}'`))[uid(23)]).toBe(7)
    await asUser(b)
    await db.query('select reorder_items($1, $2)', [listA, [itemIds[0]]])
    await db.exec('reset role')
    expect((await positions('items'))[itemIds[0]]).toBe(4)
    expect((await positions('items'))[uid(24)]).toBe(5)
  })
  it('reordena categorías propias sin tocar las ajenas', async () => {
    await asUser()
    await db.query('select reorder_categories($1)', [[uid(31), uid(30), uid(32)]])
    await db.exec('reset role')
    expect(await positions('categories')).toEqual({ [uid(31)]: 0, [uid(30)]: 1, [uid(32)]: 9 })
  })
  it('solo pueden ejecutarlas usuarios autenticados', async () => {
    await db.exec('reset role; set role anon')
    await expect(db.query('select reorder_items($1, $2)', [listA, [itemIds[0]]])).rejects.toThrow('permission denied')
    await expect(db.query('select reorder_categories($1)', [[uid(30)]])).rejects.toThrow('permission denied')
    await db.exec('reset role')
  })
})
