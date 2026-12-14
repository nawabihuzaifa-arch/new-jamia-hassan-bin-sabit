import React from 'react';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import { LanguageSelector } from './common/LanguageSelector';
import {
  X,
  Layers,
  Video,
  MapPin,
  CheckSquare,
  BookOpen,
  Calendar,
  Radio,
  Sparkles,
  HeartHandshake,
  GraduationCap,
  Coins,
  ShieldCheck,
  User,
  LogOut,
  ChevronRight,
  School,
  Megaphone,
  Award,
  Compass
} from 'lucide-react';

interface SidebarNavigationProps {
  isOpen: boolean;
  onClose: () => void;
  currentTab: string;
  setCurrentTab: (tab: string) => void;
  onOpenAdmission: () => void;
  onOpenZakat: () => void;
  onOpenAuth: () => void;
}

export const SidebarNavigation: React.FC<SidebarNavigationProps> = ({
  isOpen,
  onClose,
  currentTab,
  setCurrentTab,
  onOpenAdmission,
  onOpenZakat,
  onOpenAuth
}) => {
  const { language, direction, fontClass, t, pickText, formatNumber } = useLanguage();
  const { isAuthenticated, role, canUseDemoPreview, logout, switchDemoRoleForPreview } = useAuth();

  if (!isOpen) return null;

  const navigateTo = (tab: string) => {
    setCurrentTab(tab);
    onClose();
  };

  const isRtl = direction === 'rtl';

  return (
    <div className="fixed inset-0 z-50 flex justify-end animate-in fade-in duration-200">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Sidebar Drawer */}
      <aside
        dir={direction}
        className={`relative w-full max-w-sm sm:max-w-md bg-white h-full shadow-2xl flex flex-col z-10 overflow-hidden transform transition-transform duration-300 ${
          isRtl ? 'border-r border-emerald-900/20' : 'border-l border-emerald-900/20'
        }`}
      >
        {/* Drawer Header */}
        <div className="bg-gradient-to-r from-emerald-950 via-emerald-900 to-emerald-850 text-white p-5 sm:p-6 border-b-4 border-gold-500 shrink-0">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3 min-w-0">
              <div className="w-11 h-11 rounded-xl bg-emerald-900/90 border-2 border-gold-400 flex items-center justify-center text-gold-400 shadow-md shrink-0 mt-0.5">
                <BookOpen className="w-6 h-6" />
              </div>
              <div className="min-w-0 space-y-1">
                <h2
                  dir={language === 'ur' ? 'rtl' : direction}
                  lang={language}
                  className={`text-lg sm:text-xl font-bold text-white break-words ${
                    language === 'ur' ? 'urdu-brand-name' : `leading-relaxed ${fontClass}`
                  }`}
                >
                  {t('madrasa_name')}
                </h2>
                <p className={`text-xs text-emerald-200 font-medium leading-normal ${fontClass}`}>
                  {t('madrasa_sub')}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl text-emerald-200 hover:text-white hover:bg-white/10 transition-colors shrink-0"
              aria-label="Close sidebar"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Active Role & Quick Switch Banner */}
          <div className="mt-4 pt-3 border-t border-emerald-800/60 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className={`flex items-center gap-1.5 text-emerald-200 ${fontClass}`}>
              <ShieldCheck className="w-4 h-4 text-gold-400 shrink-0" />
              <span>
                {role ? (
                  <span>
                    {pickText('Active Role:', 'सक्रिय भूमिका:', 'فعال رول:')}{' '}
                    <strong className="text-gold-300 font-bold">{t(`role_${role}`)}</strong>
                  </span>
                ) : (
                  <span className="text-slate-300">
                    {pickText('Guest / Visitor', 'अतिथि / आगंतुक', 'بطورِ مہمان (Guest)')}
                  </span>
                )}
              </span>
            </div>

            {canUseDemoPreview && role !== 'president' && (
              <button
                type="button"
                onClick={() => {
                  switchDemoRoleForPreview('president');
                  setCurrentTab('dashboard');
                  onClose();
                }}
                className={`px-2.5 py-1 bg-gold-500 hover:bg-gold-400 text-slate-950 rounded-lg font-bold text-[11px] shadow-sm transition-colors flex items-center gap-1 whitespace-nowrap ${fontClass}`}
              >
                <span>
                  {pickText('Test as President', 'सदर के रूप में देखें', 'صدر رول سوئچ')}
                </span>
              </button>
            )}
          </div>
        </div>

        {/* Scrollable Navigation Body */}
        <div className={`flex-1 overflow-y-auto p-4 sm:p-5 space-y-6 ${fontClass}`}>
          {/* SECTION: CLASSES MANAGEMENT & DIRECTORIES */}
          <div>
            <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-2">
              {pickText(
                'Class Management & Directories',
                'कक्षा प्रबंधन व निर्देशिका',
                'کلاسز مینجمنٹ و ڈائریکٹری'
              )}
            </div>

            <button
              type="button"
              onClick={() => navigateTo('classes_directory')}
              className={`w-full text-start p-3.5 rounded-2xl transition-all border-2 flex items-center justify-between gap-3 group shadow-sm ${
                currentTab === 'classes_directory'
                  ? 'bg-gradient-to-r from-emerald-850 to-emerald-950 text-white border-gold-400 shadow-md'
                  : 'bg-emerald-50/80 hover:bg-emerald-100/90 text-emerald-950 border-emerald-300/80'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                    currentTab === 'classes_directory'
                      ? 'bg-gold-500 text-slate-950 shadow'
                      : 'bg-emerald-850 text-gold-400 group-hover:scale-105 transition-transform'
                  }`}
                >
                  <Layers className="w-5 h-5 stroke-[2.2]" />
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-extrabold text-sm sm:text-base leading-normal">
                      {t('nav_classes_directory')}
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-gold-400/90 text-slate-950 text-[10px] font-black">
                      {pickText('+ Add Class', '+ नई कक्षा', '+ نئی کلاس')}
                    </span>
                  </div>
                  <p
                    className={`text-xs mt-0.5 leading-relaxed ${
                      currentTab === 'classes_directory' ? 'text-emerald-200' : 'text-emerald-800'
                    }`}
                  >
                    {pickText(
                      'All online, offline & custom extra classes',
                      'सभी ऑनलाइन, ऑफ़लाइन और अतिरिक्त कक्षाएं',
                      'تمام آن لائن، حضوری اور خصوصی اضافی کلاسز'
                    )}
                  </p>
                </div>
              </div>
              <ChevronRight
                className={`w-5 h-5 shrink-0 transition-transform ${
                  isRtl ? 'rotate-180 group-hover:-translate-x-1' : 'group-hover:translate-x-1'
                } ${currentTab === 'classes_directory' ? 'text-gold-400' : 'text-emerald-800'}`}
              />
            </button>

            {/* Students Directory */}
            <button
              type="button"
              onClick={() => navigateTo('students_directory')}
              className={`w-full text-start p-3 rounded-2xl transition-all border flex items-center justify-between gap-2 group mt-2 ${
                currentTab === 'students_directory'
                  ? 'bg-emerald-900 text-white border-gold-400 shadow-md'
                  : 'bg-slate-50 hover:bg-slate-100 text-slate-900 border-slate-200'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                    currentTab === 'students_directory' ? 'bg-gold-500 text-slate-950' : 'bg-emerald-100 text-emerald-800'
                  }`}
                >
                  <GraduationCap className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-xs sm:text-sm leading-normal">
                      {t('nav_students_directory')}
                    </span>
                    <span className="px-1.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                      {pickText(
                        `Cap: ${formatNumber(5000)}`,
                        `क्षमता: ${formatNumber(5000)}`,
                        `گنجائش: ${formatNumber(5000)}`
                      )}
                    </span>
                  </div>
                  <p className={`text-[11px] ${currentTab === 'students_directory' ? 'text-emerald-200' : 'text-slate-500'}`}>
                    {pickText(
                      `${formatNumber(26)} verified institutional records`,
                      `${formatNumber(26)} सत्यापित छात्र अभिलेख`,
                      `${formatNumber(26)} طلبہ تصدیق شدہ ریکارڈ`
                    )}
                  </p>
                </div>
              </div>
              <ChevronRight className={`w-4 h-4 shrink-0 ${isRtl ? 'rotate-180' : ''}`} />
            </button>

            {/* Teachers Directory */}
            <button
              type="button"
              onClick={() => navigateTo('teachers_directory')}
              className={`w-full text-start p-3 rounded-2xl transition-all border flex items-center justify-between gap-2 group mt-2 ${
                currentTab === 'teachers_directory'
                  ? 'bg-emerald-900 text-white border-gold-400 shadow-md'
                  : 'bg-slate-50 hover:bg-slate-100 text-slate-900 border-slate-200'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                    currentTab === 'teachers_directory' ? 'bg-gold-500 text-slate-950' : 'bg-amber-100 text-amber-800'
                  }`}
                >
                  <Award className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-xs sm:text-sm leading-normal">
                      {t('nav_teachers_directory')}
                    </span>
                    <span className="px-1.5 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-bold">
                      {pickText(
                        `Cap: ${formatNumber(2000)}`,
                        `क्षमता: ${formatNumber(2000)}`,
                        `گنجائش: ${formatNumber(2000)}`
                      )}
                    </span>
                  </div>
                  <p className={`text-[11px] ${currentTab === 'teachers_directory' ? 'text-emerald-200' : 'text-slate-500'}`}>
                    {pickText(
                      `${formatNumber(8)} appointed faculty members`,
                      `${formatNumber(8)} नियुक्त शिक्षक व मुअल्लिमात`,
                      `${formatNumber(8)} اساتذہ و معلمات باضابطہ`
                    )}
                  </p>
                </div>
              </div>
              <ChevronRight className={`w-4 h-4 shrink-0 ${isRtl ? 'rotate-180' : ''}`} />
            </button>
          </div>

          {/* SECTION: ACADEMIC BRANCHES & ATTENDANCE */}
          <div>
            <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-2">
              {pickText('Classes & Attendance', 'कक्षाएं एवं उपस्थिति', 'شعبہ جات و حاضری')}
            </div>

            <div className="space-y-1.5">
              <button
                type="button"
                onClick={() => navigateTo('online_classes')}
                className={`w-full text-start px-3.5 py-2.5 rounded-xl font-medium text-xs sm:text-sm flex items-center justify-between gap-2 transition-colors ${
                  currentTab === 'online_classes'
                    ? 'bg-teal-100 text-teal-950 font-bold border border-teal-300'
                    : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Video className="w-4 h-4 text-teal-600 shrink-0" />
                  <span>{t('nav_online_classes')}</span>
                </span>
                <span className="text-[10px] px-2 py-0.5 rounded bg-teal-50 text-teal-800 font-mono">
                  {pickText('Meet', 'मीट', 'میٹ')}
                </span>
              </button>

              <button
                type="button"
                onClick={() => navigateTo('offline_classes')}
                className={`w-full text-start px-3.5 py-2.5 rounded-xl font-medium text-xs sm:text-sm flex items-center justify-between gap-2 transition-colors ${
                  currentTab === 'offline_classes'
                    ? 'bg-amber-100 text-amber-950 font-bold border border-amber-300'
                    : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <MapPin className="w-4 h-4 text-amber-600 shrink-0" />
                  <span>{t('nav_offline_classes')}</span>
                </span>
                <span className="text-[10px] px-2 py-0.5 rounded bg-amber-50 text-amber-800 font-mono">
                  {pickText('Campus', 'कैंपस', 'کیمپس')}
                </span>
              </button>

              <button
                type="button"
                onClick={() => navigateTo('online_attendance')}
                className={`w-full text-start px-3.5 py-2.5 rounded-xl font-medium text-xs sm:text-sm flex items-center gap-2.5 transition-colors ${
                  currentTab === 'online_attendance'
                    ? 'bg-emerald-100 text-emerald-950 font-bold border border-emerald-300'
                    : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                <CheckSquare className="w-4 h-4 text-teal-600 shrink-0" />
                <span>{t('nav_online_attendance')}</span>
              </button>

              <button
                type="button"
                onClick={() => navigateTo('offline_attendance')}
                className={`w-full text-start px-3.5 py-2.5 rounded-xl font-medium text-xs sm:text-sm flex items-center gap-2.5 transition-colors ${
                  currentTab === 'offline_attendance'
                    ? 'bg-emerald-100 text-emerald-950 font-bold border border-emerald-300'
                    : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                <CheckSquare className="w-4 h-4 text-amber-600 shrink-0" />
                <span>{t('nav_offline_attendance')}</span>
              </button>
            </div>
          </div>

          {/* SECTION: ACADEMIC CURRICULUM & RESOURCES */}
          <div>
            <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-2">
              {pickText('Courses & Syllabus', 'पाठ्यक्रम और संसाधन', 'تعلیمی نصاب و نظام الاوقات')}
            </div>

            <div className="space-y-1.5">
              <button
                type="button"
                onClick={() => navigateTo('home')}
                className={`w-full text-start px-3.5 py-2 rounded-xl text-xs sm:text-sm flex items-center gap-2.5 transition-colors ${
                  currentTab === 'home' ? 'bg-slate-100 font-bold text-emerald-950' : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                <School className="w-4 h-4 text-slate-500 shrink-0" />
                <span>{t('nav_home')}</span>
              </button>

              <button
                type="button"
                onClick={() => navigateTo('courses')}
                className={`w-full text-start px-3.5 py-2 rounded-xl text-xs sm:text-sm flex items-center gap-2.5 transition-colors ${
                  currentTab === 'courses' ? 'bg-slate-100 font-bold text-emerald-950' : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                <BookOpen className="w-4 h-4 text-emerald-700 shrink-0" />
                <span>{t('nav_courses')}</span>
              </button>

              <button
                type="button"
                onClick={() => navigateTo('timetable')}
                className={`w-full text-start px-3.5 py-2 rounded-xl text-xs sm:text-sm flex items-center gap-2.5 transition-colors ${
                  currentTab === 'timetable' ? 'bg-slate-100 font-bold text-emerald-950' : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                <Calendar className="w-4 h-4 text-emerald-700 shrink-0" />
                <span>{t('nav_timetable')}</span>
              </button>

              <button
                type="button"
                onClick={() => navigateTo('prayer_times')}
                className={`w-full text-start px-3.5 py-2 rounded-xl text-xs sm:text-sm flex items-center gap-2.5 transition-colors ${
                  currentTab === 'prayer_times'
                    ? 'bg-emerald-100 font-bold text-emerald-950 border border-emerald-300'
                    : 'text-emerald-900 hover:bg-emerald-50 font-semibold'
                }`}
              >
                <Compass className="w-4 h-4 text-emerald-700 shrink-0" />
                <span>{t('nav_prayer_times')}</span>
              </button>

              <button
                type="button"
                onClick={() => navigateTo('books_syllabus')}
                className={`w-full text-start px-3.5 py-2 rounded-xl text-xs sm:text-sm flex items-center gap-2.5 transition-colors ${
                  currentTab === 'books_syllabus' ? 'bg-slate-100 font-bold text-emerald-950' : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                <BookOpen className="w-4 h-4 text-emerald-700 shrink-0" />
                <span>{t('nav_books_syllabus')}</span>
              </button>

              <button
                type="button"
                onClick={() => navigateTo('free_lessons')}
                className={`w-full text-start px-3.5 py-2 rounded-xl text-xs sm:text-sm flex items-center gap-2.5 transition-colors ${
                  currentTab === 'free_lessons'
                    ? 'bg-gold-50 font-bold text-slate-950 border border-gold-300'
                    : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                <Sparkles className="w-4 h-4 text-gold-600 shrink-0" />
                <span>{t('nav_free_lessons')}</span>
              </button>

              <button
                type="button"
                onClick={() => navigateTo('live_halaqah')}
                className={`w-full text-start px-3.5 py-2 rounded-xl text-xs sm:text-sm flex items-center gap-2.5 transition-colors ${
                  currentTab === 'live_halaqah' ? 'bg-rose-50 font-bold text-rose-950' : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                <Radio className="w-4 h-4 text-rose-600 animate-pulse shrink-0" />
                <span>{t('nav_live_halaqah')}</span>
              </button>

              <button
                type="button"
                onClick={() => navigateTo('programs_media')}
                className={`w-full text-start px-3.5 py-2 rounded-xl text-xs sm:text-sm flex items-center gap-2.5 transition-colors ${
                  currentTab === 'programs_media' ? 'bg-slate-100 font-bold text-emerald-950' : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                <Calendar className="w-4 h-4 text-amber-600 shrink-0" />
                <span>{t('nav_programs_media')}</span>
              </button>

              <button
                type="button"
                onClick={() => navigateTo('fees_donations')}
                className={`w-full text-start px-3.5 py-2 rounded-xl text-xs sm:text-sm flex items-center gap-2.5 transition-colors ${
                  currentTab === 'fees_donations' ? 'bg-emerald-50 font-bold text-emerald-950' : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                <HeartHandshake className="w-4 h-4 text-emerald-700 shrink-0" />
                <span>{t('nav_fees_donations')}</span>
              </button>
            </div>
          </div>

          {/* SECTION: EXECUTIVE & ADMINISTRATIVE CONTROLS */}
          <div>
            <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-2">
              {pickText('Executive & Governance', 'प्रशासन एवं कार्यकारी अधिकार', 'انتظامی و صدارتی اختیارات')}
            </div>

            <div className="space-y-1.5">
              <button
                type="button"
                onClick={() => navigateTo('dashboard')}
                className={`w-full text-start px-3.5 py-2.5 rounded-xl font-bold text-xs sm:text-sm flex items-center justify-between transition-colors ${
                  currentTab === 'dashboard'
                    ? 'bg-emerald-900 text-white shadow-sm'
                    : 'bg-slate-50 hover:bg-slate-100 text-slate-800 border border-slate-200'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <ShieldCheck className="w-4 h-4 text-gold-400 shrink-0" />
                  <span>{t('nav_dashboard')}</span>
                </span>
                <ChevronRight className={`w-4 h-4 shrink-0 ${isRtl ? 'rotate-180' : ''}`} />
              </button>

              {/* Advertisement Management */}
              <button
                type="button"
                onClick={() => navigateTo('ads_management')}
                className={`w-full text-start px-3.5 py-2.5 rounded-xl font-bold text-xs sm:text-sm flex items-center justify-between transition-colors ${
                  currentTab === 'ads_management'
                    ? 'bg-emerald-900 text-white shadow-sm'
                    : 'bg-amber-50 hover:bg-amber-100 text-amber-950 border border-amber-200'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Megaphone className="w-4 h-4 text-amber-600 shrink-0" />
                  <span>
                    <span className="block">{t('nav_ad_management')}</span>
                    <span
                      className={`text-[11px] font-normal block mt-0.5 ${
                        currentTab === 'ads_management' ? 'text-amber-200' : 'text-amber-800/80'
                      }`}
                    >
                      {pickText(
                        'Monthly rotation, video & banner ads',
                        'मासिक रोटेशन, वीडियो एवं बैनर विज्ञापन',
                        'ماہانہ شیڈول، ویڈیو و بینر اشتہارات'
                      )}
                    </span>
                  </span>
                </span>
                <ChevronRight className={`w-4 h-4 shrink-0 ${isRtl ? 'rotate-180' : ''}`} />
              </button>
            </div>
          </div>

          {/* Quick Action CTAs */}
          <div className="pt-2 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                onOpenAdmission();
                onClose();
              }}
              className="w-full py-2.5 px-3 rounded-xl bg-emerald-850 hover:bg-emerald-900 text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-sm transition-colors"
            >
              <GraduationCap className="w-3.5 h-3.5 text-gold-400 shrink-0" />
              <span>{t('nav_admissions')}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                onOpenZakat();
                onClose();
              }}
              className="w-full py-2.5 px-3 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-bold flex items-center justify-center gap-1.5 shadow-sm transition-colors"
            >
              <Coins className="w-3.5 h-3.5 shrink-0" />
              <span>{t('nav_quick_donation')}</span>
            </button>
          </div>
        </div>

        {/* Drawer Bottom Footer */}
        <div className="p-3.5 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 shrink-0">
          <LanguageSelector variant="light" />

          {isAuthenticated ? (
            <button
              type="button"
              onClick={() => {
                logout();
                onClose();
              }}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-50 border border-rose-200 text-xs font-bold text-rose-700 hover:bg-rose-100 transition-colors ${fontClass}`}
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>{t('nav_logout')}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                onOpenAuth();
                onClose();
              }}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-850 text-white text-xs font-bold hover:bg-emerald-900 transition-colors shadow-sm ${fontClass}`}
            >
              <User className="w-3.5 h-3.5 text-gold-400" />
              <span>{t('nav_portal')}</span>
            </button>
          )}
        </div>
      </aside>
    </div>
  );
};

