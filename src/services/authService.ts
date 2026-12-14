import { supabase } from './supabaseClient';
import { UserProfile, AppRole } from '../types';

export interface AuthState {
  user: any | null;
  profile: UserProfile | null;
  loading: boolean;
  error: string | null;
}

export const authService = {
  async getCurrentSession() {
    if (!supabase) return { session: null, user: null };
    try {
      const { data: { session }, error } = await supabase.auth.getSession();
      if (error) throw error;
      return { session, user: session?.user || null };
    } catch (err: any) {
      console.warn('[authService.getCurrentSession error]:', err?.message);
      return { session: null, user: null };
    }
  },

  async getUserProfile(userId: string, authEmail?: string): Promise<UserProfile | null> {
    if (!supabase) return null;
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('id, full_name, role, phone, is_active, created_at, updated_at')
        .eq('id', userId)
        .single();

      if (error || !data) {
        // If not found or RLS restricts reading, handle gracefully
        console.warn('[authService.getUserProfile info]:', error?.message);
        return null;
      }
      return {
        id: data.id,
        email: authEmail || '',
        full_name: data.full_name || authEmail?.split('@')[0] || 'User',
        role: data.role as AppRole,
        phone: data.phone || undefined,
        is_active: data.is_active !== false,
        created_at: data.created_at || new Date().toISOString(),
        updated_at: data.updated_at || undefined
      };
    } catch (err) {
      console.warn('[authService.getUserProfile catch]:', err);
      return null;
    }
  },

  async signInWithEmail(email: string, password: string): Promise<{ user: any; profile: UserProfile | null; error: string | null }> {
    if (!supabase) {
      return { user: null, profile: null, error: 'Database service is not configured' };
    }

    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password: password
      });

      if (error) {
        return { user: null, profile: null, error: error.message };
      }

      if (!data.user) {
        return { user: null, profile: null, error: 'Authentication failed. No user returned.' };
      }

      // Resolve profile from database without querying non-existent profiles.email column
      const profile = await this.getUserProfile(data.user.id, data.user.email || email.trim());
      
      // Strict safety: reject access if profile does not exist in database
      if (!profile) {
        await supabase.auth.signOut();
        return { 
          user: null, 
          profile: null, 
          error: 'Access denied: Profile record not found in the institution database. Please contact the administrator to provision your account.' 
        };
      }

      // Strict safety: reject deactivated accounts
      if (profile.is_active === false) {
        await supabase.auth.signOut();
        return { 
          user: null, 
          profile: null, 
          error: 'Account deactivated: Your profile is suspended or inactive. Please contact the administration.' 
        };
      }

      return { user: data.user, profile, error: null };
    } catch (err: any) {
      return { user: null, profile: null, error: err?.message || 'Unexpected login error' };
    }
  },

  async signUpWithEmail(email: string, password: string, fullName: string, role: AppRole): Promise<{ user: any; profile: UserProfile | null; error: string | null }> {
    if (!supabase) {
      return { user: null, profile: null, error: 'Database service is not configured' };
    }

    // Security guard: self-registration cannot assign privileged institutional roles
    const allowedSelfSignupRoles: AppRole[] = ['student', 'teacher', 'alima', 'parent'];
    const safeRole: AppRole = allowedSelfSignupRoles.includes(role) ? role : 'student';

    try {
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: {
            full_name: fullName,
            role: safeRole
          }
        }
      });

      if (error) {
        return { user: null, profile: null, error: error.message };
      }

      if (!data.user) {
        return { user: null, profile: null, error: 'Signup failed. Please try again.' };
      }

      const initialProfile: UserProfile = {
        id: data.user.id,
        email: data.user.email || email,
        full_name: fullName,
        role: safeRole,
        is_active: true,
        created_at: new Date().toISOString()
      };

      // Insert only columns guaranteed by public.profiles schema (no email column on public.profiles)
      try {
        await supabase.from('profiles').insert([{
          id: data.user.id,
          full_name: fullName,
          role: safeRole,
          is_active: true
        }]);
      } catch (e) {
        console.warn('Profile table insert handled:', e);
      }

      return { user: data.user, profile: initialProfile, error: null };
    } catch (err: any) {
      return { user: null, profile: null, error: err?.message || 'Signup failed' };
    }
  },

  async signOut(): Promise<{ error: string | null }> {
    if (!supabase) return { error: null };
    try {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
      return { error: null };
    } catch (err: any) {
      return { error: err?.message || 'Error signing out' };
    }
  }
};
