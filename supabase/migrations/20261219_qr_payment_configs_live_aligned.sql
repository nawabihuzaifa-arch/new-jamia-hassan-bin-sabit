-- ====================================================================
-- JAMIA HASSAN BIN SABIT
-- QR PAYMENT CONFIGS — LIVE-ALIGNED MIGRATION
-- Depends on: public.profiles, public.has_active_role(text[])
-- Notes: columns match app payload (QRPaymentConfig). Anon sees only
--        active + configured rows. President/Accountant manage rows.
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

CREATE TABLE IF NOT EXISTS public.qr_payment_configs (
  id TEXT PRIMARY KEY,
  type TEXT NOT NULL UNIQUE CHECK (type IN ('imdad', 'zakat', 'fees', 'donations', 'educational_support')),
  title TEXT NOT NULL,
  title_ur TEXT NOT NULL,
  title_hi TEXT,
  is_configured BOOLEAN NOT NULL DEFAULT false,
  upi_id TEXT,
  account_title TEXT,
  account_number TEXT,
  bank_name TEXT,
  branch TEXT,
  ifsc_or_iban TEXT,
  account_type TEXT NOT NULL DEFAULT 'trust' CHECK (account_type IN ('trust', 'zakat_dedicated', 'current', 'savings', 'waqf')),
  qr_image_url TEXT,
  qr_storage_path TEXT,
  qr_storage_type TEXT CHECK (qr_storage_type IS NULL OR qr_storage_type IN ('cloud', 'external_url', 'local_preview', 'auto_upi')),
  is_active BOOLEAN NOT NULL DEFAULT false,
  bank_enabled BOOLEAN NOT NULL DEFAULT true,
  upi_enabled BOOLEAN NOT NULL DEFAULT true,
  instructions TEXT NOT NULL DEFAULT '',
  instructions_ur TEXT NOT NULL DEFAULT '',
  instructions_hi TEXT,
  reference_prefix TEXT NOT NULL DEFAULT 'PAY',
  provider_status TEXT,
  last_updated TEXT,
  last_updated_by TEXT,
  updated_by_user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

REVOKE ALL ON TABLE public.qr_payment_configs FROM PUBLIC;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.qr_payment_configs TO authenticated;
GRANT SELECT ON TABLE public.qr_payment_configs TO anon;

ALTER TABLE public.qr_payment_configs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "qr_configs_public_read_active" ON public.qr_payment_configs;
DROP POLICY IF EXISTS "qr_configs_finance_read_all" ON public.qr_payment_configs;
DROP POLICY IF EXISTS "qr_configs_finance_insert" ON public.qr_payment_configs;
DROP POLICY IF EXISTS "qr_configs_finance_update" ON public.qr_payment_configs;
DROP POLICY IF EXISTS "qr_configs_president_delete" ON public.qr_payment_configs;

CREATE POLICY "qr_configs_public_read_active"
  ON public.qr_payment_configs FOR SELECT
  TO anon
  USING (is_active = true AND is_configured = true);

CREATE POLICY "qr_configs_finance_read_all"
  ON public.qr_payment_configs FOR SELECT
  TO authenticated
  USING (
    (is_active = true AND is_configured = true)
    OR public.has_active_role(ARRAY['president', 'accountant', 'nazim', 'nazim_e_taleemaat'])
  );

CREATE POLICY "qr_configs_finance_insert"
  ON public.qr_payment_configs FOR INSERT
  TO authenticated
  WITH CHECK (
    public.has_active_role(ARRAY['president', 'accountant'])
  );

CREATE POLICY "qr_configs_finance_update"
  ON public.qr_payment_configs FOR UPDATE
  TO authenticated
  USING (
    public.has_active_role(ARRAY['president', 'accountant'])
  )
  WITH CHECK (
    public.has_active_role(ARRAY['president', 'accountant'])
  );

CREATE POLICY "qr_configs_president_delete"
  ON public.qr_payment_configs FOR DELETE
  TO authenticated
  USING (public.has_active_role(ARRAY['president']));

SELECT to_regclass('public.qr_payment_configs') AS qr_payment_configs_table,
       (SELECT count(*) FROM pg_policies WHERE schemaname = 'public' AND tablename = 'qr_payment_configs') AS policy_count;
