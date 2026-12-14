import React, { createContext, useContext, useState, useEffect } from 'react';
import { UserProfile, AppRole, ActiveAppRole } from '../types';
import { authService } from '../services/authService';
import { supabase } from '../services/supabaseClient';

interface AuthContextType {
  user: any | null;
  profile: UserProfile | null;
  role: AppRole | null;
  isAuthenticated: boolean;
  isDemoMode: boolean;
  canUseDemoPreview: boolean;
  isLoading: boolean;
  error: string | null;
  login: (email: string, pass: string) => Promise<{ success: boolean; error?: string }>;
  signUp: (email: string, pass: string, name: string, role: AppRole) => Promise<{ success: boolean; error?: string }>;
  logout: () => Promise<void>;
  switchDemoRoleForPreview: (role: AppRole) => void;
  clearDemoRole: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

/**
 * Allows demo role preview switching ONLY in explicitly isolated development/preview environments.
 * Disabled in production builds unless VITE_ENABLE_DEMO_PREVIEW === 'true' is explicitly configured.
 */
export function isDemoPreviewEnabled(): boolean {
  try {
    const metaEnv = (typeof import.meta !== 'undefined' && (import.meta as any).env) || {};
    if (metaEnv.VITE_ENABLE_DEMO_PREVIEW === 'false') return false;
    if (metaEnv.VITE_ENABLE_DEMO_PREVIEW === 'true') return true;
    const hostname = typeof window !== 'undefined' ? window.location.hostname : '';
    const isLocalHost = hostname === 'localhost' || hostname === '127.0.0.1';
    if (metaEnv.PROD === true && !isLocalHost) {
      return false;
    }
    return Boolean(metaEnv.DEV) || metaEnv.MODE === 'development' || isLocalHost;
  } catch {
    return false;
  }
}

// Initial verified mock profile generator for isolated dev/preview inspection
function createProfileForRole(role: ActiveAppRole): UserProfile {
  const roleNames: Record<ActiveAppRole, { name: string; email: string }> = {
    president: { name: 'Qari Muhammad Huzaifa Nawabi', email: 'president-preview@demo.invalid' },
    nazim_e_taleemaat: { name: 'مولانا قاری عبدالرحمن صاحب (ناظمِ تعلیمات)', email: 'taleemaat-preview@demo.invalid' },
    teacher: { name: 'شیخ الحدیث ڈاکٹر سعید احمد (استاذ الحدیث)', email: 'teacher-preview@demo.invalid' },
    student: { name: 'محمد عثمان علی (طالب علم - سال دوم)', email: 'student-preview@demo.invalid' },
    alima: { name: 'استادہ فاطمہ زہرا (صدر معلمات - شعبہ بنات)', email: 'alima-preview@demo.invalid' },
    parent: { name: 'جناب طارق جمیل (سرپرستِ طالب علم)', email: 'parent-preview@demo.invalid' },
    accountant: { name: 'جناب محمد فاروق (شعبۂ حسابات و فیس)', email: 'accountant-preview@demo.invalid' }
  };

  const info = roleNames[role] || { name: 'User', email: 'user-preview@demo.invalid' };

  return {
    id: `prf-${role}-preview`,
    email: info.email,
    full_name: info.name,
    role: role,
    phone: '',
    is_active: true,
    created_at: new Date().toISOString()
  };
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<any | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [hasLiveSession, setHasLiveSession] = useState<boolean>(false);

  const previewAllowed = isDemoPreviewEnabled();

  useEffect(() => {
    let isMounted = true;
    let subscription: { unsubscribe: () => void } | null = null;

    async function initAuth() {
      try {
        setIsLoading(true);

        // 1. Always check live Supabase Auth session FIRST (preview roles must NEVER bypass live auth)
        if (supabase) {
          const { user: liveUser } = await authService.getCurrentSession();
          if (liveUser && isMounted) {
            sessionStorage.removeItem('jh_preview_role');
            setHasLiveSession(true);
            setUser(liveUser);
            const liveProfile = await authService.getUserProfile(liveUser.id, liveUser.email || '');
            if (liveProfile) {
              setProfile(liveProfile);
            } else {
              setProfile({
                id: liveUser.id,
                email: liveUser.email || '',
                full_name: liveUser.user_metadata?.full_name || liveUser.email?.split('@')[0] || 'User',
                role: (liveUser.user_metadata?.role as AppRole) || 'student',
                is_active: true,
                created_at: new Date().toISOString()
              });
            }
          }

          // Subscribe to live auth state changes
          const authSub = supabase.auth.onAuthStateChange(async (_event, newSession) => {
            if (!isMounted) return;
            if (newSession?.user) {
              sessionStorage.removeItem('jh_preview_role');
              setHasLiveSession(true);
              setUser(newSession.user);
              const p = await authService.getUserProfile(newSession.user.id, newSession.user.email || '');
              if (p) setProfile(p);
            } else {
              setHasLiveSession(false);
              if (!isDemoPreviewEnabled() || !sessionStorage.getItem('jh_preview_role')) {
                setUser(null);
                setProfile(null);
              }
            }
          });
          subscription = authSub.data.subscription;

          if (liveUser) {
            if (isMounted) setIsLoading(false);
            return;
          }
        }

        // 2. Preview role fallback is strictly disabled unless in isolated dev/preview environment
        const storedDemoRole = sessionStorage.getItem('jh_preview_role') as AppRole | null;
        if (!previewAllowed) {
          if (storedDemoRole) sessionStorage.removeItem('jh_preview_role');
        } else if (storedDemoRole) {
          if (storedDemoRole === 'admin' || (storedDemoRole as string) === 'nazim') {
            sessionStorage.removeItem('jh_preview_role');
          } else if (isMounted) {
            const demoProfile = createProfileForRole(storedDemoRole as ActiveAppRole);
            setProfile(demoProfile);
            setUser({ id: demoProfile.id, email: demoProfile.email });
            setIsLoading(false);
            return;
          }
        }
      } catch (err: any) {
        if (isMounted) {
          setError(err?.message || 'Error checking session');
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    }

    initAuth();

    return () => {
      isMounted = false;
      subscription?.unsubscribe();
    };
  }, [previewAllowed]);

  const login = async (email: string, pass: string): Promise<{ success: boolean; error?: string }> => {
    setIsLoading(true);
    setError(null);
    try {
      const result = await authService.signInWithEmail(email, pass);
      if (result.error) {
        setError(result.error);
        setIsLoading(false);
        return { success: false, error: result.error };
      }
      sessionStorage.removeItem('jh_preview_role');
      setHasLiveSession(true);
      setUser(result.user);
      setProfile(result.profile);
      setIsLoading(false);
      return { success: true };
    } catch (err: any) {
      const msg = err?.message || 'Login failed';
      setError(msg);
      setIsLoading(false);
      return { success: false, error: msg };
    }
  };

  const signUp = async (email: string, pass: string, name: string, role: AppRole): Promise<{ success: boolean; error?: string }> => {
    setIsLoading(true);
    setError(null);
    try {
      const result = await authService.signUpWithEmail(email, pass, name, role);
      if (result.error) {
        setError(result.error);
        setIsLoading(false);
        return { success: false, error: result.error };
      }
      sessionStorage.removeItem('jh_preview_role');
      setHasLiveSession(true);
      setUser(result.user);
      setProfile(result.profile);
      setIsLoading(false);
      return { success: true };
    } catch (err: any) {
      const msg = err?.message || 'Signup failed';
      setError(msg);
      setIsLoading(false);
      return { success: false, error: msg };
    }
  };

  const logout = async () => {
    setIsLoading(true);
    sessionStorage.removeItem('jh_preview_role');
    await authService.signOut();
    setHasLiveSession(false);
    setUser(null);
    setProfile(null);
    setIsLoading(false);
  };

  const switchDemoRoleForPreview = (role: AppRole) => {
    if (!isDemoPreviewEnabled()) {
      console.warn('[Security]: Demo role switching is disabled in production.');
      return;
    }
    if (hasLiveSession) {
      console.warn('[Security]: Preview role switching cannot override an active authenticated session. Sign out first.');
      return;
    }
    // Security Guard: Admin role is permanently retired and nazim is completely removed
    if (role === 'admin' || (role as string) === 'nazim') {
      console.warn(`[Role Authorization]: Role "${role}" is not an active institutional role and cannot be activated.`);
      return;
    }
    sessionStorage.setItem('jh_preview_role', role);
    const demoProf = createProfileForRole(role as ActiveAppRole);
    setUser({ id: demoProf.id, email: demoProf.email });
    setProfile(demoProf);
  };

  const clearDemoRole = () => {
    sessionStorage.removeItem('jh_preview_role');
    if (!hasLiveSession) {
      setUser(null);
      setProfile(null);
    }
  };

  const isDemo = previewAllowed && !hasLiveSession && typeof window !== 'undefined' && !!sessionStorage.getItem('jh_preview_role');

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        role: profile?.role || null,
        isAuthenticated: !!profile,
        isDemoMode: isDemo,
        canUseDemoPreview: previewAllowed && !hasLiveSession,
        isLoading,
        error,
        login,
        signUp,
        logout,
        switchDemoRoleForPreview,
        clearDemoRole
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
