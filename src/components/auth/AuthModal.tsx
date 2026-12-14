import React, { useState } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { useAuth } from '../../context/AuthContext';
import { AppRole, ActiveAppRole } from '../../types';
import { 
  User, 
  Lock, 
  Mail, 
  X, 
  AlertCircle, 
  LogIn, 
  UserPlus, 
  ShieldCheck, 
  CheckCircle2,
  Sparkles
} from 'lucide-react';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLoginSuccess: () => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  onClose,
  onLoginSuccess
}) => {
  const { language, t, fontClass, direction } = useLanguage();
  const tr = (en: string, hi: string, ur: string) =>
    language === 'ur' ? ur : language === 'hi' ? hi : en;

  const { login, signUp, switchDemoRoleForPreview, canUseDemoPreview, error: authError } = useAuth();

  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [role, setRole] = useState<AppRole>('student');
  const [submitting, setSubmitting] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setLocalError(null);

    try {
      if (mode === 'signin') {
        const res = await login(email, password);
        if (res.success) {
          onLoginSuccess();
          onClose();
        } else {
          setLocalError(res.error || tr('Login failed', 'लॉगिन विफल रहा', 'لاگ ان ناکام رہا'));
        }
      } else {
        const res = await signUp(email, password, fullName, role);
        if (res.success) {
          onLoginSuccess();
          onClose();
        } else {
          setLocalError(res.error || tr('Signup failed', 'पंजीकरण विफल रहा', 'رجسٹریشن ناکام رہی'));
        }
      }
    } catch (err: any) {
      setLocalError(err?.message || tr('Authentication error', 'प्रमाणीकरण त्रुटि', 'توثیقی خرابی'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleQuickDemoRole = (selectedRole: AppRole) => {
    switchDemoRoleForPreview(selectedRole);
    onLoginSuccess();
    onClose();
  };

  const demoRoles: { role: ActiveAppRole; label: string; desc: string }[] = [
    { role: 'president', label: tr('President', 'अध्यक्ष (President)', 'صدرِ محترم (President)'), desc: tr('Full institutional governance & oversight', 'पूर्ण संस्थागत अधिकार व पर्यवेक्षण', 'مکمل صدارتی اختیارات و کلی سرپرستی') },
    { role: 'nazim_e_taleemaat', label: tr('Dean of Education', 'नाज़िम-ए-तालीमात (Dean)', 'ناظمِ تعلیمات (Dean)'), desc: tr('Curriculum, classes & attendance', 'पाठ्यक्रम, कक्षाएं व उपस्थिति निगरानी', 'تدریسی امور، کلاسز و حاضری کی نگرانی') },
    { role: 'teacher', label: tr('Teacher', 'शिक्षक (Teacher)', 'استاذِ محترم (Teacher)'), desc: tr('Class schedules, attendance & lectures', 'कक्षा समय-सारणी, उपस्थिति व पाठ लॉग', 'کلاس شیڈول، حاضری و لیکچر لاگ') },
    { role: 'student', label: tr('Student', 'छात्र (Student)', 'طالب علم (Student)'), desc: tr('Live classrooms & attendance', 'लाइव कक्षा मीटिंग व उपस्थिति', 'لائیو کلاس میٹنگ و حاضری') },
    { role: 'alima', label: tr('Alima Section', 'बनात विभाग (Alima)', 'شعبۂ بنات (Alima)'), desc: tr('5-year Alima program & women wing', '५ वर्षीय कोर्स एवं छात्रा विभाग', '۵ سالہ کورس اور طالبات سیکشن') },
    { role: 'parent', label: tr('Parent / Guardian', 'अभिभावक (Parent)', 'سرپرست / والدین (Parent)'), desc: tr('Children attendance, classes & fees', 'बच्चों की उपस्थिति, कक्षाएं व शुल्क', 'بچوں کی حاضری، کلاسز و فیس') },
    { role: 'accountant', label: tr('Accountant', 'लेखापाल (Accountant)', 'محاسب (Accountant)'), desc: tr('Fees register, receipts & zakat', 'शुल्क रजिस्टर, रसीदें व ज़कात', 'فیس رجسٹر، رسیدات و زکوٰۃ') }
  ];

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div dir={direction} className={`bg-white rounded-3xl max-w-md w-full shadow-2xl border border-slate-200 p-6 sm:p-8 space-y-6 animate-in fade-in zoom-in-95 duration-200 ${fontClass}`}>
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 pb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-850 text-gold-400 flex items-center justify-center shadow">
              <User className="w-5 h-5" />
            </div>
            <div>
              <h3 className={`text-xl font-bold ${fontClass} text-emerald-950`}>
                {mode === 'signin'
                  ? tr('Portal Login', 'पोर्टल लॉगिन', 'پورٹل لاگ ان')
                  : tr('Create Account', 'नया खाता बनाएँ', 'نیا اکاؤنٹ بنائیں')}
              </h3>
              <p
                dir={language === 'ur' ? 'rtl' : direction}
                lang={language}
                className={language === 'ur' ? 'urdu-brand-name text-sm text-slate-600 font-semibold' : 'text-xs text-slate-500'}
              >
                {t('madrasa_name')}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-600 font-bold"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Mode Toggle */}
        <div className="flex rounded-xl bg-slate-100 p-1 text-xs font-semibold">
          <button
            onClick={() => setMode('signin')}
            className={`flex-1 py-1.5 rounded-lg transition-all ${
              mode === 'signin' ? 'bg-white text-emerald-950 shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {tr('Sign In', 'साइन इन', 'لاگ ان')}
          </button>
          <button
            onClick={() => setMode('signup')}
            className={`flex-1 py-1.5 rounded-lg transition-all ${
              mode === 'signup' ? 'bg-white text-emerald-950 shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {tr('Sign Up', 'पंजीकरण (Sign Up)', 'رجسٹریشن')}
          </button>
        </div>

        {(localError || authError) && (
          <div className="p-3 bg-red-50 text-red-700 rounded-xl border border-red-200 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{localError || authError}</span>
          </div>
        )}

        {/* Real Form */}
        <form onSubmit={handleSubmit} className="space-y-3.5 text-xs sm:text-sm">
          {mode === 'signup' && (
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                {tr('Full Name *', 'पूरा नाम *', 'پورا نام *')}
              </label>
              <input
                type="text"
                required
                value={fullName}
                onChange={e => setFullName(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-600"
                placeholder="Muhammad Umar"
              />
            </div>
          )}

          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              {tr('Email Address *', 'ईमेल पता *', 'ای میل ایڈریس *')}
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 absolute start-3 top-2.5" />
              <input
                type="email"
                required
                value={email}
                onChange={e => setEmail(e.target.value)}
                className="w-full ps-9 pe-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-600"
                placeholder="name@domain.example"
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              {tr('Password *', 'पासवर्ड *', 'پاس ورڈ *')}
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute start-3 top-2.5" />
              <input
                type="password"
                required
                value={password}
                onChange={e => setPassword(e.target.value)}
                className="w-full ps-9 pe-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-600"
                placeholder="••••••••"
              />
            </div>
          </div>

          {mode === 'signup' && (
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                {tr('Account Role *', 'खाता भूमिका (Role) *', 'رول منتخب کریں *')}
              </label>
              <select
                value={role}
                onChange={e => setRole(e.target.value as AppRole)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-600 text-xs"
              >
                <option value="student">{tr('Student', 'छात्र (Student)', 'طالب علم (Student)')}</option>
                <option value="teacher">{tr('Teacher', 'शिक्षक (Teacher)', 'استاذ (Teacher)')}</option>
                <option value="alima">{tr('Alima Section', 'छात्रा / आलिमा (Alima Section)', 'طالبہ / معلّمہ (Alima Section)')}</option>
                <option value="parent">{tr('Parent', 'अभिभावक (Parent)', 'سرپرست (Parent)')}</option>
              </select>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 bg-emerald-850 hover:bg-emerald-900 disabled:bg-slate-400 text-white font-bold rounded-xl shadow transition-colors flex items-center justify-center gap-2"
          >
            {submitting ? (
              <span>{tr('Processing...', 'प्रक्रिया चल रही है...', 'براہ کرم انتظار فرمائیں...')}</span>
            ) : mode === 'signin' ? (
              <>
                <LogIn className="w-4 h-4 text-gold-400" />
                <span>{tr('Sign In', 'लॉगिन करें', 'لاگ ان کریں')}</span>
              </>
            ) : (
              <>
                <UserPlus className="w-4 h-4 text-gold-400" />
                <span>{tr('Sign Up', 'खाता बनाएँ', 'اکاؤنٹ بنائیں')}</span>
              </>
            )}
          </button>
        </form>

        {/* Instant Role Preview Section — strictly hidden in production */}
        {canUseDemoPreview && (
          <div className="pt-3 border-t border-slate-100 space-y-2">
            <div className="flex items-center gap-1.5 text-xs text-slate-600 font-semibold">
              <Sparkles className="w-3.5 h-3.5 text-amber-500" />
              <span>{tr('Instant Role Dashboard Test (Dev/Preview Only):', 'त्वरित डैशबोर्ड परीक्षण (Dev/Preview):', 'فوری معائنہ ڈیش بورڈ (Dev/Preview Only):')}</span>
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {demoRoles.map(dr => (
                <button
                  key={dr.role}
                  onClick={() => handleQuickDemoRole(dr.role)}
                  className="p-2 rounded-lg border border-slate-200 bg-slate-50/60 hover:bg-emerald-50 hover:border-emerald-300 text-start transition-colors text-[11px]"
                >
                  <div className="font-bold text-slate-800 line-clamp-1">{dr.label}</div>
                  <div className="text-[10px] text-slate-500">{dr.desc}</div>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
