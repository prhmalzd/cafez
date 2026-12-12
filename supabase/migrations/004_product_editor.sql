create index menu_items_newest_available_idx on public.menu_items(created_at desc, id desc)
  where is_available;

create function public.change_cafe_menu(p_cafe_id uuid, p_action text, p_data jsonb)
returns void language plpgsql security invoker set search_path = public as $$
declare
  target_id uuid := (p_data->>'id')::uuid;
  category_id_value uuid := (p_data->>'categoryId')::uuid;
  category_name text := nullif(btrim(p_data->>'categoryName'), '');
begin
  perform 1 from public.cafes where id = p_cafe_id for update;
  if not found then raise exception 'Unknown cafe'; end if;

  if p_action = 'deleteItem' then
    delete from public.menu_items where cafe_id = p_cafe_id and id = target_id;
  elsif p_action = 'deleteCategory' then
    delete from public.menu_categories where cafe_id = p_cafe_id and id = target_id;
  elsif p_action = 'availability' then
    update public.menu_items set is_available = (p_data->>'available')::boolean
      where cafe_id = p_cafe_id and id = target_id;
    if not found then raise exception 'Unknown product'; end if;
  elsif p_action in ('addCategory', 'create', 'edit') then
    if p_action = 'edit' and not exists (
      select 1 from public.menu_items where cafe_id = p_cafe_id and id = target_id
    ) then raise exception 'Unknown product'; end if;

    if p_action = 'create' and exists (
      select 1 from public.menu_items where cafe_id = p_cafe_id and id = target_id
    ) then return; end if;

    if category_name is not null then
      insert into public.menu_categories(id, cafe_id, name, sort_order)
      values (category_id_value, p_cafe_id, left(category_name, 100),
        (select coalesce(max(sort_order) + 1, 0) from public.menu_categories where cafe_id = p_cafe_id))
      on conflict (id) do nothing;
    end if;

    if not exists (select 1 from public.menu_categories
      where cafe_id = p_cafe_id and id = category_id_value and is_active
    ) then raise exception 'Unknown category'; end if;

    if p_action in ('create', 'edit') then
      insert into public.menu_items (
        id, cafe_id, category_id, name, description, price_toman, image_url,
        ingredients, badges, is_available, is_featured, is_orderable, sort_order
      ) values (
        target_id, p_cafe_id, category_id_value, left(btrim(p_data->>'name'), 120),
        left(coalesce(p_data->>'description', ''), 500), (p_data->>'price')::integer, p_data->>'image',
        array(select jsonb_array_elements_text(p_data->'ingredients')),
        array(select jsonb_array_elements_text(p_data->'badges')),
        (p_data->>'available')::boolean, (p_data->>'featured')::boolean, (p_data->>'orderable')::boolean,
        (select coalesce(max(sort_order) + 1, 0) from public.menu_items
          where cafe_id = p_cafe_id and category_id = category_id_value)
      )
      on conflict (id) do update set
        category_id = excluded.category_id,
        name = excluded.name,
        description = excluded.description,
        price_toman = excluded.price_toman,
        image_url = case when p_data ? 'image' then excluded.image_url else menu_items.image_url end,
        ingredients = excluded.ingredients,
        badges = excluded.badges,
        is_available = excluded.is_available,
        is_featured = excluded.is_featured,
        is_orderable = excluded.is_orderable,
        sort_order = case when menu_items.category_id = excluded.category_id
          then menu_items.sort_order else excluded.sort_order end
      where p_action = 'edit' and menu_items.cafe_id = p_cafe_id;
      if not found then raise exception 'Could not save product'; end if;
    end if;
  else
    raise exception 'Unknown action';
  end if;
end;
$$;

revoke all on function public.change_cafe_menu(uuid, text, jsonb) from public;
grant execute on function public.change_cafe_menu(uuid, text, jsonb) to service_role;


create or replace function public.replace_cafe_menu(p_cafe_id uuid, p_categories jsonb)
returns void language plpgsql security definer set search_path = public as $$
declare category jsonb; entry jsonb; category_id uuid; item_id uuid; category_order integer := 0; item_order integer; kept_categories uuid[] := '{}'; kept_items uuid[] := '{}';
begin
  perform 1 from public.cafes where id = p_cafe_id for update;
  if not found then raise exception 'Unknown cafe'; end if;
  for category in select * from jsonb_array_elements(p_categories) loop
    category_id := case when coalesce(category->>'id', '') ~ '^[0-9a-fA-F-]{36}$' then (category->>'id')::uuid else gen_random_uuid() end;
    insert into public.menu_categories(id, cafe_id, name, sort_order) values(category_id, p_cafe_id, left(category->>'name', 100), category_order)
    on conflict (id) do update set name = excluded.name, sort_order = excluded.sort_order
    where menu_categories.cafe_id = p_cafe_id;
    if not found then raise exception 'Unknown category'; end if;
    kept_categories := array_append(kept_categories, category_id);
    item_order := 0;
    for entry in select * from jsonb_array_elements(coalesce(category->'items', '[]'::jsonb)) loop
      item_id := case when coalesce(entry->>'id', '') ~ '^[0-9a-fA-F-]{36}$' then (entry->>'id')::uuid else gen_random_uuid() end;
      insert into public.menu_items(id, cafe_id, category_id, name, description, price_toman, image_url, ingredients, badges, is_available, is_featured, is_orderable, sort_order)
      values(item_id, p_cafe_id, category_id, left(entry->>'name', 120), left(coalesce(entry->>'description',''), 500), greatest(0, (entry->>'price')::integer), entry->>'image',
        coalesce(array(select jsonb_array_elements_text(coalesce(entry->'ingredients','[]'::jsonb))), '{}'),
        coalesce(array(select jsonb_array_elements_text(coalesce(entry->'badges','[]'::jsonb))), '{}'),
        coalesce((entry->>'available')::boolean, true), coalesce((entry->>'featured')::boolean, false), coalesce((entry->>'orderable')::boolean, true), item_order)
      on conflict (id) do update set
        category_id = excluded.category_id, name = excluded.name, description = excluded.description,
        price_toman = excluded.price_toman, ingredients = excluded.ingredients, badges = excluded.badges,
        is_available = excluded.is_available, is_featured = excluded.is_featured,
        is_orderable = excluded.is_orderable, sort_order = excluded.sort_order
      where menu_items.cafe_id = p_cafe_id;
      if not found then raise exception 'Unknown product'; end if;
      kept_items := array_append(kept_items, item_id);
      item_order := item_order + 1;
    end loop;
    category_order := category_order + 1;
  end loop;
  delete from public.menu_items where cafe_id = p_cafe_id and id <> all(kept_items);
  delete from public.menu_categories where cafe_id = p_cafe_id and id <> all(kept_categories);
end $$;
revoke all on function public.replace_cafe_menu(uuid, jsonb) from public;
grant execute on function public.replace_cafe_menu(uuid, jsonb) to service_role;
