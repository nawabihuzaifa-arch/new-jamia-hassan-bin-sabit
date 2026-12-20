-- ====================================================================
-- JAMIA HASSAN BIN SABIT
-- STORAGE BUCKET: payment-proofs — LIVE-ALIGNED MIGRATION
-- Depends on: public.has_active_role(text[]), storage.foldername(text)
-- Notes: PRIVATE bucket, 5 MB, images only.
--        Public/anon can upload into proofs/* only.
--        Only active President / Accountant can read or sign URLs.
--        Only President can delete.
-- Run as `postgres` in Supabase SQL Editor.
-- ====================================================================

DO $$
BEGIN
  IF to_regclass('storage.buckets') IS NULL OR to_regclass('storage.objects') IS NULL THEN
    RAISE EXCEPTION 'Pre-flight failed: storage tables are not initialized.';
  END IF;
  IF to_regprocedure('public.has_active_role(text[])') IS NULL THEN
    RAISE EXCEPTION 'Pre-flight failed: public.has_active_role(text[]) is missing.';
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

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'payment-proofs',
  'payment-proofs',
  false,
  5242880, -- 5 MB
  ARRAY['image/jpeg', 'image/jpg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

-- Remove old permissive live policies for this bucket first
DROP POLICY IF EXISTS "Anyone can upload payment screenshot proof" ON storage.objects;
DROP POLICY IF EXISTS "Payers and Accountants can read payment proofs" ON storage.objects;
DROP POLICY IF EXISTS "President can delete payment proofs" ON storage.objects;

DROP POLICY IF EXISTS "payment_proofs_public_upload" ON storage.objects;
DROP POLICY IF EXISTS "payment_proofs_staff_read" ON storage.objects;
DROP POLICY IF EXISTS "payment_proofs_president_delete" ON storage.objects;

CREATE POLICY "payment_proofs_public_upload"
  ON storage.objects FOR INSERT
  TO anon, authenticated
  WITH CHECK (
    bucket_id = 'payment-proofs'
    AND (storage.foldername(name))[1] = 'proofs'
  );

CREATE POLICY "payment_proofs_staff_read"
  ON storage.objects FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'payment-proofs'
    AND public.has_active_role(ARRAY['president', 'accountant'])
  );

CREATE POLICY "payment_proofs_president_delete"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'payment-proofs'
    AND public.has_active_role(ARRAY['president'])
  );

SELECT 'bucket' AS kind,
       id || ' (public=' || public::text || ', limit=' || COALESCE(file_size_limit::text, 'null') || ')' AS item
FROM storage.buckets
WHERE id = 'payment-proofs'
UNION ALL
SELECT 'policy', policyname || ' [' || cmd || ']'
FROM pg_policies
WHERE schemaname = 'storage'
  AND tablename = 'objects'
  AND policyname LIKE 'payment_proofs_%'
ORDER BY kind, item;
