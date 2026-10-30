import { createClient } from '@supabase/supabase-js';

const env = (typeof import.meta !== 'undefined' && import.meta.env) ? import.meta.env : ((typeof process !== 'undefined' && process.env) as any) || {};

const supabaseUrl = env.VITE_SUPABASE_URL || 'https://jhasan-institution.supabase.co';
const supabaseAnonKey = env.VITE_SUPABASE_ANON_KEY || 'dummy-anon-key';

export const isLiveSupabaseConfigured = 
  supabaseUrl !== 'https://your-project.supabase.co' && 
  supabaseAnonKey !== 'your-anon-key-here' &&
  !supabaseAnonKey.includes('mock-anon-signature');

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
  },
});

