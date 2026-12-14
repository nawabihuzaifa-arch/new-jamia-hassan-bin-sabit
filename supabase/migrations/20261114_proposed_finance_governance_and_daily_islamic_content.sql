-- ====================================================================
-- JAMIA HASSAN BIN SABIT (جامعہ حسّان بن ثابتؓ)
-- PROPOSED FINANCE GOVERNANCE, IMMUTABILITY REVERSAL & DAILY ISLAMIC CONTENT MIGRATION
-- File: supabase/migrations/20261114_proposed_finance_governance_and_daily_islamic_content.sql
-- Status: PROPOSAL / STAGING-ONLY — DO NOT EXECUTE ON PRODUCTION WITHOUT EXPLICIT APPROVAL
-- Safety: Strictly idempotent, zero DROP TABLE, zero TRUNCATE, zero DELETE FROM.
-- ====================================================================

-- ####################################################################
-- SECTION 0: PRE-FLIGHT VERIFICATION
-- ####################################################################

DO $$
BEGIN
  IF to_regclass('public.profiles') IS NULL THEN
    RAISE EXCEPTION 'Pre-flight check failed: public.profiles table does not exist.';
  END IF;
  IF to_regclass('public.payment_records') IS NULL THEN
    RAISE EXCEPTION 'Pre-flight check failed: apply 20261112_proposed_finance_backend_and_storage.sql before this migration.';
  END IF;
  IF to_regclass('public.financial_ledger') IS NULL THEN
    RAISE EXCEPTION 'Pre-flight check failed: public.financial_ledger table does not exist.';
  END IF;
  IF to_regclass('public.imdad_applications') IS NULL THEN
    RAISE EXCEPTION 'Pre-flight check failed: public.imdad_applications table does not exist.';
  END IF;
END
$$;

-- ####################################################################
-- SECTION 1: ZAKAT & IMDAD POLICIES + ACCOUNTANT PERMISSIONS EXPANSION
-- ####################################################################

CREATE TABLE IF NOT EXISTS public.zakat_imdad_policies (
  id TEXT PRIMARY KEY DEFAULT 'policy-zakat-imdad-default',
  require_president_final_approval BOOLEAN NOT NULL DEFAULT true,
  allow_accountant_application_registration BOOLEAN NOT NULL DEFAULT true,
  allow_accountant_disbursement_after_approval BOOLEAN NOT NULL DEFAULT true,
  require_supporting_document BOOLEAN NOT NULL DEFAULT true,
  max_single_disbursement_inr NUMERIC(12,2) NOT NULL DEFAULT 50000 CHECK (max_single_disbursement_inr > 0),
  strict_shariah_segregation BOOLEAN NOT NULL DEFAULT true,
  active_categories TEXT[] NOT NULL DEFAULT ARRAY['student_scholarship', 'monthly_ration', 'medical_aid', 'widow_support'],
  zakat_eligibility_rules_en TEXT NOT NULL DEFAULT '',
  zakat_eligibility_rules_hi TEXT NOT NULL DEFAULT '',
  zakat_eligibility_rules_ur TEXT NOT NULL DEFAULT '',
  imdad_eligibility_rules_en TEXT NOT NULL DEFAULT '',
  imdad_eligibility_rules_hi TEXT NOT NULL DEFAULT '',
  imdad_eligibility_rules_ur TEXT NOT NULL DEFAULT '',
  updated_by TEXT NOT NULL DEFAULT 'Qari Muhammad Huzaifa Nawabi (President)',
  updated_by_user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

INSERT INTO public.zakat_imdad_policies (
  id,
  zakat_eligibility_rules_en,
  zakat_eligibility_rules_hi,
  zakat_eligibility_rules_ur,
  imdad_eligibility_rules_en,
  imdad_eligibility_rules_hi,
  imdad_eligibility_rules_ur
)
VALUES (
  'policy-zakat-imdad-default',
  'Zakat funds are strictly reserved for verified Shariah-eligible (Masarif-e-Zakat) needy students, orphan scholars, and deserving families upon written documentation and President approval.',
  'ज़कात की राशि केवल सत्यापित शरीअत-पात्र (मसारिफ़-ए-ज़कात) ज़रूरतमंद छात्रों, यतीम विद्यार्थियों और हकदार परिवारों के लिए लिखित दस्तावेज़ व अध्यक्ष की स्वीकृति के बाद ही वितरित की जाएगी।',
  'زکوٰۃ کی رقم صرف مستند شرعی مصارف (مستحق طلبہ، یتیم بچے اور نادار خاندان) کے لیے تحریری تصدیق اور صدرِ محترم کی حتمی منظوری کے بعد ہی خرچ کی جائے گی۔',
  'General Imdad and Sadqaat support hostel ration, medical emergencies, widow support, and library resources after intake verification and President approval.',
  'सामान्य इमदाद व सदक़ात का उपयोग दस्तावेज़ी सत्यापन और अध्यक्ष की स्वीकृति के पश्चात छात्रावास राशन, चिकित्सा सहायता, विधवा सहायता और पुस्तकालय आवश्यकताओं के लिए किया जाता है।',
  'عمومی امداد اور صدقات کی رقم دستاویزی تصدیق اور صدرِ محترم کی منظوری کے بعد مطبخ راشن، طبی امداد، بیوہ کفالت اور تعلیمی ضروریات پر خرچ کی جاتی ہے۔'
)
ON CONFLICT (id) DO NOTHING;

ALTER TABLE public.accountant_permissions
  ADD COLUMN IF NOT EXISTS can_register_imdad_applications BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS can_record_approved_disbursements BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS can_manage_policies BOOLEAN NOT NULL DEFAULT false;

-- Update permission helper to support the expanded Finance Department permissions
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
    WHEN 'can_register_imdad_applications' THEN COALESCE(ap.can_register_imdad_applications, true)
    WHEN 'can_record_approved_disbursements' THEN COALESCE(ap.can_record_approved_disbursements, true)
    WHEN 'can_manage_policies' THEN COALESCE(ap.can_manage_policies, false)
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

ALTER TABLE public.zakat_imdad_policies ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "zakat_policies_public_read" ON public.zakat_imdad_policies;
DROP POLICY IF EXISTS "zakat_policies_president_manage" ON public.zakat_imdad_policies;
DROP POLICY IF EXISTS "zakat_policies_authorized_update" ON public.zakat_imdad_policies;

CREATE POLICY "zakat_policies_public_read"
  ON public.zakat_imdad_policies FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY "zakat_policies_president_manage"
  ON public.zakat_imdad_policies FOR INSERT
  TO authenticated
  WITH CHECK (public.is_finance_president());

CREATE POLICY "zakat_policies_authorized_update"
  ON public.zakat_imdad_policies FOR UPDATE
  TO authenticated
  USING (
    public.is_finance_president()
    OR public.is_finance_accountant_with('can_manage_policies')
  )
  WITH CHECK (
    public.is_finance_president()
    OR public.is_finance_accountant_with('can_manage_policies')
  );

-- Enforce that non-President officers cannot relax governance locks even if can_manage_policies is granted
CREATE OR REPLACE FUNCTION public.enforce_zakat_policy_governance()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, auth
AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    RAISE EXCEPTION 'Institutional financial policies cannot be deleted.';
  END IF;

  IF NOT public.is_finance_president() THEN
    NEW.require_president_final_approval := OLD.require_president_final_approval;
    NEW.allow_accountant_application_registration := OLD.allow_accountant_application_registration;
    NEW.allow_accountant_disbursement_after_approval := OLD.allow_accountant_disbursement_after_approval;
    NEW.strict_shariah_segregation := OLD.strict_shariah_segregation;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_enforce_zakat_policy_governance ON public.zakat_imdad_policies;
CREATE TRIGGER trg_enforce_zakat_policy_governance
  BEFORE UPDATE OR DELETE ON public.zakat_imdad_policies
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_zakat_policy_governance();

-- ####################################################################
-- SECTION 2: IMDAD & ZAKAT DISBURSEMENT GOVERNANCE WORKFLOW
-- ####################################################################

ALTER TABLE public.imdad_applications
  ADD COLUMN IF NOT EXISTS fund_type TEXT NOT NULL DEFAULT 'imdad' CHECK (fund_type IN ('zakat', 'imdad')),
  ADD COLUMN IF NOT EXISTS approved_amount NUMERIC(12,2),
  ADD COLUMN IF NOT EXISTS supporting_doc_name TEXT,
  ADD COLUMN IF NOT EXISTS supporting_doc_url TEXT,
  ADD COLUMN IF NOT EXISTS supporting_doc_path TEXT,
  ADD COLUMN IF NOT EXISTS registered_by TEXT,
  ADD COLUMN IF NOT EXISTS registered_by_user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS registered_by_role TEXT,
  ADD COLUMN IF NOT EXISTS verified_by TEXT,
  ADD COLUMN IF NOT EXISTS verified_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS president_decision_by TEXT,
  ADD COLUMN IF NOT EXISTS president_decision_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS president_decision_notes TEXT,
  ADD COLUMN IF NOT EXISTS disbursed_by TEXT,
  ADD COLUMN IF NOT EXISTS disbursed_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS disbursement_mode TEXT CHECK (disbursement_mode IN ('bank_transfer', 'upi_qr', 'cash', 'cheque')),
  ADD COLUMN IF NOT EXISTS disbursement_reference TEXT,
  ADD COLUMN IF NOT EXISTS disbursement_ledger_id TEXT;

DROP POLICY IF EXISTS "imdad_finance_register" ON public.imdad_applications;
DROP POLICY IF EXISTS "imdad_finance_update" ON public.imdad_applications;

CREATE POLICY "imdad_finance_register"
  ON public.imdad_applications FOR INSERT
  TO authenticated
  WITH CHECK (
    status = 'submitted'
    AND requested_amount > 0
    AND (
      public.is_finance_president()
      OR public.is_finance_accountant_with('can_register_imdad_applications')
    )
  );

CREATE POLICY "imdad_finance_update"
  ON public.imdad_applications FOR UPDATE
  TO authenticated
  USING (
    public.is_finance_president()
    OR public.is_finance_accountant_with('can_verify_payments')
    OR public.is_finance_accountant_with('can_record_approved_disbursements')
  )
  WITH CHECK (
    public.is_finance_president()
    OR public.is_finance_accountant_with('can_verify_payments')
    OR public.is_finance_accountant_with('can_record_approved_disbursements')
  );

CREATE OR REPLACE FUNCTION public.enforce_imdad_president_approval()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, auth
AS $$
DECLARE
  v_is_president BOOLEAN := public.is_finance_president();
  v_cap NUMERIC(12,2) := 50000;
  v_acct_disb_allowed BOOLEAN := true;
BEGIN
  IF NEW.status NOT IN ('submitted', 'verified', 'approved', 'disbursed', 'rejected') THEN
    RAISE EXCEPTION 'Invalid application status: %', NEW.status;
  END IF;

  -- Strictly President alone may approve or reject disbursements
  IF NEW.status IN ('approved', 'rejected') AND OLD.status IS DISTINCT FROM NEW.status THEN
    IF NOT v_is_president THEN
      RAISE EXCEPTION 'Access Denied: President alone holds final approval or rejection authority for Zakat & Imdad disbursements.';
    END IF;
    IF NEW.president_decision_at IS NULL THEN
      NEW.president_decision_at := timezone('utc'::text, now());
    END IF;
  END IF;

  -- Pre-approval disbursement is strictly blocked
  IF NEW.status = 'disbursed' AND OLD.status IS DISTINCT FROM 'disbursed' THEN
    IF OLD.status IS DISTINCT FROM 'approved' THEN
      RAISE EXCEPTION 'Pre-approval disbursement blocked: President final approval is required before recording disbursement.';
    END IF;

    IF NOT v_is_president THEN
      IF NOT public.is_finance_accountant_with('can_record_approved_disbursements') THEN
        RAISE EXCEPTION 'Access Denied: Accountant disbursement recording permission is disabled.';
      END IF;

      SELECT p.allow_accountant_disbursement_after_approval, p.max_single_disbursement_inr
      INTO v_acct_disb_allowed, v_cap
      FROM public.zakat_imdad_policies p
      ORDER BY p.updated_at DESC
      LIMIT 1;

      IF NOT COALESCE(v_acct_disb_allowed, false) THEN
        RAISE EXCEPTION 'Policy Restriction: Accountant post-approval disbursement is disabled by President.';
      END IF;

      IF COALESCE(NEW.approved_amount, OLD.approved_amount, OLD.requested_amount) > COALESCE(v_cap, 50000) THEN
        RAISE EXCEPTION 'Policy Cap Exceeded: Approved amount exceeds Accountant single disbursement ceiling.';
      END IF;
    END IF;
  END IF;

  -- Prevent tampering with historical President decisions by non-President actors
  IF NOT v_is_president AND OLD.status IN ('approved', 'disbursed', 'rejected') THEN
    NEW.president_decision_by := OLD.president_decision_by;
    NEW.president_decision_at := OLD.president_decision_at;
    NEW.president_decision_notes := OLD.president_decision_notes;
    NEW.approved_amount := OLD.approved_amount;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_enforce_imdad_president_approval ON public.imdad_applications;
CREATE TRIGGER trg_enforce_imdad_president_approval
  BEFORE UPDATE ON public.imdad_applications
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_imdad_president_approval();

-- ####################################################################
-- SECTION 3: SEGREGATED LEDGER IMMUTABILITY, REVERSALS & OWNER-SCOPED READS
-- ####################################################################

ALTER TABLE public.payment_records
  ADD COLUMN IF NOT EXISTS recorded_by_role TEXT,
  ADD COLUMN IF NOT EXISTS is_verified_immutable BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS is_reversed BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS reversal_reason TEXT,
  ADD COLUMN IF NOT EXISTS reversed_by TEXT,
  ADD COLUMN IF NOT EXISTS reversed_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS reversed_by_entry_id TEXT,
  ADD COLUMN IF NOT EXISTS created_by_user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL;

ALTER TABLE public.financial_ledger
  ADD COLUMN IF NOT EXISTS linked_imdad_id TEXT,
  ADD COLUMN IF NOT EXISTS approved_by_president TEXT,
  ADD COLUMN IF NOT EXISTS is_verified_immutable BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS is_reversed BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS reversed_by_entry_id TEXT,
  ADD COLUMN IF NOT EXISTS reversal_of_entry_id TEXT,
  ADD COLUMN IF NOT EXISTS reversal_reason TEXT,
  ADD COLUMN IF NOT EXISTS reversed_by TEXT,
  ADD COLUMN IF NOT EXISTS reversed_at TIMESTAMPTZ;

-- Expand audit log CHECK constraints safely to track governance & daily content updates
ALTER TABLE public.payment_audit_logs DROP CONSTRAINT IF EXISTS payment_audit_logs_payment_type_check;
ALTER TABLE public.payment_audit_logs ADD CONSTRAINT payment_audit_logs_payment_type_check
  CHECK (payment_type IN ('imdad', 'zakat', 'fees', 'donations', 'educational_support', 'settings', 'permissions', 'policy', 'daily_content'));

ALTER TABLE public.payment_audit_logs DROP CONSTRAINT IF EXISTS payment_audit_logs_action_check;
ALTER TABLE public.payment_audit_logs ADD CONSTRAINT payment_audit_logs_action_check
  CHECK (action IN (
    'create', 'update', 'activate', 'deactivate', 'clear',
    'verify_payment', 'reject_payment', 'ledger_entry', 'permission_update',
    'reversal', 'correction', 'policy_update',
    'imdad_register', 'imdad_verify', 'imdad_approve', 'imdad_reject', 'imdad_disbursement',
    'content_update'
  ));

-- Direct verified receipt insertion for Finance Department (President or authorized Accountant)
DROP POLICY IF EXISTS "payment_records_finance_direct_insert" ON public.payment_records;
CREATE POLICY "payment_records_finance_direct_insert"
  ON public.payment_records FOR INSERT
  TO authenticated
  WITH CHECK (
    public.is_finance_president()
    OR public.is_finance_accountant_with('can_verify_payments')
    OR public.is_finance_accountant_with('can_manage_fees')
  );

-- Safe Student/Parent ownership helper (supports both students.profile_id and optional public.student_guardians)
CREATE OR REPLACE FUNCTION public.is_student_or_guardian_owner(p_student_id TEXT)
RETURNS BOOLEAN
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, public, auth
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_ok BOOLEAN := false;
BEGIN
  IF v_uid IS NULL OR NULLIF(btrim(COALESCE(p_student_id, '')), '') IS NULL THEN
    RETURN false;
  END IF;

  IF p_student_id = v_uid::text THEN
    RETURN true;
  END IF;

  IF to_regclass('public.students') IS NOT NULL THEN
    SELECT EXISTS (
      SELECT 1 FROM public.students s
      WHERE s.id = p_student_id
        AND s.profile_id = v_uid
    ) INTO v_ok;
    IF COALESCE(v_ok, false) THEN
      RETURN true;
    END IF;
  END IF;

  IF to_regclass('public.student_guardians') IS NOT NULL THEN
    EXECUTE 'SELECT EXISTS (
      SELECT 1 FROM public.student_guardians sg
      WHERE sg.student_id = $1
        AND sg.guardian_profile_id = $2
        AND sg.is_verified = true
    )' INTO v_ok USING p_student_id, v_uid;
    IF COALESCE(v_ok, false) THEN
      RETURN true;
    END IF;
  END IF;

  RETURN false;
END;
$$;

REVOKE ALL ON FUNCTION public.is_student_or_guardian_owner(TEXT) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.is_student_or_guardian_owner(TEXT) FROM anon;
GRANT EXECUTE ON FUNCTION public.is_student_or_guardian_owner(TEXT) TO authenticated;

-- Student & verified Parent scoped reads for fee_invoices and payment_records
DROP POLICY IF EXISTS "fee_invoices_student_read" ON public.fee_invoices;
CREATE POLICY "fee_invoices_student_read"
  ON public.fee_invoices FOR SELECT
  TO authenticated
  USING (
    public.is_student_or_guardian_owner(student_id)
    OR public.is_student_or_guardian_owner(student_reg)
  );

DROP POLICY IF EXISTS "payment_records_student_parent_read" ON public.payment_records;
CREATE POLICY "payment_records_student_parent_read"
  ON public.payment_records FOR SELECT
  TO authenticated
  USING (
    created_by_user_id = auth.uid()
    OR public.is_student_or_guardian_owner(student_id)
    OR public.is_student_or_guardian_owner(student_reg_no)
  );

-- Immutability triggers (prevent permanent erasure of verified records and audit logs)
CREATE OR REPLACE FUNCTION public.prevent_verified_payment_delete()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
BEGIN
  IF OLD.status = 'verified' OR COALESCE(OLD.is_verified_immutable, false) OR COALESCE(OLD.is_reversed, false) THEN
    RAISE EXCEPTION 'Verified or reversed payment records are immutable and cannot be permanently deleted. Use President Transaction Reversal.';
  END IF;
  RETURN OLD;
END;
$$;

DROP TRIGGER IF EXISTS trg_prevent_verified_payment_delete ON public.payment_records;
CREATE TRIGGER trg_prevent_verified_payment_delete
  BEFORE DELETE ON public.payment_records
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_verified_payment_delete();

CREATE OR REPLACE FUNCTION public.prevent_verified_ledger_delete()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
BEGIN
  IF COALESCE(OLD.is_verified_immutable, false)
     OR OLD.linked_payment_id IS NOT NULL
     OR OLD.linked_imdad_id IS NOT NULL
     OR OLD.reversal_of_entry_id IS NOT NULL
     OR COALESCE(OLD.is_reversed, false) THEN
    RAISE EXCEPTION 'Verified, disbursement-linked, or reversed ledger entries cannot be permanently deleted. Use President Transaction Reversal (reverse_financial_ledger_entry).';
  END IF;
  RETURN OLD;
END;
$$;

DROP TRIGGER IF EXISTS trg_prevent_verified_ledger_delete ON public.financial_ledger;
CREATE TRIGGER trg_prevent_verified_ledger_delete
  BEFORE DELETE ON public.financial_ledger
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_verified_ledger_delete();

CREATE OR REPLACE FUNCTION public.prevent_audit_log_mutation()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
BEGIN
  RAISE EXCEPTION 'Financial payment_audit_logs is strictly append-only; UPDATE and DELETE are permanently prohibited.';
END;
$$;

DROP TRIGGER IF EXISTS trg_prevent_audit_log_mutation ON public.payment_audit_logs;
CREATE TRIGGER trg_prevent_audit_log_mutation
  BEFORE UPDATE OR DELETE ON public.payment_audit_logs
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_audit_log_mutation();

-- President-exclusive audited financial reversal RPC
CREATE OR REPLACE FUNCTION public.reverse_financial_ledger_entry(
  p_entry_id TEXT,
  p_reason TEXT
)
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, auth
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_name TEXT;
  v_reason TEXT := btrim(COALESCE(p_reason, ''));
  v_orig public.financial_ledger%ROWTYPE;
  v_now TIMESTAMPTZ := timezone('utc'::text, now());
  v_today_ist DATE := (v_now AT TIME ZONE 'Asia/Kolkata')::date;
  v_counter_id TEXT := gen_random_uuid()::text;
  v_counter_ref TEXT;
  v_audit_type TEXT;
BEGIN
  IF NOT public.is_finance_president() THEN
    RAISE EXCEPTION 'Access Denied: Only the President may authorize financial transaction reversals.';
  END IF;

  IF length(v_reason) < 5 THEN
    RAISE EXCEPTION 'Validation Error: Mandatory audit reason (minimum 5 characters) is required for reversals.';
  END IF;

  SELECT full_name INTO v_name FROM public.profiles WHERE id = v_uid;
  v_name := COALESCE(NULLIF(btrim(v_name), ''), 'President');

  SELECT * INTO v_orig
  FROM public.financial_ledger
  WHERE id = p_entry_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Financial ledger entry % not found.', p_entry_id;
  END IF;

  IF COALESCE(v_orig.is_reversed, false) THEN
    RAISE EXCEPTION 'Ledger entry % has already been reversed.', p_entry_id;
  END IF;

  IF v_orig.reversal_of_entry_id IS NOT NULL THEN
    RAISE EXCEPTION 'A reversal counter-entry cannot itself be reversed.';
  END IF;

  v_counter_ref := 'REV-' || COALESCE(NULLIF(btrim(v_orig.reference_no), ''), substr(v_orig.id, 1, 8));

  INSERT INTO public.financial_ledger (
    id, entry_type, category, title, title_hi, title_ur, amount, date, payment_mode,
    reference_no, linked_payment_id, linked_imdad_id, approved_by_president,
    is_verified_immutable, reversal_of_entry_id, reversal_reason,
    notes, recorded_by, recorded_by_user_id, created_at
  )
  VALUES (
    v_counter_id,
    CASE WHEN v_orig.entry_type = 'income' THEN 'expense' ELSE 'income' END,
    v_orig.category,
    'REVERSAL: ' || v_orig.title,
    CASE WHEN v_orig.title_hi IS NOT NULL THEN 'उलट प्रविष्टि: ' || v_orig.title_hi ELSE NULL END,
    CASE WHEN v_orig.title_ur IS NOT NULL THEN 'واپسی / تصحیح اندراج: ' || v_orig.title_ur ELSE NULL END,
    v_orig.amount,
    v_today_ist,
    v_orig.payment_mode,
    v_counter_ref,
    NULL,
    v_orig.linked_imdad_id,
    v_name,
    true,
    v_orig.id,
    v_reason,
    'President-authorized reversal of ' || COALESCE(v_orig.reference_no, v_orig.id) || '. Reason: ' || v_reason,
    v_name,
    v_uid,
    v_now
  );

  UPDATE public.financial_ledger
  SET
    is_reversed = true,
    reversed_by_entry_id = v_counter_id,
    reversal_reason = v_reason,
    reversed_by = v_name,
    reversed_at = v_now
  WHERE id = v_orig.id;

  IF v_orig.linked_payment_id IS NOT NULL THEN
    UPDATE public.payment_records
    SET
      is_reversed = true,
      reversal_reason = v_reason,
      reversed_by = v_name,
      reversed_at = v_now,
      reversed_by_entry_id = v_counter_id,
      updated_at = v_now
    WHERE id = v_orig.linked_payment_id;
  END IF;

  v_audit_type := CASE
    WHEN v_orig.category IN ('imdad', 'zakat', 'fees', 'donations', 'educational_support') THEN v_orig.category
    ELSE 'settings'
  END;

  INSERT INTO public.payment_audit_logs (
    id, payment_type, action, changed_by, changed_by_user_id, timestamp, details
  )
  VALUES (
    gen_random_uuid()::text,
    v_audit_type,
    'reversal',
    v_name,
    v_uid,
    v_now,
    'President reversed ledger entry ' || COALESCE(v_orig.reference_no, v_orig.id) || ' (INR ' || v_orig.amount::text || ') via ' || v_counter_ref || '. Reason: ' || v_reason
  );

  RETURN v_counter_id;
END;
$$;

REVOKE ALL ON FUNCTION public.reverse_financial_ledger_entry(TEXT, TEXT) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.reverse_financial_ledger_entry(TEXT, TEXT) FROM anon;
GRANT EXECUTE ON FUNCTION public.reverse_financial_ledger_entry(TEXT, TEXT) TO authenticated;

-- ####################################################################
-- SECTION 4: DAILY ISLAMIC CONTENT (HADITH, REMINDER, QURAN, DUA)
-- Enforce mandatory authentic Hadith Source & Quran Surah/Ayah references.
-- ####################################################################

CREATE TABLE IF NOT EXISTS public.daily_islamic_content (
  id TEXT PRIMARY KEY,
  scheduled_date TEXT NOT NULL CHECK (scheduled_date ~ '^\d{4}-\d{2}-\d{2}$'),
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'scheduled', 'published', 'inactive')),
  is_active BOOLEAN NOT NULL DEFAULT true,
  hadith_arabic TEXT NOT NULL DEFAULT '',
  hadith_translation_en TEXT NOT NULL DEFAULT '',
  hadith_translation_hi TEXT NOT NULL DEFAULT '',
  hadith_translation_ur TEXT NOT NULL DEFAULT '',
  hadith_source TEXT NOT NULL DEFAULT '',
  reminder_title_en TEXT NOT NULL DEFAULT '',
  reminder_title_hi TEXT NOT NULL DEFAULT '',
  reminder_title_ur TEXT NOT NULL DEFAULT '',
  reminder_body_en TEXT NOT NULL DEFAULT '',
  reminder_body_hi TEXT NOT NULL DEFAULT '',
  reminder_body_ur TEXT NOT NULL DEFAULT '',
  quran_arabic TEXT NOT NULL DEFAULT '',
  quran_translation_en TEXT NOT NULL DEFAULT '',
  quran_translation_hi TEXT NOT NULL DEFAULT '',
  quran_translation_ur TEXT NOT NULL DEFAULT '',
  quran_reference TEXT NOT NULL DEFAULT '',
  dua_arabic TEXT NOT NULL DEFAULT '',
  dua_translation_en TEXT NOT NULL DEFAULT '',
  dua_translation_hi TEXT NOT NULL DEFAULT '',
  dua_translation_ur TEXT NOT NULL DEFAULT '',
  dua_reference TEXT,
  created_by TEXT NOT NULL DEFAULT 'Qari Muhammad Huzaifa Nawabi (President)',
  updated_by TEXT,
  updated_by_user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  CONSTRAINT chk_daily_content_verified_citations CHECK (
    status IN ('draft', 'inactive')
    OR (
      length(btrim(hadith_arabic)) > 0
      AND length(btrim(hadith_translation_en)) > 0
      AND length(btrim(hadith_translation_ur)) > 0
      AND length(btrim(hadith_source)) >= 4
      AND length(btrim(quran_arabic)) > 0
      AND length(btrim(quran_reference)) >= 3
    )
  )
);

CREATE INDEX IF NOT EXISTS idx_daily_islamic_content_date ON public.daily_islamic_content (scheduled_date DESC);

ALTER TABLE public.daily_islamic_content ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "daily_content_public_read" ON public.daily_islamic_content;
DROP POLICY IF EXISTS "daily_content_president_all" ON public.daily_islamic_content;

CREATE POLICY "daily_content_public_read"
  ON public.daily_islamic_content FOR SELECT
  TO anon, authenticated
  USING (
    public.is_finance_president()
    OR (
      is_active = true
      AND (
        status = 'published'
        OR (
          status = 'scheduled'
          AND scheduled_date <= to_char(timezone('Asia/Kolkata', now()), 'YYYY-MM-DD')
        )
      )
    )
  );

CREATE POLICY "daily_content_president_all"
  ON public.daily_islamic_content FOR ALL
  TO authenticated
  USING (public.is_finance_president())
  WITH CHECK (public.is_finance_president());

INSERT INTO public.daily_islamic_content (
  id, scheduled_date, status, is_active,
  hadith_arabic, hadith_translation_en, hadith_translation_hi, hadith_translation_ur, hadith_source,
  reminder_title_en, reminder_title_hi, reminder_title_ur,
  reminder_body_en, reminder_body_hi, reminder_body_ur,
  quran_arabic, quran_translation_en, quran_translation_hi, quran_translation_ur, quran_reference,
  dua_arabic, dua_translation_en, dua_translation_hi, dua_translation_ur, dua_reference,
  created_by
)
VALUES
(
  'dic-001',
  '2026-11-14',
  'published',
  true,
  'خَيْرُكُمْ مَنْ تَعَلَّمَ الْقُرْآنَ وَعَلَّمَهُ',
  'The best among you are those who learn the Quran and teach it.',
  'तुममें से सबसे बेहतरीन वह है जो क़ुरआन सीखे और सिखाए।',
  'تم میں سے بہترین وہ ہے جو قرآن سیکھے اور سکھائے۔',
  'Sahih al-Bukhari: 5027',
  'Sincerity in Seeking Sacred Knowledge',
  'दीनी इल्म हासिल करने में इख़्लास',
  'حصولِ علمِ دین میں اخلاص اور مداومت',
  'Begin every study session with renewed intention (Niyyah) solely for the pleasure of Allah, respect your teachers, and revise your daily sabaq consistently.',
  'हर सबक़ की शुरुआत अल्लाह की रज़ा की ख़ातिर सच्ची नीयत से करें, अपने असातिज़ा का अदब करें और रोज़ाना सबक़ की पाबंदी से दोहराई करें।',
  'ہر درس کا آغاز اللہ کی رضا کی سچی نیت سے کریں، اساتذہ کرام کا ادب بجا لائیں اور اپنے روزانہ کے سبق و تکرار میں پابندی اختیار کریں۔',
  'وَقُل رَّبِّ زِدْنِي عِلْمًا',
  'And say, "My Lord, increase me in knowledge."',
  'और दुआ करो: ऐ मेरे रब! मेरे इल्म में इज़ाफ़ा फ़रमा।',
  'اور دعا کیجیے: اے میرے رب! میرے علم میں اضافہ فرما۔',
  'Surah Taha 20:114',
  'رَبِّ زِدْنِي عِلْمًا وَارْزُقْنِي فَهْمًا',
  'My Lord, increase me in knowledge and grant me sound understanding.',
  'ऐ मेरे रब! मेरे इल्म में बढ़ोतरी फ़रमा और मुझे सही समझ अता फ़रमा।',
  'اے میرے رب! میرے علم میں اضافہ فرما اور مجھے صحیح فہم عطا فرما۔',
  'Surah Taha 20:114 (Sunnah Supplication)',
  'Qari Muhammad Huzaifa Nawabi (President)'
),
(
  'dic-002',
  '2026-11-15',
  'scheduled',
  true,
  'إِنَّمَا الأَعْمَالُ بِالنِّيَّاتِ، وَإِنَّمَا لِكُلِّ امْرِئٍ مَا نَوَى',
  'Actions are judged solely by intentions, and every person shall have only that which they intended.',
  'तमाम आमाल का दारोमदार नीयतों पर है, और हर शख़्स को वही मिलेगा जिसकी उसने नीयत की।',
  'اعمال کا دارومدار نیتوں پر ہے، اور ہر شخص کو وہی ملے گا جس کی اس نے نیت کی۔',
  'Sahih al-Bukhari: 1 / Sahih Muslim: 1907',
  'Purifying Heart & Service to Community',
  'दिल की पाकीज़गी और ख़िदमत-ए-ख़ल्क़',
  'نیت کی درستگی اور خدمتِ خلق کا جذبہ',
  'Charity, teaching, and student service become lasting Sadaqah Jariyah only when offered with humility and sincere devotion.',
  'सदक़ा, तालीम और दीनी ख़िदमत तभी सदक़ा-ए-जारिया बनते हैं जब उन्हें आजिज़ी और ख़ुलूस के साथ अंजाम दिया जाए।',
  'صدقات، تعلیم و تعلّم اور دینی خدمت اسی وقت صدقہ جاریہ بنتی ہیں جب انہیں عاجزی اور خلوصِ دل کے ساتھ انجام دیا جائے۔',
  'رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً وَفِي الْآخِرَةِ حَسَنَةً وَقِنَا عَذَابَ النَّارِ',
  'Our Lord, grant us good in this world and good in the Hereafter, and protect us from the punishment of the Fire.',
  'ऐ हमारे रब! हमें दुनिया में भी भलाई अता फ़रमा और आख़िरत में भी भलाई अता फ़रमा, और हमें आग के अज़ाब से बचा।',
  'اے ہمارے رب! ہمیں دنیا میں بھی بھلائی عطا فرما اور آخرت میں بھی بھلائی عطا فرما اور ہمیں آگ کے عذاب سے بچا۔',
  'Surah Al-Baqarah 2:201',
  'اللَّهُمَّ أَعِنِّي عَلَى ذِكْرِكَ وَشُكْرِكَ وَحُسْنِ عِبَادَتِكَ',
  'O Allah, help me to remember You, give thanks to You, and worship You in the best manner.',
  'ऐ अल्लाह! अपने ज़िक्र, शुक्र और बेहतरीन इबादत में मेरी मदद फ़रमा।',
  'اے اللہ! اپنے ذکر، شکر اور بہترین عبادت پر میری مدد فرما۔',
  'Sunan Abi Dawud: 1522',
  'Qari Muhammad Huzaifa Nawabi (President)'
)
ON CONFLICT (id) DO NOTHING;

-- Verify ad-hero-01 in DB is safely paused without stock media if table exists (non-destructive UPDATE only)
DO $$
BEGIN
  IF to_regclass('public.advertisements') IS NOT NULL THEN
    UPDATE public.advertisements
    SET status = 'paused', image_url = '', video_url = NULL
    WHERE id = 'ad-hero-01'
      AND (image_url LIKE '%images.unsplash.com%' OR COALESCE(video_url, '') LIKE '%BigBuckBunny%');
  END IF;
END
$$;
