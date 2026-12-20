-- ====================================================================
-- JAMIA HASSAN BIN SABIT
-- ACCOUNTANT PERMISSIONS — LIVE-ALIGNED MIGRATION
-- Depends on: public.profiles, public.has_active_role(text[])
-- Notes: includes all flags the app reads/writes, including
--        can_register_imdad_applications, can_record_approved_disbursements,
--        can_manage_policies. One default row is seeded.
-- Run as `postgres` in Supabase SQL Editor.
-- ====================================================================

DO $$
BEGIN
  IF to_regclass('public.profiles') IS NULL THEN
    RAISE EXCEPTION 'Pre-flight failed: public.profiles is missing.';
  END IF;
  IF to_regprocedure('public.has_active_role(text[])') IS NULL THEN
    RAISE EXCEPTION 'Pre-flight failed: public.has_active_role(text[]) is missing.';
  END IF;
END
$$;

CREATE TABLE IF NOT EXISTS public.accountant_permissions (
  id TEXT PRIMARY KEY DEFAULT 'perm-accountant-default',
  can_view_submissions BOOLEAN NOT NULL DEFAULT true,
  can_verify_payments BOOLEAN NOT NULL DEFAULT true,
  can_reject_payments BOOLEAN NOT NULL DEFAULT true,
  can_manage_fees BOOLEAN NOT NULL DEFAULT true,
  can_generate_receipts BOOLEAN NOT NULL DEFAULT true,
  can_view_reports BOOLEAN NOT NULL DEFAULT true,
  can_view_income_expense BOOLEAN NOT NULL DEFAULT true,
  can_manage_payment_settings BOOLEAN NOT NULL DEFAULT false,
  can_register_imdad_applications BOOLEAN NOT NULL DEFAULT true,
  can_record_approved_disbursements BOOLEAN NOT NULL DEFAULT true,
  can_manage_policies BOOLEAN NOT NULL DEFAULT false,
  updated_by TEXT NOT NULL DEFAULT 'Presidential Governance',
  updated_by_user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

ALTER TABLE public.accountant_permissions
  ADD COLUMN IF NOT EXISTS can_register_imdad_applications BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS can_record_approved_disbursements BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS can_manage_policies BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS can_manage_payment_settings BOOLEAN NOT NULL DEFAULT false;

INSERT INTO public.accountant_permissions (id)
VALUES ('perm-accountant-default')
ON CONFLICT (id) DO NOTHING;

REVOKE ALL ON TABLE public.accountant_permissions FROM PUBLIC;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.accountant_permissions TO authenticated;

ALTER TABLE public.accountant_permissions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "acct_perms_read" ON public.accountant_permissions;
DROP POLICY IF EXISTS "acct_perms_president_write" ON public.accountant_permissions;

CREATE POLICY "acct_perms_read"
  ON public.accountant_permissions FOR SELECT
  TO authenticated
  USING (
    public.has_active_role(ARRAY['president', 'accountant'])
  );

CREATE POLICY "acct_perms_president_write"
  ON public.accountant_permissions FOR ALL
  TO authenticated
  USING (public.has_active_role(ARRAY['president']))
  WITH CHECK (public.has_active_role(ARRAY['president']));

SELECT to_regclass('public.accountant_permissions') AS accountant_permissions_table,
       (SELECT count(*) FROM public.accountant_permissions) AS row_count,
       (SELECT count(*) FROM pg_policies WHERE schemaname = 'public' AND tablename = 'accountant_permissions') AS policy_count;
