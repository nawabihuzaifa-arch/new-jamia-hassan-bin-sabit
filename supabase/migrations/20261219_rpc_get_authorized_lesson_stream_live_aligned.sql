-- ====================================================================
-- JAMIA HASSAN BIN SABIT
-- RPC: get_authorized_lesson_stream — LIVE-ALIGNED
-- Depends on: public.video_lessons, public.profiles, public.classes,
--             public.teachers, public.class_enrollments, public.students,
--             public.has_active_role(text[])
-- Live notes: roles are lowercase text; class_enrollments has NO status
--             column; helper is_student_enrolled_in_class(target_class_id)
--             exists on live. Only published lessons are streamable.
-- Run as `postgres` in Supabase SQL Editor.
-- ====================================================================

DO $$
BEGIN
  IF to_regclass('public.video_lessons') IS NULL THEN
    RAISE EXCEPTION 'Pre-flight failed: public.video_lessons is missing.';
  END IF;
  IF to_regclass('public.class_enrollments') IS NULL THEN
    RAISE EXCEPTION 'Pre-flight failed: public.class_enrollments is missing.';
  END IF;
  IF to_regprocedure('public.has_active_role(text[])') IS NULL THEN
    RAISE EXCEPTION 'Pre-flight failed: public.has_active_role(text[]) is missing.';
  END IF;
END
$$;

CREATE OR REPLACE FUNCTION public.get_authorized_lesson_stream(p_lesson_id TEXT)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, auth
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_lesson public.video_lessons%ROWTYPE;
BEGIN
  SELECT * INTO v_lesson
  FROM public.video_lessons
  WHERE id = p_lesson_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'PGRST116: Lesson % not found', p_lesson_id USING ERRCODE = 'P0002';
  END IF;

  IF v_lesson.publication_status <> 'published'
     AND NOT public.has_active_role(ARRAY['president', 'nazim', 'nazim_e_taleemaat'])
     AND NOT (
       public.has_active_role(ARRAY['teacher', 'alima'])
       AND public.is_teacher_assigned_to_class(v_lesson.class_id)
     ) THEN
    RAISE EXCEPTION '42501: Lesson is not published.' USING ERRCODE = '42501';
  END IF;

  -- President-approved fully free lesson: open to everyone, including anon
  IF v_lesson.access_type = 'free_in_full' AND v_lesson.president_approved_free = true THEN
    RETURN jsonb_build_object(
      'allowed', true,
      'access_mode', 'fully_free',
      'video_url', v_lesson.video_url,
      'storage_path', v_lesson.storage_path,
      'storage_type', v_lesson.storage_type,
      'grant_reason', 'Presidential Waqf Public Authorization'
    );
  END IF;

  -- Free trial preview
  IF v_lesson.access_type = 'free_trial' THEN
    RETURN jsonb_build_object(
      'allowed', true,
      'access_mode', 'free_trial',
      'video_url', v_lesson.video_url,
      'storage_path', v_lesson.storage_path,
      'storage_type', v_lesson.storage_type,
      'preview_duration_seconds', COALESCE(v_lesson.preview_duration_seconds, 600),
      'grant_reason', 'Configured Free Trial Preview'
    );
  END IF;

  -- Restricted: must be signed in
  IF v_uid IS NULL THEN
    RAISE EXCEPTION '42501: Authentication required for restricted lesson' USING ERRCODE = '42501';
  END IF;

  -- Executive clearance
  IF public.has_active_role(ARRAY['president', 'nazim', 'nazim_e_taleemaat']) THEN
    RETURN jsonb_build_object(
      'allowed', true,
      'access_mode', 'executive_clearance',
      'video_url', v_lesson.video_url,
      'storage_path', v_lesson.storage_path,
      'storage_type', v_lesson.storage_type,
      'grant_reason', 'Institutional Leadership Clearance'
    );
  END IF;

  -- Assigned faculty clearance
  IF public.has_active_role(ARRAY['teacher', 'alima'])
     AND public.is_teacher_assigned_to_class(v_lesson.class_id) THEN
    RETURN jsonb_build_object(
      'allowed', true,
      'access_mode', 'assigned_faculty',
      'video_url', v_lesson.video_url,
      'storage_path', v_lesson.storage_path,
      'storage_type', v_lesson.storage_type,
      'grant_reason', 'Assigned Class Faculty'
    );
  END IF;

  -- Enrolled student clearance (live class_enrollments has no status column)
  IF public.has_active_role(ARRAY['student', 'alima'])
     AND public.is_student_enrolled_in_class(v_lesson.class_id) THEN
    RETURN jsonb_build_object(
      'allowed', true,
      'access_mode', 'enrolled_student',
      'video_url', v_lesson.video_url,
      'storage_path', v_lesson.storage_path,
      'storage_type', v_lesson.storage_type,
      'grant_reason', 'Active Student Class Enrollment'
    );
  END IF;

  RAISE EXCEPTION '42501: Access denied. Lesson is restricted to officially enrolled students.' USING ERRCODE = '42501';
END;
$$;

REVOKE ALL ON FUNCTION public.get_authorized_lesson_stream(TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_authorized_lesson_stream(TEXT) TO anon, authenticated;

SELECT to_regprocedure('public.get_authorized_lesson_stream(text)') AS get_authorized_lesson_stream_fn;
