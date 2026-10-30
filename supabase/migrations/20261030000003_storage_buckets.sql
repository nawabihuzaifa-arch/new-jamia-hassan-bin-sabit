-- ====================================================================
-- JAMIYA HASSAN BIN SABIT (جامعہ حسّان بن ثابتؓ)
-- MIGRATION 003: Storage Buckets & Policies
-- ====================================================================

-- 1. Create storage buckets
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES 
    ('book-pdfs', 'book-pdfs', false, 104857600, ARRAY['application/pdf']),
    ('book-covers', 'book-covers', true, 10485760, ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/svg+xml']),
    ('advertisements', 'advertisements', true, 104857600, ARRAY['image/jpeg', 'image/png', 'image/webp', 'video/mp4']),
    ('financial-receipts', 'financial-receipts', false, 10485760, ARRAY['application/pdf'])
ON CONFLICT (id) DO UPDATE SET
    public = EXCLUDED.public,
    file_size_limit = EXCLUDED.file_size_limit,
    allowed_mime_types = EXCLUDED.allowed_mime_types;

-- 2. Storage Policies for `book-pdfs`
CREATE POLICY "Public & Authenticated: Download approved book PDFs"
ON storage.objects FOR SELECT
USING (bucket_id = 'book-pdfs');

CREATE POLICY "President, Taleemaat & Teachers: Upload book PDFs"
ON storage.objects FOR INSERT
WITH CHECK (
    bucket_id = 'book-pdfs' 
    AND (
        auth.role() = 'authenticated'
        AND EXISTS (
            SELECT 1 FROM public.profiles 
            WHERE id = auth.uid() 
              AND role IN ('president', 'nazim_taleemaat', 'campus_teacher', 'online_teacher', 'alima_teacher')
        )
    )
);

CREATE POLICY "President & Taleemaat: Delete book PDFs"
ON storage.objects FOR DELETE
USING (
    bucket_id = 'book-pdfs'
    AND EXISTS (
        SELECT 1 FROM public.profiles 
        WHERE id = auth.uid() 
          AND role IN ('president', 'nazim_taleemaat')
    )
);

-- 3. Storage Policies for `book-covers`
CREATE POLICY "Public: View book covers"
ON storage.objects FOR SELECT
USING (bucket_id = 'book-covers');

CREATE POLICY "Faculty: Upload book covers"
ON storage.objects FOR INSERT
WITH CHECK (
    bucket_id = 'book-covers' 
    AND auth.role() = 'authenticated'
);

