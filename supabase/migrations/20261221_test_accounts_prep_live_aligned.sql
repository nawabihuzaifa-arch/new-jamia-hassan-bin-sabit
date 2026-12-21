-- ====================================================================
-- JAMIA HASSAN BIN SABIT
-- TEST ACCOUNTS PREP — LIVE-ALIGNED MIGRATION (STEP 1B)
-- Purpose:
--   1. Create public.student_guardians for live Parent linking.
--   2. Add verified-parent read policies for students, attendance,
--      fee invoices and payment records.
-- Safety: no DELETE/TRUNCATE/DROP TABLE. Safe to re-run.
-- Run AFTER 20261221_test_accounts_enum_live_aligned.sql has committed.
-- Then run the accounts file (step 2) in a SEPARATE execution.
-- ====================================================================

DO $$
BEGIN
  IF to_regclass('public.profiles') IS NULL THEN
    RAISE EXCEPTION 'Pre-flight failed: public.profiles is missing.';
  END IF;
  IF to_regclass('public.students') IS NULL THEN
    RAISE EXCEPTION 'Pre-flight failed: public.students is missing.';
  END IF;
  IF (
    SELECT count(*) FROM pg_enum e
    JOIN pg_type t ON t.oid = e.enumtypid
    WHERE t.typname = 'app_role'
      AND e.enumlabel IN ('nazim_e_taleemaat', 'alima', 'parent')
  ) < 3 THEN
    RAISE EXCEPTION 'Pre-flight failed: run 20261221_test_accounts_enum_live_aligned.sql first and let it commit.';
  END IF;
END
$$;

-- 1) Parent-guardian relationship registry
CREATE TABLE IF NOT EXISTS public.student_guardians (
  id TEXT PRIMARY KEY,
  student_id UUID NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  user_profile_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  guardian_name TEXT NOT NULL,
  guardian_phone TEXT NOT NULL DEFAULT '',
  guardian_email TEXT,
  guardian_relation TEXT NOT NULL DEFAULT 'Father',
  is_verified BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  UNIQUE (student_id, guardian_phone)
);

CREATE INDEX IF NOT EXISTS idx_student_guardians_student_id
  ON public.student_guardians(student_id);
CREATE INDEX IF NOT EXISTS idx_student_guardians_user_profile_id
  ON public.student_guardians(user_profile_id);

REVOKE ALL ON TABLE public.student_guardians FROM PUBLIC, anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.student_guardians TO authenticated;

ALTER TABLE public.student_guardians ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "student_guardians_president_all" ON public.student_guardians;
DROP POLICY IF EXISTS "student_guardians_guardian_read" ON public.student_guardians;

CREATE POLICY "student_guardians_president_all"
  ON public.student_guardians FOR ALL
  TO authenticated
  USING (public.get_auth_role() = 'president')
  WITH CHECK (public.get_auth_role() = 'president');

CREATE POLICY "student_guardians_guardian_read"
  ON public.student_guardians FOR SELECT
  TO authenticated
  USING (user_profile_id = auth.uid());

-- 3) Security-definer helper (avoids RLS recursion on guardian policies)
CREATE OR REPLACE FUNCTION public.is_guardian_of_student(p_student_id TEXT)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, public, auth
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.student_guardians sg
    WHERE sg.student_id::text = p_student_id
      AND sg.user_profile_id = auth.uid()
      AND sg.is_verified = true
  );
$$;

REVOKE ALL ON FUNCTION public.is_guardian_of_student(TEXT) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.is_guardian_of_student(TEXT) FROM anon;
GRANT EXECUTE ON FUNCTION public.is_guardian_of_student(TEXT) TO authenticated;

-- 4) Verified parent read policies (no new enum literals used here)
DROP POLICY IF EXISTS "students_select_parent_guardian" ON public.students;
CREATE POLICY "students_select_parent_guardian"
  ON public.students FOR SELECT
  TO authenticated
  USING (public.is_guardian_of_student(id::text));

DROP POLICY IF EXISTS "attendance_select_parent_guardian" ON public.attendance_records;
CREATE POLICY "attendance_select_parent_guardian"
  ON public.attendance_records FOR SELECT
  TO authenticated
  USING (public.is_guardian_of_student(student_id::text));

DO $$
BEGIN
  IF to_regclass('public.fee_invoices') IS NOT NULL THEN
    DROP POLICY IF EXISTS "fee_invoices_parent_guardian_read" ON public.fee_invoices;
    CREATE POLICY "fee_invoices_parent_guardian_read"
      ON public.fee_invoices FOR SELECT
      TO authenticated
      USING (
        public.is_guardian_of_student(student_id::text)
        OR public.is_guardian_of_student(student_reg::text)
      );
  END IF;

  IF to_regclass('public.payment_records') IS NOT NULL THEN
    DROP POLICY IF EXISTS "payment_records_parent_guardian_read" ON public.payment_records;
    CREATE POLICY "payment_records_parent_guardian_read"
      ON public.payment_records FOR SELECT
      TO authenticated
      USING (
        public.is_guardian_of_student(student_id::text)
        OR public.is_guardian_of_student(student_reg_no::text)
      );
  END IF;
END
$$;

-- 5) Post-run verification (read-only)
SELECT 'table' AS kind, 'student_guardians' AS name,
       (to_regclass('public.student_guardians') IS NOT NULL)::text AS detail
UNION ALL
SELECT 'policy', tablename || '.' || policyname, cmd
FROM pg_policies
WHERE schemaname = 'public'
  AND policyname IN (
    'student_guardians_president_all',
    'student_guardians_guardian_read',
    'students_select_parent_guardian',
    'attendance_select_parent_guardian',
    'fee_invoices_parent_guardian_read',
    'payment_records_parent_guardian_read'
  )
ORDER BY 1, 2;
