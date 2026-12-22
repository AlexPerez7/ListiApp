-- Permite borrar una categoría usada en compras finalizadas: el «on delete set
-- null» de items.category_id era rechazado por el guard. La compra guardada no
-- cambia (purchase_history conserva el nombre de la categoría). Idempotente.
create or replace function public.guard_purchase_items()
returns trigger language plpgsql set search_path='' as $$
declare archived timestamptz; target uuid;
begin
  target:=case when TG_OP='DELETE' then OLD.list_id else NEW.list_id end;
  select archived_at into archived from public.lists where id=target for update;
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
  return NEW;
end $$;
