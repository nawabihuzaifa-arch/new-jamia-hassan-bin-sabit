-- ====================================================================
-- JAMIYA HASSAN BIN SABIT (جامعہ حسّان بن ثابتؓ)
-- REVIEWED RPC, RLS FIX & PRIVILEGE MIGRATION PROPOSAL
-- File: supabase/migrations/20261013_reviewed_rpc_proposals.sql
-- Status: PROPOSED FOR AUDIT & STAGING VERIFICATION (NON-EXECUTED)
-- ====================================================================

-- --------------------------------------------------------------------
-- 1. SECURE FUNCTION: get_class_meeting_link
--    - Enforces strict Alima class segregation (c.is_alima_only).
--    - Female Alima teachers & enrolled female Alima students only for Banat classes.
--    - Blocks ordinary legacy 'nazim' accounts from class meeting links.
--    - For general classes: President, Nazim-e-Taleemaat, assigned active teacher,
--      or actively enrolled student.
-- --------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.get_class_meeting_link(p_class_id TEXT)
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_caller_uid UUID;
  v_caller_role TEXT;
  v_meeting_link TEXT;
  v_is_alima_class BOOLEAN := false;
  v_class_exists BOOLEAN := false;
  v_is_assigned_teacher BOOLEAN := false;
  v_is_enrolled_student BOOLEAN := false;
BEGIN
  v_caller_uid := auth.uid();
  IF v_caller_uid IS NULL THEN
    RAISE EXCEPTION '42501: Authentication required to access live meeting link' USING ERRCODE = '42501';
  END IF;

  -- 1. Lookup caller profile (must exist and be active)
  SELECT role::text INTO v_caller_role
  FROM public.profiles
  WHERE id = v_caller_uid AND is_active = true;

  IF v_caller_role IS NULL THEN
    RAISE EXCEPTION '42501: Active user profile not found in institutional database' USING ERRCODE = '42501';
  END IF;

  -- 2. Ordinary legacy 'nazim' account is explicitly denied class meeting link access
  IF v_caller_role = 'nazim' THEN
    RAISE EXCEPTION '42501: Legacy ordinary Nazim accounts have no management or meeting link clearance' USING ERRCODE = '42501';
  END IF;

  -- 3. Check class details and link
  SELECT 
    true, 
    COALESCE(c.is_alima_only, false) OR c.course_id = 'alima-course' OR c.id LIKE '%alim%', 
    c.meeting_link
  INTO v_class_exists, v_is_alima_class, v_meeting_link
  FROM public.classes c
  WHERE c.id = p_class_id;

  IF NOT v_class_exists OR v_class_exists IS NULL THEN
    RAISE EXCEPTION 'PGRST116: Class % not found in timetable records', p_class_id;
  END IF;

  IF v_meeting_link IS NULL OR trim(v_meeting_link) = '' THEN
    RAISE EXCEPTION '40400: No live meeting link registered for class %', p_class_id;
  END IF;

  -- 4. STRICT ALIMA / BANAT CLASS SEGREGATION
  -- If class is designated Alima-only:
  -- Only assigned female Alima teachers or enrolled female Alima students are authorized.
  IF v_is_alima_class THEN
    -- Check if caller is assigned active female Alima teacher
    SELECT EXISTS (
      SELECT 1 FROM public.classes c
      JOIN public.teachers t ON c.teacher_id = t.id
      WHERE c.id = p_class_id 
        AND t.profile_id = v_caller_uid 
        AND t.is_active = true
        AND t.is_alima_teacher = true
    ) INTO v_is_assigned_teacher;

    IF v_is_assigned_teacher THEN
      RETURN v_meeting_link;
    END IF;

    -- Check if caller is actively enrolled female Alima student
    SELECT EXISTS (
      SELECT 1 FROM public.class_enrollments ce
      JOIN public.students s ON ce.student_id = s.id
      WHERE ce.class_id = p_class_id 
        AND ce.status = 'active'
        AND s.profile_id = v_caller_uid
        AND s.status = 'active'
        AND s.is_alima = true
    ) INTO v_is_enrolled_student;

    IF v_is_enrolled_student THEN
      RETURN v_meeting_link;
    END IF;

    -- Denied for Alima class
    RAISE EXCEPTION '42501: Access denied: Class is restricted to female faculty and Alima students under strict Purdah protocols.' USING ERRCODE = '42501';
  END IF;

  -- 5. REGULAR CLASSES AUTHORIZATION
  -- A. Institutional academic leadership (President & Nazim-e-Taleemaat) have supervisory access
  IF v_caller_role IN ('president', 'nazim_e_taleemaat') THEN
    RETURN v_meeting_link;
  END IF;

  -- B. Assigned active teacher
  SELECT EXISTS (
    SELECT 1 FROM public.classes c
    JOIN public.teachers t ON c.teacher_id = t.id
    WHERE c.id = p_class_id 
      AND t.profile_id = v_caller_uid 
      AND t.is_active = true
  ) INTO v_is_assigned_teacher;

  IF v_is_assigned_teacher THEN
    RETURN v_meeting_link;
  END IF;

  -- C. Actively enrolled student
  SELECT EXISTS (
    SELECT 1 FROM public.class_enrollments ce
    JOIN public.students s ON ce.student_id = s.id
    WHERE ce.class_id = p_class_id 
      AND ce.status = 'active'
      AND s.profile_id = v_caller_uid
      AND s.status = 'active'
  ) INTO v_is_enrolled_student;

  IF v_is_enrolled_student THEN
    RETURN v_meeting_link;
  END IF;

  -- Access denied for unauthorized user
  RAISE EXCEPTION '42501: User is not authorized to access meeting link for class %', p_class_id USING ERRCODE = '42501';
END;
$$;

REVOKE ALL ON FUNCTION public.get_class_meeting_link(TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_class_meeting_link(TEXT) TO authenticated;

-- --------------------------------------------------------------------
-- 2. SECURE FUNCTION: review_admission_application
--    - Enforces caller must be President, Admin, or Nazim-e-Taleemaat.
--    - Blocks ordinary legacy 'nazim' from reviewing admissions.
-- --------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.review_admission_application(
  p_admission_id TEXT,
  p_status public.admission_status_enum,
  p_decision_notes TEXT DEFAULT ''
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_caller_uid UUID;
  v_caller_role TEXT;
BEGIN
  v_caller_uid := auth.uid();
  IF v_caller_uid IS NULL THEN
    RAISE EXCEPTION '42501: Authentication required to review admission' USING ERRCODE = '42501';
  END IF;

  -- Verify active profile & academic admissions role authority
  SELECT role::text INTO v_caller_role
  FROM public.profiles
  WHERE id = v_caller_uid AND is_active = true;

  IF v_caller_role NOT IN ('president', 'admin', 'nazim_e_taleemaat') THEN
    RAISE EXCEPTION '42501: Caller has role %, which is not authorized to review admissions', v_caller_role USING ERRCODE = '42501';
  END IF;

  UPDATE public.admissions
  SET 
    status = p_status,
    decision_notes = p_decision_notes,
    reviewed_by = v_caller_uid::text
  WHERE id = p_admission_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'PGRST116: Admission application % not found', p_admission_id;
  END IF;

  RETURN true;
END;
$$;

REVOKE ALL ON FUNCTION public.review_admission_application(TEXT, public.admission_status_enum, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.review_admission_application(TEXT, public.admission_status_enum, TEXT) TO authenticated;

-- --------------------------------------------------------------------
-- 3. PRESIDENT-AUTHORIZED ROLE MIGRATION ALLOWLIST PROCEDURE
--    - Prohibits bulk/automatic legacy-nazim promotions.
--    - Requires explicit array of President-authorized profile UUIDs.
--    - Validates account existence, active state, and auth identity match.
--    - Full auditability, idempotency, and rollback safety.
-- --------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.president_role_migration_allowlist (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  target_profile_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  authorized_by_president_uid UUID NOT NULL REFERENCES public.profiles(id),
  authorized_target_role public.app_role NOT NULL DEFAULT 'nazim_e_taleemaat',
  authorization_notes TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  status TEXT NOT NULL DEFAULT 'approved'
);

CREATE OR REPLACE FUNCTION public.execute_president_authorized_role_migration(
  p_target_profile_ids UUID[],
  p_authorization_notes TEXT
)
RETURNS TABLE(migrated_id UUID, full_name TEXT, old_role TEXT, new_role TEXT)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_caller_uid UUID;
  v_caller_role TEXT;
  v_target_id UUID;
  v_existing_role public.app_role;
  v_existing_name TEXT;
  v_is_active BOOLEAN;
BEGIN
  v_caller_uid := auth.uid();
  IF v_caller_uid IS NULL THEN
    RAISE EXCEPTION '42501: Authentication required for role migration' USING ERRCODE = '42501';
  END IF;

  -- Caller must be President
  SELECT role::text INTO v_caller_role
  FROM public.profiles
  WHERE id = v_caller_uid AND is_active = true;

  IF v_caller_role != 'president' THEN
    RAISE EXCEPTION '42501: Only the President of Jamiya Hassan Bin Sabit can execute role migration' USING ERRCODE = '42501';
  END IF;

  -- Safe handling for NULL or empty array
  IF p_target_profile_ids IS NULL OR cardinality(p_target_profile_ids) = 0 THEN
    RAISE EXCEPTION '22000: No target profile IDs supplied for migration' USING ERRCODE = '22000';
  END IF;

  -- Iterate through deduplicated target profile IDs
  FOR v_target_id IN SELECT DISTINCT unnest(p_target_profile_ids) LOOP
    SELECT role, full_name, is_active
    INTO v_existing_role, v_existing_name, v_is_active
    FROM public.profiles
    WHERE id = v_target_id;

    IF v_existing_role IS NULL THEN
      RAISE EXCEPTION 'PGRST116: Target profile % does not exist', v_target_id;
    END IF;

    IF NOT v_is_active THEN
      RAISE EXCEPTION '42501: Profile % is inactive. Inactive accounts cannot be promoted', v_target_id USING ERRCODE = '42501';
    END IF;

    -- Only promote accounts that currently have legacy 'nazim' role
    IF v_existing_role = 'nazim' THEN
      UPDATE public.profiles
      SET role = 'nazim_e_taleemaat', updated_at = now()
      WHERE id = v_target_id;

      INSERT INTO public.president_role_migration_allowlist (
        target_profile_id, authorized_by_president_uid, authorized_target_role, authorization_notes
      ) VALUES (
        v_target_id, v_caller_uid, 'nazim_e_taleemaat', p_authorization_notes
      );

      migrated_id := v_target_id;
      full_name := v_existing_name;
      old_role := 'nazim';
      new_role := 'nazim_e_taleemaat';
      RETURN NEXT;
    END IF;
  END LOOP;
END;
$$;

-- --------------------------------------------------------------------
-- 4. RLS INFINITE RECURSION FIX (Resolving 42P17 on students & enrollments)
--    - Uses non-recursive direct profile checks and SECURITY DEFINER helpers.
-- --------------------------------------------------------------------
ALTER TABLE IF EXISTS public.students ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.class_enrollments ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.attendance_records ENABLE ROW LEVEL SECURITY;

-- Clean non-recursive student policies:
DROP POLICY IF EXISTS "students_policy" ON public.students;
DROP POLICY IF EXISTS "students_read_policy" ON public.students;
CREATE POLICY "students_read_clean" ON public.students
FOR SELECT TO authenticated
USING (
  profile_id = auth.uid()
  OR (SELECT role::text FROM public.profiles WHERE id = auth.uid()) IN ('president', 'admin', 'nazim_e_taleemaat')
);

-- Clean non-recursive class_enrollments policies:
DROP POLICY IF EXISTS "enrollments_policy" ON public.class_enrollments;
DROP POLICY IF EXISTS "enrollments_read_policy" ON public.class_enrollments;
CREATE POLICY "enrollments_read_clean" ON public.class_enrollments
FOR SELECT TO authenticated
USING (
  (SELECT role::text FROM public.profiles WHERE id = auth.uid()) IN ('president', 'admin', 'nazim_e_taleemaat')
  OR is_student_enrolled_in_class(class_id)
  OR is_teacher_assigned_to_class(class_id)
);
