-- Cafe managers can create a profile first and complete its public details later.
alter table public.cafes
  alter column name drop not null,
  alter column neighborhood drop not null,
  alter column address drop not null,
  alter column cafe_type drop not null,
  alter column short_description drop not null,
  alter column phone drop not null,
  alter column price_range drop not null,
  alter column price_range drop default;

alter table public.cafes drop constraint if exists cafes_name_check;
alter table public.cafes add constraint cafes_name_check
  check (name is null or char_length(name) between 1 and 100);

create or replace function public.submit_cafe(
  p_name text, p_slug text, p_neighborhood text, p_address text, p_phone text, p_type text, p_short_description text
) returns uuid language plpgsql security definer set search_path = '' as $$
declare new_id uuid;
begin
  if auth.uid() is null then raise exception 'AUTH_REQUIRED'; end if;
  insert into public.cafes(name, slug, neighborhood, address, phone, cafe_type, short_description, status, submitted_at)
  values (
    nullif(trim(p_name), ''),
    p_slug,
    nullif(trim(p_neighborhood), ''),
    nullif(trim(p_address), ''),
    nullif(trim(p_phone), ''),
    nullif(trim(p_type), ''),
    nullif(trim(p_short_description), ''),
    'pending_review',
    now()
  ) returning id into new_id;
  insert into public.cafe_members(cafe_id, user_id, member_role) values (new_id, auth.uid(), 'owner');
  return new_id;
end $$;

revoke all on function public.submit_cafe(text, text, text, text, text, text, text) from public;
grant execute on function public.submit_cafe(text, text, text, text, text, text, text) to authenticated;
