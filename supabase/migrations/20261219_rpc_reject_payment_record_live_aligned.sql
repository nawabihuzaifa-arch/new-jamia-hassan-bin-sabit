-- ====================================================================
-- JAMIA HASSAN BIN SABIT
-- RPC: reject_payment_record — LIVE-ALIGNED
-- Depends on: public.payment_records, public.profiles,
--             public.has_active_role(text[])
-- Notes: payment_audit_logs is NOT live yet; log insert runs only if present.
-- Run as `postgres` in Supabase SQL Editor.
-- ====================================================================

DO $$
BEGIN
  IF to_regclass('public.payment_records') IS NULL THEN
    RAISE EXCEPTION 'Pre-flight failed: public.payment_records is missing.';
  END IF;
  IF to_regprocedure('public.has_active_role(text[])') IS NULL THEN
    RAISE EXCEPTION 'Pre-flight failed: public.has_active_role(text[]) is missing.';
  END IF;
END
$$;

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
  v_name TEXT;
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

  IF NOT public.has_active_role(ARRAY['president', 'accountant']) THEN
    RAISE EXCEPTION 'Access Denied: Only an active President or Accountant may reject payments.';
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

  IF v_rec.status = 'verified' THEN
    RAISE EXCEPTION 'Verified payment record % cannot be rejected.', p_record_id;
  END IF;

  UPDATE public.payment_records
  SET
    status = 'rejected',
    rejection_reason = v_reason,
    receipt_number = NULL,
    receipt_issued_at = NULL,
    verified_by = COALESCE(NULLIF(btrim(v_name), ''), 'Finance'),
    verified_by_user_id = v_uid,
    verified_at = v_now,
    updated_at = v_now
  WHERE id = p_record_id;

  IF to_regclass('public.payment_audit_logs') IS NOT NULL THEN
    EXECUTE 'INSERT INTO public.payment_audit_logs
               (id, payment_type, action, changed_by, changed_by_user_id, timestamp, details)
             VALUES ($1, $2, ''reject_payment'', $3, $4, $5, $6)'
      USING gen_random_uuid()::text,
            v_rec.payment_type,
            COALESCE(NULLIF(btrim(v_name), ''), 'Finance'),
            v_uid,
            v_now,
            'Rejected ' || v_rec.reference_number || ' (TXN: ' || v_rec.transaction_id ||
            '). Reason: ' || v_reason;
  END IF;

  RETURN true;
END;
$$;

REVOKE ALL ON FUNCTION public.reject_payment_record(TEXT, TEXT) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.reject_payment_record(TEXT, TEXT) FROM anon;
GRANT EXECUTE ON FUNCTION public.reject_payment_record(TEXT, TEXT) TO authenticated;

SELECT to_regprocedure('public.reject_payment_record(text,text)') AS reject_payment_record_fn;
