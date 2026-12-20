-- ====================================================================
-- JAMIA HASSAN BIN SABIT
-- RPC: reverse_financial_ledger_entry — LIVE-ALIGNED
-- Depends on: public.financial_ledger, public.payment_records,
--             public.profiles, public.has_active_role(text[])
-- Notes: President-only. payment_audit_logs is NOT live yet; the audit
--        insert runs only if that table exists. Returns the new
--        counter-entry id.
-- Run as `postgres` in Supabase SQL Editor.
-- ====================================================================

DO $$
BEGIN
  IF to_regclass('public.financial_ledger') IS NULL THEN
    RAISE EXCEPTION 'Pre-flight failed: public.financial_ledger is missing.';
  END IF;
  IF to_regclass('public.payment_records') IS NULL THEN
    RAISE EXCEPTION 'Pre-flight failed: public.payment_records is missing.';
  END IF;
  IF to_regprocedure('public.has_active_role(text[])') IS NULL THEN
    RAISE EXCEPTION 'Pre-flight failed: public.has_active_role(text[]) is missing.';
  END IF;
END
$$;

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
  IF v_uid IS NULL OR NOT public.has_active_role(ARRAY['president']) THEN
    RAISE EXCEPTION 'Access Denied: Only the active President may authorize financial transaction reversals.';
  END IF;

  IF length(v_reason) < 5 THEN
    RAISE EXCEPTION 'Validation Error: Mandatory audit reason (minimum 5 characters) is required for reversals.';
  END IF;

  SELECT full_name INTO v_name
  FROM public.profiles
  WHERE id = v_uid;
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

  IF to_regclass('public.payment_audit_logs') IS NOT NULL THEN
    EXECUTE 'INSERT INTO public.payment_audit_logs
               (id, payment_type, action, changed_by, changed_by_user_id, timestamp, details)
             VALUES ($1, $2, ''reversal'', $3, $4, $5, $6)'
      USING gen_random_uuid()::text,
            v_audit_type,
            v_name,
            v_uid,
            v_now,
            'President reversed ledger entry ' || COALESCE(v_orig.reference_no, v_orig.id) ||
            ' (INR ' || v_orig.amount::text || ') via ' || v_counter_ref ||
            '. Reason: ' || v_reason;
  END IF;

  RETURN v_counter_id;
END;
$$;

REVOKE ALL ON FUNCTION public.reverse_financial_ledger_entry(TEXT, TEXT) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.reverse_financial_ledger_entry(TEXT, TEXT) FROM anon;
GRANT EXECUTE ON FUNCTION public.reverse_financial_ledger_entry(TEXT, TEXT) TO authenticated;

SELECT to_regprocedure('public.reverse_financial_ledger_entry(text,text)') AS reverse_financial_ledger_entry_fn;
