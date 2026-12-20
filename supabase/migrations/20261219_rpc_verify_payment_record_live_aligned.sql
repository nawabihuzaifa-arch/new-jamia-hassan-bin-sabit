-- ====================================================================
-- JAMIA HASSAN BIN SABIT
-- RPC: verify_payment_record — LIVE-ALIGNED
-- Depends on: public.payment_records, public.financial_ledger,
--             public.profiles, public.has_active_role(text[])
-- Notes: fee_invoices and payment_audit_logs are NOT live yet, so this
--        function updates/logs them only when those tables exist.
-- Run as `postgres` in Supabase SQL Editor.
-- ====================================================================

DO $$
BEGIN
  IF to_regclass('public.payment_records') IS NULL THEN
    RAISE EXCEPTION 'Pre-flight failed: public.payment_records is missing.';
  END IF;
  IF to_regclass('public.financial_ledger') IS NULL THEN
    RAISE EXCEPTION 'Pre-flight failed: public.financial_ledger is missing.';
  END IF;
  IF to_regprocedure('public.has_active_role(text[])') IS NULL THEN
    RAISE EXCEPTION 'Pre-flight failed: public.has_active_role(text[]) is missing.';
  END IF;
END
$$;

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
  v_name TEXT;
  v_rec public.payment_records%ROWTYPE;
  v_receipt TEXT;
  v_now TIMESTAMPTZ := timezone('utc'::text, now());
  v_notes TEXT := NULLIF(btrim(COALESCE(p_verification_notes, '')), '');
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Access Denied: Authentication required to verify payments.';
  END IF;

  IF NOT public.has_active_role(ARRAY['president', 'accountant']) THEN
    RAISE EXCEPTION 'Access Denied: Only an active President or Accountant may verify payments.';
  END IF;

  SELECT full_name INTO v_name
  FROM public.profiles
  WHERE id = v_uid;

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

  IF COALESCE(v_rec.is_reversed, false) THEN
    RAISE EXCEPTION 'Reversed payment record % cannot be verified.', p_record_id;
  END IF;

  v_receipt := 'REC-JHB-' || to_char(v_now AT TIME ZONE 'Asia/Kolkata', 'YYYYMMDD') || '-' ||
    upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6));

  UPDATE public.payment_records
  SET
    status = 'verified',
    receipt_number = v_receipt,
    receipt_issued_at = v_now,
    verified_by = COALESCE(NULLIF(btrim(v_name), ''), 'Finance'),
    verified_by_user_id = v_uid,
    verified_at = v_now,
    rejection_reason = NULL,
    verification_notes = COALESCE(v_notes, verification_notes),
    updated_at = v_now
  WHERE id = p_record_id;

  IF to_regclass('public.fee_invoices') IS NOT NULL
     AND v_rec.fee_invoice_id IS NOT NULL
     AND btrim(v_rec.fee_invoice_id) <> '' THEN
    EXECUTE 'UPDATE public.fee_invoices SET status = ''paid'',
                    updated_at = $1
             WHERE id = $2 OR invoice_no = $2'
      USING v_now, v_rec.fee_invoice_id;
  END IF;

  -- Idempotent: do not add a second ledger row for the same payment.
  INSERT INTO public.financial_ledger (
    id, entry_type, category, title, amount, date, payment_mode,
    reference_no, linked_payment_id, notes, recorded_by, recorded_by_user_id, created_at
  )
  SELECT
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
    COALESCE(NULLIF(btrim(v_name), ''), 'Finance'),
    v_uid,
    v_now
  WHERE NOT EXISTS (
    SELECT 1 FROM public.financial_ledger fl
    WHERE fl.linked_payment_id = v_rec.id
      AND fl.reversal_of_entry_id IS NULL
  );

  IF to_regclass('public.payment_audit_logs') IS NOT NULL THEN
    EXECUTE 'INSERT INTO public.payment_audit_logs
               (id, payment_type, action, changed_by, changed_by_user_id, timestamp, details)
             VALUES ($1, $2, ''verify_payment'', $3, $4, $5, $6)'
      USING gen_random_uuid()::text,
            v_rec.payment_type,
            COALESCE(NULLIF(btrim(v_name), ''), 'Finance'),
            v_uid,
            v_now,
            'Verified ' || v_rec.reference_number || ' (' || v_rec.amount::text ||
            ') and issued official receipt ' || v_receipt || '.';
  END IF;

  RETURN v_receipt;
END;
$$;

REVOKE ALL ON FUNCTION public.verify_payment_record(TEXT, TEXT) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.verify_payment_record(TEXT, TEXT) FROM anon;
GRANT EXECUTE ON FUNCTION public.verify_payment_record(TEXT, TEXT) TO authenticated;

SELECT to_regprocedure('public.verify_payment_record(text,text)') AS verify_payment_record_fn;
