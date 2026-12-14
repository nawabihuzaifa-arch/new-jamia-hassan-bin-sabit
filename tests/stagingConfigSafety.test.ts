// Tests for Staging Isolation, Zero Hardcoded Production Fallback & Multi-Env Config Safety
import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';

async function runTests() {
  console.log('--- RUNNING STAGING SAFETY & ENVIRONMENT ISOLATION TESTS ---');

  // Ensure clean env before importing supabaseClient so we test missing-env behavior
  delete process.env.VITE_APP_ENV;
  delete process.env.VITE_SUPABASE_URL;
  delete process.env.VITE_SUPABASE_PUBLISHABLE_KEY;
  delete process.env.VITE_SUPABASE_ANON_KEY;
  delete process.env.VITE_STAGING_SUPABASE_URL;
  delete process.env.VITE_STAGING_SUPABASE_PUBLISHABLE_KEY;
  delete process.env.VITE_PRODUCTION_SUPABASE_URL;

  const {
    resolveSupabaseEnvironmentConfig,
    supabase,
    supabaseInitError,
    isSupabaseConfigured,
    getSupabaseConfigInfo
  } = await import('../src/services/supabaseClient');

  // 1. Default unconfigured runtime must NOT fall back to any Production URL
  assert.strictEqual(supabase, null, 'Client must be null when env vars are missing');
  assert.strictEqual(isSupabaseConfigured(), false, 'isSupabaseConfigured must be false without env vars');
  assert.ok(supabaseInitError, 'supabaseInitError must explain missing configuration');
  const info = getSupabaseConfigInfo();
  assert.strictEqual(info.url, '', 'Config URL must be empty when unconfigured');
  assert.strictEqual(info.hasKey, false, 'hasKey must be false when unconfigured');
  console.log('  ✓ Unconfigured runtime does not fall back to Production');

  // 2. Staging mode without credentials refuses to initialize
  const missingStaging = resolveSupabaseEnvironmentConfig({
    MODE: 'staging',
    VITE_APP_ENV: 'staging'
  });
  assert.strictEqual(missingStaging.environment, 'staging');
  assert.strictEqual(missingStaging.isConfigured, false);
  assert.strictEqual(missingStaging.url, '');
  assert.ok(missingStaging.error?.toLowerCase().includes('staging'));
  console.log('  ✓ Missing staging credentials refused cleanly');

  // 3. Vite `--mode staging` with inherited `.env` (missing VITE_APP_ENV=staging) refuses silent fallback
  const inheritedBaseEnv = resolveSupabaseEnvironmentConfig({
    MODE: 'staging',
    VITE_SUPABASE_URL: 'https://some-base-env-project.supabase.co',
    VITE_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_base_env_key'
  });
  assert.strictEqual(inheritedBaseEnv.environment, 'staging');
  assert.strictEqual(inheritedBaseEnv.isConfigured, false);
  assert.strictEqual(inheritedBaseEnv.url, '');
  assert.ok(inheritedBaseEnv.error?.includes('VITE_APP_ENV=staging'));
  console.log('  ✓ Mode=staging without VITE_APP_ENV=staging refuses silent fallback from .env');

  // 4. Incomplete dedicated staging pair refuses to mix with base keys
  const partialStaging = resolveSupabaseEnvironmentConfig({
    MODE: 'staging',
    VITE_APP_ENV: 'staging',
    VITE_STAGING_SUPABASE_URL: 'https://dedicated-staging.supabase.co',
    VITE_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_base_key_should_not_mix'
  });
  assert.strictEqual(partialStaging.isConfigured, false);
  assert.strictEqual(partialStaging.url, '');
  console.log('  ✓ Partial VITE_STAGING_SUPABASE_* refused without mixing base key');

  // 5. Staging URL matching VITE_PRODUCTION_SUPABASE_URL is blocked
  const prodCollision = resolveSupabaseEnvironmentConfig({
    MODE: 'staging',
    VITE_APP_ENV: 'staging',
    VITE_SUPABASE_URL: 'https://prod-ref.supabase.co/',
    VITE_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_staging_key',
    VITE_PRODUCTION_SUPABASE_URL: 'https://prod-ref.supabase.co'
  });
  assert.strictEqual(prodCollision.isConfigured, false);
  assert.ok(prodCollision.error?.includes('Staging isolation violation'));
  console.log('  ✓ Staging URL matching VITE_PRODUCTION_SUPABASE_URL blocked');

  // 6. Placeholder values are rejected
  const placeholderRes = resolveSupabaseEnvironmentConfig({
    MODE: 'staging',
    VITE_APP_ENV: 'staging',
    VITE_SUPABASE_URL: 'https://[your-staging-project-ref].supabase.co',
    VITE_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_your-staging-key-here'
  });
  assert.strictEqual(placeholderRes.isConfigured, false);
  console.log('  ✓ Placeholder URLs and keys rejected');

  // 7. Secret / service_role keys are blocked in frontend
  const secretKeyRes = resolveSupabaseEnvironmentConfig({
    MODE: 'staging',
    VITE_APP_ENV: 'staging',
    VITE_SUPABASE_URL: 'https://dedicated-staging.supabase.co',
    VITE_SUPABASE_PUBLISHABLE_KEY: 'sb_secret_not_allowed_in_browser'
  });
  assert.strictEqual(secretKeyRes.isConfigured, false);
  assert.strictEqual(secretKeyRes.isSecretKeyBlocked, true);
  console.log('  ✓ Secret / service_role keys blocked');

  // 8. Valid dedicated staging configuration initializes cleanly
  const validStaging = resolveSupabaseEnvironmentConfig({
    MODE: 'staging',
    VITE_APP_ENV: 'staging',
    VITE_STAGING_SUPABASE_URL: 'https://dedicated-staging.supabase.co/',
    VITE_STAGING_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_staging_valid_key',
    VITE_PRODUCTION_SUPABASE_URL: 'https://prod-ref.supabase.co'
  });
  assert.strictEqual(validStaging.environment, 'staging');
  assert.strictEqual(validStaging.isConfigured, true);
  assert.strictEqual(validStaging.url, 'https://dedicated-staging.supabase.co');
  assert.strictEqual(validStaging.error, null);
  console.log('  ✓ Valid dedicated staging configuration resolves cleanly');

  // 9. Source check: src/ must contain zero hardcoded Production project URLs or keys
  const clientSource = fs.readFileSync(path.resolve('src/services/supabaseClient.ts'), 'utf8');
  assert.ok(!clientSource.includes('gjlkqvwqjqnuboifdroj'), 'supabaseClient.ts must not contain hardcoded Production project ref');
  assert.ok(!clientSource.includes('sb_publishable_cG3q'), 'supabaseClient.ts must not contain hardcoded Production key');
  console.log('  ✓ Zero hardcoded Production URL or key in supabaseClient.ts');

  console.log('ALL STAGING CONFIG SAFETY TESTS PASSED!');
}

runTests().catch((err) => {
  console.error('Staging safety test failed:', err);
  process.exit(1);
});
