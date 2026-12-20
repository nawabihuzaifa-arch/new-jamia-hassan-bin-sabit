-- ====================================================================
-- JAMIA HASSAN BIN SABIT
-- FINANCIAL LEDGER — LIVE-ALIGNED MIGRATION
-- File: supabase/migrations/20261219_financial_ledger_live_aligned.sql
-- Depends on: public.profiles, public.has_active_role(text[]),
--             public.payment_records
-- Safety: creates one table + policies + indexes. No data changes.
-- Run as `postgres` in Supabase SQL Editor.
-- ====================================================================

DO $$
BEGIN
  IF to_regclass('public.payment_records') IS NULL THEN
    RAISE EXCEPTION 'Pre-flight failed: public.payment_records is missing. Apply 20261219_payment_records_live_aligned.sql first.';
  END IF;
  IF to_regprocedure('public.has_active_role(text[])') IS NULL THEN
    RAISE EXCEPTION 'Pre-flight failed: public.has_active_role(text[]) is missing.';
  END IF;
END
$$;

CREATE TABLE IF NOT EXISTS public.financial_ledger (
  id TEXT PRIMARY KEY,
  entry_type TEXT NOT NULL CHECK (entry_type IN ('income', 'expense')),
  category TEXT NOT NULL CHECK (category IN (
    'imdad', 'zakat', 'fees', 'donations', 'educational_support',
    'salaries', 'utilities', 'maintenance', 'kitchen_ration',
    'scholarships', 'books_printing', 'other'
  )),
  title TEXT NOT NULL,
  title_hi TEXT,
  title_ur TEXT,
  amount NUMERIC(12,2) NOT NULL CHECK (amount > 0),
  date DATE NOT NULL DEFAULT CURRENT_DATE,
  payment_mode TEXT NOT NULL DEFAULT 'bank_transfer' CHECK (payment_mode IN ('bank_transfer', 'upi_qr', 'cash', 'cheque')),
  reference_no TEXT,
  linked_payment_id TEXT REFERENCES public.payment_records(id) ON DELETE SET NULL,
  linked_imdad_id TEXT,
  approved_by_president TEXT,
  is_verified_immutable BOOLEAN NOT NULL DEFAULT true,
  is_reversed BOOLEAN NOT NULL DEFAULT false,
  reversed_by_entry_id TEXT,
  reversal_of_entry_id TEXT,
  reversal_reason TEXT,
  reversed_by TEXT,
  reversed_at TIMESTAMPTZ,
  notes TEXT,
  recorded_by TEXT NOT NULL DEFAULT '',
  recorded_by_user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_financial_ledger_date ON public.financial_ledger (date DESC);
CREATE INDEX IF NOT EXISTS idx_financial_ledger_linked_payment ON public.financial_ledger (linked_payment_id);
CREATE INDEX IF NOT EXISTS idx_financial_ledger_linked_imdad ON public.financial_ledger (linked_imdad_id);

REVOKE ALL ON TABLE public.financial_ledger FROM PUBLIC;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.financial_ledger TO authenticated;

ALTER TABLE public.financial_ledger ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "financial_ledger_staff_read" ON public.financial_ledger;
DROP POLICY IF EXISTS "financial_ledger_staff_insert" ON public.financial_ledger;
DROP POLICY IF EXISTS "financial_ledger_staff_update" ON public.financial_ledger;
DROP POLICY IF EXISTS "financial_ledger_president_delete" ON public.financial_ledger;

CREATE POLICY "financial_ledger_staff_read"
  ON public.financial_ledger FOR SELECT
  TO authenticated
  USING (
    public.has_active_role(ARRAY['president', 'accountant', 'nazim', 'nazim_e_taleemaat'])
  );

CREATE POLICY "financial_ledger_staff_insert"
  ON public.financial_ledger FOR INSERT
  TO authenticated
  WITH CHECK (
    public.has_active_role(ARRAY['president', 'accountant', 'nazim_e_taleemaat'])
  );

CREATE POLICY "financial_ledger_staff_update"
  ON public.financial_ledger FOR UPDATE
  TO authenticated
  USING (
    public.has_active_role(ARRAY['president', 'accountant', 'nazim_e_taleemaat'])
  )
  WITH CHECK (
    public.has_active_role(ARRAY['president', 'accountant', 'nazim_e_taleemaat'])
  );

CREATE POLICY "financial_ledger_president_delete"
  ON public.financial_ledger FOR DELETE
  TO authenticated
  USING (public.has_active_role(ARRAY['president']));

-- Post-run verification
SELECT to_regclass('public.financial_ledger') AS financial_ledger_table,
       (SELECT count(*) FROM pg_policies WHERE schemaname = 'public' AND tablename = 'financial_ledger') AS policy_count;
