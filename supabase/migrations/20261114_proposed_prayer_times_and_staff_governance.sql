-- ====================================================================
-- JAMIA HASSAN BIN SABIT (جامعہ حسّان بن ثابتؓ)
-- PROPOSED INDIA-WIDE PRAYER TIMES & PRESIDENT STAFF GOVERNANCE MIGRATION
-- File: supabase/migrations/20261114_proposed_prayer_times_and_staff_governance.sql
-- Status: PROPOSAL / STAGING-ONLY — DO NOT EXECUTE ON PRODUCTION WITHOUT EXPLICIT APPROVAL
-- Safety: Strictly idempotent, zero DROP TABLE, zero TRUNCATE, zero bulk DELETE FROM.
-- ====================================================================

-- ####################################################################
-- SECTION 0: PRE-FLIGHT VERIFICATION
-- ####################################################################

DO $$
BEGIN
  IF to_regclass('public.profiles') IS NULL THEN
    RAISE EXCEPTION 'Pre-flight check failed: public.profiles table does not exist.';
  END IF;
  IF to_regclass('public.teachers') IS NULL THEN
    RAISE EXCEPTION 'Pre-flight check failed: public.teachers table does not exist.';
  END IF;
END
$$;

-- ####################################################################
-- SECTION 1: PRAYER LOCATIONS, SETTINGS & ANNOUNCEMENTS TABLES
-- ####################################################################

CREATE TABLE IF NOT EXISTS public.prayer_locations (
  id TEXT PRIMARY KEY,
  state_ut TEXT NOT NULL,
  state_ut_hi TEXT,
  state_ut_ur TEXT,
  region_type TEXT NOT NULL CHECK (region_type IN ('state', 'union_territory')),
  district TEXT NOT NULL,
  district_hi TEXT,
  district_ur TEXT,
  city TEXT NOT NULL,
  city_hi TEXT,
  city_ur TEXT,
  latitude NUMERIC(9,5) NOT NULL CHECK (latitude >= -90 AND latitude <= 90),
  longitude NUMERIC(9,5) NOT NULL CHECK (longitude >= -180 AND longitude <= 180),
  timezone TEXT NOT NULL DEFAULT 'Asia/Kolkata',
  is_institution_default BOOLEAN NOT NULL DEFAULT false,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_by TEXT DEFAULT 'Qari Muhammad Huzaifa Nawabi (President)',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_prayer_locations_state_district
  ON public.prayer_locations (state_ut, district, is_active);

INSERT INTO public.prayer_locations (
  id,
  state_ut,
  state_ut_hi,
  state_ut_ur,
  region_type,
  district,
  district_hi,
  district_ur,
  city,
  city_hi,
  city_ur,
  latitude,
  longitude,
  timezone,
  is_institution_default,
  is_active
)
VALUES (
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
  28.54940,
  77.29950,
  'Asia/Kolkata',
  true,
  true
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
  29.69560,
  77.67980,
  'Asia/Kolkata',
  false,
  true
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
  29.96800,
  77.55520,
  'Asia/Kolkata',
  false,
  true
)
ON CONFLICT (id) DO NOTHING;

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
  sehri_imsak_offset_minutes INTEGER NOT NULL DEFAULT 10 CHECK (sehri_imsak_offset_minutes >= 0 AND sehri_imsak_offset_minutes <= 30),
  iftar_offset_minutes INTEGER NOT NULL DEFAULT 0 CHECK (iftar_offset_minutes >= 0 AND iftar_offset_minutes <= 15),
  adjustments JSONB NOT NULL DEFAULT '{"fajr":0,"sunrise":0,"dhuhr":0,"asr":0,"maghrib":0,"isha":0}'::jsonb,
  jumuah_khutbah_time TEXT NOT NULL DEFAULT '01:15 PM',
  jumuah_iqamah_time TEXT NOT NULL DEFAULT '01:45 PM',
  jumuah_location_note_en TEXT NOT NULL DEFAULT 'Jamia Hassan Bin Sabit Central Masjid, B-20/21/1 Okhla Vihar, Shaheen Bagh, New Delhi',
  jumuah_location_note_hi TEXT NOT NULL DEFAULT 'जामिया हस्सान बिन साबित केंद्रीय मस्जिद, B-20/21/1 ओखला विहार, शाहीन बाग़, नई दिल्ली',
  jumuah_location_note_ur TEXT NOT NULL DEFAULT 'مرکزی مسجد جامعہ حسّان بن ثابتؓ، B-20/21/1 اوکھلا وہار، شاہین باغ، نئی دہلی',
  updated_by TEXT NOT NULL DEFAULT 'Qari Muhammad Huzaifa Nawabi (President)',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- Safe idempotent column additions if prayer_settings already exists on staging
ALTER TABLE public.prayer_settings
  ADD COLUMN IF NOT EXISTS timetable_mode TEXT NOT NULL DEFAULT 'hybrid_verified_first'
    CHECK (timetable_mode IN ('hybrid_verified_first', 'calculated_estimate_only', 'verified_calendar_only')),
  ADD COLUMN IF NOT EXISTS allow_asr_juristic_override BOOLEAN NOT NULL DEFAULT false;

INSERT INTO public.prayer_settings (id)
VALUES ('prayer-settings-default')
ON CONFLICT (id) DO NOTHING;

-- Officially Verified Printed / Calendar Entries (Strictly separated from Astronomical Estimates)
CREATE TABLE IF NOT EXISTS public.verified_prayer_timetables (
  id TEXT PRIMARY KEY,
  location_id TEXT NOT NULL REFERENCES public.prayer_locations(id) ON DELETE CASCADE,
  city TEXT NOT NULL,
  date_iso TEXT NOT NULL CHECK (date_iso ~ '^\d{4}-\d{2}-\d{2}$'),
  fajr TEXT NOT NULL,
  sunrise TEXT NOT NULL,
  dhuhr TEXT NOT NULL,
  asr TEXT NOT NULL,
  maghrib TEXT NOT NULL,
  isha TEXT NOT NULL,
  sehri_ends TEXT,
  iftar TEXT,
  source_name TEXT NOT NULL,
  source_reference TEXT DEFAULT '',
  verification_notes TEXT DEFAULT '',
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

-- Separate Mosque Jama'at / Congregation Timings (Strictly separated from Shariah Prayer Start Times)
CREATE TABLE IF NOT EXISTS public.mosque_jamaat_schedules (
  id TEXT PRIMARY KEY,
  location_id TEXT NOT NULL REFERENCES public.prayer_locations(id) ON DELETE CASCADE,
  masjid_name_en TEXT NOT NULL,
  masjid_name_hi TEXT NOT NULL DEFAULT '',
  masjid_name_ur TEXT NOT NULL DEFAULT '',
  fajr_jamaat TEXT NOT NULL DEFAULT '',
  dhuhr_jamaat TEXT NOT NULL DEFAULT '',
  asr_jamaat TEXT NOT NULL DEFAULT '',
  maghrib_jamaat TEXT NOT NULL DEFAULT '',
  isha_jamaat TEXT NOT NULL DEFAULT '',
  jumuah_bayan_time TEXT DEFAULT '',
  jumuah_khutbah_time TEXT NOT NULL DEFAULT '01:15 PM',
  jumuah_jamaat_time TEXT NOT NULL DEFAULT '01:45 PM',
  effective_from TEXT NOT NULL,
  notes_en TEXT DEFAULT '',
  notes_hi TEXT DEFAULT '',
  notes_ur TEXT DEFAULT '',
  is_active BOOLEAN NOT NULL DEFAULT true,
  updated_by TEXT NOT NULL DEFAULT 'Qari Muhammad Huzaifa Nawabi (President)',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

INSERT INTO public.mosque_jamaat_schedules (
  id, location_id, masjid_name_en, masjid_name_hi, masjid_name_ur,
  fajr_jamaat, dhuhr_jamaat, asr_jamaat, maghrib_jamaat, isha_jamaat,
  jumuah_bayan_time, jumuah_khutbah_time, jumuah_jamaat_time, effective_from,
  notes_en, notes_hi, notes_ur
)
VALUES (
  'jamaat-jamia-campus',
  'loc-dl-shaheen-bagh',
  'Jamia Hassan Bin Sabit Central Masjid (Shaheen Bagh)',
  'जामिया हस्सान बिन साबित केंद्रीय मस्जिद (शाहीन बाग़)',
  'مرکزی مسجد جامعہ حسّان بن ثابتؓ (شاہین باغ)',
  '05:45 AM',
  '01:30 PM',
  '04:45 PM',
  '3 min after Sunset',
  '08:00 PM',
  '12:45 PM',
  '01:15 PM',
  '01:45 PM',
  '2026-11-14',
  'Congregation (Jama''at) times are managed separately from Shariah prayer start times (Awqat-e-Shuru).',
  'जमाअत के समय शरीयत के नमाज़ प्रारंभ समय (अवक़ात-ए-शुरू) से अलग प्रबंधित किए जाते हैं।',
  'مسجد کے اوقاتِ جماعت شرعی اوقاتِ شروع سے الگ شائع کیے جاتے ہیں۔'
)
ON CONFLICT (id) DO NOTHING;

CREATE TABLE IF NOT EXISTS public.prayer_announcements (
  id TEXT PRIMARY KEY,
  title_en TEXT NOT NULL,
  title_hi TEXT NOT NULL DEFAULT '',
  title_ur TEXT NOT NULL DEFAULT '',
  body_en TEXT NOT NULL,
  body_hi TEXT NOT NULL DEFAULT '',
  body_ur TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL CHECK (category IN ('jumuah', 'ramadan', 'calculation_notice', 'general')),
  scheduled_date TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'published' CHECK (status IN ('draft', 'scheduled', 'published', 'inactive')),
  is_active BOOLEAN NOT NULL DEFAULT true,
  location_id TEXT REFERENCES public.prayer_locations(id) ON DELETE SET NULL,
  created_by TEXT,
  updated_by TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- ####################################################################
-- SECTION 2: NAZIM-E-TALEEMAAT PERMISSION MATRIX & STAFF LIFECYCLE COLUMNS
-- ####################################################################

CREATE TABLE IF NOT EXISTS public.nazim_permissions (
  id TEXT PRIMARY KEY DEFAULT 'nazim-perms-default',
  can_view_teacher_logs BOOLEAN NOT NULL DEFAULT true,
  can_review_admissions_academic BOOLEAN NOT NULL DEFAULT true,
  can_view_classes_roster BOOLEAN NOT NULL DEFAULT true,
  can_manage_curriculum_oversight BOOLEAN NOT NULL DEFAULT true,
  can_manage_prayer_announcements BOOLEAN NOT NULL DEFAULT false,
  updated_by TEXT NOT NULL DEFAULT 'Qari Muhammad Huzaifa Nawabi (President)',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

INSERT INTO public.nazim_permissions (id)
VALUES ('nazim-perms-default')
ON CONFLICT (id) DO NOTHING;

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS account_status TEXT NOT NULL DEFAULT 'active'
    CHECK (account_status IN ('active', 'suspended', 'deactivated')),
  ADD COLUMN IF NOT EXISTS suspended_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS deactivated_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS deactivation_reason TEXT;

ALTER TABLE public.teachers
  ADD COLUMN IF NOT EXISTS account_status TEXT NOT NULL DEFAULT 'active'
    CHECK (account_status IN ('active', 'suspended', 'deactivated')),
  ADD COLUMN IF NOT EXISTS is_active BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS suspended_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS deactivated_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS deactivation_reason TEXT;

-- Immutable governance audit log for staff lifecycle and prayer governance actions
CREATE TABLE IF NOT EXISTS public.staff_audit_logs (
  id TEXT PRIMARY KEY,
  action TEXT NOT NULL CHECK (action IN (
    'appoint_staff',
    'assign_classes',
    'activate_account',
    'suspend_account',
    'deactivate_account',
    'permanent_delete_account',
    'nazim_permission_update',
    'prayer_location_update',
    'prayer_settings_update',
    'prayer_content_update',
    'verified_prayer_calendar_update',
    'mosque_jamaat_update'
  )),
  target_id TEXT NOT NULL,
  target_name TEXT NOT NULL,
  target_role TEXT NOT NULL,
  actor_id TEXT,
  actor_name TEXT NOT NULL,
  actor_role TEXT NOT NULL,
  reason TEXT,
  details TEXT NOT NULL,
  timestamp TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE OR REPLACE FUNCTION public.prevent_staff_audit_mutation()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
BEGIN
  RAISE EXCEPTION 'Security policy [42501]: public.staff_audit_logs is append-only; UPDATE and DELETE are forbidden.';
END;
$$;

DROP TRIGGER IF EXISTS trg_staff_audit_immutable ON public.staff_audit_logs;
CREATE TRIGGER trg_staff_audit_immutable
  BEFORE UPDATE OR DELETE ON public.staff_audit_logs
  FOR EACH ROW EXECUTE FUNCTION public.prevent_staff_audit_mutation();

-- Trigger protecting President accounts from demotion/suspension/deactivation/deletion
-- and enforcing Deactivation-Before-Deletion for all staff profiles
CREATE OR REPLACE FUNCTION public.protect_president_and_enforce_deactivation()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
BEGIN
  IF TG_OP = 'UPDATE' THEN
    IF OLD.role::text = 'president' THEN
      IF NEW.role::text <> 'president' OR NEW.is_active = false OR NEW.account_status <> 'active' THEN
        RAISE EXCEPTION 'Security policy [42501]: President account cannot be demoted, suspended, or deactivated.';
      END IF;
    END IF;
    RETURN NEW;
  END IF;

  IF TG_OP = 'DELETE' THEN
    IF OLD.role::text = 'president' THEN
      RAISE EXCEPTION 'Security policy [42501]: President account is strictly protected against deletion.';
    END IF;
    IF COALESCE(OLD.account_status, CASE WHEN OLD.is_active THEN 'active' ELSE 'suspended' END) <> 'deactivated' THEN
      RAISE EXCEPTION 'Deactivation-before-deletion policy: Account must be DEACTIVATED prior to permanent deletion.';
    END IF;
    RETURN OLD;
  END IF;

  RETURN NULL;
END;
$$;

DROP TRIGGER IF EXISTS trg_protect_president_account ON public.profiles;
CREATE TRIGGER trg_protect_president_account
  BEFORE UPDATE OR DELETE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.protect_president_and_enforce_deactivation();

-- ####################################################################
-- SECTION 3: HELPER & PRESIDENT-ONLY STAFF GOVERNANCE RPCs
-- ####################################################################

CREATE OR REPLACE FUNCTION public.is_nazim_with(p_permission TEXT)
RETURNS BOOLEAN
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, public, auth
AS $$
DECLARE
  v_active BOOLEAN := false;
  v_allowed BOOLEAN := false;
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN false;
  END IF;

  SELECT EXISTS (
    SELECT 1
    FROM public.profiles p
    WHERE p.id = auth.uid()
      AND p.role::text = 'nazim_e_taleemaat'
      AND p.is_active = true
      AND COALESCE(p.account_status, 'active') = 'active'
  ) INTO v_active;

  IF NOT v_active THEN
    RETURN false;
  END IF;

  SELECT CASE p_permission
    WHEN 'can_view_teacher_logs' THEN COALESCE(np.can_view_teacher_logs, true)
    WHEN 'can_review_admissions_academic' THEN COALESCE(np.can_review_admissions_academic, true)
    WHEN 'can_view_classes_roster' THEN COALESCE(np.can_view_classes_roster, true)
    WHEN 'can_manage_curriculum_oversight' THEN COALESCE(np.can_manage_curriculum_oversight, true)
    WHEN 'can_manage_prayer_announcements' THEN COALESCE(np.can_manage_prayer_announcements, false)
    ELSE false
  END
  INTO v_allowed
  FROM public.nazim_permissions np
  LIMIT 1;

  RETURN COALESCE(v_allowed, false);
END;
$$;

CREATE OR REPLACE FUNCTION public.set_staff_account_status(
  p_staff_id UUID,
  p_next_status TEXT,
  p_reason TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, auth
AS $$
DECLARE
  v_actor_role TEXT;
  v_actor_name TEXT;
  v_target public.profiles%ROWTYPE;
BEGIN
  v_actor_role := public.get_auth_role();
  IF v_actor_role <> 'president' THEN
    RETURN jsonb_build_object('success', false, 'error', '42501: Only President may change staff account status.');
  END IF;

  IF p_next_status NOT IN ('active', 'suspended', 'deactivated') THEN
    RETURN jsonb_build_object('success', false, 'error', 'Invalid account status.');
  END IF;

  SELECT * INTO v_target FROM public.profiles WHERE id = p_staff_id;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('success', false, 'error', 'Target profile not found.');
  END IF;

  IF v_target.role::text = 'president' THEN
    RETURN jsonb_build_object('success', false, 'error', 'President account cannot be suspended or deactivated.');
  END IF;

  IF p_next_status IN ('suspended', 'deactivated') AND LENGTH(TRIM(COALESCE(p_reason, ''))) < 4 THEN
    RETURN jsonb_build_object('success', false, 'error', 'Mandatory audit reason required.');
  END IF;

  SELECT COALESCE(full_name, 'President') INTO v_actor_name FROM public.profiles WHERE id = auth.uid();

  UPDATE public.profiles
  SET
    is_active = (p_next_status = 'active'),
    account_status = p_next_status,
    suspended_at = CASE WHEN p_next_status = 'suspended' THEN now() ELSE suspended_at END,
    deactivated_at = CASE WHEN p_next_status = 'deactivated' THEN now() ELSE deactivated_at END,
    deactivation_reason = CASE WHEN p_next_status = 'active' THEN NULL ELSE TRIM(p_reason) END
  WHERE id = p_staff_id;

  UPDATE public.teachers
  SET
    is_active = (p_next_status = 'active'),
    account_status = p_next_status,
    suspended_at = CASE WHEN p_next_status = 'suspended' THEN now() ELSE suspended_at END,
    deactivated_at = CASE WHEN p_next_status = 'deactivated' THEN now() ELSE deactivated_at END,
    deactivation_reason = CASE WHEN p_next_status = 'active' THEN NULL ELSE TRIM(p_reason) END
  WHERE profile_id = p_staff_id;

  INSERT INTO public.staff_audit_logs (
    id, action, target_id, target_name, target_role, actor_id, actor_name, actor_role, reason, details
  )
  VALUES (
    gen_random_uuid()::text,
    CASE p_next_status
      WHEN 'active' THEN 'activate_account'
      WHEN 'suspended' THEN 'suspend_account'
      ELSE 'deactivate_account'
    END,
    p_staff_id::text,
    COALESCE(v_target.full_name, p_staff_id::text),
    v_target.role::text,
    auth.uid()::text,
    v_actor_name,
    'president',
    TRIM(COALESCE(p_reason, '')),
    format('Account status set to %s by President.', p_next_status)
  );

  RETURN jsonb_build_object('success', true);
END;
$$;

CREATE OR REPLACE FUNCTION public.permanently_delete_deactivated_staff(
  p_staff_id TEXT,
  p_reason TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, auth
AS $$
DECLARE
  v_actor_role TEXT;
  v_actor_name TEXT;
  v_target public.profiles%ROWTYPE;
BEGIN
  v_actor_role := public.get_auth_role();
  IF v_actor_role <> 'president' THEN
    RETURN jsonb_build_object('success', false, 'error', '42501: Only President may execute permanent staff deletion.');
  END IF;

  IF LENGTH(TRIM(COALESCE(p_reason, ''))) < 5 THEN
    RETURN jsonb_build_object('success', false, 'error', 'Audit reason (min 5 chars) required.');
  END IF;

  SELECT * INTO v_target FROM public.profiles WHERE id::text = p_staff_id;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('success', false, 'error', 'Target profile record not found.');
  END IF;

  IF v_target.role::text = 'president' THEN
    RETURN jsonb_build_object('success', false, 'error', 'President accounts cannot be deleted.');
  END IF;

  IF COALESCE(v_target.account_status, 'active') <> 'deactivated' THEN
    RETURN jsonb_build_object('success', false, 'error', 'Deactivation-before-deletion policy: account must be deactivated first.');
  END IF;

  SELECT COALESCE(full_name, 'President') INTO v_actor_name FROM public.profiles WHERE id = auth.uid();

  INSERT INTO public.staff_audit_logs (
    id, action, target_id, target_name, target_role, actor_id, actor_name, actor_role, reason, details
  )
  VALUES (
    gen_random_uuid()::text,
    'permanent_delete_account',
    p_staff_id,
    COALESCE(v_target.full_name, p_staff_id),
    v_target.role::text,
    auth.uid()::text,
    v_actor_name,
    'president',
    TRIM(p_reason),
    'Authorized permanent deletion of deactivated staff profile record (Edge Function required for auth.users purge).'
  );

  DELETE FROM public.teachers WHERE profile_id::text = p_staff_id;
  DELETE FROM public.profiles WHERE id::text = p_staff_id;

  RETURN jsonb_build_object('success', true);
END;
$$;

-- ####################################################################
-- SECTION 4: ROW-LEVEL SECURITY POLICIES
-- ####################################################################

ALTER TABLE public.prayer_locations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.prayer_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.verified_prayer_timetables ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mosque_jamaat_schedules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.prayer_announcements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.nazim_permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.staff_audit_logs ENABLE ROW LEVEL SECURITY;

-- prayer_locations
DROP POLICY IF EXISTS "Public read active prayer locations" ON public.prayer_locations;
CREATE POLICY "Public read active prayer locations"
  ON public.prayer_locations FOR SELECT
  USING (is_active = true OR public.get_auth_role() = 'president');

DROP POLICY IF EXISTS "President manages prayer locations" ON public.prayer_locations;
CREATE POLICY "President manages prayer locations"
  ON public.prayer_locations FOR ALL
  TO authenticated
  USING (public.get_auth_role() = 'president')
  WITH CHECK (public.get_auth_role() = 'president');

-- prayer_settings
DROP POLICY IF EXISTS "Public read prayer calculation settings" ON public.prayer_settings;
CREATE POLICY "Public read prayer calculation settings"
  ON public.prayer_settings FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "President manages prayer settings" ON public.prayer_settings;
CREATE POLICY "President manages prayer settings"
  ON public.prayer_settings FOR ALL
  TO authenticated
  USING (public.get_auth_role() = 'president')
  WITH CHECK (public.get_auth_role() = 'president');

-- verified_prayer_timetables
DROP POLICY IF EXISTS "Public read published verified prayer timetables" ON public.verified_prayer_timetables;
CREATE POLICY "Public read published verified prayer timetables"
  ON public.verified_prayer_timetables FOR SELECT
  USING (
    (is_active = true AND status = 'published')
    OR public.get_auth_role() = 'president'
  );

DROP POLICY IF EXISTS "President manages verified prayer timetables" ON public.verified_prayer_timetables;
CREATE POLICY "President manages verified prayer timetables"
  ON public.verified_prayer_timetables FOR ALL
  TO authenticated
  USING (public.get_auth_role() = 'president')
  WITH CHECK (public.get_auth_role() = 'president');

-- mosque_jamaat_schedules
DROP POLICY IF EXISTS "Public read active mosque jamaat schedules" ON public.mosque_jamaat_schedules;
CREATE POLICY "Public read active mosque jamaat schedules"
  ON public.mosque_jamaat_schedules FOR SELECT
  USING (is_active = true OR public.get_auth_role() = 'president');

DROP POLICY IF EXISTS "President manages mosque jamaat schedules" ON public.mosque_jamaat_schedules;
CREATE POLICY "President manages mosque jamaat schedules"
  ON public.mosque_jamaat_schedules FOR ALL
  TO authenticated
  USING (public.get_auth_role() = 'president')
  WITH CHECK (public.get_auth_role() = 'president');

-- prayer_announcements
DROP POLICY IF EXISTS "Public read published prayer announcements" ON public.prayer_announcements;
CREATE POLICY "Public read published prayer announcements"
  ON public.prayer_announcements FOR SELECT
  USING (
    (is_active = true AND status IN ('published', 'scheduled'))
    OR public.get_auth_role() = 'president'
    OR public.is_nazim_with('can_manage_prayer_announcements')
  );

DROP POLICY IF EXISTS "President manages all prayer announcements" ON public.prayer_announcements;
CREATE POLICY "President manages all prayer announcements"
  ON public.prayer_announcements FOR ALL
  TO authenticated
  USING (public.get_auth_role() = 'president')
  WITH CHECK (public.get_auth_role() = 'president');

DROP POLICY IF EXISTS "Nazim manages prayer announcements if permitted" ON public.prayer_announcements;
CREATE POLICY "Nazim manages prayer announcements if permitted"
  ON public.prayer_announcements FOR INSERT
  TO authenticated
  WITH CHECK (public.is_nazim_with('can_manage_prayer_announcements'));

DROP POLICY IF EXISTS "Nazim updates prayer announcements if permitted" ON public.prayer_announcements;
CREATE POLICY "Nazim updates prayer announcements if permitted"
  ON public.prayer_announcements FOR UPDATE
  TO authenticated
  USING (public.is_nazim_with('can_manage_prayer_announcements'))
  WITH CHECK (public.is_nazim_with('can_manage_prayer_announcements'));

-- nazim_permissions
DROP POLICY IF EXISTS "Authenticated users read nazim permissions" ON public.nazim_permissions;
CREATE POLICY "Authenticated users read nazim permissions"
  ON public.nazim_permissions FOR SELECT
  TO authenticated
  USING (true);

DROP POLICY IF EXISTS "President updates nazim permissions" ON public.nazim_permissions;
CREATE POLICY "President updates nazim permissions"
  ON public.nazim_permissions FOR ALL
  TO authenticated
  USING (public.get_auth_role() = 'president')
  WITH CHECK (public.get_auth_role() = 'president');

-- staff_audit_logs
DROP POLICY IF EXISTS "President reads staff audit logs" ON public.staff_audit_logs;
CREATE POLICY "President reads staff audit logs"
  ON public.staff_audit_logs FOR SELECT
  TO authenticated
  USING (public.get_auth_role() = 'president');

DROP POLICY IF EXISTS "President inserts staff audit logs" ON public.staff_audit_logs;
CREATE POLICY "President inserts staff audit logs"
  ON public.staff_audit_logs FOR INSERT
  TO authenticated
  WITH CHECK (public.get_auth_role() = 'president');

-- Tighten teacher_class_logs when table exists
DO $$
BEGIN
  IF to_regclass('public.teacher_class_logs') IS NOT NULL THEN
    EXECUTE 'ALTER TABLE public.teacher_class_logs ENABLE ROW LEVEL SECURITY';
    EXECUTE 'DROP POLICY IF EXISTS "Teachers read own lecture logs or Nazim/President" ON public.teacher_class_logs';
    EXECUTE '
      CREATE POLICY "Teachers read own lecture logs or Nazim/President"
        ON public.teacher_class_logs FOR SELECT
        TO authenticated
        USING (
          public.get_auth_role() = ''president''
          OR (public.get_auth_role() = ''nazim_e_taleemaat'' AND public.is_nazim_with(''can_view_teacher_logs''))
          OR (public.get_auth_role() = ''teacher'' AND teacher_id IN (
            SELECT id FROM public.teachers WHERE profile_id = auth.uid() AND is_active = true AND COALESCE(account_status, ''active'') = ''active''
          ))
        )
    ';
  END IF;
END
$$;
