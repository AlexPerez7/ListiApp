-- "yogurt" compartía el mismo cartón que "leche"; pasa a tener el suyo.
update public.product_catalog
set icon_key = 'yogurt'
where lower(name) = 'yogurt' and icon_key = 'milk';

-- Nuevo producto: jabón líquido (distinto de la barra de jabón).
insert into public.product_catalog (user_id, name, icon_key)
select distinct user_id, 'jabón líquido', 'liquidSoap'
from public.product_catalog p
where not exists (
  select 1 from public.product_catalog p2
  where p2.user_id = p.user_id and lower(p2.name) = 'jabón líquido'
);
