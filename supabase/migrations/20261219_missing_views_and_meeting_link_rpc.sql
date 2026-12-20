-- ====================================================================
-- JAMIA HASSAN BIN SABIT (جامعہ حسّان بن ثابتؓ)
-- MISSING VIEWS & MEETING-LINK RPC — DRAFT
-- File: supabase/migrations/20261219_missing_views_and_meeting_link_rpc.sql
-- Status: DRAFT — REVIEW ONLY. DO NOT EXECUTE ON PRODUCTION WITHOUT EXPLICIT APPROVAL.
--
-- Why this file exists:
--   The app already calls get_class_meeting_link and reads assigned_class_roster
--   (see src/services/supabaseDataService.ts), but neither exists on live yet.
--   public_teachers_directory is added as the public, PII-free teacher view.
--
-- Source: adapted from 20261022_draft_safe_rls_remediation_plan.sql Sections 5-6,
--   aligned to the confirmed live schema (no teachers.is_active, no class_enrollments.status).
--
-- Safety:
--   * Creates views and ONE function. No table/column changes, no data changes.
--   * Does NOT revoke public SELECT on public.classes.meeting_link or public.teachers
--     (that hardening stays separate so this file cannot break the current public site).
--   * Run as the `postgres` role (Supabase SQL Editor default). Views are owned by
--     the runner so their WHERE filters are the only access control.
-- ====================================================================

-- ####################################################################
-- SECTION 0: PRE-FLIGHT CHECKS
-- ####################################################################

DO $$
DECLARE
  v_missing TEXT;
BEGIN
  SELECT string_agg(req.col, ', ')
  INTO v_missing
  FROM (VALUES
          ('profiles.id'), ('profiles.role'), ('profiles.is_active'),
          ('classes.id'), ('classes.course_id'), ('classes.meeting_link'),
          ('classes.teacher_id'), ('classes.course_name'), ('classes.group_name'),
          ('teachers.id'), ('teachers.profile_id'), ('teachers.name'),
          ('students.id'), ('students.name'), ('students.father_name'), ('students.is_alima'),
          ('class_enrollments.id'), ('class_enrollments.class_id'),
          ('class_enrollments.student_id'), ('class_enrollments.enrolled_at')
       ) AS req(col)
  WHERE NOT EXISTS (
    SELECT 1 FROM information_schema.columns c
    WHERE c.table_schema = 'public'
      AND c.table_name = split_part(req.col, '.', 1)
      AND c.column_name = split_part(req.col, '.', 2)
  );

  IF v_missing IS NOT NULL THEN
    RAISE EXCEPTION 'Pre-flight failed: missing column(s): %', v_missing;
  END IF;

  IF to_regprocedure('public.get_auth_role()') IS NULL THEN
    RAISE EXCEPTION 'Pre-flight failed: public.get_auth_role() does not exist.';
  END IF;
END
$$;

-- ####################################################################
-- SECTION 1: ASSIGNED CLASS ROSTER VIEW
-- Teachers (own classes) and President/Nazim can read roster rows.
-- The view is owned by postgres, so the WHERE clause below is the filter.
-- ####################################################################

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
JOIN public.classes c ON c.id = ce.class_id
JOIN public.teachers t ON c.teacher_id::text = t.id::text
JOIN public.students s ON s.id = ce.student_id
WHERE (
  public.get_auth_role() IN ('president', 'nazim', 'nazim_e_taleemaat')
  OR (
    public.get_auth_role() IN ('teacher', 'alima')
    AND t.profile_id = auth.uid()
  )
);

REVOKE ALL ON public.assigned_class_roster FROM PUBLIC;
REVOKE ALL ON public.assigned_class_roster FROM anon;
GRANT SELECT ON public.assigned_class_roster TO authenticated;

-- ####################################################################
-- SECTION 2: PUBLIC TEACHERS DIRECTORY VIEW (PII-free)
-- No profile_id, employee_code, email or phone.
-- ####################################################################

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

REVOKE ALL ON public.public_teachers_directory FROM PUBLIC;
GRANT SELECT ON public.public_teachers_directory TO anon, authenticated;

-- ####################################################################
-- SECTION 3: SECURE MEETING LINK RPC
-- Called by the app as rpc('get_class_meeting_link', { p_class_id }).
-- Returns TEXT (the meeting link) or raises 42501 on denied access.
-- ####################################################################

CREATE OR REPLACE FUNCTION public.get_class_meeting_link(p_class_id TEXT)
RETURNS TEXT
LANGUAGE plpgsql
STABLE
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
  v_caller_uid := auth.uid();
  IF v_caller_uid IS NULL THEN
    RAISE EXCEPTION '42501: Authentication required to access live meeting link' USING ERRCODE = '42501';
  END IF;

  SELECT lower(trim(p.role::text)) INTO v_caller_role
  FROM public.profiles p
  WHERE p.id = v_caller_uid AND p.is_active = true;

  IF v_caller_role IS NULL THEN
    RAISE EXCEPTION '42501: Active user profile not found in institutional database' USING ERRCODE = '42501';
  END IF;

  -- Legacy plain 'nazim' accounts have no meeting-link clearance
  IF v_caller_role = 'nazim' THEN
    RAISE EXCEPTION '42501: Legacy Nazim accounts have no meeting link clearance' USING ERRCODE = '42501';
  END IF;

  SELECT
    c.meeting_link,
    (COALESCE(c.course_id = 'alima-course', false) OR COALESCE(c.id LIKE '%alim%', false))
  INTO v_meeting_link, v_is_alima_class
  FROM public.classes c
  WHERE c.id = p_class_id;

  IF v_meeting_link IS NULL OR trim(v_meeting_link) = '' THEN
    RAISE EXCEPTION '40400: No live meeting link registered for class %', p_class_id;
  END IF;

  -- President: full oversight
  IF v_caller_role = 'president' THEN
    RETURN v_meeting_link;
  END IF;

  -- Alima / Banat classes: female faculty and enrolled Alima students only
  IF v_is_alima_class THEN
    IF v_caller_role = 'nazim_e_taleemaat' THEN
      RAISE EXCEPTION '42501: Access denied: Female Alima live classes are restricted under Purdah protocols.' USING ERRCODE = '42501';
    END IF;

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

    RAISE EXCEPTION '42501: Access denied: Class is restricted to verified female Alima faculty and enrolled Alima students.' USING ERRCODE = '42501';
  END IF;

  -- Regular classes
  IF v_caller_role IN ('nazim_e_taleemaat') THEN
    RETURN v_meeting_link;
  END IF;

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

REVOKE ALL ON FUNCTION public.get_class_meeting_link(TEXT) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.get_class_meeting_link(TEXT) FROM anon;
GRANT EXECUTE ON FUNCTION public.get_class_meeting_link(TEXT) TO authenticated;

-- ####################################################################
-- SECTION 4: POST-RUN VERIFICATION (read-only)
-- ####################################################################
-- SELECT to_regclass('public.assigned_class_roster') AS roster_view,
--        to_regclass('public.public_teachers_directory') AS teachers_view,
--        to_regprocedure('public.get_class_meeting_link(text)') AS meeting_rpc;
-- ####################################################################
