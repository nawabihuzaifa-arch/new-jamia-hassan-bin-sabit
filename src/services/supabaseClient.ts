import { createClient, SupabaseClient } from '@supabase/supabase-js';

export type AppEnvironment = 'development' | 'staging' | 'production';

export interface SupabaseEnvInput {
  MODE?: string;
  DEV?: boolean;
  PROD?: boolean;
  VITE_APP_ENV?: string;
  VITE_SUPABASE_URL?: string;
  VITE_SUPABASE_PUBLISHABLE_KEY?: string;
  VITE_SUPABASE_ANON_KEY?: string;
  VITE_STAGING_SUPABASE_URL?: string;
  VITE_STAGING_SUPABASE_PUBLISHABLE_KEY?: string;
  VITE_PRODUCTION_SUPABASE_URL?: string;
}

export interface ResolvedSupabaseConfig {
  environment: AppEnvironment;
  url: string;
  publishableKey: string;
  isConfigured: boolean;
  isSecretKeyBlocked: boolean;
  error: string | null;
}

function readRuntimeEnv(): SupabaseEnvInput {
  const metaEnv =
    typeof import.meta !== 'undefined' && (import.meta as any).env
      ? ((import.meta as any).env as SupabaseEnvInput)
      : undefined;
  const nodeEnv =
    typeof process !== 'undefined' && process.env
      ? (process.env as unknown as SupabaseEnvInput)
      : undefined;

  if (metaEnv) {
    return {
      MODE: metaEnv.MODE ?? nodeEnv?.MODE,
      DEV: metaEnv.DEV,
      PROD: metaEnv.PROD,
      VITE_APP_ENV: metaEnv.VITE_APP_ENV ?? nodeEnv?.VITE_APP_ENV,
      VITE_SUPABASE_URL: metaEnv.VITE_SUPABASE_URL ?? nodeEnv?.VITE_SUPABASE_URL,
      VITE_SUPABASE_PUBLISHABLE_KEY: metaEnv.VITE_SUPABASE_PUBLISHABLE_KEY ?? nodeEnv?.VITE_SUPABASE_PUBLISHABLE_KEY,
      VITE_SUPABASE_ANON_KEY: metaEnv.VITE_SUPABASE_ANON_KEY ?? nodeEnv?.VITE_SUPABASE_ANON_KEY,
      VITE_STAGING_SUPABASE_URL: metaEnv.VITE_STAGING_SUPABASE_URL ?? nodeEnv?.VITE_STAGING_SUPABASE_URL,
      VITE_STAGING_SUPABASE_PUBLISHABLE_KEY:
        metaEnv.VITE_STAGING_SUPABASE_PUBLISHABLE_KEY ?? nodeEnv?.VITE_STAGING_SUPABASE_PUBLISHABLE_KEY,
      VITE_PRODUCTION_SUPABASE_URL: metaEnv.VITE_PRODUCTION_SUPABASE_URL ?? nodeEnv?.VITE_PRODUCTION_SUPABASE_URL,
    };
  }

  return nodeEnv || {};
}

function isPlaceholderValue(value: string): boolean {
  const normalized = value.trim().toLowerCase();
  return (
    !normalized ||
    normalized.includes('[your-project-ref]') ||
    normalized.includes('[your-dev-project-ref]') ||
    normalized.includes('[your-staging-project-ref]') ||
    normalized.includes('[your-production-project-ref]') ||
    normalized.includes('your-key-here') ||
    normalized.includes('your-staging-key-here') ||
    normalized.includes('your-dev-key-here') ||
    normalized.includes('your-production-key-here')
  );
}

function normalizeUrl(url: string): string {
  return url.trim().replace(/\/+$/, '');
}

function isValidSupabaseHttpUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || (parsed.protocol === 'http:' && (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1'));
  } catch {
    return false;
  }
}

/**
 * Resolves Supabase configuration strictly from environment variables.
 * NEVER falls back to hardcoded Production credentials or keys.
 */
export function resolveSupabaseEnvironmentConfig(env: SupabaseEnvInput = readRuntimeEnv()): ResolvedSupabaseConfig {
  const explicitAppEnv = (env.VITE_APP_ENV || '').trim().toLowerCase();
  const mode = (env.MODE || '').trim().toLowerCase();

  let environment: AppEnvironment = 'development';
  if (explicitAppEnv === 'staging' || mode === 'staging') {
    environment = 'staging';
  } else if (explicitAppEnv === 'production' || mode === 'production' || env.PROD === true) {
    environment = 'production';
  } else if (explicitAppEnv === 'development' || mode === 'development' || env.DEV === true) {
    environment = 'development';
  }

  let rawUrl = '';
  let rawKey = '';

  if (environment === 'staging') {
    const dedicatedStagingUrl = (env.VITE_STAGING_SUPABASE_URL || '').trim();
    const dedicatedStagingKey = (env.VITE_STAGING_SUPABASE_PUBLISHABLE_KEY || '').trim();
    const hasDedicatedPair = Boolean(dedicatedStagingUrl || dedicatedStagingKey);

    if (hasDedicatedPair) {
      if (!dedicatedStagingUrl || !dedicatedStagingKey) {
        return {
          environment,
          url: '',
          publishableKey: '',
          isConfigured: false,
          isSecretKeyBlocked: false,
          error:
            'Staging Supabase configuration incomplete: both VITE_STAGING_SUPABASE_URL and VITE_STAGING_SUPABASE_PUBLISHABLE_KEY must be set together. Refusing fallback to Production.'
        };
      }
      rawUrl = dedicatedStagingUrl;
      rawKey = dedicatedStagingKey;
    } else {
      // Vite loads base `.env` even in `--mode staging`. Require explicit VITE_APP_ENV=staging
      // so missing `.env.staging` cannot silently inherit Production variables from `.env`.
      if (explicitAppEnv !== 'staging') {
        return {
          environment,
          url: '',
          publishableKey: '',
          isConfigured: false,
          isSecretKeyBlocked: false,
          error:
            'Staging Supabase configuration missing: define VITE_APP_ENV=staging and staging credentials in .env.staging (or set VITE_STAGING_SUPABASE_URL / VITE_STAGING_SUPABASE_PUBLISHABLE_KEY). Refusing silent fallback to .env / Production.'
        };
      }
      rawUrl = (env.VITE_SUPABASE_URL || '').trim();
      rawKey = (env.VITE_SUPABASE_PUBLISHABLE_KEY || env.VITE_SUPABASE_ANON_KEY || '').trim();
    }
  } else {
    rawUrl = (env.VITE_SUPABASE_URL || '').trim();
    rawKey = (env.VITE_SUPABASE_PUBLISHABLE_KEY || env.VITE_SUPABASE_ANON_KEY || '').trim();
  }

  const normalizedUrl = normalizeUrl(rawUrl);
  const prodGuardUrl = normalizeUrl(env.VITE_PRODUCTION_SUPABASE_URL || '');

  // Security check: Guard against accidental secret key insertion in frontend
  const isSecretKeyBlocked = rawKey.startsWith('sb_secret_') || rawKey.includes('service_role');
  if (isSecretKeyBlocked) {
    console.error('[SECURITY WARNING]: Secret or service_role key detected in frontend configuration! Do NOT expose secret keys on the client.');
    return {
      environment,
      url: normalizedUrl,
      publishableKey: '',
      isConfigured: false,
      isSecretKeyBlocked: true,
      error: 'Blocked secret or service_role key in frontend configuration.'
    };
  }

  if (!normalizedUrl || !rawKey || isPlaceholderValue(normalizedUrl) || isPlaceholderValue(rawKey)) {
    return {
      environment,
      url: '',
      publishableKey: '',
      isConfigured: false,
      isSecretKeyBlocked: false,
      error:
        environment === 'staging'
          ? 'Staging Supabase credentials are missing or use placeholder values. Refusing silent fallback to Production.'
          : 'Supabase credentials missing or placeholder in environment variables.'
    };
  }

  if (!isValidSupabaseHttpUrl(normalizedUrl)) {
    return {
      environment,
      url: '',
      publishableKey: '',
      isConfigured: false,
      isSecretKeyBlocked: false,
      error: 'Invalid Supabase URL format. Expected https://*.supabase.co or local HTTP Supabase URL.'
    };
  }

  if (environment === 'staging' && prodGuardUrl && normalizedUrl.toLowerCase() === prodGuardUrl.toLowerCase()) {
    return {
      environment,
      url: '',
      publishableKey: '',
      isConfigured: false,
      isSecretKeyBlocked: false,
      error:
        'Staging isolation violation: Staging Supabase URL matches VITE_PRODUCTION_SUPABASE_URL. Refusing to connect Staging to Production.'
    };
  }

  return {
    environment,
    url: normalizedUrl,
    publishableKey: rawKey,
    isConfigured: true,
    isSecretKeyBlocked: false,
    error: null
  };
}

// Frontend-safe configuration for Supabase (NEVER hardcode Production URLs/keys or service_role secrets)
const resolvedConfig = resolveSupabaseEnvironmentConfig();
const supabaseUrl = resolvedConfig.url;
const supabasePublishableKey = resolvedConfig.publishableKey;
const activeEnvironment = resolvedConfig.environment;

let client: SupabaseClient | null = null;
let initError: string | null = resolvedConfig.error;

try {
  if (resolvedConfig.isConfigured && supabaseUrl && supabasePublishableKey) {
    client = createClient(supabaseUrl, supabasePublishableKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    });
  } else if (!initError) {
    initError = 'Supabase credentials missing from environment variables';
  }
} catch (err: any) {
  initError = err?.message || 'Failed to initialize Supabase client';
  console.error('[Supabase Init Error]:', err);
}

export const supabase = client;
export const supabaseInitError = initError;

export function isSupabaseConfigured(): boolean {
  return !!client && !initError;
}

export function getSupabaseConfigInfo() {
  return {
    environment: activeEnvironment,
    url: supabaseUrl,
    hasKey: !!supabasePublishableKey,
    keyPrefix: supabasePublishableKey ? `${supabasePublishableKey.slice(0, 14)}...` : 'none',
    isSecretKeyBlocked: resolvedConfig.isSecretKeyBlocked,
    initError
  };
}

export type ConnectionErrorCategory = 
  | 'NONE'
  | 'INVALID_API_KEY'       // 401 Unauthorized API key
  | 'FORBIDDEN'             // 403 Forbidden
  | 'RLS_PERMISSION_ERROR'  // 42501 / RLS policy restriction
  | 'NETWORK_ERROR'         // Network offline, DNS failure, timeout
  | 'ENDPOINT_NOT_FOUND'    // 404
  | 'CLIENT_NOT_INITIALIZED'
  | 'QUERY_ERROR';

export interface SupabaseConnectionDiagnostic {
  connected: boolean;
  errorCategory: ConnectionErrorCategory;
  statusCode?: number;
  message?: string;
  hint?: string;
  latencyMs?: number;
  projectUrl: string;
  healthEndpointOk: boolean;
  appTableQueryOk: boolean;
}

export async function checkSupabaseConnection(): Promise<SupabaseConnectionDiagnostic> {
  const startTime = Date.now();

  if (!client) {
    return {
      connected: false,
      errorCategory: 'CLIENT_NOT_INITIALIZED',
      message: initError || 'Client not initialized',
      projectUrl: supabaseUrl,
      healthEndpointOk: false,
      appTableQueryOk: false,
    };
  }

  let healthEndpointOk = false;

  // 1. Check official Supabase Auth Health endpoint (avoids querying internal Postgres tables like pg_tables)
  try {
    const healthUrl = `${supabaseUrl}/auth/v1/health`;
    const res = await fetch(healthUrl, {
      headers: { apikey: supabasePublishableKey },
      signal: typeof AbortSignal !== 'undefined' && 'timeout' in AbortSignal ? AbortSignal.timeout(6000) : undefined
    });

    if (res.ok) {
      healthEndpointOk = true;
    } else {
      const status = res.status;
      const latencyMs = Date.now() - startTime;
      const text = await res.text().catch(() => '');

      if (status === 401) {
        return {
          connected: false,
          errorCategory: 'INVALID_API_KEY',
          statusCode: 401,
          message: '401 Unauthorized: Invalid API key or project mismatch',
          hint: 'The publishable key might not belong to this Supabase project. Verify VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY match.',
          latencyMs,
          projectUrl: supabaseUrl,
          healthEndpointOk: false,
          appTableQueryOk: false,
        };
      }
      if (status === 403) {
        return {
          connected: false,
          errorCategory: 'FORBIDDEN',
          statusCode: 403,
          message: '403 Forbidden: Access restricted or project paused',
          latencyMs,
          projectUrl: supabaseUrl,
          healthEndpointOk: false,
          appTableQueryOk: false,
        };
      }
    }
  } catch (netErr: any) {
    const latencyMs = Date.now() - startTime;
    return {
      connected: false,
      errorCategory: 'NETWORK_ERROR',
      message: `Network error: ${netErr?.message || 'Failed to reach Supabase endpoint'}`,
      latencyMs,
      projectUrl: supabaseUrl,
      healthEndpointOk: false,
      appTableQueryOk: false,
    };
  }

  // 2. Perform lightweight read-only query on an authorized app table (`classes`)
  try {
    const { error, status } = await client.from('classes').select('id').limit(1);
    const latencyMs = Date.now() - startTime;

    if (error) {
      // 401 Invalid API key
      if (status === 401 || error.message?.includes('Invalid API key')) {
        return {
          connected: false,
          errorCategory: 'INVALID_API_KEY',
          statusCode: 401,
          message: error.message || 'Invalid API key',
          latencyMs,
          projectUrl: supabaseUrl,
          healthEndpointOk,
          appTableQueryOk: false,
        };
      }

      // 403 Forbidden
      if (status === 403) {
        return {
          connected: false,
          errorCategory: 'FORBIDDEN',
          statusCode: 403,
          message: error.message || 'Access Forbidden',
          latencyMs,
          projectUrl: supabaseUrl,
          healthEndpointOk,
          appTableQueryOk: false,
        };
      }

      // RLS Permission Error (42501 / permission denied)
      // Note: We DO NOT claim connection success when RLS permission restricts access!
      if (error.code === '42501' || error.message?.includes('permission denied')) {
        return {
          connected: false,
          errorCategory: 'RLS_PERMISSION_ERROR',
          statusCode: status || 403,
          message: `RLS Permission Error (${error.code || '42501'}): ${error.message}`,
          hint: 'The table requires authenticated session or adjusted RLS select policy.',
          latencyMs,
          projectUrl: supabaseUrl,
          healthEndpointOk,
          appTableQueryOk: false,
        };
      }

      // 404 Not Found
      if (status === 404 || error.code === 'PGRST106') {
        return {
          connected: false,
          errorCategory: 'ENDPOINT_NOT_FOUND',
          statusCode: 404,
          message: error.message || 'Table not found',
          latencyMs,
          projectUrl: supabaseUrl,
          healthEndpointOk,
          appTableQueryOk: false,
        };
      }

      return {
        connected: false,
        errorCategory: 'QUERY_ERROR',
        statusCode: status,
        message: error.message || 'Database query error',
        latencyMs,
        projectUrl: supabaseUrl,
        healthEndpointOk,
        appTableQueryOk: false,
      };
    }

    // Both endpoint reachable and authorized query succeeded
    return {
      connected: true,
      errorCategory: 'NONE',
      statusCode: 200,
      latencyMs,
      projectUrl: supabaseUrl,
      healthEndpointOk,
      appTableQueryOk: true,
    };
  } catch (err: any) {
    const latencyMs = Date.now() - startTime;
    return {
      connected: false,
      errorCategory: 'NETWORK_ERROR',
      message: err?.message || 'Network unreachable',
      latencyMs,
      projectUrl: supabaseUrl,
      healthEndpointOk,
      appTableQueryOk: false,
    };
  }
}


