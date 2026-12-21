-- ====================================================================
-- JAMIA HASSAN BIN SABIT
-- PRAYER LOCATIONS, SETTINGS, VERIFIED CALENDAR & MOSQUE JAMA'AT
-- LIVE-ALIGNED MIGRATION
-- Depends on: public.profiles, public.get_auth_role()
-- Notes:
--   * These four tables are read/written by the app but were missing live.
--   * location_id on verified_prayer_timetables and mosque_jamaat_schedules
--     is plain TEXT (no FK). The app also reads legacy demo locations when a
--     city has not been saved to cloud yet, so a hard FK would reject valid
--     President saves.
--   * Safe to re-run. No DROP TABLE, no TRUNCATE, no DELETE FROM.
-- Run as `postgres` in Supabase SQL Editor.
-- ====================================================================

DO $$
BEGIN
  IF to_regclass('public.profiles') IS NULL THEN
    RAISE EXCEPTION 'Pre-flight failed: public.profiles is missing.';
  END IF;
  IF to_regprocedure('public.get_auth_role()') IS NULL THEN
    RAISE EXCEPTION 'Pre-flight failed: public.get_auth_role() is missing.';
  END IF;
END
$$;

-- ####################################################################
-- 1. TABLES, INDEXES & GRANTS
-- ####################################################################

-- 1.1 Prayer locations
CREATE TABLE IF NOT EXISTS public.prayer_locations (
  id TEXT PRIMARY KEY,
  state_ut TEXT NOT NULL,
  state_ut_hi TEXT NOT NULL DEFAULT '',
  state_ut_ur TEXT NOT NULL DEFAULT '',
  region_type TEXT NOT NULL CHECK (region_type IN ('state', 'union_territory')),
  district TEXT NOT NULL,
  district_hi TEXT NOT NULL DEFAULT '',
  district_ur TEXT NOT NULL DEFAULT '',
  city TEXT NOT NULL,
  city_hi TEXT NOT NULL DEFAULT '',
  city_ur TEXT NOT NULL DEFAULT '',
  latitude NUMERIC(9,5) NOT NULL CHECK (latitude >= -90 AND latitude <= 90),
  longitude NUMERIC(9,5) NOT NULL CHECK (longitude >= -180 AND longitude <= 180),
  timezone TEXT NOT NULL DEFAULT 'Asia/Kolkata',
  is_institution_default BOOLEAN NOT NULL DEFAULT false,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_by TEXT NOT NULL DEFAULT 'Qari Muhammad Huzaifa Nawabi (President)',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_prayer_locations_state_district
  ON public.prayer_locations (state_ut, district, is_active);

REVOKE ALL ON TABLE public.prayer_locations FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.prayer_locations TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON TABLE public.prayer_locations TO authenticated;

INSERT INTO public.prayer_locations (
  id, state_ut, state_ut_hi, state_ut_ur, region_type,
  district, district_hi, district_ur,
  city, city_hi, city_ur,
  latitude, longitude, timezone, is_institution_default, is_active
)
VALUES
(
  'loc-dl-shaheen-bagh',
  'Delhi (NCT)',
  'दिल्ली (राष्ट्रीय राजधानी क्षेत्र)',
  'دہلی (این سی ٹی)',
  'union_territory',
  'South East Delhi',
  'दक्षिण पूर्व दिल्ली',
  'جنوب مشرقی دہلی',
  'New Delhi (Shaheen Bagh / Okhla Vihar — Jamia Campus)',
  'नई दिल्ली (शाहीन बाग़ / ओखला विहार — जामिया परिसर)',
  'نئی دہلی (شاہین باغ / اوکھلا وہار — جامعہ کیمپس)',
  28.54940, 77.29950, 'Asia/Kolkata', true, true
),
(
  'loc-up-deoband',
  'Uttar Pradesh',
  'उत्तर प्रदेश',
  'اتر پردیش',
  'state',
  'Saharanpur',
  'सहारनपुर',
  'سہارنپور',
  'Deoband',
  'देवबंद',
  'دیوبند',
  29.69560, 77.67980, 'Asia/Kolkata', false, true
),
(
  'loc-up-saharanpur',
  'Uttar Pradesh',
  'उत्तर प्रदेश',
  'اتر پردیش',
  'state',
  'Saharanpur',
  'सहारनपुर',
  'سہارنپور',
  'Saharanpur',
  'सहारनपुर',
  'سہارنپور',
  29.96800, 77.55520, 'Asia/Kolkata', false, true
)
ON CONFLICT (id) DO NOTHING;

-- 1.2 Prayer calculation settings
CREATE TABLE IF NOT EXISTS public.prayer_settings (
  id TEXT PRIMARY KEY DEFAULT 'prayer-settings-default',
  calculation_method TEXT NOT NULL DEFAULT 'DarulUloomDeobandIndia'
    CHECK (calculation_method IN ('DarulUloomDeobandIndia', 'MuslimWorldLeague', 'MoonsightingCommittee', 'UmmAlQura', 'Egyptian', 'NorthAmerica')),
  timetable_mode TEXT NOT NULL DEFAULT 'hybrid_verified_first'
    CHECK (timetable_mode IN ('hybrid_verified_first', 'calculated_estimate_only', 'verified_calendar_only')),
  asr_method TEXT NOT NULL DEFAULT 'Hanafi' CHECK (asr_method IN ('Hanafi', 'Shafi')),
  allow_asr_juristic_override BOOLEAN NOT NULL DEFAULT false,
  high_latitude_rule TEXT NOT NULL DEFAULT 'MiddleOfTheNight'
    CHECK (high_latitude_rule IN ('MiddleOfTheNight', 'SeventhOfTheNight', 'TwilightAngle')),
  sehri_imsak_offset_minutes INTEGER NOT NULL DEFAULT 10
    CHECK (sehri_imsak_offset_minutes >= 0 AND sehri_imsak_offset_minutes <= 30),
  iftar_offset_minutes INTEGER NOT NULL DEFAULT 0
    CHECK (iftar_offset_minutes >= 0 AND iftar_offset_minutes <= 15),
  adjustments JSONB NOT NULL DEFAULT '{"fajr":0,"sunrise":0,"dhuhr":0,"asr":0,"maghrib":0,"isha":0}'::jsonb,
  jumuah_khutbah_time TEXT NOT NULL DEFAULT '01:15 PM',
  jumuah_iqamah_time TEXT NOT NULL DEFAULT '01:45 PM',
  jumuah_location_note_en TEXT NOT NULL DEFAULT 'JAMIA HASSAN BIN SABIT Masjid Hall, B-20/21/1, Okhla Vihar, Shaheen Bagh, New Delhi',
  jumuah_location_note_hi TEXT NOT NULL DEFAULT 'जामिया हस्सान बिन साबित मस्जिद हॉल, B-20/21/1, ओखला विहार, शाहीन बाग़, नई दिल्ली',
  jumuah_location_note_ur TEXT NOT NULL DEFAULT 'مسجد جامعہ حسّان بن ثابتؓ، بی-۲۰/۲۱/۱، اوکھلا وہار، شاہین باغ، نئی دہلی',
  updated_by TEXT NOT NULL DEFAULT 'Qari Muhammad Huzaifa Nawabi (President)',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

ALTER TABLE public.prayer_settings
  ADD COLUMN IF NOT EXISTS timetable_mode TEXT NOT NULL DEFAULT 'hybrid_verified_first'
    CHECK (timetable_mode IN ('hybrid_verified_first', 'calculated_estimate_only', 'verified_calendar_only')),
  ADD COLUMN IF NOT EXISTS allow_asr_juristic_override BOOLEAN NOT NULL DEFAULT false;

REVOKE ALL ON TABLE public.prayer_settings FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.prayer_settings TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON TABLE public.prayer_settings TO authenticated;

INSERT INTO public.prayer_settings (id)
VALUES ('prayer-settings-default')
ON CONFLICT (id) DO NOTHING;

-- 1.3 Verified printed/calendar prayer timetables
CREATE TABLE IF NOT EXISTS public.verified_prayer_timetables (
  id TEXT PRIMARY KEY,
  location_id TEXT NOT NULL,
  city TEXT NOT NULL,
  date_iso TEXT NOT NULL CHECK (date_iso ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'),
  fajr TEXT NOT NULL,
  sunrise TEXT NOT NULL,
  dhuhr TEXT NOT NULL,
  asr TEXT NOT NULL,
  maghrib TEXT NOT NULL,
  isha TEXT NOT NULL,
  sehri_ends TEXT NOT NULL DEFAULT '',
  iftar TEXT NOT NULL DEFAULT '',
  source_name TEXT NOT NULL,
  source_reference TEXT NOT NULL DEFAULT '',
  verification_notes TEXT NOT NULL DEFAULT '',
  verified_by TEXT NOT NULL,
  verified_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  status TEXT NOT NULL DEFAULT 'published' CHECK (status IN ('draft', 'published')),
  is_active BOOLEAN NOT NULL DEFAULT true,
  UNIQUE (location_id, date_iso),
  CONSTRAINT chk_verified_prayer_published_complete CHECK (
    status = 'draft'
    OR (
      LENGTH(TRIM(source_name)) >= 3
      AND LENGTH(TRIM(COALESCE(source_reference, ''))) >= 3
      AND LENGTH(TRIM(verified_by)) >= 3
    )
  )
);

CREATE INDEX IF NOT EXISTS idx_verified_prayer_loc_date
  ON public.verified_prayer_timetables (location_id, date_iso, is_active, status);

REVOKE ALL ON TABLE public.verified_prayer_timetables FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.verified_prayer_timetables TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON TABLE public.verified_prayer_timetables TO authenticated;

-- 1.4 Separate mosque Jama'at / congregation schedules
CREATE TABLE IF NOT EXISTS public.mosque_jamaat_schedules (
  id TEXT PRIMARY KEY,
  location_id TEXT NOT NULL,
  masjid_name_en TEXT NOT NULL,
  masjid_name_hi TEXT NOT NULL DEFAULT '',
  masjid_name_ur TEXT NOT NULL DEFAULT '',
  fajr_jamaat TEXT NOT NULL DEFAULT '',
  dhuhr_jamaat TEXT NOT NULL DEFAULT '',
  asr_jamaat TEXT NOT NULL DEFAULT '',
  maghrib_jamaat TEXT NOT NULL DEFAULT '',
  isha_jamaat TEXT NOT NULL DEFAULT '',
  jumuah_bayan_time TEXT NOT NULL DEFAULT '',
  jumuah_khutbah_time TEXT NOT NULL DEFAULT '01:15 PM',
  jumuah_jamaat_time TEXT NOT NULL DEFAULT '01:45 PM',
  effective_from TEXT NOT NULL CHECK (effective_from ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'),
  notes_en TEXT NOT NULL DEFAULT '',
  notes_hi TEXT NOT NULL DEFAULT '',
  notes_ur TEXT NOT NULL DEFAULT '',
  is_active BOOLEAN NOT NULL DEFAULT true,
  updated_by TEXT NOT NULL DEFAULT 'Qari Muhammad Huzaifa Nawabi (President)',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_mosque_jamaat_location_effective
  ON public.mosque_jamaat_schedules (location_id, effective_from DESC, is_active);

REVOKE ALL ON TABLE public.mosque_jamaat_schedules FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.mosque_jamaat_schedules TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON TABLE public.mosque_jamaat_schedules TO authenticated;

INSERT INTO public.mosque_jamaat_schedules (
  id, location_id, masjid_name_en, masjid_name_hi, masjid_name_ur,
  fajr_jamaat, dhuhr_jamaat, asr_jamaat, maghrib_jamaat, isha_jamaat,
  jumuah_bayan_time, jumuah_khutbah_time, jumuah_jamaat_time,
  effective_from, notes_en, notes_hi, notes_ur, is_active
)
VALUES (
  'jamaat-jamia-campus',
  'loc-dl-shaheen-bagh',
  'JAMIA HASSAN BIN SABIT Central Masjid (Shaheen Bagh Campus)',
  'जामिया हस्सान बिन साबित केंद्रीय मस्जिद (शाहीन बाग़ परिसर)',
  'مرکزی مسجد جامعہ حسّان بن ثابتؓ (شاہین باغ کیمپس)',
  '', '', '', '', '',
  '01:00 PM', '01:15 PM', '01:45 PM',
  '2026-11-14',
  'Mosque congregation (Jama''at) timings are maintained separately by the President from Shariah prayer start times.',
  'मस्जिद जमाअत का समय शरई नमाज़ आरंभ समय से पृथक रखा गया है।',
  'مسجد کے اوقاتِ جماعت، شرعی اوقاتِ شروعِ نماز سے بالکل علیحدہ رکھے جاتے ہیں۔',
  true
)
ON CONFLICT (id) DO NOTHING;

-- ####################################################################
-- 2. ROW LEVEL SECURITY POLICIES
-- ####################################################################

-- 2.1 Prayer locations
ALTER TABLE public.prayer_locations ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "prayer_locations_public_read" ON public.prayer_locations;
DROP POLICY IF EXISTS "prayer_locations_president_all" ON public.prayer_locations;

CREATE POLICY "prayer_locations_public_read"
  ON public.prayer_locations FOR SELECT
  TO anon, authenticated
  USING (is_active = true OR public.get_auth_role() = 'president');

CREATE POLICY "prayer_locations_president_all"
  ON public.prayer_locations FOR ALL
  TO authenticated
  USING (public.get_auth_role() = 'president')
  WITH CHECK (public.get_auth_role() = 'president');

-- 2.2 Prayer settings
ALTER TABLE public.prayer_settings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "prayer_settings_public_read" ON public.prayer_settings;
DROP POLICY IF EXISTS "prayer_settings_president_all" ON public.prayer_settings;

CREATE POLICY "prayer_settings_public_read"
  ON public.prayer_settings FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY "prayer_settings_president_all"
  ON public.prayer_settings FOR ALL
  TO authenticated
  USING (public.get_auth_role() = 'president')
  WITH CHECK (public.get_auth_role() = 'president');

-- 2.3 Verified prayer timetables
ALTER TABLE public.verified_prayer_timetables ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "verified_prayer_public_read" ON public.verified_prayer_timetables;
DROP POLICY IF EXISTS "verified_prayer_president_all" ON public.verified_prayer_timetables;

CREATE POLICY "verified_prayer_public_read"
  ON public.verified_prayer_timetables FOR SELECT
  TO anon, authenticated
  USING (
    (is_active = true AND status = 'published')
    OR public.get_auth_role() = 'president'
  );

CREATE POLICY "verified_prayer_president_all"
  ON public.verified_prayer_timetables FOR ALL
  TO authenticated
  USING (public.get_auth_role() = 'president')
  WITH CHECK (public.get_auth_role() = 'president');

-- 2.4 Mosque Jama'at schedules
ALTER TABLE public.mosque_jamaat_schedules ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "mosque_jamaat_public_read" ON public.mosque_jamaat_schedules;
DROP POLICY IF EXISTS "mosque_jamaat_president_all" ON public.mosque_jamaat_schedules;

CREATE POLICY "mosque_jamaat_public_read"
  ON public.mosque_jamaat_schedules FOR SELECT
  TO anon, authenticated
  USING (is_active = true OR public.get_auth_role() = 'president');

CREATE POLICY "mosque_jamaat_president_all"
  ON public.mosque_jamaat_schedules FOR ALL
  TO authenticated
  USING (public.get_auth_role() = 'president')
  WITH CHECK (public.get_auth_role() = 'president');

-- ####################################################################
-- 3. POST-RUN VERIFICATION (READ-ONLY)
-- ####################################################################

SELECT 'table' AS kind, t AS name, (to_regclass('public.' || t) IS NOT NULL)::text AS detail
FROM unnest(ARRAY['prayer_locations', 'prayer_settings', 'verified_prayer_timetables', 'mosque_jamaat_schedules']) AS t
UNION ALL
SELECT 'policy', tablename || '.' || policyname, cmd
FROM pg_policies
WHERE schemaname = 'public'
  AND tablename IN ('prayer_locations', 'prayer_settings', 'verified_prayer_timetables', 'mosque_jamaat_schedules')
ORDER BY 1, 2;
