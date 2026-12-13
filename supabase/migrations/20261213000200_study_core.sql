-- LOGOStik Study core schema (reviewed draft; do not run on production without staging validation)
create table if not exists public.study_tracks (
  id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (length(btrim(name)) between 1 and 100), level_label text,
  status text not null default 'active' check (status in ('active','paused','completed','archived')),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  unique(id,user_id)
);
create table if not exists public.study_track_subjects (
  id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
  track_id uuid not null, subject_id uuid references public.subjects(id) on delete set null,
  name text not null check (length(btrim(name)) between 1 and 100), weekly_target_minutes integer not null default 0 check(weekly_target_minutes between 0 and 4800),
  created_at timestamptz not null default now(), unique(id,user_id),
  foreign key(track_id,user_id) references public.study_tracks(id,user_id) on delete cascade
);
create table if not exists public.study_tasks (
  id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
  track_id uuid not null, track_subject_id uuid, title text not null check(length(btrim(title)) between 1 and 160),
  due_at timestamptz, status text not null default 'open' check(status in ('open','in_progress','completed','cancelled')),
  priority text not null default 'normal' check(priority in ('low','normal','high','urgent')),
  estimated_minutes integer check(estimated_minutes is null or estimated_minutes between 0 and 10080),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  foreign key(track_id,user_id) references public.study_tracks(id,user_id) on delete cascade,
  foreign key(track_subject_id,user_id) references public.study_track_subjects(id,user_id) on delete set null (track_subject_id)
);
create table if not exists public.study_exams (
  id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
  track_id uuid not null, track_subject_id uuid, title text not null check(length(btrim(title)) between 1 and 160),
  starts_at timestamptz, result jsonb not null default '{}'::jsonb check(jsonb_typeof(result)='object'),
  created_at timestamptz not null default now(),
  foreign key(track_id,user_id) references public.study_tracks(id,user_id) on delete cascade,
  foreign key(track_subject_id,user_id) references public.study_track_subjects(id,user_id) on delete set null (track_subject_id)
);
create table if not exists public.study_sessions (
  id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
  track_id uuid not null, track_subject_id uuid, started_at timestamptz not null,
  duration_minutes integer not null check(duration_minutes between 1 and 1440), questions_count integer not null default 0 check(questions_count>=0),
  pages_count integer not null default 0 check(pages_count>=0), note text,
  created_at timestamptz not null default now(),
  foreign key(track_id,user_id) references public.study_tracks(id,user_id) on delete cascade,
  foreign key(track_subject_id,user_id) references public.study_track_subjects(id,user_id) on delete set null (track_subject_id)
);
create table if not exists public.study_ai_suggestions (
  id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
  base_version bigint not null, base_snapshot jsonb not null check(jsonb_typeof(base_snapshot)='object'),
  proposed_changes jsonb not null check(jsonb_typeof(proposed_changes)='array'), reason text not null,
  impact_summary jsonb not null default '{}'::jsonb check(jsonb_typeof(impact_summary)='object'),
  status text not null default 'pending' check(status in ('pending','approved','rejected','stale','applied','expired')),
  created_at timestamptz not null default now(), expires_at timestamptz,
  approved_at timestamptz, applied_at timestamptz
);
create index if not exists study_tracks_user_status_idx on public.study_tracks(user_id,status);
create index if not exists study_track_subjects_owner_track_idx on public.study_track_subjects(user_id,track_id);
create index if not exists study_tasks_owner_due_idx on public.study_tasks(user_id,due_at) where status in ('open','in_progress');
create index if not exists study_exams_owner_start_idx on public.study_exams(user_id,starts_at);
create index if not exists study_sessions_owner_started_idx on public.study_sessions(user_id,started_at desc);
create index if not exists study_ai_suggestions_owner_status_idx on public.study_ai_suggestions(user_id,status,created_at desc);

do $$ declare t text; begin
  foreach t in array array['study_tracks','study_track_subjects','study_tasks','study_exams','study_sessions','study_ai_suggestions'] loop
    execute format('alter table public.%I enable row level security',t);
    execute format('create policy %I on public.%I for select to authenticated using ((select auth.uid()) = user_id)',t||'_select_own',t);
    execute format('create policy %I on public.%I for insert to authenticated with check ((select auth.uid()) = user_id)',t||'_insert_own',t);
    execute format('create policy %I on public.%I for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id)',t||'_update_own',t);
    execute format('create policy %I on public.%I for delete to authenticated using ((select auth.uid()) = user_id)',t||'_delete_own',t);
  end loop;
end $$;
