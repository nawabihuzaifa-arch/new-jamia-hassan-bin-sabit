-- ====================================================================
-- JAMIA HASSAN BIN SABIT
-- ZAKAT / IMDAD POLICIES — LIVE-ALIGNED MIGRATION
-- File: supabase/migrations/20261219_zakat_imdad_policies_live_aligned.sql
-- Depends on: public.profiles, public.has_active_role(text[])
-- Safety: creates one table, seeds one default row, adds policies.
-- Run as `postgres` in Supabase SQL Editor.
-- ====================================================================

DO $$
BEGIN
  IF to_regclass('public.profiles') IS NULL THEN
    RAISE EXCEPTION 'Pre-flight failed: public.profiles is missing.';
  END IF;
  IF to_regprocedure('public.has_active_role(text[])') IS NULL THEN
    RAISE EXCEPTION 'Pre-flight failed: public.has_active_role(text[]) is missing.';
  END IF;
END
$$;

CREATE TABLE IF NOT EXISTS public.zakat_imdad_policies (
  id TEXT PRIMARY KEY DEFAULT 'policy-zakat-imdad-default',
  require_president_final_approval BOOLEAN NOT NULL DEFAULT true,
  allow_accountant_application_registration BOOLEAN NOT NULL DEFAULT true,
  allow_accountant_disbursement_after_approval BOOLEAN NOT NULL DEFAULT true,
  require_supporting_document BOOLEAN NOT NULL DEFAULT true,
  max_single_disbursement_inr NUMERIC(12,2) NOT NULL DEFAULT 50000 CHECK (max_single_disbursement_inr > 0),
  strict_shariah_segregation BOOLEAN NOT NULL DEFAULT true,
  active_categories TEXT[] NOT NULL DEFAULT ARRAY['student_scholarship', 'monthly_ration', 'medical_aid', 'widow_support'],
  zakat_eligibility_rules_en TEXT NOT NULL DEFAULT '',
  zakat_eligibility_rules_hi TEXT NOT NULL DEFAULT '',
  zakat_eligibility_rules_ur TEXT NOT NULL DEFAULT '',
  imdad_eligibility_rules_en TEXT NOT NULL DEFAULT '',
  imdad_eligibility_rules_hi TEXT NOT NULL DEFAULT '',
  imdad_eligibility_rules_ur TEXT NOT NULL DEFAULT '',
  updated_by TEXT NOT NULL DEFAULT 'Qari Muhammad Huzaifa Nawabi (President)',
  updated_by_user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

INSERT INTO public.zakat_imdad_policies (
  id,
  zakat_eligibility_rules_en,
  zakat_eligibility_rules_hi,
  zakat_eligibility_rules_ur,
  imdad_eligibility_rules_en,
  imdad_eligibility_rules_hi,
  imdad_eligibility_rules_ur
)
VALUES (
  'policy-zakat-imdad-default',
  'Zakat funds are strictly reserved for verified Shariah-eligible (Masarif-e-Zakat) needy students, orphan scholars, and deserving families upon written documentation and President approval.',
  'ज़कात की राशि केवल सत्यापित शरीअत-पात्र (मसारिफ़-ए-ज़कात) ज़रूरतमंद छात्रों, यतीम विद्यार्थियों और हकदार परिवारों के लिए लिखित दस्तावेज़ व अध्यक्ष की स्वीकृति के बाद ही वितरित की जाएगी।',
  'زکوٰۃ کی رقم صرف مستند شرعی مصارف (مستحق طلبہ، یتیم بچے اور نادار خاندان) کے لیے تحریری تصدیق اور صدرِ محترم کی حتمی منظوری کے بعد ہی خرچ کی جائے گی۔',
  'General Imdad and Sadqaat support hostel ration, medical emergencies, widow support, and library resources after intake verification and President approval.',
  'सामान्य इमदाद व सदक़ात का उपयोग दस्तावेज़ी सत्यापन और अध्यक्ष की स्वीकृति के पश्चात छात्रावास राशन, चिकित्सा सहायता, विधवा सहायता और पुस्तकालय आवश्यकताओं के लिए किया जाता है।',
  'عمومی امداد اور صدقات کی رقم دستاویزی تصدیق اور صدرِ محترم کی منظوری کے بعد مطبخ راشن، طبی امداد، بیوہ کفالت اور تعلیمی ضروریات پر خرچ کی جاتی ہے۔'
)
ON CONFLICT (id) DO NOTHING;

REVOKE ALL ON TABLE public.zakat_imdad_policies FROM PUBLIC;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.zakat_imdad_policies TO authenticated;
GRANT SELECT ON TABLE public.zakat_imdad_policies TO anon;

ALTER TABLE public.zakat_imdad_policies ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "zakat_policies_public_read" ON public.zakat_imdad_policies;
DROP POLICY IF EXISTS "zakat_policies_president_insert" ON public.zakat_imdad_policies;
DROP POLICY IF EXISTS "zakat_policies_president_update" ON public.zakat_imdad_policies;
DROP POLICY IF EXISTS "zakat_policies_president_delete" ON public.zakat_imdad_policies;

CREATE POLICY "zakat_policies_public_read"
  ON public.zakat_imdad_policies FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY "zakat_policies_president_insert"
  ON public.zakat_imdad_policies FOR INSERT
  TO authenticated
  WITH CHECK (public.has_active_role(ARRAY['president']));

CREATE POLICY "zakat_policies_president_update"
  ON public.zakat_imdad_policies FOR UPDATE
  TO authenticated
  USING (public.has_active_role(ARRAY['president']))
  WITH CHECK (public.has_active_role(ARRAY['president']));

CREATE POLICY "zakat_policies_president_delete"
  ON public.zakat_imdad_policies FOR DELETE
  TO authenticated
  USING (public.has_active_role(ARRAY['president']));

-- Post-run verification
SELECT to_regclass('public.zakat_imdad_policies') AS policies_table,
       (SELECT count(*) FROM public.zakat_imdad_policies) AS row_count,
       (SELECT count(*) FROM pg_policies WHERE schemaname = 'public' AND tablename = 'zakat_imdad_policies') AS policy_count;
