-- "banana" y "banano" son la misma fruta (variación regional); en Chile
-- se le dice "plátano". Se consolida en una sola entrada.
update public.product_catalog kept
set image_url = dup.image_url
from public.product_catalog dup
where lower(kept.name) = 'banana'
  and lower(dup.name) = 'banano'
  and kept.user_id = dup.user_id
  and kept.image_url is null
  and dup.image_url is not null;

delete from public.product_catalog where lower(name) = 'banano';

update public.product_catalog set name = 'plátano'
where lower(name) = 'banana'
  and not exists (
    select 1 from public.product_catalog p2
    where p2.user_id = product_catalog.user_id and lower(p2.name) = 'plátano'
  );
