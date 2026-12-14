-- ====================================================================
-- JAMIA HASSAN BIN SABIT (جامعہ حسّان بن ثابتؓ)
-- PROPOSED BACKEND MIGRATION: ATTENDANCE & GUARDIAN NOTIFICATION ENHANCEMENTS
-- ====================================================================
-- STATUS: PROPOSED FOR REVIEW ONLY
-- NOTE: DO NOT EXECUTE DIRECTLY ON PRODUCTION OR STAGING WITHOUT FORMAL APPROVAL.
--
-- This migration script addresses the two core backend gaps identified during
-- the institutional audit:
-- 1. Establishes public.student_guardians to enable verified Parent RLS read access.
-- 2. Establishes public.attendance_notifications for permanent database logging
--    of all parent WhatsApp and SMS communication feeds.
-- ====================================================================

-- --------------------------------------------------------------------
-- 1. STUDENT GUARDIANS TABLE (Parent-to-Student Relationship Registry)
-- --------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.student_guardians (
  id TEXT PRIMARY KEY,
  student_id TEXT NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  guardian_profile_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  guardian_name TEXT NOT NULL,
  guardian_phone TEXT NOT NULL,
  guardian_email TEXT,
  guardian_relation TEXT NOT NULL DEFAULT 'Father',
  is_verified BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  UNIQUE(student_id, guardian_phone)
);

CREATE INDEX IF NOT EXISTS idx_student_guardians_student_id ON public.student_guardians(student_id);
CREATE INDEX IF NOT EXISTS idx_student_guardians_profile_id ON public.student_guardians(guardian_profile_id);

ALTER TABLE public.student_guardians ENABLE ROW LEVEL SECURITY;

-- Permissions:
GRANT SELECT, INSERT, UPDATE, DELETE ON public.student_guardians TO authenticated;
GRANT SELECT ON public.student_guardians TO anon;

-- Policy 1: Administration & Faculty Oversight
CREATE POLICY "student_guardians_admin_faculty" ON public.student_guardians
FOR ALL TO authenticated
USING (
  public.get_auth_role() IN ('president', 'nazim_e_taleemaat', 'teacher', 'alima')
)
WITH CHECK (
  public.get_auth_role() IN ('president', 'nazim_e_taleemaat')
);

-- Policy 2: Parent can view their own ward's link
CREATE POLICY "student_guardians_parent_view_own" ON public.student_guardians
FOR SELECT TO authenticated
USING (
  guardian_profile_id = auth.uid()
);

-- Helper function: verify if authenticated user is verified guardian of student
CREATE OR REPLACE FUNCTION public.is_guardian_of_student(p_student_id TEXT)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.student_guardians sg
    WHERE sg.student_id = p_student_id
      AND sg.guardian_profile_id = auth.uid()
      AND sg.is_verified = true
  );
$$;

-- Update attendance_records RLS to permit verified parents:
-- (Proposed addition to attendance_select_own policy)
/*
CREATE POLICY "attendance_select_parent_guardian" ON public.attendance_records
FOR SELECT TO authenticated
USING (
  public.is_guardian_of_student(student_id)
);
*/

-- --------------------------------------------------------------------
-- 2. ATTENDANCE NOTIFICATIONS TABLE (Permanent Communication Log)
-- --------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.attendance_notifications (
  id TEXT PRIMARY KEY,
  attendance_id TEXT REFERENCES public.attendance_records(id) ON DELETE CASCADE,
  class_id TEXT NOT NULL REFERENCES public.classes(id) ON DELETE CASCADE,
  student_id TEXT NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  session_date DATE NOT NULL,
  class_mode TEXT NOT NULL CHECK (class_mode IN ('online', 'offline')),
  recipient_phone TEXT,
  recipient_email TEXT,
  delivery_status TEXT NOT NULL CHECK (delivery_status IN ('sent', 'simulated', 'no_verified_contact', 'failed')),
  message_body TEXT NOT NULL,
  is_correction BOOLEAN NOT NULL DEFAULT false,
  sent_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_attendance_notifs_class_date ON public.attendance_notifications(class_id, session_date);
CREATE INDEX IF NOT EXISTS idx_attendance_notifs_student ON public.attendance_notifications(student_id);

ALTER TABLE public.attendance_notifications ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT ON public.attendance_notifications TO authenticated;

-- Policy: Administration and Teachers can view notification audit feeds
CREATE POLICY "attendance_notifications_administrative" ON public.attendance_notifications
FOR SELECT TO authenticated
USING (
  public.get_auth_role() IN ('president', 'nazim_e_taleemaat', 'teacher', 'alima')
);

CREATE POLICY "attendance_notifications_insert_authorized" ON public.attendance_notifications
FOR INSERT TO authenticated
WITH CHECK (
  public.get_auth_role() IN ('president', 'nazim_e_taleemaat', 'teacher', 'alima')
);

-- Policy: Parent can read notifications sent for their child
CREATE POLICY "attendance_notifications_parent_read" ON public.attendance_notifications
FOR SELECT TO authenticated
USING (
  public.is_guardian_of_student(student_id)
);
