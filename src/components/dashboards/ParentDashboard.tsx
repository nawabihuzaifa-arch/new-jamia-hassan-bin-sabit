import React, { useEffect, useState } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { useAuth } from '../../context/AuthContext';
import { OFFICIAL_COURSES, WEEKDAY_OPTIONS } from '../../data/madrasaData';
import { supabaseDataService } from '../../services/supabaseDataService';
import {
  AttendanceNotification,
  AttendanceRecord,
  ClassItem,
  FeeInvoice,
  PaymentRecord,
  Student,
  StudentGuardian
} from '../../types';
import {
  AlertCircle,
  Bell,
  BookOpen,
  Calendar,
  CheckCircle2,
  Clock,
  CreditCard,
  FileCheck,
  GraduationCap,
  Phone,
  Receipt,
  ShieldCheck,
  User,
  Users
} from 'lucide-react';

export const ParentDashboard: React.FC = () => {
  const { language, direction, fontClass, pickText, formatCurrency, formatNumber, formatDate, formatPercent, formatText } =
    useLanguage();
  const { profile, isDemoMode } = useAuth();

  const [loading, setLoading] = useState(true);
  const [readError, setReadError] = useState<string | null>(null);
  const [retryKey, setRetryKey] = useState(0);
  const [guardianLinks, setGuardianLinks] = useState<StudentGuardian[]>([]);
  const [wards, setWards] = useState<Student[]>([]);
  const [selectedWardId, setSelectedWardId] = useState<string>('');
  const [classes, setClasses] = useState<ClassItem[]>([]);
  const [attendanceRecords, setAttendanceRecords] = useState<AttendanceRecord[]>([]);
  const [notifications, setNotifications] = useState<AttendanceNotification[]>([]);
  const [invoices, setInvoices] = useState<FeeInvoice[]>([]);
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [enrolledClassIds, setEnrolledClassIds] = useState<string[]>([]);

  useEffect(() => {
    let active = true;
    async function loadParentPortal() {
      setLoading(true);
      setReadError(null);
      try {
        const studentsPromise = supabaseDataService
          .getStudents({ throwOnError: true })
          .then(list => ({ list, error: null as string | null }))
          .catch(err => ({ list: [] as Student[], error: err?.message || 'Students load failed.' }));
        const [allGuardians, studentsResult, allClasses, allNotifications, allInvoices, allPayments, legacyPayments] = await Promise.all([
          supabaseDataService.getStudentGuardians(),
          studentsPromise,
          supabaseDataService.getClasses(),
          supabaseDataService.getAttendanceNotifications(),
          supabaseDataService.getFeeInvoices(),
          supabaseDataService.getPaymentRecords('fee'),
          supabaseDataService.getLegacyFeePayments()
        ]);

        if (!active) return;
        setReadError(studentsResult.error);
        const allStudents = studentsResult.list;

        const profileId = (profile?.id || '').toLowerCase();
        const profileEmail = (profile?.email || '').toLowerCase();
        const profileName = (profile?.full_name || '').toLowerCase();

        // In live authenticated mode, strictly require verified user_profile_id or verified guardian_email match.
        // Bare name matching and synthetic fallback are allowed ONLY in isolated demo/preview mode.
        let matchedGuardians = allGuardians.filter((g) => {
          if (profileId && (g.user_profile_id || '').toLowerCase() === profileId) return true;
          if (g.is_verified && profileEmail && (g.guardian_email || '').toLowerCase() === profileEmail) return true;
          if (isDemoMode && profileName && g.guardian_name.toLowerCase() === profileName) return true;
          return false;
        });

        // In preview/demo mode where synthetic parent profile may not share email/id, bind to verified guardian sample
        if (matchedGuardians.length === 0 && allGuardians.length > 0 && isDemoMode) {
          matchedGuardians = [allGuardians[0]];
        }

        const linkedStudentIds = new Set(matchedGuardians.map((g) => g.student_id));
        const matchedWards = allStudents.filter(
          (s) =>
            linkedStudentIds.has(s.id) ||
            (isDemoMode && linkedStudentIds.size === 0 && s.id === allStudents[0]?.id)
        );

        setGuardianLinks(matchedGuardians);
        setWards(matchedWards);
        const initialWardId = matchedWards[0]?.id || '';
        setSelectedWardId(initialWardId);
        setClasses(allClasses);
        setNotifications(
          allNotifications.filter((n) => matchedWards.some((w) => w.id === n.student_id))
        );
        setInvoices(
          allInvoices.filter((inv) =>
            matchedWards.some(
              (w) => w.id === inv.student_id || (w.student_registration_no && inv.student_reg === w.student_registration_no)
            )
          )
        );
        setPayments(
          supabaseDataService.mergePaymentRecords(allPayments, legacyPayments).filter((pay) =>
            matchedWards.some(
              (w) =>
                (pay.student_id && pay.student_id === w.id) ||
                (pay.student_reg_no && w.student_registration_no && pay.student_reg_no === w.student_registration_no)
            )
          )
        );
      } catch (err) {
        console.error('Parent portal load failed:', err);
      } finally {
        if (active) setLoading(false);
      }
    }

    loadParentPortal();
    return () => {
      active = false;
    };
  }, [profile?.id, profile?.email, profile?.full_name, isDemoMode, retryKey]);

  const selectedWard = wards.find((w) => w.id === selectedWardId) || wards[0] || null;
  const selectedGuardian = guardianLinks.find((g) => g.student_id === selectedWard?.id) || guardianLinks[0] || null;

  useEffect(() => {
    let active = true;
    async function loadWardAttendance() {
      if (!selectedWard?.id) {
        setAttendanceRecords([]);
        setEnrolledClassIds([]);
        return;
      }
      const res = await supabaseDataService.getAttendanceHistory({ studentId: selectedWard.id });
      if (active) {
        setAttendanceRecords(res.data || []);
      }
      const enrollmentChecks = await Promise.all(
        classes.map(async (cls) => {
          const enr = await supabaseDataService.getClassEnrollments(cls.id);
          const isIn = (enr.data || []).some((e) => e.student_id === selectedWard.id);
          return isIn ? cls.id : null;
        })
      );
      if (active) {
        setEnrolledClassIds(enrollmentChecks.filter(Boolean) as string[]);
      }
    }
    loadWardAttendance();
    return () => {
      active = false;
    };
  }, [selectedWard?.id, classes]);

  const localizeDay = (dayId: string) => {
    const found = WEEKDAY_OPTIONS.find(
      (d) =>
        d.id.toLowerCase() === dayId.toLowerCase() ||
        d.name_en.toLowerCase() === dayId.toLowerCase() ||
        d.name_ur === dayId ||
        d.name_hi === dayId
    );
    if (!found) return dayId;
    return language === 'ur' ? found.name_ur : language === 'hi' ? found.name_hi : found.name_en;
  };

  const getLocalizedCourseName = (ward: Student) => {
    const course = OFFICIAL_COURSES.find((c) => c.id === ward.course_id);
    if (!course) return ward.course_name || '—';
    return pickText(course.name, course.name_hi || course.name, course.name_ur);
  };

  const wardClasses = selectedWard
    ? (() => {
        const direct = classes.filter(
          (c) => c.id === selectedWard.assigned_class_id || enrolledClassIds.includes(c.id)
        );
        if (direct.length > 0) return direct;
        return classes.filter((c) => c.course_id === selectedWard.course_id);
      })()
    : [];
  const wardTeacherNames = Array.from(
    new Set(
      wardClasses
        .map((c) => (language === 'ur' ? c.teacher_name_ur || c.teacher_name : c.teacher_name))
        .filter(Boolean)
    )
  );
  const wardDisplayRegNo = (() => {
    const raw = selectedWard?.student_registration_no || '';
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(raw);
    return raw && !isUuid ? formatText(raw) : pickText('Not Assigned', 'अभी आवंटित नहीं', 'ابھی تفویض نہیں');
  })();

  const wardAttendance = attendanceRecords;
  const totalSessions = wardAttendance.length;
  const presentSessions = wardAttendance.filter((r) => r.status === 'present' || r.status === 'late').length;
  const absentSessions = wardAttendance.filter((r) => r.status === 'absent').length;
  const attendancePercentage = totalSessions > 0 ? Math.round((presentSessions / totalSessions) * 1000) / 10 : null;

  const wardNotifications = selectedWard
    ? notifications.filter((n) => n.student_id === selectedWard.id)
    : [];

  const wardInvoices = selectedWard
    ? invoices.filter(
        (inv) =>
          inv.student_id === selectedWard.id ||
          (selectedWard.student_registration_no && inv.student_reg === selectedWard.student_registration_no)
      )
    : [];

  const wardPayments = selectedWard
    ? payments.filter(
        (p) =>
          p.payment_type === 'fees' &&
          p.status === 'verified' &&
          ((p.student_id && p.student_id === selectedWard.id) ||
            (selectedWard.student_registration_no && p.student_reg_no === selectedWard.student_registration_no))
      )
    : [];

  return (
    <div dir={direction} className={`space-y-8 animate-in fade-in duration-300 ${fontClass}`}>
      {/* Guardian Banner */}
      <div className="bg-gradient-to-r from-emerald-950 via-teal-900 to-slate-900 text-white p-6 sm:p-8 rounded-3xl shadow-xl border-b-4 border-gold-500 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-800/70 border border-emerald-600/40 text-gold-300 text-xs font-bold">
            <ShieldCheck className="w-4 h-4 shrink-0" />
            <span>
              {pickText(
                'JAMIA HASSAN BIN SABIT — Parent & Guardian Portal',
                'जामिया हस्सान बिन साबित — अभिभावक एवं संरक्षक पोर्टल',
                'جامعہ حسّان بن ثابتؓ — والدین و سرپرست پورٹل'
              )}
            </span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-bold text-white leading-snug">
            {pickText('Parent & Guardian Dashboard', 'अभिभावक डैशबोर्ड', 'والدین و سرپرست ڈیش بورڈ')}
          </h2>
          <p className="text-xs sm:text-sm text-emerald-200 flex flex-wrap items-center gap-3">
            <span>{profile?.full_name || selectedGuardian?.guardian_name || pickText('Guardian', 'अभिभावक', 'سرپرست')}</span>
            {profile?.email && <span className="font-mono text-emerald-300">| {profile.email}</span>}
            {selectedGuardian?.guardian_phone && (
              <span className="inline-flex items-center gap-1 font-mono text-emerald-100">
                <Phone className="w-3.5 h-3.5" />
                {formatText(selectedGuardian.guardian_phone)}
              </span>
            )}
          </p>
        </div>

        <div className="bg-emerald-900/80 px-4 py-2 rounded-xl text-xs font-mono font-bold border border-emerald-700 shrink-0">
          {wards.length > 0
            ? pickText(
                `LINKED WARDS: ${formatNumber(wards.length)}`,
                `संबद्ध छात्र: ${formatNumber(wards.length)}`,
                `منسلک طلبہ: ${formatNumber(wards.length)}`
              )
            : pickText('GUARDIAN ACCOUNT', 'अभिभावक खाता', 'سرپرست اکاؤنٹ')}
        </div>
      </div>

      {readError && (
        <div className={`p-4 bg-amber-50 border border-amber-300 text-amber-950 rounded-2xl text-xs sm:text-sm flex flex-wrap items-center justify-between gap-3 ${fontClass}`} role="alert">
          <div className="flex items-center gap-2.5">
            <AlertCircle className="w-5 h-5 text-amber-600 shrink-0" />
            <div>
              <div className="font-bold">{pickText('Students could not be loaded', 'छात्र लोड नहीं हो सके', 'طلبہ لوڈ نہیں ہو سکے')}</div>
              <div className="text-[11px] opacity-80 break-words">{readError}</div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setRetryKey(k => k + 1)}
            disabled={loading}
            className="px-4 py-2 rounded-xl bg-amber-600 text-white font-bold text-xs hover:bg-amber-700 disabled:opacity-60"
          >
            {loading ? pickText('Retrying...', 'पुनः प्रयास...', 'دوبارہ کوشش...') : pickText('Retry', 'पुनः प्रयास करें', 'دوبارہ کوشش کریں')}
          </button>
        </div>
      )}

      {loading ? (
        <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center text-slate-500">
          <div className="animate-spin w-8 h-8 border-4 border-emerald-600 border-t-transparent rounded-full mx-auto mb-3" />
          <p className="text-xs">{pickText('Loading ward academic and fee records...', 'छात्र का शैक्षणिक व शुल्क विवरण लोड हो रहा है...', 'طالب علم کا تعلیمی و فیس ریکارڈ لوڈ ہو رہا ہے...')}</p>
        </div>
      ) : !selectedWard ? (
        <div className="bg-white rounded-3xl border border-slate-200 p-10 text-center space-y-3">
          <Users className="w-12 h-12 text-slate-300 mx-auto" />
          <h3 className="text-base font-bold text-slate-800">
            {pickText(
              'No Student Ward Linked Yet',
              'अभी कोई छात्र इस अभिभावक खाते से संबद्ध नहीं है',
              'اس سرپرست اکاؤنٹ سے ابھی تک کوئی طالب علم منسلک نہیں ہے'
            )}
          </h3>
          <p className="text-xs text-slate-500 max-w-lg mx-auto leading-relaxed">
            {pickText(
              'Please contact the Jamia Administration Office so your guardian profile can be verified and linked to your ward registration number.',
              'कृपया जामिया प्रशासनिक कार्यालय से संपर्क करें ताकि आपका अभिभावक प्रोफ़ाइल आपके बच्चे के पंजीकरण नंबर से जोड़ा जा सके।',
              'براہ کرم جامعہ کے دفتری انتظامیہ سے رابطہ فرمائیں تاکہ آپ کے سرپرست پروفائل کو طالب علم کے رجسٹریشن نمبر سے منسلک کیا جا سکے۔'
            )}
          </p>
        </div>
      ) : (
        <>
          {/* Ward Selector if multiple */}
          {wards.length > 1 && (
            <div className="flex flex-wrap gap-2">
              {wards.map((w) => (
                <button
                  key={w.id}
                  type="button"
                  onClick={() => setSelectedWardId(w.id)}
                  className={`px-4 py-2 rounded-xl text-xs font-bold border transition-all flex items-center gap-2 ${
                    selectedWard.id === w.id
                      ? 'bg-emerald-800 text-white border-emerald-700 shadow'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <GraduationCap className="w-4 h-4" />
                  <span>{pickText(w.name, w.name, w.name_ur || w.name)}</span>
                  <span className="font-mono text-[10px] opacity-80">
                    ({/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(w.student_registration_no || '')
                      ? pickText('ID Pending', 'आईडी लंबित', 'آئی ڈی زیرِ التواء')
                      : formatText(w.student_registration_no)})
                  </span>
                </button>
              ))}
            </div>
          )}

          {/* Ward Academic Summary Card */}
          <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm grid grid-cols-1 md:grid-cols-4 gap-4 items-center">
            <div className="md:col-span-2 flex items-center gap-4">
              <div className="w-14 h-14 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-center shrink-0">
                <User className="w-7 h-7 text-emerald-800" />
              </div>
              <div className="min-w-0">
                <span className="text-[11px] font-mono font-bold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                  {wardDisplayRegNo}
                </span>
                <h3 className="text-lg font-bold text-slate-900 mt-1 truncate">
                  {pickText(selectedWard.name, selectedWard.name, selectedWard.name_ur || selectedWard.name)}
                </h3>
                <p className="text-xs text-slate-500 truncate">
                  {getLocalizedCourseName(selectedWard)}
                  {(selectedWard.current_level || selectedWard.assigned_class_name) &&
                    ` • ${selectedWard.current_level || selectedWard.assigned_class_name}`}
                </p>
              </div>
            </div>

            <div className="bg-slate-50 p-3 rounded-2xl border border-slate-100">
              <span className="text-[11px] text-slate-500 block">
                {pickText('Enrollment Status', 'नामांकन स्थिति', 'تعلیمی حیثیت')}
              </span>
              <span className="text-sm font-bold text-emerald-800 uppercase">
                {selectedWard.status === 'active'
                  ? pickText('Active', 'सक्रिय', 'فعال')
                  : selectedWard.status === 'suspended'
                  ? pickText('Suspended', 'निलंबित', 'معطل')
                  : pickText('Inactive', 'निष्क्रिय', 'غیر فعال')}
              </span>
            </div>

            <div className="bg-slate-50 p-3 rounded-2xl border border-slate-100">
              <span className="text-[11px] text-slate-500 block">
                {pickText('Assigned Instructor', 'नामित शिक्षक', 'نگران استاذ')}
              </span>
              <span className="text-sm font-bold text-slate-800 block truncate">
                {selectedWard.assigned_teacher_name ||
                  wardTeacherNames.join(language === 'ur' ? '، ' : ', ') ||
                  pickText('Assigned Instructor', 'नामित शिक्षक', 'متعلقہ استاذ')}
              </span>
            </div>
          </div>

          {/* Classes & Schedule */}
          <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-4">
            <h3 className="font-bold text-slate-900 text-base flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-emerald-700 shrink-0" />
              <span>{pickText("Ward's Enrolled Classes & Weekly Timetable", 'छात्र की कक्षाएँ व साप्ताहिक समय-सारणी', 'طالب علم کی کلاسز و ہفتہ وار نظام الاوقات')}</span>
            </h3>

            {wardClasses.length === 0 ? (
              <p className="text-xs text-slate-500 py-4">
                {pickText('No class batches assigned to this ward yet.', 'इस छात्र को अभी कोई कक्षा बैच आवंटित नहीं किया गया है।', 'اس طالب علم کے لیے ابھی کوئی کلاس بیچ تفویض نہیں کیا گیا۔')}
              </p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {wardClasses.map((cls) => (
                  <div key={cls.id} className="p-4 rounded-2xl border border-slate-200 bg-slate-50 space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-mono font-bold bg-white px-2 py-0.5 rounded border border-slate-200">
                        {formatText(cls.id)}
                      </span>
                      <span className="text-[11px] font-bold text-emerald-800 bg-emerald-100 px-2.5 py-0.5 rounded-full">
                        {cls.class_type === 'online'
                          ? pickText('Online', 'ऑनलाइन', 'آن لائن')
                          : cls.class_type === 'offline'
                          ? pickText('Campus', 'कैंपस', 'حضوری کیمپس')
                          : pickText('Hybrid', 'मिश्रित', 'مشترکہ')}
                      </span>
                    </div>
                    <h4 className="font-bold text-sm text-slate-900">
                      {pickText(cls.name, cls.name_hi || cls.name, cls.name_ur)}
                    </h4>
                    <div className="text-xs text-slate-600 flex items-center gap-1.5">
                      <User className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                      <span>{pickText(cls.teacher_name, cls.teacher_name, cls.teacher_name_ur)}</span>
                    </div>
                    <div className="text-xs text-slate-600 flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                      <span>
                        {cls.schedule_days.map(localizeDay).join(language === 'ur' ? '، ' : ', ')} ({formatText(cls.schedule_time)})
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Attendance & Notifications */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-4">
              <h3 className="font-bold text-sm text-slate-900 flex items-center gap-2">
                <FileCheck className="w-4 h-4 text-emerald-700" />
                <span>{pickText('Attendance Summary & Log', 'उपस्थिति सारांश व रिकॉर्ड', 'حاضری کا خلاصہ و ریکارڈ')}</span>
              </h3>

              {totalSessions === 0 ? (
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-xs text-slate-500">
                  {pickText(
                    'No attendance sessions have been recorded for this student yet.',
                    'इस छात्र के लिए अभी तक कोई उपस्थिति सत्र दर्ज नहीं किया गया है।',
                    'اس طالب علم کے لیے ابھی تک کوئی حاضری ریکارڈ نہیں کی گئی ہے۔'
                  )}
                </div>
              ) : (
                <>
                  <div className="flex items-center justify-between p-3 bg-emerald-50 rounded-xl border border-emerald-200 text-xs">
                    <span>{pickText('Recorded Attendance Rate:', 'दर्ज उपस्थिति दर:', 'ریکارڈ شدہ حاضری کی شرح:')}</span>
                    <strong className="text-emerald-900 text-sm">
                      {attendancePercentage !== null ? formatPercent(attendancePercentage) : '—'}
                    </strong>
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-center text-xs">
                    <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-200">
                      <span className="text-slate-500 block">{pickText('Total', 'कुल', 'کل ایام')}</span>
                      <strong className="font-mono text-slate-900">{formatNumber(totalSessions)}</strong>
                    </div>
                    <div className="p-2.5 bg-emerald-50 rounded-xl border border-emerald-200">
                      <span className="text-emerald-700 block">{pickText('Present', 'उपस्थित', 'حاضر')}</span>
                      <strong className="font-mono text-emerald-900">{formatNumber(presentSessions)}</strong>
                    </div>
                    <div className="p-2.5 bg-red-50 rounded-xl border border-red-200">
                      <span className="text-red-700 block">{pickText('Absent', 'अनुपस्थित', 'غیر حاضر')}</span>
                      <strong className="font-mono text-red-900">{formatNumber(absentSessions)}</strong>
                    </div>
                  </div>
                  <div className="divide-y divide-slate-100 max-h-56 overflow-y-auto">
                    {wardAttendance.slice(0, 8).map((rec) => (
                      <div key={rec.id} className="py-2 flex items-center justify-between text-xs">
                        <span className="text-slate-600 flex items-center gap-1.5">
                          <Calendar className="w-3.5 h-3.5 text-slate-400" />
                          <span>{formatDate(rec.date || rec.attendance_date || '')}</span>
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                            rec.status === 'present'
                              ? 'bg-emerald-100 text-emerald-800'
                              : rec.status === 'absent'
                              ? 'bg-red-100 text-red-800'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {rec.status}
                        </span>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>

            <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-4">
              <h3 className="font-bold text-sm text-slate-900 flex items-center gap-2">
                <Bell className="w-4 h-4 text-emerald-700" />
                <span>{pickText('Guardian Attendance Alerts', 'अभिभावक उपस्थिति सूचनाएँ', 'سرپرست کو موصول شدہ حاضری پیغامات')}</span>
              </h3>

              {wardNotifications.length === 0 ? (
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-xs text-slate-500">
                  {pickText(
                    'No attendance notifications dispatched for this ward yet.',
                    'इस छात्र के लिए अभी तक कोई उपस्थिति सूचना नहीं भेजी गई है।',
                    'اس طالب علم کے لیے ابھی تک کوئی حاضری اطلاع ارسال نہیں کی گئی ہے۔'
                  )}
                </div>
              ) : (
                <div className="space-y-2.5 max-h-72 overflow-y-auto">
                  {wardNotifications.slice(0, 8).map((n) => (
                    <div key={n.id} className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-emerald-900">{n.class_name || n.class_id}</span>
                        <span className="text-[11px] text-slate-500 font-mono">{formatDate(n.session_date)}</span>
                      </div>
                      <p className="text-slate-700 leading-relaxed">{n.message_body}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Fee Challans & Receipts */}
          <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-4">
            <h3 className="font-bold text-sm text-slate-900 flex items-center gap-2">
              <CreditCard className="w-4 h-4 text-emerald-700" />
              <span>{pickText('Fee Challans & Verified Payment Receipts (INR)', 'शुल्क चालान एवं सत्यापित रसीदें (INR)', 'فیس چالان و تصدیق شدہ رسیدیں (INR)')}</span>
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2.5">
                <h4 className="text-xs font-bold text-slate-600 uppercase">
                  {pickText('Fee Invoices', 'शुल्क चालान', 'فیس انوائسز')}
                </h4>
                {wardInvoices.length === 0 ? (
                  <p className="text-xs text-slate-500 p-3 bg-slate-50 rounded-xl border border-slate-200">
                    {pickText('No pending or historical invoices found for this registration number.', 'इस पंजीकरण संख्या के लिए कोई शुल्क चालान नहीं मिला।', 'اس رجسٹریشن نمبر کے لیے کوئی فیس چالان موجود نہیں ہے۔')}
                  </p>
                ) : (
                  wardInvoices.map((inv) => (
                    <div key={inv.id} className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between text-xs">
                      <div>
                        <span className="font-mono font-bold text-slate-800 block">{formatText(inv.invoice_no)}</span>
                        <span className="text-[11px] text-slate-500">{inv.month_year} • {pickText('Due:', 'देय:', 'آخری تاریخ:')} {formatDate(inv.due_date)}</span>
                      </div>
                      <div className="text-end">
                        <strong className="text-slate-900 font-mono block">{formatCurrency(inv.amount)}</strong>
                        <span
                          className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${
                            inv.status === 'paid' || inv.status === 'waived'
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {inv.status}
                        </span>
                      </div>
                    </div>
                  ))
                )}
              </div>

              <div className="space-y-2.5">
                <h4 className="text-xs font-bold text-slate-600 uppercase flex items-center gap-1.5">
                  <Receipt className="w-3.5 h-3.5 text-emerald-700" />
                  <span>{pickText('Payment Receipts', 'भुगतान रसीदें', 'ادائیگی کی رسیدیں')}</span>
                </h4>
                {wardPayments.length === 0 ? (
                  <p className="text-xs text-slate-500 p-3 bg-slate-50 rounded-xl border border-slate-200">
                    {pickText('No verified fee receipts found yet.', 'अभी तक कोई सत्यापित शुल्क रसीद उपलब्ध नहीं है।', 'ابھی تک کوئی تصدیق شدہ فیس رسید دستیاب نہیں ہے۔')}
                  </p>
                ) : (
                  wardPayments.map((pay) => (
                    <div key={pay.id} className="p-3 rounded-xl bg-emerald-50/70 border border-emerald-200 flex items-center justify-between text-xs">
                      <div>
                        <span className="font-mono font-bold text-emerald-900 block">
                          {formatText(pay.receipt_number || pay.transaction_id)}
                        </span>
                        <span className="text-[11px] text-emerald-700">{formatDate(pay.date || pay.receipt_issued_at || '')}</span>
                      </div>
                      <div className="text-end flex items-center gap-2">
                        <div>
                          <strong className="text-emerald-950 font-mono block">{formatCurrency(pay.amount)}</strong>
                          <span className="text-[10px] font-bold uppercase text-emerald-800">{pay.status}</span>
                        </div>
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
};
