-- ====================================================================
-- JAMIA HASSAN BIN SABIT
-- STORAGE: course-recordings student/faculty access — LIVE-ALIGNED
-- Depends on: public.video_lessons, public.has_active_role(text[]),
--             public.is_teacher_assigned_to_class(text),
--             public.is_student_enrolled_in_class(text), storage.objects
-- Notes: replaces the staff-only read policy with one that also lets
--        enrolled students / assigned teachers get signed URLs for
--        published lessons they are allowed to stream. Staff keep full
--        read/insert/update; delete stays admin-only.
-- Run as `postgres` in Supabase SQL Editor.
-- ====================================================================

DO $$
BEGIN
  IF to_regclass('public.video_lessons') IS NULL THEN
    RAISE EXCEPTION 'Pre-flight failed: public.video_lessons is missing.';
  END IF;
  IF to_regprocedure('public.has_active_role(text[])') IS NULL THEN
    RAISE EXCEPTION 'Pre-flight failed: public.has_active_role(text[]) is missing.';
  END IF;
END
$$;

-- Can the current caller stream the recording stored at this object path?
CREATE OR REPLACE FUNCTION public.can_access_lesson_recording(p_storage_path TEXT)
RETURNS BOOLEAN
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, public, auth
AS $$
DECLARE
  v_lesson public.video_lessons%ROWTYPE;
BEGIN
  IF p_storage_path IS NULL OR btrim(p_storage_path) = '' THEN
    RETURN false;
  END IF;

  SELECT * INTO v_lesson
  FROM public.video_lessons
  WHERE publication_status = 'published'
    AND (
      storage_path = p_storage_path
      OR video_url = p_storage_path
    )
  ORDER BY created_at DESC
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN false;
  END IF;

  IF (v_lesson.access_type = 'free_in_full' AND v_lesson.president_approved_free = true)
     OR v_lesson.access_type = 'free_trial' THEN
    RETURN true;
  END IF;

  IF public.has_active_role(ARRAY['president', 'nazim', 'nazim_e_taleemaat']) THEN
    RETURN true;
  END IF;

  IF public.has_active_role(ARRAY['teacher', 'alima'])
     AND public.is_teacher_assigned_to_class(v_lesson.class_id) THEN
    RETURN true;
  END IF;

  IF public.has_active_role(ARRAY['student', 'alima'])
     AND public.is_student_enrolled_in_class(v_lesson.class_id) THEN
    RETURN true;
  END IF;

  RETURN false;
END;
$$;

REVOKE ALL ON FUNCTION public.can_access_lesson_recording(TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.can_access_lesson_recording(TEXT) TO anon, authenticated;

DROP POLICY IF EXISTS "course_recordings_staff_read" ON storage.objects;
DROP POLICY IF EXISTS "course_recordings_authorized_read" ON storage.objects;

CREATE POLICY "course_recordings_authorized_read"
  ON storage.objects FOR SELECT
  TO anon, authenticated
  USING (
    bucket_id = 'course-recordings'
    AND public.can_access_lesson_recording(name)
  );

SELECT 'policy' AS kind,
       policyname || ' [' || cmd || ']' AS item
FROM pg_policies
WHERE schemaname = 'storage'
  AND tablename = 'objects'
  AND policyname LIKE 'course_recordings_%'
UNION ALL
SELECT 'function', 'can_access_lesson_recording(text)'
WHERE to_regprocedure('public.can_access_lesson_recording(text)') IS NOT NULL
ORDER BY kind, item;
