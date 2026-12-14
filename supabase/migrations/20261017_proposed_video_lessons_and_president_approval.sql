-- ====================================================================
-- JAMIYA HASSAN BIN SABIT (جامعہ حسّان بن ثابتؓ)
-- PHASE 3.8: PROPOSED BACKEND MIGRATION FOR VIDEO LESSONS & PRESIDENT APPROVAL
-- File: supabase/migrations/20261017_proposed_video_lessons_and_president_approval.sql
-- Status: PROPOSED FOR ISOLATED STAGING VERIFICATION (NON-EXECUTED ON PRODUCTION)
-- Constraint: DO NOT RUN DIRECTLY ON PRODUCTION DATABASE WITHOUT PRIOR USER APPROVAL
-- ====================================================================

-- ####################################################################
-- SECTION 1: VIDEO LESSONS TABLE DEFINITION
-- ####################################################################

CREATE TABLE IF NOT EXISTS public.video_lessons (
  id TEXT PRIMARY KEY,
  lesson_number INTEGER NOT NULL,
  order_index INTEGER NOT NULL DEFAULT 1,
  title TEXT NOT NULL,
  title_ur TEXT NOT NULL,
  description TEXT,
  description_ur TEXT,
  course_id TEXT NOT NULL REFERENCES public.courses(id) ON DELETE RESTRICT,
  level_id TEXT,
  subject_id TEXT,
  class_id TEXT NOT NULL REFERENCES public.classes(id) ON DELETE RESTRICT,
  assigned_teacher_id TEXT REFERENCES public.teachers(id) ON DELETE SET NULL,
  teacher_name TEXT,
  teacher_name_ur TEXT,
  video_url TEXT NOT NULL, -- Stored external URL, stream URL, or storage reference
  storage_path TEXT, -- Permanent storage object path in private 'course-recordings' bucket
  video_type TEXT NOT NULL DEFAULT 'direct_url' CHECK (video_type IN ('direct_url', 'youtube', 'vimeo', 'uploaded')),
  storage_type TEXT NOT NULL DEFAULT 'cloud' CHECK (storage_type IN ('cloud', 'external_authorized', 'youtube', 'vimeo', 'direct_url', 'local_storage')),
  duration_minutes INTEGER DEFAULT 30,
  duration_formatted TEXT DEFAULT '30:00',
  thumbnail_url TEXT,
  related_book_ids TEXT[] DEFAULT '{}',
  related_notes_title TEXT,
  related_notes_url TEXT,
  publication_status TEXT NOT NULL DEFAULT 'published' CHECK (publication_status IN ('draft', 'published', 'archived')),
  access_type TEXT NOT NULL DEFAULT 'restricted' CHECK (access_type IN ('free_in_full', 'free_trial', 'restricted')),
  preview_duration_seconds INTEGER DEFAULT 600,
  is_public_free BOOLEAN NOT NULL DEFAULT false,
  president_approved_free BOOLEAN NOT NULL DEFAULT false,
  president_approved_by TEXT,
  president_approved_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  created_by TEXT
);

ALTER TABLE public.video_lessons ADD COLUMN IF NOT EXISTS storage_path TEXT;

-- Indexing for high-performance class and access queries
CREATE INDEX IF NOT EXISTS idx_video_lessons_class_id ON public.video_lessons(class_id);
CREATE INDEX IF NOT EXISTS idx_video_lessons_course_id ON public.video_lessons(course_id);
CREATE INDEX IF NOT EXISTS idx_video_lessons_access ON public.video_lessons(access_type, president_approved_free, publication_status);

-- ####################################################################
-- SECTION 2: ROW LEVEL SECURITY (RLS) POLICIES
-- ####################################################################

ALTER TABLE public.video_lessons ENABLE ROW LEVEL SECURITY;

-- 2.1 Public & Unauthenticated Read Policy:
-- Unauthenticated users and general students can ONLY query lessons that are either:
-- (a) Explicitly approved as "free_in_full" by the President, OR
-- (b) Configured as "free_trial".
-- Restricted lessons are physically hidden from anonymous query results.
CREATE POLICY "video_lessons_select_public_free" ON public.video_lessons
FOR SELECT TO anon, authenticated
USING (
  publication_status = 'published'
  AND (
    (access_type = 'free_in_full' AND president_approved_free = true)
    OR (access_type = 'free_trial')
  )
);

-- 2.2 Enrolled Student Read Policy:
-- Students may view restricted lessons ONLY for the specific classes they are actively enrolled in.
CREATE POLICY "video_lessons_select_enrolled_student" ON public.video_lessons
FOR SELECT TO authenticated
USING (
  publication_status = 'published'
  AND (public.get_auth_profile_role() = 'student')
  AND EXISTS (
    SELECT 1 FROM public.class_enrollments ce
    JOIN public.students s ON ce.student_id = s.id
    WHERE ce.class_id = video_lessons.class_id
      AND s.profile_id = auth.uid()
  )
);

-- 2.3 Faculty / Assigned Teacher Read Policy:
-- Teachers can view all lessons for their assigned classes.
CREATE POLICY "video_lessons_select_assigned_teacher" ON public.video_lessons
FOR SELECT TO authenticated
USING (
  (public.get_auth_profile_role() IN ('teacher', 'alima'))
  AND EXISTS (
    SELECT 1 FROM public.classes c
    JOIN public.teachers t ON c.teacher_id::text = t.id::text
    WHERE c.id = video_lessons.class_id
      AND t.profile_id = auth.uid()
  )
);

-- 2.4 Executive / Academic Admin Full Read Policy:
-- President and Nazim-e-Taleemaat can inspect all lessons across all 8 courses.
CREATE POLICY "video_lessons_select_executive" ON public.video_lessons
FOR SELECT TO authenticated
USING (
  public.get_auth_profile_role() IN ('president', 'nazim_e_taleemaat')
);

-- 2.5 Faculty Insert Policy:
-- Teachers can only insert lessons for their own assigned classes, and CANNOT set "free_in_full".
CREATE POLICY "video_lessons_insert_teacher" ON public.video_lessons
FOR INSERT TO authenticated
WITH CHECK (
  (public.get_auth_profile_role() IN ('teacher', 'alima'))
  AND EXISTS (
    SELECT 1 FROM public.classes c
    JOIN public.teachers t ON c.teacher_id::text = t.id::text
    WHERE c.id = video_lessons.class_id
      AND t.profile_id = auth.uid()
  )
  AND access_type IN ('free_trial', 'restricted')
  AND president_approved_free = false
);

-- 2.6 President Management & Access Approval Policy:
-- Only authenticated users with verified role 'president' in public.profiles can:
-- (a) Set access_type = 'free_in_full'
-- (b) Set president_approved_free = true
-- (c) Revoke or modify any lesson's access permissions.
CREATE POLICY "video_lessons_president_all" ON public.video_lessons
FOR ALL TO authenticated
USING (
  public.get_auth_profile_role() = 'president'
)
WITH CHECK (
  public.get_auth_profile_role() = 'president'
);

-- ####################################################################
-- SECTION 3: SECURE RPC FOR RESTRICTED MEDIA STREAM RESOLUTION
-- ####################################################################

-- Instead of exposing raw permanent storage links directly in client queries,
-- clients invoke this server-authoritative function to resolve playable video streams.
CREATE OR REPLACE FUNCTION public.get_authorized_lesson_stream(p_lesson_id TEXT)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, auth
AS $$
DECLARE
  v_caller_uid UUID;
  v_caller_role public.app_role;
  v_lesson RECORD;
  v_is_enrolled BOOLEAN := false;
  v_is_assigned_teacher BOOLEAN := false;
BEGIN
  v_caller_uid := auth.uid();

  -- Lookup lesson
  SELECT * INTO v_lesson
  FROM public.video_lessons
  WHERE id = p_lesson_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'PGRST116: Lesson % not found', p_lesson_id;
  END IF;

  -- 1. If President has approved lesson as Fully Free: allow all callers (including unauthenticated)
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

  -- 2. If free trial without full approval: allow with preview restriction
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

  -- 3. Restricted Lesson: MUST authenticate
  IF v_caller_uid IS NULL THEN
    RAISE EXCEPTION '42501: Authentication required for restricted lesson' USING ERRCODE = '42501';
  END IF;

  SELECT role INTO v_caller_role
  FROM public.profiles
  WHERE id = v_caller_uid AND is_active = true;

  -- Executive clearance
  IF v_caller_role IN ('president', 'nazim_e_taleemaat') THEN
    RETURN jsonb_build_object(
      'allowed', true,
      'access_mode', 'executive_clearance',
      'video_url', v_lesson.video_url,
      'storage_path', v_lesson.storage_path,
      'storage_type', v_lesson.storage_type,
      'grant_reason', 'Institutional Leadership Clearance'
    );
  END IF;

  -- Faculty clearance
  IF v_caller_role IN ('teacher', 'alima') THEN
    SELECT EXISTS (
      SELECT 1 FROM public.classes c
      JOIN public.teachers t ON c.teacher_id::text = t.id::text
      WHERE c.id = v_lesson.class_id AND t.profile_id = v_caller_uid
    ) INTO v_is_assigned_teacher;

    IF v_is_assigned_teacher THEN
      RETURN jsonb_build_object(
        'allowed', true,
        'access_mode', 'assigned_faculty',
        'video_url', v_lesson.video_url,
        'storage_path', v_lesson.storage_path,
        'storage_type', v_lesson.storage_type,
        'grant_reason', 'Assigned Class Faculty'
      );
    END IF;
  END IF;

  -- Student enrollment clearance
  IF v_caller_role IN ('student', 'alima') THEN
    SELECT EXISTS (
      SELECT 1 FROM public.class_enrollments ce
      JOIN public.students s ON ce.student_id = s.id
      WHERE ce.class_id = v_lesson.class_id
        AND s.profile_id = v_caller_uid
        AND ce.status = 'active'
    ) INTO v_is_enrolled;

    IF v_is_enrolled THEN
      RETURN jsonb_build_object(
        'allowed', true,
        'access_mode', 'enrolled_student',
        'video_url', v_lesson.video_url,
        'storage_path', v_lesson.storage_path,
        'storage_type', v_lesson.storage_type,
        'grant_reason', 'Active Student Class Enrollment'
      );
    END IF;
  END IF;

  -- Denied
  RAISE EXCEPTION '42501: Access denied. Lesson is restricted to officially enrolled students.' USING ERRCODE = '42501';
END;
$$;

REVOKE ALL ON FUNCTION public.get_authorized_lesson_stream(TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_authorized_lesson_stream(TEXT) TO anon, authenticated;

-- ####################################################################
-- SECTION 4: PRIVATE STORAGE BUCKET FOR COURSE VIDEO RECORDINGS
-- Canonical Bucket: 'course-recordings' (private, signed URL access, 100 MB)
-- ####################################################################

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'course-recordings',
  'course-recordings',
  false,
  104857600,
  ARRAY['video/mp4', 'video/webm', 'video/ogg', 'video/quicktime']
)
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

DROP POLICY IF EXISTS "course_recordings_authorized_read" ON storage.objects;
DROP POLICY IF EXISTS "course_recordings_faculty_write" ON storage.objects;
DROP POLICY IF EXISTS "course_recordings_president_delete" ON storage.objects;

CREATE POLICY "course_recordings_authorized_read"
  ON storage.objects FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'course-recordings'
    AND (
      public.get_auth_profile_role() IN ('president', 'nazim_e_taleemaat', 'teacher', 'alima')
      OR EXISTS (
        SELECT 1
        FROM public.video_lessons vl
        WHERE vl.storage_path = name
          AND vl.publication_status = 'published'
          AND (
            (vl.access_type = 'free_in_full' AND vl.president_approved_free = true)
            OR vl.access_type = 'free_trial'
            OR EXISTS (
              SELECT 1
              FROM public.class_enrollments ce
              JOIN public.students s ON ce.student_id = s.id
              WHERE ce.class_id = vl.class_id
                AND s.profile_id = auth.uid()
                AND ce.status = 'active'
            )
          )
      )
    )
  );

CREATE POLICY "course_recordings_faculty_write"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'course-recordings'
    AND (storage.foldername(name))[1] = 'lessons'
    AND public.get_auth_profile_role() IN ('president', 'nazim_e_taleemaat', 'teacher', 'alima')
  );

CREATE POLICY "course_recordings_president_delete"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'course-recordings'
    AND public.get_auth_profile_role() IN ('president', 'nazim_e_taleemaat')
  );
