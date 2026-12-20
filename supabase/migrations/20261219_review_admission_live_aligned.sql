-- ====================================================================
-- JAMIA HASSAN BIN SABIT
-- ADMISSION REVIEW RPC — LIVE-ALIGNED
-- File: supabase/migrations/20261219_review_admission_live_aligned.sql
--
-- Live schema facts (verified):
--   * public.admissions.id            uuid
--   * public.admissions.status        text (no admission_status_enum on live)
--   * public.admissions.remarks       text  (no decision_notes column on live)
--   * public.admissions.reviewed_by   uuid  (not text)
--   * public.admissions.updated_at    timestamptz
--   * public.profiles.role            lowercase text (president, teacher, ...)
--   * public.get_auth_role()          exists
--
-- Safety: replaces ONE function only. No table/column/data changes.
-- Run as `postgres` in Supabase SQL Editor.
-- ====================================================================

CREATE OR REPLACE FUNCTION public.review_admission_application(
  p_admission_id TEXT,
  p_status TEXT,
  p_decision_notes TEXT DEFAULT ''
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, auth
AS $$
DECLARE
  v_caller_uid UUID;
  v_caller_role TEXT;
  v_status TEXT := lower(trim(COALESCE(p_status, '')));
  v_rows INTEGER;
BEGIN
  v_caller_uid := auth.uid();
  IF v_caller_uid IS NULL THEN
    RAISE EXCEPTION '42501: Authentication required to review admission' USING ERRCODE = '42501';
  END IF;

  SELECT lower(trim(p.role::text)) INTO v_caller_role
  FROM public.profiles p
  WHERE p.id = v_caller_uid AND p.is_active = true;

  IF v_caller_role IS NULL THEN
    RAISE EXCEPTION '42501: Active user profile not found in institutional database' USING ERRCODE = '42501';
  END IF;

  -- Final decree is reserved for the President; Nazim-e-Taleemaat does academic evaluation only.
  IF v_caller_role NOT IN ('president', 'nazim_e_taleemaat') THEN
    RAISE EXCEPTION '42501: Caller role % is not authorized to review admissions. Final decree is reserved for the President, and academic evaluation for Nazim-e-Taleemaat.', v_caller_role USING ERRCODE = '42501';
  END IF;

  IF v_status NOT IN ('pending', 'under_review', 'accepted', 'rejected', 'interview_scheduled') THEN
    RAISE EXCEPTION '22P02: Invalid admission status %. Allowed values: pending, under_review, accepted, rejected, interview_scheduled', p_status USING ERRCODE = '22P02';
  END IF;

  IF v_caller_role = 'nazim_e_taleemaat' AND v_status NOT IN ('under_review', 'interview_scheduled') THEN
    RAISE EXCEPTION '42501: Final admission acceptance or rejection requires President authorization. Nazim-e-Taleemaat is restricted to academic evaluation and recommendations (under_review, interview_scheduled).' USING ERRCODE = '42501';
  END IF;

  UPDATE public.admissions
  SET status = v_status,
      remarks = COALESCE(p_decision_notes, ''),
      reviewed_by = v_caller_uid,
      updated_at = now()
  WHERE id = p_admission_id::uuid;

  GET DIAGNOSTICS v_rows = ROW_COUNT;
  IF v_rows = 0 THEN
    RAISE EXCEPTION 'PGRST116: Admission application % not found', p_admission_id USING ERRCODE = 'PGRST116';
  END IF;

  RETURN true;
END;
$$;

REVOKE ALL ON FUNCTION public.review_admission_application(TEXT, TEXT, TEXT) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.review_admission_application(TEXT, TEXT, TEXT) FROM anon;
GRANT EXECUTE ON FUNCTION public.review_admission_application(TEXT, TEXT, TEXT) TO authenticated;

-- Post-run verification (read-only)
SELECT to_regprocedure('public.review_admission_application(text,text,text)') AS review_rpc;
