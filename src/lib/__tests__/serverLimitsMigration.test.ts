/// <reference types="node" />
import { PGlite } from '@electric-sql/pglite'
import { readFileSync } from 'node:fs'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
const db = new PGlite()
const uid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`
const a = uid(1), b = uid(2)
let counter = 100
beforeAll(async () => {
  await db.exec(`create role anon; create role authenticated; create schema auth;
    create table auth.users(id uuid primary key);
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
    create table lists(id uuid primary key,name text not null,user_id uuid not null references auth.users(id));
    create table categories(id uuid primary key,user_id uuid not null,name text not null,icon text not null default 'x');
    create table product_catalog(id uuid primary key,user_id uuid not null,name text not null,icon_key text not null,image_url text);
    create table product_photos(id uuid primary key,user_id uuid not null,name_key text not null,image_url text not null);
    create table items(id uuid primary key,list_id uuid not null references lists(id) on delete cascade,name text not null,quantity text,image_url text,icon_key text);
    create table purchase_history(id uuid primary key,user_id uuid not null,source_list_id uuid);
    insert into auth.users values('${a}'),('${b}');
    grant usage on schema public,auth to authenticated;
    grant select,insert,update,delete on lists,items,categories,product_catalog,product_photos,purchase_history to authenticated;
    alter table lists enable row level security;
    alter table items enable row level security;
    alter table categories enable row level security;
    alter table product_catalog enable row level security;
    alter table product_photos enable row level security;
    alter table purchase_history enable row level security;
    create policy "Users can manage their own lists" on lists for all using(auth.uid()=user_id) with check(auth.uid()=user_id);
    create policy "Users can manage items in their own lists" on items for all
      using(exists(select 1 from lists where lists.id=items.list_id and lists.user_id=auth.uid()))
      with check(exists(select 1 from lists where lists.id=items.list_id and lists.user_id=auth.uid()));
    create policy "Users can manage their own categories" on categories for all using(auth.uid()=user_id) with check(auth.uid()=user_id);
    create policy product_catalog_owner_policy on product_catalog for all using(auth.uid()=user_id) with check(auth.uid()=user_id);
    create policy "Users can manage their own product photos" on product_photos for all using(auth.uid()=user_id) with check(auth.uid()=user_id);
    create policy purchase_history_read on purchase_history for select to authenticated using(user_id=auth.uid());
    create policy purchase_history_insert on purchase_history for insert to authenticated with check(user_id=auth.uid());
    insert into lists values('${uid(50)}','${'x'.repeat(500)}','${a}');`)
  const migration = readFileSync(new URL('../../../supabase/migrations/20261208120000_server_limits_and_rls_initplan.sql', import.meta.url), 'utf8')
  await db.exec(migration); await db.exec(migration)
}, 30000)
afterAll(async () => db.close())
async function asUser(user = a) { await db.exec(`reset role; select set_config('request.jwt.claim.sub','${user}',false); set role authenticated;`) }
describe('límites del servidor y políticas RLS', () => {
  it('conserva filas anteriores demasiado largas y rechaza las nuevas', async () => {
    await db.exec('reset role')
    expect((await db.query('select id from lists where length(name)=500')).rows).toHaveLength(1)
    await asUser()
    await expect(db.exec(`insert into lists values('${uid(counter++)}','${'x'.repeat(201)}','${a}')`)).rejects.toThrow('lists_name_length')
    await expect(db.exec(`insert into lists values('${uid(counter++)}','','${a}')`)).rejects.toThrow('lists_name_length')
    await db.exec(`insert into lists values('${uid(counter++)}','${'x'.repeat(200)}','${a}')`)
  })
  it('limita ítems, categorías, catálogo y fotos', async () => {
    await asUser()
    const list = uid(counter++)
    await db.exec(`insert into lists values('${list}','Compra','${a}')`)
    await expect(db.exec(`insert into items(id,list_id,name) values('${uid(counter++)}','${list}','${'x'.repeat(201)}')`)).rejects.toThrow('items_name_length')
    await expect(db.exec(`insert into items(id,list_id,name,quantity) values('${uid(counter++)}','${list}','Pan','${'1'.repeat(101)}')`)).rejects.toThrow('items_quantity_length')
    await expect(db.exec(`insert into items(id,list_id,name,image_url) values('${uid(counter++)}','${list}','Pan','${'u'.repeat(2049)}')`)).rejects.toThrow('items_image_url_length')
    await db.exec(`insert into items(id,list_id,name,quantity) values('${uid(counter++)}','${list}','Pan','2 unidades')`)
    await expect(db.exec(`insert into categories(id,user_id,name) values('${uid(counter++)}','${a}','${'c'.repeat(101)}')`)).rejects.toThrow('categories_name_length')
    await expect(db.exec(`insert into categories(id,user_id,name,icon) values('${uid(counter++)}','${a}','Frutas','${'i'.repeat(33)}')`)).rejects.toThrow('categories_icon_length')
    await expect(db.exec(`insert into product_catalog(id,user_id,name,icon_key) values('${uid(counter++)}','${a}','${'p'.repeat(201)}','k')`)).rejects.toThrow('product_catalog_name_length')
    await expect(db.exec(`insert into product_photos(id,user_id,name_key,image_url) values('${uid(counter++)}','${a}','${'n'.repeat(201)}','u')`)).rejects.toThrow('product_photos_name_key_length')
  })
  it('es idempotente: una sola restricción y una sola política por nombre', async () => {
    await db.exec('reset role')
    expect((await db.query("select conname from pg_constraint where conname like '%\\_length' and not convalidated")).rows).toHaveLength(12)
    expect((await db.query("select policyname from pg_policies where schemaname='public'")).rows).toHaveLength(7)
  })
  it('las políticas usan (select auth.uid()) y siguen aislando por usuario', async () => {
    await db.exec('reset role')
    const policies = (await db.query<{ qual: string | null; with_check: string | null }>("select qual, with_check from pg_policies where schemaname='public'")).rows
    for (const policy of policies) for (const text of [policy.qual, policy.with_check]) {
      if (text) expect(text.replace(/\s/g, '')).not.toMatch(/(?<!SELECT)auth\.uid\(\)/i)
    }
    await asUser(a)
    const list = uid(counter++)
    await db.exec(`insert into lists values('${list}','Mía','${a}'); insert into items(id,list_id,name) values('${uid(counter++)}','${list}','Pan')`)
    await asUser(b)
    expect((await db.query('select id from lists where id=$1', [list])).rows).toHaveLength(0)
    expect((await db.query('select id from items where list_id=$1', [list])).rows).toHaveLength(0)
    await expect(db.exec(`insert into lists values('${uid(counter++)}','Ajena','${a}')`)).rejects.toThrow('row-level security')
    await expect(db.exec(`insert into items(id,list_id,name) values('${uid(counter++)}','${list}','Intruso')`)).rejects.toThrow('row-level security')
    await expect(db.exec(`insert into purchase_history values('${uid(counter++)}','${a}',null)`)).rejects.toThrow('row-level security')
  })
})
