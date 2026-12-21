-- ====================================================================
-- JAMIA HASSAN BIN SABIT
-- ZAKAT FUNDS TABLE — LIVE-ALIGNED
-- Run as `postgres` in Supabase SQL Editor. Safe to re-run.
-- Creates public.zakat_funds, enables RLS, and adds three fund rows with
-- zero balances/targets. Set real amounts later; no demo numbers.
-- ====================================================================

DO $$
BEGIN
  IF to_regprocedure('public.get_auth_role()') IS NULL THEN
    RAISE EXCEPTION 'Pre-flight failed: public.get_auth_role() is missing.';
  END IF;
END
$$;

CREATE TABLE IF NOT EXISTS public.zakat_funds (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  title_ur TEXT NOT NULL,
  title_hi TEXT,
  category TEXT NOT NULL CHECK (category IN ('talib_ilm', 'kutub', 'taam', 'general')),
  balance NUMERIC NOT NULL DEFAULT 0,
  target_amount NUMERIC NOT NULL DEFAULT 0,
  description TEXT,
  description_ur TEXT,
  description_hi TEXT
);

ALTER TABLE public.zakat_funds ADD COLUMN IF NOT EXISTS title_hi TEXT;
ALTER TABLE public.zakat_funds ADD COLUMN IF NOT EXISTS description_hi TEXT;

INSERT INTO public.zakat_funds
  (id, title, title_ur, title_hi, category, balance, target_amount, description, description_ur, description_hi)
VALUES
  ('zk-students', 'Deserving Students Education Fund', 'مستحق طلبہ کی کفالت فنڈ', 'ज़रूरतमंद छात्र शिक्षा कोष', 'talib_ilm', 0, 0,
   'Direct support for deserving students covering textbooks, tuition, and living costs.',
   'قرآن و علومِ اسلامیہ کے مستحق طلبہ و طالبات کے تعلیمی اخراجات اور کتب کی کفالت۔',
   'क़ुरआन व इस्लामी उलूम के ज़रूरतमंद छात्र-छात्राओं की पुस्तकों, ट्यूशन और आवास का सीधा सहयोग।'),
  ('zk-books', 'Books & Educational Resources Fund', 'مکتبہ کتب و نصاب فنڈ', 'पुस्तक एवं शैक्षणिक संसाधन कोष', 'kutub', 0, 0,
   'Provision of textbooks and reference works for registered students.',
   'طلبہ اور طالبات کے لیے نصابی و دینی کتب کی فراہمی۔',
   'पंजीकृत छात्र-छात्राओं के लिए पाठ्यक्रम और संदर्भ पुस्तकों की व्यवस्था।'),
  ('zk-imdad-emergency', 'Welfare & Emergency Relief Fund', 'امدادِ مساکین و رفاہی فنڈ', 'कल्याण एवं आपातकालीन राहत कोष', 'general', 0, 0,
   'Emergency assistance for deserving families and medical relief.',
   'مستحق و نادار خاندانوں کے لیے شرعی قواعد کے مطابق امداد۔',
   'ज़रूरतमंद परिवारों के लिए शरई नियमों के अनुसार आपातकालीन एवं चिकित्सा सहायता।')
ON CONFLICT (id) DO NOTHING;

ALTER TABLE public.zakat_funds ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "zakat_funds_authenticated_read" ON public.zakat_funds;
CREATE POLICY "zakat_funds_authenticated_read"
  ON public.zakat_funds FOR SELECT
  TO authenticated
  USING (public.get_auth_role() IS NOT NULL);

DROP POLICY IF EXISTS "zakat_funds_president_manage" ON public.zakat_funds;
CREATE POLICY "zakat_funds_president_manage"
  ON public.zakat_funds FOR ALL
  TO authenticated
  USING (public.get_auth_role() = 'president')
  WITH CHECK (public.get_auth_role() = 'president');

GRANT SELECT ON public.zakat_funds TO authenticated;

SELECT id, title, balance, target_amount FROM public.zakat_funds ORDER BY id;
