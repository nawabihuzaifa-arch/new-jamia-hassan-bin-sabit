-- ====================================================================
-- JAMIA HASSAN BIN SABIT
-- PRAYER ANNOUNCEMENTS, NAZIM PERMISSIONS & STAFF AUDIT LOGS
-- LIVE-ALIGNED MIGRATION
-- Depends on: public.profiles, public.get_auth_role()
-- Notes:
--   * These three tables are read/written by the app but were missing live.
--   * prayer_announcements.location_id is a plain TEXT reference, because
--     public.prayer_locations is not deployed live yet.
--   * staff_audit_logs is append-only (UPDATE/DELETE blocked by trigger).
--   * Order: tables first, then helper function, then RLS policies.
--   * Safe to re-run. No DROP TABLE, no TRUNCATE, no DELETE FROM.
-- Run as `postgres` in Supabase SQL Editor.
-- ====================================================================

DO $$
BEGIN
  IF to_regclass('public.profiles') IS NULL THEN
    RAISE EXCEPTION 'Pre-flight failed: public.profiles is missing.';
  END IF;
  IF to_regprocedure('public.get_auth_role()') IS NULL THEN
    RAISE EXCEPTION 'Pre-flight failed: public.get_auth_role() is missing.';
  END IF;
END
$$;

-- ####################################################################
-- 1. TABLES, INDEXES & GRANTS
-- ####################################################################

-- 1.1 Prayer announcements
CREATE TABLE IF NOT EXISTS public.prayer_announcements (
  id TEXT PRIMARY KEY,
  title_en TEXT NOT NULL,
  title_hi TEXT NOT NULL DEFAULT '',
  title_ur TEXT NOT NULL DEFAULT '',
  body_en TEXT NOT NULL,
  body_hi TEXT NOT NULL DEFAULT '',
  body_ur TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL CHECK (category IN ('jumuah', 'ramadan', 'calculation_notice', 'general')),
  scheduled_date TEXT NOT NULL CHECK (scheduled_date ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'),
  status TEXT NOT NULL DEFAULT 'published' CHECK (status IN ('draft', 'scheduled', 'published', 'inactive')),
  is_active BOOLEAN NOT NULL DEFAULT true,
  location_id TEXT,
  created_by TEXT NOT NULL DEFAULT 'Qari Muhammad Huzaifa Nawabi (President)',
  updated_by TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_prayer_announcements_date
  ON public.prayer_announcements (scheduled_date DESC);

CREATE INDEX IF NOT EXISTS idx_prayer_announcements_status
  ON public.prayer_announcements (status, is_active);

REVOKE ALL ON TABLE public.prayer_announcements FROM PUBLIC;
GRANT SELECT ON TABLE public.prayer_announcements TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON TABLE public.prayer_announcements TO authenticated;

-- 1.2 Nazim permissions
CREATE TABLE IF NOT EXISTS public.nazim_permissions (
  id TEXT PRIMARY KEY DEFAULT 'nazim-perms-default',
  can_view_teacher_logs BOOLEAN NOT NULL DEFAULT true,
  can_review_admissions_academic BOOLEAN NOT NULL DEFAULT true,
  can_view_classes_roster BOOLEAN NOT NULL DEFAULT true,
  can_manage_curriculum_oversight BOOLEAN NOT NULL DEFAULT true,
  can_manage_prayer_announcements BOOLEAN NOT NULL DEFAULT false,
  can_access_restricted_alima BOOLEAN NOT NULL DEFAULT false,
  updated_by TEXT NOT NULL DEFAULT 'Qari Muhammad Huzaifa Nawabi (President)',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

ALTER TABLE public.nazim_permissions
  ADD COLUMN IF NOT EXISTS can_access_restricted_alima BOOLEAN NOT NULL DEFAULT false;

INSERT INTO public.nazim_permissions (id)
VALUES ('nazim-perms-default')
ON CONFLICT (id) DO NOTHING;

REVOKE ALL ON TABLE public.nazim_permissions FROM PUBLIC;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.nazim_permissions TO authenticated;

-- 1.3 Staff audit logs (append-only)
CREATE TABLE IF NOT EXISTS public.staff_audit_logs (
  id TEXT PRIMARY KEY,
  action TEXT NOT NULL CHECK (action IN (
    'appoint_staff',
    'remove_staff',
    'assign_classes',
    'activate_account',
    'suspend_account',
    'deactivate_account',
    'permanent_delete_account',
    'nazim_permission_update',
    'prayer_location_update',
    'prayer_settings_update',
    'prayer_content_update',
    'verified_prayer_calendar_update',
    'mosque_jamaat_update'
  )),
  target_id TEXT NOT NULL,
  target_name TEXT NOT NULL,
  target_role TEXT NOT NULL,
  actor_id TEXT,
  actor_name TEXT NOT NULL,
  actor_role TEXT NOT NULL,
  reason TEXT,
  details TEXT NOT NULL,
  timestamp TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

ALTER TABLE public.staff_audit_logs
  DROP CONSTRAINT IF EXISTS staff_audit_logs_action_check;
ALTER TABLE public.staff_audit_logs
  ADD CONSTRAINT staff_audit_logs_action_check CHECK (action IN (
    'appoint_staff',
    'remove_staff',
    'assign_classes',
    'activate_account',
    'suspend_account',
    'deactivate_account',
    'permanent_delete_account',
    'nazim_permission_update',
    'prayer_location_update',
    'prayer_settings_update',
    'prayer_content_update',
    'verified_prayer_calendar_update',
    'mosque_jamaat_update'
  ));

CREATE INDEX IF NOT EXISTS idx_staff_audit_logs_timestamp
  ON public.staff_audit_logs (timestamp DESC);

REVOKE ALL ON TABLE public.staff_audit_logs FROM PUBLIC;
GRANT SELECT, INSERT ON TABLE public.staff_audit_logs TO authenticated;

-- ####################################################################
-- 2. NAZIM PERMISSION HELPER (AUTHENTICATED ONLY)
-- Defined after tables and before any policy that calls it.
-- ####################################################################

CREATE OR REPLACE FUNCTION public.is_nazim_with(p_permission TEXT)
RETURNS BOOLEAN
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, public, auth
AS $$
DECLARE
  v_active BOOLEAN := false;
  v_allowed BOOLEAN := false;
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN false;
  END IF;

  SELECT EXISTS (
    SELECT 1
    FROM public.profiles p
    WHERE p.id = auth.uid()
      AND p.role::text = 'nazim_e_taleemaat'
      AND p.is_active = true
  ) INTO v_active;

  IF NOT v_active THEN
    RETURN false;
  END IF;

  SELECT CASE p_permission
    WHEN 'can_view_teacher_logs' THEN COALESCE(np.can_view_teacher_logs, true)
    WHEN 'can_review_admissions_academic' THEN COALESCE(np.can_review_admissions_academic, true)
    WHEN 'can_view_classes_roster' THEN COALESCE(np.can_view_classes_roster, true)
    WHEN 'can_manage_curriculum_oversight' THEN COALESCE(np.can_manage_curriculum_oversight, true)
    WHEN 'can_manage_prayer_announcements' THEN COALESCE(np.can_manage_prayer_announcements, false)
    WHEN 'can_access_restricted_alima' THEN COALESCE(np.can_access_restricted_alima, false)
    ELSE false
  END
  INTO v_allowed
  FROM public.nazim_permissions np
  LIMIT 1;

  RETURN COALESCE(v_allowed, false);
END;
$$;

REVOKE ALL ON FUNCTION public.is_nazim_with(TEXT) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.is_nazim_with(TEXT) FROM anon;
GRANT EXECUTE ON FUNCTION public.is_nazim_with(TEXT) TO authenticated;

-- ####################################################################
-- 3. ROW LEVEL SECURITY POLICIES
-- ####################################################################

-- 3.1 Prayer announcements
ALTER TABLE public.prayer_announcements ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "prayer_announcements_public_read" ON public.prayer_announcements;
DROP POLICY IF EXISTS "prayer_announcements_president_all" ON public.prayer_announcements;
DROP POLICY IF EXISTS "prayer_announcements_nazim_read" ON public.prayer_announcements;
DROP POLICY IF EXISTS "prayer_announcements_nazim_insert" ON public.prayer_announcements;
DROP POLICY IF EXISTS "prayer_announcements_nazim_update" ON public.prayer_announcements;

CREATE POLICY "prayer_announcements_public_read"
  ON public.prayer_announcements FOR SELECT
  TO anon, authenticated
  USING (
    is_active = true
    AND status IN ('published', 'scheduled')
  );

CREATE POLICY "prayer_announcements_president_all"
  ON public.prayer_announcements FOR ALL
  TO authenticated
  USING (public.get_auth_role() = 'president')
  WITH CHECK (public.get_auth_role() = 'president');

-- Nazim-e-Taleemaat with President-granted permission can read all rows,
-- including drafts and inactive announcements.
CREATE POLICY "prayer_announcements_nazim_read"
  ON public.prayer_announcements FOR SELECT
  TO authenticated
  USING (public.is_nazim_with('can_manage_prayer_announcements'));

CREATE POLICY "prayer_announcements_nazim_insert"
  ON public.prayer_announcements FOR INSERT
  TO authenticated
  WITH CHECK (public.is_nazim_with('can_manage_prayer_announcements'));

CREATE POLICY "prayer_announcements_nazim_update"
  ON public.prayer_announcements FOR UPDATE
  TO authenticated
  USING (public.is_nazim_with('can_manage_prayer_announcements'))
  WITH CHECK (public.is_nazim_with('can_manage_prayer_announcements'));

-- 3.2 Nazim permissions
ALTER TABLE public.nazim_permissions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "nazim_perms_authenticated_read" ON public.nazim_permissions;
DROP POLICY IF EXISTS "nazim_perms_president_all" ON public.nazim_permissions;

CREATE POLICY "nazim_perms_authenticated_read"
  ON public.nazim_permissions FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "nazim_perms_president_all"
  ON public.nazim_permissions FOR ALL
  TO authenticated
  USING (public.get_auth_role() = 'president')
  WITH CHECK (public.get_auth_role() = 'president');

-- 3.3 Staff audit logs
ALTER TABLE public.staff_audit_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "staff_audit_logs_president_read" ON public.staff_audit_logs;
DROP POLICY IF EXISTS "staff_audit_logs_president_insert" ON public.staff_audit_logs;

CREATE POLICY "staff_audit_logs_president_read"
  ON public.staff_audit_logs FOR SELECT
  TO authenticated
  USING (public.get_auth_role() = 'president');

CREATE POLICY "staff_audit_logs_president_insert"
  ON public.staff_audit_logs FOR INSERT
  TO authenticated
  WITH CHECK (public.get_auth_role() = 'president');

CREATE OR REPLACE FUNCTION public.prevent_staff_audit_log_mutation()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
BEGIN
  RAISE EXCEPTION 'staff_audit_logs is append-only. UPDATE and DELETE are not allowed.';
END;
$$;

DROP TRIGGER IF EXISTS trg_prevent_staff_audit_log_mutation ON public.staff_audit_logs;
CREATE TRIGGER trg_prevent_staff_audit_log_mutation
  BEFORE UPDATE OR DELETE ON public.staff_audit_logs
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_staff_audit_log_mutation();

-- ####################################################################
-- 4. POST-RUN VERIFICATION (READ-ONLY)
-- ####################################################################

SELECT 'table' AS kind, t AS name, (to_regclass('public.' || t) IS NOT NULL)::text AS detail
FROM unnest(ARRAY['prayer_announcements', 'nazim_permissions', 'staff_audit_logs']) AS t
UNION ALL
SELECT 'policy', tablename || '.' || policyname, cmd
FROM pg_policies
WHERE schemaname = 'public'
  AND tablename IN ('prayer_announcements', 'nazim_permissions', 'staff_audit_logs')
ORDER BY 1, 2;
