-- ====================================================================
-- JAMIYA HASSAN BIN SABIT (جامعہ حسّان بن ثابتؓ)
-- OFFICIAL DATABASE SCHEMA DEFINITION & RBAC MODEL
-- ====================================================================

-- 1. ENUMS
CREATE TYPE public.app_role AS ENUM (
  'president',
  'admin',
  'teacher',
  'student',
  'nazim',
  'nazim_e_taleemaat',
  'parent',
  'alima'
);

CREATE TYPE public.class_type_enum AS ENUM (
  'online',
  'offline',
  'hybrid'
);

CREATE TYPE public.class_status_enum AS ENUM (
  'scheduled',
  'live',
  'completed',
  'cancelled'
);

CREATE TYPE public.enrollment_status_enum AS ENUM (
  'unknown',
  'active',
  'completed',
  'withdrawn',
  'pending_verification'
);

CREATE TYPE public.admission_status_enum AS ENUM (
  'pending',
  'under_review',
  'accepted',
  'rejected',
  'interview_scheduled'
);

-- 2. CORE PROFILES TABLE
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL UNIQUE,
  full_name TEXT NOT NULL,
  role public.app_role NOT NULL DEFAULT 'student',
  phone TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 3. COURSES TABLE (8 Official Madrasa Courses)
CREATE TABLE IF NOT EXISTS public.courses (
  id TEXT PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  name_ur TEXT NOT NULL,
  description TEXT,
  description_ur TEXT,
  duration TEXT NOT NULL,
  duration_ur TEXT NOT NULL,
  is_alima_only BOOLEAN NOT NULL DEFAULT false,
  total_levels INTEGER NOT NULL DEFAULT 1,
  category TEXT NOT NULL DEFAULT 'core',
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 4. COURSE LEVELS (e.g. 5 Levels for Alima Course)
CREATE TABLE IF NOT EXISTS public.course_levels (
  id TEXT PRIMARY KEY,
  course_id TEXT NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  level_number INTEGER NOT NULL,
  level_name TEXT NOT NULL,
  level_name_ur TEXT NOT NULL,
  description TEXT,
  description_ur TEXT
);

-- 5. TEACHERS TABLE
CREATE TABLE IF NOT EXISTS public.teachers (
  id TEXT PRIMARY KEY,
  profile_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  employee_id TEXT NOT NULL UNIQUE,
  specialization TEXT NOT NULL,
  specialization_ur TEXT,
  is_alima_teacher BOOLEAN NOT NULL DEFAULT false,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 6. STUDENTS TABLE
CREATE TABLE IF NOT EXISTS public.students (
  id TEXT PRIMARY KEY,
  profile_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  student_registration_no TEXT NOT NULL UNIQUE,
  course_id TEXT NOT NULL REFERENCES public.courses(id),
  current_level TEXT,
  status TEXT NOT NULL DEFAULT 'active',
  is_alima BOOLEAN NOT NULL DEFAULT false,
  enrollment_date DATE NOT NULL DEFAULT CURRENT_DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 7. CLASSES TABLE
CREATE TABLE IF NOT EXISTS public.classes (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  course_id TEXT NOT NULL REFERENCES public.courses(id),
  teacher_id TEXT NOT NULL REFERENCES public.teachers(id),
  class_type public.class_type_enum NOT NULL DEFAULT 'offline',
  schedule_days TEXT[] NOT NULL DEFAULT '{}',
  schedule_time TEXT NOT NULL,
  meeting_link TEXT, -- Protected column: internal meeting URL
  status public.class_status_enum NOT NULL DEFAULT 'scheduled',
  is_alima_only BOOLEAN NOT NULL DEFAULT false,
  room_number TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 8. CLASS ENROLLMENTS
CREATE TABLE IF NOT EXISTS public.class_enrollments (
  id TEXT PRIMARY KEY,
  class_id TEXT NOT NULL REFERENCES public.classes(id) ON DELETE CASCADE,
  student_id TEXT NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  status public.enrollment_status_enum NOT NULL DEFAULT 'unknown',
  enrolled_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  UNIQUE(class_id, student_id)
);

-- 9. ADMISSIONS TABLE
CREATE TABLE IF NOT EXISTS public.admissions (
  id TEXT PRIMARY KEY,
  applicant_name TEXT NOT NULL,
  father_name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT NOT NULL,
  gender TEXT NOT NULL,
  course_id TEXT NOT NULL REFERENCES public.courses(id),
  requested_level TEXT,
  previous_education TEXT,
  status public.admission_status_enum NOT NULL DEFAULT 'pending',
  reviewed_by TEXT,
  decision_notes TEXT,
  applied_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 10. ATTENDANCE RECORDS
CREATE TABLE IF NOT EXISTS public.attendance_records (
  id TEXT PRIMARY KEY,
  class_id TEXT NOT NULL REFERENCES public.classes(id) ON DELETE CASCADE,
  student_id TEXT NOT NULL,
  date DATE NOT NULL DEFAULT CURRENT_DATE,
  status TEXT NOT NULL DEFAULT 'present',
  notes TEXT,
  recorded_by TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 11. TEACHER CLASS LOGS
CREATE TABLE IF NOT EXISTS public.teacher_class_logs (
  id TEXT PRIMARY KEY,
  class_id TEXT NOT NULL REFERENCES public.classes(id) ON DELETE CASCADE,
  teacher_id TEXT NOT NULL,
  date DATE NOT NULL DEFAULT CURRENT_DATE,
  topic_covered TEXT NOT NULL,
  duration_minutes INTEGER NOT NULL DEFAULT 60,
  attendance_count INTEGER DEFAULT 0,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 12. ZAKAT & IMDAD TABLES
CREATE TABLE IF NOT EXISTS public.zakat_funds (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  title_ur TEXT NOT NULL,
  category TEXT NOT NULL,
  balance NUMERIC NOT NULL DEFAULT 0,
  target_amount NUMERIC NOT NULL DEFAULT 0,
  description TEXT,
  description_ur TEXT
);

CREATE TABLE IF NOT EXISTS public.imdad_applications (
  id TEXT PRIMARY KEY,
  applicant_name TEXT NOT NULL,
  cnic_or_id TEXT NOT NULL,
  phone TEXT NOT NULL,
  category TEXT NOT NULL,
  requested_amount NUMERIC NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'submitted',
  family_members INTEGER NOT NULL DEFAULT 1,
  notes TEXT,
  applied_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- ####################################################################
-- SECURITY HELPER FUNCTIONS (NON-RECURSIVE, FIXED SEARCH PATH)
-- ####################################################################

CREATE OR REPLACE FUNCTION public.get_auth_role()
RETURNS TEXT LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = pg_catalog, public, auth AS $$
  SELECT role::text FROM public.profiles WHERE id = auth.uid() AND is_active = true;
$$;
REVOKE ALL ON FUNCTION public.get_auth_role() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.get_auth_role() FROM anon;
GRANT EXECUTE ON FUNCTION public.get_auth_role() TO authenticated;

CREATE OR REPLACE FUNCTION public.get_auth_profile_role()
RETURNS TEXT LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = pg_catalog, public, auth AS $$
  SELECT role::text FROM public.profiles WHERE id = auth.uid() AND is_active = true;
$$;
REVOKE ALL ON FUNCTION public.get_auth_profile_role() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.get_auth_profile_role() FROM anon;
GRANT EXECUTE ON FUNCTION public.get_auth_profile_role() TO authenticated;

CREATE OR REPLACE FUNCTION public.get_auth_profile_id()
RETURNS UUID LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = pg_catalog, public, auth AS $$
  SELECT id FROM public.profiles WHERE id = auth.uid();
$$;
REVOKE ALL ON FUNCTION public.get_auth_profile_id() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.get_auth_profile_id() FROM anon;
GRANT EXECUTE ON FUNCTION public.get_auth_profile_id() TO authenticated;

CREATE OR REPLACE FUNCTION public.get_auth_student_id()
RETURNS TEXT LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = pg_catalog, public, auth AS $$
  SELECT id::text FROM public.students WHERE profile_id = auth.uid() AND status = 'active' LIMIT 1;
$$;
REVOKE ALL ON FUNCTION public.get_auth_student_id() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.get_auth_student_id() FROM anon;
GRANT EXECUTE ON FUNCTION public.get_auth_student_id() TO authenticated;

CREATE OR REPLACE FUNCTION public.is_teacher_assigned_to_class(p_class_id TEXT)
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = pg_catalog, public, auth AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.classes c
    JOIN public.teachers t ON c.teacher_id::text = t.id::text
    WHERE c.id = p_class_id AND t.profile_id = auth.uid()
  );
$$;
REVOKE ALL ON FUNCTION public.is_teacher_assigned_to_class(TEXT) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.is_teacher_assigned_to_class(TEXT) FROM anon;
GRANT EXECUTE ON FUNCTION public.is_teacher_assigned_to_class(TEXT) TO authenticated;

CREATE OR REPLACE FUNCTION public.is_teacher_of_student(p_student_id TEXT)
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = pg_catalog, public, auth AS $$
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

-- 13. PRESIDENT-AUTHORIZED ROLE MIGRATION ALLOWLIST TABLE
CREATE TABLE IF NOT EXISTS public.president_role_migration_allowlist (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  target_profile_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  authorized_by_president_uid UUID NOT NULL REFERENCES public.profiles(id),
  authorized_target_role public.app_role NOT NULL DEFAULT 'nazim_e_taleemaat',
  authorization_notes TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  status TEXT NOT NULL DEFAULT 'approved'
);

ALTER TABLE public.president_role_migration_allowlist ENABLE ROW LEVEL SECURITY;

CREATE POLICY "allowlist_president_select" ON public.president_role_migration_allowlist
FOR SELECT TO authenticated
USING (public.get_auth_role() = 'president');

-- 14. AUTHORIZED MEETING LINK FUNCTION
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
  -- 1. Caller authentication verification
  v_caller_uid := auth.uid();
  IF v_caller_uid IS NULL THEN
    RAISE EXCEPTION '42501: Authentication required to access live meeting link' USING ERRCODE = '42501';
  END IF;

  -- 2. Verify caller profile exists and is active
  SELECT role::text INTO v_caller_role
  FROM public.profiles
  WHERE id = v_caller_uid AND is_active = true;

  IF v_caller_role IS NULL THEN
    RAISE EXCEPTION '42501: Active user profile not found in institutional database' USING ERRCODE = '42501';
  END IF;

  -- 3. Ordinary legacy 'nazim' accounts have strictly zero management or meeting link clearance
  IF v_caller_role = 'nazim' THEN
    RAISE EXCEPTION '42501: Legacy ordinary Nazim accounts have no management or meeting link clearance' USING ERRCODE = '42501';
  END IF;

  -- 4. Authoritative class & course lookup (verified relational columns only, no speculative string matching)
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

  -- 5. Institutional Executive Authority (President has verified administrative oversight)
  IF v_caller_role = 'president' THEN
    RETURN v_meeting_link;
  END IF;

  -- 6. Alima-Only Classes (Strict Female Faculty & Alima Student Segregation under Purdah Protocols)
  IF v_is_alima_class THEN
    -- Nazim-e-Taleemaat receives only intended academic access (curriculum/records), denied from female live stream
    IF v_caller_role = 'nazim_e_taleemaat' THEN
      RAISE EXCEPTION '42501: Access denied: Female Alima live classes are restricted to female faculty and enrolled female students under strict Purdah protocols.' USING ERRCODE = '42501';
    END IF;

    -- Verified female Alima teacher assigned to this class
    SELECT EXISTS (
      SELECT 1 
      FROM public.classes c
      JOIN public.teachers t ON c.teacher_id::text = t.id::text
      WHERE c.id = p_class_id 
        AND t.profile_id = v_caller_uid 
        AND t.is_active = true
        AND t.is_alima_teacher = true
    ) INTO v_is_assigned_teacher;

    IF v_is_assigned_teacher THEN
      RETURN v_meeting_link;
    END IF;

    -- Active female Alima student with active enrollment (strictly denies withdrawn, suspended, unverified)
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

    RAISE EXCEPTION '42501: Access denied: Class is restricted to verified female Alima faculty and actively enrolled Alima students.' USING ERRCODE = '42501';
  END IF;

  -- 7. Regular (Non-Alima) Classes
  -- Academic dean leadership clearance
  IF v_caller_role = 'nazim_e_taleemaat' THEN
    RETURN v_meeting_link;
  END IF;

  -- Assigned instructor for regular class (unassigned teachers denied)
  SELECT EXISTS (
    SELECT 1 
    FROM public.classes c
    JOIN public.teachers t ON c.teacher_id::text = t.id::text
    WHERE c.id = p_class_id 
      AND t.profile_id = v_caller_uid
      AND t.is_active = true
  ) INTO v_is_assigned_teacher;

  IF v_is_assigned_teacher THEN
    RETURN v_meeting_link;
  END IF;

  -- Actively enrolled student for regular class (strictly denies withdrawn, suspended, unverified)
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

-- 15. ADMISSION REVIEW FUNCTION (STRICT INSTITUTIONAL BOUNDARIES)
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

  -- Verified column: decision_notes (NOT remarks) matching public.admissions table schema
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

-- 15b. PRESIDENT-AUTHORIZED ROLE MIGRATION RPC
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

-- 15c. AUTHORIZED ENROLLMENT ACTIVATION WORKFLOW RPC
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

-- 16. ROW LEVEL SECURITY POLICIES (NON-RECURSIVE, ROLE-SCOPED)
ALTER TABLE public.students ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.class_enrollments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.attendance_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.teachers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- Students
CREATE POLICY "students_select_own" ON public.students
FOR SELECT TO authenticated USING (profile_id = auth.uid());

CREATE POLICY "students_select_executive" ON public.students
FOR SELECT TO authenticated USING (public.get_auth_role() = 'president');

CREATE POLICY "students_select_nazim_academic" ON public.students
FOR SELECT TO authenticated USING (public.get_auth_role() = 'nazim_e_taleemaat' AND status = 'active');

CREATE POLICY "students_select_teacher" ON public.students
FOR SELECT TO authenticated USING (public.is_teacher_of_student(id));

-- Enrollments
CREATE POLICY "enrollments_select_own" ON public.class_enrollments
FOR SELECT TO authenticated USING (student_id = public.get_auth_student_id());

CREATE POLICY "enrollments_select_administrative" ON public.class_enrollments
FOR SELECT TO authenticated USING (public.get_auth_role() IN ('president', 'nazim_e_taleemaat'));

CREATE POLICY "enrollments_select_teacher" ON public.class_enrollments
FOR SELECT TO authenticated USING (public.is_teacher_assigned_to_class(class_id));

-- Attendance
CREATE POLICY "attendance_select_own" ON public.attendance_records
FOR SELECT TO authenticated USING (student_id = public.get_auth_student_id());

CREATE POLICY "attendance_select_teacher" ON public.attendance_records
FOR SELECT TO authenticated USING (public.is_teacher_assigned_to_class(class_id));

CREATE POLICY "attendance_insert_teacher" ON public.attendance_records
FOR INSERT TO authenticated
WITH CHECK (
  public.is_teacher_assigned_to_class(class_id)
  OR public.get_auth_role() IN ('president', 'nazim_e_taleemaat')
);

CREATE POLICY "attendance_select_administrative" ON public.attendance_records
FOR SELECT TO authenticated USING (public.get_auth_role() IN ('president', 'nazim_e_taleemaat'));

-- Teachers
CREATE POLICY "teachers_select_active" ON public.teachers
FOR SELECT TO authenticated USING (is_active = true);

CREATE POLICY "teachers_select_own" ON public.teachers
FOR SELECT TO authenticated USING (profile_id = auth.uid());

CREATE POLICY "teachers_select_academic_supervision" ON public.teachers
FOR SELECT TO authenticated USING (public.get_auth_role() IN ('president', 'nazim_e_taleemaat'));

-- Profiles
CREATE POLICY "profiles_select_own" ON public.profiles
FOR SELECT TO authenticated USING (id = auth.uid());

-- Anti-privilege-escalation: role and is_active are immutable through user self updates
CREATE POLICY "profiles_update_own" ON public.profiles
FOR UPDATE TO authenticated
USING (id = auth.uid())
WITH CHECK (
  id = auth.uid()
  AND role = (SELECT p.role FROM public.profiles p WHERE p.id = auth.uid())
  AND is_active = (SELECT p.is_active FROM public.profiles p WHERE p.id = auth.uid())
);

CREATE POLICY "profiles_select_president" ON public.profiles
FOR SELECT TO authenticated USING (public.get_auth_role() = 'president');

CREATE POLICY "profiles_select_academic_coordination" ON public.profiles
FOR SELECT TO authenticated
USING (
  public.get_auth_role() = 'nazim_e_taleemaat'
  AND role IN ('teacher', 'student', 'alima')
  AND is_active = true
);

CREATE POLICY "profiles_select_teacher_students" ON public.profiles
FOR SELECT TO authenticated
USING (
  public.get_auth_role() IN ('teacher', 'alima')
  AND EXISTS (
    SELECT 1 FROM public.students s
    WHERE s.profile_id = profiles.id
      AND public.is_teacher_of_student(s.id)
  )
);

-- Sanitized Academic Student View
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

-- Classes: Enable RLS and protect internal meeting_link from direct client query
ALTER TABLE public.classes ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "classes_select_authenticated" ON public.classes;
CREATE POLICY "classes_select_authenticated" ON public.classes
FOR SELECT TO authenticated USING (true);

REVOKE ALL ON public.classes FROM anon;
GRANT SELECT ON public.classes TO authenticated;
REVOKE SELECT (meeting_link) ON public.classes FROM authenticated, anon;

-- Schema privileges hardening
REVOKE CREATE ON SCHEMA public FROM PUBLIC;
REVOKE CREATE ON SCHEMA public FROM anon;
REVOKE CREATE ON SCHEMA public FROM authenticated;
