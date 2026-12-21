import React, { useState, useEffect } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { useAuth } from '../../context/AuthContext';
import { OFFICIAL_COURSES, INITIAL_CLASSES, INITIAL_GUARDIANS } from '../../data/madrasaData';
import { supabaseDataService } from '../../services/supabaseDataService';
import { 
  AdmissionApplication, 
  Course, 
  ClassItem, 
  AttendanceNotification, 
  CourseLevel,
  Student,
  Teacher,
  ZakatFund
} from '../../types';
import { 
  ShieldCheck, 
  Users, 
  Coins, 
  BookOpen, 
  UserCheck, 
  AlertTriangle, 
  CheckCircle, 
  Award,
  GraduationCap,
  CheckCircle2,
  XCircle,
  Globe,
  MapPin,
  Video,
  Bell,
  Plus,
  Edit3,
  Clock,
  Layers,
  ChevronRight,
  Send,
  CreditCard,
  CalendarDays,
  Megaphone,
  Download,
  Sparkles,
  Compass,
  UserCog
} from 'lucide-react';
import { getKolkataCurrentDate } from '../../utils/adScheduleUtils';
import { FinanceDepartmentView } from './FinanceDepartmentView';
import { PresidentTimetableHolidaysTab } from './PresidentTimetableHolidaysTab';
import { PresidentBooksSyllabusTab } from './PresidentBooksSyllabusTab';
import { PresidentVideoLessonsTab } from './PresidentVideoLessonsTab';
import { PresidentAdvertisementTab } from './PresidentAdvertisementTab';
import { PresidentDailyContentTab } from './PresidentDailyContentTab';
import { PresidentPrayerManagementTab } from './PresidentPrayerManagementTab';
import { PresidentStaffGovernanceTab } from './PresidentStaffGovernanceTab';
import { StudentsDirectoryView } from '../directory/StudentsDirectoryView';
import { TeachersDirectoryView } from '../directory/TeachersDirectoryView';

const ALLOWLIST_STORAGE_KEY = 'jh_president_allowlist_local';
const DINIYAT_LEVELS_STORAGE_KEY = 'jh_diniyat_levels_local';

interface PresidentDashboardProps {
  onNavigateToTab?: (tab: string) => void;
}

export const PresidentDashboard: React.FC<PresidentDashboardProps> = ({
  onNavigateToTab
}) => {
  const { language, direction, t, pickText, fontClass, formatCurrency, formatPercent, formatNumber, formatDate } = useLanguage();
  const { profile } = useAuth();

  // Active top-level tab
  const [activeTab, setActiveTab] = useState<
    | 'overview'
    | 'finance_department'
    | 'payment_settings'
    | 'courses_modes'
    | 'classes'
    | 'attendance_notifs'
    | 'timetable_holidays'
    | 'books_syllabus'
    | 'video_trials'
    | 'ads_management'
    | 'daily_content'
    | 'prayer_management'
    | 'staff_governance'
    | 'students_directory'
    | 'teachers_directory'
  >('overview');

  // Dynamic Institutional Stats
  const [studentsList, setStudentsList] = useState<Student[]>([]);
  const [teachersList, setTeachersList] = useState<Teacher[]>([]);
  const [zakatFunds, setZakatFunds] = useState<ZakatFund[]>([]);
  const [zakatReserveTotal, setZakatReserveTotal] = useState<number>(0);

  // Nazim promotion allowlist state (persisted locally cleanly)
  const [promotedAccounts, setPromotedAccounts] = useState<string[]>(() => {
    try {
      const saved = typeof window !== 'undefined' ? window.localStorage.getItem(ALLOWLIST_STORAGE_KEY) : null;
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // Ignore storage read error
    }
    return ['usr-taleemaat-01 (Moulana Abdul Rehman)'];
  });
  const [candidateId, setCandidateId] = useState('');
  const [allowlistNotice, setAllowlistNotice] = useState<string | null>(null);
  const [backupExportNotice, setBackupExportNotice] = useState<string | null>(null);

  const handleExportCompleteBrowserBackup = () => {
    try {
      const payload = supabaseDataService.exportAllBrowserLocalStorageBackup();
      const json = JSON.stringify(payload, null, 2);
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const dateStamp = getKolkataCurrentDate();
      const a = document.createElement('a');
      a.href = url;
      a.download = `jhbs-complete-browser-backup-${dateStamp}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      setBackupExportNotice(
        pickText(
          `Complete browser backup downloaded (${payload.populated_key_count} populated keys across ${payload.total_inspected_keys} tracked keys). Existing browser storage was not altered.`,
          `संपूर्ण ब्राउज़र बैकअप डाउनलोड हो गया (${payload.total_inspected_keys} ट्रैक की गई कुंजियों में से ${payload.populated_key_count} सक्रिय कुंजियाँ)। ब्राउज़र का कोई डेटा बदला या हटाया नहीं गया।`,
          `مکمل براؤزر بیک اپ ڈاؤن لوڈ ہو گیا (${payload.total_inspected_keys} میں سے ${payload.populated_key_count} فعال ریکارڈز)۔ براؤزر کی کوئی معلومات حذف یا تبدیل نہیں کی گئیں۔`
        )
      );
    } catch (err: any) {
      setBackupExportNotice(err?.message || 'Backup export failed');
    }
  };

  // Admissions Final Authority State
  const [admissions, setAdmissions] = useState<AdmissionApplication[]>([]);
  const [admissionNotice, setAdmissionNotice] = useState<string | null>(null);
  const [admissionError, setAdmissionError] = useState<string | null>(null);
  const [admissionsReadError, setAdmissionsReadError] = useState<string | null>(null);
  const [admissionsLoading, setAdmissionsLoading] = useState(false);
  const [studentsReadError, setStudentsReadError] = useState<string | null>(null);

  // Course & Modes State (All 8 official courses)
  const [courses, setCourses] = useState<Course[]>(OFFICIAL_COURSES);
  const [courseUpdateNotice, setCourseUpdateNotice] = useState<string | null>(null);

  // Diniyat 5-Year Curriculum Configuration State (persisted locally cleanly)
  const [diniyatLevels, setDiniyatLevels] = useState<CourseLevel[]>(() => {
    const defaults = OFFICIAL_COURSES.find(c => c.id === 'diniyat')?.levels || [];
    try {
      const saved = typeof window !== 'undefined' ? window.localStorage.getItem(DINIYAT_LEVELS_STORAGE_KEY) : null;
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length === defaults.length) return parsed;
      }
    } catch {
      // Ignore storage read error
    }
    return defaults;
  });
  const [editingLevel, setEditingLevel] = useState<CourseLevel | null>(null);
  const [levelForm, setLevelForm] = useState({ name: '', name_hi: '', name_ur: '', desc: '', desc_hi: '', desc_ur: '' });

  // Classes State (Separate Online and Offline)
  const [classes, setClasses] = useState<ClassItem[]>(INITIAL_CLASSES);
  const [classFilterMode, setClassFilterMode] = useState<'all' | 'online' | 'offline'>('all');
  const [classFilterCourse, setClassFilterCourse] = useState<string>('all');
  const [showAddClassModal, setShowAddClassModal] = useState(false);
  const [newClassForm, setNewClassForm] = useState({
    name: '',
    name_ur: '',
    course_id: 'diniyat',
    teacher_name: 'Qari Muhammad Bilal',
    teacher_name_ur: 'قاری محمد بلال',
    class_type: 'offline' as 'online' | 'offline',
    schedule_days: ['Monday', 'Wednesday'],
    schedule_time: '08:00 AM - 09:30 AM',
    room_number: 'Room 105',
    meeting_link: 'https://meet.google.com/jhb-new-batch'
  });

  // Attendance & Parent Notifications State
  const [notifications, setNotifications] = useState<AttendanceNotification[]>([]);
  const [notifFilterMode, setNotifFilterMode] = useState<'all' | 'online' | 'offline'>('all');
  const [notifFilterStatus, setNotifFilterStatus] = useState<'all' | 'present' | 'absent'>('all');

  // Audited Attendance Correction Modal State
  const [showCorrectionModal, setShowCorrectionModal] = useState(false);
  const [selectedNotifForCorrection, setSelectedNotifForCorrection] = useState<AttendanceNotification | null>(null);
  const [correctionReason, setCorrectionReason] = useState('');
  const [correctionTargetStatus, setCorrectionTargetStatus] = useState<'present' | 'absent'>('present');
  const [correctionFeedback, setCorrectionFeedback] = useState<string | null>(null);

  const loadDashboardData = async () => {
    setAdmissionsLoading(true);
    const admissionsPromise = supabaseDataService
      .getAdmissions({ throwOnError: true })
      .then(adm => ({ adm, error: null as string | null }))
      .catch(err => ({ adm: null as AdmissionApplication[] | null, error: err?.message || 'Admissions load failed.' }));
    const studentsPromise = supabaseDataService
      .getStudents({ throwOnError: true })
      .then(list => ({ list, error: null as string | null }))
      .catch(err => ({ list: [] as Student[], error: err?.message || 'Students load failed.' }));
    try {
      const [admResult, notifs, cls, studentsResult, tchs, pays, legacyPays, funds] = await Promise.all([
        admissionsPromise,
        supabaseDataService.getAttendanceNotifications(),
        supabaseDataService.getClasses(),
        studentsPromise,
        supabaseDataService.getTeachers(),
        supabaseDataService.getPaymentRecords('zakat'),
        supabaseDataService.getLegacyFeePayments(),
        supabaseDataService.getZakatFunds()
      ]);
      if (admResult.error) {
        setAdmissionsReadError(admResult.error);
      } else {
        setAdmissionsReadError(null);
        setAdmissions(admResult.adm || []);
      }
      setStudentsReadError(studentsResult.error);
      setNotifications(notifs);
      setClasses(cls);
      setStudentsList(studentsResult.list);
      setTeachersList(tchs);
      const verifiedZakatPayments = supabaseDataService
        .mergePaymentRecords(pays, legacyPays)
        .filter(p => p.payment_type === 'zakat' && p.status === 'verified')
        .reduce((acc, p) => acc + Number(p.amount || 0), 0);
      const baseFundsTotal = funds.reduce((sum, f) => sum + Number(f.balance || 0), 0);
      setZakatFunds(funds);
      setZakatReserveTotal(baseFundsTotal + verifiedZakatPayments);
    } catch (err: any) {
      setAdmissionsReadError(err?.message || 'Dashboard data load failed.');
    } finally {
      setAdmissionsLoading(false);
    }
  };

  useEffect(() => {
    loadDashboardData();
  }, []);

  const handleAuthorizePromotion = (e: React.FormEvent) => {
    e.preventDefault();
    if (!candidateId.trim()) return;
    const updated = [...promotedAccounts, candidateId.trim()];
    setPromotedAccounts(updated);
    try {
      window.localStorage.setItem(ALLOWLIST_STORAGE_KEY, JSON.stringify(updated));
    } catch {
      // Ignore storage error
    }
    setAllowlistNotice(
      pickText(
        `Account ${candidateId} approved and recorded into President-authorized allowlist.`,
        `खाता ${candidateId} स्वीकृत होकर अध्यक्षीय अनुमति-सूची (Allowlist) में दर्ज हो गया।`,
        `اکاؤنٹ ${candidateId} منظور ہو کر صدارتی الاؤلسٹ میں شامل کر لیا گیا۔`
      )
    );
    setCandidateId('');
  };

  const handlePresidentAdmissionDecision = async (id: string, decision: 'accepted' | 'rejected') => {
    setAdmissionError(null);
    const res = await supabaseDataService.reviewAdmission(
      id, 
      decision, 
      `Final institutional authorization signed off by President of JAMIA HASSAN BIN SABIT (${profile?.full_name || 'Qari Muhammad Huzaifa Nawabi'})`, 
      profile?.full_name,
      profile?.role
    );
    if (res.success) {
      setAdmissions(prev => prev.map(item => item.id === id ? { ...item, status: decision } : item));
      const decisionLabel =
        decision === 'accepted'
          ? pickText('accepted', 'स्वीकृत', 'منظور شدہ')
          : pickText('rejected', 'अस्वीकृत', 'مسترد شدہ');
      setAdmissionNotice(res.isDemo
        ? pickText(
            `[Demo Preview Mode] Application ${id} formally set to ${decisionLabel} by President.`,
            `[डेमो प्रीव्यू] आवेदन ${id} अध्यक्ष महोदय द्वारा "${decisionLabel}" घोषित किया गया।`,
            `[ڈیمو پیش نظارہ] درخواست ${id} صدرِ محترم کی جانب سے "${decisionLabel}" قرار پائی۔`
          )
        : pickText(
            `Official admission decree recorded: Application ${id} set to ${decisionLabel}.`,
            `आधिकारिक प्रवेश आदेश दर्ज: आवेदन ${id} "${decisionLabel}" घोषित हुआ।`,
            `سرکاری صدارتی حکم نامہ درج: درخواست ${id} "${decisionLabel}" قرار پائی۔`
          ));
      setTimeout(() => setAdmissionNotice(null), 4000);
    } else {
      setAdmissionError(
        res.error ||
          pickText(
            'Failed to record presidential admission decision.',
            'अध्यक्षीय प्रवेश निर्णय दर्ज करने में विफल।',
            'صدارتی داخلہ فیصلہ محفوظ کرنے میں دشواری پیش آئی۔'
          )
      );
    }
  };

  // 2. ALL EIGHT OFFICIAL COURSES: President Mode Update
  const handleToggleCourseMode = async (courseId: string, newMode: 'online' | 'offline' | 'both') => {
    const res = await supabaseDataService.updateCourseLearningMode(courseId, newMode);
    if (res.success) {
      setCourses(prev => prev.map(c => c.id === courseId ? { ...c, learning_mode: newMode } : c));
      const cObj = courses.find(c => c.id === courseId);
      const cTitle = cObj ? pickText(cObj.name, cObj.name_hi || cObj.name, cObj.name_ur) : courseId;
      setCourseUpdateNotice(
        pickText(
          `Course "${cTitle}" learning mode updated to "${newMode.toUpperCase()}".`,
          `पाठ्यक्रम "${cTitle}" का शिक्षण माध्यम "${newMode.toUpperCase()}" पर अपडेट किया गया।`,
          `کورس "${cTitle}" کا تعلیمی موڈ "${newMode.toUpperCase()}" پر اپ ڈیٹ کر دیا گیا۔`
        )
      );
      setTimeout(() => setCourseUpdateNotice(null), 4000);
    }
  };

  // 1. DINIYAT 5-YEAR CURRICULUM: Edit Level
  const handleOpenEditLevel = (lvl: CourseLevel) => {
    setEditingLevel(lvl);
    setLevelForm({
      name: lvl.level_name,
      name_hi: lvl.level_name_hi || lvl.level_name,
      name_ur: lvl.level_name_ur,
      desc: lvl.description || '',
      desc_hi: lvl.description_hi || lvl.description || '',
      desc_ur: lvl.description_ur || ''
    });
  };

  const handleSaveLevelConfig = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingLevel) return;
    const updatedLevels = diniyatLevels.map(l => {
      if (l.id === editingLevel.id) {
        return {
          ...l,
          level_name: levelForm.name,
          level_name_hi: levelForm.name_hi || levelForm.name,
          level_name_ur: levelForm.name_ur,
          description: levelForm.desc,
          description_hi: levelForm.desc_hi || levelForm.desc,
          description_ur: levelForm.desc_ur
        };
      }
      return l;
    });
    setDiniyatLevels(updatedLevels);
    try {
      window.localStorage.setItem(DINIYAT_LEVELS_STORAGE_KEY, JSON.stringify(updatedLevels));
    } catch {
      // Ignore storage error
    }
    setEditingLevel(null);
    setCourseUpdateNotice(
      pickText(
        `Diniyat Level ${formatNumber(editingLevel.level_number)} curriculum configuration saved.`,
        `दीनियात स्तर ${formatNumber(editingLevel.level_number)} का पाठ्यक्रम विवरण सहेजा गया।`,
        `دینیات درجہ ${formatNumber(editingLevel.level_number)} کے نصاب کی ترتیب محفوظ ہوگئی۔`
      )
    );
    setTimeout(() => setCourseUpdateNotice(null), 4000);
  };

  // 3. SEPARATE ONLINE/OFFLINE CLASS MANAGEMENT: Add Class Batch via supabaseDataService
  const handleCreateClassBatch = async (e: React.FormEvent) => {
    e.preventDefault();
    const matchedCourse = courses.find(c => c.id === newClassForm.course_id);
    const matchedTeacher = teachersList.find(t => t.name === newClassForm.teacher_name) || teachersList[0];
    const [rawStart, rawEnd] = (newClassForm.schedule_time || '08:00 AM - 09:30 AM').split('-').map(s => s.trim());

    const payload = {
      name: newClassForm.name.trim() || `${matchedCourse?.name || newClassForm.course_id} Batch (${newClassForm.class_type.toUpperCase()})`,
      name_hi: newClassForm.name.trim() || `${matchedCourse?.name_hi || matchedCourse?.name || newClassForm.course_id} (${newClassForm.class_type === 'online' ? 'ऑनलाइन' : 'कैंपस'})`,
      name_ur: newClassForm.name_ur.trim() || `${matchedCourse?.name_ur || newClassForm.course_id} (${newClassForm.class_type === 'online' ? 'آن لائن' : 'حضوری'})`,
      class_type: newClassForm.class_type,
      course_id: newClassForm.course_id,
      teacher_id: matchedTeacher?.id || 'tch-002',
      teacher_name: newClassForm.teacher_name,
      teacher_name_ur: matchedTeacher?.name_ur || newClassForm.teacher_name_ur,
      schedule_days: newClassForm.schedule_days,
      start_time: rawStart || '08:00 AM',
      end_time: rawEnd || '09:30 AM',
      is_active: true,
      room_number: newClassForm.class_type === 'offline' ? newClassForm.room_number : undefined,
      meeting_link: newClassForm.class_type === 'online' ? newClassForm.meeting_link : undefined
    };

    const res = await supabaseDataService.createClass(payload, {
      role: profile?.role,
      fullName: profile?.full_name
    });

    if (res.success && res.data) {
      const refreshed = await supabaseDataService.getClasses();
      setClasses(refreshed.length > 0 ? refreshed : [res.data, ...classes]);
      setShowAddClassModal(false);
      setCourseUpdateNotice(
        pickText(
          `New ${newClassForm.class_type.toUpperCase()} class "${res.data.name}" registered cleanly.`,
          `नई ${newClassForm.class_type === 'online' ? 'ऑनलाइन' : 'कैंपस'} कक्षा "${res.data.name_hi || res.data.name}" सफलतापूर्वक पंजीकृत हुई।`,
          `نئی ${newClassForm.class_type === 'online' ? 'آن لائن' : 'حضوری'} کلاس "${res.data.name_ur}" کامیابی سے رجسٹر ہوگئی۔`
        )
      );
      setTimeout(() => setCourseUpdateNotice(null), 4000);
    } else {
      setAdmissionError(res.error || pickText('Failed to create class batch.', 'कक्षा बैच बनाने में विफल।', 'نیا کلاس بیچ رجسٹر نہ ہو سکا۔'));
    }
  };

  // 4. AUDITED ATTENDANCE CORRECTION WORKFLOW
  const handleOpenCorrection = (notif: AttendanceNotification) => {
    setSelectedNotifForCorrection(notif);
    setCorrectionTargetStatus(notif.status === 'present' ? 'absent' : 'present');
    setCorrectionReason('');
    setCorrectionFeedback(null);
    setShowCorrectionModal(true);
  };

  const handleExecuteCorrection = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedNotifForCorrection || !correctionReason.trim()) return;

    const res = await supabaseDataService.correctAttendanceRecord(
      selectedNotifForCorrection.attendance_id,
      correctionTargetStatus,
      correctionReason,
      `President Executive Office (${profile?.full_name || 'Qari Muhammad Huzaifa Nawabi'})`,
      { name: selectedNotifForCorrection.class_name },
      {
        role: profile?.role,
        teacherId: profile?.id,
        fullName: profile?.full_name
      }
    );

    if (res.success) {
      setNotifications(await supabaseDataService.getAttendanceNotifications());
      setCorrectionFeedback(
        pickText(
          'Correction executed and parent notification re-dispatched with audit trail.',
          'सुधार लागू कर दिया गया और अभिभावक को अद्यतन सूचना भेज दी गई।',
          'تصحیح نافذ کر دی گئی اور سرپرست کو آڈٹ ریکارڈ کے ساتھ تازہ اطلاع ارسال کر دی گئی۔'
        )
      );
      setTimeout(() => {
        setShowCorrectionModal(false);
        setSelectedNotifForCorrection(null);
        setCorrectionFeedback(null);
      }, 2000);
    }
  };

  // Filtered classes
  const filteredClasses = classes.filter(cls => {
    const matchesMode = classFilterMode === 'all' || cls.class_type === classFilterMode;
    const matchesCourse = classFilterCourse === 'all' || cls.course_id === classFilterCourse;
    return matchesMode && matchesCourse;
  });

  // Filtered notifications
  const filteredNotifications = notifications.filter(notif => {
    const matchesMode = notifFilterMode === 'all' || notif.class_mode === notifFilterMode;
    const matchesStatus = notifFilterStatus === 'all' || notif.status === notifFilterStatus;
    return matchesMode && matchesStatus;
  });

  return (
    <div dir={direction} className={`space-y-8 animate-in fade-in duration-300 ${fontClass}`}>
      {/* Top Welcome Banner */}
      <div className="bg-gradient-to-r from-emerald-950 via-emerald-900 to-emerald-850 text-white p-6 sm:p-8 rounded-3xl shadow-xl border-b-4 border-gold-500 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div className="space-y-1.5">
          <div className={`inline-flex items-center gap-2 px-3 py-1 rounded-lg bg-gold-500/20 text-gold-300 text-xs font-bold border border-gold-400/30 ${fontClass}`}>
            <ShieldCheck className="w-4 h-4 text-gold-400 shrink-0" />
            <span>{t('president_authority_badge')}</span>
          </div>
          <h2 className={`text-2xl sm:text-3xl font-bold text-white ${fontClass}`}>
            {t('president_title')}
          </h2>
          <p className="text-xs sm:text-sm text-emerald-200">
            {t('president_label')}: <strong>{t('president_official_name')}</strong> • {profile?.email}
          </p>
          <div className="inline-flex items-center gap-1.5 text-xs text-amber-200/90 pt-0.5">
            <MapPin className="w-3.5 h-3.5 text-gold-400 shrink-0" />
            <span>{t('institution_address_value')}</span>
          </div>
        </div>

        <div className={`bg-emerald-900/80 border border-emerald-700 px-4 py-3 rounded-2xl text-center sm:text-end space-y-1 ${fontClass}`}>
          <span className="text-[11px] text-emerald-300 block">{t('institutional_status_label')}</span>
          <div className="text-sm font-bold text-gold-400">{t('institutional_status_value')}</div>
          <div className="text-[11px] text-emerald-200">{t('currency_full_name')}</div>
        </div>
      </div>

      {/* Global Status Notice */}
      {courseUpdateNotice && (
        <div className="p-3 bg-emerald-50 text-emerald-900 rounded-xl border border-emerald-200 text-xs flex items-center gap-2 animate-in fade-in">
          <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{courseUpdateNotice}</span>
        </div>
      )}

      {/* Primary Navigation Tabs */}
      <div className={`flex border-b border-slate-200 text-xs sm:text-sm font-semibold gap-2 overflow-x-auto pb-1 ${fontClass}`}>
        <button
          onClick={() => setActiveTab('overview')}
          className={`pb-3 px-4 border-b-2 transition-colors flex items-center gap-2 whitespace-nowrap ${
            activeTab === 'overview'
              ? 'border-emerald-750 text-emerald-950 font-bold'
              : 'border-transparent text-slate-500 hover:text-slate-900'
          }`}
        >
          <GraduationCap className="w-4 h-4 text-emerald-700 shrink-0" />
          <span>{t('tab_overview')}</span>
        </button>

        <button
          onClick={() => setActiveTab('finance_department')}
          className={`pb-3 px-4 border-b-2 transition-colors flex items-center gap-2 whitespace-nowrap ${
            activeTab === 'finance_department' || activeTab === 'payment_settings'
              ? 'border-emerald-750 text-emerald-950 font-bold'
              : 'border-transparent text-slate-500 hover:text-slate-900'
          }`}
        >
          <CreditCard className="w-4 h-4 text-emerald-700 shrink-0" />
          <span>{t('tab_finance_department')}</span>
        </button>

        <button
          onClick={() => setActiveTab('courses_modes')}
          className={`pb-3 px-4 border-b-2 transition-colors flex items-center gap-2 whitespace-nowrap ${
            activeTab === 'courses_modes'
              ? 'border-emerald-750 text-emerald-950 font-bold'
              : 'border-transparent text-slate-500 hover:text-slate-900'
          }`}
        >
          <Globe className="w-4 h-4 text-emerald-700 shrink-0" />
          <span>{t('tab_courses_modes')}</span>
        </button>

        <button
          onClick={() => setActiveTab('classes')}
          className={`pb-3 px-4 border-b-2 transition-colors flex items-center gap-2 whitespace-nowrap ${
            activeTab === 'classes'
              ? 'border-emerald-750 text-emerald-950 font-bold'
              : 'border-transparent text-slate-500 hover:text-slate-900'
          }`}
        >
          <Layers className="w-4 h-4 text-emerald-700 shrink-0" />
          <span>{t('tab_classes')}</span>
        </button>

        <button
          onClick={() => setActiveTab('attendance_notifs')}
          className={`pb-3 px-4 border-b-2 transition-colors flex items-center gap-2 whitespace-nowrap ${
            activeTab === 'attendance_notifs'
              ? 'border-emerald-750 text-emerald-950 font-bold'
              : 'border-transparent text-slate-500 hover:text-slate-900'
          }`}
        >
          <Bell className="w-4 h-4 text-emerald-700 shrink-0" />
          <span>{t('tab_attendance_notifs')}</span>
        </button>

        <button
          onClick={() => setActiveTab('timetable_holidays')}
          className={`pb-3 px-4 border-b-2 transition-colors flex items-center gap-2 whitespace-nowrap ${
            activeTab === 'timetable_holidays'
              ? 'border-emerald-750 text-emerald-950 font-bold'
              : 'border-transparent text-slate-500 hover:text-slate-900'
          }`}
        >
          <CalendarDays className="w-4 h-4 text-emerald-700 shrink-0" />
          <span>{t('tab_timetable_holidays')}</span>
        </button>

        <button
          onClick={() => setActiveTab('books_syllabus')}
          className={`pb-3 px-4 border-b-2 transition-colors flex items-center gap-2 whitespace-nowrap ${
            activeTab === 'books_syllabus'
              ? 'border-emerald-750 text-emerald-950 font-bold'
              : 'border-transparent text-slate-500 hover:text-slate-900'
          }`}
        >
          <BookOpen className="w-4 h-4 text-emerald-700 shrink-0" />
          <span>{t('tab_books_syllabus')}</span>
        </button>

        <button
          onClick={() => setActiveTab('video_trials')}
          className={`pb-3 px-4 border-b-2 transition-colors flex items-center gap-2 whitespace-nowrap ${
            activeTab === 'video_trials'
              ? 'border-emerald-750 text-emerald-950 font-bold'
              : 'border-transparent text-slate-500 hover:text-slate-900'
          }`}
        >
          <Video className="w-4 h-4 text-emerald-700 shrink-0" />
          <span>{t('tab_video_trials')}</span>
        </button>

        <button
          onClick={() => setActiveTab('ads_management')}
          className={`pb-3 px-4 border-b-2 transition-colors flex items-center gap-2 whitespace-nowrap ${
            activeTab === 'ads_management'
              ? 'border-emerald-750 text-emerald-950 font-bold'
              : 'border-transparent text-slate-500 hover:text-slate-900'
          }`}
        >
          <Megaphone className="w-4 h-4 text-emerald-700 shrink-0" />
          <span>{t('tab_ads_management')}</span>
        </button>

        <button
          onClick={() => setActiveTab('daily_content')}
          className={`pb-3 px-4 border-b-2 transition-colors flex items-center gap-2 whitespace-nowrap ${
            activeTab === 'daily_content'
              ? 'border-emerald-750 text-emerald-950 font-bold'
              : 'border-transparent text-slate-500 hover:text-slate-900'
          }`}
        >
          <Sparkles className="w-4 h-4 text-amber-600 shrink-0" />
          <span>{t('tab_daily_islamic_content')}</span>
        </button>

        <button
          onClick={() => setActiveTab('prayer_management')}
          className={`pb-3 px-4 border-b-2 transition-colors flex items-center gap-2 whitespace-nowrap ${
            activeTab === 'prayer_management'
              ? 'border-emerald-750 text-emerald-950 font-bold'
              : 'border-transparent text-slate-500 hover:text-slate-900'
          }`}
        >
          <Compass className="w-4 h-4 text-emerald-700 shrink-0" />
          <span>{t('tab_prayer_management')}</span>
        </button>

        <button
          onClick={() => setActiveTab('staff_governance')}
          className={`pb-3 px-4 border-b-2 transition-colors flex items-center gap-2 whitespace-nowrap ${
            activeTab === 'staff_governance'
              ? 'border-emerald-750 text-emerald-950 font-bold'
              : 'border-transparent text-slate-500 hover:text-slate-900'
          }`}
        >
          <UserCog className="w-4 h-4 text-emerald-700 shrink-0" />
          <span>{t('tab_staff_governance')}</span>
        </button>

        <button
          onClick={() => setActiveTab('students_directory')}
          className={`pb-3 px-4 border-b-2 transition-colors flex items-center gap-2 whitespace-nowrap ${
            activeTab === 'students_directory'
              ? 'border-emerald-750 text-emerald-950 font-bold'
              : 'border-transparent text-slate-500 hover:text-slate-900'
          }`}
        >
          <GraduationCap className="w-4 h-4 text-emerald-700 shrink-0" />
          <span>
            {pickText(
              `Students Directory (${formatNumber(studentsList.length)})`,
              `छात्र निर्देशिका (${formatNumber(studentsList.length)})`,
              `طلبہ کی ڈائریکٹری (${formatNumber(studentsList.length)})`
            )}
          </span>
        </button>

        <button
          onClick={() => setActiveTab('teachers_directory')}
          className={`pb-3 px-4 border-b-2 transition-colors flex items-center gap-2 whitespace-nowrap ${
            activeTab === 'teachers_directory'
              ? 'border-emerald-750 text-emerald-950 font-bold'
              : 'border-transparent text-slate-500 hover:text-slate-900'
          }`}
        >
          <Award className="w-4 h-4 text-emerald-700 shrink-0" />
          <span>
            {pickText(
              `Teachers Directory (${formatNumber(teachersList.length)})`,
              `शिक्षक निर्देशिका (${formatNumber(teachersList.length)})`,
              `اساتذۂ کرام کی ڈائریکٹری (${formatNumber(teachersList.length)})`
            )}
          </span>
        </button>
      </div>

      {/* TAB 1: EXECUTIVE OVERVIEW & ADMISSIONS */}
      {activeTab === 'overview' && (
        <div className="space-y-8 animate-in fade-in">
          {studentsReadError && (
            <div className={`p-3 bg-amber-50 text-amber-950 rounded-xl border border-amber-300 text-xs flex flex-wrap items-center justify-between gap-2 ${fontClass}`} role="alert">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                <div>
                  <div className="font-bold">{pickText('Students could not be loaded', 'छात्र लोड नहीं हो सके', 'طلبہ لوڈ نہیں ہو سکے')}</div>
                  <div className="text-[11px] opacity-80 break-words">{studentsReadError}</div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => loadDashboardData()}
                disabled={admissionsLoading}
                className="px-3 py-1.5 rounded-lg bg-amber-600 text-white font-bold text-xs hover:bg-amber-700 disabled:opacity-60"
              >
                {admissionsLoading ? pickText('Retrying...', 'पुनः प्रयास...', 'دوبارہ کوشش...') : pickText('Retry', 'पुनः प्रयास करें', 'دوبارہ کوشش کریں')}
              </button>
            </div>
          )}
          {/* Institutional Metric Summary */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center shrink-0">
                <Users className="w-6 h-6" />
              </div>
              <div>
                <span className={`text-xs text-slate-500 ${fontClass}`}>{t('hero_stat_students')}</span>
                <div className="text-xl font-bold text-slate-900 tabular-nums">
                  {formatNumber(studentsList.length)}
                </div>
              </div>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center shrink-0">
                <Coins className="w-6 h-6" />
              </div>
              <div>
                <span className={`text-xs text-slate-500 ${fontClass}`}>{t('zakat_reserve_audit')}</span>
                <div className="text-xl font-bold text-slate-900 tabular-nums">{formatCurrency(zakatReserveTotal)}</div>
              </div>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-blue-100 text-blue-800 flex items-center justify-center shrink-0">
                <BookOpen className="w-6 h-6" />
              </div>
              <div>
                <span className={`text-xs text-slate-500 ${fontClass}`}>{t('hero_stat_courses')}</span>
                <div className={`text-xl font-bold text-slate-900 tabular-nums ${fontClass}`}>
                  {formatNumber(courses.length)} {pickText('Programs', 'पाठ्यक्रम', 'شعبہ جات')}
                </div>
              </div>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-purple-100 text-purple-800 flex items-center justify-center shrink-0">
                <Award className="w-6 h-6" />
              </div>
              <div>
                <span className={`text-xs text-slate-500 ${fontClass}`}>{t('role_alima')}</span>
                <div className={`text-xl font-bold text-slate-900 tabular-nums ${fontClass}`}>
                  {formatNumber(studentsList.filter(s => s.is_alima).length)}
                </div>
              </div>
            </div>
          </div>

          {/* CRITICAL SECURITY FEATURE: President-Authorized Nazim Promotion Boundary */}
          <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-sm space-y-6">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 border-b border-slate-100 pb-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <UserCheck className="w-5 h-5 text-emerald-700 shrink-0" />
                  <h3 className={`text-lg font-bold text-slate-900 ${fontClass}`}>
                    {pickText(
                      'Presidential Allowlist: Nazim-e-Taleemaat Authorization',
                      'अध्यक्षीय अनुमोदन सूची: नाज़िम-ए-तालीमात प्राधिकार',
                      'صدارتی توثیق: ناظمِ تعلیمات تعیناتی و الاؤلسٹ'
                    )}
                  </h3>
                </div>
                <p className={`text-xs text-slate-500 leading-relaxed ${fontClass}`}>
                  {pickText(
                    'Bulk legacy promotions are strictly prevented. Only individual accounts signed off by the President receive Nazim-e-Taleemaat privileges.',
                    'सामूहिक पदोन्नति सख़्ती से प्रतिबंधित है। केवल अध्यक्ष द्वारा प्रमाणित व्यक्तिगत खातों को ही नाज़िम-ए-तालीमात के अधिकार मिलते हैं।',
                    'سیکیورٹی قواعد کے مطابق تمام سابقہ ناظم اکاؤنٹس کو خودکار طریقہ سے ترقی نہیں دی جا سکتی۔ صرف صدرِ محترم کی تصدیق شدہ الاؤلسٹ لاگو ہوگی۔'
                  )}
                </p>
              </div>

              <span className="text-xs font-mono font-bold bg-amber-50 text-amber-800 px-3 py-1 rounded-full border border-amber-200 shrink-0">
                {pickText('RBAC Protocol V28 Enforced', 'RBAC प्रोटोकॉल V28 लागू', 'RBAC پروٹوکول V28 نافذ')}
              </span>
            </div>

            {allowlistNotice && (
              <div className={`p-3 bg-emerald-50 text-emerald-800 rounded-xl border border-emerald-200 text-xs flex items-center gap-2 ${fontClass}`}>
                <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>{allowlistNotice}</span>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Allowlist Form */}
              <form onSubmit={handleAuthorizePromotion} className="space-y-4 bg-slate-50 p-5 rounded-2xl border border-slate-200">
                <h4 className={`font-bold text-xs uppercase tracking-wider text-slate-700 ${fontClass}`}>
                  {pickText(
                    'Authorize Account for Nazim-e-Taleemaat',
                    'नाज़िम-ए-तालीमात के लिए खाता अधिकृत करें',
                    'نئے ناظمِ تعلیمات کی صدارتی منظوری'
                  )}
                </h4>
                <div>
                  <label className={`block text-xs font-semibold text-slate-700 mb-1 ${fontClass}`}>
                    {pickText(
                      'Account ID / Email / Full Name:',
                      'खाता आईडी / ईमेल / पूरा नाम:',
                      'اکاؤنٹ شناخت / ای میل / نام:'
                    )}
                  </label>
                  <input
                    type="text"
                    value={candidateId}
                    onChange={e => setCandidateId(e.target.value)}
                    placeholder="usr-taleemaat-02 (Maulana Tariq)"
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-emerald-600"
                  />
                </div>
                <button
                  type="submit"
                  className={`w-full py-2 bg-emerald-850 hover:bg-emerald-900 text-white font-bold rounded-xl text-xs shadow transition-colors flex items-center justify-center gap-2 ${fontClass}`}
                >
                  <ShieldCheck className="w-4 h-4 text-gold-400" />
                  <span>
                    {pickText(
                      'Sign Off & Add to Allowlist',
                      'हस्ताक्षर करें व सूची में जोड़ें',
                      'الاؤلسٹ میں صدارتی توثیق شامل کریں'
                    )}
                  </span>
                </button>
              </form>

              {/* Current Approved List */}
              <div className="space-y-3">
                <h4 className={`font-bold text-xs uppercase tracking-wider text-slate-700 ${fontClass}`}>
                  {pickText(
                    'Currently Authorized Accounts:',
                    'वर्तमान में अधिकृत खाते:',
                    'فی الوقت منظور شدہ ناظمینِ تعلیمات:'
                  )}
                </h4>
                <div className="space-y-2">
                  {promotedAccounts.map((acc, idx) => (
                    <div key={idx} className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-between text-xs gap-2">
                      <div className={`flex items-center gap-2 font-medium text-emerald-950 ${fontClass}`}>
                        <CheckCircle className="w-4 h-4 text-emerald-700 shrink-0" />
                        <span>{acc}</span>
                      </div>
                      <span className="text-[10px] bg-emerald-200 text-emerald-800 px-2 py-0.5 rounded font-mono font-bold shrink-0">
                        {pickText('VERIFIED', 'सत्यापित', 'توثیق شدہ')}
                      </span>
                    </div>
                  ))}
                </div>
                <div className={`p-3 rounded-xl bg-amber-50 border border-amber-200 text-[11px] text-amber-800 flex items-start gap-2 leading-relaxed ${fontClass}`}>
                  <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  <span>
                    {pickText(
                      'Unverified legacy Nazim accounts outside this allowlist have zero academic modification privileges.',
                      'इस अनुमोदन सूची से बाहर के पुराने नाज़िम खातों को शैक्षणिक अभिलेख बदलने का कोई अधिकार नहीं है।',
                      'عام ناظم اکاؤنٹس جن کا نام الاؤلسٹ میں نہیں ہے، تدریسی ریکارڈز یا پالیسیوں میں ترمیم کا اختیار نہیں رکھتے۔'
                    )}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* INSTITUTIONAL ADMISSIONS SUPREME DECISION AUTHORITY */}
          <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 border-b border-slate-100 pb-4">
              <div>
                <div className="flex items-center gap-2">
                  <GraduationCap className="w-5 h-5 text-emerald-800 shrink-0" />
                  <h3 className={`text-lg font-bold text-slate-900 ${fontClass}`}>
                    {pickText(
                      'Supreme Institutional Authority: Final Admissions Approvals',
                      'सर्वोच्च संस्थागत प्राधिकार: अंतिम प्रवेश स्वीकृति',
                      'صدارتی دائرۂ اختیار: داخلہ درخواستوں کی حتمی منظوری و تصدیق'
                    )}
                  </h3>
                </div>
                <p className={`text-xs text-slate-500 mt-0.5 leading-relaxed ${fontClass}`}>
                  {pickText(
                    'Under constitutional governance, final legal enrollment approval or rejection is vested strictly in the President.',
                    'संस्थागत नियमावली के अंतर्गत किसी भी छात्र के प्रवेश की अंतिम स्वीकृति या अस्वीकृति केवल माननीय अध्यक्ष के हस्ताक्षर से मान्य है।',
                    'جامعہ کے سیکیورٹی و انتظامی ضوابط کے تحت، امیدوار کو داخلہ دینے یا مسترد کرنے کا حتمی اختیار صرف صدرِ محترم کے دستخط سے حاصل ہے۔'
                  )}
                </p>
              </div>

              <span className={`text-xs font-mono font-bold bg-emerald-50 text-emerald-800 px-3 py-1 rounded-full border border-emerald-200 shrink-0 ${fontClass}`}>
                {pickText('FINAL DECREE AUTHORITY', 'अंतिम निर्णय प्राधिकार', 'حتمی صدارتی اختیار')}
              </span>
            </div>

            {admissionNotice && (
              <div className={`p-3 bg-emerald-50 text-emerald-900 rounded-xl border border-emerald-200 text-xs flex items-center gap-2 ${fontClass}`}>
                <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>{admissionNotice}</span>
              </div>
            )}

            {admissionsReadError && (
              <div className={`p-3 bg-amber-50 text-amber-950 rounded-xl border border-amber-300 text-xs flex flex-wrap items-center justify-between gap-2 ${fontClass}`} role="alert">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                  <div>
                    <div className="font-bold">{pickText('Admissions could not be loaded', 'प्रवेश सूची लोड नहीं हो सकी', 'داخلہ درخواستیں لوڈ نہیں ہو سکیں')}</div>
                    <div className="text-[11px] opacity-80 break-words">{admissionsReadError}</div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => loadDashboardData()}
                  disabled={admissionsLoading}
                  className="px-3 py-1.5 rounded-lg bg-amber-600 text-white font-bold text-xs hover:bg-amber-700 disabled:opacity-60"
                >
                  {admissionsLoading ? pickText('Retrying...', 'पुनः प्रयास...', 'دوبارہ کوشش...') : pickText('Retry', 'पुनः प्रयास करें', 'دوبارہ کوشش کریں')}
                </button>
              </div>
            )}

            {admissionError && (
              <div className={`p-3 bg-red-50 text-red-900 rounded-xl border border-red-200 text-xs flex items-center justify-between ${fontClass}`}>
                <div className="flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
                  <span>{admissionError}</span>
                </div>
                <button type="button" onClick={() => setAdmissionError(null)} className="text-xs text-red-700 font-bold hover:underline">
                  {t('btn_close')}
                </button>
              </div>
            )}

            <div className="overflow-x-auto">
              <table className="w-full text-start text-xs sm:text-sm border-collapse">
                <thead>
                  <tr className={`bg-slate-100 border-b border-slate-200 text-slate-700 font-bold ${fontClass}`}>
                    <th className="p-3">{pickText('Applicant & Father', 'आवेदक व पिता का नाम', 'امیدوار و ولدیت')}</th>
                    <th className="p-3">{pickText('Course & Level', 'पाठ्यक्रम व स्तर', 'کورس و درجہ')}</th>
                    <th className="p-3">{pickText('Contact & Education', 'संपर्क व पूर्व शिक्षा', 'رابطہ و تعلیم')}</th>
                    <th className="p-3">{pickText('Status', 'स्थिति', 'حالت')}</th>
                    <th className="p-3 text-center">{pickText('Final Decree', 'अंतिम निर्णय', 'صدارتی فیصلہ')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {admissions.map(adm => (
                    <tr key={adm.id} className="hover:bg-slate-50">
                      <td className="p-3">
                        <div className={`font-bold text-slate-900 ${fontClass}`}>{adm.applicant_name}</div>
                        <div className={`text-[11px] text-slate-500 ${fontClass}`}>
                          {pickText('S/o', 'पिता:', 'ولد')} {adm.father_name}
                        </div>
                        {adm.application_no && (
                          <div className="text-[10px] font-mono text-emerald-800 font-bold">{adm.application_no}</div>
                        )}
                      </td>
                      <td className="p-3">
                        <div className={`font-medium text-emerald-950 ${fontClass}`}>{adm.course_name}</div>
                        <div className="text-[11px] text-slate-500">{adm.requested_level || pickText('General', 'सामान्य', 'عمومی')}</div>
                      </td>
                      <td className="p-3">
                        <div className="text-xs text-slate-700 font-mono">{adm.phone || '—'}</div>
                        <div className={`text-[11px] text-slate-500 ${fontClass}`}>{adm.previous_education || '—'}</div>
                      </td>
                      <td className="p-3">
                        <span className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-bold ${fontClass} ${
                          adm.status === 'accepted' ? 'bg-emerald-100 text-emerald-800' :
                          adm.status === 'rejected' ? 'bg-red-100 text-red-800' : 
                          adm.status === 'under_review' ? 'bg-blue-100 text-blue-800' : 'bg-amber-100 text-amber-800'
                        }`}>
                          {adm.status === 'accepted'
                            ? pickText('Accepted', 'स्वीकृत', 'منظور شدہ')
                            : adm.status === 'rejected'
                            ? pickText('Rejected', 'अस्वीकृत', 'مسترد شدہ')
                            : adm.status === 'under_review'
                            ? pickText('Under Nazim Review', 'नाज़िम समीक्षाधीन', 'زیرِ غور ناظمِ تعلیمات')
                            : pickText('Pending', 'लंबित', 'منتظر')}
                        </span>
                      </td>
                      <td className="p-3 text-center">
                        {adm.status !== 'accepted' && adm.status !== 'rejected' ? (
                          <div className="flex items-center justify-center gap-2">
                            <button
                              type="button"
                              onClick={() => handlePresidentAdmissionDecision(adm.id, 'accepted')}
                              className={`px-3 py-1.5 rounded-lg bg-emerald-800 hover:bg-emerald-750 text-white text-xs font-bold inline-flex items-center gap-1 shadow-sm transition-colors ${fontClass}`}
                              title={pickText('Presidential Approval', 'अध्यक्षीय स्वीकृति', 'صدارتی منظوری')}
                            >
                              <CheckCircle2 className="w-3.5 h-3.5 text-gold-300" />
                              <span>{pickText('Approve Admission', 'प्रवेश स्वीकृत करें', 'داخلہ منظور کریں')}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handlePresidentAdmissionDecision(adm.id, 'rejected')}
                              className={`px-2.5 py-1.5 rounded-lg bg-red-700 hover:bg-red-800 text-white text-xs font-bold inline-flex items-center gap-1 shadow-sm transition-colors ${fontClass}`}
                              title={pickText('Reject Application', 'आवेदन अस्वीकृत करें', 'درخواست مسترد کریں')}
                            >
                              <XCircle className="w-3.5 h-3.5" />
                              <span>{pickText('Reject', 'अस्वीकृत', 'مسترد')}</span>
                            </button>
                          </div>
                        ) : (
                          <span className={`text-xs font-semibold text-slate-400 font-mono ${fontClass}`}>
                            {pickText('Decree Issued', 'निर्णय जारी', 'فیصلہ صادر شدہ')}
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Financial Audit: Zakat and General Ledger */}
          <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-sm space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
              <h3 className={`text-lg font-bold text-slate-900 flex items-center gap-2 ${fontClass}`}>
                <Coins className="w-5 h-5 text-amber-600 shrink-0" />
                <span>{t('zakat_reserve_audit')}</span>
              </h3>
              <button
                type="button"
                onClick={() => setActiveTab('finance_department')}
                className={`text-xs font-bold text-emerald-800 hover:text-emerald-950 flex items-center gap-1 ${fontClass}`}
              >
                <span>{t('tab_finance_department')}</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            {zakatFunds.length === 0 ? (
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-xs text-slate-600">
                {pickText(
                  'No live fund records are configured yet. Only recorded verified receipts are included in the Zakat total above.',
                  'अभी कोई लाइव फंड रिकॉर्ड कॉन्फ़िगर नहीं है। ऊपर दिए गए ज़कात कुल में केवल दर्ज सत्यापित प्राप्तियाँ शामिल हैं।',
                  'ابھی کوئی لائیو فنڈ ریکارڈ موجود نہیں ہے۔ اوپر دی گئی زکوٰۃ رقم میں صرف درج تصدیق شدہ وصولیاں شامل ہیں۔'
                )}
              </div>
            ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {zakatFunds.map(fund => {
                const pct = fund.target_amount > 0 ? Math.min(100, Math.round((fund.balance / fund.target_amount) * 100)) : 0;
                return (
                  <div
                    key={fund.id}
                    className="p-6 rounded-2xl border border-slate-200 bg-slate-50/80 flex flex-col justify-between space-y-4"
                  >
                    <div className="space-y-2.5">
                      <h5 className={`font-bold text-sm sm:text-base text-slate-900 ${fontClass} leading-relaxed`}>
                        {pickText(fund.title, fund.title_hi, fund.title_ur)}
                      </h5>
                      <div className="text-xl font-extrabold text-emerald-800 tabular-nums">
                        {formatCurrency(fund.balance)}
                      </div>
                      <p className={`text-xs text-slate-600 ${fontClass} leading-relaxed`}>
                        {pickText(fund.description, fund.description_hi, fund.description_ur)}
                      </p>
                    </div>
                    <div className="space-y-1.5 pt-2 border-t border-slate-200">
                      <div className="flex justify-between text-[11px] text-slate-500 font-semibold tabular-nums">
                        <span>{formatPercent(pct, 0)}</span>
                        <span>{formatCurrency(fund.target_amount)}</span>
                      </div>
                      <div className="w-full h-1.5 bg-slate-200 rounded-full overflow-hidden">
                        <div className="h-1.5 bg-emerald-600 rounded-full" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
            )}
          </div>

          {/* Non-Destructive Browser Data Backup Instructions & Complete JSON Export */}
          <div className="bg-emerald-950 text-white rounded-3xl border border-emerald-800 p-6 sm:p-8 shadow-md space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-emerald-800/80 pb-4">
              <div className="space-y-1 max-w-2xl">
                <div className={`flex items-center gap-2 text-amber-300 text-xs font-bold ${fontClass}`}>
                  <ShieldCheck className="w-4 h-4 shrink-0" />
                  <span>
                    {pickText(
                      'Browser Data Preservation (Non-Destructive)',
                      'ब्राउज़र डेटा सुरक्षा (अपरिवर्तनीय बैकअप)',
                      'براؤزر ڈیٹا کا محفوظ بیک اپ (بغیر کسی تبدیلی کے)'
                    )}
                  </span>
                </div>
                <h3 className={`text-lg font-bold text-white ${fontClass}`}>
                  {pickText(
                    'President Manual Browser Backup Checklist (3 JSON Files)',
                    'अध्यक्ष के लिए मैनुअल ब्राउज़र बैकअप चेकलिस्ट (3 JSON फ़ाइलें)',
                    'صدرِ جامعہ کے لیے براؤزر بیک اپ چیک لسٹ (۳ JSON فائلیں)'
                  )}
                </h3>
                <p className={`text-xs text-emerald-100/90 leading-relaxed ${fontClass}`}>
                  {pickText(
                    'Download all 3 JSON backups from every active President or operator browser before clearing cache or running future cloud migrations. All exports are strictly read-only.',
                    'कैश साफ़ करने या क्लाउड माइग्रेशन से पहले हर सक्रिय अध्यक्ष/ऑपरेटर ब्राउज़र से तीनों JSON बैकअप डाउनलोड करें। सभी निर्यात पूर्णतः सुरक्षित व केवल-पठनीय हैं।',
                    'کیشے صاف کرنے یا کلاؤڈ منتقلی سے قبل ہر فعال صدر یا مجاز آپریٹر کے براؤزر سے تینوں JSON بیک اپ محفوظ کر لیں۔ یہ تمام بیک اپ صرف پڑھنے کی نوعیت کے ہیں اور کوئی ڈیٹا حذف نہیں کرتے۔'
                  )}
                </p>
              </div>

              <button
                type="button"
                onClick={handleExportCompleteBrowserBackup}
                className={`px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs shadow-sm flex items-center justify-center gap-2 transition-colors w-full sm:w-auto max-w-full whitespace-normal text-start sm:text-center ${fontClass}`}
              >
                <Download className="w-4 h-4 shrink-0" />
                <span>
                  {pickText(
                    'Download Complete Browser Backup (All 26+ Keys)',
                    'संपूर्ण ब्राउज़र बैकअप डाउनलोड करें (सभी 26+ कुंजियाँ)',
                    'مکمل براؤزر بیک اپ ڈاؤن لوڈ کریں (تمام ۲۶+ ریکارڈز)'
                  )}
                </span>
              </button>
            </div>

            {backupExportNotice && (
              <div className={`p-3 rounded-xl bg-emerald-900/80 border border-emerald-600/60 text-xs text-emerald-100 flex items-center gap-2 ${fontClass}`}>
                <CheckCircle2 className="w-4 h-4 text-amber-300 shrink-0" />
                <span>{backupExportNotice}</span>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
              <div className="p-4 rounded-2xl bg-emerald-900/50 border border-emerald-800 space-y-2">
                <div className={`font-bold text-amber-300 ${fontClass}`}>
                  {pickText('1. Finance & Payment Backup', '1. वित्त व भुगतान बैकअप', '۱۔ مالیات و ادائیگی بیک اپ')}
                </div>
                <div className="font-mono text-[11px] text-emerald-200 break-all">
                  jhb-finance-backup-YYYY-MM-DD.json
                </div>
                <p className={`text-emerald-100/80 leading-relaxed ${fontClass}`}>
                  {pickText(
                    'Open Finance & Payment Settings and click "Export Backup (JSON)".',
                    'वित्त व भुगतान सेटिंग्स खोलें और "बैकअप डाउनलोड (JSON)" पर क्लिक करें।',
                    'مالیات و ادائیگی کی ترتیبات میں جا کر "بیک اپ ڈاؤن لوڈ (JSON)" پر کلک کریں۔'
                  )}
                </p>
                <button
                  type="button"
                  onClick={() => setActiveTab('payment_settings')}
                  className={`text-amber-300 hover:text-amber-200 font-bold underline ${fontClass}`}
                >
                  {pickText('Go to Finance Settings ->', 'वित्त सेटिंग्स पर जाएं ->', 'مالیاتی ترتیبات کھولیں <-')}
                </button>
              </div>

              <div className="p-4 rounded-2xl bg-emerald-900/50 border border-emerald-800 space-y-2">
                <div className={`font-bold text-amber-300 ${fontClass}`}>
                  {pickText('2. Advertisements Backup', '2. विज्ञापन बैकअप', '۲۔ اشتہارات بیک اپ')}
                </div>
                <div className="font-mono text-[11px] text-emerald-200 break-all">
                  jamia-advertisements-backup-YYYY-MM-DD.json
                </div>
                <p className={`text-emerald-100/80 leading-relaxed ${fontClass}`}>
                  {pickText(
                    'Open Advertisement Management and click "Export JSON Backup".',
                    'विज्ञापन प्रबंधन खोलें और "JSON बैकअप डाउनलोड करें" पर क्लिक करें।',
                    'اشتہارات کے انتظام میں جا کر "JSON بیک اپ ڈاؤن لوڈ" پر کلک کریں۔'
                  )}
                </p>
                <button
                  type="button"
                  onClick={() => setActiveTab('ads_management')}
                  className={`text-amber-300 hover:text-amber-200 font-bold underline ${fontClass}`}
                >
                  {pickText('Go to Advertisement Tab ->', 'विज्ञापन टैब पर जाएं ->', 'اشتہارات ٹیب کھولیں <-')}
                </button>
              </div>

              <div className="p-4 rounded-2xl bg-emerald-900/50 border border-emerald-800 space-y-2">
                <div className={`font-bold text-amber-300 ${fontClass}`}>
                  {pickText('3. Complete Browser Snapshot', '3. संपूर्ण ब्राउज़र स्नैपशॉट', '۳۔ مکمل براؤزر سنیپ شاٹ')}
                </div>
                <div className="font-mono text-[11px] text-emerald-200 break-all">
                  jhbs-complete-browser-backup-YYYY-MM-DD.json
                </div>
                <p className={`text-emerald-100/80 leading-relaxed ${fontClass}`}>
                  {pickText(
                    'Saves all 26 static jh_* keys, madrasa_lang, and dynamic jh_board_sync_* boards. Store files in an offline encrypted folder.',
                    'सभी 26 jh_* कुंजियाँ, madrasa_lang और jh_board_sync_* बोर्ड सहेजता है। फ़ाइलों को सुरक्षित ऑफ़लाइन एन्क्रिप्टेड फ़ोल्डर में रखें।',
                    'تمام ۲۶ jh_* ریکارڈز، زبان اور ڈیجیٹل بورڈز محفوظ کرتا ہے۔ تمام فائلیں محفوظ آف لائن انکرپٹڈ فولڈر میں رکھیں۔'
                  )}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: ALL 8 COURSES MODES & 5-YEAR DINIYAT CURRICULUM */}
      {activeTab === 'courses_modes' && (
        <div className="space-y-8 animate-in fade-in">
          {/* Section 1: All 8 Official Courses Mode Configuration */}
          <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-sm space-y-6">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 border-b border-slate-100 pb-4">
              <div>
                <div className="flex items-center gap-2">
                  <Globe className="w-5 h-5 text-emerald-700 shrink-0" />
                  <h3 className={`text-lg font-bold text-slate-900 ${fontClass}`}>
                    {pickText(
                      'Official 8 Courses Learning Mode Configuration',
                      '8 आधिकारिक पाठ्यक्रम शिक्षण माध्यम विन्यास',
                      'تمام ۸ سرکاری کورسز کے تدریسی موڈز کی ترتیب'
                    )}
                  </h3>
                </div>
                <p className={`text-xs text-slate-500 mt-1 leading-relaxed ${fontClass}`}>
                  {pickText(
                    'The President can configure each official course as Online Only, Offline Only, or Both. Both modes are enabled by default across all 8 courses.',
                    'अध्यक्ष महोदय प्रत्येक आधिकारिक पाठ्यक्रम को ऑनलाइन, ऑफ़लाइन या दोनों माध्यमों के लिए निर्धारित कर सकते हैं। डिफ़ॉल्ट रूप से दोनों सक्रिय हैं।',
                    'صدرِ محترم ہر کورس کو آن لائن، حضوری (آف لائن) یا دونوں موڈز کے لیے فعال یا محدود کر سکتے ہیں۔ ڈیفالٹ میں تمام ۸ کورسز دونوں موڈز کو سپورٹ کرتے ہیں۔'
                  )}
                </p>
              </div>

              <span className={`text-xs font-mono font-bold bg-emerald-100 text-emerald-900 px-3 py-1 rounded-full shrink-0 ${fontClass}`}>
                {pickText(`${formatNumber(8)} ACCREDITED COURSES`, `${formatNumber(8)} मान्यता प्राप्त पाठ्यक्रम`, `${formatNumber(8)} منظور شدہ کورسز`)}
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {courses.map(course => (
                <div key={course.id} className="p-4 rounded-2xl border border-slate-200 bg-slate-50/70 hover:bg-slate-50 transition-colors flex flex-col justify-between space-y-3">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-mono font-bold bg-slate-200 px-2 py-0.5 rounded text-slate-700">
                        {course.code}
                      </span>
                      <span className="text-[11px] font-bold text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded-full">
                        {pickText(course.duration, course.duration_hi || course.duration, course.duration_ur || course.duration)}
                      </span>
                    </div>

                    <h4 className={`font-bold text-slate-900 text-sm ${fontClass}`}>
                      {pickText(course.name, course.name_hi || course.name, course.name_ur)}
                    </h4>

                    <p className={`text-[11px] text-slate-600 line-clamp-2 leading-relaxed ${fontClass}`}>
                      {pickText(course.description, course.description_hi || course.description, course.description_ur)}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-slate-200 space-y-2">
                    <span className={`text-[10px] font-semibold text-slate-500 uppercase tracking-wider block ${fontClass}`}>
                      {pickText('Configured Mode:', 'निर्धारित माध्यम:', 'فعال تعلیمی موڈ:')}
                    </span>

                    {/* Quick Mode Toggle Selector */}
                    <div className={`grid grid-cols-3 gap-1 bg-white p-1 rounded-xl border border-slate-200 text-[10px] font-bold ${fontClass}`}>
                      <button
                        type="button"
                        onClick={() => handleToggleCourseMode(course.id, 'both')}
                        className={`py-1 rounded-lg transition-colors text-center ${
                          (course.learning_mode || 'both') === 'both'
                            ? 'bg-emerald-800 text-white shadow-xs'
                            : 'text-slate-600 hover:bg-slate-100'
                        }`}
                      >
                        {pickText('Both', 'दोनों', 'دونوں')}
                      </button>

                      <button
                        type="button"
                        onClick={() => handleToggleCourseMode(course.id, 'online')}
                        className={`py-1 rounded-lg transition-colors text-center ${
                          course.learning_mode === 'online'
                            ? 'bg-teal-700 text-white shadow-xs'
                            : 'text-slate-600 hover:bg-slate-100'
                        }`}
                      >
                        {pickText('Online', 'ऑनलाइन', 'آن لائن')}
                      </button>

                      <button
                        type="button"
                        onClick={() => handleToggleCourseMode(course.id, 'offline')}
                        className={`py-1 rounded-lg transition-colors text-center ${
                          course.learning_mode === 'offline'
                            ? 'bg-amber-700 text-white shadow-xs'
                            : 'text-slate-600 hover:bg-slate-100'
                        }`}
                      >
                        {pickText('Offline', 'कैंपस', 'حضوری')}
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Section 2: DINIYAT 5-YEAR STRUCTURE & CURRICULUM CONFIGURATION */}
          <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-sm space-y-6">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 border-b border-slate-100 pb-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <Layers className="w-5 h-5 text-emerald-700 shrink-0" />
                  <h3 className={`text-lg font-bold text-slate-900 ${fontClass}`}>
                    {pickText(
                      'Diniyat: 5-Year Curriculum & Academic Progression Structure',
                      'दीनियात: 5-वर्षीय पाठ्यक्रम एवं शैक्षणिक संरचना',
                      'دینیات: ۵ سالہ تعلیمی درجات و نصاب کی صدارتی ترتیب'
                    )}
                  </h3>
                </div>
                <p className={`text-xs text-slate-500 leading-relaxed ${fontClass}`}>
                  {pickText(
                    'Manage the five progressive academic years of Diniyat (Sal-e-Awwal to Sal-e-Panjam) and their syllabus focus.',
                    'दीनियात के पाँच क्रमिक शैक्षणिक वर्षों (साल-ए-अव्वल से साल-ए-पंजुम) व पाठ्यक्रम का प्रबंधन करें।',
                    'دینیات کی باضابطہ ۵ سالہ نصابی تقسیم (سالِ اول تا سالِ پنجم)۔ صدرِ محترم ہر سال کے بنیادی مضامین اور تدریسی اہداف کا انتظام کر سکتے ہیں۔'
                  )}
                </p>
              </div>

              <span className={`text-xs font-mono font-bold bg-gold-100 text-emerald-950 px-3 py-1 rounded-full border border-gold-300 shrink-0 ${fontClass}`}>
                {pickText('OFFICIAL 5-YEAR PROGRAM', 'आधिकारिक 5-वर्षीय कार्यक्रम', 'باضابطہ ۵ سالہ نصاب')}
              </span>
            </div>

            {/* 5 Diniyat Academic Levels List */}
            <div className="space-y-3">
              {diniyatLevels.map(lvl => (
                <div key={lvl.id} className="p-4 rounded-2xl border border-emerald-100 bg-emerald-50/40 hover:bg-emerald-50 transition-colors flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                  <div className="flex items-start gap-3">
                    <span className="w-8 h-8 rounded-full bg-emerald-850 text-gold-300 font-bold text-xs flex items-center justify-center shrink-0 mt-0.5 tabular-nums">
                      {formatNumber(lvl.level_number)}
                    </span>
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <h4 className={`font-bold text-slate-900 text-sm ${fontClass}`}>
                          {pickText(lvl.level_name, lvl.level_name_hi || lvl.level_name, lvl.level_name_ur)}
                        </h4>
                        <span className={`text-[10px] font-mono text-emerald-800 bg-emerald-200/60 px-2 py-0.5 rounded font-semibold ${fontClass}`}>
                          {pickText(`Year ${formatNumber(lvl.level_number)}`, `वर्ष ${formatNumber(lvl.level_number)}`, `سال ${formatNumber(lvl.level_number)}`)}
                        </span>
                      </div>
                      <p className={`text-xs text-slate-600 leading-relaxed ${fontClass}`}>
                        {pickText(lvl.description || '', lvl.description_hi || lvl.description || '', lvl.description_ur || '')}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleOpenEditLevel(lvl)}
                    className={`px-3 py-1.5 rounded-xl bg-white border border-slate-300 hover:border-emerald-500 text-slate-700 hover:text-emerald-900 font-bold text-xs flex items-center gap-1.5 shadow-2xs shrink-0 ${fontClass}`}
                  >
                    <Edit3 className="w-3.5 h-3.5 text-emerald-600" />
                    <span>{pickText('Configure Syllabus', 'पाठ्यक्रम संपादित करें', 'نصاب میں ترمیم')}</span>
                  </button>
                </div>
              ))}
            </div>

            {/* Preserve 5 Alima Levels Reference */}
            <div className={`p-4 bg-purple-50 rounded-2xl border border-purple-200 flex flex-wrap items-center justify-between gap-2 text-xs text-purple-950 ${fontClass}`}>
              <div className="space-y-0.5">
                <span className="font-bold">
                  {pickText(
                    'Preserved 5-Year Alima Program Levels:',
                    'संरक्षित 5-वर्षीय आलिमा पाठ्यक्रम के स्तर:',
                    'شعبۂ بنات: ۵ سالہ عالمہ کورس کے درجات محفوظ ہیں:'
                  )}
                </span>
                <p className="text-[11px] text-purple-900 leading-relaxed">
                  {pickText(
                    '1. I’dadiyah • 2. Ula • 3. Saniyah • 4. Salisah • 5. Dawrah-e-Hadith',
                    '१. इदादिया • २. ऊला • ३. सानिया • ४. सालिसा • ५. दौरा-ए-हदीस शरीफ़',
                    '۱. اعدادیہ • ۲. اولیٰ • ۳. ثانیہ • ۴. ثالثہ • ۵. دورۂ حدیث شریف'
                  )}
                </p>
              </div>
              <span className="text-[10px] font-mono font-bold bg-purple-200 text-purple-900 px-2.5 py-1 rounded-full shrink-0">
                {pickText('5 ALIMA LEVELS VERIFIED', '5 आलिमा स्तर सत्यापित', '۵ درجاتِ عالمہ محفوظ')}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: SEPARATE ONLINE & OFFLINE CLASSES */}
      {activeTab === 'classes' && (
        <div className="space-y-6 animate-in fade-in">
          <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-sm space-y-6">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 border-b border-slate-100 pb-4">
              <div>
                <div className="flex items-center gap-2">
                  <Layers className="w-5 h-5 text-emerald-700 shrink-0" />
                  <h3 className={`text-lg font-bold text-slate-900 ${fontClass}`}>
                    {pickText(
                      'Separate Online & Offline Class Management',
                      'पृथक ऑनलाइन व ऑफ़लाइन कक्षा प्रबंधन',
                      'آن لائن اور حضوری کلاسز کا الگ انتظام و نگرانی'
                    )}
                  </h3>
                </div>
                <p className={`text-xs text-slate-500 mt-1 leading-relaxed ${fontClass}`}>
                  {pickText(
                    'Each course supports distinct online and offline batches with separate instructors, schedules, rooms, and Google Meet rooms.',
                    'प्रत्येक पाठ्यक्रम में अलग शिक्षक, समय-सारणी, कक्ष व ऑनलाइन लिंक के साथ पृथक बैच संचालित होते हैं।',
                    'ہر کورس کے لیے آن لائن اور حضوری (آف لائن) بیجز کا الگ ریکارڈ، استاذ کی تعیناتی، نظام الاوقات اور کمرہ / میٹنگ لنک موجود ہے۔'
                  )}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {onNavigateToTab && (
                  <button
                    type="button"
                    onClick={() => onNavigateToTab('classes_directory')}
                    className={`px-3.5 py-2 bg-emerald-100 hover:bg-emerald-200 text-emerald-950 font-bold text-xs rounded-xl border border-emerald-300 transition-colors flex items-center gap-1.5 shadow-sm ${fontClass}`}
                  >
                    <Layers className="w-4 h-4 text-emerald-800" />
                    <span>{pickText('Open Classes Directory', 'कक्षा निर्देशिका खोलें', 'کلاسوں کی فہرست (ڈائریکٹری) کھولیں')}</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setShowAddClassModal(true)}
                  className={`px-4 py-2 bg-emerald-850 hover:bg-emerald-900 text-white font-bold text-xs rounded-xl shadow transition-colors flex items-center gap-1.5 ${fontClass}`}
                >
                  <Plus className="w-4 h-4 text-gold-400" />
                  <span>{pickText('Create Class Batch', 'नया कक्षा बैच बनाएँ', 'نیا بیج / کلاس بنائیں')}</span>
                </button>
              </div>
            </div>

            {/* Filter Bar */}
            <div className={`flex flex-col sm:flex-row items-center justify-between gap-3 bg-slate-50 p-4 rounded-2xl border border-slate-200 text-xs ${fontClass}`}>
              <div className="flex items-center gap-2 w-full sm:w-auto">
                <span className="font-semibold text-slate-600">
                  {pickText('Filter Mode:', 'माध्यम फ़िल्टर:', 'طریقہ کار فلٹر:')}
                </span>
                <div className="flex gap-1">
                  {(['all', 'online', 'offline'] as const).map(m => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setClassFilterMode(m)}
                      className={`px-3 py-1 rounded-lg font-bold transition-colors ${
                        classFilterMode === m
                          ? 'bg-emerald-800 text-white shadow-2xs'
                          : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {m === 'all'
                        ? pickText('All', 'सभी', 'تمام')
                        : m === 'online'
                        ? pickText('Online', 'ऑनलाइन', 'آن لائن')
                        : pickText('Offline', 'कैंपस', 'حضوری')}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto min-w-0">
                <span className="font-semibold text-slate-600">
                  {pickText('Filter Course:', 'पाठ्यक्रम चुनें:', 'کورس منتخب کریں:')}
                </span>
                <select
                  value={classFilterCourse}
                  onChange={e => setClassFilterCourse(e.target.value)}
                  className={`px-3 py-1.5 bg-white border border-slate-300 rounded-lg text-xs font-semibold focus:ring-2 focus:ring-emerald-600 w-full sm:w-auto max-w-full min-w-0 ${fontClass}`}
                >
                  <option value="all">{pickText('All Courses', 'सभी पाठ्यक्रम', 'تمام کورسز')}</option>
                  {courses.map(c => (
                    <option key={c.id} value={c.id}>
                      {pickText(c.name, c.name_hi || c.name, c.name_ur)}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Classes Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-start text-xs sm:text-sm border-collapse">
                <thead>
                  <tr className={`bg-slate-100 border-b border-slate-200 text-slate-700 font-bold ${fontClass}`}>
                    <th className="p-3">{pickText('ID & Class Title', 'आईडी व कक्षा शीर्षक', 'شناخت و کلاس عنوان')}</th>
                    <th className="p-3">{pickText('Course', 'पाठ्यक्रम', 'کورس')}</th>
                    <th className="p-3">{pickText('Mode', 'माध्यम', 'تعلیمی موڈ')}</th>
                    <th className="p-3">{pickText('Instructor', 'शिक्षक', 'استاذ صاحب')}</th>
                    <th className="p-3">{pickText('Schedule & Days', 'समय-सारणी व दिन', 'نظام الاوقات و ایام')}</th>
                    <th className="p-3">{pickText('Room / Live Link', 'कक्ष / लाइव लिंक', 'مقام / لائیو لنک')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredClasses.map(cls => {
                    const isOnline = cls.class_type === 'online';
                    return (
                      <tr key={cls.id} className="hover:bg-slate-50 transition-colors">
                        <td className="p-3">
                          <div className={`font-bold text-slate-900 ${fontClass}`}>
                            {pickText(cls.name, cls.name_hi || cls.name, cls.name_ur || cls.name)}
                          </div>
                          <span className="text-[10px] font-mono text-slate-500 font-bold">{cls.id}</span>
                        </td>
                        <td className="p-3">
                          <span className="font-mono text-xs text-slate-700 font-semibold">{cls.course_id}</span>
                        </td>
                        <td className="p-3">
                          <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold ${fontClass} ${
                            isOnline 
                              ? 'bg-teal-100 text-teal-850 border border-teal-200' 
                              : 'bg-amber-100 text-amber-900 border border-amber-200'
                          }`}>
                            {isOnline ? <Video className="w-3 h-3" /> : <MapPin className="w-3 h-3" />}
                            <span>
                              {isOnline
                                ? pickText('Online', 'ऑनलाइन', 'آن لائن')
                                : pickText('Offline', 'कैंपस', 'حضوری')}
                            </span>
                          </span>
                        </td>
                        <td className="p-3">
                          <div className={`font-medium text-slate-800 ${fontClass}`}>
                            {pickText(cls.teacher_name, cls.teacher_name, cls.teacher_name_ur || cls.teacher_name)}
                          </div>
                        </td>
                        <td className="p-3">
                          <div className={`text-slate-700 ${fontClass}`}>{cls.schedule_days.join(pickText(', ', ', ', '، '))}</div>
                          <div className="text-[11px] text-slate-500 flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            <span>{cls.schedule_time}</span>
                          </div>
                        </td>
                        <td className="p-3">
                          {isOnline ? (
                            <span className="text-[11px] font-mono text-teal-800 bg-teal-50 px-2 py-0.5 rounded border border-teal-200 flex items-center gap-1 max-w-[180px] truncate" title={cls.meeting_link}>
                              <Video className="w-3 h-3 shrink-0" />
                              <span className="truncate">{cls.meeting_link || pickText('Verified Meeting Link', 'सत्यापित मीटिंग लिंक', 'مصدقہ میٹنگ لنک')}</span>
                            </span>
                          ) : (
                            <span className={`text-[11px] font-medium text-slate-700 bg-slate-100 px-2 py-0.5 rounded border border-slate-200 flex items-center gap-1 ${fontClass}`}>
                              <MapPin className="w-3 h-3 text-slate-500 shrink-0" />
                              <span>{cls.room_number || pickText('Main Campus', 'मुख्य परिसर', 'مرکزی کیمپس')}</span>
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: ATTENDANCE & PARENT NOTIFICATIONS AUDIT */}
      {activeTab === 'attendance_notifs' && (
        <div className="space-y-6 animate-in fade-in">
          <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-sm space-y-6">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 border-b border-slate-100 pb-4">
              <div>
                <div className="flex items-center gap-2">
                  <Bell className="w-5 h-5 text-emerald-700 shrink-0" />
                  <h3 className={`text-lg font-bold text-slate-900 ${fontClass}`}>
                    {pickText(
                      'Attendance Sessions & Parent Notification Audit',
                      'उपस्थिति सत्र एवं अभिभावक सूचना ऑडिट',
                      'حاضری ریکارڈ اور والدین کو خودکار الرٹس کا آڈٹ'
                    )}
                  </h3>
                </div>
                <p className={`text-xs text-slate-500 mt-1 leading-relaxed ${fontClass}`}>
                  {pickText(
                    'Online attendance never overwrites offline attendance. Dispatched Present/Absent SMS/Email notifications are logged with complete auditability.',
                    'ऑनलाइन उपस्थिति कभी भी ऑफ़लाइन उपस्थिति को प्रभावित नहीं करती। अभिभावकों को भेजे गए सभी संदेश पूर्ण ऑडिट के साथ दर्ज होते हैं।',
                    'آن لائن اور حضوری حاضری کا الگ ریکارڈ۔ ہر سیشن کی تصدیق کے بعد رجسٹرڈ سرپرست کو حاضر / غیر حاضر کا ایس ایم ایس / الرٹ ارسال کیا جاتا ہے۔'
                  )}
                </p>
              </div>

              <div className="flex items-center gap-2">
                <span className={`text-xs font-mono font-bold bg-emerald-50 text-emerald-800 px-3 py-1 rounded-full border border-emerald-200 tabular-nums ${fontClass}`}>
                  {formatNumber(notifications.length)} {pickText('NOTIFICATIONS LOGGED', 'सूचनाएं दर्ज', 'اطلاعات درج')}
                </span>
              </div>
            </div>

            {/* Notification Filters */}
            <div className={`flex flex-col sm:flex-row items-center justify-between gap-3 bg-slate-50 p-4 rounded-2xl border border-slate-200 text-xs ${fontClass}`}>
              <div className="flex items-center gap-2">
                <span className="font-semibold text-slate-600">{pickText('Class Mode:', 'कक्षा माध्यम:', 'موڈ فلٹر:')}</span>
                <div className="flex gap-1">
                  {(['all', 'online', 'offline'] as const).map(m => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setNotifFilterMode(m)}
                      className={`px-3 py-1 rounded-lg font-bold transition-colors ${
                        notifFilterMode === m
                          ? 'bg-emerald-800 text-white shadow-2xs'
                          : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {m === 'all'
                        ? pickText('All', 'सभी', 'تمام')
                        : m === 'online'
                        ? pickText('Online', 'ऑनलाइन', 'آن لائن')
                        : pickText('Offline', 'कैंपस', 'حضوری')}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center gap-2">
                <span className="font-semibold text-slate-600">{pickText('Status:', 'स्थिति:', 'حاضری حالت:')}</span>
                <div className="flex gap-1">
                  {(['all', 'present', 'absent'] as const).map(s => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setNotifFilterStatus(s)}
                      className={`px-3 py-1 rounded-lg font-bold transition-colors ${
                        notifFilterStatus === s
                          ? 'bg-emerald-800 text-white shadow-2xs'
                          : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {s === 'all'
                        ? pickText('All', 'सभी', 'تمام')
                        : s === 'present'
                        ? t('present')
                        : t('absent')}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Notifications Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-start text-xs sm:text-sm border-collapse">
                <thead>
                  <tr className={`bg-slate-100 border-b border-slate-200 text-slate-700 font-bold ${fontClass}`}>
                    <th className="p-3">{pickText('Student', 'छात्र', 'طالب علم')}</th>
                    <th className="p-3">{pickText('Class & Mode', 'कक्षा व माध्यम', 'کلاس و موڈ')}</th>
                    <th className="p-3">{pickText('Session Date', 'सत्र तिथि', 'تاریخ سیشن')}</th>
                    <th className="p-3">{pickText('Status', 'स्थिति', 'حالت')}</th>
                    <th className="p-3">{pickText('Guardian Contact', 'अभिभावक संपर्क', 'سرپرست رابطہ و ترسیل')}</th>
                    <th className="p-3">{pickText('Message & Correction', 'संदेश व सुधार', 'پیغام و تصحیح')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredNotifications.map(notif => (
                    <tr key={notif.id} className="hover:bg-slate-50 transition-colors">
                      <td className="p-3">
                        <div className={`font-bold text-slate-900 ${fontClass}`}>{notif.student_name}</div>
                        <span className="text-[10px] font-mono text-slate-500">{notif.student_id}</span>
                      </td>

                      <td className="p-3">
                        <div className={`font-medium text-slate-800 ${fontClass}`}>{notif.class_name || notif.class_id}</div>
                        <span className={`inline-block px-2 py-0.2 rounded text-[10px] font-bold uppercase ${
                          notif.class_mode === 'online' ? 'bg-teal-100 text-teal-800' : 'bg-amber-100 text-amber-800'
                        }`}>
                          {notif.class_mode === 'online'
                            ? pickText('Online', 'ऑनलाइन', 'آن لائن')
                            : pickText('Offline', 'कैंपस', 'حضوری')}
                        </span>
                      </td>

                      <td className="p-3 font-mono text-xs text-slate-700 tabular-nums">
                        {formatDate(notif.session_date)}
                      </td>

                      <td className="p-3">
                        <span className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-bold ${fontClass} ${
                          notif.status === 'present' ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-800'
                        }`}>
                          {notif.status === 'present' ? t('present') : t('absent')}
                        </span>
                        {notif.is_correction && (
                          <span className={`block text-[9px] font-bold text-purple-700 bg-purple-100 px-1.5 py-0.2 rounded mt-1 w-fit ${fontClass}`}>
                            {pickText('CORRECTED', 'संशोधित', 'تصحیح شدہ')}
                          </span>
                        )}
                      </td>

                      <td className="p-3">
                        <div className="text-xs text-slate-800 font-mono">{notif.recipient_phone || pickText('No Phone', 'फ़ोन नहीं', 'فون موجود نہیں')}</div>
                        <div className="text-[10px] text-slate-500 font-mono truncate">{notif.recipient_email}</div>
                        <span className={`inline-block px-1.5 py-0.2 rounded text-[9px] font-bold uppercase mt-0.5 ${
                          notif.delivery_status === 'sent' || notif.delivery_status === 'simulated'
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-amber-50 text-amber-700'
                        }`}>
                          {notif.delivery_status}
                        </span>
                      </td>

                      <td className="p-3">
                        <p className={`text-[11px] text-slate-600 line-clamp-2 max-w-xs leading-relaxed ${fontClass}`}>
                          {notif.message_body}
                        </p>
                        <button
                          type="button"
                          onClick={() => handleOpenCorrection(notif)}
                          className={`mt-1 text-[11px] text-emerald-700 hover:text-emerald-900 font-bold hover:underline flex items-center gap-1 ${fontClass}`}
                        >
                          <Edit3 className="w-3 h-3" />
                          <span>{pickText('Correct Attendance', 'उपस्थिति सुधारें', 'حاضری تصحیح کریں')}</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: CONSOLIDATED FINANCE DEPARTMENT (ALL 17 MODULES) */}
      {(activeTab === 'finance_department' || activeTab === 'payment_settings') && (
        <FinanceDepartmentView />
      )}

      {/* TAB 6: TIMETABLE & MADRASA HOLIDAYS */}
      {activeTab === 'timetable_holidays' && (
        <PresidentTimetableHolidaysTab />
      )}

      {/* TAB 7: BOOKS & SYLLABUS MANAGEMENT */}
      {activeTab === 'books_syllabus' && (
        <PresidentBooksSyllabusTab />
      )}

      {/* TAB 8: VIDEO LESSONS & FREE TRIALS (PHASE 3.5) */}
      {activeTab === 'video_trials' && (
        <PresidentVideoLessonsTab />
      )}

      {/* TAB 9: ADVERTISEMENT MANAGEMENT (اشتہارات کا انتظام) */}
      {activeTab === 'ads_management' && (
        <PresidentAdvertisementTab language={language} />
      )}

      {/* TAB 9B: DAILY ISLAMIC REMINDER MANAGEMENT */}
      {activeTab === 'daily_content' && (
        <PresidentDailyContentTab />
      )}

      {/* TAB 9C: PRAYER TIMETABLE & LOCATIONS MANAGEMENT */}
      {activeTab === 'prayer_management' && (
        <PresidentPrayerManagementTab />
      )}

      {/* TAB 9D: STAFF GOVERNANCE & NAZIM PERMISSIONS */}
      {activeTab === 'staff_governance' && (
        <PresidentStaffGovernanceTab />
      )}

      {/* TAB 10: COMPLETE STUDENTS DIRECTORY */}
      {activeTab === 'students_directory' && (
        <StudentsDirectoryView language={language} userRole={profile?.role} />
      )}

      {/* TAB 11: COMPLETE TEACHERS DIRECTORY */}
      {activeTab === 'teachers_directory' && (
        <TeachersDirectoryView language={language} userRole={profile?.role} />
      )}

      {/* MODAL 1: Edit Diniyat Level Syllabus Focus */}
      {editingLevel && (
        <div dir={direction} className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-8 space-y-4 shadow-2xl border border-emerald-200 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-emerald-100 pb-3">
              <div>
                <span className={`text-xs font-bold text-emerald-800 bg-emerald-100 px-2.5 py-0.5 rounded-full ${fontClass}`}>
                  {pickText(
                    `Diniyat 5-Year Curriculum • Year ${formatNumber(editingLevel.level_number)}`,
                    `दीनियात 5-वर्षीय पाठ्यक्रम • वर्ष ${formatNumber(editingLevel.level_number)}`,
                    `دینیات ۵ سالہ نصاب • سال ${formatNumber(editingLevel.level_number)}`
                  )}
                </span>
                <h4 className={`text-lg font-bold text-emerald-950 mt-1 ${fontClass}`}>
                  {pickText('Configure Year Curriculum', 'वार्षिक पाठ्यक्रम विन्यास', 'سالانہ تعلیمی نصاب کی ترتیب')}
                </h4>
              </div>
              <button
                type="button"
                onClick={() => setEditingLevel(null)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-600 font-bold"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveLevelConfig} className="space-y-3 text-xs sm:text-sm">
              <div>
                <label className={`block font-semibold text-slate-700 mb-1 ${fontClass}`}>
                  {pickText('Level Name (Urdu) *', 'स्तर का नाम (उर्दू) *', 'درجہ کا نام (اردو) *')}
                </label>
                <input
                  type="text"
                  required
                  dir="rtl"
                  value={levelForm.name_ur}
                  onChange={e => setLevelForm({ ...levelForm, name_ur: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-600 font-urdu"
                />
              </div>

              <div>
                <label className={`block font-semibold text-slate-700 mb-1 ${fontClass}`}>
                  {pickText('Level Name (English) *', 'स्तर का नाम (English) *', 'درجہ کا نام (انگریزی) *')}
                </label>
                <input
                  type="text"
                  required
                  value={levelForm.name}
                  onChange={e => setLevelForm({ ...levelForm, name: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-600"
                />
              </div>

              <div>
                <label className={`block font-semibold text-slate-700 mb-1 ${fontClass}`}>
                  {pickText('Level Name (Hindi)', 'स्तर का नाम (हिन्दी)', 'درجہ کا نام (ہندی)')}
                </label>
                <input
                  type="text"
                  value={levelForm.name_hi}
                  onChange={e => setLevelForm({ ...levelForm, name_hi: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-600"
                />
              </div>

              <div>
                <label className={`block font-semibold text-slate-700 mb-1 ${fontClass}`}>
                  {pickText('Syllabus Focus (Urdu) *', 'पाठ्यक्रम विवरण (उर्दू) *', 'مضامین و نصابی اہداف (اردو) *')}
                </label>
                <textarea
                  rows={2}
                  required
                  dir="rtl"
                  value={levelForm.desc_ur}
                  onChange={e => setLevelForm({ ...levelForm, desc_ur: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-600 font-urdu text-xs"
                />
              </div>

              <div>
                <label className={`block font-semibold text-slate-700 mb-1 ${fontClass}`}>
                  {pickText('Syllabus Focus (English) *', 'पाठ्यक्रम विवरण (English) *', 'مضامین و نصابی اہداف (انگریزی) *')}
                </label>
                <textarea
                  rows={2}
                  required
                  value={levelForm.desc}
                  onChange={e => setLevelForm({ ...levelForm, desc: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-600 text-xs"
                />
              </div>

              <div>
                <label className={`block font-semibold text-slate-700 mb-1 ${fontClass}`}>
                  {pickText('Syllabus Focus (Hindi)', 'पाठ्यक्रम विवरण (हिन्दी)', 'مضامین و نصابی اہداف (ہندی)')}
                </label>
                <textarea
                  rows={2}
                  value={levelForm.desc_hi}
                  onChange={e => setLevelForm({ ...levelForm, desc_hi: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-600 text-xs"
                />
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => setEditingLevel(null)}
                  className={`px-4 py-2 border border-slate-300 text-slate-700 rounded-xl hover:bg-slate-50 text-xs font-semibold ${fontClass}`}
                >
                  {t('btn_cancel')}
                </button>
                <button
                  type="submit"
                  className={`px-5 py-2 bg-emerald-850 hover:bg-emerald-900 text-white rounded-xl text-xs font-bold shadow ${fontClass}`}
                >
                  {pickText('Save Configuration', 'विन्यास सहेजें', 'ترمیم محفوظ کریں')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: Create Class Batch (Online or Offline) */}
      {showAddClassModal && (
        <div dir={direction} className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-8 space-y-4 shadow-2xl border border-slate-200 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h4 className={`text-lg font-bold text-emerald-950 ${fontClass}`}>
                {pickText('Create New Class Batch', 'नया कक्षा बैच बनाएँ', 'نیا بیج / کلاس تشکیل دیں')}
              </h4>
              <button
                type="button"
                onClick={() => setShowAddClassModal(false)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-600 font-bold"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateClassBatch} className={`space-y-3 text-xs sm:text-sm ${fontClass}`}>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  {pickText('Select Official Course *', 'आधिकारिक पाठ्यक्रम चुनें *', 'کورس منتخب کریں *')}
                </label>
                <select
                  value={newClassForm.course_id}
                  onChange={e => setNewClassForm({ ...newClassForm, course_id: e.target.value })}
                  className={`w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-600 ${fontClass}`}
                >
                  {courses.map(c => (
                    <option key={c.id} value={c.id}>
                      {pickText(c.name, c.name_hi || c.name, c.name_ur)} ({pickText(c.duration, c.duration_hi || c.duration, c.duration_ur || c.duration)})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    {pickText('Class Mode *', 'कक्षा माध्यम *', 'تعلیمی موڈ *')}
                  </label>
                  <select
                    value={newClassForm.class_type}
                    onChange={e => setNewClassForm({ ...newClassForm, class_type: e.target.value as 'online' | 'offline' })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-600 font-bold"
                  >
                    <option value="offline">{pickText('Offline Campus', 'कैंपस (ऑफ़लाइन)', 'حضوری (آف لائن)')}</option>
                    <option value="online">{pickText('Online Live', 'ऑनलाइन लाइव', 'آن لائن لائیو')}</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    {pickText('Timing *', 'समय *', 'اوقاتِ کار *')}
                  </label>
                  <input
                    type="text"
                    required
                    value={newClassForm.schedule_time}
                    onChange={e => setNewClassForm({ ...newClassForm, schedule_time: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs"
                    placeholder="08:00 AM - 09:30 AM"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  {pickText('Assigned Teacher *', 'निर्धारित शिक्षक *', 'معلم / استاذ صاحب کا نام *')}
                </label>
                <input
                  type="text"
                  required
                  value={newClassForm.teacher_name}
                  onChange={e => setNewClassForm({ ...newClassForm, teacher_name: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs"
                />
              </div>

              {newClassForm.class_type === 'offline' ? (
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    {pickText('Room Number / Campus Hall *', 'कक्ष संख्या / कैंपस हॉल *', 'کمرہ نمبر / کیمپس ہال *')}
                  </label>
                  <input
                    type="text"
                    required
                    value={newClassForm.room_number}
                    onChange={e => setNewClassForm({ ...newClassForm, room_number: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs"
                    placeholder="Room 105 (Main Campus)"
                  />
                </div>
              ) : (
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    {pickText('Google Meet URL *', 'गूगल मीट लाइव लिंक *', 'گوگل میٹ لائیو لنک *')}
                  </label>
                  <input
                    type="url"
                    required
                    value={newClassForm.meeting_link}
                    onChange={e => setNewClassForm({ ...newClassForm, meeting_link: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-mono"
                    placeholder="https://meet.google.com/jhb-abc-live"
                  />
                </div>
              )}

              <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => setShowAddClassModal(false)}
                  className="px-4 py-2 border border-slate-300 text-slate-700 rounded-xl hover:bg-slate-50 text-xs font-semibold"
                >
                  {t('btn_cancel')}
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-emerald-850 hover:bg-emerald-900 text-white rounded-xl text-xs font-bold shadow flex items-center gap-1.5"
                >
                  <Plus className="w-3.5 h-3.5 text-gold-400" />
                  <span>{pickText('Register Class Batch', 'कक्षा बैच पंजीकृत करें', 'بیج رجسٹر کریں')}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 3: Audited Attendance Correction */}
      {showCorrectionModal && selectedNotifForCorrection && (
        <div dir={direction} className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl border border-slate-200 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <span className={`text-[10px] font-bold text-purple-700 bg-purple-100 px-2 py-0.5 rounded-full uppercase ${fontClass}`}>
                  {pickText('Audited Correction Workflow', 'ऑडिटेड संशोधन प्रक्रिया', 'باضابطہ آڈٹ شدہ تصحیح')}
                </span>
                <h4 className={`text-base font-bold text-slate-900 mt-1 ${fontClass}`}>
                  {pickText(
                    'Correct Attendance & Re-notify Guardian',
                    'उपस्थिति सुधारें व अभिभावक को सूचित करें',
                    'حاضری ریکارڈ میں تصحیح و الرٹ ترسیل'
                  )}
                </h4>
              </div>
              <button
                type="button"
                onClick={() => setShowCorrectionModal(false)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-600 font-bold"
              >
                ✕
              </button>
            </div>

            {correctionFeedback && (
              <div className={`p-3 bg-emerald-50 text-emerald-800 rounded-xl border border-emerald-200 text-xs flex items-center gap-2 ${fontClass}`}>
                <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>{correctionFeedback}</span>
              </div>
            )}

            <form onSubmit={handleExecuteCorrection} className={`space-y-3 text-xs ${fontClass}`}>
              <div className="p-3 bg-slate-50 rounded-xl space-y-1">
                <div className="flex justify-between">
                  <span className="text-slate-500">{pickText('Student:', 'छात्र:', 'طالب علم:')}</span>
                  <span className="font-bold text-slate-800">{selectedNotifForCorrection.student_name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">{pickText('Class & Mode:', 'कक्षा व माध्यम:', 'کلاس و موڈ:')}</span>
                  <span className="font-semibold text-slate-800">
                    {selectedNotifForCorrection.class_name} ({selectedNotifForCorrection.class_mode === 'online' ? pickText('Online', 'ऑनलाइन', 'آن لائن') : pickText('Offline', 'कैंपस', 'حضوری')})
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">{pickText('Current Status:', 'वर्तमान स्थिति:', 'موجودہ حالت:')}</span>
                  <span className="font-bold text-emerald-800">
                    {selectedNotifForCorrection.status === 'present' ? t('present') : t('absent')}
                  </span>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  {pickText('Target Corrected Status *', 'संशोधित स्थिति चुनें *', 'نئی حاضری حالت منتخب کریں *')}
                </label>
                <select
                  value={correctionTargetStatus}
                  onChange={e => setCorrectionTargetStatus(e.target.value as 'present' | 'absent')}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-bold"
                >
                  <option value="present">{t('present')}</option>
                  <option value="absent">{t('absent')}</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  {pickText('Reason for Correction (Audited) *', 'संशोधन का आधिकारिक कारण *', 'تصحیح کی باضابطہ وجہ (Audit Reason) *')}
                </label>
                <textarea
                  required
                  rows={2}
                  value={correctionReason}
                  onChange={e => setCorrectionReason(e.target.value)}
                  placeholder={pickText(
                    'e.g. Technical connectivity delay verified, medical leave note received...',
                    'उदाहरण: तकनीकी देरी सत्यापित, चिकित्सा अवकाश प्राप्त...',
                    'مثلاً: تکنیکی خرابی کے باعث تاخیر سے شرکت کی تصدیق، طبی عذر پیش کیا گیا...'
                  )}
                  className="w-full p-2 bg-slate-50 border border-slate-300 rounded-xl text-xs"
                />
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => setShowCorrectionModal(false)}
                  className="px-4 py-2 border border-slate-300 text-slate-700 rounded-xl hover:bg-slate-50 font-semibold"
                >
                  {t('btn_cancel')}
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-emerald-850 hover:bg-emerald-900 text-white rounded-xl font-bold shadow flex items-center gap-1.5"
                >
                  <Send className="w-3.5 h-3.5 text-gold-400" />
                  <span>{pickText('Apply & Dispatch', 'लागू करें व भेजें', 'تصحیح لاگو کریں')}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
