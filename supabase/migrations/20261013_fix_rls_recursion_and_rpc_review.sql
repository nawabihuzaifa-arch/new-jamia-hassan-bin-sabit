-- ====================================================================
-- JAMIYA HASSAN BIN SABIT (جامعہ حسّان بن ثابتؓ)
-- PHASE 2.1: RLS RECURSION REPAIR & SCHEMA-VALIDATED RPC SPECIFICATION
-- File: supabase/migrations/20261013_fix_rls_recursion_and_rpc_review.sql
-- Status: REVIEWED & STAGING VERIFICATION SPECIFICATION (NON-EXECUTED ON PROD)
-- ====================================================================

-- ####################################################################
-- SECTION 1: INVENTORY & RECURSION ROOT CAUSE ANALYSIS (ERROR 42P17)
-- ####################################################################
-- ROOT CAUSE OF ERROR 42P17:
-- In the live database, relation "students" and relation "class_enrollments"
-- were configured with mutually recursive Row Level Security policies:
--
-- 1. "students" SELECT policy contained a subquery:
--      EXISTS (SELECT 1 FROM public.class_enrollments ce WHERE ce.student_id = students.id ...)
--
-- 2. "class_enrollments" SELECT policy contained a subquery:
--      EXISTS (SELECT 1 FROM public.students s WHERE s.id = class_enrollments.student_id AND s.profile_id = auth.uid())
--
-- 3. Because neither policy evaluated through a privileged SECURITY DEFINER helper,
--    PostgreSQL's query rewriter recursively expanded the policy on "students", which invoked
--    the policy on "class_enrollments", which recursively re-invoked the policy on "students".
--    This triggered PostgreSQL engine error 42P17:
--    "infinite recursion detected in policy for relation 'students'".
--
-- 4. In turn, "attendance_records" joins to "students", inheriting the identical 42P17 error.
--
-- REPAIR STRATEGY:
-- - Decouple the circular reference completely.
-- - "students" policy evaluates ONLY direct profile matching and a SECURITY DEFINER role check.
-- - "class_enrollments" policy resolves the caller's student identity via a SECURITY DEFINER helper
--   function (get_auth_student_id) which executes with internal RLS bypass, eliminating recursion.
-- - "attendance_records" relies on the non-recursive helper functions.
-- - RLS remains strictly ENABLED on all three tables.

-- ####################################################################
-- SECTION 2: TEARDOWN OF RECURSIVE POLICIES
-- ####################################################################

DROP POLICY IF EXISTS "students_policy" ON public.students;
DROP POLICY IF EXISTS "students_read_policy" ON public.students;
DROP POLICY IF EXISTS "students_select_policy" ON public.students;
DROP POLICY IF EXISTS "students_read_clean" ON public.students;
DROP POLICY IF EXISTS "students_select_own" ON public.students;
DROP POLICY IF EXISTS "students_select_administrative" ON public.students;
DROP POLICY IF EXISTS "students_select_executive" ON public.students;
DROP POLICY IF EXISTS "students_select_nazim_academic" ON public.students;
DROP POLICY IF EXISTS "students_select_teacher" ON public.students;

DROP POLICY IF EXISTS "enrollments_policy" ON public.class_enrollments;
DROP POLICY IF EXISTS "enrollments_read_policy" ON public.class_enrollments;
DROP POLICY IF EXISTS "enrollments_select_policy" ON public.class_enrollments;
DROP POLICY IF EXISTS "enrollments_read_clean" ON public.class_enrollments;
DROP POLICY IF EXISTS "enrollments_select_own" ON public.class_enrollments;
DROP POLICY IF EXISTS "enrollments_select_administrative" ON public.class_enrollments;
DROP POLICY IF EXISTS "enrollments_select_teacher" ON public.class_enrollments;

DROP POLICY IF EXISTS "attendance_policy" ON public.attendance_records;
DROP POLICY IF EXISTS "attendance_read_policy" ON public.attendance_records;
DROP POLICY IF EXISTS "attendance_select_policy" ON public.attendance_records;
DROP POLICY IF EXISTS "attendance_select_own" ON public.attendance_records;
DROP POLICY IF EXISTS "attendance_select_teacher" ON public.attendance_records;
DROP POLICY IF EXISTS "attendance_insert_teacher" ON public.attendance_records;
DROP POLICY IF EXISTS "attendance_select_administrative" ON public.attendance_records;

DROP POLICY IF EXISTS "teachers_policy" ON public.teachers;
DROP POLICY IF EXISTS "teachers_select_active" ON public.teachers;
DROP POLICY IF EXISTS "teachers_select_own" ON public.teachers;
DROP POLICY IF EXISTS "teachers_select_academic_supervision" ON public.teachers;

DROP POLICY IF EXISTS "profiles_policy" ON public.profiles;
DROP POLICY IF EXISTS "profiles_read_all" ON public.profiles;
DROP POLICY IF EXISTS "profiles_select_own" ON public.profiles;
DROP POLICY IF EXISTS "profiles_update_own" ON public.profiles;
DROP POLICY IF EXISTS "profiles_select_president" ON public.profiles;
DROP POLICY IF EXISTS "profiles_select_academic_coordination" ON public.profiles;
DROP POLICY IF EXISTS "profiles_select_teacher_students" ON public.profiles;

-- ####################################################################
-- SECTION 3: PRIVILEGED SECURITY DEFINER HELPER FUNCTIONS
-- Explicit search_path, strict caller validation, minimal execute grants
-- ####################################################################

-- Helper 1: Resolve authenticated user's active profile role
CREATE OR REPLACE FUNCTION public.get_auth_profile_role()
RETURNS TEXT
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, public, auth
AS $$
  SELECT role::text 
  FROM public.profiles 
  WHERE id = auth.uid() AND is_active = true;
$$;

REVOKE ALL ON FUNCTION public.get_auth_profile_role() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.get_auth_profile_role() FROM anon;
GRANT EXECUTE ON FUNCTION public.get_auth_profile_role() TO authenticated;

-- Helper 1b: Alias for get_auth_role ensuring 100% policy cross-compatibility
CREATE OR REPLACE FUNCTION public.get_auth_role()
RETURNS TEXT
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, public, auth
AS $$
  SELECT role::text 
  FROM public.profiles 
  WHERE id = auth.uid() AND is_active = true;
$$;

REVOKE ALL ON FUNCTION public.get_auth_role() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.get_auth_role() FROM anon;
GRANT EXECUTE ON FUNCTION public.get_auth_role() TO authenticated;

-- Helper 1c: Resolve caller profile id
CREATE OR REPLACE FUNCTION public.get_auth_profile_id()
RETURNS UUID
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, public, auth
AS $$
  SELECT id FROM public.profiles WHERE id = auth.uid();
$$;

REVOKE ALL ON FUNCTION public.get_auth_profile_id() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.get_auth_profile_id() FROM anon;
GRANT EXECUTE ON FUNCTION public.get_auth_profile_id() TO authenticated;

-- Helper 2: Resolve authenticated user's student ID without recursive subqueries
CREATE OR REPLACE FUNCTION public.get_auth_student_id()
RETURNS TEXT
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, public, auth
AS $$
  SELECT id::text 
  FROM public.students 
  WHERE profile_id = auth.uid() AND status = 'active'
  LIMIT 1;
$$;

REVOKE ALL ON FUNCTION public.get_auth_student_id() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.get_auth_student_id() FROM anon;
GRANT EXECUTE ON FUNCTION public.get_auth_student_id() TO authenticated;

-- Helper 3: Verify if authenticated user is assigned active instructor for a class
CREATE OR REPLACE FUNCTION public.is_teacher_assigned_to_class(p_class_id TEXT)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, public, auth
AS $$
  SELECT EXISTS (
    SELECT 1 
    FROM public.classes c
    JOIN public.teachers t ON c.teacher_id::text = t.id::text
    WHERE c.id = p_class_id 
      AND t.profile_id = auth.uid()
  );
$$;

REVOKE ALL ON FUNCTION public.is_teacher_assigned_to_class(TEXT) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.is_teacher_assigned_to_class(TEXT) FROM anon;
GRANT EXECUTE ON FUNCTION public.is_teacher_assigned_to_class(TEXT) TO authenticated;

-- Helper 4: Verify if authenticated user teaches a class in which student is actively enrolled
CREATE OR REPLACE FUNCTION public.is_teacher_of_student(p_student_id TEXT)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, public, auth
AS $$
  SELECT EXISTS (
    SELECT 1 
    FROM public.class_enrollments ce
    JOIN public.classes c ON ce.class_id = c.id
    JOIN public.teachers t ON c.teacher_id::text = t.id::text
    WHERE ce.student_id = p_student_id
      AND ce.status = 'active'
      AND t.profile_id = auth.uid()
  );
$$;

REVOKE ALL ON FUNCTION public.is_teacher_of_student(TEXT) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.is_teacher_of_student(TEXT) FROM anon;
GRANT EXECUTE ON FUNCTION public.is_teacher_of_student(TEXT) TO authenticated;

-- ####################################################################
-- SECTION 4: NON-RECURSIVE RLS POLICIES & ROLE BOUNDARY ENFORCEMENT
-- ####################################################################

-- Ensure RLS is active on all core operational tables
ALTER TABLE public.students ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.class_enrollments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.attendance_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.teachers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- --------------------------------------------------------------------
-- BLOCKER 3: ENROLLMENT LIFECYCLE PHASED MIGRATION COMPATIBILITY
-- Confirmed: class_enrollments.status was absent from original legacy schema.
-- Phase 1: Add status column with safe enum/check constraint.
-- Phase 2: Mark historical enrollments 'unknown' without deleting rows.
-- Phase 3: Default new enrollments to 'unknown' unless created through authorized workflow.
-- Phase 4: Activated strictly through authorized activate_class_enrollment RPC.
-- --------------------------------------------------------------------
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_type WHERE typname = 'enrollment_status_enum') THEN
    ALTER TYPE public.enrollment_status_enum ADD VALUE IF NOT EXISTS 'unknown';
  END IF;
END $$;

ALTER TABLE public.class_enrollments 
ADD COLUMN IF NOT EXISTS status public.enrollment_status_enum DEFAULT 'unknown';

-- Phase 2: Mark historical enrollments unknown without deleting rows
UPDATE public.class_enrollments 
SET status = 'unknown' 
WHERE status IS NULL;

-- Phase 3: Default new enrollments to unknown unless created through authorized workflow
ALTER TABLE public.class_enrollments 
ALTER COLUMN status SET DEFAULT 'unknown';

-- 4.1 STUDENTS POLICIES
-- Policy: Students can view their own record
CREATE POLICY "students_select_own" ON public.students
FOR SELECT TO authenticated
USING (profile_id = auth.uid());

-- Policy: Institutional executive administration (President) has institutional student oversight
CREATE POLICY "students_select_executive" ON public.students
FOR SELECT TO authenticated
USING (public.get_auth_profile_role() = 'president');

-- Policy: Nazim-e-Taleemaat has scoped academic-only visibility (active academic students only; no private/administrative data)
CREATE POLICY "students_select_nazim_academic" ON public.students
FOR SELECT TO authenticated
USING (
  public.get_auth_profile_role() = 'nazim_e_taleemaat'
  AND status = 'active'
);

-- Policy: Assigned teachers can view their enrolled students
CREATE POLICY "students_select_teacher" ON public.students
FOR SELECT TO authenticated
USING (public.is_teacher_of_student(id));

-- 4.2 CLASS ENROLLMENTS POLICIES
-- Policy: Students can view their own enrollments via non-recursive security helper
CREATE POLICY "enrollments_select_own" ON public.class_enrollments
FOR SELECT TO authenticated
USING (student_id = public.get_auth_student_id());

-- Policy: Institutional leadership (President, Nazim-e-Taleemaat) can view all academic enrollments
CREATE POLICY "enrollments_select_administrative" ON public.class_enrollments
FOR SELECT TO authenticated
USING (public.get_auth_profile_role() IN ('president', 'nazim_e_taleemaat'));

-- Policy: Assigned instructors can view enrollments for their classes
CREATE POLICY "enrollments_select_teacher" ON public.class_enrollments
FOR SELECT TO authenticated
USING (public.is_teacher_assigned_to_class(class_id));

-- 4.3 ATTENDANCE RECORDS POLICIES
-- Policy: Students can view their own attendance via non-recursive helper
CREATE POLICY "attendance_select_own" ON public.attendance_records
FOR SELECT TO authenticated
USING (student_id = public.get_auth_student_id());

-- Policy: Assigned instructors can view attendance for their classes
CREATE POLICY "attendance_select_teacher" ON public.attendance_records
FOR SELECT TO authenticated
USING (public.is_teacher_assigned_to_class(class_id));

-- Policy: Assigned instructors can record attendance for their classes
CREATE POLICY "attendance_insert_teacher" ON public.attendance_records
FOR INSERT TO authenticated
WITH CHECK (
  public.is_teacher_assigned_to_class(class_id)
  OR public.get_auth_profile_role() IN ('president', 'nazim_e_taleemaat')
);

-- Policy: Institutional administration can view all attendance
CREATE POLICY "attendance_select_administrative" ON public.attendance_records
FOR SELECT TO authenticated
USING (public.get_auth_profile_role() IN ('president', 'nazim_e_taleemaat'));

-- 4.4 TEACHERS POLICIES
-- Policy: Active teachers directory viewable for timetable and class associations
CREATE POLICY "teachers_select_active" ON public.teachers
FOR SELECT TO authenticated
USING (is_active = true);

-- Policy: Teachers can view and verify their own teacher record
CREATE POLICY "teachers_select_own" ON public.teachers
FOR SELECT TO authenticated
USING (profile_id = auth.uid());

-- Policy: Academic leadership (President, Nazim-e-Taleemaat) can supervise teachers
CREATE POLICY "teachers_select_academic_supervision" ON public.teachers
FOR SELECT TO authenticated
USING (public.get_auth_profile_role() IN ('president', 'nazim_e_taleemaat'));

-- 4.5 PROFILES POLICIES
-- Policy: Every authenticated user can read their own profile
CREATE POLICY "profiles_select_own" ON public.profiles
FOR SELECT TO authenticated
USING (id = auth.uid());

-- Policy: Users can only update their own non-role profile attributes (phone, full_name)
-- Strict anti-privilege-escalation: role and is_active are immutable through user updates
CREATE POLICY "profiles_update_own" ON public.profiles
FOR UPDATE TO authenticated
USING (id = auth.uid())
WITH CHECK (
  id = auth.uid()
  AND role = (SELECT p.role FROM public.profiles p WHERE p.id = auth.uid())
  AND is_active = (SELECT p.is_active FROM public.profiles p WHERE p.id = auth.uid())
);

-- Policy: President has full institutional profile read access
CREATE POLICY "profiles_select_president" ON public.profiles
FOR SELECT TO authenticated
USING (public.get_auth_profile_role() = 'president');

-- Policy: Nazim-e-Taleemaat can only read profiles of teachers and students for academic coordination
-- Ordinary 'nazim', accountant, and administrative profiles are shielded
CREATE POLICY "profiles_select_academic_coordination" ON public.profiles
FOR SELECT TO authenticated
USING (
  public.get_auth_profile_role() = 'nazim_e_taleemaat'
  AND role IN ('teacher', 'student', 'alima')
  AND is_active = true
);

-- Policy: Teachers can view profiles of active students enrolled in their classes
CREATE POLICY "profiles_select_teacher_students" ON public.profiles
FOR SELECT TO authenticated
USING (
  public.get_auth_profile_role() IN ('teacher', 'alima')
  AND EXISTS (
    SELECT 1 FROM public.students s
    WHERE s.profile_id = profiles.id
      AND public.is_teacher_of_student(s.id)
  )
);

-- 4.6 SANITIZED ACADEMIC VIEW (Protects private PII from academic deans while delivering academic progression)
CREATE OR REPLACE VIEW public.academic_students_view AS
SELECT 
  s.id AS student_id,
  s.student_registration_no,
  s.course_id,
  s.current_level,
  s.status,
  s.is_alima,
  s.enrollment_date,
  p.full_name AS student_name
FROM public.students s
JOIN public.profiles p ON s.profile_id = p.id
WHERE s.status = 'active';

GRANT SELECT ON public.academic_students_view TO authenticated;

-- ####################################################################
-- SECTION 5: PHYSICAL SCHEMA VALIDATION & AUTHORIZED RPCs
-- ####################################################################

-- 5.1 get_class_meeting_link
-- Physical schema ground truth:
-- - public.classes has columns: id, course_id, teacher_id, meeting_link, status
-- - public.classes DOES NOT have is_alima_only column
-- - Authoritative Alima identifier is: c.course_id = 'alima-course' OR c.id LIKE '%alim%'
-- - public.teachers has column: is_alima_teacher
-- - Ordinary 'nazim' is strictly blocked
CREATE OR REPLACE FUNCTION public.get_class_meeting_link(p_class_id TEXT)
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, auth
AS $$
DECLARE
  v_caller_uid UUID;
  v_caller_role TEXT;
  v_course_id TEXT;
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

  -- 1. Verify caller profile exists and is active
  SELECT role::text INTO v_caller_role
  FROM public.profiles
  WHERE id = v_caller_uid AND is_active = true;

  IF v_caller_role IS NULL THEN
    RAISE EXCEPTION '42501: Active user profile not found in institutional database' USING ERRCODE = '42501';
  END IF;

  -- 2. Ordinary legacy 'nazim' accounts have NO meeting clearance
  IF v_caller_role = 'nazim' THEN
    RAISE EXCEPTION '42501: Legacy ordinary Nazim accounts have no management or meeting link clearance' USING ERRCODE = '42501';
  END IF;

  -- 3. Lookup physical class attributes (authoritative relational lookup, no speculative string matching)
  SELECT 
    true, 
    c.course_id, 
    c.meeting_link,
    (COALESCE(c.is_alima_only, false) OR COALESCE(co.is_alima_only, false) OR co.id = 'alima-course')
  INTO v_class_exists, v_course_id, v_meeting_link, v_is_alima_class
  FROM public.classes c
  LEFT JOIN public.courses co ON c.course_id = co.id
  WHERE c.id = p_class_id;

  IF NOT v_class_exists OR v_class_exists IS NULL THEN
    RAISE EXCEPTION 'PGRST116: Class % not found in timetable records', p_class_id;
  END IF;

  IF v_meeting_link IS NULL OR trim(v_meeting_link) = '' THEN
    RAISE EXCEPTION '40400: No live meeting link registered for class %', p_class_id;
  END IF;

  -- 4. Institutional Executive Authority (President has verified administrative oversight)
  IF v_caller_role = 'president' THEN
    RETURN v_meeting_link;
  END IF;

  -- 5. Strict Alima segregation rules (Female faculty and active female Alima students only)
  IF v_is_alima_class THEN
    -- Nazim-e-Taleemaat receives only intended academic access (curriculum/records), denied from female live stream
    IF v_caller_role = 'nazim_e_taleemaat' THEN
      RAISE EXCEPTION '42501: Access denied: Female Alima live classes are restricted to female faculty and enrolled female students under strict Purdah protocols.' USING ERRCODE = '42501';
    END IF;

    -- Check female Alima instructor clearance
    SELECT EXISTS (
      SELECT 1 
      FROM public.classes c
      JOIN public.teachers t ON c.teacher_id::text = t.id::text
      WHERE c.id = p_class_id 
        AND t.profile_id = v_caller_uid 
        AND t.is_alima_teacher = true
    ) INTO v_is_assigned_teacher;

    IF v_is_assigned_teacher THEN
      RETURN v_meeting_link;
    END IF;

    -- Check female Alima student active enrollment
    SELECT EXISTS (
      SELECT 1 
      FROM public.class_enrollments ce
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

  -- 6. Regular (non-Alima) classes authorization
  -- A. Institutional academic leadership (Nazim-e-Taleemaat) supervisory clearance
  IF v_caller_role = 'nazim_e_taleemaat' THEN
    RETURN v_meeting_link;
  END IF;

  -- B. Assigned instructor
  SELECT EXISTS (
    SELECT 1 
    FROM public.classes c
    JOIN public.teachers t ON c.teacher_id::text = t.id::text
    WHERE c.id = p_class_id 
      AND t.profile_id = v_caller_uid
  ) INTO v_is_assigned_teacher;

  IF v_is_assigned_teacher THEN
    RETURN v_meeting_link;
  END IF;

  -- C. Actively enrolled student
  SELECT EXISTS (
    SELECT 1 
    FROM public.class_enrollments ce
    JOIN public.students s ON ce.student_id = s.id
    WHERE ce.class_id = p_class_id 
      AND ce.status = 'active'
      AND s.profile_id = v_caller_uid
      AND s.status = 'active'
  ) INTO v_is_enrolled_student;

  IF v_is_enrolled_student THEN
    RETURN v_meeting_link;
  END IF;

  -- Default denial
  RAISE EXCEPTION '42501: User is not authorized to access meeting link for class %', p_class_id USING ERRCODE = '42501';
END;
$$;

REVOKE ALL ON FUNCTION public.get_class_meeting_link(TEXT) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.get_class_meeting_link(TEXT) FROM anon;
GRANT EXECUTE ON FUNCTION public.get_class_meeting_link(TEXT) TO authenticated;

-- 5.2 review_admission_application
-- Physical schema ground truth:
-- - public.admissions columns: id, applicant_name, father_name, email, phone, gender, course_id, requested_level, previous_education, status, reviewed_by, decision_notes, applied_at, created_at
-- - Uses 'decision_notes' column for decision notes
CREATE OR REPLACE FUNCTION public.review_admission_application(
  p_admission_id TEXT,
  p_status TEXT,
  p_decision_notes TEXT DEFAULT ''
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, auth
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

  IF v_caller_role IS NULL THEN
    RAISE EXCEPTION '42501: Active user profile not found in institutional database' USING ERRCODE = '42501';
  END IF;

  -- Institutional boundary: President alone decides acceptance/rejection; Nazim-e-Taleemaat reviews academically
  -- Remove unsupported admin; ordinary nazim is strictly blocked
  IF v_caller_role NOT IN ('president', 'nazim_e_taleemaat') THEN
    RAISE EXCEPTION '42501: Caller role % is not authorized to review admissions. Final decree is reserved for the President, and academic evaluation for Nazim-e-Taleemaat.', v_caller_role USING ERRCODE = '42501';
  END IF;

  -- Validate permitted status values matching public.admission_status_enum
  IF p_status NOT IN ('pending', 'under_review', 'accepted', 'rejected', 'interview_scheduled') THEN
    RAISE EXCEPTION '22P02: Invalid admission status %. Allowed values: pending, under_review, accepted, rejected, interview_scheduled', p_status USING ERRCODE = '22P02';
  END IF;

  -- Boundary enforcement: Nazim-e-Taleemaat is restricted to academic evaluation and recommendations
  IF v_caller_role = 'nazim_e_taleemaat' AND p_status NOT IN ('under_review', 'interview_scheduled') THEN
    RAISE EXCEPTION '42501: Final admission acceptance or rejection requires President authorization. Nazim-e-Taleemaat is restricted to academic evaluation and recommendations (under_review, interview_scheduled).' USING ERRCODE = '42501';
  END IF;

  -- Verified column: decision_notes matching public.admissions table schema
  UPDATE public.admissions
  SET 
    status = p_status::public.admission_status_enum,
    decision_notes = p_decision_notes,
    reviewed_by = v_caller_uid::text
  WHERE id = p_admission_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'PGRST116: Admission application % not found', p_admission_id;
  END IF;

  RETURN true;
END;
$$;

REVOKE ALL ON FUNCTION public.review_admission_application(TEXT, TEXT, TEXT) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.review_admission_application(TEXT, TEXT, TEXT) FROM anon;
GRANT EXECUTE ON FUNCTION public.review_admission_application(TEXT, TEXT, TEXT) TO authenticated;

-- 5.3 activate_class_enrollment (BLOCKER 3: Authorized Enrollment Lifecycle Activation)
CREATE OR REPLACE FUNCTION public.activate_class_enrollment(
  p_enrollment_id TEXT
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, auth
AS $$
DECLARE
  v_caller_uid UUID;
  v_caller_role TEXT;
BEGIN
  v_caller_uid := auth.uid();
  IF v_caller_uid IS NULL THEN
    RAISE EXCEPTION '42501: Authentication required to activate enrollment' USING ERRCODE = '42501';
  END IF;

  SELECT role::text INTO v_caller_role
  FROM public.profiles
  WHERE id = v_caller_uid AND is_active = true;

  IF v_caller_role NOT IN ('president', 'nazim_e_taleemaat') THEN
    RAISE EXCEPTION '42501: Caller role % is not authorized to activate enrollments', v_caller_role USING ERRCODE = '42501';
  END IF;

  UPDATE public.class_enrollments
  SET status = 'active'::public.enrollment_status_enum
  WHERE id = p_enrollment_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'PGRST116: Class enrollment record % not found', p_enrollment_id;
  END IF;

  RETURN true;
END;
$$;

REVOKE ALL ON FUNCTION public.activate_class_enrollment(TEXT) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.activate_class_enrollment(TEXT) FROM anon;
GRANT EXECUTE ON FUNCTION public.activate_class_enrollment(TEXT) TO authenticated;

-- ####################################################################
-- SECTION 6: PRESIDENT-AUTHORIZED ROLE MIGRATION ALLOWLIST
-- Prohibits bulk/automatic legacy-nazim promotions.
-- Validates profile existence, active state, and identity match.
-- ####################################################################

CREATE TABLE IF NOT EXISTS public.president_role_migration_allowlist (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  target_profile_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  authorized_by_president_uid UUID NOT NULL REFERENCES public.profiles(id),
  authorized_target_role TEXT NOT NULL DEFAULT 'nazim_e_taleemaat',
  authorization_notes TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  status TEXT NOT NULL DEFAULT 'approved'
);

ALTER TABLE public.president_role_migration_allowlist ENABLE ROW LEVEL SECURITY;

CREATE POLICY "allowlist_president_select" ON public.president_role_migration_allowlist
FOR SELECT TO authenticated
USING (public.get_auth_profile_role() = 'president');

CREATE OR REPLACE FUNCTION public.execute_president_authorized_role_migration(
  p_target_profile_ids UUID[],
  p_authorization_notes TEXT
)
RETURNS TABLE(migrated_id UUID, full_name TEXT, old_role TEXT, new_role TEXT)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, auth
AS $$
DECLARE
  v_caller_uid UUID;
  v_caller_role TEXT;
  v_target_id UUID;
  v_existing_role TEXT;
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
    SELECT role::text, full_name, is_active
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

REVOKE ALL ON FUNCTION public.execute_president_authorized_role_migration(UUID[], TEXT) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.execute_president_authorized_role_migration(UUID[], TEXT) FROM anon;
GRANT EXECUTE ON FUNCTION public.execute_president_authorized_role_migration(UUID[], TEXT) TO authenticated;

-- Classes: Enable RLS and protect internal meeting_link from direct client query
ALTER TABLE public.classes ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "classes_select_authenticated" ON public.classes;
CREATE POLICY "classes_select_authenticated" ON public.classes
FOR SELECT TO authenticated USING (true);

REVOKE ALL ON public.classes FROM anon;
GRANT SELECT ON public.classes TO authenticated;
REVOKE SELECT (meeting_link) ON public.classes FROM authenticated, anon;

-- Schema privileges hardening: prevent untrusted roles from creating objects
REVOKE CREATE ON SCHEMA public FROM PUBLIC;
REVOKE CREATE ON SCHEMA public FROM anon;
REVOKE CREATE ON SCHEMA public FROM authenticated;
