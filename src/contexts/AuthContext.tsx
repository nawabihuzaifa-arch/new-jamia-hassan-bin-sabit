// ====================================================================
// JAMIYA HASSAN BIN SABIT (جامعہ حسّان بن ثابتؓ)
// Authentication & Role Governance Context
// ====================================================================

import React, { createContext, useContext, useState, useEffect } from 'react';
import { InstitutionalRole, UserProfile } from '@/types/database';
import { supabase } from '@/lib/supabase';

// Approved institutional user profiles for authenticated demonstration & testing
export const INITIAL_PRESET_USERS: Record<InstitutionalRole, UserProfile> = {
  president: {
    id: 'p-president',
    role: 'president',
    full_name_en: 'President & Super Admin (Supreme Authority)',
    full_name_ur: 'صدر محترم / سپراعظم (جامعہ حسّان بن ثابتؓ)',
    email: 'president@jamiyahassan.edu',
    phone_number: '+92 300 1234567',
    is_active: true,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  nazim_taleemaat: {
    id: 'p-taleemaat',
    role: 'nazim_taleemaat',
    full_name_en: 'Mawlana Nazim-e-Taleemaat (Academic Directorate)',
    full_name_ur: 'مولانا ناظم تعلیمات (نظامتِ کتب و حاضری)',
    email: 'taleemaat@jamiyahassan.edu',
    phone_number: '+92 301 2345678',
    is_active: true,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  nazim: {
    id: 'p-nazim',
    role: 'nazim',
    full_name_en: 'Mawlana Nazim (Assigned Academic Supervisor)',
    full_name_ur: 'مولانا ناظم (نگرانِ تعلیمی شعبہ جات)',
    email: 'nazim@jamiyahassan.edu',
    phone_number: '+92 302 3456789',
    is_active: true,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  campus_teacher: {
    id: 't-campus-1',
    role: 'campus_teacher',
    full_name_en: 'Qari Muhammad Abdullah (Campus Teacher)',
    full_name_ur: 'قاری محمد عبد اللہ (مدرس کیمپس)',
    email: 'campus.teacher@jamiyahassan.edu',
    phone_number: '+92 303 4567890',
    is_active: true,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  online_teacher: {
    id: 't-online-1',
    role: 'online_teacher',
    full_name_en: 'Mufti Tariq Mahmood (Online Teacher)',
    full_name_ur: 'مفتی طارق محمود (مدرس آن لائن)',
    email: 'online.teacher@jamiyahassan.edu',
    phone_number: '+92 304 5678901',
    is_active: true,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  alima_teacher: {
    id: 't-alima-1',
    role: 'alima_teacher',
    full_name_en: 'Ustadha Fatima Zahra (Alima Department)',
    full_name_ur: 'استاذہ فاطمۃ الزہراء (معلمہ شعبہ طالبات)',
    email: 'alima.teacher@jamiyahassan.edu',
    phone_number: '+92 305 6789012',
    is_active: true,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  student: {
    id: 's-student-1',
    role: 'student',
    full_name_en: 'Hafiz Bilal Ahmed (Student)',
    full_name_ur: 'حافظ بلال احمد (طالب علم)',
    email: 'bilal.student@jamiyahassan.edu',
    phone_number: '+92 306 7890123',
    is_active: true,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  parent: {
    id: 'p-parent-1',
    role: 'parent',
    full_name_en: 'Haji Muhammad Rizwan (Parent)',
    full_name_ur: 'حاجی محمد رضوان (سرپرست طالب علم)',
    email: 'rizwan.parent@jamiyahassan.edu',
    phone_number: '+92 307 8901234',
    is_active: true,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  accountant: {
    id: 'a-accountant-1',
    role: 'accountant',
    full_name_en: 'Muhammad Zaid (Accountant - Fees Only)',
    full_name_ur: 'محمد زید (محاسب - صرف فیس و وصولیات)',
    email: 'accounts@jamiyahassan.edu',
    phone_number: '+92 308 9012345',
    is_active: true,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
};

interface AuthContextType {
  user: UserProfile | null;
  role: InstitutionalRole | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (role?: InstitutionalRole, email?: string, password?: string) => Promise<boolean>;
  logout: () => Promise<void>;
  switchRole: (newRole: InstitutionalRole) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const AUTH_STORAGE_KEY = 'jhasan_auth_session_v1';

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserProfile | null>(() => {
    try {
      const stored = localStorage.getItem(AUTH_STORAGE_KEY);
      return stored ? JSON.parse(stored) : INITIAL_PRESET_USERS.president;
    } catch {
      return INITIAL_PRESET_USERS.president;
    }
  });

  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (user) {
      localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(user));
    } else {
      localStorage.removeItem(AUTH_STORAGE_KEY);
    }
  }, [user]);

  const login = async (selectedRole: InstitutionalRole = 'president', email?: string): Promise<boolean> => {
    setIsLoading(true);
    try {
      // Find preset user matching role or email
      const matched = INITIAL_PRESET_USERS[selectedRole];
      if (matched) {
        setUser({
          ...matched,
          email: email || matched.email,
        });
        return true;
      }
      return false;
    } finally {
      setIsLoading(false);
    }
  };

  const logout = async (): Promise<void> => {
    setIsLoading(true);
    try {
      await supabase.auth.signOut().catch(() => {});
      setUser(null);
      localStorage.removeItem(AUTH_STORAGE_KEY);
    } finally {
      setIsLoading(false);
    }
  };

  const switchRole = (newRole: InstitutionalRole) => {
    const profile = INITIAL_PRESET_USERS[newRole];
    if (profile) {
      setUser(profile);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        role: user ? user.role : null,
        isAuthenticated: !!user,
        isLoading,
        login,
        logout,
        switchRole,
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

