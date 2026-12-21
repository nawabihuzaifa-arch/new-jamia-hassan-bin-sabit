-- ====================================================================
-- JAMIA HASSAN BIN SABIT
-- CLEANUP DEMO TEACHERS, CLASSES, NOTICES — LIVE-ALIGNED
-- Run as `postgres` in Supabase SQL Editor. Safe to re-run.
--
-- KEEP (linked to the 7 live accounts):
--   * Teachers linked to a live account (profile_id IS NOT NULL)
--   * Teachers who teach a class kept below (so no class is left broken)
--   * Classes where Muhammad Zaid / Fatima Zohra are enrolled
--   * teacher_class_logs of kept classes
--
-- DELETE:
--   * Demo teachers not linked to any account and not teaching a kept class
--   * Demo classes without kept-account enrollments and without a kept teacher
--   * teacher_class_logs of deleted classes/teachers
--   * All demo notices (live has only the 6 seeded demo notices)
--
-- NOT TOUCHED: accounts, students, enrollments of kept classes, fee data,
-- official courses, assignments, library books, exam results, attendance.
-- ====================================================================

BEGIN;

-- 1. Keep sets, derived from live links (no manual IDs needed).
CREATE TEMP TABLE _keep_users (id UUID PRIMARY KEY) ON COMMIT DROP;
INSERT INTO _keep_users (id)
SELECT id FROM public.profiles;

CREATE TEMP TABLE _keep_classes ON COMMIT DROP AS
SELECT DISTINCT c.id
FROM public.classes c
LEFT JOIN public.class_enrollments ce ON ce.class_id = c.id
LEFT JOIN public.students s ON s.id = ce.student_id
LEFT JOIN public.teachers t ON t.id = c.teacher_id
WHERE t.profile_id IS NOT NULL
   OR (s.profile_id IS NOT NULL AND s.profile_id IN (SELECT id FROM _keep_users));

CREATE TEMP TABLE _keep_teachers ON COMMIT DROP AS
SELECT DISTINCT t.id
FROM public.teachers t
LEFT JOIN public.classes c ON c.teacher_id = t.id
WHERE t.profile_id IS NOT NULL
   OR c.id IN (SELECT id FROM _keep_classes);

-- 2. Pre-flight: must never leave a kept class without its teacher.
DO $$
DECLARE
  v_bad INTEGER;
BEGIN
  SELECT count(*) INTO v_bad
  FROM public.classes c
  WHERE c.id IN (SELECT id FROM _keep_classes)
    AND c.teacher_id IS NOT NULL
    AND c.teacher_id NOT IN (SELECT id FROM _keep_teachers);
  IF v_bad > 0 THEN
    RAISE EXCEPTION 'Pre-flight failed: % kept class(es) would lose their teacher. Cleanup aborted.', v_bad;
  END IF;
END
$$;

DO $$
DECLARE
  n_teachers INTEGER;
  n_classes INTEGER;
  n_logs INTEGER;
  n_notices INTEGER;
BEGIN
  SELECT count(*) INTO n_teachers FROM public.teachers WHERE id NOT IN (SELECT id FROM _keep_teachers);
  SELECT count(*) INTO n_classes FROM public.classes WHERE id NOT IN (SELECT id FROM _keep_classes);
  SELECT count(*) INTO n_logs FROM public.teacher_class_logs
    WHERE class_id NOT IN (SELECT id FROM _keep_classes)
       OR teacher_id NOT IN (SELECT id FROM _keep_teachers);
  SELECT count(*) INTO n_notices FROM public.notices;
  RAISE NOTICE 'Delete plan: teachers=%, classes=%, class_logs=%, notices=%',
    n_teachers, n_classes, n_logs, n_notices;
END
$$;

-- 3. Delete children first.
DELETE FROM public.teacher_class_logs
WHERE class_id NOT IN (SELECT id FROM _keep_classes)
   OR teacher_id NOT IN (SELECT id FROM _keep_teachers);

DELETE FROM public.classes
WHERE id NOT IN (SELECT id FROM _keep_classes);

DELETE FROM public.teachers
WHERE id NOT IN (SELECT id FROM _keep_teachers);

DELETE FROM public.notices;

-- 4. Final state report (read-only).
SELECT id, name, profile_id FROM public.teachers ORDER BY name;
SELECT id, course_id, teacher_name FROM public.classes ORDER BY id;
SELECT count(*) AS notices_left FROM public.notices;
SELECT
  (SELECT count(*) FROM public.profiles) AS profiles_left,
  (SELECT count(*) FROM public.students) AS students_left,
  (SELECT count(*) FROM public.class_enrollments) AS enrollments_left,
  (SELECT count(*) FROM public.courses) AS courses_untouched,
  (SELECT count(*) FROM public.teacher_class_logs) AS class_logs_left;

COMMIT;
