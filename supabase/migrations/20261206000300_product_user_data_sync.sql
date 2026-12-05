-- LOGOStik product data sync: account-scoped snapshots for Academy and Planner.
-- Data is private to the owning authenticated account; all writes pass through a narrow RPC.
create table if not exists public.product_user_data (
  user_id uuid not null references auth.users(id) on delete cascade,
  product_key text not null check (product_key in ('academy','planner')),
  payload jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  primary key (user_id, product_key),
  constraint product_user_data_payload_object check (jsonb_typeof(payload) = 'object'),
  constraint product_user_data_payload_size check (pg_column_size(payload) <= 2097152)
);
alter table public.product_user_data enable row level security;
drop policy if exists product_user_data_read_own on public.product_user_data;
create policy product_user_data_read_own on public.product_user_data
  for select to authenticated using (user_id = (select auth.uid()));
revoke all on public.product_user_data from anon, authenticated;
grant select on public.product_user_data to authenticated;

create or replace function public.save_product_data(p_product text, p_payload jsonb)
returns timestamptz
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_updated_at timestamptz;
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = '42501';
  end if;
  if p_product not in ('academy','planner') then
    raise exception 'invalid_product' using errcode = '22023';
  end if;
  if p_payload is null or jsonb_typeof(p_payload) <> 'object'
    or pg_column_size(p_payload) > 2097152 then
    raise exception 'invalid_product_payload' using errcode = '22023';
  end if;
  if not exists (
    select 1 from public.profiles p
    where p.user_id = v_uid and p.onboarding_status = 'complete'
  ) then
    raise exception 'profile_incomplete' using errcode = '42501';
  end if;
  insert into public.product_user_data(user_id, product_key, payload, updated_at)
  values (v_uid, p_product, p_payload, now())
  on conflict (user_id, product_key) do update
    set payload = excluded.payload, updated_at = excluded.updated_at
  returning updated_at into v_updated_at;
  return v_updated_at;
end;
$$;
revoke all on function public.save_product_data(text,jsonb) from public, anon;
grant execute on function public.save_product_data(text,jsonb) to authenticated;
