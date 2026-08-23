-- "yerba" pasa a llamarse "yerba mate" (más claro que solo "yerba").
update public.product_catalog set name = 'yerba mate'
where lower(name) = 'yerba'
  and not exists (
    select 1 from public.product_catalog p2
    where p2.user_id = product_catalog.user_id and lower(p2.name) = 'yerba mate'
  );

-- "palta" y "aguacate" son la misma fruta; se conserva "palta".
update public.product_catalog kept
set image_url = dup.image_url
from public.product_catalog dup
where lower(kept.name) = 'palta'
  and lower(dup.name) = 'aguacate'
  and kept.user_id = dup.user_id
  and kept.image_url is null
  and dup.image_url is not null;

delete from public.product_catalog where lower(name) = 'aguacate';
