-- Tanda 2 de mejoras:
-- 1) Límites de longitud en el servidor (iguales o más holgados que los de la UI).
--    Se añaden NOT VALID: se aplican a inserciones y cambios nuevos sin romper
--    filas existentes. Se pueden validar después con `validate constraint`.
-- 2) Políticas RLS con (select auth.uid()), para que Postgres evalúe la función
--    una vez por consulta y no una vez por fila (auth_rls_initplan).
-- Idempotente: se puede ejecutar más de una vez.
begin;

do $$
declare
  spec text[];
  specs text[][] := array[
    ['lists','lists_name_length','name is null or length(name) between 1 and 200'],
    ['items','items_name_length','name is null or length(name) between 1 and 200'],
    ['items','items_quantity_length','quantity is null or length(quantity) <= 100'],
    ['items','items_image_url_length','image_url is null or length(image_url) <= 2048'],
    ['items','items_icon_key_length','icon_key is null or length(icon_key) <= 64'],
    ['categories','categories_name_length','name is null or length(name) between 1 and 100'],
    ['categories','categories_icon_length','icon is null or length(icon) <= 32'],
    ['product_catalog','product_catalog_name_length','name is null or length(name) between 1 and 200'],
    ['product_catalog','product_catalog_icon_key_length','icon_key is null or length(icon_key) <= 64'],
    ['product_catalog','product_catalog_image_url_length','image_url is null or length(image_url) <= 2048'],
    ['product_photos','product_photos_name_key_length','name_key is null or length(name_key) <= 200'],
    ['product_photos','product_photos_image_url_length','image_url is null or length(image_url) <= 2048']
  ];
begin
  foreach spec slice 1 in array specs loop
    if not exists (
      select 1 from pg_constraint
      where conname = spec[2] and conrelid = ('public.' || spec[1])::regclass
    ) then
      execute format('alter table public.%I add constraint %I check (%s) not valid', spec[1], spec[2], spec[3]);
    end if;
  end loop;
end $$;

drop policy if exists "Users can manage their own lists" on public.lists;
create policy "Users can manage their own lists"
  on public.lists for all
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can manage items in their own lists" on public.items;
create policy "Users can manage items in their own lists"
  on public.items for all
  using (exists (
    select 1 from public.lists
    where lists.id = items.list_id and lists.user_id = (select auth.uid())
  ))
  with check (exists (
    select 1 from public.lists
    where lists.id = items.list_id and lists.user_id = (select auth.uid())
  ));

drop policy if exists "Users can manage their own categories" on public.categories;
create policy "Users can manage their own categories"
  on public.categories for all
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists product_catalog_owner_policy on public.product_catalog;
create policy product_catalog_owner_policy
  on public.product_catalog for all
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can manage their own product photos" on public.product_photos;
create policy "Users can manage their own product photos"
  on public.product_photos for all
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists purchase_history_read on public.purchase_history;
create policy purchase_history_read on public.purchase_history for select to authenticated
  using (user_id = (select auth.uid()));

drop policy if exists purchase_history_insert on public.purchase_history;
create policy purchase_history_insert on public.purchase_history for insert to authenticated with check (
  user_id = (select auth.uid()) and (source_list_id is null or exists (
    select 1 from public.lists where id = source_list_id and user_id = (select auth.uid())
  ))
);

commit;
