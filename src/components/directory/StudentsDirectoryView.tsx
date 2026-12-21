import React, { useState, useEffect } from 'react';
import { Student } from '../../types';
import { supabaseDataService } from '../../services/supabaseDataService';
import { OFFICIAL_COURSES } from '../../data/madrasaData';
import { useLanguage, Language } from '../../context/LanguageContext';
import { useAuth } from '../../context/AuthContext';
import {
  Search,
  CheckCircle2,
  ShieldCheck,
  GraduationCap,
  Calendar,
  AlertCircle,
  Eye,
  LayoutGrid,
  List,
  ChevronLeft,
  ChevronRight,
  X,
  MapPin
} from 'lucide-react';

interface StudentsDirectoryViewProps {
  language?: Language;
  userRole?: string;
}

export const StudentsDirectoryView: React.FC<StudentsDirectoryViewProps> = ({
  language: propLanguage,
  userRole
}) => {
  const { language: ctxLanguage, fontClass, direction, pickText: ctxPickText, formatNumber, formatText } = useLanguage();
  const { role: authRole } = useAuth();
  const resolvedRole = (userRole || authRole || 'guest').toLowerCase();
  const canManageStatus = resolvedRole === 'president' || resolvedRole === 'nazim_e_taleemaat';
  const activeLang = propLanguage || ctxLanguage;
  const tr = (en: string, hi: string, ur: string) =>
    activeLang === ctxLanguage ? ctxPickText(en, hi, ur) : activeLang === 'ur' ? ur : activeLang === 'hi' ? hi : en;
  const getCourseLabel = (courseId?: string, fallback?: string) => {
    const c = OFFICIAL_COURSES.find(item => item.id === courseId);
    return c ? tr(c.name, c.name_hi || c.name, c.name_ur) : fallback || '—';
  };

  const [students, setStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);
  const [readError, setReadError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCourse, setSelectedCourse] = useState('all');
  const [selectedStatus, setSelectedStatus] = useState('all');
  const [selectedType, setSelectedType] = useState<'all' | 'regular' | 'alima'>('all');
  const [viewMode, setViewMode] = useState<'cards' | 'table'>('cards');
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
  const [statusUpdating, setStatusUpdating] = useState(false);
  const [actionNotice, setActionNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const PAGE_SIZE = 10;
  const MAX_CAPACITY = 5000; // Strict institutional capacity: 5,000 students

  const loadStudents = async () => {
    setLoading(true);
    setReadError(null);
    try {
      const data = await supabaseDataService.getStudents({ throwOnError: true });
      setStudents(data);
    } catch (err: any) {
      setReadError(err?.message || 'Students load failed.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStudents();
  }, []);

  const showNotice = (type: 'success' | 'error', text: string) => {
    setActionNotice({ type, text });
    setTimeout(() => setActionNotice(null), 3500);
  };

  const handleUpdateStatus = async (studentId: string, newStatus: 'active' | 'inactive' | 'suspended') => {
    setStatusUpdating(true);
    try {
      const res = await supabaseDataService.updateStudentStatus(studentId, newStatus, resolvedRole);
      if (res.success && res.student) {
        showNotice(
          'success',
          tr(
            `Student status updated to ${newStatus}.`,
            `छात्र की स्थिति "${newStatus}" में बदल दी गई।`,
            `طالب علم کی کیفیت "${newStatus}" میں تبدیل کر دی گئی۔`
          )
        );
        setSelectedStudent(res.student);
        loadStudents();
      } else {
        showNotice('error', res.error || tr('Failed to update student status', 'छात्र स्थिति अपडेट करने में विफल', 'طالب علم کی کیفیت اپ ڈیٹ نہ ہو سکی'));
      }
    } catch (e: any) {
      showNotice('error', e.message || tr('Error updating status', 'स्थिति अपडेट करने में त्रुटि', 'کیفیت تبدیل کرنے میں خرابی'));
    } finally {
      setStatusUpdating(false);
    }
  };

  // Filter students
  const filteredStudents = students.filter(s => {
    if (selectedCourse !== 'all' && s.course_id !== selectedCourse) return false;
    if (selectedStatus !== 'all' && s.status !== selectedStatus) return false;
    if (selectedType === 'alima' && !s.is_alima) return false;
    if (selectedType === 'regular' && s.is_alima) return false;

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchName = s.name.toLowerCase().includes(q) || (s.name_ur && s.name_ur.includes(q));
      const matchReg = (s.student_registration_no || '').toLowerCase().includes(q);
      const matchFather = (s.father_name || '').toLowerCase().includes(q) || (s.father_name_ur && s.father_name_ur.includes(q));
      const matchCourse = (s.course_name || '').toLowerCase().includes(q);
      const matchCity = (s.city || '').toLowerCase().includes(q);
      return matchName || matchReg || matchFather || matchCourse || matchCity;
    }
    return true;
  });

  // Pagination
  const totalPages = Math.ceil(filteredStudents.length / PAGE_SIZE) || 1;
  const paginatedStudents = filteredStudents.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  const enrolledCount = students.length;
  const capacityPercentage = ((enrolledCount / MAX_CAPACITY) * 100).toFixed(1);

  return (
    <div dir={direction} className={`space-y-6 ${fontClass}`}>
      {readError && (
        <div className={`p-4 bg-amber-50 border border-amber-300 text-amber-950 rounded-2xl text-xs sm:text-sm flex flex-wrap items-center justify-between gap-3 shadow-xs ${fontClass}`} role="alert">
          <div className="flex items-center gap-2.5">
            <AlertCircle className="w-5 h-5 text-amber-600 shrink-0" />
            <div>
              <div className="font-bold">{tr('Students could not be loaded', 'छात्र लोड नहीं हो सके', 'طلبہ لوڈ نہیں ہو سکے')}</div>
              <div className="text-[11px] opacity-80 break-words">{readError}</div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => loadStudents()}
            disabled={loading}
            className="px-4 py-2 rounded-xl bg-amber-600 text-white font-bold text-xs hover:bg-amber-700 disabled:opacity-60"
          >
            {loading ? tr('Retrying...', 'पुनः प्रयास...', 'دوبارہ کوشش...') : tr('Retry', 'पुनः प्रयास करें', 'دوبارہ کوشش کریں')}
          </button>
        </div>
      )}
      {/* Header & Capacity Meter */}
      <div className="bg-gradient-to-r from-emerald-900 via-teal-900 to-slate-900 rounded-2xl p-6 text-white shadow-xl border border-emerald-700/40 relative overflow-hidden">
        <div className="absolute top-0 end-0 -me-16 -mt-16 w-64 h-64 bg-amber-400/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-emerald-700/50 border border-emerald-500/30 rounded-full text-emerald-200 text-xs font-medium mb-3">
              <ShieldCheck className="w-3.5 h-3.5 text-amber-300 shrink-0" />
              <span>
                {tr(
                  'JAMIA HASSAN BIN SABIT — Official Students Register',
                  'जामिया हस्सान बिन साबित — आधिकारिक छात्र रजिस्टर',
                  'جامعہ حسّان بن ثابتؓ — سرکاری رجسٹرِ طلبہ'
                )}
              </span>
            </div>
            <h2 className="text-2xl md:text-3xl font-bold flex items-center gap-3 leading-snug">
              <GraduationCap className="w-8 h-8 text-amber-300 shrink-0" />
              <span>
                {tr(
                  'Complete Students Directory',
                  'संपूर्ण छात्र एवं छात्रा निर्देशिका',
                  'طلبہ و طالبات کی مکمل فہرست (ڈائریکٹری)'
                )}
              </span>
            </h2>
            <p className="text-emerald-100/90 text-sm mt-1.5 max-w-2xl leading-relaxed">
              {tr(
                'Central verified institutional directory of all enrolled students across all certified courses, with class mappings, assigned faculty, and guardian details.',
                'सभी प्रमाणित पाठ्यक्रमों में नामांकित छात्रों की केंद्रीय सत्यापित संस्थागत निर्देशिका, कक्षा आवंटन, शिक्षकों और अभिभावकों के विवरण सहित।',
                'جامعہ کے جملہ ۸ شعبہ جات میں زیر تعلیم تمام رجسٹرڈ طلبہ و طالبات کا مکمل پروفائل، کلاس، اساتذہ، سرپرست کے کوائف اور حاضری کی تفصیلات۔'
              )}
            </p>
          </div>

          {/* Student Capacity Meter: EXACT 5,000 Capacity */}
          <div className="bg-emerald-950/70 border border-amber-400/30 rounded-2xl p-4 sm:w-80 shrink-0">
            <div className="flex items-center justify-between text-xs mb-1.5 gap-2">
              <span className="text-emerald-200 font-medium">
                {tr('Total Student Capacity', 'कुल छात्र क्षमता', 'مجموعی تعلیمی گنجائش')}
              </span>
              <span className="font-bold text-amber-300 font-mono">
                {formatNumber(MAX_CAPACITY)} {tr('Seats', 'सीटें', 'نشستیں')}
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
                {formatNumber(enrolledCount)} {tr('Enrolled', 'नामांकित छात्र', 'طلبہ داخل شدہ')}
              </span>
              <span className="text-amber-200 font-medium">
                {formatNumber(MAX_CAPACITY - enrolledCount)} {tr('Available', 'उपलब्ध', 'نشستیں دستیاب')}
              </span>
            </div>
          </div>
        </div>

        {/* Institutional Assurance Badge */}
        <div className="mt-5 pt-4 border-t border-emerald-700/40 flex items-center gap-2 text-xs text-emerald-200/90">
          <CheckCircle2 className="w-4 h-4 text-amber-300 shrink-0" />
          <span>
            {tr(
              'Institutional Certification: All student records, registration numbers, darjas, and guardian details correspond strictly to verified institutional enrollments.',
              'संस्थागत प्रमाणन: सभी छात्र अभिलेख, पंजीकरण संख्या और अभिभावक विवरण जामिया के सत्यापित कार्यालय रिकॉर्ड के अनुरूप हैं।',
              'سرکاری و دستاویزی توثیق: تمام طلبہ کے نام، رجسٹریشن نمبر، درجات اور سرپرست کے کوائف جامعہ کے منظور شدہ دفتری ریکارڈ کے عین مطابق ہیں۔'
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
                'Search by name, reg #, father name, city...',
                'नाम, पंजीकरण संख्या, पिता का नाम या शहर खोजें...',
                'نام، رجسٹریشن نمبر، والد کا نام یا شہر تلاش فرمائیں...'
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
              {tr('Course / Department', 'पाठ्यक्रम / विभाग', 'شعبہ / کورس')}
            </label>
            <select
              value={selectedCourse}
              onChange={(e) => {
                setSelectedCourse(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs focus:ring-2 focus:ring-emerald-600 focus:outline-none"
            >
              <option value="all">{tr('All Courses', 'सभी पाठ्यक्रम', 'تمام شعبہ جات')}</option>
              {OFFICIAL_COURSES.map(c => (
                <option key={c.id} value={c.id}>
                  {tr(c.name, c.name_hi || c.name, c.name_ur)}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
              {tr('Enrollment Status', 'नामांकन स्थिति', 'تعلیمی کیفیت (Status)')}
            </label>
            <select
              value={selectedStatus}
              onChange={(e) => {
                setSelectedStatus(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs focus:ring-2 focus:ring-emerald-600 focus:outline-none"
            >
              <option value="all">{tr('All Statuses', 'सभी स्थितियाँ', 'تمام کیفیات')}</option>
              <option value="active">{tr('Active', 'सक्रिय छात्र', 'فعال طلبہ')}</option>
              <option value="inactive">{tr('Inactive', 'निष्क्रिय', 'غیر فعال')}</option>
              <option value="suspended">{tr('Suspended', 'निलंबित', 'معطل')}</option>
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
              {tr('Student Category', 'छात्र श्रेणी', 'کلاس کی قسم')}
            </label>
            <select
              value={selectedType}
              onChange={(e) => {
                setSelectedType(e.target.value as 'all' | 'regular' | 'alima');
                setCurrentPage(1);
              }}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs focus:ring-2 focus:ring-emerald-600 focus:outline-none"
            >
              <option value="all">{tr('All Students', 'सभी छात्र-छात्राएं', 'تمام طلبہ و طالبات')}</option>
              <option value="regular">{tr('General Students', 'सामान्य पाठ्यक्रम छात्र', 'عام کورسز کے طلبہ')}</option>
              <option value="alima">{tr('Alima Course Students', 'आलिमा पाठ्यक्रम छात्राएं', 'عالمہ کورس کی طالبات')}</option>
            </select>
          </div>
        </div>
      </div>

      {/* Students Data Display */}
      {loading ? (
        <div className="bg-white rounded-2xl p-12 text-center text-slate-500 border border-slate-200">
          <div className="animate-spin w-8 h-8 border-4 border-emerald-600 border-t-transparent rounded-full mx-auto mb-3" />
          <p className="text-sm">{tr('Loading student records...', 'छात्र अभिलेख लोड हो रहे हैं...', 'طلبہ کا ریکارڈ لوڈ ہو رہا ہے...')}</p>
        </div>
      ) : readError ? null : filteredStudents.length === 0 ? (
        <div className="bg-white rounded-2xl p-12 text-center text-slate-500 border border-slate-200">
          <GraduationCap className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <h3 className="text-base font-semibold text-slate-800 mb-1">
            {tr('No Students Found', 'कोई छात्र नहीं मिला', 'کوئی طالب علم نہیں ملا')}
          </h3>
          <p className="text-xs text-slate-500">
            {tr('No student records match your query.', 'चयनित फ़िल्टर से कोई अभिलेख मेल नहीं खाता।', 'منتخب کردہ فلٹرز کے مطابق کوئی ریکارڈ دستیاب نہیں ہے۔')}
          </p>
        </div>
      ) : viewMode === 'cards' ? (
        /* CARDS GRID VIEW */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {paginatedStudents.map((student) => (
            <div
              key={student.id}
              className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm hover:shadow-md transition-all flex flex-col justify-between"
            >
              <div>
                <div className="flex items-start gap-3 mb-3">
                  <div className="w-12 h-12 rounded-xl overflow-hidden bg-slate-100 border border-emerald-600/20 shrink-0">
                    <img
                      src={student.avatar_url || 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=150&auto=format&fit=crop&q=80'}
                      alt={student.name}
                      className="w-full h-full object-cover"
                    />
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-1">
                      <span className="font-mono text-[10px] font-bold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                        {student.student_registration_no}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                          student.status === 'active' ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {student.status}
                      </span>
                    </div>

                    <h4 className="font-bold text-sm text-slate-900 mt-1 truncate">
                      {tr(student.name, student.name, student.name_ur || student.name)}
                    </h4>
                    <p className="text-xs text-slate-500 truncate">
                      {tr(
                        `Father: ${student.father_name}`,
                        `पिता: ${student.father_name}`,
                        `والد: ${student.father_name_ur || student.father_name}`
                      )}
                    </p>
                  </div>
                </div>

                {/* Course, Class & Teacher Info */}
                <div className="space-y-1.5 text-xs text-slate-600 bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-400">{tr('Course:', 'पाठ्यक्रम:', 'کورس:')}</span>
                    <span className="font-semibold text-slate-800 text-end truncate max-w-[170px]">
                      {getCourseLabel(student.course_id, student.course_name)}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-400">{tr('Class / Darja:', 'कक्षा / दर्जा:', 'کلاس / درسی درجہ:')}</span>
                    <span className="font-medium text-emerald-800 text-end truncate max-w-[170px]">
                      {student.assigned_class_name || student.current_level}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-400">{tr('Teacher:', 'शिक्षक:', 'نگران استاذ:')}</span>
                    <span className="text-slate-700 text-end truncate max-w-[170px]">
                      {tr(
                        student.assigned_teacher_name || '',
                        student.assigned_teacher_name || '',
                        student.assigned_teacher_name_ur || student.assigned_teacher_name || ''
                      )}
                    </span>
                  </div>

                  {student.city && (
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-slate-400">{tr('City:', 'शहर:', 'شہر:')}</span>
                      <span className="text-slate-700 flex items-center gap-1">
                        <MapPin className="w-3 h-3 text-slate-400" />
                        <span>{student.city}</span>
                      </span>
                    </div>
                  )}
                </div>
              </div>

              {/* Action Button */}
              <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between">
                <span className="text-[11px] text-slate-400 flex items-center gap-1 font-mono">
                  <Calendar className="w-3 h-3" />
                  <span>{formatText(student.enrollment_date)}</span>
                </span>

                <button
                  type="button"
                  onClick={() => setSelectedStudent(student)}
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
                  <th className="py-3 px-4 text-start">{tr('Student', 'छात्र', 'طالب علم')}</th>
                  <th className="py-3 px-4 text-start">{tr('Reg No.', 'पंजीकरण सं.', 'رجسٹریشن نمبر')}</th>
                  <th className="py-3 px-4 text-start">{tr('Course & Level', 'पाठ्यक्रम व स्तर', 'کورس و درجہ')}</th>
                  <th className="py-3 px-4 text-start">{tr('Class & Teacher', 'कक्षा व शिक्षक', 'کلاس و استاذ')}</th>
                  <th className="py-3 px-4 text-start">{tr('Guardian Contact', 'अभिभावक संपर्क', 'سرپرست رابطہ')}</th>
                  <th className="py-3 px-4 text-start">{tr('Status', 'स्थिति', 'کیفیت')}</th>
                  <th className="py-3 px-4 text-end">{tr('Action', 'विवरण', 'تفصیل')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {paginatedStudents.map((student) => (
                  <tr key={student.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2.5">
                        <img
                          src={student.avatar_url || 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=150&auto=format&fit=crop&q=80'}
                          alt={student.name}
                          className="w-8 h-8 rounded-lg object-cover shrink-0"
                        />
                        <div>
                          <div className="font-bold text-slate-900">
                            {tr(student.name, student.name, student.name_ur || student.name)}
                          </div>
                          <div className="text-[11px] text-slate-500">
                            {tr(
                              `Father: ${student.father_name}`,
                              `पिता: ${student.father_name}`,
                              `ولدیت: ${student.father_name_ur || student.father_name}`
                            )}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4 font-mono font-bold text-emerald-800">
                      {student.student_registration_no}
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-medium text-slate-800">{getCourseLabel(student.course_id, student.course_name)}</div>
                      <div className="text-[11px] text-slate-500">{student.current_level}</div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="text-slate-800 font-medium">{student.assigned_class_name || 'Class Batch'}</div>
                      <div className="text-[11px] text-slate-500">
                        {tr(
                          student.assigned_teacher_name || '',
                          student.assigned_teacher_name || '',
                          student.assigned_teacher_name_ur || student.assigned_teacher_name || ''
                        )}
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="text-slate-800">{student.guardian_name || student.father_name}</div>
                      <div className="text-[11px] text-slate-500 font-mono">{student.guardian_phone || tr('Protected', 'सुरक्षित', 'محفوظ')}</div>
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                          student.status === 'active' ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {student.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-end">
                      <button
                        type="button"
                        onClick={() => setSelectedStudent(student)}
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
              `Page ${formatNumber(currentPage)} of ${formatNumber(totalPages)} (${formatNumber(filteredStudents.length)} total students)`,
              `पृष्ठ ${formatNumber(currentPage)} / ${formatNumber(totalPages)} (कुल ${formatNumber(filteredStudents.length)} छात्र)`,
              `صفحہ ${formatNumber(currentPage)} از ${formatNumber(totalPages)} (کل ${formatNumber(filteredStudents.length)} طلبہ)`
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

      {/* STUDENT DETAILS MODAL */}
      {selectedStudent && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 relative my-8">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <img
                  src={selectedStudent.avatar_url || 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=150&auto=format&fit=crop&q=80'}
                  alt={selectedStudent.name}
                  className="w-12 h-12 rounded-xl object-cover border border-emerald-600/30"
                />
                <div>
                  <h3 className="font-bold text-base text-slate-900">
                    {tr(selectedStudent.name, selectedStudent.name, selectedStudent.name_ur || selectedStudent.name)}
                  </h3>
                  <p className="text-xs font-mono text-emerald-800 font-bold">{selectedStudent.student_registration_no}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedStudent(null)}
                className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="mt-4 space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3 bg-slate-50 p-3 rounded-xl border border-slate-100">
                <div>
                  <span className="text-slate-400 block">{tr('Father Name:', 'पिता का नाम:', 'والد کا نام:')}</span>
                  <span className="font-semibold text-slate-800">
                    {tr(selectedStudent.father_name || '', selectedStudent.father_name || '', selectedStudent.father_name_ur || selectedStudent.father_name || '')}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block">{tr('Enrolled Course:', 'पाठ्यक्रम:', 'شعبہ و کورس:')}</span>
                  <span className="font-semibold text-slate-800">{getCourseLabel(selectedStudent.course_id, selectedStudent.course_name)}</span>
                </div>
                <div>
                  <span className="text-slate-400 block">{tr('Class / Darja:', 'कक्षा / दर्जा:', 'موجودہ درجہ / کلاس:')}</span>
                  <span className="font-semibold text-emerald-800">
                    {selectedStudent.assigned_class_name || selectedStudent.current_level}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block">{tr('Teacher:', 'शिक्षक:', 'نگران استاذِ محترم:')}</span>
                  <span className="font-semibold text-slate-800">
                    {tr(
                      selectedStudent.assigned_teacher_name || '',
                      selectedStudent.assigned_teacher_name || '',
                      selectedStudent.assigned_teacher_name_ur || selectedStudent.assigned_teacher_name || ''
                    )}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block">{tr('Guardian:', 'अभिभावक:', 'سرپرست:')}</span>
                  <span className="font-semibold text-slate-800">{selectedStudent.guardian_name || selectedStudent.father_name}</span>
                </div>
                <div>
                  <span className="text-slate-400 block">{tr('Guardian Phone:', 'अभिभावक फ़ोन:', 'سرپرست کا فون:')}</span>
                  <span className="font-semibold text-slate-800 font-mono">{selectedStudent.guardian_phone || tr('Protected', 'सुरक्षित', 'محفوظ')}</span>
                </div>
                <div>
                  <span className="text-slate-400 block">{tr('Enrollment Date:', 'प्रवेश तिथि:', 'تاریخِ داخلہ:')}</span>
                  <span className="font-semibold text-slate-800 font-mono">{formatText(selectedStudent.enrollment_date)}</span>
                </div>
                <div>
                  <span className="text-slate-400 block">{tr('City:', 'शहर:', 'شہر / رہائش:')}</span>
                  <span className="font-semibold text-slate-800">{selectedStudent.city || '—'}</span>
                </div>
              </div>

              {/* Status Management for Authorized Academic Leadership */}
              {canManageStatus && (
              <div className="bg-amber-50/60 p-3.5 rounded-xl border border-amber-200/80">
                <div className="flex items-center justify-between mb-2">
                  <span className="font-bold text-amber-900">
                    {tr(
                      'Update Status (President Authority)',
                      'स्थिति बदलें (अध्यक्ष अधिकार)',
                      'تعلیمی کیفیت میں تبدیلی (اختیارِ صدارت)'
                    )}
                  </span>
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-white border border-amber-300 text-amber-800">
                    {selectedStudent.status}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={statusUpdating || selectedStudent.status === 'active'}
                    onClick={() => handleUpdateStatus(selectedStudent.id, 'active')}
                    className="flex-1 py-1.5 bg-emerald-700 hover:bg-emerald-600 text-white rounded-lg font-bold text-xs disabled:opacity-40"
                  >
                    {tr('Active', 'सक्रिय', 'فعال')}
                  </button>
                  <button
                    type="button"
                    disabled={statusUpdating || selectedStudent.status === 'inactive'}
                    onClick={() => handleUpdateStatus(selectedStudent.id, 'inactive')}
                    className="flex-1 py-1.5 bg-slate-600 hover:bg-slate-500 text-white rounded-lg font-bold text-xs disabled:opacity-40"
                  >
                    {tr('Inactive', 'निष्क्रिय', 'غیر فعال')}
                  </button>
                  <button
                    type="button"
                    disabled={statusUpdating || selectedStudent.status === 'suspended'}
                    onClick={() => handleUpdateStatus(selectedStudent.id, 'suspended')}
                    className="flex-1 py-1.5 bg-amber-600 hover:bg-amber-500 text-white rounded-lg font-bold text-xs disabled:opacity-40"
                  >
                    {tr('Suspend', 'निलंबित', 'معطل')}
                  </button>
                </div>
              </div>
              )}
            </div>

            <div className="mt-5 pt-3 border-t border-slate-100 flex justify-end">
              <button
                type="button"
                onClick={() => setSelectedStudent(null)}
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

