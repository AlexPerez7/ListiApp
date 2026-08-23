-- "brócoli" compartía el mismo ícono que "lechuga"; pasa a tener el suyo.
-- Se agrega "coliflor" como producto nuevo.
update public.product_catalog
set icon_key = 'broccoli'
where lower(name) = 'brocoli' and icon_key = 'leafy';

insert into public.product_catalog (user_id, name, icon_key)
select distinct user_id, 'coliflor', 'cauliflower'
from public.product_catalog p
where not exists (
  select 1 from public.product_catalog p2
  where p2.user_id = p.user_id and lower(p2.name) = 'coliflor'
);
