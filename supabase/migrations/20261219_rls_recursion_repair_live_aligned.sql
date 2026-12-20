-- ====================================================================
-- JAMIA HASSAN BIN SABIT (جامعہ حسّان بن ثابتؓ)
-- LIVE-ALIGNED RLS RECURSION REPAIR (42P17) — DRAFT
-- File: supabase/migrations/20261219_rls_recursion_repair_live_aligned.sql
-- Status: DRAFT — REVIEW ONLY. DO NOT EXECUTE ON PRODUCTION WITHOUT EXPLICIT APPROVAL.
--
-- Why this file exists:
--   The live DB has different policy names than 20261022_draft_safe_rls_remediation_plan.sql
--   expects (verified from live pg_policies on 2026-12-19). Running 20261022 as-is would
--   NOT drop the live recursive policies, so 42P17 would continue.
--   Also live policies use role 'nazim' while the app uses 'nazim_e_taleemaat';
--   this file keeps BOTH so existing users do not lose access.
--
-- Role note (verified 2026-12-19):
--   Live profiles.role stores lowercase values ('president', 'teacher').
--   Existing public.get_auth_role() already returns them correctly and is NOT modified.
--
-- Scope (only the tables returning 500 / participating in the recursion):
--   public.students, public.class_enrollments, public.attendance_records, public.fee_payments
--
-- Does NOT touch: teachers, classes, profiles, institution_profile, finance tables,
-- storage buckets, advertisements, or daily_islamic_content.
--
-- Safety:
--   * No table/column changes, no data modification, no DROP TABLE/TRUNCATE/DELETE.
--   * Drops only the exact live policy names listed below, then recreates the same
--     access rules without cross-table cycles.
--   * Run as the `postgres` role (Supabase SQL Editor default). SECURITY DEFINER
--     helpers must be owned by a role that bypasses RLS, otherwise inner queries
--     would re-enter the same policies.
--   * Re-runnable: every policy is dropped before it is created.
-- ====================================================================

-- ####################################################################
-- SECTION 0: PRE-FLIGHT CHECKS
-- ####################################################################

DO $$
DECLARE
  v_missing TEXT;
BEGIN
  SELECT string_agg(req.tbl, ', ')
  INTO v_missing
  FROM (VALUES ('students'), ('class_enrollments'), ('attendance_records'), ('fee_payments')) AS req(tbl)
  WHERE to_regclass('public.' || req.tbl) IS NULL;

  IF v_missing IS NOT NULL THEN
    RAISE EXCEPTION 'Pre-flight failed: missing table(s): %', v_missing;
  END IF;

  -- Verify the columns these policies depend on actually exist.
  SELECT string_agg(req.col, ', ')
  INTO v_missing
  FROM (VALUES                ('students.id'), ('students.profile_id'), ('students.status'), ('students.assigned_teacher_id'),
               ('class_enrollments.class_id'), ('class_enrollments.student_id'),
               ('attendance_records.class_id'), ('attendance_records.student_id'),
               ('fee_payments.student_id')) AS req(col)
  WHERE NOT EXISTS (
    SELECT 1 FROM information_schema.columns c
    WHERE c.table_schema = 'public'
      AND c.table_name = split_part(req.col, '.', 1)
      AND c.column_name = split_part(req.col, '.', 2)
  );

  IF v_missing IS NOT NULL THEN
    RAISE EXCEPTION 'Pre-flight failed: missing column(s): %', v_missing;
  END IF;

  IF to_regprocedure('public.get_auth_role()') IS NULL THEN
    RAISE EXCEPTION 'Pre-flight failed: public.get_auth_role() does not exist.';
  END IF;

  -- Already exists on live as is_teacher_assigned_to_class(target_class_id text).
  -- This migration DOES NOT modify it; only missing helpers are created below.
  IF to_regprocedure('public.is_teacher_assigned_to_class(text)') IS NULL THEN
    RAISE EXCEPTION 'Pre-flight failed: public.is_teacher_assigned_to_class(text) does not exist.';
  END IF;
END
$$;

-- ####################################################################
-- SECTION 1: NON-RECURSIVE SECURITY DEFINER HELPERS
-- All helper queries run as the function owner (postgres, BYPASSRLS),
-- so they never re-trigger the policies of the tables they read.
-- ####################################################################

-- NOTE: public.get_auth_role() already exists on live and is used unchanged.

-- Resolve the caller's student id (text to match students.id usage in live policies)
CREATE OR REPLACE FUNCTION public.get_auth_student_id()
RETURNS TEXT
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, public, auth
AS $$
DECLARE
  v_student_id TEXT;
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN NULL;
  END IF;

  -- No status / role filter: matches the live behaviour, which resolved the
  -- student only by profile_id = auth.uid().
  SELECT s.id::text INTO v_student_id
  FROM public.students s
  WHERE s.profile_id = auth.uid()
  LIMIT 1;

  RETURN v_student_id;
END;
$$;

REVOKE ALL ON FUNCTION public.get_auth_student_id() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.get_auth_student_id() FROM anon;
GRANT EXECUTE ON FUNCTION public.get_auth_student_id() TO authenticated;

-- NOTE: public.is_teacher_assigned_to_class(target_class_id text) already exists
-- on live and is used unchanged. It reads only classes/teachers, so it does not
-- participate in the students <-> class_enrollments cycle.

-- Does the caller teach this student?
-- Two paths, both restored from the live "Teachers can view assigned students" policy:
--   1. Direct assignment: students.assigned_teacher_id matches the teacher row
--      (by teacher id, or by teacher profile_id).
--   2. Enrollment: the student is enrolled in a class assigned to the teacher.
-- Used inside the students policy; runs as owner so reading class_enrollments
-- does NOT evaluate class_enrollments RLS policies (breaks the cycle).
CREATE OR REPLACE FUNCTION public.is_teacher_of_student(p_student_id TEXT)
RETURNS BOOLEAN
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, public, auth
AS $$
DECLARE
  v_teaches BOOLEAN := false;
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN false;
  END IF;

  -- Path 1: direct assigned_teacher_id link
  SELECT EXISTS (
    SELECT 1
    FROM public.students s
    JOIN public.teachers t
      ON t.id::text = s.assigned_teacher_id::text
      OR t.profile_id::text = s.assigned_teacher_id::text
    WHERE s.id::text = p_student_id
      AND t.profile_id = auth.uid()
  ) INTO v_teaches;

  IF v_teaches THEN
    RETURN true;
  END IF;

  -- Path 2: enrolled in a class assigned to this teacher
  SELECT EXISTS (
    SELECT 1
    FROM public.class_enrollments ce
    JOIN public.classes c ON c.id = ce.class_id
    JOIN public.teachers t ON c.teacher_id::text = t.id::text
    WHERE ce.student_id::text = p_student_id
      AND t.profile_id = auth.uid()
  ) INTO v_teaches;

  RETURN COALESCE(v_teaches, false);
END;
$$;

REVOKE ALL ON FUNCTION public.is_teacher_of_student(TEXT) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.is_teacher_of_student(TEXT) FROM anon;
GRANT EXECUTE ON FUNCTION public.is_teacher_of_student(TEXT) TO authenticated;

-- ####################################################################
-- SECTION 2: DROP EXACT LIVE POLICIES (names from live pg_policies)
-- ####################################################################

-- students
DROP POLICY IF EXISTS "President, Nazim, and Accountants can view all students" ON public.students;
DROP POLICY IF EXISTS "President, Nazim, and Admission Staff can register students" ON public.students;
DROP POLICY IF EXISTS "Students can view their own record" ON public.students;
DROP POLICY IF EXISTS "Teachers can view assigned students" ON public.students;

-- class_enrollments
DROP POLICY IF EXISTS "President and Nazim can manage class enrollments" ON public.class_enrollments;
DROP POLICY IF EXISTS "Students can view their own class enrollments" ON public.class_enrollments;
DROP POLICY IF EXISTS "Teachers can view enrollments for their classes" ON public.class_enrollments;

-- attendance_records
DROP POLICY IF EXISTS "Assigned teachers can manage attendance for their classes" ON public.attendance_records;
DROP POLICY IF EXISTS "President and Nazim have full attendance access" ON public.attendance_records;
DROP POLICY IF EXISTS "Students can view only their own attendance" ON public.attendance_records;

-- fee_payments
DROP POLICY IF EXISTS "President and Accountant have full access to fee payments" ON public.fee_payments;
DROP POLICY IF EXISTS "Students can insert their payment verification requests" ON public.fee_payments;
DROP POLICY IF EXISTS "Students can view and submit their own fee payments" ON public.fee_payments;

-- ####################################################################
-- SECTION 3: RECREATED ACYCLIC POLICIES (TO authenticated only)
-- Anon has no policy on these tables, so anon SELECT returns [] (200),
-- not 42501 and not 42P17. All previous role access is preserved, plus
-- the app's current role names ('nazim_e_taleemaat', 'alima').
-- ####################################################################

ALTER TABLE public.students ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.class_enrollments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.attendance_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.fee_payments ENABLE ROW LEVEL SECURITY;

-- --------------------------------------------------------------------
-- 3.1 STUDENTS
-- --------------------------------------------------------------------

CREATE POLICY "Students can view their own record"
  ON public.students FOR SELECT
  TO authenticated
  USING (profile_id = auth.uid());

CREATE POLICY "President, Nazim, and Accountants can view all students"
  ON public.students FOR SELECT
  TO authenticated
  USING (
    public.get_auth_role() IN ('president', 'nazim', 'nazim_e_taleemaat', 'accountant')
  );

CREATE POLICY "Teachers can view assigned students"
  ON public.students FOR SELECT
  TO authenticated
  USING (
    public.get_auth_role() IN ('teacher', 'alima')
    AND public.is_teacher_of_student(id::text)
  );

CREATE POLICY "President, Nazim, and Admission Staff can register students"
  ON public.students FOR ALL
  TO authenticated
  USING (
    public.get_auth_role() IN ('president', 'nazim', 'nazim_e_taleemaat', 'admission_staff')
  )
  WITH CHECK (
    public.get_auth_role() IN ('president', 'nazim', 'nazim_e_taleemaat', 'admission_staff')
  );

-- --------------------------------------------------------------------
-- 3.2 CLASS ENROLLMENTS
-- --------------------------------------------------------------------

CREATE POLICY "Students can view their own class enrollments"
  ON public.class_enrollments FOR SELECT
  TO authenticated
  USING (student_id::text = public.get_auth_student_id());

CREATE POLICY "Teachers can view enrollments for their classes"
  ON public.class_enrollments FOR SELECT
  TO authenticated
  USING (
    public.get_auth_role() IN ('teacher', 'alima')
    AND public.is_teacher_assigned_to_class(class_id::text)
  );

CREATE POLICY "President and Nazim can manage class enrollments"
  ON public.class_enrollments FOR ALL
  TO authenticated
  USING (
    public.get_auth_role() IN ('president', 'nazim', 'nazim_e_taleemaat')
  )
  WITH CHECK (
    public.get_auth_role() IN ('president', 'nazim', 'nazim_e_taleemaat')
  );

-- --------------------------------------------------------------------
-- 3.3 ATTENDANCE RECORDS
-- --------------------------------------------------------------------

CREATE POLICY "Students can view only their own attendance"
  ON public.attendance_records FOR SELECT
  TO authenticated
  USING (student_id::text = public.get_auth_student_id());

CREATE POLICY "Assigned teachers can manage attendance for their classes"
  ON public.attendance_records FOR ALL
  TO authenticated
  USING (
    public.get_auth_role() IN ('teacher', 'alima')
    AND public.is_teacher_assigned_to_class(class_id::text)
  )
  WITH CHECK (
    public.get_auth_role() IN ('teacher', 'alima')
    AND public.is_teacher_assigned_to_class(class_id::text)
  );

CREATE POLICY "President and Nazim have full attendance access"
  ON public.attendance_records FOR ALL
  TO authenticated
  USING (
    public.get_auth_role() IN ('president', 'nazim', 'nazim_e_taleemaat')
  )
  WITH CHECK (
    public.get_auth_role() IN ('president', 'nazim', 'nazim_e_taleemaat')
  );

-- --------------------------------------------------------------------
-- 3.4 FEE PAYMENTS
-- --------------------------------------------------------------------

CREATE POLICY "Students can view and submit their own fee payments"
  ON public.fee_payments FOR SELECT
  TO authenticated
  USING (student_id::text = public.get_auth_student_id());

CREATE POLICY "Students can insert their payment verification requests"
  ON public.fee_payments FOR INSERT
  TO authenticated
  WITH CHECK (student_id::text = public.get_auth_student_id());

CREATE POLICY "President and Accountant have full access to fee payments"
  ON public.fee_payments FOR ALL
  TO authenticated
  USING (
    public.get_auth_role() IN ('president', 'accountant')
  )
  WITH CHECK (
    public.get_auth_role() IN ('president', 'accountant')
  );

-- ####################################################################
-- SECTION 4: POST-RUN VERIFICATION (read-only, run after applying)
-- ####################################################################
-- SELECT tablename, policyname, roles, cmd FROM pg_policies
--  WHERE schemaname = 'public'
--    AND tablename IN ('students','class_enrollments','attendance_records','fee_payments')
--  ORDER BY tablename, policyname;
--
-- Then check REST as anon: each of the 4 tables must return 200 [] (not 500).
-- ####################################################################
