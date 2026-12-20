-- ====================================================================
-- JAMIA HASSAN BIN SABIT
-- PAYMENT AUDIT LOGS — LIVE-ALIGNED MIGRATION
-- Depends on: public.profiles, public.has_active_role(text[])
-- Notes: append-only. Action/type checks include every value the app and
--        the live RPCs (verify, reject, reversal, imdad, policy, content)
--        write. Trigger blocks UPDATE and DELETE.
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

CREATE TABLE IF NOT EXISTS public.payment_audit_logs (
  id TEXT PRIMARY KEY,
  payment_type TEXT NOT NULL CHECK (payment_type IN (
    'imdad', 'zakat', 'fees', 'donations', 'educational_support',
    'settings', 'permissions', 'policy', 'daily_content'
  )),
  action TEXT NOT NULL CHECK (action IN (
    'create', 'update', 'activate', 'deactivate', 'clear',
    'verify_payment', 'reject_payment', 'ledger_entry', 'permission_update',
    'reversal', 'correction', 'policy_update',
    'imdad_register', 'imdad_verify', 'imdad_approve', 'imdad_reject',
    'imdad_disbursement', 'content_update'
  )),
  changed_by TEXT NOT NULL,
  changed_by_user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  timestamp TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  details TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_payment_audit_logs_ts ON public.payment_audit_logs (timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_payment_audit_logs_type ON public.payment_audit_logs (payment_type);

REVOKE ALL ON TABLE public.payment_audit_logs FROM PUBLIC;
GRANT SELECT, INSERT ON TABLE public.payment_audit_logs TO authenticated;

ALTER TABLE public.payment_audit_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "payment_audit_logs_staff_read" ON public.payment_audit_logs;
DROP POLICY IF EXISTS "payment_audit_logs_staff_insert" ON public.payment_audit_logs;

CREATE POLICY "payment_audit_logs_staff_read"
  ON public.payment_audit_logs FOR SELECT
  TO authenticated
  USING (
    public.has_active_role(ARRAY['president', 'accountant', 'nazim', 'nazim_e_taleemaat'])
  );

CREATE POLICY "payment_audit_logs_staff_insert"
  ON public.payment_audit_logs FOR INSERT
  TO authenticated
  WITH CHECK (
    public.has_active_role(ARRAY['president', 'accountant', 'nazim', 'nazim_e_taleemaat'])
  );

CREATE OR REPLACE FUNCTION public.prevent_payment_audit_log_mutation()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
BEGIN
  RAISE EXCEPTION 'payment_audit_logs is append-only. UPDATE and DELETE are not allowed.';
END;
$$;

DROP TRIGGER IF EXISTS trg_prevent_payment_audit_log_mutation ON public.payment_audit_logs;
CREATE TRIGGER trg_prevent_payment_audit_log_mutation
  BEFORE UPDATE OR DELETE ON public.payment_audit_logs
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_payment_audit_log_mutation();

SELECT to_regclass('public.payment_audit_logs') AS payment_audit_logs_table,
       (SELECT count(*) FROM pg_policies WHERE schemaname = 'public' AND tablename = 'payment_audit_logs') AS policy_count;
