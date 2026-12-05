-- LOGOStik identity: avoid per-row auth.uid() evaluation and index foreign keys.
-- Authorization predicates remain identical; only evaluation and lookup performance change.

drop policy if exists profiles_read_own on public.profiles;
create policy profiles_read_own on public.profiles
  for select to authenticated using (user_id = (select auth.uid()));

drop policy if exists roles_read_own on public.user_roles;
create policy roles_read_own on public.user_roles
  for select to authenticated using (user_id = (select auth.uid()));

drop policy if exists drafts_read_own on public.onboarding_drafts;
create policy drafts_read_own on public.onboarding_drafts
  for select to authenticated using (user_id = (select auth.uid()));

drop policy if exists student_profile_read_own on public.student_profiles;
create policy student_profile_read_own on public.student_profiles
  for select to authenticated using (user_id = (select auth.uid()));

drop policy if exists teacher_profile_read_own on public.teacher_profiles;
create policy teacher_profile_read_own on public.teacher_profiles
  for select to authenticated using (user_id = (select auth.uid()));

drop policy if exists university_profile_read_own on public.university_profiles;
create policy university_profile_read_own on public.university_profiles
  for select to authenticated using (user_id = (select auth.uid()));

drop policy if exists parent_profile_read_own on public.parent_profiles;
create policy parent_profile_read_own on public.parent_profiles
  for select to authenticated using (user_id = (select auth.uid()));

drop policy if exists other_profile_read_own on public.other_profiles;
create policy other_profile_read_own on public.other_profiles
  for select to authenticated using (user_id = (select auth.uid()));

drop policy if exists account_preferences_read_own on public.account_preferences;
create policy account_preferences_read_own on public.account_preferences
  for select to authenticated using (user_id = (select auth.uid()));

drop policy if exists username_history_read_own on public.username_history;
create policy username_history_read_own on public.username_history
  for select to authenticated using (user_id = (select auth.uid()));

drop policy if exists parent_child_participant_read on public.parent_child_links;
create policy parent_child_participant_read on public.parent_child_links
  for select to authenticated using (
    parent_user_id = (select auth.uid()) or student_user_id = (select auth.uid())
  );

drop policy if exists teacher_verification_read_own on public.teacher_verifications;
create policy teacher_verification_read_own on public.teacher_verifications
  for select to authenticated using (teacher_user_id = (select auth.uid()));

create index if not exists student_profiles_education_system_idx
  on public.student_profiles(education_system_id);
create index if not exists student_profiles_grade_idx
  on public.student_profiles(grade_id);
create index if not exists parent_child_links_requested_by_idx
  on public.parent_child_links(requested_by);
create index if not exists parent_child_links_student_user_idx
  on public.parent_child_links(student_user_id);
create index if not exists teacher_verifications_teacher_user_idx
  on public.teacher_verifications(teacher_user_id);
create index if not exists teacher_verifications_reviewer_user_idx
  on public.teacher_verifications(reviewer_user_id);
create index if not exists audit_logs_actor_user_idx
  on public.audit_logs(actor_user_id);
create index if not exists audit_logs_target_user_idx
  on public.audit_logs(target_user_id);
