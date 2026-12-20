import React, { useState } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import { ActiveAppRole } from '../types';
import { LanguageSelector } from './common/LanguageSelector';
import {
  BookOpen,
  User,
  LogOut,
  Calendar,
  HeartHandshake,
  Radio,
  Menu,
  X,
  ShieldCheck,
  GraduationCap,
  Video,
  MapPin,
  CheckSquare,
  Coins,
  Sparkles,
  Layers,
  ChevronDown,
  Award,
  Compass
} from 'lucide-react';

interface NavbarProps {
  onOpenAdmission: () => void;
  onOpenZakat: () => void;
  onOpenAuth: () => void;
  onOpenSidebar?: () => void;
  currentTab: string;
  setCurrentTab: (tab: string) => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  onOpenAdmission,
  onOpenZakat,
  onOpenAuth,
  onOpenSidebar,
  currentTab,
  setCurrentTab
}) => {
  const { language, direction, fontClass, t, pickText, formatNumber } = useLanguage();
  const { isAuthenticated, profile, role, canUseDemoPreview, logout, switchDemoRoleForPreview, clearDemoRole } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [roleSwitcherOpen, setRoleSwitcherOpen] = useState(false);

  const rolesList: { role: ActiveAppRole; label: string }[] = [
    { role: 'president', label: pickText('President', 'अध्यक्ष (सदर)', 'صدرِ محترم (President)') },
    { role: 'nazim_e_taleemaat', label: pickText('Academic Dean (Nazim)', 'शिक्षा निदेशक (नाज़िम)', 'ناظمِ تعلیمات (Nazim)') },
    { role: 'teacher', label: pickText('Teacher / Ustad', 'शिक्षक / उस्ताद', 'استاذِ محترم (Teacher)') },
    { role: 'student', label: pickText('Student', 'छात्र (तालिब-ए-इल्म)', 'طالب علم (Student)') },
    { role: 'alima', label: pickText('Alima Section (Girls)', 'आलिमा विभाग (छात्राएं)', 'شعبۂ بنات (Alima)') },
    { role: 'parent', label: pickText('Parent / Guardian', 'अभिभावक (Parent)', 'والدین / سرپرست (Parent)') },
    { role: 'accountant', label: pickText('Accountant / Fee Desk', 'लेखाकार / शुल्क विभाग', 'محاسب / فیس کاؤنٹر') }
  ];

  const isClassesBranchActive = [
    'online_classes',
    'offline_classes',
    'online_attendance',
    'offline_attendance'
  ].includes(currentTab);

  const isAcademicsGroupActive = [
    'live_halaqah',
    'timetable',
    'prayer_times',
    'books_syllabus',
    'free_lessons',
    'programs_media',
    'students_directory',
    'teachers_directory'
  ].includes(currentTab);

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-emerald-900/10 shadow-sm">
      {/* Top Bar with Islamic Calligraphy, Language Selector & Role Tester */}
      <div className="bg-emerald-950 text-emerald-100 text-xs py-1.5 px-3 sm:px-4">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="font-arabic text-sm text-gold-400 font-bold whitespace-nowrap">
              بِسْمِ اللهِ الرَّحْمٰنِ الرَّحِيمِ
            </span>
            <span className="hidden md:inline text-emerald-500">|</span>
            <span className={`hidden md:inline text-emerald-200 truncate ${fontClass}`}>
              {pickText(
                'Center for Classical Islamic Sciences & Hifz-ul-Quran',
                'इस्लामी विज्ञान एवं हिफ़्ज़-उल-क़ुरआन केंद्र',
                'مرکز علومِ اسلامیہ، حفظ القرآن و دورۂ حدیث شریف'
              )}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2 sm:gap-3 min-w-0 max-w-full">
            {/* Trilingual Language Switcher (English | हिंदी | اردو) */}
            <LanguageSelector variant="dark" />

            {/* Quick Role Tester — strictly visible in isolated dev/preview environments only */}
            {canUseDemoPreview && (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setRoleSwitcherOpen(!roleSwitcherOpen)}
                  className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-600/30 text-amber-200 hover:bg-amber-600/50 text-xs transition-colors max-w-full ${fontClass}`}
                  title={pickText('Switch Preview Role', 'रोल बदलें', 'رول تبدیل کریں')}
                >
                  <ShieldCheck className="w-3.5 h-3.5 text-gold-400 shrink-0" />
                  <span className="truncate">
                    {role
                      ? t(`role_${role}`)
                      : pickText('Switch Role', 'रोल चुनें', 'رول تبدیل کریں')}
                  </span>
                </button>

                {roleSwitcherOpen && (
                  <div
                    className={`absolute ${
                      direction === 'rtl' ? 'left-0' : 'right-0'
                    } mt-1.5 w-64 bg-white rounded-xl shadow-xl border border-slate-200 py-2 z-50 text-slate-800 text-xs`}
                  >
                    <div className="px-3 py-1.5 font-semibold text-emerald-900 border-b border-slate-100 mb-1 flex justify-between items-center gap-2">
                      <span className={fontClass}>
                        {pickText('Select Preview Role (Dev)', 'परीक्षण हेतु रोल चुनें', 'معائنہ کیلئے رول منتخب کریں')}
                      </span>
                      {role && (
                        <button
                          type="button"
                          onClick={() => {
                            clearDemoRole();
                            setRoleSwitcherOpen(false);
                          }}
                          className="text-red-600 hover:underline text-[11px] font-sans"
                        >
                          {t('reset')}
                        </button>
                      )}
                    </div>
                    {rolesList.map(r => (
                      <button
                        type="button"
                        key={r.role}
                        onClick={() => {
                          switchDemoRoleForPreview(r.role);
                          setRoleSwitcherOpen(false);
                          setCurrentTab('dashboard');
                        }}
                        className={`w-full text-start px-3 py-2 hover:bg-emerald-50 flex items-center justify-between gap-2 ${fontClass} ${
                          role === r.role ? 'bg-emerald-100 font-bold text-emerald-950' : ''
                        }`}
                      >
                        <span>{r.label}</span>
                        {role === r.role && <span className="text-emerald-700 font-bold font-sans">✓</span>}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Main Navbar */}
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between min-h-[4.5rem] py-2 gap-x-3 gap-y-1">
          {/* Logo & Madrasa Identity */}
          <div
            className="flex items-center gap-2.5 sm:gap-3 cursor-pointer group shrink-0 min-w-0 py-1"
            onClick={() => setCurrentTab('home')}
          >
            <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-xl bg-gradient-to-br from-emerald-800 to-emerald-950 flex items-center justify-center text-white shadow-md border-2 border-gold-400 group-hover:scale-105 transition-transform shrink-0">
              <BookOpen className="w-6 h-6 text-gold-400" />
            </div>

            {/* Separate Block-Level Containers for Institution Name and Subtitle */}
            <div className="flex flex-col justify-center min-w-0 select-text overflow-visible">
              <div className="block pb-0.5">
                <h1
                  dir={language === 'ur' ? 'rtl' : direction}
                  lang={language}
                  className={`text-base sm:text-lg md:text-xl font-bold text-emerald-950 whitespace-nowrap ${
                    language === 'ur'
                      ? 'urdu-brand-name header-brand-urdu-title pt-0.5 pb-1 px-0.5 drop-shadow-sm'
                      : `${fontClass} tracking-tight leading-normal`
                  }`}
                >
                  {t('madrasa_name')}
                </h1>
              </div>

              <div className="block pt-1 border-t border-emerald-900/10">
                <p
                  dir={direction}
                  className={`text-[11px] sm:text-xs text-emerald-850 font-medium whitespace-nowrap truncate max-w-[180px] sm:max-w-xs md:max-w-sm ${
                    language === 'ur' ? 'header-brand-urdu-sub py-0.5' : `${fontClass} leading-snug`
                  }`}
                >
                  {t('madrasa_sub')}
                </p>
              </div>
            </div>
          </div>

          {/* Desktop Navigation Links — Cleanly Grouped to Prevent Horizontal Overflow */}
          <nav className={`hidden xl:flex order-3 basis-full flex-wrap items-center justify-center gap-1 2xl:gap-1.5 text-[13px] 2xl:text-sm font-medium border-t border-emerald-900/10 pt-1.5 pb-1 ${fontClass}`}>
            <button
              type="button"
              onClick={() => setCurrentTab('home')}
              className={`px-2.5 py-2 rounded-lg transition-colors whitespace-nowrap ${
                currentTab === 'home'
                  ? 'bg-emerald-100/80 text-emerald-900 font-bold'
                  : 'text-slate-700 hover:bg-slate-100'
              }`}
            >
              {t('nav_home')}
            </button>

            <button
              type="button"
              onClick={() => setCurrentTab('courses')}
              className={`px-2.5 py-2 rounded-lg transition-colors whitespace-nowrap ${
                currentTab === 'courses'
                  ? 'bg-emerald-100/80 text-emerald-900 font-bold'
                  : 'text-slate-700 hover:bg-slate-100'
              }`}
            >
              {t('nav_courses')}
            </button>

            <button
              type="button"
              onClick={() => setCurrentTab('classes_directory')}
              className={`px-2.5 py-2 rounded-lg transition-all flex items-center gap-1.5 whitespace-nowrap font-bold shadow-sm ${
                currentTab === 'classes_directory'
                  ? 'bg-gradient-to-r from-emerald-850 to-emerald-950 text-gold-300 ring-2 ring-gold-400'
                  : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-950 border border-emerald-300'
              }`}
            >
              <Layers className="w-4 h-4 text-emerald-700 shrink-0" />
              <span>{t('nav_classes_directory')}</span>
            </button>

            {/* Classes & Attendance Dropdown */}
            <div className="relative group">
              <button
                type="button"
                className={`px-2.5 py-2 rounded-lg transition-colors flex items-center gap-1 whitespace-nowrap ${
                  isClassesBranchActive
                    ? 'bg-emerald-100 text-emerald-950 font-bold ring-1 ring-emerald-500/30'
                    : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                <CheckSquare className="w-4 h-4 text-emerald-700 shrink-0" />
                <span>{t('nav_attendance')}</span>
                <ChevronDown className="w-3.5 h-3.5 opacity-70" />
              </button>
              <div
                className={`absolute ${
                  direction === 'rtl' ? 'right-0' : 'left-0'
                } top-full pt-1 w-60 hidden group-hover:block group-focus-within:block z-50`}
              >
                <div className="bg-white rounded-2xl shadow-xl border border-slate-200 py-2">
                  <button
                    type="button"
                    onClick={() => setCurrentTab('online_classes')}
                    className={`w-full text-start px-4 py-2 hover:bg-teal-50 text-xs font-bold flex items-center gap-2 transition-colors ${
                      currentTab === 'online_classes' ? 'bg-teal-100 text-teal-950' : 'text-teal-900'
                    }`}
                  >
                    <Video className="w-3.5 h-3.5 text-teal-600 shrink-0" />
                    <span>{t('nav_online_classes')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setCurrentTab('offline_classes')}
                    className={`w-full text-start px-4 py-2 hover:bg-amber-50 text-xs font-bold flex items-center gap-2 transition-colors ${
                      currentTab === 'offline_classes' ? 'bg-amber-100 text-amber-950' : 'text-amber-900'
                    }`}
                  >
                    <MapPin className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                    <span>{t('nav_offline_classes')}</span>
                  </button>
                  <div className="my-1 border-t border-slate-100" />
                  <button
                    type="button"
                    onClick={() => setCurrentTab('online_attendance')}
                    className={`w-full text-start px-4 py-2 hover:bg-teal-50 text-xs font-bold flex items-center gap-2 transition-colors ${
                      currentTab === 'online_attendance' ? 'bg-teal-100 text-teal-950' : 'text-teal-900'
                    }`}
                  >
                    <CheckSquare className="w-3.5 h-3.5 text-teal-600 shrink-0" />
                    <span>{t('nav_online_attendance')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setCurrentTab('offline_attendance')}
                    className={`w-full text-start px-4 py-2 hover:bg-amber-50 text-xs font-bold flex items-center gap-2 transition-colors ${
                      currentTab === 'offline_attendance' ? 'bg-amber-100 text-amber-950' : 'text-amber-900'
                    }`}
                  >
                    <CheckSquare className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                    <span>{t('nav_offline_attendance')}</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Academics, Directories & Programs Dropdown */}
            <div className="relative group">
              <button
                type="button"
                className={`px-2.5 py-2 rounded-lg transition-colors flex items-center gap-1 whitespace-nowrap ${
                  isAcademicsGroupActive
                    ? 'bg-emerald-100 text-emerald-950 font-bold ring-1 ring-emerald-500/30'
                    : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                <BookOpen className="w-4 h-4 text-emerald-700 shrink-0" />
                <span>{pickText('Academics', 'शैक्षणिक', 'تعلیمی امور')}</span>
                <ChevronDown className="w-3.5 h-3.5 opacity-70" />
              </button>
              <div
                className={`absolute ${
                  direction === 'rtl' ? 'right-0' : 'left-0'
                } top-full pt-1 w-64 hidden group-hover:block group-focus-within:block z-50`}
              >
                <div className="bg-white rounded-2xl shadow-xl border border-slate-200 py-2">
                  <button
                    type="button"
                    onClick={() => setCurrentTab('timetable')}
                    className={`w-full text-start px-4 py-2 hover:bg-emerald-50 text-xs font-bold flex items-center gap-2 ${
                      currentTab === 'timetable' ? 'bg-emerald-100 text-emerald-950' : 'text-slate-700'
                    }`}
                  >
                    <Calendar className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                    <span>{t('nav_timetable')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setCurrentTab('prayer_times')}
                    className={`w-full text-start px-4 py-2 hover:bg-emerald-50 text-xs font-bold flex items-center gap-2 ${
                      currentTab === 'prayer_times' ? 'bg-emerald-100 text-emerald-950' : 'text-emerald-900'
                    }`}
                  >
                    <Compass className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                    <span>{t('nav_prayer_times')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setCurrentTab('books_syllabus')}
                    className={`w-full text-start px-4 py-2 hover:bg-emerald-50 text-xs font-bold flex items-center gap-2 ${
                      currentTab === 'books_syllabus' ? 'bg-emerald-100 text-emerald-950' : 'text-slate-700'
                    }`}
                  >
                    <BookOpen className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                    <span>{t('nav_books_syllabus')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setCurrentTab('free_lessons')}
                    className={`w-full text-start px-4 py-2 hover:bg-amber-50 text-xs font-bold flex items-center gap-2 ${
                      currentTab === 'free_lessons' ? 'bg-amber-100 text-amber-950' : 'text-slate-700'
                    }`}
                  >
                    <Sparkles className="w-3.5 h-3.5 text-gold-600 shrink-0" />
                    <span>{t('nav_free_lessons')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setCurrentTab('live_halaqah')}
                    className={`w-full text-start px-4 py-2 hover:bg-rose-50 text-xs font-bold flex items-center gap-2 ${
                      currentTab === 'live_halaqah' ? 'bg-rose-100 text-rose-950' : 'text-rose-700'
                    }`}
                  >
                    <Radio className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                    <span>{t('nav_live_halaqah')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setCurrentTab('programs_media')}
                    className={`w-full text-start px-4 py-2 hover:bg-amber-50 text-xs font-bold flex items-center gap-2 ${
                      currentTab === 'programs_media' ? 'bg-amber-100 text-amber-950' : 'text-slate-700'
                    }`}
                  >
                    <Calendar className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                    <span>{t('nav_programs_media')}</span>
                  </button>
                  <div className="my-1 border-t border-slate-100" />
                  <button
                    type="button"
                    onClick={() => setCurrentTab('students_directory')}
                    className={`w-full text-start px-4 py-2 hover:bg-emerald-50 text-xs font-bold flex items-center justify-between gap-2 ${
                      currentTab === 'students_directory' ? 'bg-emerald-100 text-emerald-950' : 'text-emerald-900'
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <GraduationCap className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                      <span>{t('nav_students_directory')}</span>
                    </span>
                    <span className="text-[10px] font-mono bg-emerald-100 text-emerald-800 px-1.5 py-0.5 rounded">
                      {formatNumber(5000)}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setCurrentTab('teachers_directory')}
                    className={`w-full text-start px-4 py-2 hover:bg-amber-50 text-xs font-bold flex items-center justify-between gap-2 ${
                      currentTab === 'teachers_directory' ? 'bg-amber-100 text-amber-950' : 'text-amber-900'
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <Award className="w-3.5 h-3.5 text-amber-700 shrink-0" />
                      <span>{t('nav_teachers_directory')}</span>
                    </span>
                    <span className="text-[10px] font-mono bg-amber-100 text-amber-800 px-1.5 py-0.5 rounded">
                      {formatNumber(2000)}
                    </span>
                  </button>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setCurrentTab('fees_donations')}
              className={`px-2.5 py-2 rounded-lg transition-colors flex items-center gap-1.5 whitespace-nowrap ${
                currentTab === 'fees_donations'
                  ? 'bg-emerald-100 text-emerald-950 font-bold'
                  : 'text-slate-700 hover:bg-slate-100'
              }`}
            >
              <HeartHandshake className="w-4 h-4 text-emerald-700 shrink-0" />
              <span>{t('nav_fees_donations')}</span>
            </button>

            <button
              type="button"
              onClick={onOpenAdmission}
              className="px-2.5 py-2 rounded-lg text-emerald-800 hover:bg-emerald-50 transition-colors flex items-center gap-1 font-semibold whitespace-nowrap"
            >
              <GraduationCap className="w-4 h-4 text-emerald-700 shrink-0" />
              <span>{t('nav_admissions')}</span>
            </button>

            <button
              type="button"
              onClick={onOpenZakat}
              className="px-2.5 py-2 rounded-lg text-amber-800 hover:bg-amber-50 transition-colors flex items-center gap-1 font-semibold whitespace-nowrap"
            >
              <Coins className="w-4 h-4 text-amber-600 shrink-0" />
              <span>{t('nav_quick_donation')}</span>
            </button>
          </nav>

          {/* User Auth / Dashboard Button & Sidebar Trigger */}
          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            {onOpenSidebar && (
              <button
                type="button"
                onClick={onOpenSidebar}
                className="hidden sm:flex items-center gap-1.5 px-2.5 sm:px-3 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-950 text-xs font-extrabold transition-all border border-emerald-300 shadow-sm whitespace-nowrap"
                title={t('nav_sidebar_menu')}
              >
                <Menu className="w-4 h-4 text-emerald-800 shrink-0" />
                <span className={`${fontClass} hidden sm:inline`}>{t('nav_sidebar_menu')}</span>
              </button>
            )}

            <div className="hidden sm:flex items-center gap-2">
              {isAuthenticated ? (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setCurrentTab('dashboard')}
                    className={`flex items-center gap-2 px-3.5 py-2 bg-emerald-850 hover:bg-emerald-900 text-white rounded-lg shadow-sm text-xs sm:text-sm font-medium transition-colors whitespace-nowrap ${fontClass}`}
                  >
                    <User className="w-4 h-4 text-gold-400 shrink-0" />
                    <span>{profile?.full_name ? profile.full_name.split(' ')[0] : t('nav_dashboard')}</span>
                    {role && (
                      <span className="text-[11px] bg-emerald-950/60 text-gold-300 px-1.5 py-0.5 rounded">
                        {t(`role_${role}`)}
                      </span>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={logout}
                    className="p-2 text-slate-500 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                    title={t('nav_logout')}
                  >
                    <LogOut className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={onOpenAuth}
                  className={`flex items-center gap-2 px-3.5 py-2 border border-emerald-800 text-emerald-900 hover:bg-emerald-50 rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap ${fontClass}`}
                >
                  <User className="w-4 h-4 text-emerald-700 shrink-0" />
                  <span>{t('nav_portal')}</span>
                </button>
              )}
            </div>

            {/* Mobile menu trigger */}
            <div className="xl:hidden flex items-center">
              <button
                type="button"
                onClick={() => (onOpenSidebar ? onOpenSidebar() : setMobileMenuOpen(!mobileMenuOpen))}
                className="p-2 rounded-lg text-slate-700 hover:bg-slate-100"
                aria-label="Toggle navigation menu"
              >
                {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Fallback Mobile Drawer when onOpenSidebar isn't provided */}
      {mobileMenuOpen && (
        <div className={`xl:hidden border-t border-slate-200 bg-white px-4 pt-3 pb-6 space-y-2 shadow-lg ${fontClass}`}>
          <div className="pb-2 mb-2 border-b border-slate-100 flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500">
              {pickText('Language', 'भाषा', 'زبان')}
            </span>
            <LanguageSelector variant="compact" />
          </div>

          <button
            type="button"
            onClick={() => { setCurrentTab('home'); setMobileMenuOpen(false); }}
            className="w-full text-start py-2 px-3 rounded hover:bg-slate-50 text-slate-800 font-medium"
          >
            {t('nav_home')}
          </button>
          <button
            type="button"
            onClick={() => { setCurrentTab('courses'); setMobileMenuOpen(false); }}
            className="w-full text-start py-2 px-3 rounded hover:bg-slate-50 text-slate-800 font-medium"
          >
            {t('nav_courses')}
          </button>

          <button
            type="button"
            onClick={() => { setCurrentTab('classes_directory'); setMobileMenuOpen(false); }}
            className="w-full text-start py-2.5 px-3 rounded-xl bg-gradient-to-r from-emerald-100 to-emerald-50 text-emerald-950 font-extrabold flex items-center justify-between border-2 border-emerald-400 shadow-sm"
          >
            <span className="flex items-center gap-2">
              <Layers className="w-4 h-4 text-emerald-800" />
              <span>{t('nav_classes_directory')}</span>
            </span>
            <span className="text-[10px] px-2 py-0.5 rounded-full bg-gold-400 text-slate-950 font-bold">
              {pickText('+ Add Class', '+ नई कक्षा', '+ نئی کلاس')}
            </span>
          </button>

          <button
            type="button"
            onClick={() => { setCurrentTab('students_directory'); setMobileMenuOpen(false); }}
            className="w-full text-start py-2 px-3 rounded hover:bg-emerald-50 text-emerald-950 font-medium flex items-center justify-between"
          >
            <span className="flex items-center gap-2">
              <GraduationCap className="w-4 h-4 text-emerald-700" />
              <span>{t('nav_students_directory')}</span>
            </span>
            <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-bold font-mono">
              {formatNumber(5000)}
            </span>
          </button>

          <button
            type="button"
            onClick={() => { setCurrentTab('teachers_directory'); setMobileMenuOpen(false); }}
            className="w-full text-start py-2 px-3 rounded hover:bg-amber-50 text-amber-950 font-medium flex items-center justify-between"
          >
            <span className="flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-amber-700" />
              <span>{t('nav_teachers_directory')}</span>
            </span>
            <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 font-bold font-mono">
              {formatNumber(2000)}
            </span>
          </button>

          <button
            type="button"
            onClick={() => { setCurrentTab('online_classes'); setMobileMenuOpen(false); }}
            className="w-full text-start py-2 px-3 rounded hover:bg-teal-50 text-teal-850 font-medium flex items-center gap-2"
          >
            <Video className="w-4 h-4 text-teal-600" />
            <span>{t('nav_online_classes')}</span>
          </button>
          <button
            type="button"
            onClick={() => { setCurrentTab('offline_classes'); setMobileMenuOpen(false); }}
            className="w-full text-start py-2 px-3 rounded hover:bg-amber-50 text-amber-900 font-medium flex items-center gap-2"
          >
            <MapPin className="w-4 h-4 text-amber-600" />
            <span>{t('nav_offline_classes')}</span>
          </button>
          <button
            type="button"
            onClick={() => { setCurrentTab('online_attendance'); setMobileMenuOpen(false); }}
            className="w-full text-start py-2 px-3 rounded hover:bg-teal-50 text-teal-900 font-medium flex items-center gap-2"
          >
            <CheckSquare className="w-4 h-4 text-teal-600" />
            <span>{t('nav_online_attendance')}</span>
          </button>
          <button
            type="button"
            onClick={() => { setCurrentTab('offline_attendance'); setMobileMenuOpen(false); }}
            className="w-full text-start py-2 px-3 rounded hover:bg-amber-50 text-amber-900 font-medium flex items-center gap-2"
          >
            <CheckSquare className="w-4 h-4 text-amber-600" />
            <span>{t('nav_offline_attendance')}</span>
          </button>
          <button
            type="button"
            onClick={() => { setCurrentTab('live_halaqah'); setMobileMenuOpen(false); }}
            className="w-full text-start py-2 px-3 rounded hover:bg-rose-50 text-rose-700 font-medium flex items-center gap-2"
          >
            <Radio className="w-4 h-4 text-rose-600" />
            <span>{t('nav_live_halaqah')}</span>
          </button>
          <button
            type="button"
            onClick={() => { setCurrentTab('timetable'); setMobileMenuOpen(false); }}
            className="w-full text-start py-2 px-3 rounded hover:bg-slate-50 text-slate-800 font-medium"
          >
            {t('nav_timetable')}
          </button>
          <button
            type="button"
            onClick={() => { setCurrentTab('prayer_times'); setMobileMenuOpen(false); }}
            className="w-full text-start py-2 px-3 rounded hover:bg-emerald-50 text-emerald-900 font-semibold flex items-center gap-2"
          >
            <Compass className="w-4 h-4 text-emerald-700" />
            <span>{t('nav_prayer_times')}</span>
          </button>
          <button
            type="button"
            onClick={() => { setCurrentTab('books_syllabus'); setMobileMenuOpen(false); }}
            className="w-full text-start py-2 px-3 rounded hover:bg-emerald-50 text-emerald-900 font-medium flex items-center gap-2"
          >
            <BookOpen className="w-4 h-4 text-emerald-700" />
            <span>{t('nav_books_syllabus')}</span>
          </button>
          <button
            type="button"
            onClick={() => { setCurrentTab('free_lessons'); setMobileMenuOpen(false); }}
            className="w-full text-start py-2 px-3 rounded hover:bg-gold-50 text-slate-900 font-medium flex items-center gap-2"
          >
            <Sparkles className="w-4 h-4 text-gold-600" />
            <span>{t('nav_free_lessons')}</span>
          </button>
          <button
            type="button"
            onClick={() => { setCurrentTab('programs_media'); setMobileMenuOpen(false); }}
            className="w-full text-start py-2 px-3 rounded hover:bg-amber-50 text-amber-900 font-medium flex items-center gap-2"
          >
            <Calendar className="w-4 h-4 text-amber-600" />
            <span>{t('nav_programs_media')}</span>
          </button>
          <button
            type="button"
            onClick={() => { setCurrentTab('fees_donations'); setMobileMenuOpen(false); }}
            className="w-full text-start py-2 px-3 rounded hover:bg-emerald-50 text-emerald-900 font-medium flex items-center gap-2"
          >
            <HeartHandshake className="w-4 h-4 text-emerald-700" />
            <span>{t('nav_fees_donations')}</span>
          </button>
          <button
            type="button"
            onClick={() => { onOpenAdmission(); setMobileMenuOpen(false); }}
            className="w-full text-start py-2 px-3 rounded hover:bg-emerald-50 text-emerald-800 font-medium"
          >
            {t('nav_admissions')}
          </button>
          <button
            type="button"
            onClick={() => { onOpenZakat(); setMobileMenuOpen(false); }}
            className="w-full text-start py-2 px-3 rounded hover:bg-amber-50 text-amber-800 font-medium"
          >
            {t('nav_quick_donation')}
          </button>

          <div className="pt-2 border-t border-slate-100">
            {isAuthenticated ? (
              <div className="space-y-2">
                <button
                  type="button"
                  onClick={() => { setCurrentTab('dashboard'); setMobileMenuOpen(false); }}
                  className="w-full py-2 px-3 bg-emerald-800 text-white rounded font-medium text-center"
                >
                  {t('nav_dashboard')} ({role ? t(`role_${role}`) : ''})
                </button>
                <button
                  type="button"
                  onClick={() => { logout(); setMobileMenuOpen(false); }}
                  className="w-full py-2 px-3 text-red-600 border border-red-200 rounded text-center text-sm"
                >
                  {t('nav_logout')}
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => { onOpenAuth(); setMobileMenuOpen(false); }}
                className="w-full py-2 px-3 bg-emerald-850 text-white rounded font-medium text-center"
              >
                {t('nav_portal')}
              </button>
            )}
          </div>
        </div>
      )}
    </header>
  );
};

