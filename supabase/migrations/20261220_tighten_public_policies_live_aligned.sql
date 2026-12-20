-- ====================================================================
-- JAMIA HASSAN BIN SABIT
-- PUBLIC POLICY HARDENING — LIVE-ALIGNED MIGRATION
-- Based on live pg_policies audit (2026-12-20).
-- Fixes:
--   1. Public insert policies with WITH CHECK (true) on donations and
--      sponsorship_payments are removed (app uses payment_records).
--   2. Public admissions insert limited to status = 'pending'.
--   3. Admissions staff policy uses active roles and explicit WITH CHECK.
--   4. Public imdad submit policy also allows signed-in users.
--   5. Self profile update cannot change role / is_active / id.
-- Run as `postgres` in Supabase SQL Editor.
-- ====================================================================

-- 1) Remove unrestricted public inserts on legacy finance tables
DROP POLICY IF EXISTS "Public donors can record donation receipts" ON public.donations;
DROP POLICY IF EXISTS "Sponsors can submit sponsorship payments" ON public.sponsorship_payments;

-- 2) Admissions: public applicant can only submit a pending application
DROP POLICY IF EXISTS "Public prospective students can submit applications" ON public.admissions;
CREATE POLICY "Public prospective students can submit applications"
  ON public.admissions
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (status = 'pending');

DROP POLICY IF EXISTS "President and Admission Staff can view and review applications" ON public.admissions;
CREATE POLICY "President and Admission Staff can view and review applications"
  ON public.admissions
  FOR ALL
  TO authenticated
  USING (
    public.get_auth_role() IN ('president', 'nazim', 'nazim_e_taleemaat', 'admission_staff')
  )
  WITH CHECK (
    public.get_auth_role() IN ('president', 'nazim', 'nazim_e_taleemaat', 'admission_staff')
  );

-- 3) Imdad public submit: allow both anonymous and signed-in applicants
DROP POLICY IF EXISTS "imdad_applications_public_submit" ON public.imdad_applications;
CREATE POLICY "imdad_applications_public_submit"
  ON public.imdad_applications
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (
    status = 'submitted'
    AND approved_amount IS NULL
    AND verified_at IS NULL
    AND president_decision_at IS NULL
    AND disbursed_at IS NULL
    AND requested_amount > 0
  );

-- 4) Profiles: block self privilege escalation
CREATE OR REPLACE FUNCTION public.prevent_profile_privilege_self_escalation()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, auth
AS $$
BEGIN
  -- Service role / SQL editor has no auth.uid()
  IF auth.uid() IS NULL THEN
    RETURN NEW;
  END IF;

  IF public.has_active_role(ARRAY['president']) THEN
    RETURN NEW;
  END IF;

  IF auth.uid() = OLD.id AND (
    NEW.role IS DISTINCT FROM OLD.role
    OR NEW.is_active IS DISTINCT FROM OLD.is_active
    OR NEW.id IS DISTINCT FROM OLD.id
    OR NEW.created_at IS DISTINCT FROM OLD.created_at
  ) THEN
    RAISE EXCEPTION 'Privilege fields cannot be changed from your own profile.';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_prevent_profile_privilege_self_escalation ON public.profiles;
CREATE TRIGGER trg_prevent_profile_privilege_self_escalation
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_profile_privilege_self_escalation();

-- Post-run verification
SELECT 'policy' AS kind, tablename, policyname
FROM pg_policies
WHERE (tablename = 'admissions' AND policyname IN (
        'Public prospective students can submit applications',
        'President and Admission Staff can view and review applications'))
   OR (tablename = 'imdad_applications' AND policyname = 'imdad_applications_public_submit')
UNION ALL
SELECT 'trigger', 'profiles', tgname
FROM pg_trigger
WHERE tgname = 'trg_prevent_profile_privilege_self_escalation'
ORDER BY kind, tablename, policyname;
