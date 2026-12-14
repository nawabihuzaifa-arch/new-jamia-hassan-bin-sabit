-- ====================================================================
-- JAMIA HASSAN BIN SABIT (جامعہ حسّان بن ثابتؓ)
-- PROPOSED ADVERTISEMENTS SCHEMA MIGRATION (REVIEW ONLY - DO NOT RUN DIRECTLY)
-- Phase 4: Official Advertisement Management (اشتہارات کا انتظام)
-- ====================================================================

-- 1. Create advertisements table under Presidential governance
CREATE TABLE IF NOT EXISTS public.advertisements (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title TEXT NOT NULL,
    title_ur TEXT,
    description TEXT NOT NULL,
    description_ur TEXT,
    image_url TEXT NOT NULL,
    destination_link TEXT NOT NULL,
    destination_type TEXT NOT NULL DEFAULT 'in_app' CHECK (destination_type IN ('in_app', 'external')),
    placement TEXT NOT NULL DEFAULT 'top_banner' CHECK (placement IN ('homepage_hero', 'top_banner', 'courses_section', 'classes_directory', 'notice_bar', 'all')),
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    scheduled_days INTEGER[] DEFAULT ARRAY[]::INTEGER[],
    scheduled_month INTEGER DEFAULT 0 CHECK (scheduled_month >= 0 AND scheduled_month <= 12),
    scheduled_year INTEGER DEFAULT 0,
    duration_seconds INTEGER DEFAULT 10,
    display_frequency TEXT NOT NULL DEFAULT 'continuous' CHECK (display_frequency IN ('continuous', 'once_per_session', 'daily', 'interval')),
    status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'paused', 'expired', 'scheduled')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ,
    created_by TEXT DEFAULT 'Hazrat Maulana Dr. Saeed Ahmad (President)',
    impression_count BIGINT DEFAULT 0,
    click_count BIGINT DEFAULT 0
);

-- 2. Indexes for efficient lookup
CREATE INDEX IF NOT EXISTS idx_advertisements_status_placement ON public.advertisements(status, placement);
CREATE INDEX IF NOT EXISTS idx_advertisements_dates ON public.advertisements(start_date, end_date);

-- 3. Row Level Security: Public can read active advertisements; only President can insert/update/delete
ALTER TABLE public.advertisements ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public read active advertisements"
    ON public.advertisements FOR SELECT
    USING (status = 'active');

CREATE POLICY "President manage advertisements"
    ON public.advertisements FOR ALL
    USING (
        EXISTS (
            SELECT 1 FROM public.user_profiles
            WHERE user_profiles.id = auth.uid()
            AND user_profiles.role = 'president'
        )
    );
