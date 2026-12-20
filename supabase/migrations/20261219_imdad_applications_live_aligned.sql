-- ====================================================================
-- JAMIA HASSAN BIN SABIT
-- IMDAD / ZAKAT APPLICATIONS — LIVE-ALIGNED MIGRATION
-- File: supabase/migrations/20261219_imdad_applications_live_aligned.sql
-- Depends on: public.profiles, public.has_active_role(text[])
-- Safety: creates one table + policies + indexes if missing.
--         If the table already exists on live, adds missing columns safely.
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

CREATE TABLE IF NOT EXISTS public.imdad_applications (
  id TEXT PRIMARY KEY,
  applicant_name TEXT NOT NULL,
  cnic_or_id TEXT NOT NULL DEFAULT '',
  phone TEXT NOT NULL DEFAULT '',
  fund_type TEXT NOT NULL DEFAULT 'imdad' CHECK (fund_type IN ('zakat', 'imdad')),
  category TEXT NOT NULL DEFAULT 'monthly_ration',
  requested_amount NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (requested_amount >= 0),
  approved_amount NUMERIC(12,2),
  family_members INTEGER NOT NULL DEFAULT 1,
  supporting_doc_name TEXT,
  supporting_doc_url TEXT,
  supporting_doc_path TEXT,
  registered_by TEXT,
  registered_by_user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  registered_by_role TEXT,
  verified_by TEXT,
  verified_at TIMESTAMPTZ,
  reviewed_by TEXT,
  reviewed_by_user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  president_decision_by TEXT,
  president_decision_at TIMESTAMPTZ,
  president_decision_notes TEXT,
  disbursed_by TEXT,
  disbursed_at TIMESTAMPTZ,
  disbursement_mode TEXT CHECK (disbursement_mode IS NULL OR disbursement_mode IN ('bank_transfer', 'upi_qr', 'cash', 'cheque')),
  disbursement_reference TEXT,
  disbursement_ledger_id TEXT,
  notes TEXT,
  status TEXT NOT NULL DEFAULT 'submitted' CHECK (status IN ('submitted', 'verified', 'approved', 'disbursed', 'rejected')),
  applied_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- Safe column reconciliation if a partial table already exists
ALTER TABLE public.imdad_applications
  ADD COLUMN IF NOT EXISTS fund_type TEXT NOT NULL DEFAULT 'imdad',
  ADD COLUMN IF NOT EXISTS approved_amount NUMERIC(12,2),
  ADD COLUMN IF NOT EXISTS supporting_doc_name TEXT,
  ADD COLUMN IF NOT EXISTS supporting_doc_url TEXT,
  ADD COLUMN IF NOT EXISTS supporting_doc_path TEXT,
  ADD COLUMN IF NOT EXISTS registered_by TEXT,
  ADD COLUMN IF NOT EXISTS registered_by_user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS registered_by_role TEXT,
  ADD COLUMN IF NOT EXISTS verified_by TEXT,
  ADD COLUMN IF NOT EXISTS verified_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS reviewed_by TEXT,
  ADD COLUMN IF NOT EXISTS reviewed_by_user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS president_decision_by TEXT,
  ADD COLUMN IF NOT EXISTS president_decision_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS president_decision_notes TEXT,
  ADD COLUMN IF NOT EXISTS disbursed_by TEXT,
  ADD COLUMN IF NOT EXISTS disbursed_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS disbursement_mode TEXT,
  ADD COLUMN IF NOT EXISTS disbursement_reference TEXT,
  ADD COLUMN IF NOT EXISTS disbursement_ledger_id TEXT,
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now());

CREATE INDEX IF NOT EXISTS idx_imdad_applications_status ON public.imdad_applications (status, applied_at DESC);
CREATE INDEX IF NOT EXISTS idx_imdad_applications_fund ON public.imdad_applications (fund_type);

REVOKE ALL ON TABLE public.imdad_applications FROM PUBLIC;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.imdad_applications TO authenticated;
GRANT INSERT ON TABLE public.imdad_applications TO anon;

ALTER TABLE public.imdad_applications ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "imdad_applications_public_submit" ON public.imdad_applications;
DROP POLICY IF EXISTS "imdad_applications_staff_insert" ON public.imdad_applications;
DROP POLICY IF EXISTS "imdad_applications_staff_read" ON public.imdad_applications;
DROP POLICY IF EXISTS "imdad_applications_staff_update" ON public.imdad_applications;
DROP POLICY IF EXISTS "imdad_applications_president_delete" ON public.imdad_applications;

-- Public applicant submission: only a fresh 'submitted' record, no decision fields
CREATE POLICY "imdad_applications_public_submit"
  ON public.imdad_applications FOR INSERT
  TO anon
  WITH CHECK (
    status = 'submitted'
    AND approved_amount IS NULL
    AND verified_at IS NULL
    AND president_decision_at IS NULL
    AND disbursed_at IS NULL
    AND requested_amount > 0
  );

-- Signed-in registration (President/Accountant) also starts as 'submitted'
CREATE POLICY "imdad_applications_staff_insert"
  ON public.imdad_applications FOR INSERT
  TO authenticated
  WITH CHECK (
    status = 'submitted'
    AND requested_amount > 0
  );

CREATE POLICY "imdad_applications_staff_read"
  ON public.imdad_applications FOR SELECT
  TO authenticated
  USING (
    public.has_active_role(ARRAY['president', 'accountant', 'nazim', 'nazim_e_taleemaat'])
  );

CREATE POLICY "imdad_applications_staff_update"
  ON public.imdad_applications FOR UPDATE
  TO authenticated
  USING (
    public.has_active_role(ARRAY['president', 'accountant', 'nazim_e_taleemaat'])
  )
  WITH CHECK (
    public.has_active_role(ARRAY['president', 'accountant', 'nazim_e_taleemaat'])
  );

CREATE POLICY "imdad_applications_president_delete"
  ON public.imdad_applications FOR DELETE
  TO authenticated
  USING (public.has_active_role(ARRAY['president']));

-- Post-run verification
SELECT to_regclass('public.imdad_applications') AS imdad_table,
       (SELECT count(*) FROM pg_policies WHERE schemaname = 'public' AND tablename = 'imdad_applications') AS policy_count;
