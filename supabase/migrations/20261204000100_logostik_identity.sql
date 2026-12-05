-- LOGOStik unified identity schema
-- Apply only after creating a Supabase project and reviewing this migration.
-- This migration does not create an administrator or grant elevated roles.

create schema if not exists extensions;

-- Core account profile. Auth credentials remain exclusively in auth.users.
create table if not exists public.profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  user_id_public text not null unique default ('LG-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 20))),
  username text not null,
  display_name text,
  first_name text not null,
  last_name text not null,
  avatar_path text,
  country_code char(2),
  language_code text not null default 'fa',
  timezone text,
  onboarding_status text not null default 'incomplete'
    check (onboarding_status in ('incomplete','complete','suspended')),
  primary_role text not null
    check (primary_role in ('student','teacher','university_student','parent','other')),
  terms_accepted_at timestamptz not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint profiles_username_format check (username ~ '^[a-z0-9][a-z0-9._]{2,23}$'),
  constraint profiles_country_format check (country_code is null or country_code ~ '^[A-Z]{2}$')
);
create unique index if not exists profiles_username_ci_unique on public.profiles (lower(username));

create table if not exists public.reserved_usernames (
  username text primary key,
  reason text not null default 'system'
);
insert into public.reserved_usernames(username,reason) values
  ('admin','system'),('administrator','system'),('support','system'),
  ('system','system'),('root','system'),('api','system'),('login','system'),
  ('register','system'),('account','system'),('help','system'),('security','system'),
  ('null','system'),('undefined','system')
on conflict (username) do nothing;

create table if not exists public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in (
    'student','teacher','university_student','parent','other',
    'admin','verified_teacher','content_creator','organization'
  )),
  is_primary boolean not null default false,
  status text not null default 'pending'
    check (status in ('active','pending','suspended','revoked')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(user_id,role)
);
create unique index if not exists user_roles_one_primary_per_user
  on public.user_roles(user_id) where is_primary;

create table if not exists public.onboarding_drafts (
  user_id uuid primary key references auth.users(id) on delete cascade,
  draft_data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  constraint onboarding_drafts_object check (jsonb_typeof(draft_data) = 'object')
);

create table if not exists public.education_systems (
  id uuid primary key default gen_random_uuid(),
  country_code char(2) not null,
  name text not null,
  language_code text not null default 'en',
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  unique(country_code,name),
  check (country_code ~ '^[A-Z]{2}$')
);
create table if not exists public.education_grades (
  id uuid primary key default gen_random_uuid(),
  education_system_id uuid not null references public.education_systems(id) on delete cascade,
  level text not null,
  name text not null,
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  unique(education_system_id,name),
  unique(education_system_id,sort_order)
);
create index if not exists education_systems_country_idx on public.education_systems(country_code);
create index if not exists education_grades_system_idx on public.education_grades(education_system_id,sort_order);

-- Starter catalog only; education systems vary by region and can be extended safely.
insert into public.education_systems(country_code,name,language_code) values
  ('DE','Allgemeine Schulstruktur (Beispielkatalog; Bundesländer beachten)','de'),
  ('IR','نظام آموزشی عمومی ایران (کاتالوگ پایه)','fa'),
  ('US','K–12 (کاتالوگ عمومی؛ ایالت و ناحیه متفاوت‌اند)','en')
on conflict(country_code,name) do nothing;

insert into public.education_grades(education_system_id,level,name,sort_order)
select s.id,v.level,v.name,v.sort_order
from public.education_systems s
cross join (values
  ('DE','primary','Klasse 1',1),('DE','primary','Klasse 2',2),('DE','primary','Klasse 3',3),('DE','primary','Klasse 4',4),
  ('DE','secondary','Klasse 5',5),('DE','secondary','Klasse 6',6),('DE','secondary','Klasse 7',7),('DE','secondary','Klasse 8',8),
  ('DE','secondary','Klasse 9',9),('DE','secondary','Klasse 10',10),('DE','upper_secondary','Klasse 11',11),('DE','upper_secondary','Klasse 12',12),('DE','upper_secondary','Klasse 13',13),
  ('IR','primary','پایهٔ اول',1),('IR','primary','پایهٔ دوم',2),('IR','primary','پایهٔ سوم',3),('IR','primary','پایهٔ چهارم',4),('IR','primary','پایهٔ پنجم',5),('IR','primary','پایهٔ ششم',6),
  ('IR','lower_secondary','پایهٔ هفتم',7),('IR','lower_secondary','پایهٔ هشتم',8),('IR','lower_secondary','پایهٔ نهم',9),
  ('IR','upper_secondary','پایهٔ دهم',10),('IR','upper_secondary','پایهٔ یازدهم',11),('IR','upper_secondary','پایهٔ دوازدهم',12),
  ('US','kindergarten','Kindergarten',0),('US','elementary','Grade 1',1),('US','elementary','Grade 2',2),('US','elementary','Grade 3',3),('US','elementary','Grade 4',4),('US','elementary','Grade 5',5),
  ('US','middle','Grade 6',6),('US','middle','Grade 7',7),('US','middle','Grade 8',8),('US','high','Grade 9',9),('US','high','Grade 10',10),('US','high','Grade 11',11),('US','high','Grade 12',12)
) as v(country_code,level,name,sort_order)
where s.country_code=v.country_code
  and ((s.country_code='DE' and s.name='Allgemeine Schulstruktur (Beispielkatalog; Bundesländer beachten)')
    or (s.country_code='IR' and s.name='نظام آموزشی عمومی ایران (کاتالوگ پایه)')
    or (s.country_code='US' and s.name='K–12 (کاتالوگ عمومی؛ ایالت و ناحیه متفاوت‌اند)'))
on conflict(education_system_id,name) do nothing;

create table if not exists public.student_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  country_code char(2),
  education_system_id uuid references public.education_systems(id) on delete set null,
  grade_id uuid references public.education_grades(id) on delete set null,
  field_of_study text,
  school_name text,
  academic_year text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table if not exists public.teacher_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  specialization text not null,
  teaching_subjects text[] not null default '{}',
  teaching_levels text[] not null default '{}',
  years_of_experience smallint,
  bio text,
  portfolio_url text,
  verification_status text not null default 'pending'
    check (verification_status in ('pending','under_review','verified','rejected')),
  verified_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (years_of_experience is null or years_of_experience between 0 and 60)
);
create table if not exists public.university_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  country_code char(2),
  university_name text not null,
  degree_level text not null,
  field_of_study text not null,
  major text,
  academic_year text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table if not exists public.parent_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  country_code char(2),
  contact_preference text not null default 'email'
    check (contact_preference in ('email','in_app','none')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table if not exists public.other_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  interests text[] not null default '{}',
  bio text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.subjects (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  category text,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);
insert into public.subjects(name,slug,category) values
  ('ریاضی','mathematics','science'),('فیزیک','physics','science'),
  ('زیست‌شناسی','biology','science'),('شیمی','chemistry','science'),
  ('زمین‌شناسی','geology','science'),('سایر','other','general')
on conflict (slug) do nothing;

create table if not exists public.username_history (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  old_username text not null,
  new_username text not null,
  changed_at timestamptz not null default now()
);
create index if not exists username_history_user_idx on public.username_history(user_id,changed_at desc);

create table if not exists public.account_preferences (
  user_id uuid primary key references auth.users(id) on delete cascade,
  notification_preferences jsonb not null default '{}'::jsonb,
  locale text not null default 'fa',
  timezone text,
  updated_at timestamptz not null default now(),
  check (jsonb_typeof(notification_preferences) = 'object')
);

create table if not exists public.parent_child_links (
  id uuid primary key default gen_random_uuid(),
  parent_user_id uuid not null references auth.users(id) on delete cascade,
  student_user_id uuid not null references auth.users(id) on delete cascade,
  requested_by uuid not null references auth.users(id) on delete cascade,
  status text not null default 'pending'
    check (status in ('pending','accepted','rejected','revoked')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (parent_user_id <> student_user_id),
  unique(parent_user_id,student_user_id)
);

create table if not exists public.teacher_verifications (
  id uuid primary key default gen_random_uuid(),
  teacher_user_id uuid not null references auth.users(id) on delete cascade,
  status text not null default 'pending'
    check (status in ('pending','under_review','verified','rejected')),
  evidence_paths text[] not null default '{}',
  reviewer_user_id uuid references auth.users(id) on delete set null,
  reviewer_note text,
  created_at timestamptz not null default now(),
  reviewed_at timestamptz
);

create table if not exists public.audit_logs (
  id bigint generated always as identity primary key,
  actor_user_id uuid references auth.users(id) on delete set null,
  action text not null,
  target_user_id uuid references auth.users(id) on delete set null,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  check (jsonb_typeof(details) = 'object')
);

-- Maintain update timestamps and append username history.
create or replace function public.set_updated_at()
returns trigger language plpgsql set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create or replace function public.record_username_change()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  if old.username is distinct from new.username then
    insert into public.username_history(user_id,old_username,new_username)
      values (new.user_id,old.username,new.username);
  end if;
  return new;
end;
$$;

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at before update on public.profiles
for each row execute function public.set_updated_at();
drop trigger if exists profiles_username_history on public.profiles;
create trigger profiles_username_history after update on public.profiles
for each row execute function public.record_username_change();

do $$
declare t text;
begin
  foreach t in array array['user_roles','onboarding_drafts','student_profiles','teacher_profiles','university_profiles','parent_profiles','other_profiles','account_preferences','parent_child_links']
  loop
    execute format('drop trigger if exists %I_set_updated_at on public.%I',t,t);
    execute format('create trigger %I_set_updated_at before update on public.%I for each row execute function public.set_updated_at()',t,t);
  end loop;
end $$;

-- Minimal role catalogue for future controlled approvals.
create table if not exists public.role_catalog (
  role text primary key,
  label text not null,
  elevated boolean not null default false
);
insert into public.role_catalog(role,label,elevated) values
  ('student','دانش‌آموز',false),('teacher','معلم',false),
  ('university_student','دانشجو',false),('parent','والدین',false),('other','سایر کاربران',false),
  ('admin','مدیر',true),('verified_teacher','مدرس تأییدشده',true),
  ('content_creator','تولیدکنندهٔ محتوا',false),('organization','سازمان',false)
on conflict(role) do nothing;

-- Save only a bounded, JSON-serializable private draft; file contents and tokens are never accepted.
create or replace function public.save_onboarding_draft(p_data jsonb)
returns void language plpgsql security definer set search_path = ''
as $$
declare v_uid uuid := auth.uid();
begin
  if v_uid is null then raise exception 'not_authenticated' using errcode='42501'; end if;
  if p_data is null or jsonb_typeof(p_data) <> 'object' or pg_column_size(p_data) > 16000
    or p_data ?| array['password','confirm_password','access_token','refresh_token','service_role_key','client_secret'] then
    raise exception 'invalid_draft' using errcode='22023';
  end if;
  insert into public.onboarding_drafts(user_id,draft_data)
  values(v_uid,p_data)
  on conflict(user_id) do update set draft_data=excluded.draft_data,updated_at=now();
end;
$$;

create or replace function public.check_username_available(p_username text)
returns boolean language plpgsql stable security definer set search_path = ''
as $$
declare v_name text := lower(btrim(coalesce(p_username,''))); v_uid uuid := auth.uid();
begin
  if v_name !~ '^[a-z0-9][a-z0-9._]{2,23}$' then return false; end if;
  if exists(select 1 from public.reserved_usernames r where r.username=v_name) then return false; end if;
  return not exists(select 1 from public.profiles p where lower(p.username)=v_name and p.user_id is distinct from v_uid);
end;
$$;

create or replace function public.complete_onboarding(p_profile jsonb,p_role text,p_role_profile jsonb)
returns jsonb language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_name text;
  v_country text;
  v_system uuid;
  v_grade uuid;
  v_status text;
  v_profile public.profiles%rowtype;
begin
  if v_uid is null then raise exception 'not_authenticated' using errcode='42501'; end if;
  if not exists(select 1 from auth.users u where u.id=v_uid and u.email_confirmed_at is not null) then
    raise exception 'email_not_confirmed' using errcode='42501';
  end if;
  if p_profile is null or jsonb_typeof(p_profile)<>'object' then raise exception 'invalid_profile' using errcode='22023'; end if;
  if p_role not in ('student','teacher','university_student','parent','other') then raise exception 'invalid_role' using errcode='22023'; end if;
  if coalesce((p_profile->>'terms_accepted')::boolean,false) is not true then raise exception 'terms_required' using errcode='22023'; end if;
  if length(btrim(coalesce(p_profile->>'first_name',''))) not between 1 and 60
     or length(btrim(coalesce(p_profile->>'last_name',''))) not between 1 and 60 then
    raise exception 'invalid_name' using errcode='22023';
  end if;
  v_name := lower(btrim(coalesce(p_profile->>'username','')));
  if v_name !~ '^[a-z0-9][a-z0-9._]{2,23}$' or exists(select 1 from public.reserved_usernames r where r.username=v_name) then
    raise exception 'username_invalid' using errcode='22023';
  end if;
  if exists(select 1 from public.profiles p where lower(p.username)=v_name and p.user_id<>v_uid) then
    raise exception 'username_taken' using errcode='23505';
  end if;
  if exists(select 1 from public.profiles p where p.user_id=v_uid and p.onboarding_status='complete') then
    raise exception 'onboarding_already_complete' using errcode='22023';
  end if;

  v_country := upper(nullif(btrim(coalesce(p_role_profile->>'country_code',p_profile->>'country_code','')),''));
  if v_country is not null and v_country !~ '^[A-Z]{2}$' then raise exception 'invalid_country' using errcode='22023'; end if;
  if p_profile ? 'avatar_path' and nullif(p_profile->>'avatar_path','') is not null
    and (p_profile->>'avatar_path') not like v_uid::text || '/%' then
    raise exception 'invalid_avatar_path' using errcode='22023';
  end if;

  insert into public.profiles(
    user_id,username,display_name,first_name,last_name,avatar_path,country_code,
    language_code,timezone,onboarding_status,primary_role,terms_accepted_at
  ) values (
    v_uid,v_name,nullif(btrim(p_profile->>'display_name'),''),btrim(p_profile->>'first_name'),
    btrim(p_profile->>'last_name'),nullif(p_profile->>'avatar_path',''),v_country,
    coalesce(nullif(p_profile->>'language_code',''),'fa'),
    nullif(p_profile->>'timezone',''),'complete',p_role,now()
  )
  on conflict(user_id) do update set
    username=excluded.username,display_name=excluded.display_name,
    first_name=excluded.first_name,last_name=excluded.last_name,
    avatar_path=excluded.avatar_path,country_code=excluded.country_code,
    language_code=excluded.language_code,timezone=excluded.timezone,
    onboarding_status='complete',primary_role=excluded.primary_role,
    terms_accepted_at=excluded.terms_accepted_at
  returning * into v_profile;

  v_status := case when p_role='teacher' then 'pending' else 'active' end;
  insert into public.user_roles(user_id,role,is_primary,status)
    values(v_uid,p_role,true,v_status)
  on conflict(user_id,role) do update set is_primary=true,status=excluded.status;

  if p_role='student' then
    v_system := nullif(p_role_profile->>'education_system_id','')::uuid;
    v_grade := nullif(p_role_profile->>'grade_id','')::uuid;
    if v_system is not null and not exists(select 1 from public.education_systems s where s.id=v_system and s.country_code=v_country and s.is_active) then
      raise exception 'invalid_education_system' using errcode='22023';
    end if;
    if v_grade is not null and not exists(
      select 1 from public.education_grades g where g.id=v_grade and g.education_system_id=v_system and g.is_active
    ) then raise exception 'invalid_education_grade' using errcode='22023'; end if;
    insert into public.student_profiles(user_id,country_code,education_system_id,grade_id,field_of_study,school_name,academic_year)
    values(v_uid,v_country,v_system,v_grade,nullif(p_role_profile->>'field_of_study',''),nullif(p_role_profile->>'school_name',''),nullif(p_role_profile->>'academic_year',''))
    on conflict(user_id) do update set country_code=excluded.country_code,education_system_id=excluded.education_system_id,
      grade_id=excluded.grade_id,field_of_study=excluded.field_of_study,school_name=excluded.school_name,academic_year=excluded.academic_year;
  elsif p_role='teacher' then
    if length(btrim(coalesce(p_role_profile->>'specialization',''))) not between 1 and 120 then raise exception 'teacher_specialization_required' using errcode='22023'; end if;
    if jsonb_typeof(coalesce(p_role_profile->'teaching_subjects','[]'::jsonb)) <> 'array'
      or jsonb_array_length(coalesce(p_role_profile->'teaching_subjects','[]'::jsonb)) = 0 then
      raise exception 'teacher_subjects_required' using errcode='22023';
    end if;
    insert into public.teacher_profiles(user_id,specialization,teaching_subjects,teaching_levels,years_of_experience,bio,portfolio_url,verification_status)
    values(v_uid,btrim(p_role_profile->>'specialization'),
      coalesce(array(select jsonb_array_elements_text(coalesce(p_role_profile->'teaching_subjects','[]'::jsonb))),'{}'),
      coalesce(array(select jsonb_array_elements_text(coalesce(p_role_profile->'teaching_levels','[]'::jsonb))),'{}'),
      nullif(p_role_profile->>'years_of_experience','')::smallint,
      nullif(p_role_profile->>'bio',''),nullif(p_role_profile->>'portfolio_url',''),'pending')
    on conflict(user_id) do update set specialization=excluded.specialization,teaching_subjects=excluded.teaching_subjects,
      teaching_levels=excluded.teaching_levels,years_of_experience=excluded.years_of_experience,bio=excluded.bio,
      portfolio_url=excluded.portfolio_url,verification_status='pending',verified_at=null;
  elsif p_role='university_student' then
    if length(btrim(coalesce(p_role_profile->>'university_name',''))) not between 1 and 180
      or length(btrim(coalesce(p_role_profile->>'degree_level',''))) not between 1 and 80
      or length(btrim(coalesce(p_role_profile->>'field_of_study',''))) not between 1 and 120 then
      raise exception 'university_fields_required' using errcode='22023';
    end if;
    insert into public.university_profiles(user_id,country_code,university_name,degree_level,field_of_study,major,academic_year)
    values(v_uid,v_country,btrim(p_role_profile->>'university_name'),btrim(p_role_profile->>'degree_level'),
      btrim(p_role_profile->>'field_of_study'),nullif(p_role_profile->>'major',''),nullif(p_role_profile->>'academic_year',''))
    on conflict(user_id) do update set country_code=excluded.country_code,university_name=excluded.university_name,
      degree_level=excluded.degree_level,field_of_study=excluded.field_of_study,major=excluded.major,academic_year=excluded.academic_year;
  elsif p_role='parent' then
    insert into public.parent_profiles(user_id,country_code,contact_preference)
    values(v_uid,v_country,coalesce(nullif(p_role_profile->>'contact_preference',''),'email'))
    on conflict(user_id) do update set country_code=excluded.country_code,contact_preference=excluded.contact_preference;
  else
    insert into public.other_profiles(user_id,interests,bio)
    values(v_uid,coalesce(array(select jsonb_array_elements_text(coalesce(p_role_profile->'interests','[]'::jsonb))),'{}'),nullif(p_role_profile->>'bio',''))
    on conflict(user_id) do update set interests=excluded.interests,bio=excluded.bio;
  end if;

  delete from public.onboarding_drafts where user_id=v_uid;
  insert into public.audit_logs(actor_user_id,action,target_user_id,details)
    values(v_uid,'onboarding.completed',v_uid,jsonb_build_object('role',p_role));
  return jsonb_build_object('profile',to_jsonb(v_profile),'role_status',v_status);
end;
$$;

create or replace function public.update_my_profile(p_profile jsonb)
returns jsonb language plpgsql security definer set search_path = ''
as $$
declare v_uid uuid := auth.uid(); v_username text; v_country text; v_result public.profiles%rowtype;
begin
  if v_uid is null then raise exception 'not_authenticated' using errcode='42501'; end if;
  if not exists(select 1 from auth.users u where u.id=v_uid and u.email_confirmed_at is not null) then
    raise exception 'email_not_confirmed' using errcode='42501';
  end if;
  if p_profile is null or jsonb_typeof(p_profile)<>'object' then raise exception 'invalid_profile' using errcode='22023'; end if;
  if p_profile ? 'first_name' and length(btrim(coalesce(p_profile->>'first_name',''))) not between 1 and 60 then raise exception 'invalid_name' using errcode='22023'; end if;
  if p_profile ? 'last_name' and length(btrim(coalesce(p_profile->>'last_name',''))) not between 1 and 60 then raise exception 'invalid_name' using errcode='22023'; end if;
  if p_profile ? 'display_name' and length(btrim(coalesce(p_profile->>'display_name',''))) > 80 then raise exception 'invalid_display_name' using errcode='22023'; end if;
  if p_profile ? 'country_code' then
    v_country := upper(nullif(btrim(p_profile->>'country_code'),''));
    if v_country is not null and v_country !~ '^[A-Z]{2}$' then raise exception 'invalid_country' using errcode='22023'; end if;
  end if;
  if p_profile ? 'language_code' and coalesce(p_profile->>'language_code','') not in ('fa','en','de','tr') then raise exception 'invalid_language' using errcode='22023'; end if;
  if p_profile ? 'username' then
    v_username := lower(btrim(p_profile->>'username'));
    if v_username !~ '^[a-z0-9][a-z0-9._]{2,23}$' or exists(select 1 from public.reserved_usernames r where r.username=v_username) then
      raise exception 'username_invalid' using errcode='22023';
    end if;
    if exists(select 1 from public.profiles p where lower(p.username)=v_username and p.user_id<>v_uid) then
      raise exception 'username_taken' using errcode='23505';
    end if;
  end if;
  update public.profiles p set
    username=case when p_profile ? 'username' then v_username else p.username end,
    first_name=case when p_profile ? 'first_name' then btrim(p_profile->>'first_name') else p.first_name end,
    last_name=case when p_profile ? 'last_name' then btrim(p_profile->>'last_name') else p.last_name end,
    display_name=case when p_profile ? 'display_name' then nullif(btrim(p_profile->>'display_name'),'') else p.display_name end,
    country_code=case when p_profile ? 'country_code' then v_country::char(2) else p.country_code end,
    language_code=case when p_profile ? 'language_code' then coalesce(nullif(p_profile->>'language_code',''),'fa') else p.language_code end,
    timezone=case when p_profile ? 'timezone' then nullif(p_profile->>'timezone','') else p.timezone end
  where p.user_id=v_uid and p.onboarding_status='complete'
  returning * into v_result;
  if not found then raise exception 'profile_not_found' using errcode='P0002'; end if;
  insert into public.audit_logs(actor_user_id,action,target_user_id,details)
    values(v_uid,'profile.updated',v_uid,jsonb_build_object('fields',jsonb_build_object('username',p_profile ? 'username','first_name',p_profile ? 'first_name','last_name',p_profile ? 'last_name','display_name',p_profile ? 'display_name','country_code',p_profile ? 'country_code','language_code',p_profile ? 'language_code','timezone',p_profile ? 'timezone')));
  return to_jsonb(v_result);
end;
$$;

create or replace function public.request_role(p_role text,p_profile jsonb default '{}'::jsonb)
returns text language plpgsql security definer set search_path = ''
as $$
declare v_uid uuid := auth.uid(); v_status text := 'pending';
begin
  if v_uid is null then raise exception 'not_authenticated' using errcode='42501'; end if;
  if p_role not in ('student','teacher','university_student','parent','other') then raise exception 'invalid_role' using errcode='22023'; end if;
  if not exists(select 1 from public.profiles p where p.user_id=v_uid and p.onboarding_status='complete') then
    raise exception 'profile_incomplete' using errcode='22023';
  end if;
  insert into public.user_roles(user_id,role,is_primary,status)
    values(v_uid,p_role,false,v_status)
  on conflict(user_id,role) do nothing;
  insert into public.audit_logs(actor_user_id,action,target_user_id,details)
    values(v_uid,'role.requested',v_uid,jsonb_build_object('role',p_role));
  return v_status;
end;
$$;

create or replace function public.set_primary_role(p_role text)
returns void language plpgsql security definer set search_path = ''
as $$
declare v_uid uuid := auth.uid();
begin
  if v_uid is null then raise exception 'not_authenticated' using errcode='42501'; end if;
  if not exists(select 1 from public.user_roles r where r.user_id=v_uid and r.role=p_role and r.status='active') then
    raise exception 'role_not_active' using errcode='42501';
  end if;
  update public.user_roles set is_primary=false where user_id=v_uid;
  update public.user_roles set is_primary=true where user_id=v_uid and role=p_role;
  update public.profiles set primary_role=p_role where user_id=v_uid;
end;
$$;

-- Row-level security. Private tables expose only SELECT of the authenticated owner's rows;
-- all writes go through the narrow SECURITY DEFINER functions above.
alter table public.profiles enable row level security;
alter table public.user_roles enable row level security;
alter table public.onboarding_drafts enable row level security;
alter table public.education_systems enable row level security;
alter table public.education_grades enable row level security;
alter table public.student_profiles enable row level security;
alter table public.teacher_profiles enable row level security;
alter table public.university_profiles enable row level security;
alter table public.parent_profiles enable row level security;
alter table public.other_profiles enable row level security;
alter table public.subjects enable row level security;
alter table public.username_history enable row level security;
alter table public.account_preferences enable row level security;
alter table public.parent_child_links enable row level security;
alter table public.teacher_verifications enable row level security;
alter table public.audit_logs enable row level security;
alter table public.reserved_usernames enable row level security;
alter table public.role_catalog enable row level security;

drop policy if exists profiles_read_own on public.profiles;
create policy profiles_read_own on public.profiles for select to authenticated using (user_id=auth.uid());
drop policy if exists roles_read_own on public.user_roles;
create policy roles_read_own on public.user_roles for select to authenticated using (user_id=auth.uid());
drop policy if exists drafts_read_own on public.onboarding_drafts;
create policy drafts_read_own on public.onboarding_drafts for select to authenticated using (user_id=auth.uid());

drop policy if exists education_systems_read_active on public.education_systems;
create policy education_systems_read_active on public.education_systems for select to anon,authenticated using (is_active=true);
drop policy if exists education_grades_read_active on public.education_grades;
create policy education_grades_read_active on public.education_grades for select to anon,authenticated using (
  is_active=true and exists(select 1 from public.education_systems s where s.id=education_system_id and s.is_active=true)
);
drop policy if exists subjects_read_active on public.subjects;
create policy subjects_read_active on public.subjects for select to anon,authenticated using (is_active=true);

drop policy if exists student_profile_read_own on public.student_profiles;
create policy student_profile_read_own on public.student_profiles for select to authenticated using (user_id=auth.uid());
drop policy if exists teacher_profile_read_own on public.teacher_profiles;
create policy teacher_profile_read_own on public.teacher_profiles for select to authenticated using (user_id=auth.uid());
drop policy if exists university_profile_read_own on public.university_profiles;
create policy university_profile_read_own on public.university_profiles for select to authenticated using (user_id=auth.uid());
drop policy if exists parent_profile_read_own on public.parent_profiles;
create policy parent_profile_read_own on public.parent_profiles for select to authenticated using (user_id=auth.uid());
drop policy if exists other_profile_read_own on public.other_profiles;
create policy other_profile_read_own on public.other_profiles for select to authenticated using (user_id=auth.uid());
drop policy if exists account_preferences_read_own on public.account_preferences;
create policy account_preferences_read_own on public.account_preferences for select to authenticated using (user_id=auth.uid());
drop policy if exists username_history_read_own on public.username_history;
create policy username_history_read_own on public.username_history for select to authenticated using (user_id=auth.uid());
drop policy if exists parent_child_participant_read on public.parent_child_links;
create policy parent_child_participant_read on public.parent_child_links for select to authenticated using (parent_user_id=auth.uid() or student_user_id=auth.uid());
drop policy if exists teacher_verification_read_own on public.teacher_verifications;
create policy teacher_verification_read_own on public.teacher_verifications for select to authenticated using (teacher_user_id=auth.uid());

-- No client policy exists for audit_logs, reserved_usernames or role_catalog.
revoke all on all tables in schema public from anon,authenticated;
grant select on public.profiles,public.user_roles,public.onboarding_drafts,
  public.student_profiles,public.teacher_profiles,public.university_profiles,
  public.parent_profiles,public.other_profiles,public.account_preferences,
  public.username_history,public.parent_child_links,public.teacher_verifications
  to authenticated;
grant select on public.education_systems,public.education_grades,public.subjects
  to anon,authenticated;
revoke all on sequence public.username_history_id_seq,public.audit_logs_id_seq from anon,authenticated;

revoke all on function public.set_updated_at() from public,anon,authenticated;
revoke all on function public.record_username_change() from public,anon,authenticated;
revoke all on function public.save_onboarding_draft(jsonb) from public,anon;
revoke all on function public.check_username_available(text) from public,anon;
revoke all on function public.complete_onboarding(jsonb,text,jsonb) from public,anon;
revoke all on function public.update_my_profile(jsonb) from public,anon;
revoke all on function public.request_role(text,jsonb) from public,anon;
revoke all on function public.set_primary_role(text) from public,anon;
grant execute on function public.save_onboarding_draft(jsonb) to authenticated;
grant execute on function public.check_username_available(text) to authenticated;
grant execute on function public.complete_onboarding(jsonb,text,jsonb) to authenticated;
grant execute on function public.update_my_profile(jsonb) to authenticated;
grant execute on function public.request_role(text,jsonb) to authenticated;
grant execute on function public.set_primary_role(text) to authenticated;

-- Private avatar storage. Each user may read/write only objects in their own UUID folder.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('avatars','avatars',false,2097152,array['image/png','image/jpeg','image/webp'])
on conflict(id) do update set public=false,file_size_limit=2097152,allowed_mime_types=array['image/png','image/jpeg','image/webp'];

-- Supabase manages storage.objects and keeps RLS enabled; do not ALTER this system-owned table.

drop policy if exists avatars_read_own on storage.objects;
create policy avatars_read_own on storage.objects for select to authenticated
using (bucket_id='avatars' and (storage.foldername(name))[1]=auth.uid()::text);
drop policy if exists avatars_insert_own on storage.objects;
create policy avatars_insert_own on storage.objects for insert to authenticated
with check (bucket_id='avatars' and (storage.foldername(name))[1]=auth.uid()::text);
drop policy if exists avatars_update_own on storage.objects;
create policy avatars_update_own on storage.objects for update to authenticated
using (bucket_id='avatars' and (storage.foldername(name))[1]=auth.uid()::text)
with check (bucket_id='avatars' and (storage.foldername(name))[1]=auth.uid()::text);
drop policy if exists avatars_delete_own on storage.objects;
create policy avatars_delete_own on storage.objects for delete to authenticated
using (bucket_id='avatars' and (storage.foldername(name))[1]=auth.uid()::text);

-- This baseline intentionally has no account-deletion function and no client-writable elevated role.
