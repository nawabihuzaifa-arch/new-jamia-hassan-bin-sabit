import React, { useEffect, useState } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { useAuth } from '../../context/AuthContext';
import { INITIAL_CLASSES, WEEKDAY_OPTIONS } from '../../data/madrasaData';
import { supabaseDataService } from '../../services/supabaseDataService';
import { AttendanceRecord, ClassItem, FeeInvoice, PaymentRecord, Student } from '../../types';
import {
  AlertCircle,
  User,
  BookOpen,
  Video,
  ExternalLink,
  Clock,
  CheckCircle,
  FileCheck,
  Lock,
  CreditCard,
  Layers
} from 'lucide-react';
import { ClassDigitalRoomView } from '../classroom/ClassDigitalRoomView';

export const StudentDashboard: React.FC = () => {
  const { language, direction, fontClass, pickText, formatCurrency, formatNumber, formatPercent, formatDate, formatText } =
    useLanguage();
  const { profile, isDemoMode } = useAuth();

  const [studentRecord, setStudentRecord] = useState<Student | null>(null);
  const [enrolledClasses, setEnrolledClasses] = useState<ClassItem[]>([]);
  const [attendanceRecords, setAttendanceRecords] = useState<AttendanceRecord[]>([]);
  const [invoices, setInvoices] = useState<FeeInvoice[]>([]);
  const [feeReceipts, setFeeReceipts] = useState<PaymentRecord[]>([]);
  const [loadingData, setLoadingData] = useState(true);
  const [readError, setReadError] = useState<string | null>(null);
  const [retryKey, setRetryKey] = useState(0);

  const [activeRoomClass, setActiveRoomClass] = useState<ClassItem | null>(null);
  const [activeMeetingLink, setActiveMeetingLink] = useState<{ [classId: string]: string }>({});
  const [loadingLink, setLoadingLink] = useState<string | null>(null);
  const [linkError, setLinkError] = useState<{ [classId: string]: string }>({});

  useEffect(() => {
    let active = true;
    async function loadStudentPortal() {
      setLoadingData(true);
      setReadError(null);
      try {
        const studentsPromise = supabaseDataService
          .getStudents({ throwOnError: true })
          .then(list => ({ list, error: null as string | null }))
          .catch(err => ({ list: [] as Student[], error: err?.message || 'Students load failed.' }));
        const [studentsResult, allClasses, allInvoices, allPayments, legacyPayments] = await Promise.all([
          studentsPromise,
          supabaseDataService.getClasses(),
          supabaseDataService.getFeeInvoices(),
          supabaseDataService.getPaymentRecords('fee'),
          supabaseDataService.getLegacyFeePayments()
        ]);

        if (!active) return;
        setReadError(studentsResult.error);
        const studentsList = studentsResult.list;

        const pid = (profile?.id || '').toLowerCase();
        const pemail = (profile?.email || '').toLowerCase();
        const pname = (profile?.full_name || '').toLowerCase();

        // In live mode, strictly match by verified student ID, profile_id, or email (never bare name).
        let matchedStudent = studentsList.find(
          (s) =>
            (pid && (s.id.toLowerCase() === pid || (s.profile_id || '').toLowerCase() === pid)) ||
            (pemail && (s.profile?.email || '').toLowerCase() === pemail) ||
            (isDemoMode && pname && (s.name || '').toLowerCase() === pname)
        );

        if (!matchedStudent && isDemoMode && studentsList.length > 0) {
          matchedStudent = studentsList[0];
        }

        setStudentRecord(matchedStudent || null);

        const candidateClasses = allClasses.length > 0 ? allClasses : INITIAL_CLASSES;
        let resolvedClasses: ClassItem[] = [];
        if (matchedStudent) {
          const enrollmentChecks = await Promise.all(
            candidateClasses.map(async (cls) => {
              if (cls.id === matchedStudent?.assigned_class_id) return cls;
              const enr = await supabaseDataService.getClassEnrollments(cls.id);
              const isIn = (enr.data || []).some((e) => e.student_id === matchedStudent?.id);
              return isIn ? cls : null;
            })
          );
          resolvedClasses = enrollmentChecks.filter(Boolean) as ClassItem[];
          if (resolvedClasses.length === 0) {
            resolvedClasses = candidateClasses.filter((c) => c.course_id === matchedStudent?.course_id);
          }
        }
        if (resolvedClasses.length === 0 && isDemoMode) {
          resolvedClasses = candidateClasses.slice(0, 3);
        }
        if (!active) return;
        setEnrolledClasses(resolvedClasses);

        if (matchedStudent) {
          const attRes = await supabaseDataService.getAttendanceHistory({ studentId: matchedStudent.id });
          if (active) setAttendanceRecords(attRes.data || []);

          const matchedInvs = allInvoices.filter(
            (inv) =>
              inv.student_id === matchedStudent?.id ||
              (matchedStudent?.student_registration_no && inv.student_reg === matchedStudent.student_registration_no)
          );
          setInvoices(matchedInvs);

          const matchedPays = supabaseDataService
            .mergePaymentRecords(allPayments, legacyPayments)
            .filter(
              (pay) =>
                (pay.student_id && pay.student_id === matchedStudent?.id) ||
                (matchedStudent?.student_registration_no && pay.student_reg_no === matchedStudent.student_registration_no)
            );
          setFeeReceipts(matchedPays.filter((p) => p.payment_type === 'fees' && p.status === 'verified'));
        } else {
          setAttendanceRecords([]);
          setInvoices([]);
          setFeeReceipts([]);
        }
      } catch (err) {
        console.error('Failed to load StudentDashboard data:', err);
      } finally {
        if (active) setLoadingData(false);
      }
    }
    loadStudentPortal();
    return () => {
      active = false;
    };
  }, [profile?.id, profile?.email, profile?.full_name, isDemoMode, retryKey]);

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

  const handleFetchMeetingLink = async (classId: string) => {
    setLoadingLink(classId);
    setLinkError((prev) => {
      const copy = { ...prev };
      delete copy[classId];
      return copy;
    });
    try {
      const res = await supabaseDataService.getClassMeetingLink(
        classId,
        studentRecord?.id || profile?.id,
        undefined,
        profile?.role
      );
      if (res.link) {
        setActiveMeetingLink((prev) => ({ ...prev, [classId]: res.link! }));
      } else {
        setLinkError((prev) => ({
          ...prev,
          [classId]:
            res.error ||
            pickText(
              'Access denied: Active enrollment in this class required.',
              'पहुँच अस्वीकृत: इस कक्षा में सक्रिय नामांकन आवश्यक है।',
              'رسائی مسترد: اس کلاس میں فعال داخلہ ضروری ہے۔'
            )
        }));
      }
    } catch (err: any) {
      setLinkError((prev) => ({
        ...prev,
        [classId]: err?.message || pickText('Verification error', 'सत्यापन त्रुटि', 'تصدیق میں خرابی')
      }));
    } finally {
      setLoadingLink(null);
    }
  };

  const totalSessions = attendanceRecords.length;
  const presentSessions = attendanceRecords.filter((r) => r.status === 'present' || r.status === 'late').length;
  const excusedSessions = attendanceRecords.filter((r) => r.status === 'excused').length;
  const attendancePct = totalSessions > 0 ? Math.round((presentSessions / totalSessions) * 1000) / 10 : null;

  const latestPaidPayment = feeReceipts.find((p) => p.status === 'verified' || p.receipt_number);
  const unpaidInvoice = invoices.find((inv) => inv.status === 'unpaid' || inv.status === 'overdue');
  const paidInvoice = invoices.find((inv) => inv.status === 'paid' || inv.status === 'waived');
  const rawRegNo = studentRecord?.student_registration_no || '';
  const isUuidValue = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(rawRegNo);
  const displayRegNo = rawRegNo && !isUuidValue
    ? formatText(rawRegNo)
    : pickText('Pending Office Assignment', 'कार्यालय आवंटन लंबित', 'دفتر سے تفویض زیرِ التواء');
  const totalFeesPaid = feeReceipts.reduce((sum, p) => sum + Number(p.amount || 0), 0);

  return (
    <div dir={direction} className={`space-y-8 animate-in fade-in duration-300 ${fontClass}`}>
      {/* Banner */}
      <div className="bg-gradient-to-r from-emerald-950 via-teal-900 to-emerald-900 text-white p-6 sm:p-8 rounded-3xl shadow-xl border-b-4 border-gold-500 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <span className={`text-xs font-bold text-gold-400 ${fontClass}`}>
            {pickText('Student Portal', 'छात्र पोर्टल', 'پورٹل برائے طلبہ کرام')}
          </span>
          <h2 className={`text-2xl sm:text-3xl font-bold ${fontClass} text-white mt-1`}>
            {pickText('Student Academic Portal', 'छात्र शैक्षणिक पोर्टल', 'طالب علم ڈیش بورڈ (Student Portal)')}
          </h2>
          <p className="text-xs sm:text-sm text-emerald-200">
            {studentRecord
              ? pickText(studentRecord.name, studentRecord.name, studentRecord.name_ur || studentRecord.name)
              : profile?.full_name}{' '}
            | {pickText('Reg:', 'पंजीकरण संख्या:', 'رول نمبر / رجسٹریشن:')}{' '}
            {displayRegNo}
          </p>
        </div>
        <div className="bg-emerald-900/80 px-4 py-2 rounded-xl text-xs font-mono font-bold border border-emerald-700">
          {studentRecord?.status === 'suspended'
            ? pickText('STATUS: SUSPENDED', 'स्थिति: निलंबित', 'حیثیت: معطل')
            : studentRecord?.status === 'inactive'
            ? pickText('STATUS: INACTIVE', 'स्थिति: निष्क्रिय', 'حیثیت: غیر فعال')
            : pickText('STATUS: ACTIVELY ENROLLED', 'स्थिति: सक्रिय रूप से नामांकित', 'حیثیت: باضابطہ داخل شدہ')}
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
            disabled={loadingData}
            className="px-4 py-2 rounded-xl bg-amber-600 text-white font-bold text-xs hover:bg-amber-700 disabled:opacity-60"
          >
            {loadingData ? pickText('Retrying...', 'पुनः प्रयास...', 'دوبارہ کوشش...') : pickText('Retry', 'पुनः प्रयास करें', 'دوبارہ کوشش کریں')}
          </button>
        </div>
      )}

      {/* Enrolled Classes List with Secure Meeting Links */}
      <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-6">
        <div className="flex items-center justify-between border-b border-slate-100 pb-4">
          <div className="space-y-1">
            <h3 className={`font-bold text-slate-900 text-base ${fontClass} flex items-center gap-2`}>
              <BookOpen className="w-5 h-5 text-emerald-700" />
              <span>
                {pickText(
                  'Enrolled Classes & Live Classrooms',
                  'नामांकित कक्षाएँ व लाइव क्लासरूम',
                  'آپ کی داخل شدہ کلاسز و لائیو میٹنگ لنکس'
                )}
              </span>
            </h3>
            <p className="text-xs text-slate-500">
              {pickText(
                'Meeting link is retrieved securely and verified against student enrollment.',
                'छात्र के नामांकन से सत्यापित होने के बाद ही सुरक्षित मीटिंग लिंक प्रदान किया जाता है।',
                'سیکیورٹی قواعد کے تحت لائیو کلاس روم لنک صرف باضابطہ داخل طالب علم کے لیے مجاز ہے'
              )}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {enrolledClasses.map((cls) => {
            const hasResolvedLink = !!activeMeetingLink[cls.id];
            const isOnline = cls.class_type === 'online' || cls.class_type === 'hybrid';
            return (
              <div key={cls.id} className="p-5 rounded-2xl border border-slate-200 bg-slate-50 space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-mono font-bold bg-white px-2 py-0.5 rounded border border-slate-200">
                    {formatText(cls.id)}
                  </span>
                  <span className="text-[11px] font-bold text-emerald-800 bg-emerald-100 px-2.5 py-0.5 rounded-full capitalize">
                    {cls.class_type === 'online'
                      ? pickText('Online', 'ऑनलाइन', 'آن لائن')
                      : cls.class_type === 'offline'
                      ? pickText('Offline', 'ऑफ़लाइन', 'حضوری')
                      : pickText('Hybrid', 'मिश्रित', 'مشترکہ')}
                  </span>
                </div>

                <h4 className={`font-bold text-slate-900 ${fontClass} text-sm`}>
                  {pickText(cls.name, cls.name_hi || cls.name, cls.name_ur)}
                </h4>

                <div className={`space-y-1 text-xs text-slate-600 ${fontClass}`}>
                  <div className="flex items-center gap-1.5">
                    <User className="w-3.5 h-3.5 text-emerald-700" />
                    <span>{pickText(cls.teacher_name, cls.teacher_name, cls.teacher_name_ur)}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-emerald-700" />
                    <span>
                      {cls.schedule_days.map(localizeDay).join(language === 'ur' ? '، ' : ', ')} ({formatText(cls.schedule_time)})
                    </span>
                  </div>
                </div>

                {/* Meeting Link Action */}
                <div className="pt-2 border-t border-slate-200">
                  {isOnline ? (
                    hasResolvedLink ? (
                      <a
                        href={activeMeetingLink[cls.id]}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-full py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl shadow flex items-center justify-center gap-2 transition-colors"
                      >
                        <Video className="w-4 h-4" />
                        <span>
                          {pickText(
                            'Join Google Meet Session',
                            'Google Meet सत्र से जुड़ें',
                            'کلاس میں داخل ہوں (Google Meet)'
                          )}
                        </span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleFetchMeetingLink(cls.id)}
                        disabled={loadingLink === cls.id}
                        className="w-full py-2 bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs rounded-xl shadow flex items-center justify-center gap-1.5 transition-colors"
                      >
                        <Lock className="w-3.5 h-3.5" />
                        <span>
                          {loadingLink === cls.id
                            ? pickText('Verifying...', 'सत्यापन हो रहा है...', 'تصدیق ہو رہی ہے...')
                            : pickText('Fetch Verified Meeting Link', 'सत्यापित मीटिंग लिंक प्राप्त करें', 'محفوظ میٹنگ لنک حاصل کریں')}
                        </span>
                      </button>
                    )
                  ) : (
                    <div className={`text-xs text-slate-500 ${fontClass} text-center py-1`}>
                      {pickText(
                        `In-person at campus hall (${cls.room_number || 'Main Hall'})`,
                        `मुख्य परिसर कक्ष में प्रत्यक्ष कक्षा (${cls.room_number || 'मुख्य हॉल'})`,
                        `حاضری کیمپس ہال میں بالمشافہ ہوگی (${cls.room_number || 'مرکزی ہال'})`
                      )}
                    </div>
                  )}

                  {linkError[cls.id] && (
                    <div className="mt-2 p-2 bg-red-50 text-red-800 rounded-lg text-[11px] border border-red-200">
                      {linkError[cls.id]}
                    </div>
                  )}

                  {/* Open Digital Classroom & Live Board Button */}
                  <button
                    type="button"
                    onClick={() => setActiveRoomClass(cls)}
                    className={`w-full mt-2 py-2 bg-emerald-950 hover:bg-slate-900 text-white font-bold text-xs rounded-xl shadow flex items-center justify-center gap-1.5 transition-colors ${fontClass} border border-emerald-800`}
                  >
                    <Layers className="w-3.5 h-3.5 text-gold-400" />
                    <span>{pickText('Live Board & Lessons', 'डिजिटल बोर्ड व पाठ', 'ڈیجیٹل بورڈ و ویڈیو اسباق')}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Real Attendance & Fee Status */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-3">
          <h3 className={`font-bold text-sm text-slate-900 ${fontClass} flex items-center gap-2`}>
            <FileCheck className="w-4 h-4 text-emerald-700" />
            <span>{pickText('Attendance Summary', 'उपस्थिति विवरण', 'حاضری کی تفصیلات (Attendance Summary)')}</span>
          </h3>
          {loadingData ? (
            <p className="text-xs text-slate-400">{pickText('Loading attendance records...', 'उपस्थिति लोड हो रही है...', 'حاضری کا ریکارڈ لوڈ ہو رہا ہے...')}</p>
          ) : totalSessions === 0 ? (
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs text-slate-500">
              {pickText(
                'No attendance sessions recorded yet for your student ID.',
                'आपके छात्र आईडी के लिए अभी तक कोई उपस्थिति सत्र दर्ज नहीं किया गया है।',
                'آپ کے طالب علم آئی ڈی کے لیے ابھی تک کوئی حاضری ریکارڈ نہیں کی گئی۔'
              )}
            </div>
          ) : (
            <>
              <div className="flex items-center justify-between p-3 bg-emerald-50 rounded-xl border border-emerald-200 text-xs">
                <span>{pickText('Overall Attendance:', 'कुल उपस्थिति प्रतिशत:', 'مجموعی حاضری کا تناسب:')}</span>
                <strong className="text-emerald-900 text-sm">
                  {attendancePct !== null ? formatPercent(attendancePct) : '—'}
                </strong>
              </div>
              <div className="text-xs text-slate-500 space-y-1">
                <div className="flex justify-between">
                  <span>{pickText('Recorded Sessions:', 'दर्ज शैक्षणिक सत्र:', 'ریکارڈ شدہ تدریسی ایام:')}</span>
                  <span>{formatNumber(totalSessions)} {pickText('sessions', 'सत्र', 'ایام')}</span>
                </div>
                <div className="flex justify-between">
                  <span>{pickText('Days Present:', 'उपस्थित दिवस:', 'حاضر ایام:')}</span>
                  <span className="text-emerald-700 font-bold">{formatNumber(presentSessions)} {pickText('days', 'दिन', 'دن')}</span>
                </div>
                <div className="flex justify-between">
                  <span>{pickText('Excused Leaves:', 'स्वीकृत अवकाश:', 'رخصتِ معذرت:')}</span>
                  <span>{formatNumber(excusedSessions)} {pickText('days', 'दिन', 'دن')}</span>
                </div>
              </div>
            </>
          )}
        </div>

        <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-3">
          <h3 className={`font-bold text-sm text-slate-900 ${fontClass} flex items-center gap-2`}>
            <CreditCard className="w-4 h-4 text-emerald-700" />
            <span>{pickText('Tuition & Fee Status (INR)', 'ट्यूशन एवं शुल्क स्थिति (INR)', 'تعلیمی فیس و رسیدیں (INR)')}</span>
          </h3>
          {loadingData ? (
            <p className="text-xs text-slate-400">{pickText('Loading fee records...', 'शुल्क विवरण लोड हो रहा है...', 'فیس کا ریکارڈ لوڈ ہو رہا ہے...')}</p>
          ) : unpaidInvoice ? (
            <div className="p-3 bg-amber-50 rounded-xl border border-amber-200 flex items-center justify-between text-xs">
              <div>
                <span className="font-bold text-amber-900">
                  {pickText('Pending Fee Challan:', 'बकाया शुल्क चालान:', 'واجب الادا فیس چالان:')} {formatCurrency(unpaidInvoice.amount)}
                </span>
                <div className="text-[11px] text-amber-800 font-mono">
                  {formatText(unpaidInvoice.invoice_no)} • {pickText('Due:', 'देय तिथि:', 'آخری تاریخ:')} {formatDate(unpaidInvoice.due_date)}
                </div>
              </div>
              <span className="px-2 py-0.5 bg-amber-100 text-amber-900 rounded font-bold uppercase text-[10px]">
                {unpaidInvoice.status}
              </span>
            </div>
          ) : latestPaidPayment || paidInvoice ? (
            <div className="p-3 bg-emerald-50 rounded-xl border border-emerald-200 flex items-center justify-between text-xs">
              <div>
                <span className="font-bold text-emerald-900">
                  {pickText('Latest Tuition Payment: VERIFIED', 'नवीनतम शुल्क भुगतान: सत्यापित', 'حالیہ ماہانہ فیس: تصدیق شدہ')}
                </span>
                <div className="text-[11px] text-emerald-700 font-mono">
                  {pickText('Receipt / Ref:', 'रसीद संख्या:', 'رسید / حوالہ نمبر:')}{' '}
                  {formatText(latestPaidPayment?.receipt_number || latestPaidPayment?.transaction_id || paidInvoice?.invoice_no || '—')}
                  {latestPaidPayment?.amount ? ` • ${formatCurrency(latestPaidPayment.amount)}` : ''}
                </div>
              </div>
              <CheckCircle className="w-5 h-5 text-emerald-600 shrink-0" />
            </div>
          ) : (
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs text-slate-500">
              {pickText(
                'No tuition challans or verified fee receipts linked to this student account yet.',
                'इस छात्र खाते से अभी तक कोई शुल्क चालान या रसीद संबद्ध नहीं है।',
                'اس طالب علم اکاؤنٹ سے ابھی تک کوئی فیس چالان یا رسید منسلک نہیں ہے۔'
              )}
            </div>
          )}
          {feeReceipts.length > 0 && (
            <div className="p-3 bg-emerald-50/70 rounded-xl border border-emerald-200 text-xs space-y-2">
              <div className="flex items-center justify-between font-bold text-emerald-900">
                <span>{pickText('Verified Fee Receipts', 'सत्यापित शुल्क रसीदें', 'تصدیق شدہ فیس رسیدیں')}</span>
                <span className="tabular-nums">{formatCurrency(totalFeesPaid)}</span>
              </div>
              <div className="space-y-1">
                {feeReceipts.slice(0, 5).map((p) => (
                  <div key={p.id} className="flex items-center justify-between gap-2 text-[11px] text-emerald-800">
                    <span className="font-mono truncate">{formatText(p.receipt_number || p.transaction_id)}</span>
                    <span className="tabular-nums shrink-0">{formatCurrency(p.amount)}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
          <p className={`text-[11px] text-slate-500 ${fontClass}`}>
            {pickText(
              'Eligible students may apply for Zakat-funded tuition assistance or fee waiver at the administrative office.',
              'पात्र छात्र प्रशासनिक कार्यालय में ज़कात कोष से शुल्क सहायता या छात्रवृत्ति के लिए आवेदन कर सकते हैं।',
              'مستحق طلبہ کی فیس امداد اور زکوٰۃ فنڈ کے ذریعے معافی کی درخواست دفترِ انتظامیہ میں جمع کروائی جا سکتی ہے۔'
            )}
          </p>
        </div>
      </div>

      {/* Class Digital Room View (Board, Videos & Live Session) */}
      {activeRoomClass && (
        <ClassDigitalRoomView
          classItem={activeRoomClass}
          isOpen={!!activeRoomClass}
          onClose={() => setActiveRoomClass(null)}
        />
      )}
    </div>
  );
};
