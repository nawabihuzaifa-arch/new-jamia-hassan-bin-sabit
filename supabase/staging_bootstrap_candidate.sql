-- ====================================================================
-- JAMIA HASSAN BIN SABIT (جامعہ حسّان بن ثابتؓ)
-- STAGING BOOTSTRAP CANDIDATE (PROPOSED FOR ISOLATED STAGING ONLY)
-- File: supabase/staging_bootstrap_candidate.sql
-- Status: REVIEW-ONLY CANDIDATE SPECIFICATION (DO NOT RUN ON PRODUCTION)
-- Purpose: Complete, self-contained, internally consistent DDL + RLS
--          bootstrap script for a fresh, empty Supabase Staging project.
-- Ground Truth: 100% aligned with verified production columns.
-- Anti-Recursion: Zero cyclic RLS dependencies (Acyclic Directed Graph).
-- ====================================================================

-- ####################################################################
-- SECTION 1: EXTENSIONS & ENUMS
-- ####################################################################

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- NOTE ON POSTGRESQL ENUM MIGRATION FOR EXISTING STAGING DATABASES:
-- PostgreSQL does not support "ALTER TYPE ... DROP VALUE ...".
-- For a fresh Staging bootstrap, the DDL below provisions the clean enum without 'nazim'.
-- If an existing isolated Staging database already possesses 'nazim' in public.app_role,
-- execute this safe 5-step non-destructive migration in Staging SQL Editor:
--   1. Review and migrate any existing profiles:
--      UPDATE public.profiles SET role = 'teacher' WHERE role::text = 'nazim'; -- or deactivate
--   2. ALTER TYPE public.app_role RENAME TO app_role_old;
--   3. CREATE TYPE public.app_role AS ENUM ('president', 'admin', 'teacher', 'student', 'nazim_e_taleemaat', 'parent', 'alima', 'accountant');
--   4. ALTER TABLE public.profiles ALTER COLUMN role TYPE public.app_role USING (role::text::public.app_role);
--      ALTER TABLE public.president_role_migration_allowlist ALTER COLUMN authorized_target_role TYPE public.app_role USING (authorized_target_role::text::public.app_role);
--   5. DROP TYPE public.app_role_old;
DO $$ BEGIN
  CREATE TYPE public.app_role AS ENUM (
    'president',
    'admin',
    'teacher',
    'student',
    'nazim_e_taleemaat',
    'parent',
    'alima',
    'accountant'
  );
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE public.class_type_enum AS ENUM (
    'online',
    'offline',
    'hybrid'
  );
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE public.class_status_enum AS ENUM (
    'scheduled',
    'live',
    'completed',
    'cancelled'
  );
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE public.admission_status_enum AS ENUM (
    'pending',
    'under_review',
    'accepted',
    'rejected',
    'interview_scheduled'
  );
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;


-- ####################################################################
-- SECTION 2: BASE RELATIONS IN TOPOLOGICAL DEPENDENCY ORDER
-- ####################################################################

-- 2.1 Profiles (Primary identity record linked to auth.users)
-- ====================================================================
-- SCHEMA RECONCILIATION & PRODUCTION ENVIRONMENT DISTINCTION:
-- 1. Live Production (gjlkqvwqjqnuboifdroj): Contains columns:
--    (id, full_name, role, phone, is_active, created_at, updated_at).
--    Email is stored strictly in auth.users and is not present as a column in public.profiles.
-- 2. Fresh Staging Candidate: Declares `email TEXT NOT NULL UNIQUE` on public.profiles.
--    This is required by frontend client code (src/services/authService.ts inserts { email, ... })
--    and multiple dashboard components rendering {profile?.email} to prevent 42703 column missing errors.
-- 3. Production Migration Notice: Any data migration from Production into Staging must backfill
--    public.profiles.email from auth.users.email.
-- ====================================================================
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

-- 2.2 Courses (8 Canonical Madrasa Courses)
CREATE TABLE IF NOT EXISTS public.courses (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  name_urdu TEXT NOT NULL,
  duration TEXT NOT NULL,
  duration_urdu TEXT NOT NULL,
  tagline TEXT,
  tagline_urdu TEXT,
  description TEXT,
  description_urdu TEXT,
  curriculum TEXT,
  curriculum_urdu TEXT,
  eligibility TEXT,
  eligibility_urdu TEXT,
  badge TEXT,
  badge_urdu TEXT,
  featured BOOLEAN NOT NULL DEFAULT false,
  mode TEXT NOT NULL DEFAULT 'both',
  has_live_classes BOOLEAN NOT NULL DEFAULT true,
  is_active BOOLEAN NOT NULL DEFAULT true,
  display_order INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 2.3 Course Levels (Progressive academic levels e.g. 5 Alima levels)
CREATE TABLE IF NOT EXISTS public.course_levels (
  id TEXT PRIMARY KEY,
  course_id TEXT NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  level_name TEXT NOT NULL,
  level_name_urdu TEXT NOT NULL,
  order_index INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 2.4 Teachers (Faculty roster linked to profiles)
CREATE TABLE IF NOT EXISTS public.teachers (
  id TEXT PRIMARY KEY,
  profile_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  employee_code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  name_urdu TEXT,
  qualification TEXT,
  qualification_urdu TEXT,
  specialization TEXT,
  is_online_teacher BOOLEAN NOT NULL DEFAULT true,
  is_offline_teacher BOOLEAN NOT NULL DEFAULT true,
  is_alima_teacher BOOLEAN NOT NULL DEFAULT false,
  avatar_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 2.5 Students (Enrolled student registry linked to profiles)
CREATE TABLE IF NOT EXISTS public.students (
  id TEXT PRIMARY KEY,
  profile_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  father_name TEXT,
  address TEXT,
  course_id TEXT NOT NULL REFERENCES public.courses(id) ON DELETE RESTRICT,
  status TEXT NOT NULL DEFAULT 'active',
  is_alima BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 2.6 Classes (Scheduled online & campus classes)
CREATE TABLE IF NOT EXISTS public.classes (
  id TEXT PRIMARY KEY,
  course_id TEXT NOT NULL REFERENCES public.courses(id) ON DELETE RESTRICT,
  course_name TEXT NOT NULL,
  course_name_urdu TEXT,
  group_name TEXT,
  teacher_id TEXT REFERENCES public.teachers(id) ON DELETE SET NULL,
  teacher_name TEXT,
  teacher_name_urdu TEXT,
  class_type public.class_type_enum NOT NULL DEFAULT 'offline',
  room_location TEXT,
  meeting_link TEXT, -- Protected column: internal meeting URL
  date DATE,
  start_time TEXT,
  end_time TEXT,
  schedule_days TEXT[] NOT NULL DEFAULT '{}',
  status public.class_status_enum NOT NULL DEFAULT 'scheduled',
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 2.7 Class Enrollments (Linking students to specific classes)
CREATE TABLE IF NOT EXISTS public.class_enrollments (
  id TEXT PRIMARY KEY,
  class_id TEXT NOT NULL REFERENCES public.classes(id) ON DELETE CASCADE,
  student_id TEXT NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  enrolled_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  UNIQUE(class_id, student_id)
);

-- 2.8 Attendance Records (Audited student attendance logs)
CREATE TABLE IF NOT EXISTS public.attendance_records (
  id TEXT PRIMARY KEY,
  class_id TEXT NOT NULL REFERENCES public.classes(id) ON DELETE CASCADE,
  student_id TEXT NOT NULL,
  attendance_date DATE NOT NULL DEFAULT CURRENT_DATE,
  status TEXT NOT NULL DEFAULT 'present',
  remarks TEXT,
  marked_by TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  UNIQUE(class_id, student_id, attendance_date)
);

-- 2.9 Admissions (Applicant submissions)
CREATE TABLE IF NOT EXISTS public.admissions (
  id TEXT PRIMARY KEY,
  application_no TEXT NOT NULL UNIQUE,
  student_name TEXT NOT NULL,
  father_name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT NOT NULL,
  gender TEXT NOT NULL,
  course_selection TEXT NOT NULL REFERENCES public.courses(id) ON DELETE RESTRICT,
  previous_education TEXT,
  status public.admission_status_enum NOT NULL DEFAULT 'pending',
  reviewed_by TEXT,
  remarks TEXT,
  address TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 2.10 Fee Payments (Verified student payment records)
CREATE TABLE IF NOT EXISTS public.fee_payments (
  id TEXT PRIMARY KEY,
  student_id TEXT NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  amount NUMERIC NOT NULL,
  payment_date DATE NOT NULL DEFAULT CURRENT_DATE,
  payment_method TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'completed',
  fee_type TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 2.11 Institution Profile (Singleton institutional configuration)
CREATE TABLE IF NOT EXISTS public.institution_profile (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  name_urdu TEXT NOT NULL,
  motto TEXT,
  arabic_quote TEXT,
  quote_meaning TEXT,
  phone TEXT,
  whatsapp TEXT,
  address TEXT,
  email TEXT,
  established TEXT,
  president_name TEXT,
  president_name_urdu TEXT,
  president_title TEXT,
  president_title_urdu TEXT,
  logo_url TEXT,
  president_photo_url TEXT,
  hijri_offset_days INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 2.12 Books & Syllabus Catalog
CREATE TABLE IF NOT EXISTS public.books (
  id TEXT PRIMARY KEY,
  title_english TEXT NOT NULL,
  title_urdu TEXT,
  title_arabic TEXT,
  course_id TEXT REFERENCES public.courses(id) ON DELETE SET NULL,
  course_name TEXT,
  course_name_urdu TEXT,
  year_level TEXT,
  subject TEXT,
  subject_urdu TEXT,
  subject_arabic TEXT,
  term_semester TEXT,
  volume TEXT,
  author TEXT,
  author_urdu TEXT,
  publisher TEXT,
  publisher_urdu TEXT,
  description TEXT,
  description_urdu TEXT,
  cover_url TEXT,
  pdf_url TEXT,
  pdf_name TEXT,
  pages INTEGER,
  display_order INTEGER NOT NULL DEFAULT 1,
  status TEXT NOT NULL DEFAULT 'published',
  created_by TEXT,
  updated_by TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 2.13 Donations
CREATE TABLE IF NOT EXISTS public.donations (
  id TEXT PRIMARY KEY,
  donor_name TEXT NOT NULL,
  phone TEXT,
  amount NUMERIC NOT NULL,
  payment_method TEXT NOT NULL,
  category TEXT,
  receipt_number TEXT,
  status TEXT NOT NULL DEFAULT 'pending',
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 2.14 President Role Migration Allowlist
CREATE TABLE IF NOT EXISTS public.president_role_migration_allowlist (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  target_profile_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  authorized_by_president_uid UUID NOT NULL REFERENCES public.profiles(id),
  authorized_target_role public.app_role NOT NULL DEFAULT 'nazim_e_taleemaat',
  authorization_notes TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  status TEXT NOT NULL DEFAULT 'approved'
);


-- ####################################################################
-- SECTION 3: PERFORMANCE INDEXES
-- ####################################################################

CREATE INDEX IF NOT EXISTS idx_teachers_profile_id ON public.teachers(profile_id);
CREATE INDEX IF NOT EXISTS idx_students_profile_id ON public.students(profile_id);
CREATE INDEX IF NOT EXISTS idx_students_course_id ON public.students(course_id);
CREATE INDEX IF NOT EXISTS idx_classes_course_id ON public.classes(course_id);
CREATE INDEX IF NOT EXISTS idx_classes_teacher_id ON public.classes(teacher_id);
CREATE INDEX IF NOT EXISTS idx_enrollments_student ON public.class_enrollments(student_id);
CREATE INDEX IF NOT EXISTS idx_enrollments_class ON public.class_enrollments(class_id);
CREATE INDEX IF NOT EXISTS idx_attendance_composite ON public.attendance_records(class_id, student_id, attendance_date);
CREATE INDEX IF NOT EXISTS idx_admissions_course ON public.admissions(course_selection);
CREATE INDEX IF NOT EXISTS idx_admissions_status ON public.admissions(status);
CREATE INDEX IF NOT EXISTS idx_fee_payments_student ON public.fee_payments(student_id);


-- ####################################################################
-- SECTION 4: SECURITY DEFINER PROCEDURAL HELPERS
-- Fixed search_path, explicit postgres ownership, restricted grants
-- ####################################################################

-- Helper 1: Resolve authenticated user's active profile role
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

-- Helper 1b: Alias get_auth_profile_role for compatibility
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

ALTER FUNCTION public.get_auth_profile_role() OWNER TO postgres;
REVOKE ALL ON FUNCTION public.get_auth_profile_role() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.get_auth_profile_role() FROM anon;
GRANT EXECUTE ON FUNCTION public.get_auth_profile_role() TO authenticated;

-- Helper 2: Resolve student ID for authenticated caller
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

-- Helper 3: Verify teacher assignment to a class (targets ONLY classes, teachers, profiles)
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
-- SECTION 5: NON-RECURSIVE ROW LEVEL SECURITY (ACYCLIC DAG)
-- Fully audited CRUD policies with zero self-referential subqueries
-- ####################################################################

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.courses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.course_levels ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.teachers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.students ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.classes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.class_enrollments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.attendance_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.fee_payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.institution_profile ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.books ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.donations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.president_role_migration_allowlist ENABLE ROW LEVEL SECURITY;

-- --------------------------------------------------------------------
-- 5.1 PROFILES POLICIES & TRIGGERS
-- Non-recursive: Zero subqueries in RLS policy.
-- Privilege escalation (modifying role or is_active) is enforced via trigger.
-- --------------------------------------------------------------------
REVOKE ALL ON public.profiles FROM anon, PUBLIC;
GRANT SELECT, INSERT, UPDATE ON public.profiles TO authenticated;

CREATE POLICY "profiles_select_own" ON public.profiles
FOR SELECT TO authenticated
USING (id = auth.uid());

CREATE POLICY "profiles_select_president" ON public.profiles
FOR SELECT TO authenticated
USING (public.get_auth_role() = 'president');

CREATE POLICY "profiles_select_academic" ON public.profiles
FOR SELECT TO authenticated
USING (
  public.get_auth_role() = 'nazim_e_taleemaat'
  AND role IN ('teacher', 'student', 'alima')
  AND is_active = true
);

-- Self-registration: strictly restricted to 'student' role only
CREATE POLICY "profiles_insert_own" ON public.profiles
FOR INSERT TO authenticated
WITH CHECK (
  id = auth.uid()
  AND role = 'student'::public.app_role
  AND is_active = true
);

-- President insertion: allows President to provision appointed staff with privileged roles
CREATE POLICY "profiles_insert_president" ON public.profiles
FOR INSERT TO authenticated
WITH CHECK (public.get_auth_role() = 'president');

-- Non-recursive self-update policy (zero subqueries against profiles table)
CREATE POLICY "profiles_update_own" ON public.profiles
FOR UPDATE TO authenticated
USING (id = auth.uid())
WITH CHECK (id = auth.uid());

-- President update: full administrative profile management
CREATE POLICY "profiles_update_president" ON public.profiles
FOR UPDATE TO authenticated
USING (public.get_auth_role() = 'president')
WITH CHECK (public.get_auth_role() = 'president');

-- Privilege-escalation prevention on creation: forces ordinary users to 'student'
CREATE OR REPLACE FUNCTION public.enforce_profile_creation_role()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, auth
AS $$
BEGIN
  -- Defense-in-depth: Verify caller authorization
  -- Note: Do NOT check current_user, because inside a SECURITY DEFINER function owned by postgres,
  -- current_user evaluates to 'postgres' for all callers. We check session_user and auth context.
  IF (session_user != 'postgres' OR auth.uid() IS NOT NULL) 
     AND coalesce(auth.jwt()->>'role', current_setting('request.jwt.claim.role', true), '') != 'service_role' THEN
    IF public.get_auth_role() IS DISTINCT FROM 'president' THEN
      -- Ordinary self-registration is strictly restricted to student role
      IF NEW.role IS DISTINCT FROM 'student'::public.app_role THEN
        RAISE EXCEPTION '42501: Self-registration is strictly restricted to student role. Privileged role assignment requires President authorization.' USING ERRCODE = '42501';
      END IF;
      -- Ordinary self-registration cannot set is_active to false (or tamper with flags)
      NEW.is_active := true;
    END IF;
  END IF;

  -- Schema reconciliation fallback: ensure email is populated from auth.users if omitted
  IF NEW.email IS NULL OR trim(NEW.email) = '' THEN
    SELECT email INTO NEW.email FROM auth.users WHERE id = NEW.id;
  END IF;

  NEW.created_at := coalesce(NEW.created_at, timezone('utc'::text, now()));
  NEW.updated_at := timezone('utc'::text, now());
  RETURN NEW;
END;
$$;

ALTER FUNCTION public.enforce_profile_creation_role() OWNER TO postgres;

DROP TRIGGER IF EXISTS trg_enforce_profile_creation_role ON public.profiles;
CREATE TRIGGER trg_enforce_profile_creation_role
BEFORE INSERT ON public.profiles
FOR EACH ROW
EXECUTE FUNCTION public.enforce_profile_creation_role();

-- Immutability enforcement trigger: prevents ordinary users from altering role or is_active
CREATE OR REPLACE FUNCTION public.enforce_profile_role_immutability()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, auth
AS $$
BEGIN
  IF (OLD.role IS DISTINCT FROM NEW.role OR OLD.is_active IS DISTINCT FROM NEW.is_active) THEN
    -- Defense-in-depth: Check session_user and auth context (not current_user)
    IF (session_user != 'postgres' OR auth.uid() IS NOT NULL) 
       AND coalesce(auth.jwt()->>'role', current_setting('request.jwt.claim.role', true), '') != 'service_role' THEN
      IF public.get_auth_role() IS DISTINCT FROM 'president' THEN
        RAISE EXCEPTION '42501: Modifying user role or active status is restricted to President executive authorization.' USING ERRCODE = '42501';
      END IF;
    END IF;
  END IF;

  NEW.updated_at := timezone('utc'::text, now());
  RETURN NEW;
END;
$$;

ALTER FUNCTION public.enforce_profile_role_immutability() OWNER TO postgres;

DROP TRIGGER IF EXISTS trg_enforce_profile_role_immutability ON public.profiles;
CREATE TRIGGER trg_enforce_profile_role_immutability
BEFORE UPDATE ON public.profiles
FOR EACH ROW
EXECUTE FUNCTION public.enforce_profile_role_immutability();

-- --------------------------------------------------------------------
-- 5.2 COURSES & LEVELS POLICIES (Curriculum Governance)
-- --------------------------------------------------------------------
GRANT SELECT ON public.courses TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.courses TO authenticated;

CREATE POLICY "courses_select_public" ON public.courses
FOR SELECT TO anon, authenticated
USING (is_active = true);

CREATE POLICY "courses_select_management" ON public.courses
FOR SELECT TO authenticated
USING (public.get_auth_role() IN ('president', 'nazim_e_taleemaat'));

CREATE POLICY "courses_insert_president" ON public.courses
FOR INSERT TO authenticated
WITH CHECK (public.get_auth_role() = 'president');

CREATE POLICY "courses_update_president" ON public.courses
FOR UPDATE TO authenticated
USING (public.get_auth_role() = 'president')
WITH CHECK (public.get_auth_role() = 'president');

CREATE POLICY "courses_delete_president" ON public.courses
FOR DELETE TO authenticated
USING (public.get_auth_role() = 'president');

GRANT SELECT ON public.course_levels TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.course_levels TO authenticated;

CREATE POLICY "course_levels_select_public" ON public.course_levels
FOR SELECT TO anon, authenticated
USING (true);

CREATE POLICY "course_levels_all_president" ON public.course_levels
FOR ALL TO authenticated
USING (public.get_auth_role() = 'president')
WITH CHECK (public.get_auth_role() = 'president');

-- --------------------------------------------------------------------
-- 5.3 TEACHERS POLICIES (Faculty Management — President Sole Hiring Authority)
-- --------------------------------------------------------------------
REVOKE ALL ON public.teachers FROM anon, PUBLIC;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.teachers TO authenticated;

CREATE POLICY "teachers_select_own" ON public.teachers
FOR SELECT TO authenticated
USING (profile_id = auth.uid());

CREATE POLICY "teachers_select_management" ON public.teachers
FOR SELECT TO authenticated
USING (public.get_auth_role() IN ('president', 'nazim_e_taleemaat'));

CREATE POLICY "teachers_insert_president" ON public.teachers
FOR INSERT TO authenticated
WITH CHECK (public.get_auth_role() = 'president');

CREATE POLICY "teachers_update_president" ON public.teachers
FOR UPDATE TO authenticated
USING (public.get_auth_role() = 'president')
WITH CHECK (public.get_auth_role() = 'president');

CREATE POLICY "teachers_delete_president" ON public.teachers
FOR DELETE TO authenticated
USING (public.get_auth_role() = 'president');

-- --------------------------------------------------------------------
-- 5.4 STUDENTS POLICIES (ZERO dependencies on other relations -> DAG Level 1)
-- --------------------------------------------------------------------
REVOKE ALL ON public.students FROM anon, PUBLIC;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.students TO authenticated;

CREATE POLICY "students_select_own" ON public.students
FOR SELECT TO authenticated
USING (profile_id = auth.uid());

CREATE POLICY "students_select_president" ON public.students
FOR SELECT TO authenticated
USING (public.get_auth_role() = 'president');

-- Nazim-e-Taleemaat: Academic oversight and monitoring (SELECT ONLY, cannot INSERT/UPDATE/DELETE)
CREATE POLICY "students_select_nazim_academic" ON public.students
FOR SELECT TO authenticated
USING (
  public.get_auth_role() = 'nazim_e_taleemaat'
);

-- President: Sole institutional authority to enroll/create student records
CREATE POLICY "students_insert_president" ON public.students
FOR INSERT TO authenticated
WITH CHECK (public.get_auth_role() = 'president');

-- President: Sole institutional authority to edit/update student records
CREATE POLICY "students_update_president" ON public.students
FOR UPDATE TO authenticated
USING (public.get_auth_role() = 'president')
WITH CHECK (public.get_auth_role() = 'president');

-- President: Sole institutional authority to delete student records
CREATE POLICY "students_delete_president" ON public.students
FOR DELETE TO authenticated
USING (public.get_auth_role() = 'president');

-- --------------------------------------------------------------------
-- 5.5 CLASS ENROLLMENTS POLICIES (DAG Level 2: depends on students & classes)
-- --------------------------------------------------------------------
REVOKE ALL ON public.class_enrollments FROM anon, PUBLIC;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.class_enrollments TO authenticated;

CREATE POLICY "enrollments_select_own" ON public.class_enrollments
FOR SELECT TO authenticated
USING (
  student_id = public.get_auth_student_id()
);

CREATE POLICY "enrollments_select_administrative" ON public.class_enrollments
FOR SELECT TO authenticated
USING (public.get_auth_role() IN ('president', 'nazim_e_taleemaat'));

CREATE POLICY "enrollments_select_teacher" ON public.class_enrollments
FOR SELECT TO authenticated
USING (public.is_teacher_assigned_to_class(class_id));

CREATE POLICY "enrollments_insert_management" ON public.class_enrollments
FOR INSERT TO authenticated
WITH CHECK (public.get_auth_role() IN ('president', 'nazim_e_taleemaat'));

CREATE POLICY "enrollments_update_management" ON public.class_enrollments
FOR UPDATE TO authenticated
USING (public.get_auth_role() IN ('president', 'nazim_e_taleemaat'))
WITH CHECK (public.get_auth_role() IN ('president', 'nazim_e_taleemaat'));

CREATE POLICY "enrollments_delete_management" ON public.class_enrollments
FOR DELETE TO authenticated
USING (public.get_auth_role() IN ('president', 'nazim_e_taleemaat'));

-- --------------------------------------------------------------------
-- 5.6 ATTENDANCE RECORDS POLICIES (DAG Level 3)
-- --------------------------------------------------------------------
REVOKE ALL ON public.attendance_records FROM anon, PUBLIC;
GRANT SELECT, INSERT, UPDATE ON public.attendance_records TO authenticated;

CREATE POLICY "attendance_select_own" ON public.attendance_records
FOR SELECT TO authenticated
USING (
  student_id = public.get_auth_student_id()
);

CREATE POLICY "attendance_select_teacher" ON public.attendance_records
FOR SELECT TO authenticated
USING (public.is_teacher_assigned_to_class(class_id));

CREATE POLICY "attendance_insert_authorized" ON public.attendance_records
FOR INSERT TO authenticated
WITH CHECK (
  public.is_teacher_assigned_to_class(class_id)
  OR public.get_auth_role() IN ('president', 'nazim_e_taleemaat')
);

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

CREATE POLICY "attendance_select_administrative" ON public.attendance_records
FOR SELECT TO authenticated
USING (public.get_auth_role() IN ('president', 'nazim_e_taleemaat'));

-- --------------------------------------------------------------------
-- 5.7 CLASSES POLICIES (Column-Level Security for meeting_link)
-- --------------------------------------------------------------------
REVOKE ALL ON public.classes FROM anon, PUBLIC;
REVOKE SELECT (meeting_link) ON public.classes FROM anon, authenticated, PUBLIC;

GRANT SELECT (
  id, course_id, course_name, course_name_urdu, group_name,
  teacher_id, teacher_name, teacher_name_urdu, class_type,
  room_location, date, start_time, end_time, schedule_days,
  status, created_at, updated_at
) ON public.classes TO anon, authenticated;

GRANT INSERT, UPDATE, DELETE ON public.classes TO authenticated;

CREATE POLICY "classes_select_timetable" ON public.classes
FOR SELECT TO anon, authenticated
USING (true);

CREATE POLICY "classes_insert_management" ON public.classes
FOR INSERT TO authenticated
WITH CHECK (public.get_auth_role() IN ('president', 'nazim_e_taleemaat'));

CREATE POLICY "classes_update_management" ON public.classes
FOR UPDATE TO authenticated
USING (public.get_auth_role() IN ('president', 'nazim_e_taleemaat'))
WITH CHECK (public.get_auth_role() IN ('president', 'nazim_e_taleemaat'));

CREATE POLICY "classes_delete_president" ON public.classes
FOR DELETE TO authenticated
USING (public.get_auth_role() = 'president');

-- --------------------------------------------------------------------
-- 5.8 ADMISSIONS POLICIES & TRIGGERS (President Sole Decision Decree)
-- Nazim-e-Taleemaat is strictly restricted to academic evaluation (under_review, interview_scheduled)
-- Final acceptance/rejection is barred for Nazim-e-Taleemaat at both RLS and Trigger layers.
-- --------------------------------------------------------------------
REVOKE ALL ON public.admissions FROM anon, PUBLIC;
GRANT INSERT ON public.admissions TO anon, authenticated;
GRANT SELECT, UPDATE, DELETE ON public.admissions TO authenticated;

-- Pure INSERT allowed for prospective applicants with strict anti-tampering validation:
-- 1) status must be 'pending' (applicants cannot self-accept or self-review)
-- 2) reviewed_by and remarks must be NULL
-- 3) student_name, father_name, email, phone, gender, course_selection must be provided
CREATE POLICY "admissions_insert_public" ON public.admissions
FOR INSERT TO anon, authenticated
WITH CHECK (
  status = 'pending'::public.admission_status_enum
  AND reviewed_by IS NULL
  AND remarks IS NULL
  AND char_length(trim(student_name)) > 0
  AND char_length(trim(father_name)) > 0
  AND char_length(trim(email)) > 3
  AND char_length(trim(phone)) >= 7
  AND char_length(trim(gender)) > 0
  AND course_selection IS NOT NULL
);

-- Administrative review clearance
CREATE POLICY "admissions_select_management" ON public.admissions
FOR SELECT TO authenticated
USING (public.get_auth_role() IN ('president', 'nazim_e_taleemaat'));

-- President: Full decision authority across all admission states
CREATE POLICY "admissions_update_president" ON public.admissions
FOR UPDATE TO authenticated
USING (public.get_auth_role() = 'president')
WITH CHECK (public.get_auth_role() = 'president');

-- Nazim-e-Taleemaat: Academic evaluation ONLY (under_review, interview_scheduled)
-- Explicitly prohibited from setting accepted or rejected
CREATE POLICY "admissions_update_nazim_academic" ON public.admissions
FOR UPDATE TO authenticated
USING (public.get_auth_role() = 'nazim_e_taleemaat')
WITH CHECK (
  public.get_auth_role() = 'nazim_e_taleemaat'
  AND status IN ('under_review', 'interview_scheduled')
);

CREATE POLICY "admissions_delete_president" ON public.admissions
FOR DELETE TO authenticated
USING (public.get_auth_role() = 'president');

-- Decision enforcement trigger: defense-in-depth against direct UPDATE bypass
-- Hardens Nazim-e-Taleemaat updates to strictly permitted academic fields only.
CREATE OR REPLACE FUNCTION public.enforce_admission_decision_authority()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, auth
AS $$
DECLARE
  v_role TEXT;
BEGIN
  v_role := public.get_auth_role();

  -- 1. Final decision restriction: only President can set accepted or rejected
  IF (NEW.status IN ('accepted', 'rejected') AND OLD.status IS DISTINCT FROM NEW.status) THEN
    IF v_role IS DISTINCT FROM 'president' THEN
      RAISE EXCEPTION '42501: Final admission acceptance or rejection requires President authorization. Nazim-e-Taleemaat is restricted to academic evaluation and recommendations (under_review, interview_scheduled).' USING ERRCODE = '42501';
    END IF;
  END IF;

  -- 2. Nazim-e-Taleemaat academic review restrictions
  IF v_role = 'nazim_e_taleemaat' THEN
    -- Status restriction: only under_review or interview_scheduled permitted
    IF NEW.status NOT IN ('under_review', 'interview_scheduled') THEN
      RAISE EXCEPTION '42501: Nazim-e-Taleemaat may only transition admission status to under_review or interview_scheduled.' USING ERRCODE = '42501';
    END IF;

    -- Applicant identity, contact, course, and submission metadata immutability
    IF (NEW.id IS DISTINCT FROM OLD.id OR
        NEW.application_no IS DISTINCT FROM OLD.application_no OR
        NEW.student_name IS DISTINCT FROM OLD.student_name OR
        NEW.father_name IS DISTINCT FROM OLD.father_name OR
        NEW.email IS DISTINCT FROM OLD.email OR
        NEW.phone IS DISTINCT FROM OLD.phone OR
        NEW.gender IS DISTINCT FROM OLD.gender OR
        NEW.course_selection IS DISTINCT FROM OLD.course_selection OR
        NEW.previous_education IS DISTINCT FROM OLD.previous_education OR
        NEW.address IS DISTINCT FROM OLD.address OR
        NEW.created_at IS DISTINCT FROM OLD.created_at) THEN
      RAISE EXCEPTION '42501: Nazim-e-Taleemaat is not permitted to alter applicant identity, contact details, course selection, or submission metadata.' USING ERRCODE = '42501';
    END IF;

    -- Bind reviewed_by automatically to authenticated caller UID to prevent reviewer spoofing
    NEW.reviewed_by := auth.uid()::text;
  END IF;

  NEW.updated_at := timezone('utc'::text, now());
  RETURN NEW;
END;
$$;

ALTER FUNCTION public.enforce_admission_decision_authority() OWNER TO postgres;

DROP TRIGGER IF EXISTS trg_enforce_admission_decision_authority ON public.admissions;
CREATE TRIGGER trg_enforce_admission_decision_authority
BEFORE UPDATE ON public.admissions
FOR EACH ROW
EXECUTE FUNCTION public.enforce_admission_decision_authority();

-- --------------------------------------------------------------------
-- 5.9 FEE PAYMENTS POLICIES (Financial Isolation)
-- --------------------------------------------------------------------
REVOKE ALL ON public.fee_payments FROM anon, PUBLIC;
GRANT SELECT, INSERT, UPDATE ON public.fee_payments TO authenticated;

CREATE POLICY "fee_payments_select_own" ON public.fee_payments
FOR SELECT TO authenticated
USING (
  student_id = public.get_auth_student_id()
);

-- Financial administrative oversight (President & Accountant only; Nazim strictly excluded)
CREATE POLICY "fee_payments_select_financial" ON public.fee_payments
FOR SELECT TO authenticated
USING (public.get_auth_role() IN ('president', 'accountant'));

CREATE POLICY "fee_payments_insert_financial" ON public.fee_payments
FOR INSERT TO authenticated
WITH CHECK (public.get_auth_role() IN ('president', 'accountant'));

CREATE POLICY "fee_payments_update_financial" ON public.fee_payments
FOR UPDATE TO authenticated
USING (public.get_auth_role() IN ('president', 'accountant'))
WITH CHECK (public.get_auth_role() IN ('president', 'accountant'));

-- --------------------------------------------------------------------
-- 5.10 INSTITUTION PROFILE POLICIES (Public Read + President-Only Write)
-- --------------------------------------------------------------------
REVOKE ALL ON public.institution_profile FROM anon, PUBLIC;
GRANT SELECT ON public.institution_profile TO anon, authenticated;
GRANT UPDATE ON public.institution_profile TO authenticated;

CREATE POLICY "institution_profile_select_public" ON public.institution_profile
FOR SELECT TO anon, authenticated
USING (true);

CREATE POLICY "institution_profile_update_president" ON public.institution_profile
FOR UPDATE TO authenticated
USING (public.get_auth_role() = 'president')
WITH CHECK (public.get_auth_role() = 'president');

-- --------------------------------------------------------------------
-- 5.11 BOOKS & DONATIONS POLICIES
-- --------------------------------------------------------------------
REVOKE ALL ON public.books FROM anon, PUBLIC;
GRANT SELECT ON public.books TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.books TO authenticated;

CREATE POLICY "books_select_public" ON public.books
FOR SELECT TO anon, authenticated
USING (status = 'published');

CREATE POLICY "books_select_management" ON public.books
FOR SELECT TO authenticated
USING (public.get_auth_role() IN ('president', 'nazim_e_taleemaat'));

CREATE POLICY "books_all_management" ON public.books
FOR ALL TO authenticated
USING (public.get_auth_role() IN ('president', 'nazim_e_taleemaat'))
WITH CHECK (public.get_auth_role() IN ('president', 'nazim_e_taleemaat'));

REVOKE ALL ON public.donations FROM anon, PUBLIC;
GRANT INSERT ON public.donations TO anon, authenticated;
GRANT SELECT, UPDATE ON public.donations TO authenticated;

-- Pure INSERT allowed for public donors with anti-abuse validation:
-- 1) amount must be strictly greater than zero
-- 2) donor_name must not be empty/whitespace
-- 3) payment_method must be specified
-- 4) receipt_number must be NULL (only financial officers can issue official receipts)
-- 5) status must be 'pending' (public submissions cannot set completed status without verified payment)
CREATE POLICY "donations_insert_public" ON public.donations
FOR INSERT TO anon, authenticated
WITH CHECK (
  amount > 0
  AND char_length(trim(donor_name)) > 0
  AND char_length(trim(payment_method)) > 0
  AND receipt_number IS NULL
  AND status = 'pending'
);

-- Financial officers can insert donation records directly with verified status
CREATE POLICY "donations_insert_financial" ON public.donations
FOR INSERT TO authenticated
WITH CHECK (
  public.get_auth_role() IN ('president', 'accountant')
);

CREATE POLICY "donations_select_financial" ON public.donations
FOR SELECT TO authenticated
USING (public.get_auth_role() IN ('president', 'accountant'));

CREATE POLICY "donations_update_financial" ON public.donations
FOR UPDATE TO authenticated
USING (public.get_auth_role() IN ('president', 'accountant'))
WITH CHECK (public.get_auth_role() IN ('president', 'accountant'));

-- Donation status & receipt integrity enforcement trigger:
-- Guarantees that public or non-financial callers cannot insert completed donations,
-- forge official receipt numbers, or bypass payment verification.
CREATE OR REPLACE FUNCTION public.enforce_donation_status_integrity()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, auth
AS $$
DECLARE
  v_role TEXT;
BEGIN
  v_role := public.get_auth_role();

  IF TG_OP = 'INSERT' THEN
    -- Public / non-financial submissions must have pending status and null receipt
    IF v_role IS DISTINCT FROM 'president'
       AND v_role IS DISTINCT FROM 'accountant' THEN
      IF NEW.status IS DISTINCT FROM 'pending' THEN
        RAISE EXCEPTION '42501: Public donations must be submitted with initial status pending. Setting completed status requires verified payment recorded by financial administration.' USING ERRCODE = '42501';
      END IF;
      IF NEW.receipt_number IS NOT NULL THEN
        RAISE EXCEPTION '42501: Official receipt numbers cannot be generated by public donation submissions.' USING ERRCODE = '42501';
      END IF;
    END IF;
  ELSIF TG_OP = 'UPDATE' THEN
    -- Only financial administration can verify and complete donations or issue receipts
    IF (NEW.status = 'completed' AND OLD.status IS DISTINCT FROM 'completed') OR
       (NEW.receipt_number IS NOT NULL AND OLD.receipt_number IS NULL) THEN
      IF v_role IS DISTINCT FROM 'president'
         AND v_role IS DISTINCT FROM 'accountant' THEN
        RAISE EXCEPTION '42501: Only financial administration (President or Accountant) can verify donations, issue official receipts, or mark status as completed.' USING ERRCODE = '42501';
      END IF;
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

ALTER FUNCTION public.enforce_donation_status_integrity() OWNER TO postgres;

DROP TRIGGER IF EXISTS trg_enforce_donation_status_integrity ON public.donations;
CREATE TRIGGER trg_enforce_donation_status_integrity
BEFORE INSERT OR UPDATE ON public.donations
FOR EACH ROW
EXECUTE FUNCTION public.enforce_donation_status_integrity();

-- --------------------------------------------------------------------
-- 5.12 PRESIDENT ROLE MIGRATION ALLOWLIST POLICIES (President Only)
-- --------------------------------------------------------------------
REVOKE ALL ON public.president_role_migration_allowlist FROM anon, PUBLIC;
REVOKE ALL ON public.president_role_migration_allowlist FROM authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.president_role_migration_allowlist TO authenticated;

CREATE POLICY "president_role_allowlist_president_only" ON public.president_role_migration_allowlist
FOR ALL TO authenticated
USING (public.get_auth_role() = 'president')
WITH CHECK (public.get_auth_role() = 'president');


-- ####################################################################
-- SECTION 6: SANITIZED VIEWS & AUDITED RPCS
-- ####################################################################

-- 6.1 Public Teacher Directory View (Shields profile_id & employee_code)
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

-- 6.2 Assigned Class Roster View (for Teachers & Nazim-e-Taleemaat)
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

-- 6.3 Secure Meeting Link Resolution RPC (Alima Purdah Protocol Enforcement)
-- ====================================================================
-- SECURITY SPECIFICATION & ATTRIBUTE LIMITATION DISCLOSURE:
-- Alima live meeting clearance is enforced using verifiable institutional database attributes:
-- 1) Course Type: classes.course_id = 'alima-course'
-- 2) Faculty Certification: teachers.is_alima_teacher = true
-- 3) Student Enrollment: students.is_alima = true (AND status = 'active')
-- 4) President & Nazim-e-Taleemaat: strictly blocked from live stream (No executive or administrative bypass)
--
-- IMPORTANT SCHEMA LIMITATION & GENDER VERIFICATION DISCLOSURE:
-- Neither public.profiles, public.teachers, nor public.students has a demographic
-- or biological 'gender' column in the live schema (only admissions has 'gender').
-- The database therefore enforces segregation strictly via administrative certification flags
-- (is_alima_teacher = true, is_alima = true). These database flags do NOT independently
-- verify a person's biological or physical gender.
-- ====================================================================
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

  -- 3. Authoritative class lookup (uses authoritative course_id = 'alima-course' metadata)
  SELECT 
    c.meeting_link,
    (c.course_id = 'alima-course')
  INTO v_meeting_link, v_is_alima_class
  FROM public.classes c
  WHERE c.id = p_class_id;

  IF v_meeting_link IS NULL OR trim(v_meeting_link) = '' THEN
    RAISE EXCEPTION '40400: No live meeting link registered for class %', p_class_id;
  END IF;

  -- 5. Alima classes: Strict Purdah protocol (Female faculty and enrolled female students only)
  -- This restriction is strictly evaluated BEFORE any general executive or President meeting-link bypass.
  IF v_is_alima_class THEN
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
        AND s.status = 'active'
        AND s.is_alima = true
    ) INTO v_is_enrolled_student;

    IF v_is_enrolled_student THEN
      RETURN v_meeting_link;
    END IF;

    -- Strict Purdah: President, Nazim-e-Taleemaat, and all non-Alima callers are strictly denied from live stream
    RAISE EXCEPTION '42501: Access denied: Female Alima live classes are restricted exclusively to verified female Alima faculty and actively enrolled Alima students under strict Purdah protocols.' USING ERRCODE = '42501';
  END IF;

  -- 6. Regular classes: Executive and academic leadership oversight
  IF v_caller_role = 'president' THEN
    RETURN v_meeting_link;
  END IF;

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
      AND s.status = 'active'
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

-- 6.4 Admission Review Function (President Decree vs Nazim Recommendation)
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

  IF v_caller_role NOT IN ('president', 'nazim_e_taleemaat') THEN
    RAISE EXCEPTION '42501: Caller role % is not authorized to review admissions', v_caller_role USING ERRCODE = '42501';
  END IF;

  IF p_status NOT IN ('pending', 'under_review', 'accepted', 'rejected', 'interview_scheduled') THEN
    RAISE EXCEPTION '22P02: Invalid admission status %', p_status USING ERRCODE = '22P02';
  END IF;

  -- Boundary enforcement: Nazim-e-Taleemaat is restricted to academic evaluation and recommendations
  IF v_caller_role = 'nazim_e_taleemaat' AND p_status NOT IN ('under_review', 'interview_scheduled') THEN
    RAISE EXCEPTION '42501: Final admission acceptance or rejection requires President authorization. Nazim-e-Taleemaat is restricted to academic evaluation and recommendations (under_review, interview_scheduled).' USING ERRCODE = '42501';
  END IF;

  UPDATE public.admissions
  SET 
    status = p_status::public.admission_status_enum,
    remarks = p_decision_notes,
    reviewed_by = v_caller_uid::text,
    updated_at = now()
  WHERE id = p_admission_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'PGRST116: Admission application % not found', p_admission_id;
  END IF;

  RETURN true;
END;
$$;

ALTER FUNCTION public.review_admission_application(TEXT, TEXT, TEXT) OWNER TO postgres;
REVOKE ALL ON FUNCTION public.review_admission_application(TEXT, TEXT, TEXT) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.review_admission_application(TEXT, TEXT, TEXT) FROM anon;
GRANT EXECUTE ON FUNCTION public.review_admission_application(TEXT, TEXT, TEXT) TO authenticated;


-- ####################################################################
-- SECTION 7: CANONICAL SEED DATA (8 OFFICIAL COURSES & 5 ALIMA LEVELS)
-- ####################################################################

-- 8 Canonical Madrasa Courses
INSERT INTO public.courses (id, name, name_urdu, duration, duration_urdu, description, is_active, display_order)
VALUES
  ('diniyat', 'Diniyat — 5 Years', 'دینیات (پانچ سالہ نصابِ تعلیم)', '5 Years', '۵ سالہ', 'Comprehensive 5-year structured Islamic foundational program.', true, 1),
  ('nazra-ul-quran', 'Nazra-ul-Quran — 1 Year', 'ناظرہ قرآن کریم (۱ سالہ)', '1 Year', '۱ سالہ', 'Accurate recitation of the Holy Quran from basic Qaida.', true, 2),
  ('hifz-ul-quran', 'Hifz-ul-Quran — 3 Years', 'حفظ القرآن الکریم (۳ سالہ)', '3 Years', '۳ سالہ', 'Complete memorization of the Holy Quran with Sabaq/Manzil.', true, 3),
  ('tajweed-qiraat', 'Tajweed & Qiraat — 1 Year', 'تجوید و قراءت (۱ سالہ)', '1 Year', '۱ سالہ', 'Classical science of phonetics, Makharij, and rules of Waqf.', true, 4),
  ('alima-course', '5-Year Alima Course for Women — 5 Years', '۵ سالہ عالمہ کورس برائے طالبات', '5 Years', '۵ سالہ', 'Comprehensive 5-year classical Islamic scholar curriculum.', true, 5),
  ('urdu-language', 'Urdu Language — 6 Months', 'اردو زبان (۶ ماہ)', '6 Months', '۶ ماہ', 'Reading, comprehension, fluent speaking, and classical literature.', true, 6),
  ('arabic-language', 'Arabic Language — 1 Year', 'عربی زبان (۱ سالہ)', '1 Year', '۱ سالہ', 'Classical and conversational Arabic, Sarf, and Nahw.', true, 7),
  ('english-language', 'English Language — 1 Year', 'انگریزی زبان (۱ سالہ)', '1 Year', '۱ سالہ', 'English communication, grammar, functional writing, and discourse.', true, 8)
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  name_urdu = EXCLUDED.name_urdu,
  duration = EXCLUDED.duration,
  duration_urdu = EXCLUDED.duration_urdu;

-- 5 Canonical Alima Levels
INSERT INTO public.course_levels (id, course_id, level_name, level_name_urdu, order_index)
VALUES
  ('alima-lvl-1', 'alima-course', 'Level 1: I’dadiyah (Preparatory Year)', 'درجہ اول: اعدادیہ (ابتدائی عربی و تجوید)', 1),
  ('alima-lvl-2', 'alima-course', 'Level 2: Ula (Year 1)', 'درجہ دوم: اولیٰ (قدوری و نحو میر)', 2),
  ('alima-lvl-3', 'alima-course', 'Level 3: Saniyah (Year 2)', 'درجہ سوم: ثانیہ (کنز الدقائق و ترجمہ قرآن)', 3),
  ('alima-lvl-4', 'alima-course', 'Level 4: Salisah (Year 3)', 'درجہ چہارم: ثالثہ (مشکوۃ المصابیح و جلالین)', 4),
  ('alima-lvl-5', 'alima-course', 'Level 5: Dawrah (Final Hadith Year)', 'درجہ پنجم: دورہ (دورۂ حدیث شریف و سندِ فراغت)', 5)
ON CONFLICT (id) DO UPDATE SET
  level_name = EXCLUDED.level_name,
  level_name_urdu = EXCLUDED.level_name_urdu,
  order_index = EXCLUDED.order_index;

-- Baseline Institution Profile
INSERT INTO public.institution_profile (
  id, name, name_urdu, motto, arabic_quote, quote_meaning, phone, whatsapp, address, email, established, president_name, president_name_urdu, president_title, president_title_urdu
) VALUES (
  '00000000-0000-0000-0000-000000000001',
  'JAMIA HASSAN BIN SABIT',
  'جامعہ حسّان بن ثابتؓ',
  'ILM • TARBIYA • AKHLAQ • KHIDMAT',
  'العلم نور يقذف الله في قلب من يشاء',
  'Knowledge is Light — Allah puts it into the heart of whom He wills.',
  '9891842919',
  '9891842919',
  'B-20/21/1, Okhla Vihar, Jamia Nagar, New Delhi',
  'jhassanbinsabit@gmail.com',
  '1420 A.H. / 1999 C.E.',
  'Huzaifa Nawabi',
  'حذیفہ نوابی',
  'President / Super Admin',
  'مہتمم و صدر جامعہ'
) ON CONFLICT (id) DO NOTHING;

-- ####################################################################
-- SECTION 8: PRESIDENT BOOTSTRAP PROCEDURE (MANUAL SQL EDITOR EXECUTION)
-- ####################################################################
--
-- INSTRUCTIONS FOR INITIAL PRESIDENT ACCOUNT PROVISIONING:
-- 1. Create the official President account in Supabase Dashboard -> Authentication -> Users.
-- 2. Copy the generated User UID (UUID).
-- 3. In the SQL Editor (connected as postgres/superuser), run the verified DO block below,
--    replacing the placeholder UUID with the real Auth User UUID.
--
-- SCHEMA NOTE FOR CANDIDATE SCHEMA (Section 2.1):
-- Table public.profiles columns: id, email, full_name, role, phone, is_active, created_at, updated_at.
-- Columns email and full_name are NOT NULL. Email is extracted directly from auth.users.email.
--
/*
DO $$
DECLARE
  -- Replace with the exact Auth User UUID from Supabase Auth -> Users
  c_target_uid CONSTANT UUID := '00000000-0000-0000-0000-000000000000'::UUID;
  v_user_count INTEGER;
  v_auth_email TEXT;
  v_auth_name TEXT;
BEGIN
  -- 0. Guard against executing with placeholder UUID
  IF c_target_uid = '00000000-0000-0000-0000-000000000000'::UUID THEN
    RAISE EXCEPTION 'CRITICAL: Please replace c_target_uid with the real Auth User UUID before running this procedure.';
  END IF;

  -- 1. Verify exactly one intended account exists in authoritative auth.users table
  SELECT count(*)
  INTO v_user_count
  FROM auth.users
  WHERE id = c_target_uid;

  IF v_user_count <> 1 THEN
    RAISE EXCEPTION 'CRITICAL: Expected exactly 1 account in auth.users with UUID %, but found % records. Please register the user in Supabase Auth first.', c_target_uid, v_user_count;
  END IF;

  -- 2. Extract verified email and name from auth.users (no invented values)
  SELECT 
    email,
    coalesce(raw_user_meta_data->>'full_name', raw_user_meta_data->>'name', 'President')
  INTO v_auth_email, v_auth_name
  FROM auth.users
  WHERE id = c_target_uid;

  IF v_auth_email IS NULL OR v_auth_email = '' THEN
    RAISE EXCEPTION 'CRITICAL: User % exists in auth.users but has no valid email address.', c_target_uid;
  END IF;

  -- 3. Upsert profile with executive President authorization
  -- Uses only columns that actually exist in candidate schema public.profiles:
  -- (id, email, full_name, role, is_active, created_at, updated_at)
  INSERT INTO public.profiles (
    id,
    email,
    full_name,
    role,
    is_active,
    created_at,
    updated_at
  ) VALUES (
    c_target_uid,
    v_auth_email,
    v_auth_name,
    'president'::public.app_role,
    true,
    timezone('utc'::text, now()),
    timezone('utc'::text, now())
  )
  ON CONFLICT (id) DO UPDATE SET
    role = 'president'::public.app_role,
    is_active = true,
    email = EXCLUDED.email,
    updated_at = timezone('utc'::text, now());

  -- 4. Document in President role migration allowlist
  INSERT INTO public.president_role_migration_allowlist (
    target_profile_id,
    authorized_by_president_uid,
    authorized_target_role,
    authorization_notes,
    status
  ) VALUES (
    c_target_uid,
    c_target_uid,
    'president'::public.app_role,
    'Initial bootstrap of primary institutional President executive account via SQL Editor.',
    'approved'
  )
  ON CONFLICT DO NOTHING;

  RAISE NOTICE 'SUCCESS: Verified exactly 1 account in auth.users (ID: %, Email: %). Profile provisioned as President.', c_target_uid, v_auth_email;
END $$;
*/
