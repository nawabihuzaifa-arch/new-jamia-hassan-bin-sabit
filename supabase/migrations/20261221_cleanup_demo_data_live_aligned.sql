-- ====================================================================
-- JAMIA HASSAN BIN SABIT
-- CLEANUP DEMO / TEST DATA — LIVE-ALIGNED
-- Run as `postgres` in Supabase SQL Editor.
-- Safe to re-run. Runs in one transaction: any error rolls back all.
--
-- KEEP (never deleted here):
--   * 7 accounts: President Huzaifa + 6 accounts created on 2026-12-21
--   * Students linked to the Student and Alima accounts
--     (Muhammad Zaid, Fatima Zohra) with their guardian/fee links
--   * Official courses (8 programs), classes, teachers, notices,
--     library books, assignments
--
-- DELETE:
--   * Any auth user / profile outside the 7 keep accounts
--   * All admission applications (test/demo data only)
--   * Students not linked to the 7 keep accounts, plus their
--     enrollments, fee payments, invoices, guardian links, exam results
-- ====================================================================

BEGIN;

-- 1. Pre-flight: all 7 keep accounts must exist in profiles AND auth.users.
DO $$
DECLARE
  v_missing_profiles INTEGER;
  v_missing_auth INTEGER;
  v_president_ok BOOLEAN;
BEGIN
  WITH keep(uid) AS (VALUES
    ('0365157e-9b57-41a5-8575-3e89473c1698'::uuid),
    ('11111111-1111-4111-8111-111111111111'::uuid),
    ('22222222-2222-4222-8222-222222222222'::uuid),
    ('33333333-3333-4333-8333-333333333333'::uuid),
    ('44444444-4444-4444-8444-444444444444'::uuid),
    ('55555555-5555-4555-8555-555555555555'::uuid),
    ('66666666-6666-4666-8666-666666666666'::uuid)
  )
  SELECT
    (SELECT count(*) FROM keep k LEFT JOIN public.profiles p ON p.id = k.uid WHERE p.id IS NULL),
    (SELECT count(*) FROM keep k LEFT JOIN auth.users u ON u.id = k.uid WHERE u.id IS NULL)
  INTO v_missing_profiles, v_missing_auth;

  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = '0365157e-9b57-41a5-8575-3e89473c1698'
      AND role::text = 'president'
  ) INTO v_president_ok;

  IF v_missing_profiles > 0 OR v_missing_auth > 0 OR NOT v_president_ok THEN
    RAISE EXCEPTION 'Pre-flight failed: keep profiles missing=%, keep auth users missing=%, president ok=%. Cleanup aborted, nothing changed.',
      v_missing_profiles, v_missing_auth, v_president_ok;
  END IF;
END
$$;

CREATE TEMP TABLE _keep_users (id UUID PRIMARY KEY) ON COMMIT DROP;
INSERT INTO _keep_users (id) VALUES
  ('0365157e-9b57-41a5-8575-3e89473c1698'),
  ('11111111-1111-4111-8111-111111111111'),
  ('22222222-2222-4222-8222-222222222222'),
  ('33333333-3333-4333-8333-333333333333'),
  ('44444444-4444-4444-8444-444444444444'),
  ('55555555-5555-4555-8555-555555555555'),
  ('66666666-6666-4666-8666-666666666666');

-- 2. Demo students not linked to the keep accounts.
CREATE TEMP TABLE _drop_students ON COMMIT DROP AS
SELECT id FROM public.students
WHERE profile_id IS NULL OR profile_id NOT IN (SELECT id FROM _keep_users);

-- 3. Remove child rows of dropped students FIRST (order matters for FKs).
DO $$
DECLARE
  n INTEGER;
BEGIN
  SELECT count(*) INTO n FROM _drop_students;
  RAISE NOTICE 'Students to delete: %', n;

  IF to_regclass('public.class_enrollments') IS NOT NULL THEN
    EXECUTE 'DELETE FROM public.class_enrollments
             WHERE student_id::text IN (SELECT id::text FROM _drop_students)';
  END IF;

  IF to_regclass('public.fee_payments') IS NOT NULL THEN
    EXECUTE 'DELETE FROM public.fee_payments
             WHERE student_id::text IN (SELECT id::text FROM _drop_students)';
  END IF;

  IF to_regclass('public.fee_invoices') IS NOT NULL THEN
    EXECUTE 'DELETE FROM public.fee_invoices
             WHERE student_id::text IN (SELECT id::text FROM _drop_students)';
  END IF;

  IF to_regclass('public.student_guardians') IS NOT NULL THEN
    EXECUTE 'DELETE FROM public.student_guardians
             WHERE student_id::text IN (SELECT id::text FROM _drop_students)
                OR user_profile_id NOT IN (SELECT id FROM _keep_users)';
  END IF;

  IF to_regclass('public.exam_results') IS NOT NULL THEN
    EXECUTE 'DELETE FROM public.exam_results
             WHERE student_id::text IN (SELECT id::text FROM _drop_students)';
  END IF;
END
$$;

DELETE FROM public.students
WHERE id IN (SELECT id FROM _drop_students);

-- 4. All admission applications (test/demo data only).
CREATE TEMP TABLE _drop_admissions ON COMMIT DROP AS
SELECT id FROM public.admissions;

DO $$
DECLARE
  n INTEGER;
BEGIN
  SELECT count(*) INTO n FROM _drop_admissions;
  RAISE NOTICE 'Admissions to delete: %', n;
END
$$;

DELETE FROM public.admissions
WHERE id IN (SELECT id FROM _drop_admissions);

-- 5. Extra profiles FIRST, then extra auth users (cascade cleans identities/sessions).
DO $$
DECLARE
  n_profiles INTEGER;
  n_users INTEGER;
BEGIN
  SELECT count(*) INTO n_profiles FROM public.profiles WHERE id NOT IN (SELECT id FROM _keep_users);
  SELECT count(*) INTO n_users FROM auth.users WHERE id NOT IN (SELECT id FROM _keep_users);
  RAISE NOTICE 'Extra profiles to delete: %, extra auth users to delete: %', n_profiles, n_users;
END
$$;

DELETE FROM public.profiles WHERE id NOT IN (SELECT id FROM _keep_users);
DELETE FROM auth.users WHERE id NOT IN (SELECT id FROM _keep_users);

-- 6. Final state report (read-only).
SELECT p.role::text AS role, p.full_name, p.is_active, u.email
FROM public.profiles p
LEFT JOIN auth.users u ON u.id = p.id
ORDER BY p.role::text;

SELECT
  (SELECT count(*) FROM public.profiles) AS profiles_left,
  (SELECT count(*) FROM auth.users) AS auth_users_left,
  (SELECT count(*) FROM public.admissions) AS admissions_left,
  (SELECT count(*) FROM public.students) AS students_left,
  (SELECT count(*) FROM public.courses) AS courses_untouched;

COMMIT;
