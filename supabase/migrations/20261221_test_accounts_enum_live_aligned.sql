-- ====================================================================
-- JAMIA HASSAN BIN SABIT
-- TEST ACCOUNTS ENUM PREP (STEP 1A)
-- Purpose: add missing active roles to public.app_role enum.
-- IMPORTANT: Run this file alone and let it commit. Do NOT use the new
--            enum values in the same execution or in the same script.
-- Safe to re-run. No data changes.
-- ====================================================================

ALTER TYPE public.app_role ADD VALUE IF NOT EXISTS 'nazim_e_taleemaat';
ALTER TYPE public.app_role ADD VALUE IF NOT EXISTS 'alima';
ALTER TYPE public.app_role ADD VALUE IF NOT EXISTS 'parent';
