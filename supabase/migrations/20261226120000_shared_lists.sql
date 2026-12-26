-- Listas compartidas: miembros e invitaciones por enlace. Idempotente.
-- Quien se une ve la lista y edita sus ítems; la lista en sí (nombre, presupuesto,
-- finalizar, eliminar) sigue siendo solo de quien la creó.
begin;

create table if not exists public.list_members (
  list_id uuid not null references public.lists(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (length(trim(name)) between 1 and 40),
  joined_at timestamptz not null default now(),
  primary key (list_id, user_id)
);
create index if not exists list_members_user_idx on public.list_members(user_id);

-- Un solo enlace vigente por lista.
create table if not exists public.list_invites (
  list_id uuid primary key references public.lists(id) on delete cascade,
  token uuid not null unique default gen_random_uuid(),
  expires_at timestamptz not null default now() + interval '7 days'
);

alter table public.list_members enable row level security;
alter table public.list_invites enable row level security;

-- SECURITY DEFINER: evita la recursión entre las políticas de lists y list_members.
-- Solo responden sobre quien llama, sin parámetros.
create or replace function public.my_shared_lists()
returns setof uuid language sql stable security definer set search_path='' as $$
  select m.list_id from public.list_members m join public.lists l on l.id = m.list_id
  where m.user_id = auth.uid() and l.archived_at is null
$$;
create or replace function public.my_shared_owners()
returns setof uuid language sql stable security definer set search_path='' as $$
  select distinct l.user_id from public.list_members m join public.lists l on l.id = m.list_id
  where m.user_id = auth.uid() and l.archived_at is null
$$;
revoke all on function public.my_shared_lists() from public, anon;
revoke all on function public.my_shared_owners() from public, anon;
grant execute on function public.my_shared_lists() to authenticated;
grant execute on function public.my_shared_owners() to authenticated;

drop policy if exists lists_member_read on public.lists;
create policy lists_member_read on public.lists for select to authenticated
  using (id in (select public.my_shared_lists()));

drop policy if exists items_member_all on public.items;
create policy items_member_all on public.items for all to authenticated
  using (list_id in (select public.my_shared_lists()))
  with check (list_id in (select public.my_shared_lists()));

-- La lista se agrupa con las categorías de su dueño: los miembros pueden leerlas.
drop policy if exists categories_member_read on public.categories;
create policy categories_member_read on public.categories for select to authenticated
  using (user_id in (select public.my_shared_owners()));

-- Cada persona ve su propia membresía; el dueño, las de sus listas.
drop policy if exists list_members_read on public.list_members;
create policy list_members_read on public.list_members for select to authenticated using (
  user_id = (select auth.uid())
  or exists (select 1 from public.lists l where l.id = list_id and l.user_id = (select auth.uid()))
);
-- Salir de la lista (miembro) o quitar a alguien (dueño).
drop policy if exists list_members_delete on public.list_members;
create policy list_members_delete on public.list_members for delete to authenticated using (
  user_id = (select auth.uid())
  or exists (select 1 from public.lists l where l.id = list_id and l.user_id = (select auth.uid()))
);
drop policy if exists list_invites_read on public.list_invites;
create policy list_invites_read on public.list_invites for select to authenticated using (
  exists (select 1 from public.lists l where l.id = list_id and l.user_id = (select auth.uid()))
);
drop policy if exists list_invites_delete on public.list_invites;
create policy list_invites_delete on public.list_invites for delete to authenticated using (
  exists (select 1 from public.lists l where l.id = list_id and l.user_id = (select auth.uid()))
);

-- Las altas solo pasan por las funciones de abajo.
revoke all on public.list_members, public.list_invites from anon, authenticated;
grant select, delete on public.list_members, public.list_invites to authenticated;

-- Devuelve el enlace vigente de una lista propia, o crea uno nuevo por 7 días.
create or replace function public.create_list_invite(p_list_id uuid)
returns table(token uuid, expires_at timestamptz)
language plpgsql security definer set search_path='' as $$
begin
  perform 1 from public.lists l
    where l.id = p_list_id and l.user_id = auth.uid() and l.archived_at is null and not l.is_template
    for update;
  if not found then raise exception 'No puedes compartir esta lista.' using errcode='42501'; end if;
  delete from public.list_invites i where i.list_id = p_list_id and i.expires_at <= now();
  insert into public.list_invites(list_id) values (p_list_id) on conflict (list_id) do nothing;
  return query select i.token, i.expires_at from public.list_invites i where i.list_id = p_list_id;
end $$;

-- Nombre de la lista antes de aceptar. Sin filas: el enlace no existe o caducó.
create or replace function public.preview_list_invite(p_token uuid)
returns table(list_id uuid, name text, joined boolean)
language sql stable security definer set search_path='' as $$
  select l.id, l.name, l.user_id = auth.uid() or exists (
    select 1 from public.list_members m where m.list_id = l.id and m.user_id = auth.uid())
  from public.list_invites i join public.lists l on l.id = i.list_id
  where auth.uid() is not null and i.token = p_token and i.expires_at > now() and l.archived_at is null
$$;

create or replace function public.join_list(p_token uuid, p_name text)
returns uuid language plpgsql security definer set search_path='' as $$
declare target uuid; owner_id uuid;
begin
  if auth.uid() is null then raise exception 'Inicia sesión.' using errcode='42501'; end if;
  -- El bloqueo de la lista hace cumplir el límite aunque varias personas entren a la vez.
  select l.id, l.user_id into target, owner_id
    from public.list_invites i join public.lists l on l.id = i.list_id
    where i.token = p_token and i.expires_at > now() and l.archived_at is null
    for update of l;
  if not found then raise exception 'La invitación no existe o ya caducó.' using errcode='P0002'; end if;
  if owner_id = auth.uid() or exists (
    select 1 from public.list_members m where m.list_id = target and m.user_id = auth.uid()) then return target; end if;
  if (select count(*) from public.list_members m where m.list_id = target) >= 20 then
    raise exception 'La lista ya tiene el máximo de 20 personas.' using errcode='23514';
  end if;
  insert into public.list_members(list_id, user_id, name)
    values (target, auth.uid(), left(coalesce(nullif(trim(p_name), ''), 'Familiar'), 40));
  return target;
end $$;

revoke all on function public.create_list_invite(uuid) from public, anon;
revoke all on function public.preview_list_invite(uuid) from public, anon;
revoke all on function public.join_list(uuid, text) from public, anon;
grant execute on function public.create_list_invite(uuid) to authenticated;
grant execute on function public.preview_list_invite(uuid) to authenticated;
grant execute on function public.join_list(uuid, text) to authenticated;

-- Quitar a alguien anula el enlace: si no, podría volver a entrar con el mismo.
create or replace function public.revoke_invite_on_removal()
returns trigger language plpgsql security definer set search_path='' as $$
begin
  if OLD.user_id is distinct from auth.uid() then
    delete from public.list_invites where list_id = OLD.list_id;
  end if;
  return OLD;
end $$;
drop trigger if exists revoke_invite_on_removal on public.list_members;
create trigger revoke_invite_on_removal after delete on public.list_members
  for each row execute function public.revoke_invite_on_removal();

-- Al finalizar la compra la lista deja de estar compartida. Borrar las membresías
-- avisa por Realtime a cada dispositivo para que la quite.
create or replace function public.unshare_archived_list()
returns trigger language plpgsql security definer set search_path='' as $$
begin
  delete from public.list_members where list_id = NEW.id;
  delete from public.list_invites where list_id = NEW.id;
  return NEW;
end $$;
drop trigger if exists unshare_archived_list on public.lists;
create trigger unshare_archived_list after update of archived_at on public.lists
  for each row when (OLD.archived_at is null and NEW.archived_at is not null)
  execute function public.unshare_archived_list();

-- SECURITY DEFINER: el «for update» exige permiso de edición sobre la lista, y un
-- miembro solo puede leerla. Sin esto la fila no aparecería y el control se saltaría.
create or replace function public.guard_purchase_items()
returns trigger language plpgsql security definer set search_path='' as $$
declare archived timestamptz; list_owner uuid; target uuid;
begin
  target:=case when TG_OP='DELETE' then OLD.list_id else NEW.list_id end;
  select archived_at, user_id into archived, list_owner from public.lists where id=target for update;
  if archived is not null then
    -- Lo único permitido es que un ítem pierda su categoría.
    if TG_OP='UPDATE' then
      if NEW.category_id is null and (to_jsonb(NEW) - 'category_id') = (to_jsonb(OLD) - 'category_id') then
        return NEW;
      end if;
    end if;
    raise exception 'La compra ya está finalizada.' using errcode='42501';
  end if;
  if TG_OP='DELETE' then return OLD; end if;
  -- Los ítems solo usan categorías del dueño de la lista.
  if NEW.category_id is not null and exists (
    select 1 from public.categories c where c.id = NEW.category_id and c.user_id is distinct from list_owner
  ) then NEW.category_id := null; end if;
  return NEW;
end $$;

do $$ begin
  if exists(select 1 from pg_publication where pubname='supabase_realtime') and not exists(
    select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='list_members'
  ) then alter publication supabase_realtime add table public.list_members; end if;
end $$;

notify pgrst, 'reload schema';
commit;
