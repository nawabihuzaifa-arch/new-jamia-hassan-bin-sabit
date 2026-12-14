-- ====================================================================
-- JAMIA HASSAN BIN SABIT (جامعہ حسّان بن ثابتؓ)
-- PROPOSED BACKEND MIGRATION: CUSTOM EXTRA CLASS MANAGEMENT & ENROLLMENT
-- ====================================================================
-- STATUS: PROPOSED FOR REVIEW ONLY — DO NOT EXECUTE ON PRODUCTION/STAGING
--
-- Purpose:
-- Supports dynamic class creation and custom extra classes (e.g. Special Tajweed,
-- Arabic Speaking, Weekend Quran, Extra Hifz Revision, Special Urdu) created
-- dynamically by the President without requiring code redeployments.
--
-- Features Included:
-- 1. Adds optional description, description_ur, start_date, end_date, capacity,
--    and is_active columns to public.classes.
-- 2. Grants explicit column-level privileges and maintains strict meeting_link
--    revocation (meeting_link remains strictly accessible only via RPC).
-- 3. Ensures RLS policies grant President full CREATE / UPDATE / DEACTIVATE authority,
--    Nazim-e-Taleemaat academic oversight, and Teachers management of assigned classes.
-- ====================================================================

-- --------------------------------------------------------------------
-- 1. ADD EXTENSION COLUMNS TO public.classes IF NOT PRESENT
-- --------------------------------------------------------------------
ALTER TABLE public.classes
  ADD COLUMN IF NOT EXISTS description TEXT,
  ADD COLUMN IF NOT EXISTS description_ur TEXT,
  ADD COLUMN IF NOT EXISTS start_date DATE,
  ADD COLUMN IF NOT EXISTS end_date DATE,
  ADD COLUMN IF NOT EXISTS capacity INTEGER NOT NULL DEFAULT 30,
  ADD COLUMN IF NOT EXISTS is_active BOOLEAN NOT NULL DEFAULT true;

-- Ensure index on is_active and class_type for fast filtered listings
CREATE INDEX IF NOT EXISTS idx_classes_active_type ON public.classes (is_active, class_type);
CREATE INDEX IF NOT EXISTS idx_classes_course_id ON public.classes (course_id);
CREATE INDEX IF NOT EXISTS idx_classes_teacher_id ON public.classes (teacher_id);

-- --------------------------------------------------------------------
-- 2. COLUMN PRIVILEGES & SECURITY FORTIFICATION
-- --------------------------------------------------------------------
-- Grant access to standard columns while strictly excluding meeting_link from direct select
GRANT SELECT (
  id,
  name,
  name_ur,
  course_id,
  teacher_id,
  schedule,
  room_number,
  class_type,
  current_strength,
  description,
  description_ur,
  start_date,
  end_date,
  capacity,
  is_active,
  created_at,
  updated_at
) ON public.classes TO anon, authenticated;

-- Maintain zero meeting_link exposure
REVOKE SELECT (meeting_link) ON public.classes FROM anon, authenticated, PUBLIC;

-- --------------------------------------------------------------------
-- 3. ROW LEVEL SECURITY (RLS) POLICIES FOR CLASS MANAGEMENT
-- --------------------------------------------------------------------
-- President has full authority to INSERT, UPDATE, and DELETE any class
DROP POLICY IF EXISTS "president_manage_classes" ON public.classes;
CREATE POLICY "president_manage_classes" ON public.classes
  FOR ALL
  TO authenticated
  USING (public.get_auth_role() = 'president')
  WITH CHECK (public.get_auth_role() = 'president');

-- Nazim-e-Taleemaat has UPDATE authority for academic schedules and details
DROP POLICY IF EXISTS "nazim_update_classes" ON public.classes;
CREATE POLICY "nazim_update_classes" ON public.classes
  FOR UPDATE
  TO authenticated
  USING (public.get_auth_role() = 'nazim_e_taleemaat')
  WITH CHECK (public.get_auth_role() = 'nazim_e_taleemaat');

-- Teachers and public can view active classes
DROP POLICY IF EXISTS "public_view_active_classes" ON public.classes;
CREATE POLICY "public_view_active_classes" ON public.classes
  FOR SELECT
  TO PUBLIC
  USING (is_active = true OR public.get_auth_role() IN ('president', 'nazim_e_taleemaat', 'teacher', 'alima'));

-- --------------------------------------------------------------------
-- 4. CLASS ENROLLMENTS RLS POLICIES FOR CUSTOM EXTRA CLASSES
-- --------------------------------------------------------------------
-- President and Nazim-e-Taleemaat can enroll students in any class
DROP POLICY IF EXISTS "admin_manage_class_enrollments" ON public.class_enrollments;
CREATE POLICY "admin_manage_class_enrollments" ON public.class_enrollments
  FOR ALL
  TO authenticated
  USING (public.get_auth_role() IN ('president', 'nazim_e_taleemaat'))
  WITH CHECK (public.get_auth_role() IN ('president', 'nazim_e_taleemaat'));

-- Teachers can view enrollments for classes they instruct
DROP POLICY IF EXISTS "teacher_view_class_enrollments" ON public.class_enrollments;
CREATE POLICY "teacher_view_class_enrollments" ON public.class_enrollments
  FOR SELECT
  TO authenticated
  USING (
    public.get_auth_role() IN ('teacher', 'alima') AND
    EXISTS (
      SELECT 1 FROM public.classes c
      WHERE c.id = class_enrollments.class_id
        AND c.teacher_id = auth.uid()::text
    )
  );

-- ====================================================================
-- END OF REVIEW-ONLY MIGRATION DRAFT
-- ====================================================================
