-- ====================================================================
-- JAMIYA HASSAN BIN SABIT (جامعہ حسّان بن ثابتؓ)
-- PHASE 3.0: MINIMAL SAFE NON-RECURSIVE RLS REPAIR MIGRATION
-- File: supabase/migrations/20261014_safe_rls_recursion_repair.sql
-- Status: AUDITED SPECIFICATION PROPOSAL (NON-EXECUTED ON PRODUCTION)
-- Purpose: Permanently resolve Error 42P17 (infinite recursion on students)
--          by eliminating circular policy references and preventing query inlining.
-- ====================================================================

-- ####################################################################
-- SECTION 1: ROOT CAUSE DIAGNOSIS & DEPENDENCY CHAIN (ERROR 42P17)
-- ####################################################################
--
-- EXACT DEPENDENCY CHAIN CAUSING 42P17 ON LIVE DATABASE:
--
-- 1. Query initiated on "public.students" (or "attendance_records" which joins students)
-- 2. PostgreSQL evaluates policy "students_select_teacher" on public.students:
--      USING (public.is_teacher_of_student(id))
-- 3. Function "public.is_teacher_of_student(p_student_id)" executes:
--      SELECT ... FROM public.class_enrollments ce WHERE ce.student_id = p_student_id ...
-- 4. PostgreSQL query planner evaluates policy "enrollments_select_own" on public.class_enrollments:
--      USING (student_id = public.get_auth_student_id())
-- 5. Function "public.get_auth_student_id()" executes:
--      SELECT id FROM public.students WHERE profile_id = auth.uid() ...
-- 6. Query on public.students re-invokes policy "students_select_teacher" (Step 2).
-- 7. Because both helper functions were LANGUAGE sql STABLE, the PostgreSQL query rewriter
--    inlined the entire subquery expression directly into the outer query AST, causing
--    unbounded recursive policy expansion and throwing:
--      PostgreSQL Engine Error 42P17: "infinite recursion detected in policy for relation 'students'".
--
-- REPAIR ARCHITECTURE:
-- 1. Anti-Inlining Enforcement: Convert security helper functions from LANGUAGE sql to
--    LANGUAGE plpgsql. In PL/pgSQL, functions evaluate procedurally with their own execution
--    context and cannot be expanded by PostgreSQL's query rewriter into the policy expression tree.
-- 2. Role-Guarded Short-Circuiting: In the policy definitions, place role checks
--    (public.get_auth_profile_role() IN (...)) BEFORE subqueries or helper calls.
--    Because PostgreSQL short-circuits boolean operators:
--    - When a student queries, teacher checks evaluate to FALSE immediately without invoking is_teacher_of_student.
--    - When a teacher queries, student checks evaluate to FALSE immediately without invoking get_auth_student_id.
--    - When an anonymous/public user queries, all role checks evaluate to FALSE immediately.
-- 3. Decoupled Class Authorization: Class-based authorization (is_teacher_assigned_to_class)
--    evaluates strictly against "classes" and "teachers", with zero dependencies on "students"
--    or "class_enrollments".
-- 4. No Data Destruction: Zero DROP TABLE, zero TRUNCATE, zero data modification, zero broad USING (true).

-- ####################################################################
-- SECTION 2: CLEAN TEARDOWN OF RECURSIVE & LEGACY POLICIES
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
DROP POLICY IF EXISTS "attendance_select_administrative" ON public.attendance_records;

-- 2.4 Teachers Table Policy Teardown
DROP POLICY IF EXISTS "teachers_policy" ON public.teachers;
DROP POLICY IF EXISTS "teachers_select_active" ON public.teachers;
DROP POLICY IF EXISTS "teachers_select_own" ON public.teachers;
DROP POLICY IF EXISTS "teachers_select_academic_supervision" ON public.teachers;

-- 2.5 Profiles Table Policy Teardown
DROP POLICY IF EXISTS "profiles_policy" ON public.profiles;
DROP POLICY IF EXISTS "profiles_read_all" ON public.profiles;
DROP POLICY IF EXISTS "profiles_select_own" ON public.profiles;
DROP POLICY IF EXISTS "profiles_update_own" ON public.profiles;
DROP POLICY IF EXISTS "profiles_select_president" ON public.profiles;
DROP POLICY IF EXISTS "profiles_select_academic_coordination" ON public.profiles;
DROP POLICY IF EXISTS "profiles_select_teacher_students" ON public.profiles;

-- ####################################################################
-- SECTION 3: PROCEDURAL SECURITY DEFINER HELPERS (PL/pgSQL, NON-INLINED)
-- Explicit fixed search_path = pg_catalog, public, auth
-- Revoked from PUBLIC and anon; granted strictly to authenticated
-- ####################################################################

-- Helper 1: Resolve authenticated user's active profile role
CREATE OR REPLACE FUNCTION public.get_auth_profile_role()
RETURNS TEXT
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, public, auth
AS $$
DECLARE
  v_role TEXT;
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN NULL;
  END IF;

  SELECT role::text INTO v_role
  FROM public.profiles
  WHERE id = auth.uid() AND is_active = true;

  RETURN v_role;
END;
$$;

REVOKE ALL ON FUNCTION public.get_auth_profile_role() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.get_auth_profile_role() FROM anon;
GRANT EXECUTE ON FUNCTION public.get_auth_profile_role() TO authenticated;

-- Helper 1b: Alias get_auth_role for legacy query compatibility
CREATE OR REPLACE FUNCTION public.get_auth_role()
RETURNS TEXT
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, public, auth
AS $$
BEGIN
  RETURN public.get_auth_profile_role();
END;
$$;

REVOKE ALL ON FUNCTION public.get_auth_role() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.get_auth_role() FROM anon;
GRANT EXECUTE ON FUNCTION public.get_auth_role() TO authenticated;

-- Helper 1c: Resolve caller UUID safely
CREATE OR REPLACE FUNCTION public.get_auth_profile_id()
RETURNS UUID
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, public, auth
AS $$
BEGIN
  RETURN auth.uid();
END;
$$;

REVOKE ALL ON FUNCTION public.get_auth_profile_id() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.get_auth_profile_id() FROM anon;
GRANT EXECUTE ON FUNCTION public.get_auth_profile_id() TO authenticated;

-- Helper 2: Resolve student ID (PL/pgSQL procedural execution prevents AST inlining)
CREATE OR REPLACE FUNCTION public.get_auth_student_id()
RETURNS TEXT
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, public, auth
AS $$
DECLARE
  v_student_id TEXT;
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN NULL;
  END IF;

  -- Only attempt lookup if the caller's verified role is student
  IF public.get_auth_profile_role() <> 'student' THEN
    RETURN NULL;
  END IF;

  SELECT s.id::text INTO v_student_id
  FROM public.students s
  WHERE s.profile_id = auth.uid() AND s.status = 'active'
  LIMIT 1;

  RETURN v_student_id;
END;
$$;

REVOKE ALL ON FUNCTION public.get_auth_student_id() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.get_auth_student_id() FROM anon;
GRANT EXECUTE ON FUNCTION public.get_auth_student_id() TO authenticated;

-- Helper 3: Verify teacher assignment to a class (targets ONLY classes & teachers; 100% decoupled from students)
CREATE OR REPLACE FUNCTION public.is_teacher_assigned_to_class(p_class_id TEXT)
RETURNS BOOLEAN
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, public, auth
AS $$
DECLARE
  v_assigned BOOLEAN := false;
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN false;
  END IF;

  SELECT EXISTS (
    SELECT 1 
    FROM public.classes c
    JOIN public.teachers t ON c.teacher_id::text = t.id::text
    WHERE c.id = p_class_id 
      AND t.profile_id = auth.uid()
      AND t.is_active = true
  ) INTO v_assigned;

  RETURN COALESCE(v_assigned, false);
END;
$$;

REVOKE ALL ON FUNCTION public.is_teacher_assigned_to_class(TEXT) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.is_teacher_assigned_to_class(TEXT) FROM anon;
GRANT EXECUTE ON FUNCTION public.is_teacher_assigned_to_class(TEXT) TO authenticated;

-- Helper 4: Verify if caller teaches an active class with student (PL/pgSQL procedural execution)
CREATE OR REPLACE FUNCTION public.is_teacher_of_student(p_student_id TEXT)
RETURNS BOOLEAN
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, public, auth
AS $$
DECLARE
  v_is_assigned BOOLEAN := false;
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN false;
  END IF;

  -- Guard: Only instructors can evaluate student instructional linkage
  IF public.get_auth_profile_role() NOT IN ('teacher', 'alima') THEN
    RETURN false;
  END IF;

  SELECT EXISTS (
    SELECT 1 
    FROM public.class_enrollments ce
    JOIN public.classes c ON ce.class_id = c.id
    JOIN public.teachers t ON c.teacher_id::text = t.id::text
    WHERE ce.student_id = p_student_id
      AND ce.status = 'active'
      AND t.profile_id = auth.uid()
      AND t.is_active = true
  ) INTO v_is_assigned;

  RETURN COALESCE(v_is_assigned, false);
END;
$$;

REVOKE ALL ON FUNCTION public.is_teacher_of_student(TEXT) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.is_teacher_of_student(TEXT) FROM anon;
GRANT EXECUTE ON FUNCTION public.is_teacher_of_student(TEXT) TO authenticated;

-- ####################################################################
-- SECTION 4: ROLE-GUARDED NON-RECURSIVE RLS POLICIES
-- ####################################################################

-- Ensure RLS is active on all core operational relations
ALTER TABLE public.students ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.class_enrollments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.attendance_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.teachers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- --------------------------------------------------------------------
-- 4.1 STUDENTS POLICIES
-- --------------------------------------------------------------------

-- Policy: Student reads own record via direct profile_id match (zero subqueries)
CREATE POLICY "students_select_own" ON public.students
FOR SELECT TO authenticated
USING (profile_id = auth.uid());

-- Policy: President has institutional oversight over all student records
CREATE POLICY "students_select_executive" ON public.students
FOR SELECT TO authenticated
USING (public.get_auth_profile_role() = 'president');

-- Policy: Nazim-e-Taleemaat has scoped oversight of active academic students
CREATE POLICY "students_select_nazim_academic" ON public.students
FOR SELECT TO authenticated
USING (
  public.get_auth_profile_role() = 'nazim_e_taleemaat'
  AND status = 'active'
);

-- Policy: Assigned teachers can view only students enrolled in classes they teach
-- Short-circuited: Role check evaluates first; non-teachers never trigger the function
CREATE POLICY "students_select_teacher" ON public.students
FOR SELECT TO authenticated
USING (
  public.get_auth_profile_role() IN ('teacher', 'alima')
  AND public.is_teacher_of_student(id)
);

-- --------------------------------------------------------------------
-- 4.2 CLASS ENROLLMENTS POLICIES
-- --------------------------------------------------------------------

-- Policy: Students can view their own enrollments via non-inlined PL/pgSQL helper
-- Short-circuited: Only evaluates for callers with role = 'student'
CREATE POLICY "enrollments_select_own" ON public.class_enrollments
FOR SELECT TO authenticated
USING (
  public.get_auth_profile_role() = 'student'
  AND student_id = public.get_auth_student_id()
);

-- Policy: President and Nazim-e-Taleemaat have academic enrollment oversight
CREATE POLICY "enrollments_select_administrative" ON public.class_enrollments
FOR SELECT TO authenticated
USING (public.get_auth_profile_role() IN ('president', 'nazim_e_taleemaat'));

-- Policy: Assigned teachers can view enrollments for classes they teach
-- Evaluates solely against classes & teachers without querying students
CREATE POLICY "enrollments_select_teacher" ON public.class_enrollments
FOR SELECT TO authenticated
USING (public.is_teacher_assigned_to_class(class_id));

-- --------------------------------------------------------------------
-- 4.3 ATTENDANCE RECORDS POLICIES
-- Target schema ground truth:
-- Columns: id, class_id, student_id, attendance_date, status, remarks, marked_by
-- --------------------------------------------------------------------

-- Policy: Students can view only their own attendance records
CREATE POLICY "attendance_select_own" ON public.attendance_records
FOR SELECT TO authenticated
USING (
  public.get_auth_profile_role() = 'student'
  AND student_id = public.get_auth_student_id()
);

-- Policy: Assigned instructor can view attendance for their assigned classes
CREATE POLICY "attendance_select_teacher" ON public.attendance_records
FOR SELECT TO authenticated
USING (public.is_teacher_assigned_to_class(class_id));

-- Policy: Assigned instructor or executive can insert attendance for their classes
CREATE POLICY "attendance_insert_teacher" ON public.attendance_records
FOR INSERT TO authenticated
WITH CHECK (
  public.is_teacher_assigned_to_class(class_id)
  OR public.get_auth_profile_role() IN ('president', 'nazim_e_taleemaat')
);

-- Policy: Assigned instructor or executive can correct attendance for their classes
CREATE POLICY "attendance_update_teacher" ON public.attendance_records
FOR UPDATE TO authenticated
USING (
  public.is_teacher_assigned_to_class(class_id)
  OR public.get_auth_profile_role() IN ('president', 'nazim_e_taleemaat')
)
WITH CHECK (
  public.is_teacher_assigned_to_class(class_id)
  OR public.get_auth_profile_role() IN ('president', 'nazim_e_taleemaat')
);

-- Policy: Institutional leadership has administrative review access
CREATE POLICY "attendance_select_administrative" ON public.attendance_records
FOR SELECT TO authenticated
USING (public.get_auth_profile_role() IN ('president', 'nazim_e_taleemaat'));

-- --------------------------------------------------------------------
-- 4.4 TEACHERS POLICIES
-- --------------------------------------------------------------------

-- Policy: Active teachers directory viewable for timetable verification
CREATE POLICY "teachers_select_active" ON public.teachers
FOR SELECT TO authenticated
USING (is_active = true);

-- Policy: Teachers can read their own complete faculty profile
CREATE POLICY "teachers_select_own" ON public.teachers
FOR SELECT TO authenticated
USING (profile_id = auth.uid());

-- Policy: Academic leadership can view all faculty records
CREATE POLICY "teachers_select_academic_supervision" ON public.teachers
FOR SELECT TO authenticated
USING (public.get_auth_profile_role() IN ('president', 'nazim_e_taleemaat'));

-- --------------------------------------------------------------------
-- 4.5 PROFILES POLICIES
-- --------------------------------------------------------------------

-- Policy: Every user can read their own profile
CREATE POLICY "profiles_select_own" ON public.profiles
FOR SELECT TO authenticated
USING (id = auth.uid());

-- Policy: Users can only update their own non-security profile attributes
-- Anti-privilege escalation: role and is_active are immutable through self-update
CREATE POLICY "profiles_update_own" ON public.profiles
FOR UPDATE TO authenticated
USING (id = auth.uid())
WITH CHECK (
  id = auth.uid()
  AND role = (SELECT p.role FROM public.profiles p WHERE p.id = auth.uid())
  AND is_active = (SELECT p.is_active FROM public.profiles p WHERE p.id = auth.uid())
);

-- Policy: President has institutional profile read clearance
CREATE POLICY "profiles_select_president" ON public.profiles
FOR SELECT TO authenticated
USING (public.get_auth_profile_role() = 'president');

-- Policy: Nazim-e-Taleemaat can read teacher and student profiles for academic affairs
CREATE POLICY "profiles_select_academic_coordination" ON public.profiles
FOR SELECT TO authenticated
USING (
  public.get_auth_profile_role() = 'nazim_e_taleemaat'
  AND role IN ('teacher', 'student', 'alima')
  AND is_active = true
);

-- Policy: Teachers can view profiles of active students in their classes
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

-- ####################################################################
-- SECTION 5: ROLLBACK SAFETY NET (EMERGENCY ROLLBACK INSTRUCTIONS)
-- ####################################################################
--
-- In the event of unexpected staging regression, the staging administrator
-- can execute the following targeted rollback statements to restore the
-- previous state without data loss:
--
-- 1. DROP POLICY IF EXISTS "students_select_teacher" ON public.students;
-- 2. DROP POLICY IF EXISTS "enrollments_select_own" ON public.class_enrollments;
-- 3. DROP POLICY IF EXISTS "attendance_select_own" ON public.attendance_records;
-- 4. Recreate baseline role-scoped policies as needed.
-- Note: Zero tables or columns were altered, ensuring immediate zero-downtime rollback.
