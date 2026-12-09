-- Reordenar ítems y categorías con una sola petición en vez de una por fila.
-- SECURITY INVOKER (por defecto): las políticas RLS siguen aplicándose, así que
-- solo se pueden reordenar filas propias. Los ids ausentes o ajenos se ignoran.
-- Idempotente.
begin;

create or replace function public.reorder_items(p_list_id uuid, p_ids uuid[])
returns void
language sql
security invoker
set search_path = public
as $$
  update public.items i
  set position = o.pos - 1
  from unnest(p_ids) with ordinality as o(id, pos)
  where i.id = o.id
    and i.list_id = p_list_id
    and i.position is distinct from (o.pos - 1);
$$;

create or replace function public.reorder_categories(p_ids uuid[])
returns void
language sql
security invoker
set search_path = public
as $$
  update public.categories c
  set position = o.pos - 1
  from unnest(p_ids) with ordinality as o(id, pos)
  where c.id = o.id
    and c.position is distinct from (o.pos - 1);
$$;

revoke all on function public.reorder_items(uuid, uuid[]) from public, anon;
revoke all on function public.reorder_categories(uuid[]) from public, anon;
grant execute on function public.reorder_items(uuid, uuid[]) to authenticated;
grant execute on function public.reorder_categories(uuid[]) to authenticated;

commit;
