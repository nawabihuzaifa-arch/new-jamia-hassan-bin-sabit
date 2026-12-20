import React, { useState, useEffect, useMemo } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { useAuth } from '../../context/AuthContext';
import { 
  INITIAL_CLASSES, 
  INITIAL_GUARDIANS, 
  INITIAL_HOLIDAYS,
  WEEKDAY_OPTIONS
} from '../../data/madrasaData';
import { AttendanceNotification, AttendanceRecord, ClassEnrollment, ClassItem, Student } from '../../types';
import { supabaseDataService } from '../../services/supabaseDataService';
import { getKolkataCurrentDate, getKolkataWeekday } from '../../utils/adScheduleUtils';
import { 
  CheckSquare, 
  Video, 
  MapPin, 
  Calendar, 
  Clock, 
  User, 
  Users,
  Send, 
  MessageSquare, 
  CheckCircle, 
  AlertCircle, 
  ShieldCheck, 
  Phone, 
  Search,
  ExternalLink,
  RefreshCw,
  Sparkles,
  Database,
  Lock,
  Save,
  Info,
  History,
  Filter,
  AlertTriangle,
  Edit3,
  X,
  Check
} from 'lucide-react';

interface AttendancePortalViewProps {
  initialMode: 'online' | 'offline';
  onNavigateToClasses: (mode: 'online' | 'offline') => void;
  onOpenAuth: () => void;
}

export const AttendancePortalView: React.FC<AttendancePortalViewProps> = ({
  initialMode,
  onNavigateToClasses,
  onOpenAuth
}) => {
  const { language, direction, fontClass, pickText, formatNumber, formatText, formatDate } = useLanguage();
  const { isAuthenticated, role, profile, isDemoMode } = useAuth();
  
  // Navigation tabs
  const [activePortalTab, setActivePortalTab] = useState<'register' | 'history'>('register');
  const [activeMode, setActiveMode] = useState<'online' | 'offline'>(initialMode);
  const [sessionDate, setSessionDate] = useState<string>(getKolkataCurrentDate());

  // Classes list (loaded dynamically from supabaseDataService, including custom extra classes)
  const [classesList, setClassesList] = useState<ClassItem[]>(INITIAL_CLASSES);
  const [readError, setReadError] = useState<string | null>(null);
  const [classesLoading, setClassesLoading] = useState(false);

  const fetchClasses = async () => {
    setClassesLoading(true);
    setReadError(null);
    try {
      const data = await supabaseDataService.getClasses({ throwOnError: true });
      if (data && data.length > 0) {
        setClassesList(data);
      }
    } catch (err: any) {
      setReadError(err?.message || 'Classes load failed.');
    } finally {
      setClassesLoading(false);
    }
  };

  useEffect(() => {
    fetchClasses();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Mode classes
  const modeClasses = useMemo(() => {
    return classesList.filter(c => 
      activeMode === 'online' 
        ? (c.class_type === 'online' || c.class_type === 'hybrid')
        : (c.class_type === 'offline' || c.class_type === 'hybrid')
    );
  }, [classesList, activeMode]);

  const [selectedClassId, setSelectedClassId] = useState<string>(
    modeClasses[0]?.id || (activeMode === 'online' ? 'cls-diniyat-online' : 'cls-diniyat-morning')
  );

  // Sync selected class when switching between online and offline
  const handleModeSwitch = (newMode: 'online' | 'offline') => {
    setActiveMode(newMode);
    const newModeClasses = classesList.filter(c => 
      newMode === 'online' 
        ? (c.class_type === 'online' || c.class_type === 'hybrid')
        : (c.class_type === 'offline' || c.class_type === 'hybrid')
    );
    if (newModeClasses.length > 0) {
      setSelectedClassId(newModeClasses[0].id);
    }
  };

  const selectedClass = classesList.find(c => c.id === selectedClassId) || modeClasses[0];

  // Dynamic enrolled students for selected class (loaded via supabaseDataService)
  const [enrolledStudents, setEnrolledStudents] = useState<(ClassEnrollment & { student?: Student })[]>([]);
  const [isLoadingRoster, setIsLoadingRoster] = useState(false);
  const [rosterSource, setRosterSource] = useState<'live_db' | 'demo_registry'>('demo_registry');
  const [rosterError, setRosterError] = useState<string | null>(null);
  const [rosterRetryKey, setRosterRetryKey] = useState(0);

  // Attendance status mapping for session
  const [roster, setRoster] = useState<{ [studentId: string]: 'present' | 'absent' | 'leave' }>({});

  // Feedback & notification logs
  const [notificationsLog, setNotificationsLog] = useState<AttendanceNotification[]>([]);
  const [simulatedSendStatus, setSimulatedSendStatus] = useState<string | null>(null);
  const [whatsappLaunchUrl, setWhatsappLaunchUrl] = useState<string | null>(null);

  // Real Database Persistence States
  const [isLoadingAttendance, setIsLoadingAttendance] = useState(false);
  const [isSavingAttendance, setIsSavingAttendance] = useState(false);
  const [saveSuccessMessage, setSaveSuccessMessage] = useState<string | null>(null);
  const [databaseErrorMessage, setDatabaseErrorMessage] = useState<string | null>(null);
  const [recordsSource, setRecordsSource] = useState<'live_db' | 'demo_memory' | 'default'>('default');

  // History Tab States
  const [historyRecords, setHistoryRecords] = useState<AttendanceRecord[]>([]);
  const [isLoadingHistory, setIsLoadingHistory] = useState(false);
  const [historyFilters, setHistoryFilters] = useState({
    classId: 'all',
    mode: 'all',
    date: '',
    status: 'all',
    search: ''
  });

  // Audited Correction Modal State
  const [correctionTarget, setCorrectionTarget] = useState<AttendanceRecord | null>(null);
  const [correctionNewStatus, setCorrectionNewStatus] = useState<'present' | 'absent' | 'excused'>('present');
  const [correctionReason, setCorrectionReason] = useState('');
  const [isSubmittingCorrection, setIsSubmittingCorrection] = useState(false);
  const [correctionMessage, setCorrectionMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Check if session date falls on an institutional holiday or scheduled closure
  const holidayNotice = useMemo(() => {
    return INITIAL_HOLIDAYS.find(h => sessionDate >= h.start_date && sessionDate <= h.end_date);
  }, [sessionDate]);

  // Check if day of week is a scheduled day for selected class (in Asia/Kolkata IST)
  const isScheduledDay = useMemo(() => {
    if (!selectedClass || !selectedClass.schedule_days || selectedClass.schedule_days.length === 0) return true;
    const currentDay = getKolkataWeekday(sessionDate);
    return selectedClass.schedule_days.some(d => String(d).toLowerCase() === currentDay.toLowerCase());
  }, [selectedClass, sessionDate]);

  // Load Enrolled Students whenever class changes
  useEffect(() => {
    let isCurrent = true;
    async function loadEnrolledStudents() {
      if (!selectedClassId) return;
      setIsLoadingRoster(true);
      setRosterError(null);
      try {
        const res = await supabaseDataService.getClassEnrollments(selectedClassId);
        if (!isCurrent) return;
        if (res.error) {
          setRosterError(res.error);
        }
        setEnrolledStudents(res.data);
        setRosterSource(res.isLive ? 'live_db' : 'demo_registry');
      } catch (err: any) {
        if (isCurrent) setRosterError(err?.message || 'Students roster load failed.');
      } finally {
        if (isCurrent) setIsLoadingRoster(false);
      }
    }

    loadEnrolledStudents();
    return () => { isCurrent = false; };
  }, [selectedClassId, rosterRetryKey]);

  // Load Attendance Records whenever class, date, or mode changes
  useEffect(() => {
    let isCurrent = true;
    async function loadAttendanceFromBackend() {
      if (!selectedClassId) return;
      setIsLoadingAttendance(true);
      setDatabaseErrorMessage(null);
      try {
        const records = await supabaseDataService.getAttendance(selectedClassId, sessionDate);
        if (!isCurrent) return;

        if (records && records.length > 0) {
          const loadedMap: { [studentId: string]: 'present' | 'absent' | 'leave' } = {};
          records.forEach(rec => {
            loadedMap[rec.student_id] = rec.status === 'excused' ? 'leave' : (rec.status as any);
          });
          setRoster(loadedMap);

          if ((records as any).isDatabase) {
            setRecordsSource('live_db');
          } else if ((records as any).isDemo) {
            setRecordsSource('demo_memory');
          } else {
            setRecordsSource('default');
          }
        } else {
          // If no record exists, reset to default present for currently enrolled students
          const initialMap: { [studentId: string]: 'present' | 'absent' | 'leave' } = {};
          enrolledStudents.forEach(e => {
            initialMap[e.student_id] = 'present';
          });
          setRoster(initialMap);
          setRecordsSource('default');
        }

        if ((records as any).error) {
          setDatabaseErrorMessage((records as any).error);
        }
      } catch (err: any) {
        if (isCurrent) {
          setDatabaseErrorMessage(err?.message || 'Failed to fetch attendance');
        }
      } finally {
        if (isCurrent) {
          setIsLoadingAttendance(false);
        }
      }
    }

    loadAttendanceFromBackend();
    return () => { isCurrent = false; };
  }, [selectedClassId, sessionDate, activeMode, enrolledStudents.length]);

  // Load Notifications Log
  useEffect(() => {
    async function loadNotifications() {
      const logs = await supabaseDataService.getAttendanceNotifications(selectedClassId);
      setNotificationsLog(logs);
    }
    loadNotifications();
  }, [selectedClassId]);

  // Load History Records when history tab is active or filters change
  const refreshHistory = async () => {
    setIsLoadingHistory(true);
    try {
      const res = await supabaseDataService.getAttendanceHistory({
        classId: historyFilters.classId,
        mode: historyFilters.mode !== 'all' ? (historyFilters.mode as 'online' | 'offline') : undefined,
        date: historyFilters.date || undefined,
        status: historyFilters.status !== 'all' ? historyFilters.status : undefined,
        studentId: historyFilters.search ? historyFilters.search : undefined
      });
      setHistoryRecords(res.data);
    } catch (err: any) {
      console.warn('Failed to load history:', err);
    } finally {
      setIsLoadingHistory(false);
    }
  };

  useEffect(() => {
    if (activePortalTab === 'history') {
      refreshHistory();
    }
  }, [activePortalTab, historyFilters]);

  // Toggle status for a student in the roster
  const handleToggleStatus = (studentId: string) => {
    setRoster(prev => {
      const current = prev[studentId] || 'present';
      const next = current === 'present' ? 'absent' : current === 'absent' ? 'leave' : 'present';
      return { ...prev, [studentId]: next };
    });
  };

  // Generate WhatsApp message content for parent communication
  const generateWhatsAppMessage = (enr: typeof enrolledStudents[0], status: 'present' | 'absent' | 'leave') => {
    const guardian = INITIAL_GUARDIANS.find(g => g.student_id === enr.student_id);
    const guardianName = guardian ? guardian.guardian_name : pickText('Respected Parent', 'सम्माननीय अभिभावक', 'محترم سرپرست');

    if (language === 'en') {
      const statusTextEn = status === 'present' ? 'PRESENT' : status === 'absent' ? 'ABSENT' : 'LEAVE';
      const modeTextEn = activeMode === 'online' ? 'Online Virtual Classroom' : `Offline Campus (${selectedClass?.room_number || 'Main Campus'})`;
      return `Assalamu Alaikum Wa Rahmatullahi Wa Barakatuh\n\nRespected ${guardianName},\nAttendance update from Jamia Hassan Bin Sabit:\nStudent: ${enr.student_name || enr.student_id} (${enr.student_reg || enr.student_id})\nClass: ${selectedClass?.name}\nMode: ${modeTextEn}\nSession Date: ${sessionDate}\nAttendance Status: *${statusTextEn}*\n\nJamia Hassan Bin Sabit — Department of Academics & Attendance.`;
    }

    if (language === 'hi') {
      const statusTextHi = status === 'present' ? 'उपस्थित (Present)' : status === 'absent' ? 'अनुपस्थित (Absent)' : 'अवकाश (Leave)';
      const modeTextHi = activeMode === 'online' ? 'ऑनलाइन वर्चुअल क्लासरूम' : `ऑफ़लाइन कैंपस (${selectedClass?.room_number || 'Main Campus'})`;
      return `अस्सलामु अलैकुम व रहमतुल्लाहि व बरकातुहु\n\nसम्माननीय ${guardianName} जी,\nजामिया हस्सान बिन साबित के उपस्थिति विभाग की ओर से सूचना:\nछात्र: ${enr.student_name || enr.student_id} (${formatText(enr.student_reg || enr.student_id)})\nकक्षा: ${selectedClass?.name_hi || selectedClass?.name}\nप्रकार: ${modeTextHi}\nसत्र तिथि: ${formatDate(sessionDate)}\nउपस्थिति स्थिति: *${statusTextHi}*\n\nजामिया हस्सान बिन साबित — शिक्षा एवं उपस्थिति विभाग।`;
    }

    const statusTextUr = status === 'present' ? 'حاضر (Present)' : status === 'absent' ? 'غیر حاضر (Absent)' : 'رخصت (Leave)';
    const modeTextUr = activeMode === 'online' ? 'آن لائن ورچوئل کلاس روم' : `حضوری کیمپس (${selectedClass?.room_number || 'Main Campus'})`;

    return `السلام علیکم ورحمۃ اللہ وبرکاتہ\n\nمحترم سرپرست (${guardianName}) صاحب!\nجامعہ حسّان بن ثابتؓ کے شعبۂ حاضری کی جانب سے مطلع کیا جاتا ہے کہ آپ کے فرزند/متعلم:\nطالب علم: ${enr.student_name_ur || enr.student_name} (${enr.student_reg || enr.student_id})\nکلاس: ${selectedClass?.name_ur || selectedClass?.name}\nنوعیت: ${modeTextUr}\nتاریخ سیشن: ${sessionDate}\nحاضری کیفیت: *${statusTextUr}*\n\nجامعہ حسّان بن ثابتؓ، شعبۂ تعلیمات و حاضری۔`;
  };

  // Trigger WhatsApp dispatch (opens WhatsApp Web with prefilled message)
  const handleSendWhatsAppNotification = (enr: typeof enrolledStudents[0]) => {
    const status = roster[enr.student_id] || 'present';
    const guardian = INITIAL_GUARDIANS.find(g => g.student_id === enr.student_id);
    const phone = guardian?.guardian_phone?.trim() || '';
    if (!phone) {
      setSimulatedSendStatus(
        pickText(
          'No guardian contact number is registered for this student yet.',
          'इस छात्र के लिए अभी तक कोई अभिभावक संपर्क नंबर पंजीकृत नहीं है।',
          'اس طالب علم کے سرپرست کا رابطہ نمبر ابھی درج نہیں ہے۔'
        )
      );
      setTimeout(() => setSimulatedSendStatus(null), 5000);
      return;
    }
    const cleanPhone = phone.replace(/[^0-9]/g, '');
    const message = generateWhatsAppMessage(enr, status);
    const encoded = encodeURIComponent(message);
    const url = `https://wa.me/${cleanPhone}?text=${encoded}`;

    // Add to notification log as prefilled browser launch
    const newLogItem: AttendanceNotification = {
      id: `notif-${Date.now()}`,
      attendance_id: `att-${Date.now()}`,
      class_id: selectedClass?.id || '',
      class_name: selectedClass?.name,
      student_id: enr.student_id,
      student_name: enr.student_name || enr.student_id,
      class_mode: activeMode,
      session_date: sessionDate,
      status: status === 'absent' ? 'absent' : 'present',
      recipient_phone: phone,
      delivery_status: 'simulated',
      message_body: message,
      sent_at: new Date().toISOString(),
      is_correction: false
    };

    setNotificationsLog(prev => [newLogItem, ...prev]);
    supabaseDataService.recordDispatchedNotification(newLogItem);

    setWhatsappLaunchUrl(url);
    setSimulatedSendStatus(
      pickText(
        'WhatsApp message prepared for parent dispatch. Open WhatsApp below if not launched automatically.',
        'अभिभावक के लिए व्हाट्सएप संदेश तैयार है। यदि स्वतः न खुले तो नीचे दिए लिंक पर क्लिक करें।',
        'سرپرست کے لیے واٹس ایپ پیغام تیار ہے۔ اگر خودکار طور پر نہ کھلے تو نیچے دیے گئے لنک پر کلک فرمائیں۔'
      )
    );
    setTimeout(() => {
      setSimulatedSendStatus(null);
      setWhatsappLaunchUrl(null);
    }, 6000);

    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.target = '_blank';
    anchor.rel = 'noopener noreferrer';
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
  };

  // Role permissions checks:
  const isTeacher = role === 'teacher' || role === 'alima';
  const isPresident = role === 'president';
  const isNazimTaleemaat = role === 'nazim_e_taleemaat';
  const isParentOrStudent = role === 'parent' || role === 'student';

  const isAssignedTeacher = isTeacher && selectedClass && (
    selectedClass.teacher_id === profile?.id ||
    (profile?.full_name && selectedClass.teacher_name_ur && profile.full_name.includes(selectedClass.teacher_name_ur)) ||
    (profile?.full_name && selectedClass.teacher_name && profile.full_name.includes(selectedClass.teacher_name)) ||
    (selectedClass.teacher_id === 'tch-001' && (profile?.id?.includes('teacher') || profile?.email?.includes('saeed')))
  );

  const canSaveCurrentClass = isPresident || isNazimTaleemaat || isAssignedTeacher;

  // Save Attendance to Backend (Supabase or Persistent Local Storage)
  const handleSaveAttendance = async () => {
    setDatabaseErrorMessage(null);
    setSaveSuccessMessage(null);

    if (!isAuthenticated) {
      onOpenAuth();
      return;
    }

    if (isParentOrStudent) {
      setDatabaseErrorMessage(
        pickText(
          'Security restriction [42501]: Student or parent accounts are not authorized to submit academic attendance.',
          'सुरक्षा प्रतिबंध [42501]: छात्र या अभिभावक खातों को शैक्षणिक उपस्थिति दर्ज करने की अनुमति नहीं है।',
          'سیکیورٹی پابندی [42501]: طالب علم یا سرپرست کو ادارہ جاتی حاضری درج کرنے یا ترمیم کرنے کی اجازت نہیں ہے۔'
        )
      );
      return;
    }

    if (isTeacher && !isAssignedTeacher) {
      setDatabaseErrorMessage(
        pickText(
          `Authorization restriction [42501]: Only the assigned instructor (${selectedClass?.teacher_name}) or President can record attendance for this class.`,
          `अधिकार प्रतिबंध [42501]: इस कक्षा के लिए केवल नियुक्त शिक्षक (${selectedClass?.teacher_name}) या अध्यक्ष ही उपस्थिति दर्ज कर सकते हैं।`,
          `سیکیورٹی تنبیہ [42501]: آپ اس کلاس (${selectedClass?.name_ur || selectedClass?.name}) کے تفویض کردہ استاذ نہیں ہیں۔ صرف متعلقہ استاذ (${selectedClass?.teacher_name_ur || selectedClass?.teacher_name}) یا صدرِ جامعہ ہی حاضری محفوظ کر سکتے ہیں۔`
        )
      );
      return;
    }

    if (enrolledStudents.length === 0) {
      setDatabaseErrorMessage(
        pickText(
          'No enrolled students found in this class to record attendance for.',
          'उपस्थिति दर्ज करने के लिए इस कक्षा में कोई नामांकित छात्र नहीं मिला।',
          'اس کلاس میں کوئی طالب علم داخل نہیں ہے۔ برائے مہربانی پہلے کلاس انرولمنٹ چیک فرمائیں۔'
        )
      );
      return;
    }

    setIsSavingAttendance(true);

    const payload: AttendanceRecord[] = enrolledStudents.map(st => {
      const stStatus = roster[st.student_id] || 'present';
      return {
        id: `att-${selectedClassId}-${st.student_id}-${sessionDate}`,
        class_id: selectedClassId,
        student_id: st.student_id,
        student_name: st.student_name || st.student_id,
        date: sessionDate,
        attendance_date: sessionDate,
        status: stStatus === 'leave' ? 'excused' : (stStatus as any),
        mode: activeMode,
        recorded_by: profile?.id,
        marked_by: profile?.id
      };
    });

    try {
      const res = await supabaseDataService.markAttendance(payload, selectedClass, {
        role: profile?.role,
        teacherId: profile?.id,
        fullName: profile?.full_name
      });

      if (res.success) {
        setRecordsSource(res.isDemo ? 'demo_memory' : 'live_db');
        const warningSuffix = res.holidayWarning ? ` (${res.holidayWarning})` : '';
        const countStr = formatNumber(res.count || payload.length);
        const dateStr = formatDate(sessionDate);
        setSaveSuccessMessage(
          res.isDemo
            ? pickText(
                `Demo local storage: ${countStr} enrolled student records persisted to browser storage.${warningSuffix}`,
                `डेमो स्थानीय संग्रहण: ${countStr} नामांकित छात्रों के रिकॉर्ड ब्राउज़र में सहेजे गए।${warningSuffix}`,
                `ڈیمو براؤزر میموری: ${countStr} باضابطہ داخل طلبہ کی حاضری محفوظ ہو گئی اور ریفریش کے بعد بھی برقرار رہے گی۔${warningSuffix}`
              )
            : pickText(
                `Attendance successfully persisted to Supabase database for ${dateStr} (${countStr} records).${warningSuffix}`,
                `तिथि ${dateStr} की उपस्थिति सफलतापूर्वक डेटाबेस में सहेजी गई (${countStr} रिकॉर्ड)।${warningSuffix}`,
                `الحمد للہ! Supabase ڈیٹا بیس میں تاریخ ${dateStr} کی حاضری باضابطہ محفوظ ہو گئی۔ (${countStr} ریکارڈز)${warningSuffix}`
              )
        );
        setTimeout(() => setSaveSuccessMessage(null), 6000);
      } else {
        // Strict Integrity: NEVER display a success message when backend write fails!
        setDatabaseErrorMessage(res.error || pickText('Database write rejected.', 'डेटाबेस लेखन अस्वीकृत।', 'ڈیٹا بیس اندراج مسترد کر دیا گیا۔'));
      }
    } catch (err: any) {
      setDatabaseErrorMessage(
        pickText(
          `Network exception: ${err?.message || 'Could not communicate with database'}`,
          `नेटवर्क त्रुटि: ${err?.message || 'डेटाबेस से संपर्क नहीं हो सका'}`,
          `نیٹ ورک خرابی: ${err?.message || 'ڈیٹا بیس سے رابطہ نہ ہو سکا'}`
        )
      );
    } finally {
      setIsSavingAttendance(false);
    }
  };

  // Submit audited correction
  const handleOpenCorrection = (record: AttendanceRecord) => {
    setCorrectionTarget(record);
    const initialStatus = record.status === 'absent' ? 'absent' : record.status === 'excused' ? 'excused' : 'present';
    setCorrectionNewStatus(initialStatus);
    setCorrectionReason('');
    setCorrectionMessage(null);
  };

  const handleExecuteCorrection = async () => {
    if (!correctionTarget) return;
    if (!correctionReason.trim() || correctionReason.trim().length < 5) {
      setCorrectionMessage({
        type: 'error',
        text: pickText(
          'Please provide a valid correction reason (at least 5 characters).',
          'कृपया कम से कम 5 अक्षरों का मान्य सुधार कारण लिखें।',
          'برائے مہربانی تصحیح کی مستند وجہ کم از کم ۵ حروف میں تحریر فرمائیں۔'
        )
      });
      return;
    }

    setIsSubmittingCorrection(true);
    setCorrectionMessage(null);

    try {
      const targetCls = classesList.find(c => c.id === correctionTarget.class_id);
      const res = await supabaseDataService.correctAttendanceRecord(
        correctionTarget.id,
        correctionNewStatus,
        correctionReason.trim(),
        profile?.full_name,
        targetCls,
        {
          role: profile?.role,
          teacherId: profile?.id,
          fullName: profile?.full_name
        }
      );

      if (res.success) {
        setCorrectionMessage({
          type: 'success',
          text: pickText(
            'Attendance record successfully corrected with full audit trail.',
            'पूर्ण ऑडिट ट्रेल के साथ उपस्थिति रिकॉर्ड सफलतापूर्वक सुधारा गया।',
            'حاضری ریکارڈ میں باضابطہ تصحیح اور آڈٹ ٹریل درج ہو گئی۔'
          )
        });
        setTimeout(() => {
          setCorrectionTarget(null);
          refreshHistory();
        }, 1500);
      } else {
        setCorrectionMessage({
          type: 'error',
          text: res.error || pickText('Correction rejected by institutional policy.', 'संस्थागत नीति द्वारा सुधार अस्वीकृत।', 'ادارہ جاتی پالیسی کے تحت تصحیح مسترد کر دی گئی۔')
        });
      }
    } catch (err: any) {
      setCorrectionMessage({
        type: 'error',
        text: err?.message || pickText('Network error during correction submission.', 'सुधार भेजते समय नेटवर्क त्रुटि।', 'تصحیح جمع کراتے وقت نیٹ ورک کی خرابی۔')
      });
    } finally {
      setIsSubmittingCorrection(false);
    }
  };

  const presentCount = Object.values(roster).filter(s => s === 'present').length;
  const absentCount = Object.values(roster).filter(s => s === 'absent').length;
  const leaveCount = Object.values(roster).filter(s => s === 'leave').length;

  return (
    <div dir={direction} className={`max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8 animate-in fade-in duration-300 ${fontClass}`}>
      {(readError || rosterError) && (
        <div className={`p-4 bg-amber-50 border border-amber-300 text-amber-950 rounded-2xl text-xs sm:text-sm flex flex-wrap items-center justify-between gap-3 shadow-xs ${fontClass}`} role="alert">
          <div className="flex items-center gap-2.5">
            <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0" />
            <div>
              <div className="font-bold">{pickText('Attendance data could not be loaded', 'उपस्थिति डेटा लोड नहीं हो सका', 'حاضری ڈیٹا لوڈ نہیں ہو سکا')}</div>
              <div className="text-[11px] opacity-80 break-words">{readError || rosterError}</div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => { fetchClasses(); setRosterRetryKey(k => k + 1); }}
            disabled={classesLoading || isLoadingRoster}
            className="px-4 py-2 rounded-xl bg-amber-600 text-white font-bold text-xs hover:bg-amber-700 disabled:opacity-60"
          >
            {classesLoading || isLoadingRoster ? pickText('Retrying...', 'पुनः प्रयास...', 'دوبارہ کوشش...') : pickText('Retry', 'पुनः प्रयास करें', 'دوبارہ کوشش کریں')}
          </button>
        </div>
      )}

      {/* Banner */}
      <div className={`p-8 sm:p-10 rounded-3xl text-white shadow-xl border-b-4 ${
        activeMode === 'online'
          ? 'bg-gradient-to-r from-teal-950 via-emerald-950 to-teal-900 border-teal-400'
          : 'bg-gradient-to-r from-amber-950 via-stone-900 to-amber-900 border-amber-400'
      }`}>
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <div className={`inline-flex items-center gap-2 px-3.5 py-1 rounded-full text-xs font-bold ${
              activeMode === 'online'
                ? 'bg-teal-800/80 text-teal-200 border border-teal-600/40'
                : 'bg-amber-800/80 text-amber-200 border border-amber-600/40'
            }`}>
              <CheckSquare className="w-3.5 h-3.5" />
              <span>
                {activeMode === 'online'
                  ? pickText('Online Attendance & Verification', 'ऑनलाइन उपस्थिति एवं सत्यापन', 'نظامِ حاضری: آن لائن ورچوئل کلاسز')
                  : pickText('Offline Campus Attendance & Verification', 'ऑफ़लाइन कैंपस उपस्थिति एवं सत्यापन', 'نظامِ حاضری: حضوری کیمپس کلاسز')}
              </span>
            </div>

            <h1 className={`text-3xl sm:text-4xl font-bold ${fontClass} leading-tight`}>
              {activeMode === 'online'
                ? pickText('Online Attendance & WhatsApp Parent Alerts', 'ऑनलाइन उपस्थिति और व्हाट्सएप अभिभावक सूचना', 'آن لائن باضابطہ حاضری و واٹس ایپ نوٹیفکیشن')
                : pickText('Offline Attendance & WhatsApp Parent Alerts', 'ऑफ़लाइन उपस्थिति और व्हाट्सएप अभिभावक सूचना', 'حضوری باضابطہ حاضری و واٹس ایپ نوٹیفکیشن')}
            </h1>

            <p className={`text-sm sm:text-base text-slate-200 leading-relaxed ${fontClass}`}>
              {pickText(
                'Attendance is strictly restricted to actually enrolled students per class. Online and Offline sessions operate with dedicated session IDs, ensuring complete data isolation.',
                'उपस्थिति केवल प्रत्येक कक्षा में वास्तविक रूप से नामांकित छात्रों तक सीमित है। ऑनलाइन और ऑफ़लाइन सत्र अलग-अलग सत्र आईडी के साथ संचालित होते हैं।',
                'کلاس کی بنیاد پر باضابطہ داخل طلبہ کی حاضری محفوظ کی جاتی ہے۔ آن لائن اور حضوری سیشنز اپنے الگ الگ سیشن شناختی کوڈ کے ساتھ محفوظ رہتے ہیں اور ایک دوسرے کے ریکارڈ میں کوئی مداخلت نہیں ہوتی۔'
              )}
            </p>
          </div>

          {/* Mode Switcher */}
          <div className="bg-black/30 backdrop-blur-md p-1.5 rounded-2xl flex items-center border border-white/10 shrink-0">
            <button
              onClick={() => handleModeSwitch('online')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer ${
                activeMode === 'online'
                  ? 'bg-teal-600 text-white shadow-md'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Video className="w-4 h-4" />
              <span>{pickText('Online Sessions', 'ऑनलाइन सत्र', 'آن لائن سیشنز')}</span>
            </button>
            <button
              onClick={() => handleModeSwitch('offline')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer ${
                activeMode === 'offline'
                  ? 'bg-amber-600 text-white shadow-md'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <MapPin className="w-4 h-4" />
              <span>{pickText('Offline Campus', 'ऑफ़लाइन कैंपस', 'حضوری کیمپس')}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Tabs: Session Register vs Daily History */}
      <div className="flex border-b border-slate-200 gap-4">
        <button
          onClick={() => setActivePortalTab('register')}
          className={`pb-3 px-4 text-sm font-bold flex items-center gap-2 border-b-2 transition-all cursor-pointer ${
            activePortalTab === 'register'
              ? 'border-emerald-700 text-emerald-900'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <CheckSquare className="w-4 h-4" />
          <span className={fontClass}>
            {pickText('Record Session Attendance', 'सत्र उपस्थिति दर्ज करें', 'سیشن حاضری رجسٹر')}
          </span>
        </button>
        <button
          onClick={() => setActivePortalTab('history')}
          className={`pb-3 px-4 text-sm font-bold flex items-center gap-2 border-b-2 transition-all cursor-pointer ${
            activePortalTab === 'history'
              ? 'border-emerald-700 text-emerald-900'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <History className="w-4 h-4" />
          <span className={fontClass}>
            {pickText('Daily Attendance History & Audit', 'दैनिक उपस्थिति इतिहास और ऑडिट', 'تاریخ وار حاضری تاریخچہ و ریکارڈ جانچ')}
          </span>
        </button>
      </div>

      {/* Backend Persistence Status Banner */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-4 bg-white rounded-2xl border border-slate-200 shadow-sm text-xs">
        <div className="flex items-center gap-3">
          <div className={`w-3 h-3 rounded-full animate-pulse ${
            isDemoMode ? 'bg-amber-500' : 'bg-emerald-500'
          }`} />
          <div>
            <span className="font-bold text-slate-800">
              {isDemoMode
                ? pickText('DATA MODE: PERSISTENT PREVIEW (Browser Storage)', 'डेटा मोड: स्थानीय पूर्वावलोकन (ब्राउज़र संग्रहण)', 'ڈیٹا موڈ: مقامی براؤزر میموری')
                : pickText('DATA MODE: LIVE SUPABASE PERSISTENCE', 'डेटा मोड: लाइव डेटाबेस संग्रहण', 'ڈیٹا موڈ: لائیو ڈیٹا بیس')}
            </span>
            <span className="text-slate-500 block text-[11px]">
              {recordsSource === 'live_db'
                ? pickText('Records synchronized directly with attendance database table.', 'रिकॉर्ड सीधे डेटाबेस के साथ सिंक्रनाइज़ हैं।', 'ریکارڈز براہِ راست ڈیٹا بیس سے منسلک ہیں۔')
                : recordsSource === 'demo_memory'
                ? pickText('Records loaded from persistent browser preview storage.', 'रिकॉर्ड ब्राउज़र संग्रहण से लोड किए गए हैं।', 'ریکارڈز محفوظ براؤزر میموری سے لوڈ کیے گئے ہیں۔')
                : pickText('Ready to mark attendance for actually enrolled students.', 'वास्तव में नामांकित छात्रों की उपस्थिति दर्ज करने के लिए तैयार।', 'باضابطہ داخل طلبہ کی حاضری درج کرنے کے لیے تیار۔')}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {rosterSource === 'demo_registry' ? (
            <span className="px-2.5 py-1 rounded-lg bg-amber-50 border border-amber-300 text-amber-900 font-mono font-bold text-[11px]">
              {pickText('DEMO ROSTER (Enrolled Registry)', 'डेमो सूची (नामांकित रजिस्टर)', 'ڈیمو رجسٹر (داخل طلبہ)')}
            </span>
          ) : (
            <span className="px-2.5 py-1 rounded-lg bg-emerald-50 border border-emerald-300 text-emerald-900 font-mono font-bold text-[11px]">
              {pickText('LIVE ENROLLED ROSTER', 'लाइव नामांकित सूची', 'لائیو طلبہ رجسٹر')}
            </span>
          )}
          <span className="font-mono px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 font-bold">
            {pickText('DATE', 'तिथि', 'تاریخ')}: {formatDate(sessionDate)}
          </span>
        </div>
      </div>

      {/* Holiday / Scheduled Day Warning Banner */}
      {holidayNotice && (
        <div className="bg-amber-50 border border-amber-300 rounded-2xl p-4 flex items-start gap-3 shadow-sm text-amber-950">
          <AlertTriangle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
          <div className="text-xs space-y-1">
            <strong className={`font-bold block ${fontClass} text-sm`}>
              {pickText('Official Institutional Holiday Notice:', 'आधिकारिक संस्थागत अवकाश सूचना:', 'تنبیہِ تعطیل / غیر تدریسی دن:')}
            </strong>
            <p className={`${fontClass} leading-relaxed text-amber-900`}>
              {pickText(
                `Selected date (${formatDate(sessionDate)}) falls within '${holidayNotice.title}' (${holidayNotice.announcement}). Unscheduled sessions should not penalize students as unexcused absences.`,
                `चयनित तिथि (${formatDate(sessionDate)}) '${holidayNotice.title_hi || holidayNotice.title}' (${holidayNotice.announcement_hi || holidayNotice.announcement}) के अंतर्गत आती है। अनिर्धारित सत्रों में छात्रों को अनुपस्थित न मानें।`,
                `تاریخ منتخبہ (${formatDate(sessionDate)}) جامعہ حسّان بن ثابتؓ کے تعلیمی تقویم کے مطابق '${holidayNotice.title_ur}' کے تحت تعطیل ہے۔ اگر یہ کوئی خصوصی سیشن ہے تو حاضری محفوظ کی جا سکتی ہے، مگر عام سیشنز پر غیر حاضری شمار نہ فرمائیں۔`
              )}
            </p>
          </div>
        </div>
      )}

      {!isScheduledDay && (
        <div className={`bg-blue-50 border border-blue-200 rounded-2xl p-3 flex items-center gap-2 text-xs text-blue-900 ${fontClass}`}>
          <Info className="w-4 h-4 text-blue-700 shrink-0" />
          <span>
            {(() => {
              const formatDays = (langCode: 'en' | 'hi' | 'ur') => {
                const days = selectedClass?.schedule_days || [];
                if (days.length === 0) return 'N/A';
                const localized = days.map(dayId => {
                  const found = WEEKDAY_OPTIONS.find(
                    w => w.id.toLowerCase() === String(dayId).toLowerCase() || w.name_en.toLowerCase() === String(dayId).toLowerCase()
                  );
                  if (!found) return String(dayId);
                  return langCode === 'ur' ? found.name_ur : langCode === 'hi' ? found.name_hi : found.name_en;
                });
                return localized.join(langCode === 'ur' ? '، ' : ', ');
              };
              return pickText(
                `Notice: This day is outside the regular weekly schedule for this class (${formatDays('en')}).`,
                `सूचना: यह दिन इस कक्षा के नियमित साप्ताहिक कार्यक्रम (${formatDays('hi')}) से बाहर है।`,
                `وضاحت: یہ دن اس کلاس کے باقاعدہ شیڈول دنوں (${formatDays('ur')}) میں شامل نہیں ہے۔`
              );
            })()}
          </span>
        </div>
      )}

      {/* TAB 1: OPERATIONAL ATTENDANCE REGISTER */}
      {activePortalTab === 'register' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Left: Class Selection & Student Roster */}
          <div className="lg:col-span-7 bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-sm space-y-6">
            {/* Class Batch Dropdown & Date Picker Row */}
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-4">
              <div className="sm:col-span-8 space-y-2">
                <div className="flex items-center justify-between">
                  <label className={`block text-xs font-bold text-slate-800 ${fontClass}`}>
                    {activeMode === 'online'
                      ? pickText('Select Online Class Batch:', 'ऑनलाइन कक्षा बैच चुनें:', 'آن لائن بیج / کلاس منتخب کریں:')
                      : pickText('Select Offline Class Batch:', 'ऑफ़लाइन कक्षा बैच चुनें:', 'حضوری بیج / کمرۂ جماعت منتخب کریں:')}
                  </label>
                  <button
                    onClick={() => onNavigateToClasses(activeMode)}
                    className="text-xs text-emerald-800 hover:underline font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <span>{pickText('View All Classes', 'सभी कक्षाएँ देखें', 'تمام کلاسز دیکھیں')}</span>
                    <ExternalLink className="w-3 h-3" />
                  </button>
                </div>

                <select
                  value={selectedClassId}
                  onChange={e => setSelectedClassId(e.target.value)}
                  className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs sm:text-sm font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                >
                  {modeClasses.map(cls => (
                    <option key={cls.id} value={cls.id}>
                      {cls.id} — {pickText(cls.name, cls.name_hi || cls.name, cls.name_ur || cls.name)} ({formatText(cls.schedule_time)})
                    </option>
                  ))}
                </select>
              </div>

              {/* Session Date Picker */}
              <div className="sm:col-span-4 space-y-2">
                <label className={`block text-xs font-bold text-slate-800 ${fontClass}`}>
                  {pickText('Session Date:', 'सत्र तिथि:', 'سیشن تاریخ منتخب کریں:')}
                </label>
                <div className="relative">
                  <input
                    type="date"
                    value={sessionDate}
                    onChange={e => setSessionDate(e.target.value)}
                    className="w-full p-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-mono font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  />
                </div>
              </div>
            </div>

            {/* Selected Class Details Pill */}
            {selectedClass && (
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div>
                  <span className={`font-bold text-slate-900 ${fontClass} block text-sm`}>
                    {pickText(selectedClass.name, selectedClass.name_hi || selectedClass.name, selectedClass.name_ur || selectedClass.name)}
                  </span>
                  <span className={`text-slate-500 ${fontClass}`}>
                    {pickText('Instructor', 'शिक्षक', 'استاذِ محترم')}: {pickText(selectedClass.teacher_name || '', selectedClass.teacher_name || '', selectedClass.teacher_name_ur || selectedClass.teacher_name || '')}
                  </span>
                </div>
                <div className="text-end">
                  <span className="font-mono text-slate-700 block">{formatText(selectedClass.schedule_time)}</span>
                  <span className={`text-emerald-800 ${fontClass} font-medium`}>
                    {activeMode === 'online'
                      ? pickText('Google Meet Live', 'गूगल मीट लाइव', 'گوگل میٹ لائیو')
                      : (selectedClass.room_number || pickText('Main Campus', 'मुख्य कैंपस', 'مرکزی کیمپس'))}
                  </span>
                </div>
              </div>
            )}

            {/* Metrics Summary */}
            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200">
                <span className="text-xs text-emerald-800 font-semibold block">{pickText('Present', 'उपस्थित', 'حاضر')}</span>
                <strong className={`text-lg font-bold text-emerald-950 ${language === 'en' ? 'font-mono' : fontClass}`}>
                  {formatNumber(presentCount)}
                </strong>
              </div>
              <div className="p-3 rounded-xl bg-red-50 border border-red-200">
                <span className="text-xs text-red-800 font-semibold block">{pickText('Absent', 'अनुपस्थित', 'غیر حاضر')}</span>
                <strong className={`text-lg font-bold text-red-950 ${language === 'en' ? 'font-mono' : fontClass}`}>
                  {formatNumber(absentCount)}
                </strong>
              </div>
              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200">
                <span className="text-xs text-amber-800 font-semibold block">{pickText('Leave', 'अवकाश', 'رخصت')}</span>
                <strong className={`text-lg font-bold text-amber-950 ${language === 'en' ? 'font-mono' : fontClass}`}>
                  {formatNumber(leaveCount)}
                </strong>
              </div>
            </div>

            {/* Feedback Messages */}
            {saveSuccessMessage && (
              <div className="p-3.5 rounded-xl bg-emerald-100 border border-emerald-300 text-emerald-900 text-xs font-bold flex items-center gap-2">
                <CheckCircle className="w-4 h-4 text-emerald-700 shrink-0" />
                <span>{saveSuccessMessage}</span>
              </div>
            )}

            {databaseErrorMessage && (
              <div className="p-3.5 rounded-xl bg-red-50 border border-red-300 text-red-900 text-xs font-medium space-y-1">
                <div className="flex items-center gap-2 font-bold text-red-950">
                  <AlertCircle className="w-4 h-4 text-red-700 shrink-0" />
                  <span>{pickText('Security Notice / Error:', 'सुरक्षा सूचना / त्रुटि:', 'انتباہ / سیکیورٹی ایرر:')}</span>
                </div>
                <p className="font-mono text-[11px] bg-white/70 p-2 rounded border border-red-200">
                  {databaseErrorMessage}
                </p>
              </div>
            )}

            {simulatedSendStatus && (
              <div className="p-3 rounded-xl bg-teal-50 border border-teal-300 text-teal-900 text-xs font-bold flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <CheckCircle className="w-4 h-4 text-teal-700 shrink-0" />
                  <span>{simulatedSendStatus}</span>
                </div>
                {whatsappLaunchUrl && (
                  <a
                    href={whatsappLaunchUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3 py-1 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-[11px] font-bold"
                  >
                    {pickText('Open WhatsApp', 'व्हाट्सएप खोलें', 'واٹس ایپ کھولیں')}
                  </a>
                )}
              </div>
            )}

            {/* Dynamic Enrolled Students Roster Table */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className={`font-bold text-sm text-slate-800 ${fontClass} flex items-center gap-1.5`}>
                  <Users className="w-4 h-4 text-emerald-700" />
                  <span>
                    {pickText(
                      `Enrolled Students in Selected Class (${formatNumber(enrolledStudents.length)} enrolled)`,
                      `चयनित कक्षा में नामांकित छात्र (${formatNumber(enrolledStudents.length)} छात्र)`,
                      `داخل طلبہ کی باضابطہ فہرست (${formatNumber(enrolledStudents.length)} طلبہ)`
                    )}
                  </span>
                </h3>
                <span className={`text-xs text-slate-400 ${fontClass}`}>
                  {pickText('(Click status badge to toggle)', '(स्थिति बदलने के लिए क्लिक करें)', '(اسٹیٹس پر کلک کر کے تبدیل کریں)')}
                </span>
              </div>

              {isLoadingRoster ? (
                <div className="p-8 text-center text-slate-500 space-y-2">
                  <RefreshCw className="w-5 h-5 animate-spin mx-auto text-emerald-700" />
                  <p className={`text-xs ${fontClass}`}>
                    {pickText('Loading enrolled students...', 'नामांकित छात्र लोड हो रहे हैं...', 'داخل طلبہ کی فہرست لوڈ ہو رہی ہے...')}
                  </p>
                </div>
              ) : enrolledStudents.length === 0 ? (
                <div className="p-8 text-center bg-slate-50 border border-dashed border-slate-200 rounded-2xl text-slate-500 space-y-2">
                  <User className="w-6 h-6 mx-auto text-slate-400" />
                  <p className={`text-xs ${fontClass} font-bold`}>
                    {pickText('No enrolled students found for this class batch.', 'इस कक्षा बैच के लिए कोई नामांकित छात्र नहीं मिला।', 'اس کلاس کے لیے کوئی طالب علم داخل نہیں ہے۔')}
                  </p>
                  <p className="text-[11px] text-slate-400">
                    {pickText('Enroll students into this class to manage attendance.', 'उपस्थिति प्रबंधित करने के लिए इस कक्षा में छात्रों को नामांकित करें।', 'کلاس انرولمنٹ رجسٹر میں طالب علم تفویض فرمائیں۔')}
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-slate-100 border border-slate-200 rounded-2xl overflow-hidden">
                  {enrolledStudents.map(st => {
                    const currentStatus = roster[st.student_id] || 'present';
                    const guardian = INITIAL_GUARDIANS.find(g => g.student_id === st.student_id);

                    return (
                      <div key={st.student_id} className="p-3.5 bg-white hover:bg-slate-50 flex items-center justify-between gap-3 text-xs sm:text-sm">
                        <div className="space-y-0.5">
                          <span className={`font-bold text-slate-900 ${fontClass} block`}>
                            {pickText(st.student_name || st.student_id, st.student_name || st.student_id, st.student_name_ur || st.student_name || st.student_id)}
                          </span>
                          <span className="text-[11px] text-slate-500 font-mono block">
                            {pickText('REG', 'पंजी.', 'رجسٹریشن')}: <strong className="text-slate-700">{formatText(st.student_reg || st.student?.student_registration_no || st.student_id)}</strong>
                            {st.father_name && ` | ${pickText('Father', 'पिता', 'ولدیت')}: ${pickText(st.father_name, st.father_name, st.father_name_ur || st.father_name)}`}
                          </span>
                          {guardian && (
                            <span className="text-[10px] text-slate-400 font-mono block">
                              {pickText('Guardian', 'अभिभावक', 'سرپرست')}: {guardian.guardian_name}{guardian.guardian_phone?.trim() ? ` (${formatText(guardian.guardian_phone)})` : ''}
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-2">
                          {/* Status Toggle Button */}
                          <button
                            onClick={() => handleToggleStatus(st.student_id)}
                            className={`px-3 py-1.5 rounded-lg text-xs font-bold capitalize transition-colors cursor-pointer ${
                              currentStatus === 'present'
                                ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                                : currentStatus === 'absent'
                                ? 'bg-red-100 text-red-800 border border-red-300'
                                : 'bg-amber-100 text-amber-800 border border-amber-300'
                            }`}
                            title={pickText('Click to toggle: Present -> Absent -> Leave', 'स्थिति बदलने के लिए क्लिक करें', 'حالت تبدیل کرنے کے لیے کلک کریں')}
                          >
                            {currentStatus === 'present'
                              ? pickText('Present', 'उपस्थित', 'حاضر')
                              : currentStatus === 'absent'
                              ? pickText('Absent', 'अनुपस्थित', 'غیر حاضر')
                              : pickText('Leave', 'अवकाश', 'رخصت')}
                          </button>

                          {/* Instant WhatsApp Sender */}
                          <button
                            onClick={() => handleSendWhatsAppNotification(st)}
                            className="px-2.5 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold flex items-center gap-1 shadow-sm transition-colors cursor-pointer"
                            title={pickText('Open WhatsApp Web with prefilled notification', 'पूर्व-भरे संदेश के साथ व्हाट्सएप खोलें', 'تیار پیغام کے ساتھ واٹس ایپ کھولیں')}
                          >
                            <MessageSquare className="w-3.5 h-3.5" />
                            <span className="hidden sm:inline">{pickText('WhatsApp', 'व्हाट्सएप', 'واٹس ایپ')}</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Action Bar: Real Database Save Button */}
            <div className="pt-2">
              <button
                onClick={handleSaveAttendance}
                disabled={isSavingAttendance || enrolledStudents.length === 0}
                className="w-full py-3.5 rounded-2xl bg-emerald-850 hover:bg-emerald-900 text-white text-xs sm:text-sm font-bold shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                {isSavingAttendance ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin text-gold-400" />
                    <span>{pickText('Persisting to Database...', 'डेटाबेस में सहेजा जा रहा है...', 'ڈیٹا بیس میں محفوظ کیا جا رہا ہے...')}</span>
                  </>
                ) : (
                  <>
                    <Save className="w-4 h-4 text-gold-400" />
                    <span>
                      {pickText('Save Attendance to Database', 'उपस्थिति डेटाबेस में सहेजें', 'حاضری رجسٹر کو ڈیٹا بیس میں محفوظ کریں')}
                    </span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Right: Live WhatsApp Notification Feed & Transparency */}
          <div className="lg:col-span-5 bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-sm space-y-6">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <MessageSquare className="w-5 h-5 text-teal-600" />
                <h3 className={`font-bold text-sm text-slate-900 ${fontClass}`}>
                  {pickText('Parent Notification Feed', 'अभिभावक सूचना फ़ीड', 'والدین کو بھیجے گئے واٹس ایپ پیغامات')}
                </h3>
              </div>
              <span className="text-xs font-mono font-bold bg-amber-50 text-amber-900 px-2.5 py-0.5 rounded-full border border-amber-300">
                {formatNumber(notificationsLog.length)} {pickText('LOGGED', 'दर्ज', 'ریکارڈ')}
              </span>
            </div>

            {/* Delivery Mechanism Transparency Box */}
            <div className={`p-3 bg-blue-50 border border-blue-200 rounded-2xl text-[11px] text-blue-900 ${fontClass} leading-relaxed space-y-1`}>
              <strong className="block font-bold">
                {pickText(
                  'Delivery Note (Prefilled WhatsApp vs Automated API):',
                  'प्रेषण विवरण (पूर्व-भरा व्हाट्सएप बनाम स्वचालित API):',
                  'وضاحتِ ترسیل (Prefilled WhatsApp vs Automated Delivery):'
                )}
              </strong>
              <p>
                {pickText(
                  'Clicking WhatsApp opens official WhatsApp Web/App with a prefilled message. Click "Send" inside WhatsApp to deliver.',
                  'व्हाट्सएप बटन दबाने पर पहले से भरे संदेश के साथ आधिकारिक व्हाट्सएप खुलता है। भेजने के लिए "Send" दबाना आवश्यक है।',
                  'واٹس ایپ بٹن دبانے سے براؤزر میں متن کے ساتھ آفیشل واٹس ایپ چیٹ کھلتی ہے۔ پیغام کی حتمی ترسیل کے لیے صارف کو خود "Send" بٹن دبانا ہوتا ہے؛ یہ سرور سائیڈ خودکار API ترسیل نہیں ہے۔'
                )}
              </p>
            </div>

            {/* Sample Message Preview Card */}
            <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-2">
              <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5 text-gold-500" />
                {pickText('Automated Template Preview', 'स्वचालित संदेश पूर्वावलोकन', 'نمونۂ واٹس ایپ پیغام')}
              </span>
              <div className={`bg-white p-3 rounded-xl border border-slate-200 text-xs ${fontClass} text-slate-800 whitespace-pre-line leading-relaxed shadow-inner`}>
                {language === 'en'
                  ? `Assalamu Alaikum Wa Rahmatullahi Wa Barakatuh\nRespected Parent,\nAttendance alert from Jamia Hassan Bin Sabit:\nStudent: Muhammad Usman Ali (JHBS-2026-8801)\nClass: ${selectedClass?.name}\nStatus: PRESENT\nSession Date: ${sessionDate}\nDepartment of Academics, Jamia Hassan Bin Sabit.`
                  : language === 'hi'
                  ? `अस्सलामु अलैकुम व रहमतुल्लाहि व बरकातुहु\nसम्माननीय अभिभावक जी,\nजामिया हस्सान बिन साबित की उपस्थिति सूचना:\nछात्र: मुहम्मद उस्मान अली (${formatText('JHBS-2026-8801')})\nकक्षा: ${selectedClass?.name_hi || selectedClass?.name}\nस्थिति: उपस्थित (PRESENT)\nसत्र तिथि: ${formatDate(sessionDate)}\nशिक्षा विभाग, जामिया हस्सान बिन साबित।`
                  : `السلام علیکم ورحمۃ اللہ وبرکاتہ\nمحترم سرپرست صاحب!\nجامعہ حسّان بن ثابتؓ کے شعبۂ حاضری کی جانب سے مطلع کیا جاتا ہے کہ آپ کے فرزند:\nطالب علم: محمد عثمان علی (JHBS-2026-8801)\nکلاس: ${selectedClass?.name_ur || selectedClass?.name}\nکیفیت: حاضر (PRESENT)\nتاریخ سیشن: ${sessionDate}\nشعبۂ تعلیمات جامعہ حسّان بن ثابتؓ۔`}
              </div>
            </div>

            {/* Feed List */}
            <div className="space-y-3 max-h-[480px] overflow-y-auto pe-1">
              {notificationsLog.map(notif => (
                <div
                  key={notif.id}
                  className="p-3.5 rounded-2xl border border-slate-200 bg-slate-50/80 space-y-2 text-xs"
                >
                  <div className="flex items-center justify-between">
                    <span className={`font-bold text-slate-800 ${fontClass}`}>{notif.student_name}</span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-amber-100 text-amber-900 border border-amber-300">
                      {pickText('PREFILLED (BROWSER LAUNCHED)', 'पूर्व-भरा संदेश (ब्राउज़र खुला)', 'پیشگی تیار شدہ')}
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-[11px] text-slate-500">
                    <span className={fontClass}>
                      {pickText('Mode', 'प्रकार', 'نوعیت')}: {notif.class_mode === 'online' ? pickText('Online', 'ऑनलाइन', 'آن لائن') : pickText('Offline', 'ऑफ़लाइन', 'حضوری')}
                    </span>
                    <span className="font-mono">{notif.recipient_phone?.trim() ? formatText(notif.recipient_phone) : '—'}</span>
                  </div>

                  <div className={`text-[11px] text-slate-600 bg-white p-2 rounded-lg border border-slate-200/80 ${fontClass} line-clamp-2`}>
                    {notif.message_body}
                  </div>

                  <div className="flex items-center justify-between text-[10px] text-slate-400 font-mono">
                    <span>{pickText('Class', 'कक्षा', 'کلاس')}: {notif.class_id}</span>
                    <span>{new Date(notif.sent_at).toLocaleTimeString()}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: DAILY ATTENDANCE HISTORY & AUDIT TRAIL */}
      {activePortalTab === 'history' && (
        <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-sm space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
            <div>
              <h2 className={`text-xl font-bold ${fontClass} text-slate-900 flex items-center gap-2`}>
                <History className="w-5 h-5 text-emerald-700" />
                <span>{pickText('Daily Attendance History & Audit Trail', 'दैनिक उपस्थिति इतिहास और ऑडिट ट्रेल', 'تاریخ وار حاضری تاریخچہ و ریکارڈ جانچ')}</span>
              </h2>
              <p className={`text-xs text-slate-500 ${fontClass} mt-0.5`}>
                {pickText(
                  'Filter and inspect past attendance sessions with tamper-evident audit trails.',
                  'पिछले उपस्थिति सत्रों और सत्यापित ऑडिट ट्रेल को फ़िल्टर करें और देखें।',
                  'تمام سیشنز کے سابقہ حاضری ریکارڈز کا مستند جائزہ اور آڈٹ ٹریل مع تصحیح ریکارڈ'
                )}
              </p>
            </div>
            <button
              onClick={refreshHistory}
              className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer self-start sm:self-auto"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoadingHistory ? 'animate-spin' : ''}`} />
              <span>{pickText('Refresh History', 'इतिहास ताज़ा करें', 'تازہ کریں')}</span>
            </button>
          </div>

          {/* Filter Bar */}
          <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-3 text-xs">
            {/* Class filter */}
            <div className="space-y-1">
              <label className={`font-bold text-slate-700 ${fontClass}`}>{pickText('Filter Class:', 'कक्षा फ़िल्टर:', 'کلاس منتخب کریں:')}</label>
              <select
                value={historyFilters.classId}
                onChange={e => setHistoryFilters(prev => ({ ...prev, classId: e.target.value }))}
                className="w-full p-2 bg-white border border-slate-300 rounded-xl font-medium text-slate-800"
              >
                <option value="all">{pickText('All Classes', 'सभी कक्षाएँ', 'تمام کلاسز')}</option>
                {classesList.map(cls => (
                  <option key={cls.id} value={cls.id}>
                    {cls.id} — {pickText(cls.name, cls.name_hi || cls.name, cls.name_ur || cls.name)}
                  </option>
                ))}
              </select>
            </div>

            {/* Mode filter */}
            <div className="space-y-1">
              <label className={`font-bold text-slate-700 ${fontClass}`}>{pickText('Session Mode:', 'सत्र प्रकार:', 'نوعیت سیشن:')}</label>
              <select
                value={historyFilters.mode}
                onChange={e => setHistoryFilters(prev => ({ ...prev, mode: e.target.value }))}
                className="w-full p-2 bg-white border border-slate-300 rounded-xl font-medium text-slate-800"
              >
                <option value="all">{pickText('All Modes', 'सभी प्रकार', 'تمام سیشنز')}</option>
                <option value="online">{pickText('Online', 'ऑनलाइन', 'آن لائن ورچوئل')}</option>
                <option value="offline">{pickText('Offline', 'ऑफ़लाइन', 'حضوری کیمپس')}</option>
              </select>
            </div>

            {/* Date filter */}
            <div className="space-y-1">
              <label className={`font-bold text-slate-700 ${fontClass}`}>{pickText('Specific Date:', 'विशेष तिथि:', 'مخصوص تاریخ:')}</label>
              <input
                type="date"
                value={historyFilters.date}
                onChange={e => setHistoryFilters(prev => ({ ...prev, date: e.target.value }))}
                className="w-full p-2 bg-white border border-slate-300 rounded-xl font-mono text-slate-800"
              />
            </div>

            {/* Status filter */}
            <div className="space-y-1">
              <label className={`font-bold text-slate-700 ${fontClass}`}>{pickText('Status:', 'स्थिति:', 'کیفیتِ حاضری:')}</label>
              <select
                value={historyFilters.status}
                onChange={e => setHistoryFilters(prev => ({ ...prev, status: e.target.value }))}
                className="w-full p-2 bg-white border border-slate-300 rounded-xl font-medium text-slate-800"
              >
                <option value="all">{pickText('All Statuses', 'सभी स्थितियाँ', 'تمام کیفیات')}</option>
                <option value="present">{pickText('Present', 'उपस्थित', 'حاضر')}</option>
                <option value="absent">{pickText('Absent', 'अनुपस्थित', 'غیر حاضر')}</option>
                <option value="excused">{pickText('Approved Leave', 'स्वीकृत अवकाश', 'رخصت')}</option>
              </select>
            </div>

            {/* Search */}
            <div className="space-y-1">
              <label className={`font-bold text-slate-700 ${fontClass}`}>{pickText('Search Student ID:', 'छात्र आईडी खोजें:', 'تلاش (طالب علم ID):')}</label>
              <input
                type="text"
                placeholder={pickText('e.g. std-001', 'जैसे: std-001', 'e.g. std-001')}
                value={historyFilters.search}
                onChange={e => setHistoryFilters(prev => ({ ...prev, search: e.target.value }))}
                className="w-full p-2 bg-white border border-slate-300 rounded-xl font-mono text-slate-800"
              />
            </div>
          </div>

          {/* History Records Table */}
          {isLoadingHistory ? (
            <div className="p-12 text-center text-slate-500 space-y-2">
              <RefreshCw className="w-6 h-6 animate-spin mx-auto text-emerald-700" />
              <p className={`text-xs ${fontClass}`}>
                {pickText('Loading attendance history...', 'उपस्थिति इतिहास लोड हो रहा है...', 'سابقہ حاضری ریکارڈز لوڈ ہو رہے ہیں...')}
              </p>
            </div>
          ) : historyRecords.length === 0 ? (
            <div className="p-12 text-center bg-slate-50 border border-slate-200 rounded-2xl text-slate-500 space-y-2">
              <Calendar className="w-8 h-8 mx-auto text-slate-400" />
              <p className={`${fontClass} font-bold text-sm`}>
                {pickText('No attendance records match your filter criteria.', 'आपकी फ़िल्टर शर्तों से कोई उपस्थिति रिकॉर्ड मेल नहीं खाता।', 'دیے گئے فلٹرز کے مطابق کوئی حاضری ریکارڈ دستیاب نہیں ہے۔')}
              </p>
              <p className={`text-xs text-slate-400 ${fontClass}`}>
                {pickText('Adjust the date or class filter to view other session records.', 'अन्य सत्र रिकॉर्ड देखने के लिए तिथि या कक्षा फ़िल्टर बदलें।', 'فلٹرز تبدیل کریں یا نیا سیشن درج فرمائیں۔')}
              </p>
            </div>
          ) : (
            <div className="border border-slate-200 rounded-2xl overflow-x-auto shadow-sm">
              <table className="w-full text-start text-xs">
                <thead className="bg-slate-100/80 text-slate-700 font-bold border-b border-slate-200">
                  <tr>
                    <th className={`p-3.5 text-start ${fontClass}`}>{pickText('Date', 'तिथि', 'تاریخ')}</th>
                    <th className={`p-3.5 text-start ${fontClass}`}>{pickText('Class & Mode', 'कक्षा और प्रकार', 'کلاس و نوعیت')}</th>
                    <th className={`p-3.5 text-start ${fontClass}`}>{pickText('Student & ID', 'छात्र और आईडी', 'طالب علم و رجسٹریشن')}</th>
                    <th className={`p-3.5 text-start ${fontClass}`}>{pickText('Status', 'स्थिति', 'کیفیتِ حاضری')}</th>
                    <th className={`p-3.5 text-start ${fontClass}`}>{pickText('Audit Trail & Correction', 'ऑडिट ट्रेल और सुधार', 'آڈٹ ٹریل و تصدیق')}</th>
                    <th className={`p-3.5 ${fontClass} text-end`}>{pickText('Action', 'कार्रवाई', 'کارروائی')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {historyRecords.map(rec => {
                    const matchedClass = classesList.find(c => c.id === rec.class_id);
                    const isRecTeacherAssigned = isTeacher && matchedClass && (
                      matchedClass.teacher_id === profile?.id ||
                      (profile?.full_name && matchedClass.teacher_name_ur && profile.full_name.includes(matchedClass.teacher_name_ur)) ||
                      (profile?.full_name && matchedClass.teacher_name && profile.full_name.includes(matchedClass.teacher_name)) ||
                      (matchedClass.teacher_id === 'tch-001' && (profile?.id?.includes('teacher') || profile?.email?.includes('saeed')))
                    );
                    const canCorrect = isPresident || isRecTeacherAssigned;

                    return (
                      <tr key={rec.id} className="hover:bg-slate-50 transition-colors">
                        <td className="p-3.5 font-mono font-bold text-slate-800 whitespace-nowrap">
                          {formatDate(rec.date || rec.attendance_date || '')}
                        </td>
                        <td className="p-3.5 space-y-0.5">
                          <span className={`font-bold text-slate-900 ${fontClass} block`}>
                            {pickText(matchedClass?.name || rec.class_id, matchedClass?.name_hi || matchedClass?.name || rec.class_id, matchedClass?.name_ur || matchedClass?.name || rec.class_id)}
                          </span>
                          <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            rec.mode === 'online' ? 'bg-teal-50 text-teal-800 border border-teal-200' : 'bg-amber-50 text-amber-800 border border-amber-200'
                          }`}>
                            {rec.mode === 'online' ? <Video className="w-2.5 h-2.5" /> : <MapPin className="w-2.5 h-2.5" />}
                            <span>{rec.mode === 'online' ? pickText('Online', 'ऑनलाइन', 'آن لائن') : pickText('Offline', 'ऑफ़लाइन', 'حضوری')}</span>
                          </span>
                        </td>
                        <td className="p-3.5 space-y-0.5">
                          <span className={`font-bold text-slate-900 ${fontClass} block`}>
                            {rec.student_name}
                          </span>
                          <span className="text-[11px] text-slate-400 font-mono">
                            {pickText('ID', 'आईडी', 'شناخت')}: {formatText(rec.student_id)}
                          </span>
                        </td>
                        <td className="p-3.5">
                          <span className={`px-2.5 py-1 rounded-lg text-xs font-bold inline-block ${
                            rec.status === 'present'
                              ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                              : rec.status === 'absent'
                              ? 'bg-red-100 text-red-800 border border-red-300'
                              : 'bg-amber-100 text-amber-800 border border-amber-300'
                          }`}>
                            {rec.status === 'present'
                              ? pickText('Present', 'उपस्थित', 'حاضر')
                              : rec.status === 'absent'
                              ? pickText('Absent', 'अनुपस्थित', 'غیر حاضر')
                              : pickText('Approved Leave', 'स्वीकृत अवकाश', 'رخصت')}
                          </span>
                        </td>
                        <td className="p-3.5 space-y-1">
                          {rec.is_corrected ? (
                            <div className="space-y-0.5">
                              <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-amber-100 text-amber-900 border border-amber-300 inline-block">
                                {pickText('[CORRECTED]', '[सुधारित]', '[تصحیح شدہ]')}
                              </span>
                              <p className={`text-[11px] text-slate-600 ${fontClass} leading-tight`}>
                                {rec.notes || rec.remarks || rec.correction_reason || pickText('Audited adjustment registered', 'ऑडिट किया गया सुधार दर्ज', 'مصدقہ تصحیح درج ہے')}
                              </p>
                              {rec.corrected_by && (
                                <span className={`text-[10px] text-slate-400 block ${fontClass}`}>
                                  {pickText('By:', 'द्वारा:', 'بذریعہ:')} {rec.corrected_by} ({rec.corrected_at ? formatDate(rec.corrected_at) : pickText('Audited', 'सत्यापित', 'مصدقہ')})
                                </span>
                              )}
                            </div>
                          ) : (
                            <span className={`text-slate-400 text-xs ${fontClass}`}>
                              {pickText('Original session record', 'मूल सत्र रिकॉर्ड', 'باقاعدہ سیشن اندراج')}
                            </span>
                          )}
                        </td>
                        <td className="p-3.5 text-end whitespace-nowrap">
                          {canCorrect ? (
                            <button
                              onClick={() => handleOpenCorrection(rec)}
                              className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer ms-auto"
                              title={pickText('Submit audited correction for this student record', 'इस छात्र रिकॉर्ड के लिए सत्यापित सुधार दर्ज करें', 'تصحیح درج کریں')}
                            >
                              <Edit3 className="w-3.5 h-3.5 text-slate-600" />
                              <span className={fontClass}>{pickText('Correct', 'सुधारें', 'تصحیح ریکارڈ')}</span>
                            </button>
                          ) : (
                            <div className={`flex items-center gap-1 text-slate-400 text-xs ${fontClass} justify-end`} title={pickText('Finalized record locked for unauthorized users', 'अनाधिकृत उपयोगकर्ताओं के लिए रिकॉर्ड लॉक है', 'ریکارڈ مقفل ہے')}>
                              <Lock className="w-3 h-3" />
                              <span>{pickText('Finalized', 'अंतिम रूप', 'مقفل')}</span>
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Audited Correction Modal */}
      {correctionTarget && (
        <div dir={direction} className={`fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-in fade-in duration-200 ${fontClass}`}>
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-8 shadow-2xl border border-slate-200 space-y-5">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <Edit3 className="w-5 h-5 text-emerald-700" />
                <h3 className={`text-base font-bold ${fontClass} text-slate-900`}>
                  {pickText('Audited Attendance Correction', 'सत्यापित उपस्थिति सुधार', 'حاضری ریکارڈ میں باضابطہ تصحیح')}
                </h3>
              </div>
              <button
                onClick={() => setCorrectionTarget(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 text-xs space-y-1">
              <div className="flex justify-between">
                <span className={`text-slate-500 ${fontClass}`}>{pickText('Student:', 'छात्र:', 'طالب علم:')}</span>
                <strong className={`text-slate-900 ${fontClass}`}>{correctionTarget.student_name} ({formatText(correctionTarget.student_id)})</strong>
              </div>
              <div className="flex justify-between">
                <span className={`text-slate-500 ${fontClass}`}>{pickText('Class & Date:', 'कक्षा और तिथि:', 'کلاس و تاریخ:')}</span>
                <span className="font-mono text-slate-700">{correctionTarget.class_id} | {formatDate(correctionTarget.date)}</span>
              </div>
              <div className="flex justify-between">
                <span className={`text-slate-500 ${fontClass}`}>{pickText('Current Status:', 'वर्तमान स्थिति:', 'موجودہ کیفیت:')}</span>
                <strong className="uppercase font-mono text-slate-800">{correctionTarget.status}</strong>
              </div>
            </div>

            {/* New Status Selector */}
            <div className="space-y-2">
              <label className={`block text-xs font-bold text-slate-800 ${fontClass}`}>
                {pickText('Select Corrected Status:', 'सुधारित स्थिति चुनें:', 'نئی درست کیفیت منتخب فرمائیں:')}
              </label>
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => setCorrectionNewStatus('present')}
                  className={`p-2.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                    correctionNewStatus === 'present'
                      ? 'border-emerald-600 bg-emerald-50 text-emerald-950 ring-2 ring-emerald-300'
                      : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-emerald-50'
                  }`}
                >
                  {pickText('Present', 'उपस्थित', 'حاضر')}
                </button>
                <button
                  type="button"
                  onClick={() => setCorrectionNewStatus('absent')}
                  className={`p-2.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                    correctionNewStatus === 'absent'
                      ? 'border-red-600 bg-red-50 text-red-950 ring-2 ring-red-300'
                      : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-red-50'
                  }`}
                >
                  {pickText('Absent', 'अनुपस्थित', 'غیر حاضر')}
                </button>
                <button
                  type="button"
                  onClick={() => setCorrectionNewStatus('excused')}
                  className={`p-2.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                    correctionNewStatus === 'excused'
                      ? 'border-amber-600 bg-amber-50 text-amber-950 ring-2 ring-amber-300'
                      : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-amber-50'
                  }`}
                >
                  {pickText('Leave', 'अवकाश', 'رخصت')}
                </button>
              </div>
            </div>

            {/* Correction Reason */}
            <div className="space-y-1.5">
              <label className={`block text-xs font-bold text-slate-800 ${fontClass}`}>
                {pickText('Audit Reason (Mandatory):', 'ऑडिट कारण (अनिवार्य):', 'تصحیح کی لازمی شرعی و دفتری وجہ:')}
              </label>
              <textarea
                rows={3}
                value={correctionReason}
                onChange={e => setCorrectionReason(e.target.value)}
                placeholder={pickText(
                  'Reason for amending finalized record...',
                  'अंतिम रिकॉर्ड में संशोधन का कारण लिखें...',
                  'مثلاً: طالب علم تاخیر سے شریک ہوا تھا، یا سرپرست کی پیشگی رخصت کی درخواست موصول ہوئی...'
                )}
                className={`w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs ${fontClass} text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600`}
              />
            </div>

            {correctionMessage && (
              <div className={`p-3 rounded-xl text-xs font-bold flex items-center gap-2 ${
                correctionMessage.type === 'success' ? 'bg-emerald-100 text-emerald-900' : 'bg-red-100 text-red-900'
              }`}>
                {correctionMessage.type === 'success' ? <Check className="w-4 h-4 text-emerald-700 shrink-0" /> : <AlertCircle className="w-4 h-4 text-red-700 shrink-0" />}
                <span>{correctionMessage.text}</span>
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setCorrectionTarget(null)}
                className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                {pickText('Cancel', 'रद्द करें', 'منسوخ کریں')}
              </button>
              <button
                type="button"
                disabled={isSubmittingCorrection || correctionReason.trim().length < 5}
                onClick={handleExecuteCorrection}
                className="px-5 py-2.5 rounded-xl bg-emerald-850 hover:bg-emerald-900 text-white text-xs font-bold shadow-md transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                {isSubmittingCorrection ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin text-gold-400" />
                    <span>{pickText('Recording...', 'दर्ज हो रहा है...', 'محفوظ کیا جا رہا ہے...')}</span>
                  </>
                ) : (
                  <>
                    <Check className="w-3.5 h-3.5 text-gold-400" />
                    <span>{pickText('Confirm Correction', 'सुधार की पुष्टि करें', 'تصحیح کی توثیق کریں')}</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
