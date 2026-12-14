-- ====================================================================
-- JAMIYA HASSAN BIN SABIT (جامعہ حسّان بن ثابتؓ)
-- FINAL SECURITY-REVIEWED MIGRATION: ADVERTISEMENTS STORAGE, POLICIES & TABLE
-- File: supabase/migrations/20261112_proposed_advertisements_storage_and_table.sql
-- Status: PROPOSAL ONLY — DO NOT EXECUTE ON PRODUCTION WITHOUT EXPLICIT APPROVAL
-- Safety: Idempotent, non-destructive (zero DROP TABLE, zero TRUNCATE, zero data deletion).
-- ====================================================================

-- ####################################################################
-- SECTION 0: PRE-FLIGHT SCHEMA & TYPE VERIFICATION
-- Verifies:
--   1. public.profiles exists with columns id, role, is_active, full_name
--   2. public.profiles.id is UUID-compatible before creating FK references
--   3. public.profiles.is_active is BOOLEAN-compatible
--   4. storage.buckets, storage.objects & storage.foldername(text) exist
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

  IF to_regclass('storage.buckets') IS NULL OR to_regclass('storage.objects') IS NULL THEN
    RAISE EXCEPTION 'Pre-flight check failed: Supabase storage tables (storage.buckets / storage.objects) are not initialized.';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM pg_proc p
    JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'storage'
      AND p.proname = 'foldername'
  ) THEN
    RAISE EXCEPTION 'Pre-flight check failed: storage.foldername(text) helper is missing.';
  END IF;
END
$$;

-- ####################################################################
-- SECTION 1: SUPABASE STORAGE BUCKETS
--   1. "advertisement-images": dedicated PUBLIC bucket for banner images
--      Enforces 10 MB max file size (10485760 bytes) & image-only MIME types
--      natively at the Supabase Storage gateway (cannot be bypassed by API).
--   2. "advertisements": dedicated PUBLIC bucket for video advertisements
--      Enforces 100 MB max file size (104857600 bytes) & MP4/WebM MIME types.
--
-- IMPORTANT PUBLIC BUCKET SECURITY NOTICE:
--   * Both buckets are intentionally PUBLIC (public = true).
--   * EVERY uploaded object is readable via its public CDN URL without auth.
--   * STRICT USAGE RULE: Store ONLY public advertisement media here
--     (ad_images/* in advertisement-images; ad_videos/* in advertisements).
--   * NEVER store student records, faculty documents, receipts, or private media
--     in either bucket.
-- ####################################################################

INSERT INTO storage.buckets (
  id,
  name,
  public,
  file_size_limit,
  allowed_mime_types
)
VALUES (
  'advertisement-images',
  'advertisement-images',
  true,      -- Public bucket: every uploaded banner image is readable via public URL
  10485760,  -- Strict 10 MB server-side cap (10 * 1024 * 1024 bytes)
  ARRAY[
    'image/jpeg',
    'image/jpg',
    'image/png',
    'image/webp'
  ]
)
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

INSERT INTO storage.buckets (
  id,
  name,
  public,
  file_size_limit,
  allowed_mime_types
)
VALUES (
  'advertisements',
  'advertisements',
  true,      -- Public bucket: every uploaded ad video is readable via public URL
  104857600, -- Strict 100 MB server-side cap (100 * 1024 * 1024 bytes)
  ARRAY[
    'video/mp4',
    'video/webm'
  ]
)
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

-- ####################################################################
-- SECTION 2: NON-RECURSIVE PRESIDENT AUTHORIZATION HELPER
-- Uses PL/pgSQL SECURITY DEFINER with fixed search_path against verified
-- public.profiles (id uuid, role, is_active bool).
-- Executed ONLY by authenticated policies (never referenced in anon RLS policies).
-- ####################################################################

CREATE OR REPLACE FUNCTION public.is_advertisement_president()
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

REVOKE ALL ON FUNCTION public.is_advertisement_president() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.is_advertisement_president() FROM anon;
GRANT EXECUTE ON FUNCTION public.is_advertisement_president() TO authenticated;

-- ####################################################################
-- SECTION 3: INSPECT EXISTING STORAGE POLICIES & APPLY SCOPED POLICIES
-- Inspects pg_policies on storage.objects for conflicting permissions
-- before applying scoped policies for "advertisements".
-- ####################################################################

DO $$
DECLARE
  v_existing_count INTEGER := 0;
  v_rls_enabled BOOLEAN := false;
  v_conflicting_policies TEXT;
BEGIN
  SELECT c.relrowsecurity
  INTO v_rls_enabled
  FROM pg_class c
  JOIN pg_namespace n ON n.oid = c.relnamespace
  WHERE n.nspname = 'storage'
    AND c.relname = 'objects';

  IF v_rls_enabled IS NOT TRUE THEN
    RAISE EXCEPTION 'Storage security check failed: Row Level Security is NOT enabled on storage.objects.';
  END IF;

  SELECT count(*)
  INTO v_existing_count
  FROM pg_policies p
  WHERE p.schemaname = 'storage'
    AND p.tablename = 'objects';

  RAISE NOTICE 'Storage policy inspection: found % existing policy/policies on storage.objects.', v_existing_count;

  -- Detect any third-party/legacy storage.objects policy that either targets
  -- 'advertisements' or grants unscoped write access without a bucket_id check.
  SELECT string_agg(
    format('%I (cmd=%s, roles=%s)', p.policyname, p.cmd, array_to_string(p.roles, ',')),
    '; '
  )
  INTO v_conflicting_policies
  FROM pg_policies p
  WHERE p.schemaname = 'storage'
    AND p.tablename = 'objects'
    AND p.policyname NOT IN (
      'Public read advertisement assets',
      'President upload advertisement assets',
      'President update advertisement assets',
      'President delete advertisement assets'
    )
    AND (
      COALESCE(p.qual, '') ~* '\madvertisement-images\M'
      OR COALESCE(p.with_check, '') ~* '\madvertisement-images\M'
      OR COALESCE(p.qual, '') ~* '\madvertisements\M'
      OR COALESCE(p.with_check, '') ~* '\madvertisements\M'
      OR (
        p.cmd IN ('ALL', 'INSERT', 'UPDATE', 'DELETE')
        AND COALESCE(p.qual, '') !~* '\mbucket_id\M'
        AND COALESCE(p.with_check, '') !~* '\mbucket_id\M'
      )
    );

  IF v_conflicting_policies IS NOT NULL THEN
    RAISE EXCEPTION
      'Conflicting storage.objects policy detected that could override advertisement bucket restrictions: %. Review and drop/scope it before applying this migration.',
      v_conflicting_policies;
  END IF;
END
$$;

DROP POLICY IF EXISTS "Public read advertisement assets" ON storage.objects;
DROP POLICY IF EXISTS "President upload advertisement assets" ON storage.objects;
DROP POLICY IF EXISTS "President update advertisement assets" ON storage.objects;
DROP POLICY IF EXISTS "President delete advertisement assets" ON storage.objects;

-- Read access for advertisement media folders only (does NOT call President helper).
-- Allows ad_images/ in advertisement-images (plus legacy ad_images/ in advertisements) and ad_videos/ in advertisements.
CREATE POLICY "Public read advertisement assets"
ON storage.objects
FOR SELECT
TO anon, authenticated
USING (
  (bucket_id = 'advertisement-images' AND (storage.foldername(name))[1] = 'ad_images')
  OR (bucket_id = 'advertisements' AND (storage.foldername(name))[1] IN ('ad_images', 'ad_videos'))
);

-- Upload restricted exclusively to authenticated active President with strict folder-to-bucket separation
CREATE POLICY "President upload advertisement assets"
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (
  public.is_advertisement_president()
  AND (
    (bucket_id = 'advertisement-images' AND (storage.foldername(name))[1] = 'ad_images')
    OR (bucket_id = 'advertisements' AND (storage.foldername(name))[1] = 'ad_videos')
  )
);

-- Replace/update restricted exclusively to authenticated active President
CREATE POLICY "President update advertisement assets"
ON storage.objects
FOR UPDATE
TO authenticated
USING (
  public.is_advertisement_president()
  AND (
    (bucket_id = 'advertisement-images' AND (storage.foldername(name))[1] = 'ad_images')
    OR (bucket_id = 'advertisements' AND (storage.foldername(name))[1] = 'ad_videos')
  )
)
WITH CHECK (
  public.is_advertisement_president()
  AND (
    (bucket_id = 'advertisement-images' AND (storage.foldername(name))[1] = 'ad_images')
    OR (bucket_id = 'advertisements' AND (storage.foldername(name))[1] = 'ad_videos')
  )
);

-- Delete restricted exclusively to authenticated active President across advertisement buckets
CREATE POLICY "President delete advertisement assets"
ON storage.objects
FOR DELETE
TO authenticated
USING (
  public.is_advertisement_president()
  AND bucket_id IN ('advertisement-images', 'advertisements')
);

-- ####################################################################
-- SECTION 4: PUBLIC.ADVERTISEMENTS TABLE, CONSTRAINTS, AUDIT TRIGGER & RLS
-- Stores authenticated President's actual UUID (created_by_user_id),
-- resolves creator display name from public.profiles (fallback: Huzaifa Nawabi),
-- and separates Public SELECT vs President SELECT policies cleanly.
-- ####################################################################

CREATE TABLE IF NOT EXISTS public.advertisements (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL CHECK (char_length(trim(title)) > 0),
  title_ur TEXT,
  description TEXT NOT NULL CHECK (char_length(trim(description)) > 0),
  description_ur TEXT,
  media_type TEXT NOT NULL DEFAULT 'image' CHECK (media_type IN ('image', 'video')),
  image_url TEXT NOT NULL DEFAULT '',
  image_storage_path TEXT,
  image_storage_type TEXT CHECK (image_storage_type IS NULL OR image_storage_type IN ('cloud', 'external_url', 'local_preview', 'storage_error_fallback')),
  image_format TEXT CHECK (image_format IS NULL OR image_format IN ('jpg', 'jpeg', 'png', 'webp', 'unknown')),
  image_file_name TEXT,
  video_url TEXT,
  video_loop BOOLEAN DEFAULT true,
  video_storage_path TEXT,
  video_storage_type TEXT CHECK (video_storage_type IS NULL OR video_storage_type IN ('cloud', 'external_url', 'local_preview', 'storage_error_fallback')),
  video_format TEXT CHECK (video_format IS NULL OR video_format IN ('mp4', 'webm', 'unknown')),
  destination_link TEXT NOT NULL CHECK (char_length(trim(destination_link)) > 0),
  destination_type TEXT NOT NULL DEFAULT 'in_app' CHECK (destination_type IN ('in_app', 'external')),
  cta_text TEXT,
  cta_text_ur TEXT,
  placement TEXT NOT NULL DEFAULT 'top_banner' CHECK (
    placement IN ('homepage_hero', 'top_banner', 'courses_section', 'classes_directory', 'notice_bar', 'all')
  ),
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  monthly_rotation_slot INTEGER CHECK (monthly_rotation_slot IS NULL OR monthly_rotation_slot IN (1, 2, 3)),
  scheduled_days INTEGER[] DEFAULT ARRAY[]::INTEGER[],
  scheduled_month INTEGER DEFAULT 0 CHECK (scheduled_month >= 0 AND scheduled_month <= 12),
  scheduled_year INTEGER DEFAULT 0 CHECK (scheduled_year >= 0),
  duration_seconds INTEGER DEFAULT 10 CHECK (duration_seconds > 0 AND duration_seconds <= 3600),
  display_frequency TEXT NOT NULL DEFAULT 'continuous' CHECK (
    display_frequency IN ('continuous', 'once_per_session', 'daily', 'interval')
  ),
  status TEXT NOT NULL DEFAULT 'active' CHECK (
    status IN ('active', 'upcoming', 'paused', 'scheduled', 'expired')
  ),
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at TIMESTAMPTZ,
  created_by_user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL DEFAULT auth.uid(),
  updated_by_user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_by TEXT,
  impression_count BIGINT NOT NULL DEFAULT 0 CHECK (impression_count >= 0),
  click_count BIGINT NOT NULL DEFAULT 0 CHECK (click_count >= 0),
  CONSTRAINT chk_advertisements_date_order CHECK (start_date <= end_date),
  CONSTRAINT chk_advertisements_media_source CHECK (
    (media_type = 'image' AND char_length(trim(image_url)) > 0)
    OR (media_type = 'video' AND char_length(trim(COALESCE(video_url, ''))) > 0)
  )
);

-- Indexes for active schedule filtering, rotation lookups, and creator audit FK
CREATE INDEX IF NOT EXISTS idx_advertisements_active_window
  ON public.advertisements(status, start_date, end_date, placement);
CREATE INDEX IF NOT EXISTS idx_advertisements_rotation
  ON public.advertisements(scheduled_year, scheduled_month, monthly_rotation_slot);
CREATE INDEX IF NOT EXISTS idx_advertisements_created_by_user
  ON public.advertisements(created_by_user_id);

-- Server-authoritative audit & counter-protection trigger
CREATE OR REPLACE FUNCTION public.set_advertisement_audit_fields()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, auth
AS $$
DECLARE
  v_uid UUID;
  v_profile_name TEXT;
BEGIN
  v_uid := auth.uid();

  IF TG_OP = 'INSERT' THEN
    NEW.created_at := COALESCE(NEW.created_at, timezone('utc'::text, now()));
    NEW.created_by_user_id := COALESCE(v_uid, NEW.created_by_user_id);

    IF NEW.created_by_user_id IS NOT NULL THEN
      SELECT NULLIF(trim(p.full_name), '')
      INTO v_profile_name
      FROM public.profiles p
      WHERE p.id = NEW.created_by_user_id;
    END IF;

    NEW.created_by := COALESCE(
      v_profile_name,
      NULLIF(trim(NEW.created_by), ''),
      'Huzaifa Nawabi (President)'
    );

    -- Prevent seeding arbitrary analytics counters on insert
    NEW.impression_count := 0;
    NEW.click_count := 0;
    RETURN NEW;
  END IF;

  IF TG_OP = 'UPDATE' THEN
    -- Preserve immutable creation audit history
    NEW.created_at := OLD.created_at;
    NEW.created_by_user_id := OLD.created_by_user_id;
    NEW.created_by := OLD.created_by;

    -- Internal SECURITY DEFINER analytics RPCs only increment counters;
    -- preserve editorial audit columns (updated_at / updated_by_user_id) untouched.
    IF current_setting('app.allow_analytics_counter_update', true) = 'on' THEN
      NEW.updated_at := OLD.updated_at;
      NEW.updated_by_user_id := OLD.updated_by_user_id;
      RETURN NEW;
    END IF;

    -- Normal President update: record editor audit trail and lock counters against tampering
    NEW.updated_at := timezone('utc'::text, now());
    NEW.updated_by_user_id := COALESCE(v_uid, OLD.updated_by_user_id);
    NEW.impression_count := OLD.impression_count;
    NEW.click_count := OLD.click_count;

    RETURN NEW;
  END IF;

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.set_advertisement_audit_fields() FROM PUBLIC;

DROP TRIGGER IF EXISTS trg_advertisements_audit_fields ON public.advertisements;
CREATE TRIGGER trg_advertisements_audit_fields
  BEFORE INSERT OR UPDATE ON public.advertisements
  FOR EACH ROW
  EXECUTE FUNCTION public.set_advertisement_audit_fields();

-- Explicit table permissions & Row Level Security
REVOKE ALL ON TABLE public.advertisements FROM PUBLIC;
GRANT SELECT ON TABLE public.advertisements TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON TABLE public.advertisements TO authenticated;

ALTER TABLE public.advertisements ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public read scheduled advertisements" ON public.advertisements;
DROP POLICY IF EXISTS "Public read active advertisements" ON public.advertisements;
DROP POLICY IF EXISTS "President read all advertisements" ON public.advertisements;
DROP POLICY IF EXISTS "President manage advertisements" ON public.advertisements;
DROP POLICY IF EXISTS "President insert advertisements" ON public.advertisements;
DROP POLICY IF EXISTS "President update advertisements" ON public.advertisements;
DROP POLICY IF EXISTS "President delete advertisements" ON public.advertisements;

-- 4.1 Public Read Policy (anon & authenticated):
-- Does NOT invoke public.is_advertisement_president(), guaranteeing unauthenticated
-- visitors never trigger 42501 function permission errors.
-- Exposes ONLY active ads within their valid Asia/Kolkata date range.
CREATE POLICY "Public read active advertisements"
ON public.advertisements
FOR SELECT
TO anon, authenticated
USING (
  status = 'active'
  AND (timezone('Asia/Kolkata', now()))::date BETWEEN start_date AND end_date
);

-- 4.2 President Read Policy (authenticated only):
-- Allows active President to view all records (active, upcoming, paused, scheduled, expired).
CREATE POLICY "President read all advertisements"
ON public.advertisements
FOR SELECT
TO authenticated
USING (public.is_advertisement_president());

-- 4.3 Explicit President-only write policies
CREATE POLICY "President insert advertisements"
ON public.advertisements
FOR INSERT
TO authenticated
WITH CHECK (public.is_advertisement_president());

CREATE POLICY "President update advertisements"
ON public.advertisements
FOR UPDATE
TO authenticated
USING (public.is_advertisement_president())
WITH CHECK (public.is_advertisement_president());

CREATE POLICY "President delete advertisements"
ON public.advertisements
FOR DELETE
TO authenticated
USING (public.is_advertisement_president());

-- ####################################################################
-- SECTION 5: SHARED-WI-FI-SAFE & ANTI-ABUSE ANALYTICS RPCS
-- Design balances two requirements:
--   1. Never suppress legitimate multiple students/staff sharing the same
--      school, campus, or office NAT IP address.
--   2. Prevent single-viewer reload spam and automated bot flooding.
--
-- Protection layers:
--   * Active window gate: rejects invalid, paused, upcoming, or expired ads.
--   * Per-viewer cooldown (viewer_hash): 1 impression / 30 min & 1 click / 15 min
--     per browser session/device per ad.
--   * Authenticated users (auth.uid() IS NOT NULL): personal hourly cap
--     (4 impressions/hr, 3 clicks/hr per user ID) unaffected by shared Wi-Fi.
--   * Shared institutional/school Wi-Fi IP (auth.uid() IS NULL):
--     - High hourly NAT ceiling: 120 impressions/hr & 40 clicks/hr per IP per ad.
--     - Short-burst anti-bot guard: max 15 impressions/min & 8 clicks/min per IP per ad.
-- ####################################################################

CREATE TABLE IF NOT EXISTS public.advertisement_analytics_throttle (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  ad_id TEXT NOT NULL REFERENCES public.advertisements(id) ON DELETE CASCADE,
  event_type TEXT NOT NULL CHECK (event_type IN ('impression', 'click')),
  viewer_hash TEXT NOT NULL,
  source_hash TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_ad_throttle_viewer
  ON public.advertisement_analytics_throttle(ad_id, event_type, viewer_hash, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_ad_throttle_source
  ON public.advertisement_analytics_throttle(ad_id, event_type, source_hash, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_ad_throttle_created_at
  ON public.advertisement_analytics_throttle(created_at);

-- Lock down throttle table completely from direct API access
ALTER TABLE public.advertisement_analytics_throttle ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.advertisement_analytics_throttle FROM PUBLIC, anon, authenticated;

-- Internal shared helper for rate-limited analytics recording
CREATE OR REPLACE FUNCTION public._record_advertisement_metric(
  p_ad_id TEXT,
  p_event_type TEXT,
  p_visitor_key TEXT DEFAULT NULL
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, auth
AS $$
DECLARE
  v_today_ist DATE;
  v_uid UUID;
  v_headers JSONB := '{}'::jsonb;
  v_client_ip TEXT := '';
  v_user_agent TEXT := '';
  v_visitor_token TEXT := '';
  v_source_id TEXT;
  v_source_hash TEXT;
  v_viewer_hash TEXT;
  v_cooldown INTERVAL;
  v_hourly_cap INTEGER;
  v_minute_burst_cap INTEGER;
  v_recent_viewer_exists BOOLEAN := false;
  v_hourly_source_count INTEGER := 0;
  v_minute_source_count INTEGER := 0;
BEGIN
  IF p_ad_id IS NULL OR char_length(trim(p_ad_id)) = 0 THEN
    RETURN false;
  END IF;

  IF p_event_type NOT IN ('impression', 'click') THEN
    RETURN false;
  END IF;

  v_today_ist := (timezone('Asia/Kolkata', now()))::date;

  -- Only record analytics for ads currently active and within their scheduled display window
  IF NOT EXISTS (
    SELECT 1
    FROM public.advertisements a
    WHERE a.id = p_ad_id
      AND a.status = 'active'
      AND v_today_ist BETWEEN a.start_date AND a.end_date
  ) THEN
    RETURN false;
  END IF;

  -- Safely parse PostgREST request headers when available
  BEGIN
    v_headers := COALESCE(NULLIF(current_setting('request.headers', true), '')::jsonb, '{}'::jsonb);
  EXCEPTION WHEN OTHERS THEN
    v_headers := '{}'::jsonb;
  END;

  v_uid := auth.uid();
  v_client_ip := COALESCE(
    NULLIF(trim(split_part(COALESCE(v_headers->>'cf-connecting-ip', v_headers->>'x-forwarded-for', v_headers->>'x-real-ip', ''), ',', 1)), ''),
    ''
  );
  v_user_agent := COALESCE(left(trim(v_headers->>'user-agent'), 120), '');
  v_visitor_token := COALESCE(
    NULLIF(left(trim(p_visitor_key), 120), ''),
    NULLIF(v_user_agent, ''),
    'default'
  );

  v_source_id := COALESCE(v_uid::text, NULLIF(v_client_ip, ''), 'unknown');
  v_source_hash := md5(v_source_id);
  v_viewer_hash := md5(v_source_id || '|' || v_visitor_token);

  -- Serialize concurrent calls from the same source for this ad & event
  PERFORM pg_advisory_xact_lock(hashtext(p_ad_id || ':' || p_event_type || ':' || v_source_hash));

  -- Periodic bounded cleanup of stale throttle rows (> 24h old)
  IF random() < 0.05 THEN
    DELETE FROM public.advertisement_analytics_throttle
    WHERE id IN (
      SELECT t.id
      FROM public.advertisement_analytics_throttle t
      WHERE t.created_at < now() - interval '24 hours'
      LIMIT 500
    );
  END IF;

  IF p_event_type = 'impression' THEN
    v_cooldown := interval '30 minutes';
  ELSE
    v_cooldown := interval '15 minutes';
  END IF;

  -- 1. Per-viewer deduplication window (stops page reload / repeated click spam)
  SELECT EXISTS (
    SELECT 1
    FROM public.advertisement_analytics_throttle t
    WHERE t.ad_id = p_ad_id
      AND t.event_type = p_event_type
      AND t.viewer_hash = v_viewer_hash
      AND t.created_at > now() - v_cooldown
  ) INTO v_recent_viewer_exists;

  IF v_recent_viewer_exists THEN
    RETURN false;
  END IF;

  -- 2. Source-level anti-abuse rate limits:
  --    Authenticated users get tight personal limits (unaffected by school Wi-Fi NAT).
  --    Anonymous shared-IP sources get generous hourly NAT headroom + short-burst protection.
  IF v_uid IS NOT NULL THEN
    v_hourly_cap := CASE WHEN p_event_type = 'impression' THEN 4 ELSE 3 END;

    SELECT count(*)
    INTO v_hourly_source_count
    FROM public.advertisement_analytics_throttle t
    WHERE t.ad_id = p_ad_id
      AND t.event_type = p_event_type
      AND t.source_hash = v_source_hash
      AND t.created_at > now() - interval '1 hour';

    IF v_hourly_source_count >= v_hourly_cap THEN
      RETURN false;
    END IF;
  ELSIF v_client_ip <> '' THEN
    v_hourly_cap := CASE WHEN p_event_type = 'impression' THEN 120 ELSE 40 END;
    v_minute_burst_cap := CASE WHEN p_event_type = 'impression' THEN 15 ELSE 8 END;

    SELECT count(*)
    INTO v_minute_source_count
    FROM public.advertisement_analytics_throttle t
    WHERE t.ad_id = p_ad_id
      AND t.event_type = p_event_type
      AND t.source_hash = v_source_hash
      AND t.created_at > now() - interval '1 minute';

    IF v_minute_source_count >= v_minute_burst_cap THEN
      RETURN false;
    END IF;

    SELECT count(*)
    INTO v_hourly_source_count
    FROM public.advertisement_analytics_throttle t
    WHERE t.ad_id = p_ad_id
      AND t.event_type = p_event_type
      AND t.source_hash = v_source_hash
      AND t.created_at > now() - interval '1 hour';

    IF v_hourly_source_count >= v_hourly_cap THEN
      RETURN false;
    END IF;
  ELSE
    -- Fallback burst guard when neither auth.uid() nor proxy IP header is present
    v_minute_burst_cap := CASE WHEN p_event_type = 'impression' THEN 20 ELSE 10 END;

    SELECT count(*)
    INTO v_minute_source_count
    FROM public.advertisement_analytics_throttle t
    WHERE t.ad_id = p_ad_id
      AND t.event_type = p_event_type
      AND t.source_hash = v_source_hash
      AND t.created_at > now() - interval '1 minute';

    IF v_minute_source_count >= v_minute_burst_cap THEN
      RETURN false;
    END IF;
  END IF;

  INSERT INTO public.advertisement_analytics_throttle (ad_id, event_type, viewer_hash, source_hash)
  VALUES (p_ad_id, p_event_type, v_viewer_hash, v_source_hash);

  -- Authorize counter update solely inside this transaction
  PERFORM set_config('app.allow_analytics_counter_update', 'on', true);

  IF p_event_type = 'impression' THEN
    UPDATE public.advertisements
    SET impression_count = impression_count + 1
    WHERE id = p_ad_id;
  ELSE
    UPDATE public.advertisements
    SET click_count = click_count + 1
    WHERE id = p_ad_id;
  END IF;

  PERFORM set_config('app.allow_analytics_counter_update', 'off', true);

  RETURN true;
END;
$$;

REVOKE ALL ON FUNCTION public._record_advertisement_metric(TEXT, TEXT, TEXT) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.increment_ad_impression(
  p_ad_id TEXT,
  p_visitor_key TEXT DEFAULT NULL
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
BEGIN
  RETURN public._record_advertisement_metric(p_ad_id, 'impression', p_visitor_key);
END;
$$;

CREATE OR REPLACE FUNCTION public.increment_ad_click(
  p_ad_id TEXT,
  p_visitor_key TEXT DEFAULT NULL
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
BEGIN
  RETURN public._record_advertisement_metric(p_ad_id, 'click', p_visitor_key);
END;
$$;

REVOKE ALL ON FUNCTION public.increment_ad_impression(TEXT, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.increment_ad_impression(TEXT, TEXT) TO anon, authenticated;

REVOKE ALL ON FUNCTION public.increment_ad_click(TEXT, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.increment_ad_click(TEXT, TEXT) TO anon, authenticated;
