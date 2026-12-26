-- Acceso de solo lectura para el widget de Android. Idempotente.
-- El widget no inicia sesión: usa un código por dispositivo que solo permite leer
-- nombres de listas e ítems pendientes (sin precios, fotos ni correo) y se puede anular.
begin;

create table if not exists public.widget_links (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  -- Solo se guarda el hash: el código completo se muestra una vez.
  token_hash bytea not null unique,
  created_at timestamptz not null default now()
);
create index if not exists widget_links_user_idx on public.widget_links(user_id, created_at);
alter table public.widget_links enable row level security;
drop policy if exists widget_links_read on public.widget_links;
create policy widget_links_read on public.widget_links for select to authenticated using (user_id = (select auth.uid()));
drop policy if exists widget_links_delete on public.widget_links;
create policy widget_links_delete on public.widget_links for delete to authenticated using (user_id = (select auth.uid()));
revoke all on public.widget_links from anon, authenticated;
grant select (id, user_id, created_at), delete on public.widget_links to authenticated;

create or replace function public.create_widget_link()
returns text language plpgsql security definer set search_path='' as $$
declare token text := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
begin
  if auth.uid() is null then raise exception 'Inicia sesión.' using errcode='42501'; end if;
  insert into public.widget_links(user_id, token_hash) values (auth.uid(), sha256(convert_to(token, 'UTF8')));
  -- Hasta 5 dispositivos: los más antiguos dejan de funcionar.
  delete from public.widget_links where user_id = auth.uid() and id not in (
    select id from public.widget_links where user_id = auth.uid() order by created_at desc, id limit 5);
  return token;
end $$;
revoke all on function public.create_widget_link() from public, anon;
grant execute on function public.create_widget_link() to authenticated;

-- Listas activas propias y compartidas. Devuelve null si el código no es válido.
create or replace function public.widget_lists(p_token text)
returns jsonb language sql stable security definer set search_path='' as $$
  select coalesce((
    select jsonb_agg(jsonb_build_object('id', l.id, 'name', l.name, 'total', c.total, 'done', c.done, 'items', c.items)
      order by l.created_at desc, l.id)
    from public.lists l
    cross join lateral (
      select count(*) as total, count(*) filter (where i.done) as done,
        coalesce(jsonb_agg(jsonb_build_object('name', i.name, 'quantity', i.quantity)
          order by k.position nulls last, i.position, i.id) filter (where not i.done), '[]'::jsonb) as items
      from public.items i left join public.categories k on k.id = i.category_id
      where i.list_id = l.id
    ) c
    where l.archived_at is null and not l.is_template and (l.user_id = w.user_id
      or exists (select 1 from public.list_members m where m.list_id = l.id and m.user_id = w.user_id))
  ), '[]'::jsonb)
  from public.widget_links w where w.token_hash = sha256(convert_to(p_token, 'UTF8'))
$$;
revoke all on function public.widget_lists(text) from public;
grant execute on function public.widget_lists(text) to anon, authenticated;

notify pgrst, 'reload schema';
commit;
