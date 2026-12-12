alter table public.cafes add column if not exists atmosphere text[] not null default '{}';

create or replace function public.set_cafe_hours(p_id uuid, p_hours jsonb)
returns void language plpgsql security invoker set search_path = public as $$
begin
  perform 1 from public.cafes where id = p_id for update;
  if not found then raise exception 'Unknown cafe'; end if;
  delete from public.business_hours where cafe_id = p_id;
  insert into public.business_hours(cafe_id, weekday, opens_at, closes_at, is_closed)
  select p_id, (h->>'day')::smallint, (h->>'opensAt')::time, (h->>'closesAt')::time, (h->>'closed')::boolean
  from jsonb_array_elements(p_hours) as h;
end;
$$;
revoke all on function public.set_cafe_hours(uuid,jsonb) from public, anon, authenticated;
grant execute on function public.set_cafe_hours(uuid,jsonb) to service_role;
