import React, { useState, useEffect } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { useAuth } from '../../context/AuthContext';
import { INITIAL_CLASSES, WEEKDAY_OPTIONS } from '../../data/madrasaData';
import { supabaseDataService } from '../../services/supabaseDataService';
import { AttendanceRecord, ClassItem, TeacherClassLog } from '../../types';
import { getKolkataCurrentDate } from '../../utils/adScheduleUtils';
import {
  Video,
  CheckSquare,
  FileText,
  CheckCircle,
  Clock,
  Send,
  ExternalLink,
  Lock,
  AlertCircle,
  RefreshCw,
  Layers
} from 'lucide-react';
import { ClassDigitalRoomView } from '../classroom/ClassDigitalRoomView';

export const TeacherDashboard: React.FC = () => {
  const { fontClass, direction, pickText, t, formatText, formatNumber, formatDate } = useLanguage();
  const { profile, isDemoMode } = useAuth();

  const [classes, setClasses] = useState<ClassItem[]>(INITIAL_CLASSES);
  const [selectedClass, setSelectedClass] = useState<ClassItem>(INITIAL_CLASSES[0]);
  const [attendance, setAttendance] = useState<AttendanceRecord[]>([]);
  const [attendanceSaved, setAttendanceSaved] = useState(false);
  const [submittedLogs, setSubmittedLogs] = useState<TeacherClassLog[]>([]);

  // Secure meeting link state
  const [activeMeetingLink, setActiveMeetingLink] = useState<{ [classId: string]: string }>({});
  const [loadingMeetingLink, setLoadingMeetingLink] = useState(false);
  const [meetingError, setMeetingError] = useState<string | null>(null);

  // Class Log state
  const [logForm, setLogForm] = useState({
    topic_covered: '',
    duration_minutes: 90,
    notes: ''
  });
  const [logSaved, setLogSaved] = useState(false);
  const [showDigitalRoom, setShowDigitalRoom] = useState(false);

  // Real Database Persistence States
  const [isSavingAttendance, setIsSavingAttendance] = useState(false);
  const [attendanceSource, setAttendanceSource] = useState<'live_db' | 'demo' | 'default'>('default');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [teacherAccountStatus, setTeacherAccountStatus] = useState<'active' | 'suspended' | 'deactivated'>('active');
  const [matchedTeacherId, setMatchedTeacherId] = useState<string>('');
  const [readError, setReadError] = useState<string | null>(null);
  const [readLoading, setReadLoading] = useState(false);
  const [retryKey, setRetryKey] = useState(0);

  useEffect(() => {
    let active = true;
    async function loadTeacherWorkspace() {
      setReadLoading(true);
      setReadError(null);
      try {
        const readOpts = { throwOnError: true };
        const [liveClasses, teachersList] = await Promise.all([
          supabaseDataService.getClasses(readOpts),
          supabaseDataService.getTeachers(profile?.role, readOpts)
        ]);
        if (!active) return;

        const matchedTeacherRec = teachersList.find(
          t =>
            (profile?.id && (t.id === profile.id || t.profile_id === profile.id)) ||
            (profile?.email && t.email && t.email.toLowerCase() === profile.email.toLowerCase()) ||
            (profile?.full_name &&
              ((t.name && t.name === profile.full_name) || (t.name_ur && t.name_ur === profile.full_name))) ||
            (isDemoMode && t.id === 'tch-001')
        );

        const resolvedStatus =
          matchedTeacherRec?.account_status ||
          (matchedTeacherRec && matchedTeacherRec.is_active === false ? 'suspended' : 'active');
        setTeacherAccountStatus(resolvedStatus);

        const effectiveTeacherId =
          matchedTeacherRec?.id || profile?.id || (isDemoMode ? 'tch-001' : '__unassigned__');
        setMatchedTeacherId(matchedTeacherRec?.id || '');

        const logsList = await supabaseDataService.getTeacherLogs(
          effectiveTeacherId,
          profile?.role || 'teacher',
          effectiveTeacherId,
          readOpts
        );
        if (!active) return;

        if (liveClasses.length > 0) {
          // Strict class isolation: Teachers ONLY access their own assigned classes (even in preview mode)
          const ownClasses = liveClasses
            .filter(
              c =>
                c.teacher_id === effectiveTeacherId ||
                (profile?.id && c.teacher_id === profile.id) ||
                (!c.teacher_id && profile?.full_name && c.teacher_name && profile.full_name === c.teacher_name) ||
                (!c.teacher_id && profile?.full_name && c.teacher_name_ur && profile.full_name === c.teacher_name_ur)
            )
            .map(c =>
              matchedTeacherRec && (c.teacher_id === matchedTeacherRec.id || c.teacher_id === profile?.id)
                ? {
                    ...c,
                    teacher_name: matchedTeacherRec.name || c.teacher_name,
                    teacher_name_ur: matchedTeacherRec.name_ur || matchedTeacherRec.name || c.teacher_name_ur
                  }
                : c
            );
          if (ownClasses.length > 0) {
            setClasses(ownClasses);
            setSelectedClass(prev => ownClasses.find(c => c.id === prev.id) || ownClasses[0]);
          } else {
            setClasses([]);
          }
        }
        setSubmittedLogs(logsList);
      } catch (err: any) {
        if (active) setReadError(err?.message || 'Teacher workspace load failed.');
      } finally {
        if (active) setReadLoading(false);
      }
    }
    loadTeacherWorkspace();
    return () => {
      active = false;
    };
  }, [profile?.id, profile?.email, profile?.full_name, profile?.role, isDemoMode, retryKey]);

  useEffect(() => {
    let isCurrent = true;
    async function loadAttendance() {
      setErrorMessage(null);
      try {
        const data = await supabaseDataService.getAttendance(selectedClass.id);
        if (!isCurrent) return;
        setAttendance(data);
        if ((data as any).isDatabase) {
          setAttendanceSource('live_db');
        } else if ((data as any).isDemo) {
          setAttendanceSource('demo');
        } else {
          setAttendanceSource('default');
        }
        if ((data as any).error) {
          setErrorMessage((data as any).error);
        }
      } catch (err: any) {
        if (isCurrent) setErrorMessage(err?.message || pickText('Failed to load attendance', 'उपस्थिति लोड करने में विफल', 'حاضری لوڈ کرنے میں دشواری'));
      }
    }
    loadAttendance();
    return () => {
      isCurrent = false;
    };
  }, [selectedClass, pickText]);

  // Security check: Verify if currently logged-in faculty is assigned to this class.
  // class.teacher_id points to public.teachers.id, not auth profile id.
  const isAssigned =
    (!!matchedTeacherId && selectedClass.teacher_id === matchedTeacherId) ||
    (!!selectedClass.teacher_id && selectedClass.teacher_id === profile?.id) ||
    (!selectedClass.teacher_id && !!profile?.full_name && selectedClass.teacher_name === profile.full_name) ||
    (!selectedClass.teacher_id && !!profile?.full_name && selectedClass.teacher_name_ur === profile.full_name) ||
    (isDemoMode && selectedClass.teacher_id === 'tch-001' && (profile?.id?.includes('teacher') || profile?.email?.includes('saeed')));

  const classTeacherDisplay =
    isAssigned && profile?.full_name
      ? profile.full_name
      : pickText(
          selectedClass.teacher_name,
          selectedClass.teacher_name,
          selectedClass.teacher_name_ur || selectedClass.teacher_name
        );

  const toggleStudentStatus = (studentId: string) => {
    if (!isAssigned) {
      setErrorMessage(
        pickText(
          `Security Restriction: You are not the assigned teacher for this class. Only ${selectedClass.teacher_name} can mark or edit attendance.`,
          `सुरक्षा प्रतिबंध: आप इस कक्षा के नामित शिक्षक नहीं हैं। केवल ${selectedClass.teacher_name} ही उपस्थिति दर्ज या बदल सकते हैं।`,
          `سیکیورٹی پابندی: آپ اس کلاس کے تفویض کردہ استاذ نہیں ہیں۔ صرف متعلقہ استاذ (${classTeacherDisplay}) ہی حاضری درج یا تبدیل کر سکتے ہیں۔`
        )
      );
      return;
    }
    setAttendance(prev =>
      prev.map(rec => {
        if (rec.student_id === studentId) {
          const nextStatus = rec.status === 'present' ? 'absent' : rec.status === 'absent' ? 'late' : 'present';
          return { ...rec, status: nextStatus };
        }
        return rec;
      })
    );
  };

  const handleFetchMeetingLink = async (classId: string) => {
    setLoadingMeetingLink(true);
    setMeetingError(null);
    try {
      const res = await supabaseDataService.getClassMeetingLink(classId, undefined, profile?.id, profile?.role);
      if (res.link) {
        setActiveMeetingLink(prev => ({ ...prev, [classId]: res.link! }));
      } else {
        setMeetingError(
          res.error ||
            pickText(
              'Authorization failed: You are not assigned to this class.',
              'प्रमाणीकरण विफल: आप इस कक्षा के लिए नामित नहीं हैं।',
              'اجازت نامہ مسترد: آپ اس کلاس کے نامزد استاذ نہیں ہیں۔'
            )
        );
      }
    } catch (err: any) {
      setMeetingError(err?.message || pickText('Verification failed', 'सत्यापन विफल', 'توثیق ناکام'));
    } finally {
      setLoadingMeetingLink(false);
    }
  };

  const handleSaveAttendance = async () => {
    setErrorMessage(null);
    if (!isAssigned) {
      setErrorMessage(
        pickText(
          `Security Notice: Only the assigned instructor (${selectedClass.teacher_name}) may save attendance.`,
          `सुरक्षा चेतावनी: केवल नामित शिक्षक (${selectedClass.teacher_name}) ही उपस्थिति सुरक्षित कर सकते हैं।`,
          `سیکیورٹی تنبیہ: صرف تفویض کردہ استاذ (${classTeacherDisplay}) ہی حاضری محفوظ کر سکتے ہیں۔`
        )
      );
      return;
    }
    setIsSavingAttendance(true);
    try {
      const res = await supabaseDataService.markAttendance(attendance, selectedClass, {
        role: profile?.role,
        teacherId: profile?.id,
        fullName: profile?.full_name
      });
      if (res.success) {
        setAttendanceSaved(true);
        setAttendanceSource(res.isDemo ? 'demo' : 'live_db');
        setTimeout(() => setAttendanceSaved(false), 3000);
      } else {
        setAttendanceSaved(false);
        setErrorMessage(res.error || pickText('Failed to persist attendance records.', 'उपस्थिति सुरक्षित करने में विफल।', 'حاضری ریکارڈ محفوظ نہ ہو سکا۔'));
      }
    } catch (err: any) {
      setAttendanceSaved(false);
      setErrorMessage(err?.message || pickText('Network error while saving attendance.', 'उपस्थिति सहेजते समय नेटवर्क त्रुटि।', 'حاضری محفوظ کرتے وقت نیٹ ورک خرابی۔'));
    } finally {
      setIsSavingAttendance(false);
    }
  };

  const handleSaveLog = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!logForm.topic_covered || teacherAccountStatus !== 'active') return;
    setErrorMessage(null);
    const effectiveTid = selectedClass.teacher_id || profile?.id || 'tch-001';
    const res = await supabaseDataService.recordTeacherLog({
      class_id: selectedClass.id,
      class_name: selectedClass.name,
      class_name_hi: selectedClass.name_hi,
      class_name_ur: selectedClass.name_ur,
      teacher_id: effectiveTid,
      teacher_name: profile?.full_name || 'Ustad Sahib',
      date: getKolkataCurrentDate(),
      topic_covered: logForm.topic_covered,
      duration_minutes: logForm.duration_minutes,
      attendance_count: attendance.filter(a => a.status === 'present').length,
      notes: logForm.notes
    });
    if (res.success) {
      setLogSaved(true);
      setLogForm({ topic_covered: '', duration_minutes: 90, notes: '' });
      try {
        const refreshedLogs = await supabaseDataService.getTeacherLogs(
          effectiveTid,
          profile?.role || 'teacher',
          effectiveTid,
          { throwOnError: true }
        );
        setSubmittedLogs(refreshedLogs);
        setReadError(null);
      } catch (err: any) {
        setReadError(err?.message || 'Teacher logs load failed.');
      }
      setTimeout(() => setLogSaved(false), 3000);
    } else {
      setErrorMessage(res.error || pickText('Failed to record lecture log.', 'लेक्चर लॉग दर्ज करने में विफल।', 'تدریسی لاگ محفوظ نہ ہو سکا۔'));
    }
  };

  const renderStatusLabel = (status: AttendanceRecord['status']) => {
    if (status === 'present') return t('present');
    if (status === 'absent') return t('absent');
    return t('late');
  };

  const formatScheduleDays = (days: string[]) => {
    return days
      .map(d => {
        const entry = WEEKDAY_OPTIONS.find(
          w => w.id.toLowerCase() === d.toLowerCase() || w.name_en.toLowerCase() === d.toLowerCase()
        );
        return entry ? pickText(entry.name_en, entry.name_hi, entry.name_ur) : d;
      })
      .join(pickText(', ', ', ', '، '));
  };

  return (
    <div dir={direction} className={`space-y-8 animate-in fade-in duration-300 ${fontClass}`}>
      {readError && (
        <div className={`p-4 bg-amber-50 border border-amber-300 text-amber-950 rounded-2xl text-xs sm:text-sm flex flex-wrap items-center justify-between gap-3 shadow-xs ${fontClass}`} role="alert">
          <div className="flex items-center gap-2.5">
            <AlertCircle className="w-5 h-5 text-amber-600 shrink-0" />
            <div>
              <div className="font-bold">{pickText('Teacher dashboard could not be loaded', 'शिक्षक डैशबोर्ड लोड नहीं हो सका', 'اساتذہ ڈیش بورڈ لوڈ نہیں ہو سکا')}</div>
              <div className="text-[11px] opacity-80 break-words">{readError}</div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setRetryKey(k => k + 1)}
            disabled={readLoading}
            className="px-4 py-2 rounded-xl bg-amber-600 text-white font-bold text-xs hover:bg-amber-700 disabled:opacity-60"
          >
            {readLoading ? pickText('Retrying...', 'पुनः प्रयास...', 'دوبارہ کوشش...') : pickText('Retry', 'पुनः प्रयास करें', 'दوبارہ کوشش کریں')}
          </button>
        </div>
      )}

      {/* Banner */}
      <div className="bg-gradient-to-r from-emerald-900 to-teal-950 text-white p-6 sm:p-8 rounded-3xl shadow-xl border-b-4 border-gold-500 flex flex-wrap justify-between items-start sm:items-center gap-4">
        <div className="min-w-0 space-y-1">
          <span className="text-xs font-bold text-gold-400 block leading-normal">
            {pickText(
              'Faculty & Academic Instruction Desk',
              'शिक्षण एवं शैक्षणिक विभाग',
              'شعبہ تدریس و تعلیم'
            )}
          </span>
          <h2 className="text-2xl sm:text-3xl font-bold text-white leading-snug">
            {pickText(
              'Faculty & Instructor Dashboard',
              'शिक्षक व उस्ताद डैशबोर्ड',
              'پورٹل برائے اساتذۂ کرام'
            )}
          </h2>
          <p className="text-xs sm:text-sm text-emerald-200 break-words">
            {profile?.full_name || pickText('Faculty Member', 'शिक्षक', 'استاذ')} {profile?.email ? `| ${profile.email}` : ''}
          </p>
        </div>

        <div
          className={`border px-4 py-2 rounded-xl text-xs font-bold tracking-wide shrink-0 whitespace-nowrap shadow-sm ${
            teacherAccountStatus === 'active'
              ? 'bg-emerald-800/90 border-emerald-600/60 text-gold-300'
              : 'bg-red-900/90 border-red-400 text-white'
          }`}
        >
          {teacherAccountStatus === 'active'
            ? pickText('TEACHER STATUS: ACTIVE', 'शिक्षक स्थिति: सक्रिय', 'استاذ کی کیفیت: فعال')
            : pickText(
                `ACCOUNT ${teacherAccountStatus.toUpperCase()}`,
                `खाता ${teacherAccountStatus === 'suspended' ? 'निलंबित' : 'निष्क्रिय'}`,
                `اکاؤنٹ ${teacherAccountStatus === 'suspended' ? 'معطل' : 'غیر فعال'}`
              )}
        </div>
      </div>

      {teacherAccountStatus !== 'active' && (
        <div className="p-5 bg-red-50 border border-red-200 rounded-2xl text-xs sm:text-sm text-red-900 flex items-start gap-3">
          <Lock className="w-5 h-5 text-red-700 shrink-0 mt-0.5" />
          <div>
            <strong className="font-bold block">
              {pickText(
                'Instructor Account Restricted by President',
                'अध्यक्ष द्वारा शिक्षक खाता प्रतिबंधित',
                'صدرِ جامعہ کی جانب سے استاذ اکاؤنٹ محدود'
              )}
            </strong>
            <span>
              {pickText(
                'Your faculty account is currently suspended or deactivated. Attendance marking and log submission are disabled until reactivated by the President.',
                'आपका शिक्षक खाता वर्तमान में निलंबित या निष्क्रिय है। जब तक अध्यक्ष इसे पुनः सक्रिय न करें, उपस्थिति व लॉग दर्ज करना बंद है।',
                'آپ کا تدریسی اکاؤنٹ فی الوقت معطل یا غیر فعال ہے۔ صدرِ محترم کی جانب سے بحالی تک حاضری و تدریسی لاگ درج کرنا بند ہے۔'
              )}
            </span>
          </div>
        </div>
      )}

      {/* Class Selector Grid */}
      {teacherAccountStatus === 'active' && (
      <div className="space-y-3">
        <h3 className="font-bold text-sm text-slate-800">
          {pickText('Assigned Classes:', 'निर्धारित शिक्षण कक्षाएं:', 'آپ کی تفویض کردہ تدریسی کلاسز:')}
        </h3>
        {classes.length === 0 ? (
          <div className="p-6 bg-amber-50 border border-amber-200 rounded-2xl text-xs sm:text-sm text-amber-900 flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <strong className="font-bold block">
                {pickText(
                  'No Classes Assigned Yet',
                  'अभी तक कोई कक्षा निर्धारित नहीं है',
                  'ابھی تک کوئی کلاس تفویض نہیں کی گئی'
                )}
              </strong>
              <p className="text-amber-800 leading-relaxed">
                {pickText(
                  'No teaching classes are linked to your verified instructor account yet. Please contact the President or Nazim-e-Taleemaat to assign your classes.',
                  'आपके सत्यापित शिक्षक खाते से अभी कोई शिक्षण कक्षा जुड़ी नहीं है। कक्षा आवंटन के लिए कृपया सदर या नाज़िम-ए-तालीमात से संपर्क करें।',
                  'آپ کے تصدیق شدہ استاذ اکاؤنٹ سے ابھی کوئی تدریسی کلاس منسلک نہیں ہے۔ کلاس تفویض کرانے کے لیے صدر یا ناظمِ تعلیمات سے رابطہ کریں۔'
                )}
              </p>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {classes.map(cls => (
              <div
                key={cls.id}
                onClick={() => setSelectedClass(cls)}
                className={`p-4 rounded-2xl border cursor-pointer transition-all ${
                  selectedClass.id === cls.id
                    ? 'border-emerald-600 bg-emerald-50/70 shadow-md ring-2 ring-emerald-400/40'
                    : 'border-slate-200 bg-white hover:bg-slate-50'
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-xs mb-1.5">
                  <span className="font-mono text-slate-500 font-bold">{cls.id}</span>
                  <span className="font-semibold text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded text-[11px]">
                    {cls.class_type === 'online'
                      ? pickText('Online', 'ऑनलाइन', 'آن لائن')
                      : cls.class_type === 'offline'
                      ? pickText('Offline', 'ऑफ़लाइन', 'حضوری')
                      : pickText('Hybrid', 'हाइब्रिड', 'مخلوط')}
                  </span>
                </div>
                <h4 className="font-bold text-slate-900 text-sm leading-relaxed">
                  {pickText(cls.name, cls.name_hi || cls.name, cls.name_ur)}
                </h4>
                <div className="text-xs text-slate-500 mt-2 flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 shrink-0" />
                  <span>{formatText(cls.schedule_time)}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
      )}

      {/* Selected Class Action Desk */}
      {teacherAccountStatus === 'active' && classes.length > 0 && (
      <>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Meeting Launch & Attendance Marking */}
        <div className="lg:col-span-7 bg-white rounded-3xl border border-slate-200 p-5 sm:p-6 shadow-sm space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div className="min-w-0">
              <h3 className="text-base font-bold text-slate-900 leading-relaxed">
                {pickText(selectedClass.name, selectedClass.name_hi || selectedClass.name, selectedClass.name_ur)}
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                {formatScheduleDays(selectedClass.schedule_days)} | {formatText(selectedClass.schedule_time)}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setShowDigitalRoom(true)}
                className="px-3.5 py-2 bg-emerald-800 hover:bg-emerald-900 text-white font-bold text-xs rounded-xl shadow flex items-center gap-1.5 transition-colors whitespace-nowrap"
              >
                <Layers className="w-3.5 h-3.5 text-gold-400 shrink-0" />
                <span>
                  {pickText('Digital Board & Lessons', 'डिजिटल बोर्ड व पाठ', 'ڈیجیٹل بورڈ و ویڈیوز')}
                </span>
              </button>

              {selectedClass.class_type !== 'offline' && (
                <div>
                  {activeMeetingLink[selectedClass.id] ? (
                    <a
                      href={activeMeetingLink[selectedClass.id]}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl shadow flex items-center gap-1.5 transition-colors whitespace-nowrap"
                    >
                      <Video className="w-4 h-4 shrink-0" />
                      <span>
                        {pickText('Enter Classroom', 'कक्षा में प्रवेश करें', 'کلاس روم میں داخل ہوں')}
                      </span>
                      <ExternalLink className="w-3 h-3 shrink-0" />
                    </a>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleFetchMeetingLink(selectedClass.id)}
                      disabled={loadingMeetingLink}
                      className="px-3.5 py-2 bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs rounded-xl shadow flex items-center gap-1.5 transition-colors disabled:opacity-50 whitespace-nowrap"
                    >
                      <Lock className="w-3.5 h-3.5 shrink-0" />
                      <span>
                        {loadingMeetingLink
                          ? pickText('Verifying clearance...', 'सत्यापन जारी है...', 'توثیق جاری ہے...')
                          : pickText('Verify & Launch Class', 'सत्यापित करें व कक्षा शुरू करें', 'محفوظ تدریسی لنک حاصل کریں')}
                      </span>
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>

          {meetingError && (
            <div className="p-3 bg-red-50 text-red-800 rounded-xl border border-red-200 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
              <span>{meetingError}</span>
            </div>
          )}

          {/* Student Roster & Attendance */}
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="font-bold text-slate-800 text-xs sm:text-sm flex items-center gap-1.5">
                <CheckSquare className="w-4 h-4 text-emerald-700 shrink-0" />
                <span>
                  {pickText('Daily Student Attendance', 'दैनिक छात्र उपस्थिति', 'طالب علموں کی روزانہ حاضری')}
                </span>
              </h4>
              <div className="flex items-center gap-2">
                {attendanceSource === 'live_db' && (
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 font-bold border border-emerald-300">
                    {pickText('LIVE DB SYNCED', 'लाइव डेटाबेस', 'لائیو ڈیٹابیس')}
                  </span>
                )}
                {attendanceSaved && (
                  <span className="text-xs text-emerald-700 font-bold flex items-center gap-1">
                    <CheckCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>
                      {pickText('Attendance saved!', 'उपस्थिति सुरक्षित हो गई!', 'حاضری محفوظ ہوگئی!')}
                    </span>
                  </span>
                )}
              </div>
            </div>

            {/* Assignment Authorization Banner */}
            {!isAssigned ? (
              <div className="p-3 bg-amber-50 border border-amber-300 rounded-xl flex items-start gap-2.5 text-xs text-amber-900">
                <AlertCircle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                <div className="space-y-0.5">
                  <strong className="font-bold block">
                    {pickText('Attendance Entry Restricted', 'उपस्थिति दर्ज करना प्रतिबंधित है', 'حاضری درج کرنے کی اجازت محدود ہے')}
                  </strong>
                  <p className="text-xs text-amber-800 leading-relaxed">
                    {pickText(
                      `Only the instructor assigned to this class (${selectedClass.teacher_name}) is authorized to mark or correct attendance.`,
                      `इस कक्षा के लिए नामित शिक्षक (${selectedClass.teacher_name}) ही उपस्थिति दर्ज या सुधार सकते हैं।`,
                      `آپ اس کلاس کے تفویض کردہ استاذ نہیں ہیں۔ قواعد کے تحت صرف نامزد استاذ (${classTeacherDisplay}) ہی حاضری درج یا تصحیح کر سکتے ہیں۔`
                    )}
                  </p>
                </div>
              </div>
            ) : (
              <div className="p-2.5 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center gap-2 text-xs text-emerald-800">
                <CheckCircle className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                <span>
                  {pickText(
                    'You are authorized as the assigned instructor for this class.',
                    'आप इस कक्षा के अधिकृत शिक्षक हैं।',
                    `آپ اس کلاس (${selectedClass.name_ur || selectedClass.name}) کے مجاز استاذ ہیں۔`
                  )}
                </span>
              </div>
            )}

            {errorMessage && (
              <div className="p-2.5 bg-red-50 border border-red-200 rounded-xl text-red-800 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
                <span>{errorMessage}</span>
              </div>
            )}

            {attendance.length === 0 && (
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-500">
                {pickText(
                  'No students are enrolled in this class yet. Add enrollments to mark attendance.',
                  'इस कक्षा में अभी कोई छात्र नामांकित नहीं है। उपस्थिति दर्ज करने के लिए पहले नामांकन जोड़ें।',
                  'اس کلاس میں ابھی کوئی طالب علم داخل نہیں ہے۔ حاضری کے لیے پہلے اندراج شامل کریں۔'
                )}
              </div>
            )}
            <div className="divide-y divide-slate-100">
              {attendance.map(rec => (
                <div key={rec.id} className="py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm">
                  <div className="min-w-0">
                    <span className="font-bold text-slate-800 block leading-relaxed">{rec.student_name}</span>
                    <span className="text-[11px] text-slate-400 block font-mono">
                      {pickText('ID', 'आईडी', 'آئی ڈی')}: {formatText(rec.student_id)}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => toggleStudentStatus(rec.student_id)}
                    disabled={!isAssigned || isSavingAttendance}
                    className={`px-3 py-1 rounded-lg font-bold text-xs transition-colors whitespace-nowrap ${
                      !isAssigned || isSavingAttendance
                        ? 'opacity-60 cursor-not-allowed bg-slate-100 text-slate-500 border border-slate-200'
                        : rec.status === 'present'
                        ? 'bg-emerald-100 text-emerald-800 border border-emerald-300 hover:bg-emerald-200'
                        : rec.status === 'absent'
                        ? 'bg-red-100 text-red-800 border border-red-300 hover:bg-red-200'
                        : 'bg-amber-100 text-amber-800 border border-amber-300 hover:bg-amber-200'
                    }`}
                  >
                    {renderStatusLabel(rec.status)}{' '}
                    {isAssigned
                      ? pickText('(Toggle)', '(बदलें)', '(تبدیل کریں)')
                      : pickText('(Read Only)', '(केवल पठनीय)', '(صرف مطالعہ)')}
                  </button>
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={handleSaveAttendance}
              disabled={!isAssigned || isSavingAttendance || attendance.length === 0}
              className={`w-full py-2.5 px-4 rounded-xl text-xs font-bold shadow transition-colors flex items-center justify-center gap-2 ${
                isAssigned && !isSavingAttendance && attendance.length > 0
                  ? 'bg-emerald-850 hover:bg-emerald-900 text-white cursor-pointer'
                  : 'bg-slate-200 text-slate-400 cursor-not-allowed border border-slate-300 shadow-none'
              }`}
            >
              {isSavingAttendance ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin text-gold-400 shrink-0" />
                  <span>
                    {pickText('Saving attendance...', 'उपस्थिति सहेजी जा रही है...', 'حاضری محفوظ کی جا رہی ہے...')}
                  </span>
                </>
              ) : isAssigned ? (
                <>
                  <CheckSquare className="w-4 h-4 text-gold-400 shrink-0" />
                  <span>
                    {pickText(
                      'Save Attendance to Register',
                      'उपस्थिति रजिस्टर में सुरक्षित करें',
                      'حاضری رجسٹر میں درج کریں'
                    )}
                  </span>
                </>
              ) : (
                <>
                  <Lock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span>
                    {pickText(
                      'Unauthorized — Only assigned teacher can submit',
                      'अनधिकृत — केवल नामित शिक्षक ही दर्ज कर सकते हैं',
                      'غیر مجاز — صرف تفویض کردہ استاذ درج کر سکتے ہیں'
                    )}
                  </span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Right: Teacher Class Lecture Log Form */}
        <div className="lg:col-span-5 bg-white rounded-3xl border border-slate-200 p-5 sm:p-6 shadow-sm space-y-4">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
            <FileText className="w-5 h-5 text-emerald-700 shrink-0" />
            <h3 className="font-bold text-sm text-slate-900">
              {pickText('Record Daily Lecture Log', 'दैनिक शिक्षण लॉग दर्ज करें', 'روزانہ تدریسی لاگ درج کریں')}
            </h3>
          </div>

          {logSaved && (
            <div className="p-3 bg-emerald-50 text-emerald-800 rounded-xl border border-emerald-200 text-xs flex items-center gap-2">
              <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>
                {pickText(
                  'Lecture log saved to Academic Dean records.',
                  'शिक्षण लॉग नाज़िम-ए-तालीमात के रिकॉर्ड में सुरक्षित हो गया।',
                  'تدریسی لاگ ناظمِ تعلیمات کے ریکارڈ میں محفوظ ہوگیا۔'
                )}
              </span>
            </div>
          )}

          <form onSubmit={handleSaveLog} className="space-y-3 text-xs sm:text-sm">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                {pickText(
                  'Topic / Surah / Chapter Covered *',
                  'आज पढ़ाया गया पाठ / विषय *',
                  'آج کا پڑھایا گیا سبق و عنوان *'
                )}
              </label>
              <textarea
                required
                rows={3}
                value={logForm.topic_covered}
                onChange={e => setLogForm({ ...logForm, topic_covered: e.target.value })}
                placeholder={pickText(
                  'e.g. Sahih Bukhari — Kitab-ul-Iman, Chapter on Duas...',
                  'उदाहरण: सहीह बुखारी — किताबुल ईमान, दुआ का अध्याय...',
                  'مثلاً: صحیح بخاری شریف کتاب الایمان، باب دعاؤکم ایمانکم...'
                )}
                className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-600 text-xs"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                {pickText(
                  `Duration (${formatNumber(logForm.duration_minutes)} min) *`,
                  `अवधि (${formatNumber(logForm.duration_minutes)} मिनट) *`,
                  `تدریسی دورانیہ (${formatNumber(logForm.duration_minutes)} منٹ) *`
                )}
              </label>
              <input
                type="number"
                min={15}
                max={240}
                required
                value={logForm.duration_minutes}
                onChange={e => setLogForm({ ...logForm, duration_minutes: parseInt(e.target.value) || 60 })}
                className="w-full p-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-mono"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                {pickText(
                  'Notes / Student Performance',
                  'अतिरिक्त टिप्पणी / छात्र प्रदर्शन',
                  'اضافی کمنٹس یا طلبہ کی کارکردگی'
                )}
              </label>
              <input
                type="text"
                value={logForm.notes}
                onChange={e => setLogForm({ ...logForm, notes: e.target.value })}
                placeholder={pickText(
                  'Hifz revision, Q&A participation...',
                  'हिफ़्ज़ दोहराई, प्रश्नोत्तर व भागीदारी...',
                  'حفظ کی منزل کا سننا، سوال و جواب...'
                )}
                className="w-full p-2 bg-slate-50 border border-slate-300 rounded-xl text-xs"
              />
            </div>

            <button
              type="submit"
              className="w-full py-2.5 bg-emerald-850 hover:bg-emerald-900 text-white font-bold rounded-xl text-xs shadow transition-colors flex items-center justify-center gap-2"
            >
              <Send className="w-4 h-4 text-gold-400 shrink-0" />
              <span>
                {pickText(
                  'Submit to Academic Office',
                  'शैक्षणिक विभाग को भेजें',
                  'شعبہ تعلیمات کو ارسال کریں'
                )}
              </span>
            </button>
          </form>

          {/* Submitted Lecture Logs History */}
          <div className="pt-4 border-t border-slate-100 space-y-2.5">
            <h4 className="text-xs font-bold text-slate-700 flex items-center justify-between">
              <span>{pickText('Recent Submitted Lecture Logs', 'हालिया दर्ज शिक्षण लॉग', 'حالیہ درج شدہ تدریسی لاگز')}</span>
              <span className="font-mono text-[11px] text-slate-500">{formatNumber(submittedLogs.length)}</span>
            </h4>
            {submittedLogs.length === 0 ? (
              <p className="text-xs text-slate-400">
                {pickText('No lecture logs submitted yet.', 'अभी तक कोई शिक्षण लॉग दर्ज नहीं किया गया है।', 'ابھی تک کوئی تدریسی لاگ درج نہیں کیا گیا۔')}
              </p>
            ) : (
              <div className="space-y-2 max-h-56 overflow-y-auto">
                {submittedLogs.slice(0, 6).map(item => (
                  <div key={item.id} className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-emerald-900 truncate">
                        {pickText(item.class_name || item.class_id, item.class_name_hi || item.class_name || item.class_id, item.class_name_ur || item.class_name || item.class_id)}
                      </span>
                      <span className="text-[10px] font-mono text-slate-500 shrink-0">{formatDate(item.date)}</span>
                    </div>
                    <p className="text-slate-700 line-clamp-2">{item.topic_covered}</p>
                    <div className="flex items-center justify-between text-[10px] text-slate-500">
                      <span>{formatNumber(item.duration_minutes)} {pickText('mins', 'मिनट', 'منٹ')}</span>
                      <span className={`font-semibold ${item.cloud_synced ? 'text-emerald-700' : 'text-amber-700'}`}>
                        {item.cloud_synced ? pickText('Synced', 'सिंक पूर्ण', 'کلاؤڈ محفوظ') : pickText('Saved Locally', 'स्थानीय रूप से सहेजा गया', 'مقامی طور پر محفوظ')}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Class Digital Room View (Board, Videos & Live Session) */}
      <ClassDigitalRoomView
        classItem={selectedClass}
        isOpen={showDigitalRoom}
        onClose={() => setShowDigitalRoom(false)}
      />
      </>
      )}
    </div>
  );
};


