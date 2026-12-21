-- ====================================================================
-- JAMIA HASSAN BIN SABIT
-- TEST ACCOUNTS + RECORD LINKS — LIVE-ALIGNED (STEP 2)
-- Run AFTER step 1 has committed (new enum values required).
-- Creates 6 confirmed email/password auth accounts (password 12345678):
--   nazim, accountant, teacher, student, alima, parent
-- Links them to live records for dashboard verification.
-- Safe to re-run (idempotent by email / fixed IDs).
-- No records deleted. Official 8 programs untouched.
-- ====================================================================

DO $$
BEGIN
  IF to_regclass('public.student_guardians') IS NULL THEN
    RAISE EXCEPTION 'Pre-flight failed: run 20261221_test_accounts_prep_live_aligned.sql first.';
  END IF;
  IF (
    SELECT count(*) FROM pg_enum e
    JOIN pg_type t ON t.oid = e.enumtypid
    WHERE t.typname = 'app_role'
      AND e.enumlabel IN ('nazim_e_taleemaat', 'alima', 'parent')
  ) < 3 THEN
    RAISE EXCEPTION 'Pre-flight failed: required app_role enum values are missing. Run step 1 first.';
  END IF;
END
$$;

DO $$
DECLARE
  rec RECORD;
  v_uid UUID;
  v_identity JSONB;
  v_has_provider_id BOOLEAN;
BEGIN
  SELECT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'auth' AND table_name = 'identities' AND column_name = 'provider_id'
  ) INTO v_has_provider_id;

  FOR rec IN
    SELECT * FROM (VALUES
      ('11111111-1111-4111-8111-111111111111'::uuid, 'nawabihuzaifa+jhbs.nazim@gmail.com',     'Test Nazim-e-Taleemaat', 'nazim_e_taleemaat'),
      ('22222222-2222-4222-8222-222222222222'::uuid, 'nawabihuzaifa+jhbs.accountant@gmail.com', 'Test Accountant',        'accountant'),
      ('33333333-3333-4333-8333-333333333333'::uuid, 'nawabihuzaifa+jhbs.teacher@gmail.com',    'Hafiz & Qari Saeed Anwar', 'teacher'),
      ('44444444-4444-4444-8444-444444444444'::uuid, 'nawabihuzaifa+jhbs.student@gmail.com',    'Muhammad Zaid',          'student'),
      ('55555555-5555-4555-8555-555555555555'::uuid, 'nawabihuzaifa+jhbs.alima@gmail.com',      'Fatima Zohra',           'alima'),
      ('66666666-6666-4666-8666-666666666666'::uuid, 'nawabihuzaifa+jhbs.parent@gmail.com',     'Test Parent — Muhammad Zaid', 'parent')
    ) AS t(uid, email, full_name, target_role)
  LOOP
    v_uid := NULL;
    SELECT id INTO v_uid FROM auth.users WHERE lower(email) = lower(rec.email) LIMIT 1;

    IF v_uid IS NULL THEN
      v_uid := rec.uid;
      INSERT INTO auth.users (
        instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
        raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
        confirmation_token, email_change, email_change_token_new, recovery_token
      ) VALUES (
        '00000000-0000-0000-0000-000000000000',
        v_uid,
        'authenticated',
        'authenticated',
        rec.email,
        crypt('12345678', gen_salt('bf')),
        timezone('utc'::text, now()),
        jsonb_build_object('provider', 'email', 'providers', jsonb_build_array('email')),
        jsonb_build_object('full_name', rec.full_name, 'role', rec.target_role),
        timezone('utc'::text, now()),
        timezone('utc'::text, now()),
        '', '', '', ''
      );
    ELSE
      UPDATE auth.users
      SET encrypted_password = crypt('12345678', gen_salt('bf')),
          email_confirmed_at = COALESCE(email_confirmed_at, timezone('utc'::text, now())),
          raw_user_meta_data = COALESCE(raw_user_meta_data, '{}'::jsonb)
            || jsonb_build_object('full_name', rec.full_name, 'role', rec.target_role),
          updated_at = timezone('utc'::text, now())
      WHERE id = v_uid;
    END IF;

    v_identity := jsonb_build_object(
      'sub', v_uid::text,
      'email', rec.email,
      'email_verified', true
    );

    IF NOT EXISTS (
      SELECT 1 FROM auth.identities WHERE user_id = v_uid AND provider = 'email'
    ) THEN
      IF v_has_provider_id THEN
        EXECUTE 'INSERT INTO auth.identities (id, provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
                 VALUES (gen_random_uuid(), $1, $2, $3::jsonb, ''email'', now(), now(), now())'
        USING v_uid::text, v_uid, v_identity::text;
      ELSE
        EXECUTE 'INSERT INTO auth.identities (id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
                 VALUES (gen_random_uuid(), $1, $2::jsonb, ''email'', now(), now(), now())'
        USING v_uid, v_identity::text;
      END IF;
    END IF;

    INSERT INTO public.profiles (id, full_name, role, is_active)
    VALUES (v_uid, rec.full_name, rec.target_role::public.app_role, true)
    ON CONFLICT (id) DO UPDATE
    SET full_name = EXCLUDED.full_name,
        role = EXCLUDED.role,
        is_active = true,
        updated_at = timezone('utc'::text, now());
  END LOOP;
END
$$;

-- Link Teacher test account -> existing teacher record (Hafiz & Qari Saeed Anwar)
UPDATE public.teachers
SET profile_id = '33333333-3333-4333-8333-333333333333'::uuid,
    updated_at = timezone('utc'::text, now())
WHERE id = '905acf7d-a817-50f8-908e-0475d24c82ef';

-- Link Nazim test account -> existing Nazim-e-Taleemat faculty record
UPDATE public.teachers
SET profile_id = '11111111-1111-4111-8111-111111111111'::uuid,
    updated_at = timezone('utc'::text, now())
WHERE id = '814830a2-c3ff-5c6a-b1ba-94e3cef95598';

-- Link Student test account -> existing student Muhammad Zaid
UPDATE public.students
SET profile_id = '44444444-4444-4444-8444-444444444444'::uuid,
    updated_at = timezone('utc'::text, now())
WHERE id = '4a0e958a-aa6c-58a1-bc59-ba2cdac53d03';

-- Link Alima test account -> existing Alima student Fatima Zohra
UPDATE public.students
SET profile_id = '55555555-5555-4555-8555-555555555555'::uuid,
    updated_at = timezone('utc'::text, now())
WHERE id = '229d6136-e5b2-5097-88dc-0181bbe70455';

-- Link Parent test account -> Muhammad Zaid via verified guardian record
INSERT INTO public.student_guardians (
  id, student_id, user_profile_id, guardian_name, guardian_phone,
  guardian_email, guardian_relation, is_verified
) VALUES (
  'grd-test-zaid-parent',
  '4a0e958a-aa6c-58a1-bc59-ba2cdac53d03'::uuid,
  '66666666-6666-4666-8666-666666666666'::uuid,
  'Test Parent — Muhammad Zaid',
  '9891842919',
  'nawabihuzaifa+jhbs.parent@gmail.com',
  'Father',
  true
)
ON CONFLICT (id) DO UPDATE
SET student_id = EXCLUDED.student_id,
    user_profile_id = EXCLUDED.user_profile_id,
    guardian_name = EXCLUDED.guardian_name,
    guardian_phone = EXCLUDED.guardian_phone,
    guardian_email = EXCLUDED.guardian_email,
    guardian_relation = EXCLUDED.guardian_relation,
    is_verified = EXCLUDED.is_verified,
    updated_at = timezone('utc'::text, now());

-- Post-run verification (read-only)
SELECT u.email, p.role::text AS role, p.full_name, p.is_active
FROM auth.users u
JOIN public.profiles p ON p.id = u.id
WHERE lower(u.email) LIKE 'nawabihuzaifa+jhbs.%@gmail.com'
ORDER BY u.email;

SELECT s.id, s.name, s.profile_id, p.role::text AS profile_role
FROM public.students s
LEFT JOIN public.profiles p ON p.id = s.profile_id
WHERE s.profile_id IS NOT NULL
ORDER BY s.id;

SELECT t.id, t.employee_code, t.name, t.profile_id, p.role::text AS profile_role
FROM public.teachers t
LEFT JOIN public.profiles p ON p.id = t.profile_id
WHERE t.profile_id IS NOT NULL
ORDER BY t.employee_code;

SELECT id, student_id, guardian_name, user_profile_id, is_verified
FROM public.student_guardians
ORDER BY id;
