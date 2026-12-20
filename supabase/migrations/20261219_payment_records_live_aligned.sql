-- ====================================================================
-- JAMIA HASSAN BIN SABIT
-- PAYMENT RECORDS — LIVE-ALIGNED MIGRATION
-- File: supabase/migrations/20261219_payment_records_live_aligned.sql
-- Depends on: public.profiles (id uuid, role text, is_active bool),
--             public.has_active_role(text[]) (storage buckets migration)
-- Safety: creates one table + policies + helper indexes. No data changes.
-- Run as `postgres` in Supabase SQL Editor.
-- ====================================================================

DO $$
BEGIN
  IF to_regclass('public.profiles') IS NULL THEN
    RAISE EXCEPTION 'Pre-flight failed: public.profiles is missing.';
  END IF;
  IF to_regprocedure('public.has_active_role(text[])') IS NULL THEN
    RAISE EXCEPTION 'Pre-flight failed: public.has_active_role(text[]) is missing. Apply 20261219_missing_storage_buckets_live_aligned.sql first.';
  END IF;
END
$$;

CREATE TABLE IF NOT EXISTS public.payment_records (
  id TEXT PRIMARY KEY,
  payment_type TEXT NOT NULL CHECK (payment_type IN ('imdad', 'zakat', 'fees', 'donations', 'educational_support')),
  donor_or_student_name TEXT NOT NULL,
  contact_phone TEXT NOT NULL DEFAULT '',
  email TEXT,
  amount NUMERIC(12,2) NOT NULL CHECK (amount > 0),
  transaction_id TEXT NOT NULL,
  reference_number TEXT NOT NULL UNIQUE,
  date DATE NOT NULL DEFAULT CURRENT_DATE,
  status TEXT NOT NULL DEFAULT 'pending_verification' CHECK (status IN ('pending_verification', 'verified', 'rejected')),
  payment_method TEXT DEFAULT 'qr_upi' CHECK (payment_method IS NULL OR payment_method IN ('qr_upi', 'bank_transfer', 'cash', 'upi_manual')),
  proof_image_url TEXT,
  proof_storage_path TEXT,
  proof_file_name TEXT,
  fee_invoice_id TEXT,
  student_reg_no TEXT,
  student_id TEXT,
  course_name TEXT,
  notes TEXT,
  receipt_number TEXT UNIQUE,
  receipt_issued_at TIMESTAMPTZ,
  verified_by TEXT,
  verified_by_user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  verified_at TIMESTAMPTZ,
  rejection_reason TEXT,
  verification_notes TEXT,
  recorded_by_role TEXT,
  is_verified_immutable BOOLEAN NOT NULL DEFAULT true,
  is_reversed BOOLEAN NOT NULL DEFAULT false,
  reversal_reason TEXT,
  reversed_by TEXT,
  reversed_at TIMESTAMPTZ,
  reversed_by_entry_id TEXT,
  created_by_user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  submitted_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- Blocks duplicate active Transaction ID / UTRs while allowing resubmission after rejection
CREATE UNIQUE INDEX IF NOT EXISTS uq_payment_records_active_txn_id
  ON public.payment_records (upper(btrim(transaction_id)))
  WHERE status <> 'rejected';

CREATE INDEX IF NOT EXISTS idx_payment_records_status ON public.payment_records (status, submitted_at DESC);
CREATE INDEX IF NOT EXISTS idx_payment_records_type ON public.payment_records (payment_type);

REVOKE ALL ON TABLE public.payment_records FROM PUBLIC;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.payment_records TO authenticated;
GRANT INSERT ON TABLE public.payment_records TO anon;

ALTER TABLE public.payment_records ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "payment_records_anon_pending_insert" ON public.payment_records;
DROP POLICY IF EXISTS "payment_records_staff_insert" ON public.payment_records;
DROP POLICY IF EXISTS "payment_records_staff_read" ON public.payment_records;
DROP POLICY IF EXISTS "payment_records_staff_update" ON public.payment_records;
DROP POLICY IF EXISTS "payment_records_president_delete" ON public.payment_records;

-- Public payment portal: anon can submit only a fresh pending record
CREATE POLICY "payment_records_anon_pending_insert"
  ON public.payment_records FOR INSERT
  TO anon
  WITH CHECK (
    status = 'pending_verification'
    AND receipt_number IS NULL
    AND receipt_issued_at IS NULL
    AND verified_by IS NULL
    AND verified_at IS NULL
    AND rejection_reason IS NULL
    AND amount > 0
  );

-- Signed-in users can submit pending records too
CREATE POLICY "payment_records_staff_insert"
  ON public.payment_records FOR INSERT
  TO authenticated
  WITH CHECK (
    status = 'pending_verification'
    AND receipt_number IS NULL
    AND verified_by IS NULL
    AND verified_at IS NULL
    AND amount > 0
  );

-- Finance/admin staff can read all records
CREATE POLICY "payment_records_staff_read"
  ON public.payment_records FOR SELECT
  TO authenticated
  USING (
    public.has_active_role(ARRAY['president', 'accountant', 'nazim', 'nazim_e_taleemaat'])
  );

-- Finance/admin staff can update (verify/reject/reverse)
CREATE POLICY "payment_records_staff_update"
  ON public.payment_records FOR UPDATE
  TO authenticated
  USING (
    public.has_active_role(ARRAY['president', 'accountant', 'nazim_e_taleemaat'])
  )
  WITH CHECK (
    public.has_active_role(ARRAY['president', 'accountant', 'nazim_e_taleemaat'])
  );

CREATE POLICY "payment_records_president_delete"
  ON public.payment_records FOR DELETE
  TO authenticated
  USING (public.has_active_role(ARRAY['president']));

-- Post-run verification
SELECT to_regclass('public.payment_records') AS payment_records_table,
       (SELECT count(*) FROM pg_policies WHERE schemaname = 'public' AND tablename = 'payment_records') AS policy_count;
