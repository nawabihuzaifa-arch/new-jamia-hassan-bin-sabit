-- ====================================================================
-- JAMIYA HASSAN BIN SABIT (جامعہ حسّان بن ثابتؓ)
-- COMPREHENSIVE SAFE RLS REMEDIATION SPECIFICATION & DRAFT PLAN (REV 2)
-- File: supabase/migrations/20261022_draft_safe_rls_remediation_plan.sql
-- Status: REVIEW-ONLY SPECIFICATION (DO NOT EXECUTE ON PRODUCTION)
-- Precondition: Strict execution blocked until disposable staging is configured.
-- Ground Truth: Audited against live PostgreSQL schema for relation columns.
-- ====================================================================

-- ####################################################################
-- SECTION 1: SYSTEM ARCHITECTURE & ROOT CAUSE ANALYSIS
-- ####################################################################
--
-- 1. ERROR 42P17 (INFINITE RECURSION) ROOT CAUSE:
--    In PostgreSQL, Row-Level Security policies are evaluated as filter
--    expressions during query tree rewriting. If relation A's policy
--    queries relation B, and relation B's policy queries relation A,
--    the query rewriter detects an unbounded recursive cycle and aborts
--    with engine error 42P17.
--
--    Why the earlier proposal (20261014_safe_rls_recursion_repair.sql)
--    was insufficient:
--    a) SECURITY DEFINER does not bypass RLS in PostgreSQL unless the
--       executing role holds the BYPASSRLS attribute (superuser only).
--       Internal SQL statements inside helper functions still invoke RLS.
--    b) PostgreSQL's query optimizer does NOT enforce left-to-right
--       short-circuiting of boolean operators (AND / OR). Subexpressions
--       are reordered based on cost estimation.
--    c) Multiple permissive policies on a table are combined with OR.
--       Evaluating any query on students triggers evaluation of the teacher
--       policy branch, which queries class_enrollments, which in turn queries
--       students, completing the cycle.
--    d) fee_payments and attendance_records inherit the identical 42P17
--       error because their policies join or subquery students.
--
--    MATHEMATICAL REMEDIATION DESIGN (DIRECTED ACYCLIC GRAPH):
--    To eliminate recursion with mathematical certainty, the policy
--    dependency graph must be strictly acyclic (DAG):
--      profiles (depth 0: checks auth.uid() directly)
--        ^
--      students (depth 1: checks profile_id = auth.uid() or get_auth_role())
--        ^
--      class_enrollments (depth 2: checks student_id against students, classes)
--        ^
--      attendance_records & fee_payments (depth 3: checks enrollments / classes)
--
--    CRITICAL RULE: The "students" table policy NEVER references
--    class_enrollments, attendance_records, or fee_payments.
--    Teachers access their assigned students via an authorized View (public.assigned_class_roster),
--    ensuring the out-degree of the "students" relation in the policy graph is 0.
--
-- 2. LIVE COLUMN GROUND TRUTH AUDIT (POSTGREST VALIDATED):
--    - students: id, profile_id, name, father_name, address, course_id, status, is_alima, created_at, updated_at
--    - teachers: id, profile_id, employee_code, name, name_urdu, qualification, qualification_urdu, specialization, is_online_teacher, is_offline_teacher, is_alima_teacher, avatar_url, created_at, updated_at (NOTE: is_active is in profiles)
--    - class_enrollments: id, class_id, student_id, enrolled_at (NOTE: status does NOT exist)
--    - attendance_records: id, class_id, student_id, attendance_date, status, remarks, marked_by
--    - classes: id, course_id, course_name, course_name_urdu, group_name, teacher_id, teacher_name, teacher_name_urdu, class_type, room_location, meeting_link, date, start_time, end_time, schedule_days, status, created_at, updated_at
--    - fee_payments: id, student_id, amount, payment_date, payment_method, status, fee_type, created_at
--    - profiles: id, full_name, role, phone, is_active, created_at, updated_at
--    - institution_profile: id, name, name_urdu, motto, arabic_quote, quote_meaning, phone, whatsapp, address, email, established, president_name, president_name_urdu, president_title, president_title_urdu, logo_url, president_photo_url, hijri_offset_days, created_at, updated_at
--
-- ####################################################################


-- ####################################################################
-- SECTION 2: TEARDOWN OF VULNERABLE & RECURSIVE POLICIES
-- ####################################################################

-- 2.1 Students Table Policy Teardown
DROP POLICY IF EXISTS "students_policy" ON public.students;
DROP POLICY IF EXISTS "students_read_policy" ON public.students;
DROP POLICY IF EXISTS "students_select_policy" ON public.students;
DROP POLICY IF EXISTS "students_read_clean" ON public.students;
DROP POLICY IF EXISTS "students_select_own" ON public.students;
DROP POLICY IF EXISTS "students_select_administrative" ON public.students;
DROP POLICY IF EXISTS "students_select_executive" ON public.students;
DROP POLICY IF EXISTS "students_select_nazim_academic" ON public.students;
DROP POLICY IF EXISTS "students_select_teacher" ON public.students;
DROP POLICY IF EXISTS "students_select_president" ON public.students;

-- 2.2 Class Enrollments Table Policy Teardown
DROP POLICY IF EXISTS "enrollments_policy" ON public.class_enrollments;
DROP POLICY IF EXISTS "enrollments_read_policy" ON public.class_enrollments;
DROP POLICY IF EXISTS "enrollments_select_policy" ON public.class_enrollments;
DROP POLICY IF EXISTS "enrollments_read_clean" ON public.class_enrollments;
DROP POLICY IF EXISTS "enrollments_select_own" ON public.class_enrollments;
DROP POLICY IF EXISTS "enrollments_select_administrative" ON public.class_enrollments;
DROP POLICY IF EXISTS "enrollments_select_teacher" ON public.class_enrollments;

-- 2.3 Attendance Records Table Policy Teardown
DROP POLICY IF EXISTS "attendance_policy" ON public.attendance_records;
DROP POLICY IF EXISTS "attendance_read_policy" ON public.attendance_records;
DROP POLICY IF EXISTS "attendance_select_policy" ON public.attendance_records;
DROP POLICY IF EXISTS "attendance_select_own" ON public.attendance_records;
DROP POLICY IF EXISTS "attendance_select_teacher" ON public.attendance_records;
DROP POLICY IF EXISTS "attendance_insert_teacher" ON public.attendance_records;
DROP POLICY IF EXISTS "attendance_update_teacher" ON public.attendance_records;
DROP POLICY IF EXISTS "attendance_insert_authorized" ON public.attendance_records;
DROP POLICY IF EXISTS "attendance_update_authorized" ON public.attendance_records;
DROP POLICY IF EXISTS "attendance_select_administrative" ON public.attendance_records;

-- 2.4 Fee Payments Table Policy Teardown
DROP POLICY IF EXISTS "fee_payments_select_own" ON public.fee_payments;
DROP POLICY IF EXISTS "fee_payments_select_administrative" ON public.fee_payments;
DROP POLICY IF EXISTS "fee_payments_select_financial" ON public.fee_payments;
DROP POLICY IF EXISTS "fee_payments_policy" ON public.fee_payments;

-- 2.5 Teachers Table Policy Teardown
DROP POLICY IF EXISTS "teachers_policy" ON public.teachers;
DROP POLICY IF EXISTS "teachers_select_active" ON public.teachers;
DROP POLICY IF EXISTS "teachers_select_own" ON public.teachers;
DROP POLICY IF EXISTS "teachers_select_academic_supervision" ON public.teachers;
DROP POLICY IF EXISTS "teachers_select_management" ON public.teachers;

-- 2.6 Institution Profile Policy Teardown
DROP POLICY IF EXISTS "institution_profile_select_public" ON public.institution_profile;
DROP POLICY IF EXISTS "institution_profile_update_president" ON public.institution_profile;
DROP POLICY IF EXISTS "institution_profile_president_update" ON public.institution_profile;


-- ####################################################################
-- SECTION 3: IMMUTABLE HELPER FUNCTIONS (STRICT SEARCH PATH & OWNER)
-- ####################################################################

-- Helper 1: get_auth_role()
-- Resolves active role from profiles (references auth.uid() only)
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

ALTER FUNCTION public.get_auth_role() OWNER TO postgres;
REVOKE ALL ON FUNCTION public.get_auth_role() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.get_auth_role() FROM anon;
GRANT EXECUTE ON FUNCTION public.get_auth_role() TO authenticated;

-- Helper 2: get_auth_student_id()
-- Resolves the active student ID for the authenticated caller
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

ALTER FUNCTION public.get_auth_student_id() OWNER TO postgres;
REVOKE ALL ON FUNCTION public.get_auth_student_id() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.get_auth_student_id() FROM anon;
GRANT EXECUTE ON FUNCTION public.get_auth_student_id() TO authenticated;

-- Helper 3: is_teacher_assigned_to_class()
-- Evaluates teacher assignment solely through classes, teachers and profiles (ZERO student dependencies)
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
    JOIN public.profiles p ON t.profile_id = p.id
    WHERE c.id = p_class_id 
      AND t.profile_id = auth.uid()
      AND p.is_active = true
  );
$$;

ALTER FUNCTION public.is_teacher_assigned_to_class(TEXT) OWNER TO postgres;
REVOKE ALL ON FUNCTION public.is_teacher_assigned_to_class(TEXT) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.is_teacher_assigned_to_class(TEXT) FROM anon;
GRANT EXECUTE ON FUNCTION public.is_teacher_assigned_to_class(TEXT) TO authenticated;


-- ####################################################################
-- SECTION 4: STRICT ACYCLIC RLS POLICIES (ZERO RECURSION)
-- ####################################################################

-- --------------------------------------------------------------------
-- 4.1 STUDENTS TABLE (ZERO DEPENDENCIES ON OTHER RELATIONS)
-- --------------------------------------------------------------------
ALTER TABLE public.students ENABLE ROW LEVEL SECURITY;

-- Students view their own record
CREATE POLICY "students_select_own" ON public.students
FOR SELECT TO authenticated
USING (profile_id = auth.uid());

-- President has institutional oversight over all student records
CREATE POLICY "students_select_president" ON public.students
FOR SELECT TO authenticated
USING (public.get_auth_role() = 'president');

-- Nazim-e-Taleemaat has academic supervision over active students
CREATE POLICY "students_select_nazim_academic" ON public.students
FOR SELECT TO authenticated
USING (
  public.get_auth_role() = 'nazim_e_taleemaat'
  AND status = 'active'
);

-- Note: We deliberately DO NOT attach a teacher subquery policy to public.students.
-- Teachers access assigned student rosters through the authorized View (public.assigned_class_roster).
-- This guarantees the out-degree of public.students in the RLS graph is exactly 0.

-- --------------------------------------------------------------------
-- 4.2 CLASS ENROLLMENTS TABLE
-- --------------------------------------------------------------------
ALTER TABLE public.class_enrollments ENABLE ROW LEVEL SECURITY;

-- Students view their own enrollments
CREATE POLICY "enrollments_select_own" ON public.class_enrollments
FOR SELECT TO authenticated
USING (
  student_id = public.get_auth_student_id()
);

-- Administrative & academic leadership oversight
CREATE POLICY "enrollments_select_administrative" ON public.class_enrollments
FOR SELECT TO authenticated
USING (public.get_auth_role() IN ('president', 'nazim_e_taleemaat'));

-- Assigned teachers view enrollments for classes they teach
CREATE POLICY "enrollments_select_teacher" ON public.class_enrollments
FOR SELECT TO authenticated
USING (public.is_teacher_assigned_to_class(class_id));

-- --------------------------------------------------------------------
-- 4.3 ATTENDANCE RECORDS TABLE
-- --------------------------------------------------------------------
ALTER TABLE public.attendance_records ENABLE ROW LEVEL SECURITY;

-- Students view only their own attendance records
CREATE POLICY "attendance_select_own" ON public.attendance_records
FOR SELECT TO authenticated
USING (
  student_id = public.get_auth_student_id()
);

-- Assigned teacher views attendance for their assigned classes
CREATE POLICY "attendance_select_teacher" ON public.attendance_records
FOR SELECT TO authenticated
USING (public.is_teacher_assigned_to_class(class_id));

-- Assigned teacher or President/Nazim inserts attendance
CREATE POLICY "attendance_insert_authorized" ON public.attendance_records
FOR INSERT TO authenticated
WITH CHECK (
  public.is_teacher_assigned_to_class(class_id)
  OR public.get_auth_role() IN ('president', 'nazim_e_taleemaat')
);

-- Assigned teacher or President/Nazim corrects attendance
CREATE POLICY "attendance_update_authorized" ON public.attendance_records
FOR UPDATE TO authenticated
USING (
  public.is_teacher_assigned_to_class(class_id)
  OR public.get_auth_role() IN ('president', 'nazim_e_taleemaat')
)
WITH CHECK (
  public.is_teacher_assigned_to_class(class_id)
  OR public.get_auth_role() IN ('president', 'nazim_e_taleemaat')
);

-- Institutional administrative oversight
CREATE POLICY "attendance_select_administrative" ON public.attendance_records
FOR SELECT TO authenticated
USING (public.get_auth_role() IN ('president', 'nazim_e_taleemaat'));

-- --------------------------------------------------------------------
-- 4.4 FEE PAYMENTS TABLE
-- --------------------------------------------------------------------
ALTER TABLE public.fee_payments ENABLE ROW LEVEL SECURITY;

-- Students view only their own fee receipts
CREATE POLICY "fee_payments_select_own" ON public.fee_payments
FOR SELECT TO authenticated
USING (
  student_id = public.get_auth_student_id()
);

-- Financial administrative oversight (President & Accountant only; Nazim-e-Taleemaat strictly excluded)
CREATE POLICY "fee_payments_select_financial" ON public.fee_payments
FOR SELECT TO authenticated
USING (public.get_auth_role() IN ('president', 'accountant'));


-- ####################################################################
-- SECTION 5: SANITIZED VIEWS & ROSTERS
-- ####################################################################

-- 5.1 Assigned Class Roster View (for Teachers & Nazim-e-Taleemaat)
-- This view allows authorized teachers to view their assigned class rosters
-- with caller filtering built directly into the WHERE clause, preventing RLS recursion.
CREATE OR REPLACE VIEW public.assigned_class_roster AS
SELECT 
  ce.id AS enrollment_id,
  ce.class_id,
  c.course_id,
  c.course_name,
  c.group_name,
  s.id AS student_id,
  s.name AS student_name,
  s.father_name,
  s.is_alima,
  ce.enrolled_at
FROM public.class_enrollments ce
JOIN public.classes c ON ce.class_id = c.id
JOIN public.teachers t ON c.teacher_id::text = t.id::text
JOIN public.students s ON ce.student_id = s.id
WHERE (
  public.get_auth_role() IN ('president', 'nazim_e_taleemaat')
  OR (
    public.get_auth_role() IN ('teacher', 'alima') 
    AND t.profile_id = auth.uid()
  )
);

ALTER VIEW public.assigned_class_roster OWNER TO postgres;
REVOKE ALL ON public.assigned_class_roster FROM PUBLIC;
REVOKE ALL ON public.assigned_class_roster FROM anon;
GRANT SELECT ON public.assigned_class_roster TO authenticated;

-- 5.2 Public Teachers Directory View (Shields profile_id & employee_code)
CREATE OR REPLACE VIEW public.public_teachers_directory AS
SELECT 
  t.id,
  t.name,
  t.name_urdu,
  t.qualification,
  t.qualification_urdu,
  t.specialization,
  t.is_online_teacher,
  t.is_offline_teacher,
  t.is_alima_teacher,
  t.avatar_url
FROM public.teachers t
JOIN public.profiles p ON t.profile_id = p.id
WHERE p.is_active = true;

ALTER VIEW public.public_teachers_directory OWNER TO postgres;
GRANT SELECT ON public.public_teachers_directory TO anon, authenticated;

-- Hardening direct access to teachers table:
ALTER TABLE public.teachers ENABLE ROW LEVEL SECURITY;
REVOKE SELECT ON public.teachers FROM anon, PUBLIC;
GRANT SELECT ON public.teachers TO authenticated;

CREATE POLICY "teachers_select_own" ON public.teachers
FOR SELECT TO authenticated
USING (profile_id = auth.uid());

CREATE POLICY "teachers_select_management" ON public.teachers
FOR SELECT TO authenticated
USING (public.get_auth_role() IN ('president', 'nazim_e_taleemaat'));


-- ####################################################################
-- SECTION 6: CLASSES TABLE MEETING LINK COLUMN-LEVEL SECURITY
-- ####################################################################

ALTER TABLE public.classes ENABLE ROW LEVEL SECURITY;

-- Revoke SELECT on sensitive meeting_link column from general callers
REVOKE SELECT (meeting_link) ON public.classes FROM anon, authenticated, PUBLIC;

-- Allow public read of schedule and timetable attributes
GRANT SELECT (
  id, course_id, course_name, course_name_urdu, group_name,
  teacher_id, teacher_name, teacher_name_urdu, class_type,
  room_location, date, start_time, end_time, schedule_days,
  status, created_at, updated_at
) ON public.classes TO anon, authenticated;

-- Public timetable policy
DROP POLICY IF EXISTS "classes_select_timetable" ON public.classes;
CREATE POLICY "classes_select_timetable" ON public.classes
FOR SELECT TO anon, authenticated
USING (true);

-- Authorized Meeting Link Resolution Function
CREATE OR REPLACE FUNCTION public.get_class_meeting_link(p_class_id TEXT)
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, auth
AS $$
DECLARE
  v_caller_uid UUID;
  v_caller_role TEXT;
  v_meeting_link TEXT;
  v_is_alima_class BOOLEAN := false;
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

  -- 3. Ordinary legacy 'nazim' accounts have strictly zero meeting clearance
  IF v_caller_role = 'nazim' THEN
    RAISE EXCEPTION '42501: Legacy ordinary Nazim accounts have no management or meeting link clearance' USING ERRCODE = '42501';
  END IF;

  -- 4. Authoritative class lookup
  SELECT 
    c.meeting_link,
    (COALESCE(c.course_id = 'alima-course', false) OR COALESCE(c.id LIKE '%alim%', false))
  INTO v_meeting_link, v_is_alima_class
  FROM public.classes c
  WHERE c.id = p_class_id;

  IF v_meeting_link IS NULL OR trim(v_meeting_link) = '' THEN
    RAISE EXCEPTION '40400: No live meeting link registered for class %', p_class_id;
  END IF;

  -- 5. President executive oversight
  IF v_caller_role = 'president' THEN
    RETURN v_meeting_link;
  END IF;

  -- 6. Alima classes: Purdah protocol (Female faculty and enrolled female students only)
  IF v_is_alima_class THEN
    IF v_caller_role = 'nazim_e_taleemaat' THEN
      RAISE EXCEPTION '42501: Access denied: Female Alima live classes are restricted to female faculty and enrolled female students under strict Purdah protocols.' USING ERRCODE = '42501';
    END IF;

    -- Assigned Alima teacher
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

    -- Active enrolled female student
    SELECT EXISTS (
      SELECT 1 
      FROM public.class_enrollments ce
      JOIN public.students s ON ce.student_id = s.id
      WHERE ce.class_id = p_class_id 
        AND s.profile_id = v_caller_uid
        AND s.is_alima = true
    ) INTO v_is_enrolled_student;

    IF v_is_enrolled_student THEN
      RETURN v_meeting_link;
    END IF;

    RAISE EXCEPTION '42501: Access denied: Class is restricted to verified female Alima faculty and actively enrolled Alima students.' USING ERRCODE = '42501';
  END IF;

  -- 7. Regular classes
  IF v_caller_role = 'nazim_e_taleemaat' THEN
    RETURN v_meeting_link;
  END IF;

  -- Assigned teacher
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

  -- Enrolled student
  SELECT EXISTS (
    SELECT 1 
    FROM public.class_enrollments ce
    JOIN public.students s ON ce.student_id = s.id
    WHERE ce.class_id = p_class_id 
      AND s.profile_id = v_caller_uid
  ) INTO v_is_enrolled_student;

  IF v_is_enrolled_student THEN
    RETURN v_meeting_link;
  END IF;

  RAISE EXCEPTION '42501: User is not authorized to access meeting link for class %', p_class_id USING ERRCODE = '42501';
END;
$$;

ALTER FUNCTION public.get_class_meeting_link(TEXT) OWNER TO postgres;
REVOKE ALL ON FUNCTION public.get_class_meeting_link(TEXT) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.get_class_meeting_link(TEXT) FROM anon;
GRANT EXECUTE ON FUNCTION public.get_class_meeting_link(TEXT) TO authenticated;


-- ####################################################################
-- SECTION 7: INSTITUTION PROFILE HARDENING
-- ####################################################################

ALTER TABLE public.institution_profile ENABLE ROW LEVEL SECURITY;

-- Revoke write privileges from public and anon
REVOKE ALL ON public.institution_profile FROM anon, PUBLIC;
REVOKE INSERT, UPDATE, DELETE ON public.institution_profile FROM anon, PUBLIC;

-- Allow public read of institution profile
CREATE POLICY "institution_profile_select_public" ON public.institution_profile
FOR SELECT TO anon, authenticated
USING (true);

-- President alone controls institutional configuration
CREATE POLICY "institution_profile_update_president" ON public.institution_profile
FOR UPDATE TO authenticated
USING (public.get_auth_role() = 'president')
WITH CHECK (public.get_auth_role() = 'president');


-- ####################################################################
-- SECTION 8: EMERGENCY ROLLBACK PLAN
-- ####################################################################
-- If unexpected behavior occurs on staging, execute the following
-- targeted rollback steps to restore the initial state:
--
-- 1. DROP POLICY IF EXISTS "students_select_own" ON public.students;
-- 2. DROP POLICY IF EXISTS "students_select_president" ON public.students;
-- 3. DROP POLICY IF EXISTS "students_select_nazim_academic" ON public.students;
-- 4. DROP POLICY IF EXISTS "enrollments_select_own" ON public.class_enrollments;
-- 5. DROP POLICY IF EXISTS "enrollments_select_administrative" ON public.class_enrollments;
-- 6. DROP POLICY IF EXISTS "enrollments_select_teacher" ON public.class_enrollments;
-- 7. DROP POLICY IF EXISTS "attendance_select_own" ON public.attendance_records;
-- 8. DROP POLICY IF EXISTS "attendance_select_teacher" ON public.attendance_records;
-- 9. DROP POLICY IF EXISTS "attendance_insert_authorized" ON public.attendance_records;
-- 10. DROP POLICY IF EXISTS "attendance_update_authorized" ON public.attendance_records;
-- 11. DROP POLICY IF EXISTS "fee_payments_select_own" ON public.fee_payments;
-- 12. DROP POLICY IF EXISTS "fee_payments_select_financial" ON public.fee_payments;
-- 13. GRANT SELECT (meeting_link) ON public.classes TO anon, authenticated;
-- 14. DROP VIEW IF EXISTS public.assigned_class_roster;
-- 15. DROP VIEW IF EXISTS public.public_teachers_directory;
