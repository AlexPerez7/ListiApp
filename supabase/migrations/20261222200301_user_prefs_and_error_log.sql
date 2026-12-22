-- Preferencias en la cuenta y registro de errores de la app. Idempotente.
begin;

create table if not exists public.user_prefs (
  user_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  theme text not null default 'system' check (theme in ('system','light','dark')),
  currency text not null check (currency in ('CLP','ARS','MXN','COP','PEN','UYU','USD','EUR'))
);
alter table public.user_prefs enable row level security;
drop policy if exists user_prefs_own on public.user_prefs;
create policy user_prefs_own on public.user_prefs for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
revoke all on public.user_prefs from anon;
grant select, insert, update on public.user_prefs to authenticated;

-- Solo escritura desde la app: se consulta desde el panel de Supabase.
create table if not exists public.client_errors (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  version text not null check (length(version) <= 20),
  message text not null check (length(message) <= 500),
  stack text check (length(stack) <= 2000)
);
create index if not exists client_errors_user_date_idx on public.client_errors(user_id, created_at);
alter table public.client_errors enable row level security;
drop policy if exists client_errors_insert on public.client_errors;
create policy client_errors_insert on public.client_errors for insert to authenticated
  with check (user_id = (select auth.uid()));
revoke all on public.client_errors from anon, authenticated;
grant insert (version, message, stack) on public.client_errors to authenticated;

-- Máximo 50 por persona al día y 30 días de retención. SECURITY DEFINER porque
-- authenticated no puede leer ni borrar la tabla.
create or replace function public.limit_client_errors()
returns trigger language plpgsql security definer set search_path='' as $$
begin
  NEW.user_id := auth.uid();
  NEW.created_at := now();
  delete from public.client_errors where user_id = NEW.user_id and created_at < now() - interval '30 days';
  if (select count(*) from public.client_errors where user_id = NEW.user_id and created_at > now() - interval '1 day') >= 50 then
    return null;
  end if;
  return NEW;
end $$;
drop trigger if exists limit_client_errors on public.client_errors;
create trigger limit_client_errors before insert on public.client_errors
  for each row execute function public.limit_client_errors();

notify pgrst, 'reload schema';
commit;
