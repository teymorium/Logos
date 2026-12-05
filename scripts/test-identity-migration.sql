\set ON_ERROR_STOP on

-- Minimal Supabase Auth/Storage compatibility stubs for PostgreSQL migration testing.
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname='anon') THEN EXECUTE 'CREATE ROLE anon NOLOGIN'; END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname='authenticated') THEN EXECUTE 'CREATE ROLE authenticated NOLOGIN'; END IF;
END $$;

CREATE SCHEMA auth;
CREATE TABLE auth.users (
  id uuid PRIMARY KEY,
  email text UNIQUE,
  email_confirmed_at timestamptz
);
CREATE OR REPLACE FUNCTION auth.uid()
RETURNS uuid LANGUAGE sql STABLE
AS $$
  SELECT nullif(current_setting('request.jwt.claim.sub', true),'')::uuid
$$;
GRANT USAGE ON SCHEMA auth TO PUBLIC;
GRANT EXECUTE ON FUNCTION auth.uid() TO PUBLIC;

CREATE SCHEMA storage;
CREATE TABLE storage.buckets (
  id text PRIMARY KEY,
  name text NOT NULL,
  public boolean NOT NULL DEFAULT false,
  file_size_limit bigint,
  allowed_mime_types text[]
);
CREATE TABLE storage.objects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  bucket_id text NOT NULL,
  name text NOT NULL,
  UNIQUE(bucket_id,name)
);
-- Supabase-managed Storage tables ship with RLS enabled; simulate that platform default.
ALTER TABLE storage.objects ENABLE ROW LEVEL SECURITY;
CREATE OR REPLACE FUNCTION storage.foldername(name text)
RETURNS text[] LANGUAGE sql IMMUTABLE
AS $$
  SELECT string_to_array(name,'/')
$$;

\ir ../supabase/migrations/20261204000100_logostik_identity.sql
\ir ../supabase/migrations/20261206000300_product_user_data_sync.sql

DO $$
DECLARE v_rls boolean; v_policy_count integer;
BEGIN
  SELECT c.relrowsecurity INTO v_rls FROM pg_class c WHERE c.oid='storage.objects'::regclass;
  IF v_rls IS DISTINCT FROM true THEN RAISE EXCEPTION 'Storage objects RLS is not enabled'; END IF;
  SELECT count(*) INTO v_policy_count FROM pg_policies
    WHERE schemaname='storage' AND tablename='objects'
      AND policyname IN ('avatars_read_own','avatars_insert_own','avatars_update_own','avatars_delete_own');
  IF v_policy_count <> 4 THEN RAISE EXCEPTION 'Private avatar policies were not all created'; END IF;
END $$;

INSERT INTO auth.users(id,email,email_confirmed_at)
VALUES
  ('11111111-1111-4111-8111-111111111111','ci-student@example.invalid',now()),
  ('22222222-2222-4222-8222-222222222222','ci-second@example.invalid',now());

SELECT set_config('request.jwt.claim.sub','11111111-1111-4111-8111-111111111111',false);
SET ROLE authenticated;

SELECT public.save_onboarding_draft(
  '{"first_name":"Test","last_name":"Student","_step":3}'::jsonb
);

SELECT public.save_product_data('academy', '{"version":1,"enrolled":["course-1"]}'::jsonb);
SELECT public.save_product_data('planner', '{"version":2,"tasks":[{"id":"task-1"}]}'::jsonb);

SELECT public.complete_onboarding(
  '{"first_name":"Test","last_name":"Student","display_name":"Test Student","username":"test.student","country_code":"DE","language_code":"en","timezone":"UTC","terms_accepted":true}'::jsonb,
  'student',
  '{"country_code":"DE"}'::jsonb
);

DO $$
DECLARE
  v_count integer;
  v_public_id text;
  v_available boolean;
BEGIN
  SELECT count(*) INTO v_count FROM public.profiles WHERE user_id=auth.uid();
  IF v_count <> 1 THEN RAISE EXCEPTION 'RLS/profile read smoke test failed'; END IF;

  SELECT user_id_public INTO v_public_id FROM public.profiles WHERE user_id=auth.uid();
  IF v_public_id !~ '^LG-[A-F0-9]{20}$' THEN RAISE EXCEPTION 'Public user ID format is invalid: %',v_public_id; END IF;

  SELECT count(*) INTO v_count FROM public.user_roles
    WHERE user_id=auth.uid() AND role='student' AND status='active' AND is_primary;
  IF v_count <> 1 THEN RAISE EXCEPTION 'Initial role assignment failed'; END IF;

  SELECT count(*) INTO v_count FROM public.onboarding_drafts WHERE user_id=auth.uid();
  IF v_count <> 0 THEN RAISE EXCEPTION 'Completed onboarding draft was not cleared'; END IF;

  SELECT count(*) INTO v_count FROM public.product_user_data WHERE user_id=auth.uid();
  IF v_count <> 2 THEN RAISE EXCEPTION 'Product account snapshots were not saved'; END IF;
END $$;

-- A second account cannot claim a case-variant of the first account's username or read its profile.
SELECT set_config('request.jwt.claim.sub','22222222-2222-4222-8222-222222222222',false);
DO $$
DECLARE v_available boolean; v_count integer;
BEGIN
  SELECT public.check_username_available('TEST.STUDENT') INTO v_available;
  IF v_available THEN RAISE EXCEPTION 'Case-insensitive username uniqueness failed for another user'; END IF;
  SELECT count(*) INTO v_count FROM public.profiles
    WHERE user_id='11111111-1111-4111-8111-111111111111';
  IF v_count <> 0 THEN RAISE EXCEPTION 'RLS exposed another user profile'; END IF;
  SELECT count(*) INTO v_count FROM public.product_user_data
    WHERE user_id='11111111-1111-4111-8111-111111111111';
  IF v_count <> 0 THEN RAISE EXCEPTION 'RLS exposed another user product data'; END IF;
END $$;
SELECT set_config('request.jwt.claim.sub','11111111-1111-4111-8111-111111111111',false);

-- Direct table updates must fail for authenticated clients.
DO $$
BEGIN
  UPDATE public.profiles SET primary_role='admin' WHERE user_id=auth.uid();
  RAISE EXCEPTION 'Authenticated user unexpectedly updated a protected profile column';
EXCEPTION WHEN insufficient_privilege THEN
  NULL;
END $$;

-- Security-sensitive tables must not be readable by the browser role.
DO $$
BEGIN
  PERFORM count(*) FROM public.audit_logs;
  RAISE EXCEPTION 'Authenticated user unexpectedly read private audit logs';
EXCEPTION WHEN insufficient_privilege THEN
  NULL;
END $$;

-- Allowed profile changes go through the constrained RPC and record username history.
SELECT public.update_my_profile('{"username":"test.student2"}'::jsonb);
DO $$
DECLARE v_count integer;
BEGIN
  SELECT count(*) INTO v_count FROM public.username_history WHERE user_id=auth.uid();
  IF v_count <> 1 THEN RAISE EXCEPTION 'Username history trigger did not record the change'; END IF;
END $$;

RESET ROLE;
SELECT 'LOGOStik identity migration and PostgreSQL smoke tests passed.' AS result;
