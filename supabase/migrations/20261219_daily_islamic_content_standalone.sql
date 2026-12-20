-- ====================================================================
-- JAMIA HASSAN BIN SABIT (جامعہ حسّان بن ثابتؓ)
-- STANDALONE MIGRATION: DAILY ISLAMIC CONTENT (HADITH, REMINDER, QURAN, DUA)
-- File: supabase/migrations/20261219_daily_islamic_content_standalone.sql
-- Status: DRAFT — REVIEW ONLY. DO NOT EXECUTE ON PRODUCTION WITHOUT EXPLICIT APPROVAL.
-- Safety: Idempotent, non-destructive (zero DROP TABLE, zero TRUNCATE, zero DELETE FROM).
--
-- Scope:
--   * Creates public.daily_islamic_content (table, index, RLS policies, seed rows)
--   * Creates a dedicated public.is_daily_content_president() authorization helper
--
-- Does NOT touch finance tables, storage buckets, advertisements, or any
-- finance-related function (no is_finance_president dependency).
--
-- Why a dedicated helper:
--   Public read policy runs for anon. It must NOT call a SECURITY DEFINER
--   helper that is revoked from anon (that causes 42501 permission denied).
--   So public read is split from the president-only read/write policies.
-- ====================================================================

-- ####################################################################
-- SECTION 0: LIGHT PRE-FLIGHT VERIFICATION
-- Verifies public.profiles exists with a uuid id and required columns.
-- ####################################################################

DO $$
DECLARE
  v_missing_cols TEXT;
  v_id_udt TEXT;
  v_active_udt TEXT;
BEGIN
  IF to_regclass('public.profiles') IS NULL THEN
    RAISE EXCEPTION 'Pre-flight check failed: table public.profiles does not exist.';
  END IF;

  SELECT string_agg(req.col_name, ', ')
  INTO v_missing_cols
  FROM (
    VALUES ('id'), ('role'), ('is_active'), ('full_name')
  ) AS req(col_name)
  WHERE NOT EXISTS (
    SELECT 1
    FROM information_schema.columns c
    WHERE c.table_schema = 'public'
      AND c.table_name = 'profiles'
      AND c.column_name = req.col_name
  );

  IF v_missing_cols IS NOT NULL THEN
    RAISE EXCEPTION 'Pre-flight check failed: public.profiles is missing required column(s): %', v_missing_cols;
  END IF;

  SELECT c.udt_name
  INTO v_id_udt
  FROM information_schema.columns c
  WHERE c.table_schema = 'public'
    AND c.table_name = 'profiles'
    AND c.column_name = 'id';

  IF v_id_udt IS DISTINCT FROM 'uuid' THEN
    RAISE EXCEPTION 'Pre-flight check failed: public.profiles.id must be uuid-compatible (found: %).', COALESCE(v_id_udt, 'NULL');
  END IF;

  SELECT c.udt_name
  INTO v_active_udt
  FROM information_schema.columns c
  WHERE c.table_schema = 'public'
    AND c.table_name = 'profiles'
    AND c.column_name = 'is_active';

  IF v_active_udt IS DISTINCT FROM 'bool' THEN
    RAISE EXCEPTION 'Pre-flight check failed: public.profiles.is_active must be boolean (found: %).', COALESCE(v_active_udt, 'NULL');
  END IF;
END
$$;

-- ####################################################################
-- SECTION 1: PRESIDENT AUTHORIZATION HELPER (NON-RECURSIVE)
-- Used only by authenticated policies. Never called by anon policies.
-- ####################################################################

CREATE OR REPLACE FUNCTION public.is_daily_content_president()
RETURNS BOOLEAN
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, public, auth
AS $$
DECLARE
  v_is_president BOOLEAN := false;
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN false;
  END IF;

  SELECT EXISTS (
    SELECT 1
    FROM public.profiles p
    WHERE p.id = auth.uid()
      AND p.role::text = 'president'
      AND p.is_active = true
  ) INTO v_is_president;

  RETURN COALESCE(v_is_president, false);
END;
$$;

REVOKE ALL ON FUNCTION public.is_daily_content_president() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.is_daily_content_president() FROM anon;
GRANT EXECUTE ON FUNCTION public.is_daily_content_president() TO authenticated;

-- ####################################################################
-- SECTION 2: DAILY ISLAMIC CONTENT TABLE
-- Enforces mandatory authentic Hadith Source & Quran Surah/Ayah references
-- for published / scheduled rows.
-- ####################################################################

CREATE TABLE IF NOT EXISTS public.daily_islamic_content (
  id TEXT PRIMARY KEY,
  scheduled_date TEXT NOT NULL CHECK (scheduled_date ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'),
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'scheduled', 'published', 'inactive')),
  is_active BOOLEAN NOT NULL DEFAULT true,
  hadith_arabic TEXT NOT NULL DEFAULT '',
  hadith_translation_en TEXT NOT NULL DEFAULT '',
  hadith_translation_hi TEXT NOT NULL DEFAULT '',
  hadith_translation_ur TEXT NOT NULL DEFAULT '',
  hadith_source TEXT NOT NULL DEFAULT '',
  reminder_title_en TEXT NOT NULL DEFAULT '',
  reminder_title_hi TEXT NOT NULL DEFAULT '',
  reminder_title_ur TEXT NOT NULL DEFAULT '',
  reminder_body_en TEXT NOT NULL DEFAULT '',
  reminder_body_hi TEXT NOT NULL DEFAULT '',
  reminder_body_ur TEXT NOT NULL DEFAULT '',
  quran_arabic TEXT NOT NULL DEFAULT '',
  quran_translation_en TEXT NOT NULL DEFAULT '',
  quran_translation_hi TEXT NOT NULL DEFAULT '',
  quran_translation_ur TEXT NOT NULL DEFAULT '',
  quran_reference TEXT NOT NULL DEFAULT '',
  dua_arabic TEXT NOT NULL DEFAULT '',
  dua_translation_en TEXT NOT NULL DEFAULT '',
  dua_translation_hi TEXT NOT NULL DEFAULT '',
  dua_translation_ur TEXT NOT NULL DEFAULT '',
  dua_reference TEXT,
  created_by TEXT NOT NULL DEFAULT 'Qari Muhammad Huzaifa Nawabi (President)',
  updated_by TEXT,
  updated_by_user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  CONSTRAINT chk_daily_content_verified_citations CHECK (
    status IN ('draft', 'inactive')
    OR (
      length(btrim(hadith_arabic)) > 0
      AND length(btrim(hadith_translation_en)) > 0
      AND length(btrim(hadith_translation_ur)) > 0
      AND length(btrim(hadith_source)) >= 4
      AND length(btrim(quran_arabic)) > 0
      AND length(btrim(quran_reference)) >= 3
    )
  )
);

CREATE INDEX IF NOT EXISTS idx_daily_islamic_content_date
  ON public.daily_islamic_content (scheduled_date DESC);

-- ####################################################################
-- SECTION 3: PERMISSIONS & ROW LEVEL SECURITY
-- ####################################################################

-- Revoke from anon/authenticated as well: Supabase default privileges may
-- grant ALL on new public tables to anon/authenticated automatically.
REVOKE ALL ON TABLE public.daily_islamic_content FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.daily_islamic_content TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON TABLE public.daily_islamic_content TO authenticated;

ALTER TABLE public.daily_islamic_content ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "daily_content_public_read" ON public.daily_islamic_content;
DROP POLICY IF EXISTS "daily_content_president_read" ON public.daily_islamic_content;
DROP POLICY IF EXISTS "daily_content_president_insert" ON public.daily_islamic_content;
DROP POLICY IF EXISTS "daily_content_president_update" ON public.daily_islamic_content;
DROP POLICY IF EXISTS "daily_content_president_delete" ON public.daily_islamic_content;
DROP POLICY IF EXISTS "daily_content_president_all" ON public.daily_islamic_content;

-- 3.1 Public read policy (anon & authenticated):
-- Exposes ONLY active, published rows or due scheduled rows (IST date).
-- Does NOT call the president helper, so anon never hits 42501.
CREATE POLICY "daily_content_public_read"
  ON public.daily_islamic_content FOR SELECT
  TO anon, authenticated
  USING (
    is_active = true
    AND (
      status = 'published'
      OR (
        status = 'scheduled'
        AND scheduled_date <= to_char(timezone('Asia/Kolkata', now()), 'YYYY-MM-DD')
      )
    )
  );

-- 3.2 President read all policy (authenticated only)
CREATE POLICY "daily_content_president_read"
  ON public.daily_islamic_content FOR SELECT
  TO authenticated
  USING (public.is_daily_content_president());

-- 3.3 President-only writes (authenticated only)
CREATE POLICY "daily_content_president_insert"
  ON public.daily_islamic_content FOR INSERT
  TO authenticated
  WITH CHECK (public.is_daily_content_president());

CREATE POLICY "daily_content_president_update"
  ON public.daily_islamic_content FOR UPDATE
  TO authenticated
  USING (public.is_daily_content_president())
  WITH CHECK (public.is_daily_content_president());

CREATE POLICY "daily_content_president_delete"
  ON public.daily_islamic_content FOR DELETE
  TO authenticated
  USING (public.is_daily_content_president());

-- ####################################################################
-- SECTION 4: SEED DATA (IDEMPOTENT)
-- ####################################################################

INSERT INTO public.daily_islamic_content (
  id, scheduled_date, status, is_active,
  hadith_arabic, hadith_translation_en, hadith_translation_hi, hadith_translation_ur, hadith_source,
  reminder_title_en, reminder_title_hi, reminder_title_ur,
  reminder_body_en, reminder_body_hi, reminder_body_ur,
  quran_arabic, quran_translation_en, quran_translation_hi, quran_translation_ur, quran_reference,
  dua_arabic, dua_translation_en, dua_translation_hi, dua_translation_ur, dua_reference,
  created_by
)
VALUES
(
  'dic-001',
  '2026-11-14',
  'published',
  true,
  'خَيْرُكُمْ مَنْ تَعَلَّمَ الْقُرْآنَ وَعَلَّمَهُ',
  'The best among you are those who learn the Quran and teach it.',
  'तुममें से सबसे बेहतरीन वह है जो क़ुरआन सीखे और सिखाए।',
  'تم میں سے بہترین وہ ہے جو قرآن سیکھے اور سکھائے۔',
  'Sahih al-Bukhari: 5027',
  'Sincerity in Seeking Sacred Knowledge',
  'दीनी इल्म हासिल करने में इख़्लास',
  'حصولِ علمِ دین میں اخلاص اور مداومت',
  'Begin every study session with renewed intention (Niyyah) solely for the pleasure of Allah, respect your teachers, and revise your daily sabaq consistently.',
  'हर सबक़ की शुरुआत अल्लाह की रज़ा की ख़ातिर सच्ची नीयत से करें, अपने असातिज़ा का अदब करें और रोज़ाना सबक़ की पाबंदी से दोहराई करें।',
  'ہر درس کا آغاز اللہ کی رضا کی سچی نیت سے کریں، اساتذہ کرام کا ادب بجا لائیں اور اپنے روزانہ کے سبق و تکرار میں پابندی اختیار کریں۔',
  'وَقُل رَّبِّ زِدْنِي عِلْمًا',
  'And say, "My Lord, increase me in knowledge."',
  'और दुआ करो: ऐ मेरे रब! मेरे इल्म में इज़ाफ़ा फ़रमा।',
  'اور دعا کیجیے: اے میرے رب! میرے علم میں اضافہ فرما۔',
  'Surah Taha 20:114',
  'رَبِّ زِدْنِي عِلْمًا وَارْزُقْنِي فَهْمًا',
  'My Lord, increase me in knowledge and grant me sound understanding.',
  'ऐ मेरे रब! मेरे इल्म में बढ़ोतरी फ़रमा और मुझे सही समझ अता फ़रमा।',
  'اے میرے رب! میرے علم میں اضافہ فرما اور مجھے صحیح فہم عطا فرما۔',
  'Surah Taha 20:114 (Sunnah Supplication)',
  'Qari Muhammad Huzaifa Nawabi (President)'
),
(
  'dic-002',
  '2026-11-15',
  'scheduled',
  true,
  'إِنَّمَا الأَعْمَالُ بِالنِّيَّاتِ، وَإِنَّمَا لِكُلِّ امْرِئٍ مَا نَوَى',
  'Actions are judged solely by intentions, and every person shall have only that which they intended.',
  'तमाम आमाल का दारोमदार नीयतों पर है, और हर शख़्स को वही मिलेगा जिसकी उसने नीयत की।',
  'اعمال کا دارومدار نیتوں پر ہے، اور ہر شخص کو وہی ملے گا جس کی اس نے نیت کی۔',
  'Sahih al-Bukhari: 1 / Sahih Muslim: 1907',
  'Purifying Heart & Service to Community',
  'दिल की पाकीज़गी और ख़िदमत-ए-ख़ल्क़',
  'نیت کی درستگی اور خدمتِ خلق کا جذبہ',
  'Charity, teaching, and student service become lasting Sadaqah Jariyah only when offered with humility and sincere devotion.',
  'सदक़ा, तालीम और दीनी ख़िदमत तभी सदक़ा-ए-जारिया बनते हैं जब उन्हें आजिज़ी और ख़ुलूस के साथ अंजाम दिया जाए।',
  'صدقات، تعلیم و تعلّم اور دینی خدمت اسی وقت صدقہ جاریہ بنتی ہیں جب انہیں عاجزی اور خلوصِ دل کے ساتھ انجام دیا جائے۔',
  'رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً وَفِي الْآخِرَةِ حَسَنَةً وَقِنَا عَذَابَ النَّارِ',
  'Our Lord, grant us good in this world and good in the Hereafter, and protect us from the punishment of the Fire.',
  'ऐ हमारे रब! हमें दुनिया में भी भलाई अता फ़रमा और आख़िरत में भी भलाई अता फ़रमा, और हमें आग के अज़ाब से बचा।',
  'اے ہمارے رب! ہمیں دنیا میں بھی بھلائی عطا فرما اور آخرت میں بھی بھلائی عطا فرما اور ہمیں آگ کے عذاب سے بچا۔',
  'Surah Al-Baqarah 2:201',
  'اللَّهُمَّ أَعِنِّي عَلَى ذِكْرِكَ وَشُكْرِكَ وَحُسْنِ عِبَادَتِكَ',
  'O Allah, help me to remember You, give thanks to You, and worship You in the best manner.',
  'ऐ अल्लाह! अपने ज़िक्र, शुक्र और बेहतरीन इबादत में मेरी मदद फ़रमा।',
  'اے اللہ! اپنے ذکر، شکر اور بہترین عبادت پر میری مدد فرما۔',
  'Sunan Abi Dawud: 1522',
  'Qari Muhammad Huzaifa Nawabi (President)'
)
ON CONFLICT (id) DO NOTHING;

-- ####################################################################
-- SECTION 5: OPTIONAL POST-RUN VERIFICATION (read-only)
-- ####################################################################
-- SELECT policyname, roles, cmd FROM pg_policies
--  WHERE schemaname = 'public' AND tablename = 'daily_islamic_content';
-- SELECT id, scheduled_date, status, is_active FROM public.daily_islamic_content ORDER BY scheduled_date DESC;
