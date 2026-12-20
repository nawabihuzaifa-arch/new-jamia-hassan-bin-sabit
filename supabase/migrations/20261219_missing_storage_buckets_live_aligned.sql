-- ====================================================================
-- JAMIA HASSAN BIN SABIT
-- MISSING STORAGE BUCKETS (LIVE-ALIGNED)
-- File: supabase/migrations/20261219_missing_storage_buckets_live_aligned.sql
--
-- Creates 3 buckets used by the app but missing on live:
--   1. payment-qr-codes  (public,  5 MB, images, folder qr_codes/)
--   2. course-books      (public, 25 MB, PDF,    folder pdfs/)
--   3. course-recordings (private, 100 MB, video, folder lessons/)
--
-- Live alignment notes:
--   * profiles.role stores lowercase text (president, teacher, ...).
--   * Helper public.is_advertisement_president() is NOT reused (ad-specific);
--     this file adds one small active-role helper instead.
--   * Live has no video_lessons table, so student streaming on
--     course-recordings is not granted here (staff roles only). Student
--     access needs the video_lessons table migration first.
--
-- Safety: adds buckets, policies and one helper function.
-- No table/column/data changes. Idempotent (drops its own policies first).
-- Run as `postgres` in Supabase SQL Editor.
-- ====================================================================

-- ####################################################################
-- SECTION 0: PRE-FLIGHT CHECKS
-- ####################################################################

DO $$
DECLARE
  v_missing TEXT;
BEGIN
  SELECT string_agg(req.col, ', ')
  INTO v_missing
  FROM (VALUES ('profiles.id'), ('profiles.role'), ('profiles.is_active')) AS req(col)
  WHERE NOT EXISTS (
    SELECT 1 FROM information_schema.columns c
    WHERE c.table_schema = 'public'
      AND c.table_name = split_part(req.col, '.', 1)
      AND c.column_name = split_part(req.col, '.', 2)
  );
  IF v_missing IS NOT NULL THEN
    RAISE EXCEPTION 'Pre-flight failed: missing column(s): %', v_missing;
  END IF;

  IF to_regclass('storage.buckets') IS NULL OR to_regclass('storage.objects') IS NULL THEN
    RAISE EXCEPTION 'Pre-flight failed: storage tables are not initialized.';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_proc p
    JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'storage' AND p.proname = 'foldername'
  ) THEN
    RAISE EXCEPTION 'Pre-flight failed: storage.foldername(text) is missing.';
  END IF;
END
$$;

-- ####################################################################
-- SECTION 1: ACTIVE ROLE HELPER (non-recursive, SECURITY DEFINER)
-- ####################################################################

CREATE OR REPLACE FUNCTION public.has_active_role(p_roles TEXT[])
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, public, auth
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles p
    WHERE p.id = auth.uid()
      AND p.is_active = true
      AND lower(trim(p.role::text)) = ANY (
        SELECT lower(trim(r)) FROM unnest(COALESCE(p_roles, ARRAY[]::TEXT[])) AS r
      )
  );
$$;

REVOKE ALL ON FUNCTION public.has_active_role(TEXT[]) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.has_active_role(TEXT[]) FROM anon;
GRANT EXECUTE ON FUNCTION public.has_active_role(TEXT[]) TO authenticated;

-- ####################################################################
-- SECTION 2: BUCKETS
-- ####################################################################

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'payment-qr-codes',
  'payment-qr-codes',
  true,
  5242880, -- 5 MB
  ARRAY['image/jpeg', 'image/jpg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'course-books',
  'course-books',
  true,
  26214400, -- 25 MB
  ARRAY['application/pdf']
)
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'course-recordings',
  'course-recordings',
  false, -- private: signed URLs only
  104857600, -- 100 MB
  ARRAY['video/mp4', 'video/webm', 'video/ogg', 'video/quicktime']
)
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

-- ####################################################################
-- SECTION 3: PAID QR CODES (public read, President/Accountant write)
-- ####################################################################

-- Also drop old permissive finance QR policy names if they exist on live
DROP POLICY IF EXISTS "finance_qr_public_read" ON storage.objects;
DROP POLICY IF EXISTS "finance_qr_authorized_insert" ON storage.objects;
DROP POLICY IF EXISTS "finance_qr_authorized_update" ON storage.objects;
DROP POLICY IF EXISTS "finance_qr_authorized_delete" ON storage.objects;

DROP POLICY IF EXISTS "payment_qr_public_read" ON storage.objects;
DROP POLICY IF EXISTS "payment_qr_authorized_insert" ON storage.objects;
DROP POLICY IF EXISTS "payment_qr_authorized_update" ON storage.objects;
DROP POLICY IF EXISTS "payment_qr_authorized_delete" ON storage.objects;

CREATE POLICY "payment_qr_public_read"
  ON storage.objects FOR SELECT
  TO anon, authenticated
  USING (bucket_id = 'payment-qr-codes');

CREATE POLICY "payment_qr_authorized_insert"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'payment-qr-codes'
    AND (storage.foldername(name))[1] = 'qr_codes'
    AND (
      public.has_active_role(ARRAY['president'])
      OR public.is_finance_accountant_with('can_manage_payment_settings')
    )
  );

CREATE POLICY "payment_qr_authorized_update"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'payment-qr-codes'
    AND (
      public.has_active_role(ARRAY['president'])
      OR public.is_finance_accountant_with('can_manage_payment_settings')
    )
  )
  WITH CHECK (
    bucket_id = 'payment-qr-codes'
    AND (
      public.has_active_role(ARRAY['president'])
      OR public.is_finance_accountant_with('can_manage_payment_settings')
    )
  );

CREATE POLICY "payment_qr_authorized_delete"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'payment-qr-codes'
    AND (
      public.has_active_role(ARRAY['president'])
      OR public.is_finance_accountant_with('can_manage_payment_settings')
    )
  );

-- ####################################################################
-- SECTION 4: COURSE BOOKS PDFs (public read, President/Nazim write)
-- ####################################################################

DROP POLICY IF EXISTS "course_books_public_read" ON storage.objects;
DROP POLICY IF EXISTS "course_books_academic_insert" ON storage.objects;
DROP POLICY IF EXISTS "course_books_academic_update" ON storage.objects;
DROP POLICY IF EXISTS "course_books_academic_delete" ON storage.objects;

CREATE POLICY "course_books_public_read"
  ON storage.objects FOR SELECT
  TO anon, authenticated
  USING (bucket_id = 'course-books');

CREATE POLICY "course_books_academic_insert"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'course-books'
    AND (storage.foldername(name))[1] = 'pdfs'
    AND public.has_active_role(ARRAY['president', 'nazim_e_taleemaat'])
  );

CREATE POLICY "course_books_academic_update"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'course-books'
    AND public.has_active_role(ARRAY['president', 'nazim_e_taleemaat'])
  )
  WITH CHECK (
    bucket_id = 'course-books'
    AND public.has_active_role(ARRAY['president', 'nazim_e_taleemaat'])
  );

CREATE POLICY "course_books_academic_delete"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'course-books'
    AND public.has_active_role(ARRAY['president', 'nazim_e_taleemaat'])
  );

-- ####################################################################
-- SECTION 5: COURSE RECORDINGS (private, staff only)
-- NOTE: Students cannot get signed URLs yet because live has no
-- video_lessons table to map lesson -> class -> enrollment.
-- ####################################################################

DROP POLICY IF EXISTS "course_recordings_staff_read" ON storage.objects;
DROP POLICY IF EXISTS "course_recordings_staff_insert" ON storage.objects;
DROP POLICY IF EXISTS "course_recordings_staff_update" ON storage.objects;
DROP POLICY IF EXISTS "course_recordings_admin_delete" ON storage.objects;

CREATE POLICY "course_recordings_staff_read"
  ON storage.objects FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'course-recordings'
    AND public.has_active_role(ARRAY['president', 'nazim', 'nazim_e_taleemaat', 'teacher', 'alima'])
  );

CREATE POLICY "course_recordings_staff_insert"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'course-recordings'
    AND (storage.foldername(name))[1] = 'lessons'
    AND public.has_active_role(ARRAY['president', 'nazim', 'nazim_e_taleemaat', 'teacher', 'alima'])
  );

CREATE POLICY "course_recordings_staff_update"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'course-recordings'
    AND public.has_active_role(ARRAY['president', 'nazim', 'nazim_e_taleemaat', 'teacher', 'alima'])
  )
  WITH CHECK (
    bucket_id = 'course-recordings'
    AND public.has_active_role(ARRAY['president', 'nazim', 'nazim_e_taleemaat', 'teacher', 'alima'])
  );

CREATE POLICY "course_recordings_admin_delete"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'course-recordings'
    AND public.has_active_role(ARRAY['president', 'nazim', 'nazim_e_taleemaat'])
  );

-- ####################################################################
-- SECTION 6: POST-RUN VERIFICATION (single result set)
-- ####################################################################

SELECT 'bucket' AS kind,
       id || ' (public=' || public::text || ', limit=' || COALESCE(file_size_limit::text, 'null') || ')' AS item
FROM storage.buckets
WHERE id IN ('payment-qr-codes', 'course-books', 'course-recordings')
UNION ALL
SELECT 'policy', policyname || ' [' || cmd || ']'
FROM pg_policies
WHERE schemaname = 'storage'
  AND tablename = 'objects'
  AND (policyname LIKE 'payment_qr_%'
    OR policyname LIKE 'course_books_%'
    OR policyname LIKE 'course_recordings_%'
    OR policyname LIKE 'course_recordings_%')
ORDER BY kind, item;
