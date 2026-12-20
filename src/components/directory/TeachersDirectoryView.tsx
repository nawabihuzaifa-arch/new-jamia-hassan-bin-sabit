import React, { useState, useEffect } from 'react';
import { Teacher } from '../../types';
import { supabaseDataService } from '../../services/supabaseDataService';
import { useLanguage, Language } from '../../context/LanguageContext';
import { useAuth } from '../../context/AuthContext';
import {
  Search,
  ShieldCheck,
  Award,
  CheckCircle2,
  AlertCircle,
  Eye,
  LayoutGrid,
  List,
  ChevronLeft,
  ChevronRight,
  X,
  Sparkles
} from 'lucide-react';

interface TeachersDirectoryViewProps {
  language?: Language;
  userRole?: string;
}

export const TeachersDirectoryView: React.FC<TeachersDirectoryViewProps> = ({
  language: propLanguage,
  userRole
}) => {
  const { language: ctxLanguage, fontClass, direction, pickText: ctxPickText, formatNumber } = useLanguage();
  const { role: authRole } = useAuth();
  const resolvedRole = (userRole || authRole || 'guest').toLowerCase();
  const isPresident = resolvedRole === 'president';
  const activeLang = propLanguage || ctxLanguage;
  const tr = (en: string, hi: string, ur: string) =>
    activeLang === ctxLanguage ? ctxPickText(en, hi, ur) : activeLang === 'ur' ? ur : activeLang === 'hi' ? hi : en;

  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [loading, setLoading] = useState(true);
  const [readError, setReadError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSpecialization, setSelectedSpecialization] = useState('all');
  const [selectedMode, setSelectedMode] = useState<'all' | 'online' | 'offline' | 'both'>('all');
  const [selectedStatus, setSelectedStatus] = useState('all');
  const [viewMode, setViewMode] = useState<'cards' | 'table'>('cards');
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedTeacher, setSelectedTeacher] = useState<Teacher | null>(null);
  const [statusUpdating, setStatusUpdating] = useState(false);
  const [actionNotice, setActionNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const PAGE_SIZE = 10;
  const MAX_CAPACITY = 2000; // Strict institutional capacity: 2,000 faculty

  const loadTeachers = async () => {
    setLoading(true);
    setReadError(null);
    try {
      const data = await supabaseDataService.getTeachers(resolvedRole, { throwOnError: true });
      setTeachers(data);
    } catch (err: any) {
      setReadError(err?.message || 'Teachers load failed.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTeachers();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resolvedRole]);

  const showNotice = (type: 'success' | 'error', text: string) => {
    setActionNotice({ type, text });
    setTimeout(() => setActionNotice(null), 3500);
  };

  const getTeacherStatusMeta = (t: Teacher): { label: string; className: string } => {
    const acct = t.account_status || (t.employment_status === 'suspended' ? 'suspended' : t.employment_status === 'dismissed' ? 'deactivated' : undefined);
    if (acct === 'suspended') {
      return {
        label: tr('Suspended', 'निलंबित', 'معطل'),
        className: 'bg-amber-100 text-amber-800 border border-amber-200',
      };
    }
    if (acct === 'deactivated') {
      return {
        label: tr('Deactivated', 'निष्क्रिय', 'غیر فعال'),
        className: 'bg-red-100 text-red-800 border border-red-200',
      };
    }
    if (t.is_active) {
      return {
        label: tr('Active', 'सक्रिय', 'فعال'),
        className: 'bg-emerald-100 text-emerald-800',
      };
    }
    return {
      label: tr('On Leave', 'अवकाश', 'رخصت'),
      className: 'bg-slate-100 text-slate-600',
    };
  };

  const handleUpdateStatus = async (teacherId: string, newStatus: 'active' | 'suspended' | 'on-leave') => {
    setStatusUpdating(true);
    try {
      const res = await supabaseDataService.updateTeacherStatus(teacherId, newStatus, resolvedRole);
      if (res.success && res.teacher) {
        showNotice(
          'success',
          tr(
            'Teacher status updated successfully.',
            'शिक्षक की स्थिति सफलतापूर्वक अपडेट हो गई।',
            'استاذِ محترم کی تدریسی کیفیت تبدیل کر دی گئی۔'
          )
        );
        setSelectedTeacher(res.teacher);
        loadTeachers();
      } else {
        showNotice('error', res.error || tr('Failed to update teacher status', 'शिक्षक स्थिति अपडेट करने में विफल', 'کیفیت اپ ڈیٹ نہ ہو سکی'));
      }
    } catch (e: any) {
      showNotice('error', e.message || tr('Error updating status', 'स्थिति अपडेट त्रुटि', 'خرابی'));
    } finally {
      setStatusUpdating(false);
    }
  };

  // Filter teachers
  const filteredTeachers = teachers.filter(t => {
    if (selectedSpecialization !== 'all' && !t.specialization.toLowerCase().includes(selectedSpecialization.toLowerCase())) {
      return false;
    }
    if (selectedMode !== 'all' && t.teaching_mode !== selectedMode && t.teaching_mode !== 'both') {
      return false;
    }
    if (selectedStatus !== 'all') {
      const isAct = t.is_active;
      if (selectedStatus === 'active' && !isAct) return false;
      if (selectedStatus === 'inactive' && isAct) return false;
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchName = t.name.toLowerCase().includes(q) || (t.name_ur && t.name_ur.includes(q));
      const matchEmp = (t.employee_id || '').toLowerCase().includes(q);
      const matchSpec = t.specialization.toLowerCase().includes(q) || (t.specialization_ur && t.specialization_ur.includes(q));
      const matchQual = (t.qualification || '').toLowerCase().includes(q);
      return matchName || matchEmp || matchSpec || matchQual;
    }
    return true;
  });

  // Pagination
  const totalPages = Math.ceil(filteredTeachers.length / PAGE_SIZE) || 1;
  const paginatedTeachers = filteredTeachers.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  const facultyCount = teachers.length;
  const capacityPercentage = ((facultyCount / MAX_CAPACITY) * 100).toFixed(1);

  return (
    <div dir={direction} className={`space-y-6 ${fontClass}`}>
      {readError && (
        <div className={`p-4 bg-amber-50 border border-amber-300 text-amber-950 rounded-2xl text-xs sm:text-sm flex flex-wrap items-center justify-between gap-3 shadow-xs ${fontClass}`} role="alert">
          <div className="flex items-center gap-2.5">
            <AlertCircle className="w-5 h-5 text-amber-600 shrink-0" />
            <div>
              <div className="font-bold">{tr('Teachers could not be loaded', 'शिक्षक लोड नहीं हो सके', 'اساتذہ لوڈ نہیں ہو سکے')}</div>
              <div className="text-[11px] opacity-80 break-words">{readError}</div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => loadTeachers()}
            disabled={loading}
            className="px-4 py-2 rounded-xl bg-amber-600 text-white font-bold text-xs hover:bg-amber-700 disabled:opacity-60"
          >
            {loading ? tr('Retrying...', 'पुनः प्रयास...', 'دوبارہ کوشش...') : tr('Retry', 'पुनः प्रयास करें', 'دوبارہ کوشش کریں')}
          </button>
        </div>
      )}

      {/* Header & Faculty Capacity Meter */}
      <div className="bg-gradient-to-r from-emerald-950 via-teal-900 to-slate-900 rounded-2xl p-6 text-white shadow-xl border border-emerald-700/40 relative overflow-hidden">
        <div className="absolute top-0 end-0 -me-16 -mt-16 w-64 h-64 bg-amber-400/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-amber-400/20 border border-amber-300/30 rounded-full text-amber-200 text-xs font-medium mb-3">
              <Sparkles className="w-3.5 h-3.5 text-amber-300 shrink-0" />
              <span>
                {tr(
                  'JAMIA HASSAN BIN SABIT — Faculty Council',
                  'जामिया हस्सान बिन साबित — शिक्षक परिषद',
                  'جامعہ حسّان بن ثابتؓ — مجلسِ اساتذہ و معلمات'
                )}
              </span>
            </div>
            <h2 className="text-2xl md:text-3xl font-bold flex items-center gap-3 leading-snug">
              <Award className="w-8 h-8 text-amber-300 shrink-0" />
              <span>
                {tr(
                  'Complete Teachers Directory',
                  'संपूर्ण शिक्षक व मुअल्लिमा निर्देशिका',
                  'اساتذۂ کرام و معلمات کی مکمل فہرست (ڈائریکٹری)'
                )}
              </span>
            </h2>
            <p className="text-emerald-100/90 text-sm mt-1.5 max-w-2xl leading-relaxed">
              {tr(
                'Central verified institutional directory of accredited scholars, certified Qaris, and faculty members conducting online and offline sessions.',
                'ऑनलाइन और ऑफ़लाइन कक्षाएं संचालित करने वाले प्रमाणित विद्वानों, क़ारियों और शिक्षकों की केंद्रीय सत्यापित निर्देशिका।',
                'جامعہ کے جملہ ۸ شعبہ جات میں تدریسی خدمات انجام دینے والے علمائے کرام، قراءِ عظام اور معلمات کا مکمل تصدیق شدہ سرکاری ریکارڈ۔'
              )}
            </p>
          </div>

          {/* Teacher Capacity Meter: EXACT 2,000 Capacity */}
          <div className="bg-emerald-950/70 border border-amber-400/30 rounded-2xl p-4 sm:w-80 shrink-0">
            <div className="flex items-center justify-between text-xs mb-1.5 gap-2">
              <span className="text-emerald-200 font-medium">
                {tr('Total Faculty Capacity', 'कुल शिक्षक क्षमता', 'مجموعی تدریسی گنجائش')}
              </span>
              <span className="font-bold text-amber-300 font-mono">
                {formatNumber(MAX_CAPACITY)} {tr('Teachers', 'शिक्षक', 'اساتذہ')}
              </span>
            </div>

            <div className="w-full bg-slate-800/80 rounded-full h-3 overflow-hidden border border-emerald-600/30">
              <div
                className="bg-gradient-to-r from-amber-400 to-emerald-400 h-full rounded-full transition-all duration-700"
                style={{ width: `${Math.max(Number(capacityPercentage), 2)}%` }}
              />
            </div>

            <div className="flex items-center justify-between text-xs mt-2 text-slate-300 gap-2">
              <span className="text-white font-bold font-mono">
                {formatNumber(facultyCount)} {tr('Appointed Faculty', 'नियुक्त शिक्षक', 'اساتذہ تعینات شدہ')}
              </span>
              <span className="text-amber-200 font-medium">
                {formatNumber(MAX_CAPACITY - facultyCount)} {tr('Available', 'उपलब्ध', 'نشستیں دستیاب')}
              </span>
            </div>
          </div>
        </div>

        {/* Institutional Certification */}
        <div className="mt-5 pt-4 border-t border-emerald-700/40 flex items-center gap-2 text-xs text-emerald-200/90">
          <ShieldCheck className="w-4 h-4 text-amber-300 shrink-0" />
          <span>
            {tr(
              'Institutional Certification: Faculty members are verified institutional scholars appointed under official charter by the President.',
              'संस्थागत प्रमाणन: सभी शिक्षक व मुअल्लिमात जामिया के माननीय अध्यक्ष द्वारा आधिकारिक रूप से नियुक्त सत्यापित विद्वान हैं।',
              'سرکاری و دستاویزی توثیق: جملہ اساتذۂ کرام و معلمات صدرِ جامعہ کے باضابطہ تقرر نامے کے تحت تدریسی فرائض انجام دے رہے ہیں۔'
            )}
          </span>
        </div>
      </div>

      {/* Action Notice */}
      {actionNotice && (
        <div
          className={`p-4 rounded-xl flex items-center gap-3 transition-all ${
            actionNotice.type === 'success'
              ? 'bg-emerald-50 border border-emerald-200 text-emerald-800'
              : 'bg-red-50 border border-red-200 text-red-800'
          }`}
        >
          {actionNotice.type === 'success' ? (
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          ) : (
            <AlertCircle className="w-5 h-5 text-red-600 shrink-0" />
          )}
          <span className="text-sm font-medium">{actionNotice.text}</span>
        </div>
      )}

      {/* Search and Filters Bar */}
      <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-200 space-y-3">
        <div className="flex flex-col md:flex-row items-center gap-3">
          {/* Search Box */}
          <div className="relative flex-1 w-full">
            <Search className="w-4 h-4 text-slate-400 absolute start-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              placeholder={tr(
                'Search by name, employee ID, specialization, qualification...',
                'नाम, कर्मचारी आईडी, विशेषज्ञता या योग्यता से खोजें...',
                'نام، ملازم کوڈ (Employee ID)، شعبہ یا اسناد تلاش فرمائیں...'
              )}
              className="w-full ps-9 pe-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-emerald-600 focus:bg-white focus:outline-none"
            />
          </div>

          {/* View Mode Toggle */}
          <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl self-end md:self-auto">
            <button
              type="button"
              onClick={() => setViewMode('cards')}
              className={`p-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all ${
                viewMode === 'cards' ? 'bg-white text-emerald-800 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
              title={tr('Cards View', 'कार्ड दृश्य', 'کارڈز ویو')}
            >
              <LayoutGrid className="w-4 h-4" />
              <span className="hidden sm:inline">{tr('Cards', 'कार्ड', 'کارڈز')}</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={`p-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all ${
                viewMode === 'table' ? 'bg-white text-emerald-800 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
              title={tr('Table View', 'तालिका दृश्य', 'جدول (Table)')}
            >
              <List className="w-4 h-4" />
              <span className="hidden sm:inline">{tr('Table', 'तालिका', 'جدول')}</span>
            </button>
          </div>
        </div>

        {/* Dropdown Filters */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-2 border-t border-slate-100">
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
              {tr('Department / Specialization', 'विभाग / विशेषज्ञता', 'شعبہ تدریس / تخصص')}
            </label>
            <select
              value={selectedSpecialization}
              onChange={(e) => {
                setSelectedSpecialization(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs focus:ring-2 focus:ring-emerald-600 focus:outline-none"
            >
              <option value="all">{tr('All Departments', 'सभी विभाग', 'تمام شعبہ جات')}</option>
              <option value="Tafseer">{tr('Tafseer & Hadith', 'तफ़्सीर व हदीस', 'تفسیر و حدیث شریف')}</option>
              <option value="Tajweed">{tr('Tajweed & Qiraat', 'तजवीद व क़िराअत', 'تجوید و قراءت')}</option>
              <option value="Diniyat">{tr('Diniyat & Fiqh', 'दीनियात व फ़िक़्ह', 'دینیات و فقہ')}</option>
              <option value="Alima">{tr('Alima Course', 'आलिमा पाठ्यक्रम', 'عالمہ کورس برائے خواتین')}</option>
              <option value="Hifz">{tr('Hifz-ul-Quran', 'हिफ़्ज़-उल-क़ुरआन', 'حفظ القرآن الکریم')}</option>
              <option value="Arabic">{tr('Arabic Language', 'अरबी भाषा एवं साहित्य', 'عربی زبان و ادب')}</option>
              <option value="Urdu">{tr('Urdu Language', 'उर्दू भाषा एवं साहित्य', 'اردو زبان و ادب')}</option>
              <option value="English">{tr('English Language', 'अंग्रेज़ी भाषा', 'انگریزی زبان')}</option>
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
              {tr('Teaching Mode', 'शिक्षण माध्यम', 'طریقۂ تدریس')}
            </label>
            <select
              value={selectedMode}
              onChange={(e) => {
                setSelectedMode(e.target.value as 'all' | 'online' | 'offline' | 'both');
                setCurrentPage(1);
              }}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs focus:ring-2 focus:ring-emerald-600 focus:outline-none"
            >
              <option value="all">{tr('All Modes', 'सभी माध्यम', 'تمام طریقے')}</option>
              <option value="online">{tr('Online Only', 'केवल ऑनलाइन', 'صرف آن لائن')}</option>
              <option value="offline">{tr('Campus Only', 'केवल कैंपस', 'صرف کیمپس')}</option>
              <option value="both">{tr('Both Online & Campus', 'ऑनलाइन व कैंपस दोनों', 'آن لائن و کیمپس دونوں')}</option>
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
              {tr('Status', 'स्थिति', 'تدریسی کیفیت')}
            </label>
            <select
              value={selectedStatus}
              onChange={(e) => {
                setSelectedStatus(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs focus:ring-2 focus:ring-emerald-600 focus:outline-none"
            >
              <option value="all">{tr('All', 'सभी', 'تمام کیفیات')}</option>
              <option value="active">{tr('Active', 'सक्रिय शिक्षक', 'فعال اساتذہ')}</option>
              <option value="inactive">{tr('On Leave / Inactive', 'अवकाश पर / निष्क्रिय', 'رخصت / معطل')}</option>
            </select>
          </div>
        </div>
      </div>

      {/* Teachers Display */}
      {loading ? (
        <div className="bg-white rounded-2xl p-12 text-center text-slate-500 border border-slate-200">
          <div className="animate-spin w-8 h-8 border-4 border-emerald-600 border-t-transparent rounded-full mx-auto mb-3" />
          <p className="text-sm">{tr('Loading faculty directory...', 'शिक्षक निर्देशिका लोड हो रही है...', 'اساتذہ کا ریکارڈ لوڈ ہو رہا ہے...')}</p>
        </div>
      ) : filteredTeachers.length === 0 ? (
        <div className="bg-white rounded-2xl p-12 text-center text-slate-500 border border-slate-200">
          <Award className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <h3 className="text-base font-semibold text-slate-800 mb-1">
            {tr('No Faculty Members Found', 'कोई शिक्षक नहीं मिले', 'کوئی استاذِ محترم نہیں ملے')}
          </h3>
          <p className="text-xs text-slate-500">
            {tr('No faculty records match your query.', 'चयनित फ़िल्टर से कोई अभिलेख मेल नहीं खाता।', 'منتخب کردہ فلٹرز کے مطابق کوئی ریکارڈ دستیاب نہیں ہے۔')}
          </p>
        </div>
      ) : viewMode === 'cards' ? (
        /* CARDS GRID VIEW */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {paginatedTeachers.map((teacher) => (
            <div
              key={teacher.id}
              className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm hover:shadow-md transition-all flex flex-col justify-between"
            >
              <div>
                {/* Header: Avatar, Name & Employee ID */}
                <div className="flex items-start gap-3 mb-3">
                  <div className="w-14 h-14 rounded-2xl overflow-hidden bg-slate-100 border-2 border-emerald-600/30 shrink-0">
                    <img
                      src={teacher.avatar_url || 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=150&auto=format&fit=crop&q=80'}
                      alt={teacher.name}
                      className="w-full h-full object-cover"
                    />
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-1">
                      <span className="font-mono text-[10px] font-bold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                        {teacher.employee_id || 'FACULTY'}
                      </span>
                      {(() => {
                        const statusMeta = getTeacherStatusMeta(teacher);
                        return (
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${statusMeta.className}`}>
                            {statusMeta.label}
                          </span>
                        );
                      })()}
                    </div>

                    <h4 className="font-bold text-sm text-slate-900 mt-1 truncate">
                      {tr(teacher.name, teacher.name, teacher.name_ur || teacher.name)}
                    </h4>
                    <p className="text-xs font-semibold text-emerald-800 truncate">
                      {tr(teacher.specialization, teacher.specialization, teacher.specialization_ur || teacher.specialization)}
                    </p>
                  </div>
                </div>

                {/* Details & Qualifications */}
                <div className="space-y-1.5 text-xs text-slate-600 bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-400">{tr('Qualification:', 'योग्यता / डिग्री:', 'اسناد و فراغت:')}</span>
                    <span className="font-medium text-slate-800 text-end truncate max-w-[170px]">
                      {tr(
                        teacher.qualification || 'Shahadat-ul-Alimiyyah',
                        teacher.qualification || 'शहादातुल आलिमिय्याह',
                        teacher.qualification_ur || teacher.qualification || 'Shahadat-ul-Alimiyyah'
                      )}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-400">{tr('Mode:', 'माध्यम:', 'طریقۂ تدریس:')}</span>
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-200">
                      {teacher.teaching_mode === 'both'
                        ? tr('Online & Campus', 'ऑनलाइन व कैंपस', 'آن لائن و کیمپس')
                        : teacher.teaching_mode === 'online'
                        ? tr('Online Only', 'केवल ऑनलाइन', 'صرف آن لائن')
                        : tr('Campus Only', 'केवल कैंपस', 'صرف کیمپس')}
                    </span>
                  </div>

                  {teacher.assigned_classes_names && teacher.assigned_classes_names.length > 0 && (
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-slate-400">{tr('Classes:', 'कक्षाएं:', 'تدریسی کلاسیں:')}</span>
                      <span className="font-medium text-emerald-800 text-end truncate max-w-[170px]">
                        {teacher.assigned_classes_names.join(', ')}
                      </span>
                    </div>
                  )}

                  {teacher.email && (
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-slate-400">{tr('Email:', 'ईमेल:', 'ای میل:')}</span>
                      <span className="text-slate-700 truncate max-w-[170px] font-mono text-[11px]">{teacher.email}</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Action Button */}
              <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between">
                <span className="text-[11px] text-slate-400 font-mono">
                  {teacher.phone || tr('Protected', 'सुरक्षित', 'محفوظ')}
                </span>

                <button
                  type="button"
                  onClick={() => setSelectedTeacher(teacher)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-semibold rounded-lg transition-colors"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>{tr('View Profile', 'प्रोफ़ाइल देखें', 'مکمل پروفائل')}</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        /* TABLE VIEW */
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-start text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold uppercase tracking-wider text-[11px]">
                <tr>
                  <th className="py-3 px-4 text-start">{tr('Faculty Member', 'शिक्षक', 'استاذِ محترم')}</th>
                  <th className="py-3 px-4 text-start">{tr('Emp ID', 'कर्मचारी आईडी', 'ملازم کوڈ')}</th>
                  <th className="py-3 px-4 text-start">{tr('Department', 'विभाग व विशेषज्ञता', 'شعبہ و تخصص')}</th>
                  <th className="py-3 px-4 text-start">{tr('Mode', 'माध्यम', 'طریقۂ تدریس')}</th>
                  <th className="py-3 px-4 text-start">{tr('Contact', 'संपर्क', 'رابطہ کوائف')}</th>
                  <th className="py-3 px-4 text-start">{tr('Status', 'स्थिति', 'کیفیت')}</th>
                  <th className="py-3 px-4 text-end">{tr('Action', 'विवरण', 'تفصیل')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {paginatedTeachers.map((teacher) => (
                  <tr key={teacher.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2.5">
                        <img
                          src={teacher.avatar_url || 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=150&auto=format&fit=crop&q=80'}
                          alt={teacher.name}
                          className="w-8 h-8 rounded-lg object-cover shrink-0"
                        />
                        <div>
                          <div className="font-bold text-slate-900">
                            {tr(teacher.name, teacher.name, teacher.name_ur || teacher.name)}
                          </div>
                          <div className="text-[11px] text-slate-500">
                            {teacher.qualification || 'Shahadat-ul-Alimiyyah'}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4 font-mono font-bold text-emerald-800">
                      {teacher.employee_id || 'FACULTY'}
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-800">
                        {tr(teacher.specialization, teacher.specialization, teacher.specialization_ur || teacher.specialization)}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {teacher.assigned_classes_names?.join(', ') || tr('Assigned Classes', 'निर्धारित कक्षाएं', 'متعلقہ کلاسز')}
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-200 uppercase">
                        {teacher.teaching_mode}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <div className="text-slate-800 font-mono text-[11px]">{teacher.email || tr('Protected', 'सुरक्षित', 'محفوظ')}</div>
                      <div className="text-[11px] text-slate-500 font-mono">{teacher.phone || '—'}</div>
                    </td>
                    <td className="py-3 px-4">
                      {(() => {
                        const statusMeta = getTeacherStatusMeta(teacher);
                        return (
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${statusMeta.className}`}>
                            {statusMeta.label}
                          </span>
                        );
                      })()}
                    </td>
                    <td className="py-3 px-4 text-end">
                      <button
                        type="button"
                        onClick={() => setSelectedTeacher(teacher)}
                        className="px-2.5 py-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 rounded font-semibold text-xs"
                      >
                        {tr('View', 'देखें', 'پروفائل')}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Pagination Controls */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between bg-white px-4 py-3 rounded-xl border border-slate-200">
          <div className="text-xs text-slate-500">
            {tr(
              `Page ${formatNumber(currentPage)} of ${formatNumber(totalPages)} (${formatNumber(filteredTeachers.length)} total teachers)`,
              `पृष्ठ ${formatNumber(currentPage)} / ${formatNumber(totalPages)} (कुल ${formatNumber(filteredTeachers.length)} शिक्षक)`,
              `صفحہ ${formatNumber(currentPage)} از ${formatNumber(totalPages)} (کل ${formatNumber(filteredTeachers.length)} اساتذہ)`
            )}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
              disabled={currentPage === 1}
              className="p-2 border border-slate-200 rounded-lg text-xs font-semibold text-slate-700 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-slate-50"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="text-xs font-bold text-slate-700 px-2 font-mono">{formatNumber(currentPage)}</span>
            <button
              type="button"
              onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
              disabled={currentPage === totalPages}
              className="p-2 border border-slate-200 rounded-lg text-xs font-semibold text-slate-700 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-slate-50"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* TEACHER DETAILS MODAL */}
      {selectedTeacher && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 relative my-8">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <img
                  src={selectedTeacher.avatar_url || 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=150&auto=format&fit=crop&q=80'}
                  alt={selectedTeacher.name}
                  className="w-14 h-14 rounded-2xl object-cover border-2 border-emerald-600/30"
                />
                <div>
                  <h3 className="font-bold text-base text-slate-900">
                    {tr(selectedTeacher.name, selectedTeacher.name, selectedTeacher.name_ur || selectedTeacher.name)}
                  </h3>
                  <p className="text-xs font-mono text-emerald-800 font-bold">{selectedTeacher.employee_id || 'FACULTY'}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedTeacher(null)}
                className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="mt-4 space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3 bg-slate-50 p-3 rounded-xl border border-slate-100">
                <div>
                  <span className="text-slate-400 block">{tr('Specialization:', 'विशेषज्ञता:', 'شعبہ و تخصص:')}</span>
                  <span className="font-semibold text-slate-800">
                    {tr(selectedTeacher.specialization, selectedTeacher.specialization, selectedTeacher.specialization_ur || selectedTeacher.specialization)}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block">{tr('Qualification:', 'योग्यता:', 'اسناد و فراغت:')}</span>
                  <span className="font-semibold text-slate-800">
                    {tr(selectedTeacher.qualification || '', selectedTeacher.qualification || '', selectedTeacher.qualification_ur || selectedTeacher.qualification || '')}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block">{tr('Mode:', 'माध्यम:', 'طریقۂ تدریس:')}</span>
                  <span className="font-semibold text-emerald-800 uppercase">{selectedTeacher.teaching_mode}</span>
                </div>
                <div>
                  <span className="text-slate-400 block">{tr('Appointed By:', 'नियुक्ति प्राधिकारी:', 'تقرر کنندہ:')}</span>
                  <span className="font-semibold text-slate-800">{selectedTeacher.appointed_by || 'President, Jamia Hassan Bin Sabit'}</span>
                </div>
                <div>
                  <span className="text-slate-400 block">{tr('Phone:', 'फ़ोन:', 'رابطہ فون:')}</span>
                  <span className="font-semibold text-slate-800 font-mono">{selectedTeacher.phone || '—'}</span>
                </div>
                <div>
                  <span className="text-slate-400 block">{tr('Email:', 'ईमेल:', 'سرکاری ای میل:')}</span>
                  <span className="font-semibold text-slate-800 font-mono text-[11px] truncate">{selectedTeacher.email || '—'}</span>
                </div>
                <div className="col-span-2">
                  <span className="text-slate-400 block mb-1">{tr('Assigned Classes:', 'निर्धारित कक्षाएं:', 'منسلک تدریسی کلاسیں:')}</span>
                  <div className="flex flex-wrap gap-1">
                    {selectedTeacher.assigned_classes_names?.map((cls, i) => (
                      <span key={i} className="px-2 py-0.5 bg-emerald-100 text-emerald-800 rounded text-[11px] font-medium">
                        {cls}
                      </span>
                    )) || <span className="text-slate-500">{tr('Class Batches', 'कक्षा बैच', 'کلاس بیچز')}</span>}
                  </div>
                </div>
              </div>

              {/* Status Management for President */}
              {isPresident && (
              <div className="bg-amber-50/60 p-3.5 rounded-xl border border-amber-200/80">
                <div className="flex items-center justify-between mb-2">
                  <span className="font-bold text-amber-900">
                    {tr('Faculty Status Management', 'शिक्षक स्थिति प्रबंधन', 'تدریسی کیفیت میں تبدیلی (اختیارِ صدارت)')}
                  </span>
                  {(() => {
                    const statusMeta = getTeacherStatusMeta(selectedTeacher);
                    return (
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase border border-amber-300 ${statusMeta.className}`}>
                        {statusMeta.label}
                      </span>
                    );
                  })()}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={statusUpdating || selectedTeacher.is_active}
                    onClick={() => handleUpdateStatus(selectedTeacher.id, 'active')}
                    className="flex-1 py-1.5 bg-emerald-700 hover:bg-emerald-600 text-white rounded-lg font-bold text-xs disabled:opacity-40"
                  >
                    {tr('Active', 'सक्रिय करें', 'فعال')}
                  </button>
                  <button
                    type="button"
                    disabled={statusUpdating || !selectedTeacher.is_active}
                    onClick={() => handleUpdateStatus(selectedTeacher.id, 'on-leave')}
                    className="flex-1 py-1.5 bg-amber-600 hover:bg-amber-500 text-white rounded-lg font-bold text-xs disabled:opacity-40"
                  >
                    {tr('On Leave', 'अवकाश पर भेजें', 'رخصت پر روانہ')}
                  </button>
                </div>
              </div>
              )}
            </div>

            <div className="mt-5 pt-3 border-t border-slate-100 flex justify-end">
              <button
                type="button"
                onClick={() => setSelectedTeacher(null)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold"
              >
                {tr('Close', 'बंद करें', 'بند کریں')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

