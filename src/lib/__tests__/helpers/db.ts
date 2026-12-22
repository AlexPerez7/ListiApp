/// <reference types="node" />
import { PGlite } from '@electric-sql/pglite'
import { pg_trgm } from '@electric-sql/pglite/contrib/pg_trgm'
import { pgcrypto } from '@electric-sql/pglite/contrib/pgcrypto'
import { readdirSync, readFileSync } from 'node:fs'

const dir = new URL('../../../../supabase/migrations/', import.meta.url)

/** PostgreSQL embebido con todas las migraciones y un Supabase simulado. */
export async function createDatabase() {
  const db = new PGlite({ extensions: { pgcrypto, pg_trgm } })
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
  /** Vuelve a ejecutar una migración, para comprobar que es idempotente. */
  const rerun = async (suffix: string) =>
    db.exec(readFileSync(new URL(files.find((file) => file.endsWith(suffix))!, dir), 'utf8'))
  const asUser = async (user: string) => {
    await db.exec(`reset role; select set_config('request.jwt.claim.sub','${user}',false); set role authenticated;`)
  }
  return { db, rerun, asUser }
}
