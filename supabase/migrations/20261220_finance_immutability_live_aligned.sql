-- ====================================================================
-- JAMIA HASSAN BIN SABIT
-- FINANCE IMMUTABILITY — LIVE-ALIGNED MIGRATION
-- Depends on: public.payment_records, public.financial_ledger
-- Notes:
--   * One active (non-reversal) ledger row per payment.
--   * Verified payment records cannot be edited or deleted; only
--     reversal metadata may change (set by reverse RPC).
--   * Rejected records cannot be changed back to verified.
--   * Financial ledger rows cannot be edited or deleted; only reversal
--     metadata on the original row may change.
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
END
$$;

-- 1) Only one active (non-reversal) ledger entry per payment
CREATE UNIQUE INDEX IF NOT EXISTS uq_financial_ledger_active_payment
  ON public.financial_ledger (linked_payment_id)
  WHERE linked_payment_id IS NOT NULL
    AND reversal_of_entry_id IS NULL;

-- 2) Payment record immutability
CREATE OR REPLACE FUNCTION public.prevent_payment_record_tamper()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    IF OLD.status IN ('verified', 'rejected')
       OR COALESCE(OLD.is_reversed, false)
       OR OLD.receipt_number IS NOT NULL THEN
      RAISE EXCEPTION 'Verified or rejected payment records cannot be deleted.';
    END IF;
    RETURN OLD;
  END IF;

  -- Reversal metadata may be added to a verified record
  IF OLD.status = 'verified' THEN
    IF NEW.status IS DISTINCT FROM OLD.status
       OR NEW.payment_type IS DISTINCT FROM OLD.payment_type
       OR NEW.donor_or_student_name IS DISTINCT FROM OLD.donor_or_student_name
       OR NEW.contact_phone IS DISTINCT FROM OLD.contact_phone
       OR NEW.email IS DISTINCT FROM OLD.email
       OR NEW.amount IS DISTINCT FROM OLD.amount
       OR NEW.transaction_id IS DISTINCT FROM OLD.transaction_id
       OR NEW.reference_number IS DISTINCT FROM OLD.reference_number
       OR NEW.date IS DISTINCT FROM OLD.date
       OR NEW.payment_method IS DISTINCT FROM OLD.payment_method
       OR NEW.proof_image_url IS DISTINCT FROM OLD.proof_image_url
       OR NEW.proof_storage_path IS DISTINCT FROM OLD.proof_storage_path
       OR NEW.fee_invoice_id IS DISTINCT FROM OLD.fee_invoice_id
       OR NEW.student_reg_no IS DISTINCT FROM OLD.student_reg_no
       OR NEW.student_id IS DISTINCT FROM OLD.student_id
       OR NEW.receipt_number IS DISTINCT FROM OLD.receipt_number
       OR NEW.receipt_issued_at IS DISTINCT FROM OLD.receipt_issued_at
       OR NEW.verified_by IS DISTINCT FROM OLD.verified_by
       OR NEW.verified_at IS DISTINCT FROM OLD.verified_at THEN
      RAISE EXCEPTION 'Verified payment record % is immutable. Use reversal instead.', OLD.id;
    END IF;

    IF COALESCE(OLD.is_reversed, false) AND NOT COALESCE(NEW.is_reversed, false) THEN
      RAISE EXCEPTION 'Payment record reversal cannot be undone.';
    END IF;
  END IF;

  IF OLD.status = 'rejected' AND NEW.status = 'verified' THEN
    RAISE EXCEPTION 'Rejected payment record % cannot be verified.', OLD.id;
  END IF;

  IF OLD.status = 'rejected' AND NEW.amount IS DISTINCT FROM OLD.amount THEN
    RAISE EXCEPTION 'Rejected payment record amount cannot be changed.';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_prevent_payment_record_tamper ON public.payment_records;
CREATE TRIGGER trg_prevent_payment_record_tamper
  BEFORE UPDATE OR DELETE ON public.payment_records
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_payment_record_tamper();

-- 3) Financial ledger immutability
CREATE OR REPLACE FUNCTION public.prevent_ledger_entry_tamper()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    RAISE EXCEPTION 'Financial ledger entries cannot be deleted. Use President reversal instead.';
  END IF;

  IF NEW.entry_type IS DISTINCT FROM OLD.entry_type
     OR NEW.category IS DISTINCT FROM OLD.category
     OR NEW.title IS DISTINCT FROM OLD.title
     OR NEW.amount IS DISTINCT FROM OLD.amount
     OR NEW.date IS DISTINCT FROM OLD.date
     OR NEW.payment_mode IS DISTINCT FROM OLD.payment_mode
     OR NEW.reference_no IS DISTINCT FROM OLD.reference_no
     OR NEW.linked_payment_id IS DISTINCT FROM OLD.linked_payment_id
     OR NEW.linked_imdad_id IS DISTINCT FROM OLD.linked_imdad_id
     OR NEW.reversal_of_entry_id IS DISTINCT FROM OLD.reversal_of_entry_id
     OR NEW.created_at IS DISTINCT FROM OLD.created_at THEN
    RAISE EXCEPTION 'Financial ledger entry % is immutable. Use President reversal instead.', OLD.id;
  END IF;

  IF COALESCE(OLD.is_reversed, false) AND NOT COALESCE(NEW.is_reversed, false) THEN
    RAISE EXCEPTION 'Reversal of ledger entry % cannot be undone.', OLD.id;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_prevent_ledger_entry_tamper ON public.financial_ledger;
CREATE TRIGGER trg_prevent_ledger_entry_tamper
  BEFORE UPDATE OR DELETE ON public.financial_ledger
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_ledger_entry_tamper();

-- Post-run verification
SELECT 'index' AS kind, 'uq_financial_ledger_active_payment' AS item
WHERE to_regclass('public.uq_financial_ledger_active_payment') IS NOT NULL
UNION ALL
SELECT 'trigger', tgname
FROM pg_trigger
WHERE tgname IN ('trg_prevent_payment_record_tamper', 'trg_prevent_ledger_entry_tamper')
ORDER BY kind, item;
