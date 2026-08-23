-- "mayonesa" y "ketchup" compartían el mismo ícono (iconKey "condiment"),
-- por eso mayonesa terminaba mostrando la foto de ketchup. Cada uno pasa a
-- tener el suyo, y se agrega "mostaza" como producto nuevo.
update public.product_catalog
set icon_key = 'ketchup'
where lower(name) = 'ketchup' and icon_key = 'condiment';

update public.product_catalog
set icon_key = 'mayonnaise'
where lower(name) = 'mayonesa' and icon_key = 'condiment';

insert into public.product_catalog (user_id, name, icon_key)
select distinct user_id, 'mostaza', 'mustard'
from public.product_catalog p
where not exists (
  select 1 from public.product_catalog p2
  where p2.user_id = p.user_id and lower(p2.name) = 'mostaza'
);
