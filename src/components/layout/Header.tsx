import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useLanguage } from '@/contexts/LanguageContext';
import { useAuth } from '@/contexts/AuthContext';
import { InstitutionalRole } from '@/types/database';
import { 
  BookOpen, 
  Languages, 
  ShieldCheck, 
  UserCheck, 
  LogOut, 
  Home, 
  GraduationCap, 
  FileCheck2,
  ChevronDown,
  MessageSquare,
  MonitorPlay
} from 'lucide-react';

export const Header: React.FC = () => {
  const { language, toggleLanguage, t } = useLanguage();
  const { user, role, switchRole, logout } = useAuth();
  const location = useLocation();

  const [roleDropdownOpen, setRoleDropdownOpen] = useState(false);

  const rolesList: { role: InstitutionalRole; labelUr: string; labelEn: string }[] = [
    { role: 'president', labelUr: 'صدر محترم (Supreme)', labelEn: 'President (Supreme Authority)' },
    { role: 'nazim_taleemaat', labelUr: 'ناظم تعلیمات (Academic)', labelEn: 'Nazim-e-Taleemaat' },
    { role: 'nazim', labelUr: 'ناظم نگران (View-Only)', labelEn: 'Nazim (Supervisor)' },
    { role: 'campus_teacher', labelUr: 'مدرس (کیمپس)', labelEn: 'Campus Teacher' },
    { role: 'online_teacher', labelUr: 'مدرس (آن لائن)', labelEn: 'Online Teacher' },
    { role: 'alima_teacher', labelUr: 'معلمہ عالمہ کورس', labelEn: 'Alima Teacher' },
    { role: 'student', labelUr: 'طالب علم', labelEn: 'Student' },
    { role: 'parent', labelUr: 'سرپرست', labelEn: 'Parent' },
    { role: 'accountant', labelUr: 'محاسب (فیس)', labelEn: 'Accountant' },
  ];

  const isAuthority = role === 'president' || role === 'nazim_taleemaat';

  return (
    <header className="bg-gradient-to-r from-emerald-950 via-emerald-900 to-emerald-950 text-white sticky top-0 z-40 shadow-lg border-b border-amber-500/20">
      {/* Top Bar with Motto */}
      <div className="bg-black/30 px-4 py-1.5 border-b border-white/5 text-[11px] flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-amber-300 font-arabic tracking-wide">
          <span>العِلْمُ نُورٌ يَقْذِفُهُ اللهُ فِي قَلْبِ مَنْ يَشَاءُ</span>
          <span className="text-white/40 hidden md:inline">|</span>
          <span className="text-emerald-200 hidden md:inline font-sans">Knowledge is Light; Allah puts it in the heart of whom He wills.</span>
        </div>

        <div className="flex items-center gap-4 text-xs">
          <span className="text-amber-200 font-semibold">
            {t('صلاحیت: ۵,۰۰۰ طلبہ • ۲,۰۰۰ اساتذہ', 'Capacity: 5,000 Students • 2,000 Teachers')}
          </span>
          <button
            onClick={toggleLanguage}
            className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg bg-white/10 hover:bg-white/20 text-white font-medium transition-colors"
          >
            <Languages className="w-3.5 h-3.5 text-amber-400" />
            <span>{language === 'ur' ? 'English (LTR)' : 'اردو (RTL)'}</span>
          </button>
        </div>
      </div>

      {/* Main Navigation Bar */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex items-center justify-between gap-4">
        {/* Brand & Logo */}
        <Link to="/" className="flex items-center gap-3 group">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-amber-400 to-amber-600 p-0.5 shadow-md flex items-center justify-center overflow-hidden">
            <img src="/logo.svg" alt="Jamiya Hassan Bin Sabit Logo" className="w-full h-full" />
          </div>
          <div>
            <h1 className="font-urdu text-2xl font-bold tracking-tight text-amber-300 group-hover:text-amber-200 transition-colors leading-tight">
              جامعہ حسّان بن ثابتؓ
            </h1>
            <p className="text-[11px] font-semibold tracking-wider uppercase text-emerald-200">
              JAMIYA HASSAN BIN SABIT
            </p>
          </div>
        </Link>

        {/* Center Nav Links */}
        <nav className="hidden lg:flex items-center gap-1">
          <Link
            to="/"
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 transition-colors ${
              location.pathname === '/' ? 'bg-white/15 text-amber-300' : 'text-emerald-100 hover:bg-white/10'
            }`}
          >
            <Home className="w-4 h-4" />
            <span>{t('صفحۂ اول', 'Home')}</span>
          </Link>

          <Link
            to="/books"
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 transition-colors ${
              location.pathname === '/books' ? 'bg-white/15 text-amber-300' : 'text-emerald-100 hover:bg-white/10'
            }`}
          >
            <BookOpen className="w-4 h-4 text-amber-400" />
            <span>{t('کتب و نصاب', 'Books & Syllabus')}</span>
          </Link>

          {isAuthority && (
            <Link
              to="/portal/books-management"
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 transition-colors ${
                location.pathname === '/portal/books-management'
                  ? 'bg-amber-500 text-white font-bold shadow-md'
                  : 'text-amber-300 hover:bg-white/10'
              }`}
            >
              <FileCheck2 className="w-4 h-4" />
              <span>{t('نظامتِ کتب و منظوری پینل', 'Books Directorate & Approvals')}</span>
            </Link>
          )}

          <Link
            to="/attendance"
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 transition-colors ${
              location.pathname === '/attendance' ? 'bg-white/15 text-amber-300' : 'text-emerald-100 hover:bg-white/10'
            }`}
          >
            <MessageSquare className="w-4 h-4 text-emerald-400" />
            <span>{t('حاضری و واٹس ایپ', 'Attendance & WhatsApp')}</span>
          </Link>

          <Link
            to="/online-board"
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 transition-colors ${
              location.pathname === '/online-board' ? 'bg-white/15 text-amber-300' : 'text-emerald-100 hover:bg-white/10'
            }`}
          >
            <MonitorPlay className="w-4 h-4 text-sky-400" />
            <span>{t('آن لائن تختہ تحریر', 'Online Teaching Board')}</span>
          </Link>
        </nav>

        {/* User Role Switcher & Profile Badge */}
        <div className="flex items-center gap-3">
          {/* Active Role Pill with Dropdown */}
          <div className="relative">
            <button
              onClick={() => setRoleDropdownOpen(!roleDropdownOpen)}
              className="bg-black/30 hover:bg-black/40 border border-amber-500/30 px-3 py-1.5 rounded-xl flex items-center gap-2 text-xs transition-all shadow-sm"
            >
              <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <div className="text-right">
                <span className="block text-[10px] text-amber-300/80 uppercase font-sans">
                  {role ? role.replace('_', ' ') : 'Role'}
                </span>
                <span className="font-urdu font-bold text-white line-clamp-1 max-w-[130px]">
                  {user?.full_name_ur || 'صارف'}
                </span>
              </div>
              <ChevronDown className="w-3.5 h-3.5 text-amber-400" />
            </button>

            {/* Dropdown Menu */}
            {roleDropdownOpen && (
              <div className="absolute right-0 mt-2 w-64 bg-white text-slate-800 rounded-2xl shadow-2xl border border-slate-200 py-2 z-50 animate-fade-in">
                <div className="px-4 py-2 border-b border-slate-100">
                  <p className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">
                    {t('کردار تبدیل کریں (Role Simulator)', 'Switch Active Role')}
                  </p>
                  <p className="text-xs font-semibold text-emerald-950 font-urdu">
                    {user?.full_name_ur}
                  </p>
                </div>

                <div className="max-h-60 overflow-y-auto py-1">
                  {rolesList.map(item => (
                    <button
                      key={item.role}
                      onClick={() => {
                        switchRole(item.role);
                        setRoleDropdownOpen(false);
                      }}
                      className={`w-full px-4 py-2 text-left rtl:text-right text-xs flex items-center justify-between hover:bg-emerald-50 transition-colors ${
                        role === item.role ? 'bg-emerald-100/70 font-bold text-emerald-900' : 'text-slate-700'
                      }`}
                    >
                      <div>
                        <span className="font-urdu block">{item.labelUr}</span>
                        <span className="text-[10px] text-slate-400 font-sans">{item.labelEn}</span>
                      </div>
                      {role === item.role && <ShieldCheck className="w-4 h-4 text-emerald-700" />}
                    </button>
                  ))}
                </div>

                <div className="p-2 border-t border-slate-100">
                  <button
                    onClick={() => {
                      logout();
                      setRoleDropdownOpen(false);
                    }}
                    className="w-full px-3 py-1.5 text-xs text-red-600 hover:bg-red-50 rounded-xl flex items-center justify-center gap-1.5 transition-colors font-medium"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>{t('لاگ آؤٹ', 'Log Out')}</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};

