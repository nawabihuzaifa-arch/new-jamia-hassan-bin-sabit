-- ====================================================================
-- JAMIA HASSAN BIN SABIT (جامعہ حسّان بن ثابتؓ)
-- PROPOSED FINANCE BACKEND, RBAC, ATOMIC VERIFICATION RPCs & STORAGE MIGRATION
-- File: supabase/migrations/20261112_proposed_finance_backend_and_storage.sql
-- Status: PROPOSAL ONLY — DO NOT EXECUTE ON PRODUCTION WITHOUT EXPLICIT USER APPROVAL
-- Safety: Idempotent, non-destructive (zero DROP TABLE, zero TRUNCATE, zero data deletion).
-- ====================================================================

-- ####################################################################
-- SECTION 0: PRE-FLIGHT SCHEMA & TYPE VERIFICATION
-- ####################################################################

DO $$
DECLARE
  v_missing_cols TEXT;
  v_id_udt TEXT;
  v_active_udt TEXT;
BEGIN
  IF to_regclass('public.profiles') IS NULL THEN
    RAISE EXCEPTION 'Pre-flight check failed: table public.profiles does not exist.';
  END IF;

  SELECT string_agg(req.col_name, ', ')
  INTO v_missing_cols
  FROM (
    VALUES ('id'), ('role'), ('is_active'), ('full_name')
  ) AS req(col_name)
  WHERE NOT EXISTS (
    SELECT 1
    FROM information_schema.columns c
    WHERE c.table_schema = 'public'
      AND c.table_name = 'profiles'
      AND c.column_name = req.col_name
  );

  IF v_missing_cols IS NOT NULL THEN
    RAISE EXCEPTION 'Pre-flight check failed: public.profiles is missing required column(s): %', v_missing_cols;
  END IF;

  SELECT c.udt_name INTO v_id_udt
  FROM information_schema.columns c
  WHERE c.table_schema = 'public' AND c.table_name = 'profiles' AND c.column_name = 'id';

  IF v_id_udt IS DISTINCT FROM 'uuid' THEN
    RAISE EXCEPTION 'Pre-flight check failed: public.profiles.id must be uuid (found: %).', COALESCE(v_id_udt, 'NULL');
  END IF;

  SELECT c.udt_name INTO v_active_udt
  FROM information_schema.columns c
  WHERE c.table_schema = 'public' AND c.table_name = 'profiles' AND c.column_name = 'is_active';

  IF v_active_udt IS DISTINCT FROM 'bool' THEN
    RAISE EXCEPTION 'Pre-flight check failed: public.profiles.is_active must be boolean (found: %).', COALESCE(v_active_udt, 'NULL');
  END IF;

  IF to_regclass('storage.buckets') IS NULL OR to_regclass('storage.objects') IS NULL THEN
    RAISE EXCEPTION 'Pre-flight check failed: Supabase storage tables (storage.buckets / storage.objects) are missing.';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM pg_proc p
    JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'storage' AND p.proname = 'foldername'
  ) THEN
    RAISE EXCEPTION 'Pre-flight check failed: storage.foldername(text) helper is missing.';
  END IF;
END
$$;

-- ####################################################################
-- SECTION 1: SAFELY EXTEND public.app_role ENUM WITH 'accountant'
-- Note: Downstream functions compare role::text so Postgres never fails
-- on newly appended enum values inside the same migration run.
-- ####################################################################

DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM pg_type t
    JOIN pg_namespace n ON n.oid = t.typnamespace
    WHERE n.nspname = 'public' AND t.typname = 'app_role'
  ) THEN
    IF NOT EXISTS (
      SELECT 1
      FROM pg_enum e
      JOIN pg_type t ON t.oid = e.enumtypid
      JOIN pg_namespace n ON n.oid = t.typnamespace
      WHERE n.nspname = 'public' AND t.typname = 'app_role' AND e.enumlabel = 'accountant'
    ) THEN
      ALTER TYPE public.app_role ADD VALUE 'accountant';
    END IF;
  END IF;
END
$$;

-- ####################################################################
-- SECTION 2: FINANCE TABLES (NON-DESTRUCTIVE CREATION & RECONCILIATION)
-- ####################################################################

-- 2A. Segregated QR & Bank Configurations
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
  qr_storage_type TEXT CHECK (qr_storage_type IN ('cloud', 'external_url', 'local_preview', 'auto_upi')),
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

-- 2B. Accountant Permissions Matrix (President-Exclusive Mutation)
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
  updated_by TEXT NOT NULL DEFAULT 'Presidential Governance',
  updated_by_user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

INSERT INTO public.accountant_permissions (id)
VALUES ('perm-accountant-default')
ON CONFLICT (id) DO NOTHING;

-- 2C. Student Fee Invoices / Challans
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

-- 2D. Payment Submissions & Verification Queue
-- Public submissions ALWAYS start as pending_verification without forged receipts.
CREATE TABLE IF NOT EXISTS public.payment_records (
  id TEXT PRIMARY KEY,
  payment_type TEXT NOT NULL CHECK (payment_type IN ('imdad', 'zakat', 'fees', 'donations', 'educational_support')),
  donor_or_student_name TEXT NOT NULL,
  contact_phone TEXT NOT NULL,
  email TEXT,
  amount NUMERIC(12,2) NOT NULL CHECK (amount > 0),
  transaction_id TEXT NOT NULL,
  reference_number TEXT NOT NULL UNIQUE,
  date DATE NOT NULL DEFAULT CURRENT_DATE,
  status TEXT NOT NULL DEFAULT 'pending_verification' CHECK (status IN ('pending_verification', 'verified', 'rejected')),
  payment_method TEXT DEFAULT 'qr_upi' CHECK (payment_method IN ('qr_upi', 'bank_transfer', 'cash', 'upi_manual')),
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
  submitted_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- Blocks duplicate active Transaction ID / UTRs while allowing resubmission after rejection
CREATE UNIQUE INDEX IF NOT EXISTS uq_payment_records_active_txn_id
  ON public.payment_records (upper(btrim(transaction_id)))
  WHERE status <> 'rejected';

CREATE INDEX IF NOT EXISTS idx_payment_records_status ON public.payment_records (status, submitted_at DESC);
CREATE INDEX IF NOT EXISTS idx_payment_records_type ON public.payment_records (payment_type);

-- 2E. Income & Expense Financial Ledger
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
  notes TEXT,
  recorded_by TEXT NOT NULL,
  recorded_by_user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_financial_ledger_linked_payment
  ON public.financial_ledger (linked_payment_id)
  WHERE linked_payment_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_financial_ledger_date ON public.financial_ledger (date DESC);

-- 2F. Payment & Settings Audit Log (Append-Only for President & Accountant)
CREATE TABLE IF NOT EXISTS public.payment_audit_logs (
  id TEXT PRIMARY KEY,
  payment_type TEXT NOT NULL CHECK (payment_type IN ('imdad', 'zakat', 'fees', 'donations', 'educational_support', 'settings', 'permissions')),
  action TEXT NOT NULL CHECK (action IN (
    'create', 'update', 'activate', 'deactivate', 'clear',
    'verify_payment', 'reject_payment', 'ledger_entry', 'permission_update'
  )),
  changed_by TEXT NOT NULL,
  changed_by_user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  timestamp TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  details TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_payment_audit_logs_ts ON public.payment_audit_logs (timestamp DESC);

-- 2G. Reconcile existing public.imdad_applications without dropping existing columns/data
CREATE TABLE IF NOT EXISTS public.imdad_applications (
  id TEXT PRIMARY KEY,
  applicant_name TEXT NOT NULL,
  cnic_or_id TEXT NOT NULL,
  phone TEXT NOT NULL,
  category TEXT NOT NULL,
  requested_amount NUMERIC NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'submitted',
  family_members INTEGER NOT NULL DEFAULT 1,
  notes TEXT,
  applied_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

ALTER TABLE public.imdad_applications
  ADD COLUMN IF NOT EXISTS reviewed_by TEXT,
  ADD COLUMN IF NOT EXISTS reviewed_by_user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now());

-- ####################################################################
-- SECTION 3: NON-RECURSIVE SECURITY DEFINER AUTHORIZATION HELPERS
-- Executed ONLY by authenticated policies & RPCs; never granted to anon.
-- ####################################################################

CREATE OR REPLACE FUNCTION public.is_finance_president()
RETURNS BOOLEAN
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, public, auth
AS $$
DECLARE
  v_ok BOOLEAN := false;
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN false;
  END IF;

  SELECT EXISTS (
    SELECT 1
    FROM public.profiles p
    WHERE p.id = auth.uid()
      AND p.role::text = 'president'
      AND p.is_active = true
  ) INTO v_ok;

  RETURN COALESCE(v_ok, false);
END;
$$;

REVOKE ALL ON FUNCTION public.is_finance_president() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.is_finance_president() FROM anon;
GRANT EXECUTE ON FUNCTION public.is_finance_president() TO authenticated;

CREATE OR REPLACE FUNCTION public.is_finance_accountant_with(p_permission TEXT)
RETURNS BOOLEAN
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, public, auth
AS $$
DECLARE
  v_is_active_acct BOOLEAN := false;
  v_allowed BOOLEAN := false;
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN false;
  END IF;

  SELECT EXISTS (
    SELECT 1
    FROM public.profiles p
    WHERE p.id = auth.uid()
      AND p.role::text = 'accountant'
      AND p.is_active = true
  ) INTO v_is_active_acct;

  IF NOT v_is_active_acct THEN
    RETURN false;
  END IF;

  SELECT CASE p_permission
    WHEN 'can_view_submissions' THEN COALESCE(ap.can_view_submissions, true)
    WHEN 'can_verify_payments' THEN COALESCE(ap.can_verify_payments, true)
    WHEN 'can_reject_payments' THEN COALESCE(ap.can_reject_payments, true)
    WHEN 'can_manage_fees' THEN COALESCE(ap.can_manage_fees, true)
    WHEN 'can_generate_receipts' THEN COALESCE(ap.can_generate_receipts, true)
    WHEN 'can_view_reports' THEN COALESCE(ap.can_view_reports, true)
    WHEN 'can_view_income_expense' THEN COALESCE(ap.can_view_income_expense, true)
    WHEN 'can_manage_payment_settings' THEN COALESCE(ap.can_manage_payment_settings, false)
    ELSE false
  END
  INTO v_allowed
  FROM public.accountant_permissions ap
  ORDER BY ap.updated_at DESC
  LIMIT 1;

  RETURN COALESCE(v_allowed, false);
END;
$$;

REVOKE ALL ON FUNCTION public.is_finance_accountant_with(TEXT) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.is_finance_accountant_with(TEXT) FROM anon;
GRANT EXECUTE ON FUNCTION public.is_finance_accountant_with(TEXT) TO authenticated;

-- ####################################################################
-- SECTION 4: STORAGE BUCKETS & SCOPED POLICIES
--   1. payment-qr-codes (PUBLIC): 5 MB limit, JPG/PNG/WEBP only.
--      Public read; President or permissioned Accountant write/delete.
--   2. payment-proofs (PRIVATE): 5 MB limit, JPG/PNG/WEBP only.
--      Submitters can upload only into proofs/*; ONLY President or
--      authorized Accountant can view/manage donor proof images.
-- ####################################################################

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'payment-qr-codes',
  'payment-qr-codes',
  true,
  5242880,
  ARRAY['image/jpeg', 'image/jpg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'payment-proofs',
  'payment-proofs',
  false,
  5242880,
  ARRAY['image/jpeg', 'image/jpg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

-- Clean only prior finance storage policies if re-applied (zero impact on other buckets)
DROP POLICY IF EXISTS "finance_qr_public_read" ON storage.objects;
DROP POLICY IF EXISTS "finance_qr_authorized_insert" ON storage.objects;
DROP POLICY IF EXISTS "finance_qr_authorized_update" ON storage.objects;
DROP POLICY IF EXISTS "finance_qr_authorized_delete" ON storage.objects;
DROP POLICY IF EXISTS "finance_proofs_public_upload" ON storage.objects;
DROP POLICY IF EXISTS "finance_proofs_authorized_read" ON storage.objects;
DROP POLICY IF EXISTS "finance_proofs_president_delete" ON storage.objects;

CREATE POLICY "finance_qr_public_read"
  ON storage.objects FOR SELECT
  TO anon, authenticated
  USING (bucket_id = 'payment-qr-codes');

CREATE POLICY "finance_qr_authorized_insert"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'payment-qr-codes'
    AND (storage.foldername(name))[1] = 'qr_codes'
    AND (
      public.is_finance_president()
      OR public.is_finance_accountant_with('can_manage_payment_settings')
    )
  );

CREATE POLICY "finance_qr_authorized_update"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'payment-qr-codes'
    AND (
      public.is_finance_president()
      OR public.is_finance_accountant_with('can_manage_payment_settings')
    )
  )
  WITH CHECK (
    bucket_id = 'payment-qr-codes'
    AND (
      public.is_finance_president()
      OR public.is_finance_accountant_with('can_manage_payment_settings')
    )
  );

CREATE POLICY "finance_qr_authorized_delete"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'payment-qr-codes'
    AND (
      public.is_finance_president()
      OR public.is_finance_accountant_with('can_manage_payment_settings')
    )
  );

-- Private Payment Proofs Bucket Policies
CREATE POLICY "finance_proofs_public_upload"
  ON storage.objects FOR INSERT
  TO anon, authenticated
  WITH CHECK (
    bucket_id = 'payment-proofs'
    AND (storage.foldername(name))[1] = 'proofs'
  );

CREATE POLICY "finance_proofs_authorized_read"
  ON storage.objects FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'payment-proofs'
    AND (
      public.is_finance_president()
      OR public.is_finance_accountant_with('can_view_submissions')
      OR public.is_finance_accountant_with('can_verify_payments')
    )
  );

CREATE POLICY "finance_proofs_president_delete"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'payment-proofs'
    AND public.is_finance_president()
  );

-- 3. course-books (PUBLIC READ / ADMIN WRITE): 25 MB limit, PDF only
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'course-books',
  'course-books',
  true,
  26214400,
  ARRAY['application/pdf']
)
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

DROP POLICY IF EXISTS "course_books_public_read" ON storage.objects;
DROP POLICY IF EXISTS "course_books_academic_write" ON storage.objects;
DROP POLICY IF EXISTS "course_books_academic_delete" ON storage.objects;

CREATE POLICY "course_books_public_read"
  ON storage.objects FOR SELECT
  TO anon, authenticated
  USING (bucket_id = 'course-books');

CREATE POLICY "course_books_academic_write"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'course-books'
    AND (storage.foldername(name))[1] = 'pdfs'
    AND EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = auth.uid()
        AND p.is_active = true
        AND p.role::text IN ('president', 'nazim_e_taleemaat')
    )
  );

CREATE POLICY "course_books_academic_delete"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'course-books'
    AND EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = auth.uid()
        AND p.is_active = true
        AND p.role::text IN ('president', 'nazim_e_taleemaat')
    )
  );

-- ####################################################################
-- SECTION 5: STRICT ROW-LEVEL SECURITY (RLS) FOR ALL FINANCE TABLES
-- ####################################################################

ALTER TABLE public.qr_payment_configs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.accountant_permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.fee_invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payment_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.financial_ledger ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payment_audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.imdad_applications ENABLE ROW LEVEL SECURITY;

-- QR Payment Configs: Public sees ONLY active/configured channels; President (or authorized Accountant) manages
DROP POLICY IF EXISTS "qr_configs_public_read_active" ON public.qr_payment_configs;
DROP POLICY IF EXISTS "qr_configs_finance_read_all" ON public.qr_payment_configs;
DROP POLICY IF EXISTS "qr_configs_finance_manage" ON public.qr_payment_configs;

CREATE POLICY "qr_configs_public_read_active"
  ON public.qr_payment_configs FOR SELECT
  TO anon
  USING (is_active = true AND is_configured = true);

CREATE POLICY "qr_configs_finance_read_all"
  ON public.qr_payment_configs FOR SELECT
  TO authenticated
  USING (
    (is_active = true AND is_configured = true)
    OR public.is_finance_president()
    OR public.is_finance_accountant_with('can_view_submissions')
    OR public.is_finance_accountant_with('can_manage_payment_settings')
  );

CREATE POLICY "qr_configs_finance_manage"
  ON public.qr_payment_configs FOR ALL
  TO authenticated
  USING (
    public.is_finance_president()
    OR public.is_finance_accountant_with('can_manage_payment_settings')
  )
  WITH CHECK (
    public.is_finance_president()
    OR public.is_finance_accountant_with('can_manage_payment_settings')
  );

-- Accountant Permissions: Readable by President & active Accountant; ONLY President may mutate
DROP POLICY IF EXISTS "acct_perms_read" ON public.accountant_permissions;
DROP POLICY IF EXISTS "acct_perms_president_write" ON public.accountant_permissions;

CREATE POLICY "acct_perms_read"
  ON public.accountant_permissions FOR SELECT
  TO authenticated
  USING (
    public.is_finance_president()
    OR EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = auth.uid() AND p.role::text = 'accountant' AND p.is_active = true
    )
  );

CREATE POLICY "acct_perms_president_write"
  ON public.accountant_permissions FOR ALL
  TO authenticated
  USING (public.is_finance_president())
  WITH CHECK (public.is_finance_president());

-- Fee Invoices: Finance-only access (public challan lookup stays minimal via RPC/scoped lookup)
DROP POLICY IF EXISTS "fee_invoices_finance_read" ON public.fee_invoices;
DROP POLICY IF EXISTS "fee_invoices_finance_insert" ON public.fee_invoices;
DROP POLICY IF EXISTS "fee_invoices_finance_update" ON public.fee_invoices;
DROP POLICY IF EXISTS "fee_invoices_president_delete" ON public.fee_invoices;

DROP POLICY IF EXISTS "fee_invoices_student_read" ON public.fee_invoices;

CREATE POLICY "fee_invoices_finance_read"
  ON public.fee_invoices FOR SELECT
  TO authenticated
  USING (
    public.is_finance_president()
    OR public.is_finance_accountant_with('can_manage_fees')
    OR public.is_finance_accountant_with('can_view_submissions')
    OR public.is_finance_accountant_with('can_view_reports')
  );

CREATE POLICY "fee_invoices_student_read"
  ON public.fee_invoices FOR SELECT
  TO authenticated
  USING (
    student_id = auth.uid()::text
  );

CREATE POLICY "fee_invoices_finance_insert"
  ON public.fee_invoices FOR INSERT
  TO authenticated
  WITH CHECK (
    public.is_finance_president()
    OR public.is_finance_accountant_with('can_manage_fees')
  );

CREATE POLICY "fee_invoices_finance_update"
  ON public.fee_invoices FOR UPDATE
  TO authenticated
  USING (
    public.is_finance_president()
    OR public.is_finance_accountant_with('can_manage_fees')
  )
  WITH CHECK (
    public.is_finance_president()
    OR public.is_finance_accountant_with('can_manage_fees')
  );

CREATE POLICY "fee_invoices_president_delete"
  ON public.fee_invoices FOR DELETE
  TO authenticated
  USING (public.is_finance_president());

-- Payment Records:
--   * Public/anon/authenticated users can INSERT ONLY with pending_verification and NULL verification/receipt fields.
--   * Public users CANNOT list all donor records (prevents PII leakage). Status check uses lookup_payment_status_by_ref RPC.
--   * Verification/rejection performed via atomic SECURITY DEFINER RPCs or President/permissioned Accountant.
DROP POLICY IF EXISTS "payment_records_public_submit" ON public.payment_records;
DROP POLICY IF EXISTS "payment_records_finance_read" ON public.payment_records;
DROP POLICY IF EXISTS "payment_records_finance_update" ON public.payment_records;
DROP POLICY IF EXISTS "payment_records_president_delete" ON public.payment_records;

CREATE POLICY "payment_records_public_submit"
  ON public.payment_records FOR INSERT
  TO anon, authenticated
  WITH CHECK (
    status = 'pending_verification'
    AND receipt_number IS NULL
    AND receipt_issued_at IS NULL
    AND verified_by IS NULL
    AND verified_by_user_id IS NULL
    AND verified_at IS NULL
    AND rejection_reason IS NULL
    AND amount > 0
  );

CREATE POLICY "payment_records_finance_read"
  ON public.payment_records FOR SELECT
  TO authenticated
  USING (
    public.is_finance_president()
    OR public.is_finance_accountant_with('can_view_submissions')
    OR public.is_finance_accountant_with('can_verify_payments')
    OR public.is_finance_accountant_with('can_view_reports')
  );

CREATE POLICY "payment_records_finance_update"
  ON public.payment_records FOR UPDATE
  TO authenticated
  USING (
    public.is_finance_president()
    OR public.is_finance_accountant_with('can_verify_payments')
    OR public.is_finance_accountant_with('can_reject_payments')
  )
  WITH CHECK (
    public.is_finance_president()
    OR public.is_finance_accountant_with('can_verify_payments')
    OR public.is_finance_accountant_with('can_reject_payments')
  );

CREATE POLICY "payment_records_president_delete"
  ON public.payment_records FOR DELETE
  TO authenticated
  USING (public.is_finance_president());

-- Financial Ledger: Strictly Finance Department; ONLY President can delete
DROP POLICY IF EXISTS "financial_ledger_finance_read" ON public.financial_ledger;
DROP POLICY IF EXISTS "financial_ledger_finance_insert" ON public.financial_ledger;
DROP POLICY IF EXISTS "financial_ledger_president_update" ON public.financial_ledger;
DROP POLICY IF EXISTS "financial_ledger_president_delete" ON public.financial_ledger;

CREATE POLICY "financial_ledger_finance_read"
  ON public.financial_ledger FOR SELECT
  TO authenticated
  USING (
    public.is_finance_president()
    OR public.is_finance_accountant_with('can_view_income_expense')
    OR public.is_finance_accountant_with('can_view_reports')
  );

CREATE POLICY "financial_ledger_finance_insert"
  ON public.financial_ledger FOR INSERT
  TO authenticated
  WITH CHECK (
    public.is_finance_president()
    OR public.is_finance_accountant_with('can_view_income_expense')
  );

CREATE POLICY "financial_ledger_president_update"
  ON public.financial_ledger FOR UPDATE
  TO authenticated
  USING (public.is_finance_president())
  WITH CHECK (public.is_finance_president());

CREATE POLICY "financial_ledger_president_delete"
  ON public.financial_ledger FOR DELETE
  TO authenticated
  USING (public.is_finance_president());

-- Payment Audit Logs: Append-only by finance actions; read by President & Accountant
DROP POLICY IF EXISTS "audit_logs_finance_read" ON public.payment_audit_logs;
DROP POLICY IF EXISTS "audit_logs_finance_insert" ON public.payment_audit_logs;

CREATE POLICY "audit_logs_finance_read"
  ON public.payment_audit_logs FOR SELECT
  TO authenticated
  USING (
    public.is_finance_president()
    OR public.is_finance_accountant_with('can_view_reports')
    OR public.is_finance_accountant_with('can_view_submissions')
  );

CREATE POLICY "audit_logs_finance_insert"
  ON public.payment_audit_logs FOR INSERT
  TO authenticated
  WITH CHECK (
    public.is_finance_president()
    OR public.is_finance_accountant_with('can_verify_payments')
    OR public.is_finance_accountant_with('can_reject_payments')
    OR public.is_finance_accountant_with('can_manage_fees')
    OR public.is_finance_accountant_with('can_view_income_expense')
    OR public.is_finance_accountant_with('can_manage_payment_settings')
  );

-- Imdad Applications: Public submit ONLY as 'submitted'; Finance & President read/update
DROP POLICY IF EXISTS "imdad_public_submit" ON public.imdad_applications;
DROP POLICY IF EXISTS "imdad_finance_read" ON public.imdad_applications;
DROP POLICY IF EXISTS "imdad_finance_update" ON public.imdad_applications;
DROP POLICY IF EXISTS "imdad_president_delete" ON public.imdad_applications;

CREATE POLICY "imdad_public_submit"
  ON public.imdad_applications FOR INSERT
  TO anon, authenticated
  WITH CHECK (status = 'submitted' AND requested_amount > 0);

CREATE POLICY "imdad_finance_read"
  ON public.imdad_applications FOR SELECT
  TO authenticated
  USING (
    public.is_finance_president()
    OR public.is_finance_accountant_with('can_view_submissions')
    OR public.is_finance_accountant_with('can_view_reports')
  );

CREATE POLICY "imdad_finance_update"
  ON public.imdad_applications FOR UPDATE
  TO authenticated
  USING (
    public.is_finance_president()
    OR public.is_finance_accountant_with('can_verify_payments')
  )
  WITH CHECK (
    public.is_finance_president()
    OR public.is_finance_accountant_with('can_verify_payments')
  );

CREATE POLICY "imdad_president_delete"
  ON public.imdad_applications FOR DELETE
  TO authenticated
  USING (public.is_finance_president());

-- ####################################################################
-- SECTION 6: ATOMIC SERVER-SIDE VERIFICATION & LOOKUP RPCs
-- ####################################################################

-- 6A. Verify Payment Record Atomically (Issues unique receipt, marks fee invoice paid,
-- inserts idempotent income ledger entry, and writes audit log)
CREATE OR REPLACE FUNCTION public.verify_payment_record(
  p_record_id TEXT,
  p_verification_notes TEXT DEFAULT NULL
)
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, auth
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_role TEXT;
  v_name TEXT;
  v_is_active BOOLEAN;
  v_rec public.payment_records%ROWTYPE;
  v_receipt TEXT;
  v_now TIMESTAMPTZ := timezone('utc'::text, now());
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Access Denied: Authentication required to verify payments.';
  END IF;

  SELECT p.role::text, p.full_name, p.is_active
  INTO v_role, v_name, v_is_active
  FROM public.profiles p
  WHERE p.id = v_uid;

  IF NOT COALESCE(v_is_active, false) THEN
    RAISE EXCEPTION 'Access Denied: Active institutional profile required.';
  END IF;

  IF v_role <> 'president' AND NOT (
    v_role = 'accountant' AND public.is_finance_accountant_with('can_verify_payments')
  ) THEN
    RAISE EXCEPTION 'Access Denied: Only an active President or authorized Accountant may verify payments.';
  END IF;

  SELECT * INTO v_rec
  FROM public.payment_records
  WHERE id = p_record_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Payment record % not found.', p_record_id;
  END IF;

  IF v_rec.status = 'verified' AND v_rec.receipt_number IS NOT NULL THEN
    RETURN v_rec.receipt_number;
  END IF;

  v_receipt := 'REC-JHB-' || to_char(v_now AT TIME ZONE 'Asia/Kolkata', 'YYYYMMDD') || '-' ||
    upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6));

  UPDATE public.payment_records
  SET
    status = 'verified',
    receipt_number = v_receipt,
    receipt_issued_at = v_now,
    verified_by = COALESCE(v_name, v_role),
    verified_by_user_id = v_uid,
    verified_at = v_now,
    rejection_reason = NULL,
    verification_notes = COALESCE(NULLIF(btrim(p_verification_notes), ''), verification_notes),
    updated_at = v_now
  WHERE id = p_record_id;

  IF v_rec.fee_invoice_id IS NOT NULL AND btrim(v_rec.fee_invoice_id) <> '' THEN
    UPDATE public.fee_invoices
    SET status = 'paid', updated_at = v_now
    WHERE id = v_rec.fee_invoice_id OR invoice_no = v_rec.fee_invoice_id;
  END IF;

  INSERT INTO public.financial_ledger (
    id, entry_type, category, title, amount, date, payment_mode,
    reference_no, linked_payment_id, notes, recorded_by, recorded_by_user_id, created_at
  )
  VALUES (
    gen_random_uuid()::text,
    'income',
    v_rec.payment_type,
    upper(v_rec.payment_type) || ' Verified Payment — ' || v_rec.donor_or_student_name,
    v_rec.amount,
    COALESCE(v_rec.date, (v_now AT TIME ZONE 'Asia/Kolkata')::date),
    CASE v_rec.payment_method
      WHEN 'cash' THEN 'cash'
      WHEN 'bank_transfer' THEN 'bank_transfer'
      ELSE 'upi_qr'
    END,
    v_receipt,
    v_rec.id,
    COALESCE(v_rec.notes, 'UTR/TXN: ' || v_rec.transaction_id),
    COALESCE(v_name, v_role),
    v_uid,
    v_now
  )
  ON CONFLICT (linked_payment_id) WHERE linked_payment_id IS NOT NULL DO NOTHING;

  INSERT INTO public.payment_audit_logs (
    id, payment_type, action, changed_by, changed_by_user_id, timestamp, details
  )
  VALUES (
    gen_random_uuid()::text,
    v_rec.payment_type,
    'verify_payment',
    COALESCE(v_name, v_role),
    v_uid,
    v_now,
    'Verified ' || v_rec.reference_number || ' (' || v_rec.amount::text || ') and issued official receipt ' || v_receipt || '.'
  );

  RETURN v_receipt;
END;
$$;

REVOKE ALL ON FUNCTION public.verify_payment_record(TEXT, TEXT) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.verify_payment_record(TEXT, TEXT) FROM anon;
GRANT EXECUTE ON FUNCTION public.verify_payment_record(TEXT, TEXT) TO authenticated;

-- 6B. Reject Payment Record Atomically
CREATE OR REPLACE FUNCTION public.reject_payment_record(
  p_record_id TEXT,
  p_reason TEXT
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, auth
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_role TEXT;
  v_name TEXT;
  v_is_active BOOLEAN;
  v_rec public.payment_records%ROWTYPE;
  v_reason TEXT := btrim(COALESCE(p_reason, ''));
  v_now TIMESTAMPTZ := timezone('utc'::text, now());
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Access Denied: Authentication required to reject payments.';
  END IF;

  IF length(v_reason) < 3 THEN
    RAISE EXCEPTION 'Validation Error: Rejection reason must be at least 3 characters.';
  END IF;

  SELECT p.role::text, p.full_name, p.is_active
  INTO v_role, v_name, v_is_active
  FROM public.profiles p
  WHERE p.id = v_uid;

  IF NOT COALESCE(v_is_active, false) THEN
    RAISE EXCEPTION 'Access Denied: Active institutional profile required.';
  END IF;

  IF v_role <> 'president' AND NOT (
    v_role = 'accountant' AND public.is_finance_accountant_with('can_reject_payments')
  ) THEN
    RAISE EXCEPTION 'Access Denied: Only an active President or authorized Accountant may reject payments.';
  END IF;

  SELECT * INTO v_rec
  FROM public.payment_records
  WHERE id = p_record_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Payment record % not found.', p_record_id;
  END IF;

  UPDATE public.payment_records
  SET
    status = 'rejected',
    rejection_reason = v_reason,
    receipt_number = NULL,
    receipt_issued_at = NULL,
    verified_by = COALESCE(v_name, v_role),
    verified_by_user_id = v_uid,
    verified_at = v_now,
    updated_at = v_now
  WHERE id = p_record_id;

  INSERT INTO public.payment_audit_logs (
    id, payment_type, action, changed_by, changed_by_user_id, timestamp, details
  )
  VALUES (
    gen_random_uuid()::text,
    v_rec.payment_type,
    'reject_payment',
    COALESCE(v_name, v_role),
    v_uid,
    v_now,
    'Rejected ' || v_rec.reference_number || ' (TXN: ' || v_rec.transaction_id || '). Reason: ' || v_reason
  );

  RETURN true;
END;
$$;

REVOKE ALL ON FUNCTION public.reject_payment_record(TEXT, TEXT) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.reject_payment_record(TEXT, TEXT) FROM anon;
GRANT EXECUTE ON FUNCTION public.reject_payment_record(TEXT, TEXT) TO authenticated;

-- 6C. Public Minimal Status Lookup (Returns zero donor phone/email/proof PII)
CREATE OR REPLACE FUNCTION public.lookup_payment_status_by_ref(p_query TEXT)
RETURNS TABLE (
  id TEXT,
  payment_type TEXT,
  donor_or_student_name TEXT,
  amount NUMERIC,
  transaction_id TEXT,
  reference_number TEXT,
  date DATE,
  status TEXT,
  receipt_number TEXT,
  receipt_issued_at TIMESTAMPTZ,
  rejection_reason TEXT,
  student_reg_no TEXT,
  submitted_at TIMESTAMPTZ
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
DECLARE
  v_clean TEXT := upper(btrim(COALESCE(p_query, '')));
BEGIN
  IF length(v_clean) < 3 THEN
    RETURN;
  END IF;

  RETURN QUERY
  SELECT
    r.id,
    r.payment_type,
    r.donor_or_student_name,
    r.amount,
    r.transaction_id,
    r.reference_number,
    r.date,
    r.status,
    r.receipt_number,
    r.receipt_issued_at,
    r.rejection_reason,
    r.student_reg_no,
    r.submitted_at
  FROM public.payment_records r
  WHERE upper(r.reference_number) = v_clean
     OR upper(r.transaction_id) = v_clean
     OR upper(COALESCE(r.receipt_number, '')) = v_clean
     OR upper(COALESCE(r.student_reg_no, '')) = v_clean
  ORDER BY r.submitted_at DESC
  LIMIT 1;
END;
$$;

REVOKE ALL ON FUNCTION public.lookup_payment_status_by_ref(TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.lookup_payment_status_by_ref(TEXT) TO anon, authenticated;
