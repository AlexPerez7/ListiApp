-- Privacidad: borrar compras del historial y eliminar la cuenta. Idempotente.
begin;

-- El contenido de una compra sigue siendo inmutable; solo se permite borrarla entera.
grant delete on public.purchase_history to authenticated;
drop policy if exists purchase_history_delete on public.purchase_history;
create policy purchase_history_delete on public.purchase_history
  for delete to authenticated using (user_id = (select auth.uid()));

-- Al borrar una compra se borra también la lista archivada que le dio origen
-- (y sus ítems, en cascada): ya no se muestra en ninguna parte.
create or replace function public.delete_purchase_source()
returns trigger language plpgsql set search_path='' as $$
begin
  delete from public.lists
    where id = OLD.source_list_id and user_id = OLD.user_id and archived_at is not null;
  return OLD;
end $$;
drop trigger if exists delete_purchase_source on public.purchase_history;
create trigger delete_purchase_source after delete on public.purchase_history
  for each row execute function public.delete_purchase_source();

-- Elimina la cuenta de quien llama. SECURITY DEFINER porque authenticated no
-- puede tocar auth.users; solo actúa sobre auth.uid(), sin parámetros.
-- Las fotos de Storage las borra antes el cliente (no se pueden borrar por SQL).
create or replace function public.delete_account()
returns void language plpgsql security definer set search_path='' as $$
declare uid uuid := auth.uid();
begin
  if uid is null then raise exception 'Inicia sesión.' using errcode='42501'; end if;
  -- Las listas van primero: si la cascada borrara antes las categorías, el
  -- «set null» modificaría ítems de compras finalizadas y el guard lo impediría.
  delete from public.lists where user_id = uid;
  delete from auth.users where id = uid;
end $$;
revoke all on function public.delete_account() from public, anon;
grant execute on function public.delete_account() to authenticated;

notify pgrst, 'reload schema';
commit;
