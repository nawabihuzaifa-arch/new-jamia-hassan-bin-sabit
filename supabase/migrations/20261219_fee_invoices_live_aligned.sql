-- ====================================================================
-- JAMIA HASSAN BIN SABIT
-- FEE INVOICES — LIVE-ALIGNED MIGRATION
-- Depends on: public.profiles, public.has_active_role(text[])
-- Notes: columns match app payload (createFeeInvoice / getFeeInvoices /
--        updateFeeInvoiceStatus and verify_payment_record).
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

CREATE TABLE IF NOT EXISTS public.fee_invoices (
  id TEXT PRIMARY KEY,
  student_id TEXT NOT NULL,
  student_name TEXT,
  student_reg TEXT NOT NULL,
  amount NUMERIC(12,2) NOT NULL CHECK (amount > 0),
  due_date DATE NOT NULL,
  status TEXT NOT NULL DEFAULT 'unpaid' CHECK (status IN ('paid', 'unpaid', 'waived', 'overdue')),
  month_year TEXT NOT NULL,
  invoice_no TEXT NOT NULL UNIQUE,
  created_by_user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_fee_invoices_student_reg ON public.fee_invoices (upper(btrim(student_reg)));
CREATE INDEX IF NOT EXISTS idx_fee_invoices_status ON public.fee_invoices (status);
CREATE INDEX IF NOT EXISTS idx_fee_invoices_due_date ON public.fee_invoices (due_date DESC);

REVOKE ALL ON TABLE public.fee_invoices FROM PUBLIC;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.fee_invoices TO authenticated;

ALTER TABLE public.fee_invoices ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "fee_invoices_staff_read" ON public.fee_invoices;
DROP POLICY IF EXISTS "fee_invoices_finance_insert" ON public.fee_invoices;
DROP POLICY IF EXISTS "fee_invoices_finance_update" ON public.fee_invoices;
DROP POLICY IF EXISTS "fee_invoices_president_delete" ON public.fee_invoices;

CREATE POLICY "fee_invoices_staff_read"
  ON public.fee_invoices FOR SELECT
  TO authenticated
  USING (
    public.has_active_role(ARRAY['president', 'accountant', 'nazim', 'nazim_e_taleemaat'])
  );

CREATE POLICY "fee_invoices_finance_insert"
  ON public.fee_invoices FOR INSERT
  TO authenticated
  WITH CHECK (
    public.has_active_role(ARRAY['president', 'accountant'])
  );

CREATE POLICY "fee_invoices_finance_update"
  ON public.fee_invoices FOR UPDATE
  TO authenticated
  USING (
    public.has_active_role(ARRAY['president', 'accountant'])
  )
  WITH CHECK (
    public.has_active_role(ARRAY['president', 'accountant'])
  );

-- Student can read only their own fee invoices (matched by profile_id -> reg no or student id)
CREATE POLICY "fee_invoices_student_read"
  ON public.fee_invoices FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.students s
      WHERE s.profile_id = auth.uid()
        AND (
          upper(btrim(s.id::text)) = upper(btrim(fee_invoices.student_reg))
          OR s.id::text = fee_invoices.student_id
        )
    )
  );

CREATE POLICY "fee_invoices_president_delete"
  ON public.fee_invoices FOR DELETE
  TO authenticated
  USING (public.has_active_role(ARRAY['president']));

SELECT to_regclass('public.fee_invoices') AS fee_invoices_table,
       (SELECT count(*) FROM pg_policies WHERE schemaname = 'public' AND tablename = 'fee_invoices') AS policy_count;
