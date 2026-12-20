-- ====================================================================
-- JAMIA HASSAN BIN SABIT
-- RPC: lookup_payment_status_by_ref — LIVE-ALIGNED (public receipt lookup)
-- Depends on: public.payment_records
-- Notes: SECURITY DEFINER so anon can check a receipt/reference without
--        table read access. Returns only minimal fields (no phone, email,
--        proof image or notes).
-- Run as `postgres` in Supabase SQL Editor.
-- ====================================================================

DO $$
BEGIN
  IF to_regclass('public.payment_records') IS NULL THEN
    RAISE EXCEPTION 'Pre-flight failed: public.payment_records is missing.';
  END IF;
END
$$;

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

SELECT to_regprocedure('public.lookup_payment_status_by_ref(text)') AS lookup_payment_status_by_ref_fn;
