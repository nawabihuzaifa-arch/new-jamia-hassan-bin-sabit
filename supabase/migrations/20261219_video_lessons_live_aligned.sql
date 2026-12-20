-- ====================================================================
-- JAMIA HASSAN BIN SABIT
-- VIDEO LESSONS — LIVE-ALIGNED MIGRATION
-- File: supabase/migrations/20261219_video_lessons_live_aligned.sql
-- Depends on: public.profiles, public.has_active_role(text[]),
--             public.is_teacher_assigned_to_class(text),
--             public.students, public.class_enrollments
-- Safety: creates one table + one helper + policies.
--         course_id / class_id / assigned_teacher_id are plain TEXT (no FK)
--         so demo/default ids never fail with FK errors.
-- Run as `postgres` in Supabase SQL Editor.
-- ====================================================================

DO $$
BEGIN
  IF to_regclass('public.profiles') IS NULL OR to_regclass('public.students') IS NULL THEN
    RAISE EXCEPTION 'Pre-flight failed: profiles/students table missing.';
  END IF;
  IF to_regprocedure('public.has_active_role(text[])') IS NULL THEN
    RAISE EXCEPTION 'Pre-flight failed: public.has_active_role(text[]) is missing.';
  END IF;
END
$$;

-- Non-recursive helper: is the caller an enrolled student of this class?
-- NOTE: live already has this function with parameter name target_class_id.
-- Postgres cannot rename an input parameter with CREATE OR REPLACE, so we keep
-- the live parameter name.
CREATE OR REPLACE FUNCTION public.is_student_enrolled_in_class(target_class_id TEXT)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, public, auth
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.class_enrollments ce
    JOIN public.students s ON s.id = ce.student_id
    WHERE ce.class_id = target_class_id
      AND s.profile_id = auth.uid()
  );
$$;

REVOKE ALL ON FUNCTION public.is_student_enrolled_in_class(TEXT) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.is_student_enrolled_in_class(TEXT) FROM anon;
GRANT EXECUTE ON FUNCTION public.is_student_enrolled_in_class(TEXT) TO authenticated;

CREATE TABLE IF NOT EXISTS public.video_lessons (
  id TEXT PRIMARY KEY,
  lesson_number INTEGER NOT NULL DEFAULT 1,
  order_index INTEGER NOT NULL DEFAULT 1,
  title TEXT NOT NULL DEFAULT '',
  title_hi TEXT,
  title_ur TEXT NOT NULL DEFAULT '',
  description TEXT,
  description_hi TEXT,
  description_ur TEXT,
  course_id TEXT NOT NULL DEFAULT 'diniyat',
  level_id TEXT,
  subject_id TEXT,
  class_id TEXT NOT NULL DEFAULT '',
  assigned_teacher_id TEXT,
  teacher_name TEXT,
  teacher_name_hi TEXT,
  teacher_name_ur TEXT,
  video_url TEXT NOT NULL DEFAULT '',
  storage_path TEXT,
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
  updated_at TIMESTAMPTZ,
  created_by TEXT
);

CREATE INDEX IF NOT EXISTS idx_video_lessons_class_id ON public.video_lessons (class_id);
CREATE INDEX IF NOT EXISTS idx_video_lessons_course_id ON public.video_lessons (course_id);
CREATE INDEX IF NOT EXISTS idx_video_lessons_access ON public.video_lessons (access_type, president_approved_free, publication_status);

REVOKE ALL ON TABLE public.video_lessons FROM PUBLIC;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.video_lessons TO authenticated;
GRANT SELECT ON TABLE public.video_lessons TO anon;

ALTER TABLE public.video_lessons ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "video_lessons_public_free_read" ON public.video_lessons;
DROP POLICY IF EXISTS "video_lessons_staff_read" ON public.video_lessons;
DROP POLICY IF EXISTS "video_lessons_student_enrolled_read" ON public.video_lessons;
DROP POLICY IF EXISTS "video_lessons_staff_insert" ON public.video_lessons;
DROP POLICY IF EXISTS "video_lessons_staff_update" ON public.video_lessons;
DROP POLICY IF EXISTS "video_lessons_staff_delete" ON public.video_lessons;

-- Public free lessons (anon + authenticated)
CREATE POLICY "video_lessons_public_free_read"
  ON public.video_lessons FOR SELECT
  TO anon, authenticated
  USING (
    publication_status = 'published'
    AND (
      (access_type = 'free_in_full' AND president_approved_free = true)
      OR access_type = 'free_trial'
    )
  );

-- Staff read all lessons
CREATE POLICY "video_lessons_staff_read"
  ON public.video_lessons FOR SELECT
  TO authenticated
  USING (
    public.has_active_role(ARRAY['president', 'nazim', 'nazim_e_taleemaat', 'teacher', 'alima'])
  );

-- Enrolled students read published lessons for their own classes
CREATE POLICY "video_lessons_student_enrolled_read"
  ON public.video_lessons FOR SELECT
  TO authenticated
  USING (
    publication_status = 'published'
    AND public.is_student_enrolled_in_class(class_id)
  );

-- Staff insert. Only President may enable Fully Free access.
CREATE POLICY "video_lessons_staff_insert"
  ON public.video_lessons FOR INSERT
  TO authenticated
  WITH CHECK (
    public.has_active_role(ARRAY['president', 'nazim_e_taleemaat'])
    OR (
      public.has_active_role(ARRAY['teacher', 'alima'])
      AND public.is_teacher_assigned_to_class(class_id)
      AND access_type IN ('free_trial', 'restricted')
      AND is_public_free = false
      AND president_approved_free = false
    )
  );

-- Staff update. Only President may enable Fully Free access.
CREATE POLICY "video_lessons_staff_update"
  ON public.video_lessons FOR UPDATE
  TO authenticated
  USING (
    public.has_active_role(ARRAY['president', 'nazim_e_taleemaat'])
    OR (
      public.has_active_role(ARRAY['teacher', 'alima'])
      AND public.is_teacher_assigned_to_class(class_id)
    )
  )
  WITH CHECK (
    public.has_active_role(ARRAY['president', 'nazim_e_taleemaat'])
    OR (
      public.has_active_role(ARRAY['teacher', 'alima'])
      AND public.is_teacher_assigned_to_class(class_id)
      AND access_type IN ('free_trial', 'restricted')
      AND is_public_free = false
      AND president_approved_free = false
    )
  );

-- Staff delete
CREATE POLICY "video_lessons_staff_delete"
  ON public.video_lessons FOR DELETE
  TO authenticated
  USING (
    public.has_active_role(ARRAY['president', 'nazim_e_taleemaat'])
    OR (
      public.has_active_role(ARRAY['teacher', 'alima'])
      AND public.is_teacher_assigned_to_class(class_id)
    )
  );

-- Post-run verification
SELECT to_regclass('public.video_lessons') AS video_lessons_table,
       (SELECT count(*) FROM pg_policies WHERE schemaname = 'public' AND tablename = 'video_lessons') AS policy_count;
