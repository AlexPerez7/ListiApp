-- "papel"/"papel higiénico" y "mate"/"yerba" son duplicados (mismo
-- producto). "pimiento"/"pimenton" también, se conserva "pimenton". Se
-- fusiona el image_url si el duplicado eliminado tenía foto propia y el
-- que se conserva no.
do $$
declare
  i int;
  old_name text;
  new_name text;
  pairs text[][] := array[
    ['papel', 'papel higiénico'],
    ['mate', 'yerba'],
    ['pimiento', 'pimenton']
  ];
begin
  for i in 1 .. array_length(pairs, 1) loop
    old_name := pairs[i][1];
    new_name := pairs[i][2];

    update public.product_catalog kept
    set image_url = dup.image_url
    from public.product_catalog dup
    where lower(kept.name) = lower(new_name)
      and lower(dup.name) = lower(old_name)
      and kept.user_id = dup.user_id
      and kept.image_url is null
      and dup.image_url is not null;

    delete from public.product_catalog where lower(name) = lower(old_name);
  end loop;
end $$;

-- "crema" compartía el ícono de "mantequilla" pero es un producto
-- distinto (líquido/semilíquido, no un bloque sólido).
update public.product_catalog
set icon_key = 'cream'
where lower(name) = 'crema' and icon_key = 'butter';
