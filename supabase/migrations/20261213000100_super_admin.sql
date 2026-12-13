-- LOGOStik: designate the initial platform super administrator.
-- The privileged account is selected by its verified email, not by a client-supplied user ID.

alter table public.user_roles
  drop constraint if exists user_roles_role_check;

alter table public.user_roles
  add constraint user_roles_role_check
  check (role = any (array[
    'student','teacher','university_student','parent','other',
    'admin','verified_teacher','content_creator','organization','super_admin'
  ]::text[]));

do $$
declare
  v_admin_id uuid;
  v_matches integer;
begin
  select count(*), min(id)
    into v_matches, v_admin_id
  from auth.users
  where lower(email) = lower('teymorium@gmail.com');

  if v_matches <> 1 then
    raise exception 'Expected exactly one LOGOStik owner account for initial super admin assignment; found %', v_matches;
  end if;

  insert into public.user_roles (user_id, role, is_primary, status)
  values (v_admin_id, 'super_admin', false, 'active')
  on conflict (user_id, role)
  do update set status = 'active', is_primary = false;
end
$$;

create or replace function public.is_super_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.user_roles ur
    where ur.user_id = (select auth.uid())
      and ur.role = 'super_admin'
      and ur.status = 'active'
  );
$$;

revoke all on function public.is_super_admin() from public, anon;
grant execute on function public.is_super_admin() to authenticated;

drop policy if exists super_admin_read_all_profiles on public.profiles;
create policy super_admin_read_all_profiles on public.profiles
  for select to authenticated using ((select public.is_super_admin()));

drop policy if exists super_admin_read_all_user_roles on public.user_roles;
create policy super_admin_read_all_user_roles on public.user_roles
  for select to authenticated using ((select public.is_super_admin()));

drop policy if exists super_admin_read_all_teacher_profiles on public.teacher_profiles;
create policy super_admin_read_all_teacher_profiles on public.teacher_profiles
  for select to authenticated using ((select public.is_super_admin()));

drop policy if exists super_admin_read_all_student_profiles on public.student_profiles;
create policy super_admin_read_all_student_profiles on public.student_profiles
  for select to authenticated using ((select public.is_super_admin()));

drop policy if exists super_admin_read_all_university_profiles on public.university_profiles;
create policy super_admin_read_all_university_profiles on public.university_profiles
  for select to authenticated using ((select public.is_super_admin()));

drop policy if exists super_admin_read_all_parent_profiles on public.parent_profiles;
create policy super_admin_read_all_parent_profiles on public.parent_profiles
  for select to authenticated using ((select public.is_super_admin()));

drop policy if exists super_admin_read_all_other_profiles on public.other_profiles;
create policy super_admin_read_all_other_profiles on public.other_profiles
  for select to authenticated using ((select public.is_super_admin()));

-- admin_list_accounts() already exists as SECURITY DEFINER and checks is_super_admin().
revoke all on function public.admin_list_accounts() from public, anon;
grant execute on function public.admin_list_accounts() to authenticated;
