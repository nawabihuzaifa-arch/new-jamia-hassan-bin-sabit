/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_APP_ENV?: 'development' | 'staging' | 'production' | string;
  readonly VITE_SUPABASE_URL?: string;
  readonly VITE_SUPABASE_PUBLISHABLE_KEY?: string;
  readonly VITE_SUPABASE_ANON_KEY?: string;
  readonly VITE_STAGING_SUPABASE_URL?: string;
  readonly VITE_STAGING_SUPABASE_PUBLISHABLE_KEY?: string;
  readonly VITE_PRODUCTION_SUPABASE_URL?: string;
  readonly VITE_ENABLE_DEMO_PREVIEW?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
