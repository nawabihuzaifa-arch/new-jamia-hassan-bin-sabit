import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth, INITIAL_PRESET_USERS } from '@/contexts/AuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { InstitutionalRole } from '@/types/database';
import { LogIn, Shield, KeyRound, AlertCircle, Sparkles } from 'lucide-react';

export const LoginPage: React.FC = () => {
  const { login, role: currentRole } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();

  const [selectedRole, setSelectedRole] = useState<InstitutionalRole>(currentRole || 'president');
  const [email, setEmail] = useState(INITIAL_PRESET_USERS[selectedRole]?.email || '');
  const [password, setPassword] = useState('password123');
  const [errorMsg, setErrorMsg] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const rolesList: { role: InstitutionalRole; labelUr: string; labelEn: string; desc: string }[] = [
    { role: 'president', labelUr: 'صدر محترم / سپراعظم', labelEn: 'President (Supreme Authority)', desc: 'Full institutional governance & final approvals' },
    { role: 'nazim_taleemaat', labelUr: 'ناظم تعلیمات', labelEn: 'Nazim-e-Taleemaat (Academic)', desc: 'Books repository & attendance inspection' },
    { role: 'nazim', labelUr: 'ناظم (نگران)', labelEn: 'Nazim (Supervisor)', desc: 'View assigned classes & timetables' },
    { role: 'campus_teacher', labelUr: 'مدرس (کیمپس)', labelEn: 'Campus Teacher', desc: 'Assigned offline classes & WhatsApp alerts' },
    { role: 'online_teacher', labelUr: 'مدرس (آن لائن)', labelEn: 'Online Teacher', desc: 'Virtual classes & Interactive Teaching Board' },
    { role: 'alima_teacher', labelUr: 'معلمہ عالمہ کورس', labelEn: 'Alima Teacher', desc: 'Dedicated female higher Islamic department' },
    { role: 'student', labelUr: 'طالب علم', labelEn: 'Student', desc: 'Enrolled courses, board stream & grades' },
    { role: 'parent', labelUr: 'سرپرست طالب علم', labelEn: 'Parent / Guardian', desc: 'Linked children attendance & fee receipts' },
    { role: 'accountant', labelUr: 'محاسب (فیس)', labelEn: 'Accountant', desc: 'Campus & Online tuition fee vouchers only' },
  ];

  const handleRoleSelect = (r: InstitutionalRole) => {
    setSelectedRole(r);
    setEmail(INITIAL_PRESET_USERS[r]?.email || '');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setIsSubmitting(true);

    try {
      const ok = await login(selectedRole, email, password);
      if (ok) {
        navigate('/books');
      } else {
        setErrorMsg(t('لاگ ان کی معلومات درست نہیں ہیں', 'Invalid authentication credentials.'));
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Authentication error');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-[85vh] flex items-center justify-center p-4 bg-slate-50">
      <div className="bg-white w-full max-w-xl rounded-3xl shadow-xl border border-emerald-100 overflow-hidden">
        {/* Header */}
        <div className="bg-gradient-to-r from-emerald-950 via-emerald-900 to-emerald-950 text-white p-8 text-center space-y-3">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-amber-400 to-amber-600 p-0.5 mx-auto shadow-md flex items-center justify-center">
            <img src="/logo.svg" alt="Logo" className="w-full h-full" />
          </div>
          <div>
            <h2 className="font-urdu text-2xl sm:text-3xl font-bold text-amber-300">
              جامعہ حسّان بن ثابتؓ
            </h2>
            <p className="text-xs font-semibold tracking-wider uppercase text-emerald-200">
              Universal Secure Authentication Portal
            </p>
          </div>
          <p className="text-xs text-amber-200/90 font-arabic">
            العِلْمُ نُورٌ يَقْذِفُهُ اللهُ فِي قَلْبِ مَنْ يَشَاءُ
          </p>
        </div>

        {/* Body */}
        <form onSubmit={handleSubmit} className="p-8 space-y-6">
          {errorMsg && (
            <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-xs rounded-xl flex items-center gap-2">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Role Preset Selector */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-2">
              {t('لاگ ان کا باضابطہ کردار منتخب کریں (Select Role)', 'Select Institutional Role')}
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-48 overflow-y-auto p-1 border border-slate-100 rounded-xl bg-slate-50">
              {rolesList.map(item => (
                <button
                  type="button"
                  key={item.role}
                  onClick={() => handleRoleSelect(item.role)}
                  className={`p-2 rounded-xl text-xs text-right rtl:text-right ltr:text-left border transition-all ${
                    selectedRole === item.role
                      ? 'bg-emerald-800 text-white border-emerald-800 shadow-sm font-bold'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  <span className="font-urdu block text-[13px]">{item.labelUr}</span>
                  <span className="text-[10px] opacity-75 font-sans block truncate">{item.labelEn}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Credentials */}
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {t('ای میل / رول نمبر', 'Email Address / Roll Number')}
              </label>
              <input
                type="text"
                dir="ltr"
                value={email}
                onChange={e => setEmail(e.target.value)}
                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {t('خفیہ پاس ورڈ (Password)', 'Security Password')}
              </label>
              <input
                type="password"
                dir="ltr"
                value={password}
                onChange={e => setPassword(e.target.value)}
                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600"
                required
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full bg-emerald-800 hover:bg-emerald-900 disabled:opacity-50 text-white font-bold py-3 px-4 rounded-xl flex items-center justify-center gap-2 shadow-lg transition-colors text-sm"
          >
            <LogIn className="w-4 h-4" />
            <span>{isSubmitting ? t('توثیق ہو رہی ہے...', 'Authenticating...') : t('محفوظ لاگ ان کریں', 'Secure Portal Sign In')}</span>
          </button>
        </form>
      </div>
    </div>
  );
};

