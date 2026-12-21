-- ====================================================================
-- JAMIA HASSAN BIN SABIT
-- FIX: class cls-on-diniyat-live teacher name
-- Run as `postgres` in Supabase SQL Editor. Safe to re-run.
-- Only updates the row when teacher_id still matches Saeed Anwar's record.
-- ====================================================================

UPDATE public.classes
SET teacher_name = 'Hafiz & Qari Saeed Anwar',
    teacher_name_urdu = 'حافظ و قاری سعید انور'
WHERE id = 'cls-on-diniyat-live'
  AND teacher_id = '905acf7d-a817-50f8-908e-0475d24c82ef';

-- Verify: expect Hafiz & Qari Saeed Anwar
SELECT id, teacher_id, teacher_name, teacher_name_urdu
FROM public.classes
WHERE id = 'cls-on-diniyat-live';
