-- ====================================================================
-- JAMIA HASSAN BIN SABIT
-- LIVE RLS FIX: Nazim teacher-log read + Parent fee receipt read
-- Run as `postgres` in Supabase SQL Editor. Safe to re-run.
-- No data changes.
-- ====================================================================

DO $$
BEGIN
  IF to_regclass('public.fee_payments') IS NOT NULL THEN
    DROP POLICY IF EXISTS "fee_payments_parent_guardian_read" ON public.fee_payments;
    CREATE POLICY "fee_payments_parent_guardian_read"
      ON public.fee_payments FOR SELECT
      TO authenticated
      USING (public.is_guardian_of_student(student_id::text));
  END IF;

  IF to_regclass('public.teacher_class_logs') IS NOT NULL THEN
    DROP POLICY IF EXISTS "teacher_class_logs_nazim_read" ON public.teacher_class_logs;
    CREATE POLICY "teacher_class_logs_nazim_read"
      ON public.teacher_class_logs FOR SELECT
      TO authenticated
      USING (public.get_auth_role() = 'nazim_e_taleemaat');
  END IF;

  IF to_regclass('public.class_enrollments') IS NOT NULL THEN
    DROP POLICY IF EXISTS "class_enrollments_parent_guardian_read" ON public.class_enrollments;
    CREATE POLICY "class_enrollments_parent_guardian_read"
      ON public.class_enrollments FOR SELECT
      TO authenticated
      USING (public.is_guardian_of_student(student_id::text));
  END IF;
END
$$;

SELECT tablename, policyname, cmd
FROM pg_policies
WHERE schemaname = 'public'
  AND policyname IN (
    'fee_payments_parent_guardian_read',
    'teacher_class_logs_nazim_read',
    'class_enrollments_parent_guardian_read'
  )
ORDER BY tablename, policyname;
