-- ====================================================================
-- JAMIA HASSAN BIN SABIT
-- PROFILE LOGIN FIX — LIVE-ALIGNED, HARDENED MIGRATION
-- Cause: auth.users user had no public.profiles row, and authenticated
-- users had no SELECT policy for their own profile.
-- Fixes:
--   1. Users can read their own profile (id = auth.uid()).
--   2. New auth users get a profile automatically via trigger.
--      Trigger only accepts self-signup roles; privileged roles are
--      never taken from user metadata.
--   3. Backfill profile only for the designated President email.
--      No blanket student profiles for unrelated auth users.
--   4. Set nawabihuzaifa@gmail.com as active President.
--   5. Function owned by postgres, execute revoked from API roles.
-- Run as `postgres` in Supabase SQL Editor. Safe to re-run.
-- ====================================================================

-- 0) Live schema preflight
DO $$
DECLARE
  v_missing TEXT := '';
BEGIN
  IF to_regclass('public.profiles') IS NULL THEN
    v_missing := v_missing || 'public.profiles; ';
  END IF;
  IF to_regclass('auth.users') IS NULL THEN
    v_missing := v_missing || 'auth.users; ';
  END IF;

  IF to_regclass('public.profiles') IS NOT NULL THEN
    SELECT string_agg(c, ', ') INTO v_missing
    FROM (
      SELECT c
      FROM unnest(ARRAY['id', 'full_name', 'role', 'is_active']) AS c
      WHERE NOT EXISTS (
        SELECT 1
        FROM information_schema.columns col
        WHERE col.table_schema = 'public'
          AND col.table_name = 'profiles'
          AND col.column_name = c
      )
    ) missing_cols;
    IF v_missing IS NOT NULL THEN
      RAISE EXCEPTION 'Pre-flight failed: public.profiles missing columns: %', v_missing;
    END IF;
  END IF;

  IF v_missing <> '' THEN
    RAISE EXCEPTION 'Pre-flight failed: missing %', v_missing;
  END IF;

  IF EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'profiles'
      AND column_name = 'role'
      AND data_type = 'text'
  ) IS NOT TRUE THEN
    RAISE EXCEPTION 'Pre-flight failed: public.profiles.role is not text. Review trigger cast before running.';
  END IF;
END
$$;

-- 1) Own profile read policy
DROP POLICY IF EXISTS "Users can view own profile" ON public.profiles;
CREATE POLICY "Users can view own profile"
  ON public.profiles
  FOR SELECT
  TO authenticated
  USING (id = auth.uid());

-- 2) Auto-create profile for new auth users
CREATE OR REPLACE FUNCTION public.handle_new_user_profile()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, auth
AS $$
DECLARE
  v_role TEXT;
  v_name TEXT;
  v_meta JSONB := COALESCE(NEW.raw_user_meta_data, '{}'::jsonb);
BEGIN
  -- Never trust privileged roles from user metadata
  v_role := lower(btrim(COALESCE(v_meta->>'role', 'student')));
  IF v_role NOT IN ('student', 'teacher', 'alima', 'parent') THEN
    v_role := 'student';
  END IF;

  v_name := COALESCE(
    NULLIF(btrim(COALESCE(v_meta->>'full_name', '')), ''),
    NULLIF(btrim(COALESCE(v_meta->>'name', '')), ''),
    NULLIF(split_part(COALESCE(NEW.email, ''), '@', 1), ''),
    'user'
  );

  INSERT INTO public.profiles (id, full_name, role, is_active)
  VALUES (NEW.id, v_name, v_role, true)
  ON CONFLICT (id) DO NOTHING;

  RETURN NEW;
EXCEPTION WHEN OTHERS THEN
  -- Never block auth signup if profile insert fails; log for admin
  RAISE WARNING 'handle_new_user_profile failed for %: %', NEW.id, SQLERRM;
  RETURN NEW;
END;
$$;

ALTER FUNCTION public.handle_new_user_profile() OWNER TO postgres;
REVOKE ALL ON FUNCTION public.handle_new_user_profile() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.handle_new_user_profile() FROM anon;
REVOKE ALL ON FUNCTION public.handle_new_user_profile() FROM authenticated;

DROP TRIGGER IF EXISTS on_auth_user_created_profile ON auth.users;
CREATE TRIGGER on_auth_user_created_profile
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user_profile();

-- 3) Designated President profile: create or repair (no blanket backfill)
INSERT INTO public.profiles (id, full_name, role, is_active)
SELECT
  u.id,
  COALESCE(
    NULLIF(btrim(COALESCE(u.raw_user_meta_data->>'full_name', '')), ''),
    NULLIF(btrim(COALESCE(u.raw_user_meta_data->>'name', '')), ''),
    split_part(COALESCE(u.email, 'user@local'), '@', 1)
  ),
  'president',
  true
FROM auth.users u
WHERE lower(COALESCE(u.email, '')) = lower('nawabihuzaifa@gmail.com')
ON CONFLICT (id) DO UPDATE
SET role = 'president',
    is_active = true;

-- 4) Post-run verification
SELECT 'profile' AS kind, u.email, p.role, p.is_active::text AS detail
FROM auth.users u
LEFT JOIN public.profiles p ON p.id = u.id
WHERE lower(COALESCE(u.email, '')) = lower('nawabihuzaifa@gmail.com')
UNION ALL
SELECT 'policy', tablename, policyname, cmd
FROM pg_policies
WHERE schemaname = 'public'
  AND tablename = 'profiles'
  AND policyname = 'Users can view own profile'
UNION ALL
SELECT 'trigger', tgrelid::regclass::text, tgname, 'enabled'
FROM pg_trigger
WHERE tgname = 'on_auth_user_created_profile'
  AND NOT tgisinternal
UNION ALL
SELECT 'function', 'handle_new_user_profile',
       'security_definer=' || prosecdef::text || ', owner=' || proowner::regrole::text,
       'anon_exec=' || has_function_privilege('anon', oid, 'EXECUTE')::text
         || ', authenticated_exec=' || has_function_privilege('authenticated', oid, 'EXECUTE')::text
FROM pg_proc
WHERE pronamespace = 'public'::regnamespace
  AND proname = 'handle_new_user_profile'
ORDER BY 1, 2, 3;
