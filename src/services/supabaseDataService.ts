import { supabase, isSupabaseConfigured } from './supabaseClient';
import { 
  ClassItem, 
  Course, 
  Teacher, 
  Student, 
  ClassEnrollment,
  AdmissionApplication, 
  AttendanceRecord, 
  TeacherClassLog, 
  FeeInvoice, 
  ZakatFund, 
  ImdadApplication,
  StudentGuardian,
  AttendanceNotification,
  WeeklyProgram,
  MediaItem,
  QRPaymentConfig,
  PaymentRecord,
  WeekdayName,
  PaymentAuditLog,
  CourseSubject,
  BookItem,
  ClassHolidayException,
  MadrasaHoliday,
  ClassScheduleSlot,
  VideoLesson,
  LessonAccessType,
  DigitalBoardState,
  FreeTrialConfig,
  StudentTrialClaim,
  Advertisement,
  AdPlacement,
  AdDisplayFrequency,
  PaymentCategory,
  QRPaymentAccountType,
  FinancialLedgerEntry,
  AccountantPermissionConfig,
  ZakatRateConfig,
  ZakatImdadPolicyConfig,
  DailyIslamicContent,
  DailyIslamicContentStatus,
  PrayerLocation,
  PrayerCalculationSettings,
  PrayerAnnouncement,
  PrayerAnnouncementStatus,
  NazimPermissionConfig,
  StaffAccountStatus,
  StaffAuditLog,
  StaffAuditAction,
  VerifiedPrayerTimetableEntry,
  MosqueJamaatSchedule
} from '../types';
import { 
  OFFICIAL_COURSES, 
  INITIAL_CLASSES, 
  INITIAL_TEACHERS, 
  INITIAL_STUDENTS,
  INITIAL_CLASS_ENROLLMENTS,
  ZAKAT_FUNDS,
  INITIAL_GUARDIANS,
  INITIAL_ATTENDANCE_NOTIFICATIONS,
  INITIAL_WEEKLY_PROGRAMS,
  INITIAL_MEDIA_ITEMS,
  INITIAL_QR_CONFIGS,
  INITIAL_PAYMENT_RECORDS,
  INITIAL_PAYMENT_AUDIT_LOGS,
  INITIAL_COURSE_SUBJECTS,
  INITIAL_BOOKS,
  INITIAL_HOLIDAYS,
  MADRASA_TIME_SLOTS,
  INITIAL_VIDEO_LESSONS,
  INITIAL_FREE_TRIAL_CONFIGS,
  INITIAL_TRIAL_CLAIMS,
  INITIAL_DIGITAL_BOARDS,
  INITIAL_ADVERTISEMENTS,
  INITIAL_FEE_INVOICES,
  INITIAL_FINANCIAL_LEDGER_ENTRIES,
  DEFAULT_ACCOUNTANT_PERMISSIONS,
  DEFAULT_ZAKAT_IMDAD_POLICIES,
  INITIAL_DAILY_ISLAMIC_CONTENT
} from '../data/madrasaData';
import {
  INITIAL_INDIAN_PRAYER_LOCATIONS,
  INSTITUTION_DEFAULT_LOCATION_ID,
  DEFAULT_PRAYER_CALCULATION_SETTINGS,
  INITIAL_PRAYER_ANNOUNCEMENTS,
  INITIAL_VERIFIED_PRAYER_CALENDARS,
  INITIAL_MOSQUE_JAMAAT_SCHEDULES,
  DEFAULT_NAZIM_PERMISSIONS
} from '../data/indianLocationsData';
import { getKolkataCurrentDate, getKolkataWeekday, getComputedAdStatus } from '../utils/adScheduleUtils';
import { isValidPrayerTimeString, normalizeCalculationMethodKey } from './prayerTimesService';

// Persistence helpers for demo session storage (survives browser reload & preview sessions)
function loadPersistedAttendance(): { [key: string]: AttendanceRecord[] } {
  try {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('jh_attendance_records');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && typeof parsed === 'object') return parsed;
      }
    }
  } catch (e) {
    console.warn('Failed to load persisted attendance:', e);
  }
  return {};
}

function persistAttendanceStore(store: { [key: string]: AttendanceRecord[] }) {
  try {
    if (typeof window !== 'undefined') {
      localStorage.setItem('jh_attendance_records', JSON.stringify(store));
    }
  } catch (e) {
    console.warn('Failed to persist attendance:', e);
  }
}

function loadPersistedNotifications(): AttendanceNotification[] {
  try {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('jh_attendance_notifications');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    }
  } catch (e) {}
  return [...INITIAL_ATTENDANCE_NOTIFICATIONS];
}

function persistNotifications(notifs: AttendanceNotification[]) {
  try {
    if (typeof window !== 'undefined') {
      localStorage.setItem('jh_attendance_notifications', JSON.stringify(notifs));
    }
  } catch (e) {}
}

// In-memory demo store for notifications, payments, classes, books & QR configurations
let demoNotifications: AttendanceNotification[] = loadPersistedNotifications();
let demoGuardians: StudentGuardian[] = [...INITIAL_GUARDIANS];
let demoAttendanceStore: { [key: string]: AttendanceRecord[] } = loadPersistedAttendance();
export function normalizeAccountType(raw?: string | null): QRPaymentAccountType {
  const v = (raw || '').trim().toLowerCase();
  if (v === 'zakat_current' || v === 'zakat_dedicated') return 'zakat_dedicated';
  if (v === 'trust_savings' || v === 'savings') return 'savings';
  if (v === 'trust_current' || v === 'current') return 'current';
  if (v === 'waqf') return 'waqf';
  return 'trust';
}

export interface FinanceActorContext {
  actorUserId?: string;
  actorIsActive?: boolean;
}

export interface CloudReadOptions {
  throwOnError?: boolean;
}

function handleCloudReadError(label: string, err: any, options?: CloudReadOptions): void {
  const message = err?.message || String(err || 'Unknown error');
  console.error(`[${label}] cloud read failed:`, message);
  if (options?.throwOnError) {
    throw new Error(`${label} cloud read failed: ${message}`);
  }
}

let demoQRConfigs: QRPaymentConfig[] = INITIAL_QR_CONFIGS.map(c => ({ ...c, account_type: normalizeAccountType(c.account_type) }));
let demoPaymentRecords: PaymentRecord[] = INITIAL_PAYMENT_RECORDS.map(r => ({ ...r }));
let demoPaymentAuditLogs: PaymentAuditLog[] = INITIAL_PAYMENT_AUDIT_LOGS.map(l => ({ ...l }));
let demoFeeInvoices: FeeInvoice[] = INITIAL_FEE_INVOICES.map(f => ({ ...f }));
let demoLedgerEntries: FinancialLedgerEntry[] = INITIAL_FINANCIAL_LEDGER_ENTRIES.map(e => ({ ...e, is_verified_immutable: true }));
let demoAccountantPermissions: AccountantPermissionConfig = { ...DEFAULT_ACCOUNTANT_PERMISSIONS };
let demoZakatImdadPolicies: ZakatImdadPolicyConfig = { ...DEFAULT_ZAKAT_IMDAD_POLICIES };
let demoDailyIslamicContent: DailyIslamicContent[] = INITIAL_DAILY_ISLAMIC_CONTENT.map(c => ({ ...c }));
let demoImdadApplications: ImdadApplication[] = [
  {
    id: 'imd-1',
    applicant_name: 'Rashid Mahmood',
    cnic_or_id: 'DEMO-ID-001',
    phone: '',
    fund_type: 'zakat',
    category: 'student_scholarship',
    requested_amount: 15000,
    approved_amount: 15000,
    status: 'approved',
    family_members: 6,
    supporting_doc_name: 'Hifz-Enrollment-Certificate.pdf',
    registered_by: 'Accountant Office',
    registered_by_role: 'accountant',
    verified_by: 'Accountant Office',
    verified_at: '2026-10-05T10:00:00Z',
    president_decision_by: 'Qari Muhammad Huzaifa Nawabi (President)',
    president_decision_at: '2026-10-06T12:00:00Z',
    president_decision_notes: 'Approved under Zakat Student Scholarship guidelines.',
    notes: 'Hifz student full semester ration & tuition stipend waiver.',
    applied_at: '2026-10-05'
  },
  {
    id: 'imd-2',
    applicant_name: 'Begum Parveen',
    cnic_or_id: 'DEMO-ID-002',
    phone: '',
    fund_type: 'imdad',
    category: 'widow_support',
    requested_amount: 25000,
    status: 'verified',
    family_members: 4,
    supporting_doc_name: 'Ward-Verification-Form.pdf',
    registered_by: 'Accountant Office',
    registered_by_role: 'accountant',
    verified_by: 'Accountant Office',
    verified_at: '2026-10-08T14:00:00Z',
    notes: 'Monthly welfare ration package submitted for President final approval.',
    applied_at: '2026-10-08'
  }
];
let demoSubjects: CourseSubject[] = [...INITIAL_COURSE_SUBJECTS];
let demoBooks: BookItem[] = [...INITIAL_BOOKS];
let demoClasses: ClassItem[] = [...INITIAL_CLASSES];
let demoHolidays: MadrasaHoliday[] = [...INITIAL_HOLIDAYS];

const DEFAULT_ZAKAT_RATES: ZakatRateConfig = {
  gold_rate_per_gram: 9500,
  silver_rate_per_gram: 115,
  nisab_gold_grams: 87.48,
  nisab_silver_grams: 612.36,
  currency: 'INR',
  updated_at: '2026-11-12T00:00:00Z',
  updated_by: 'Default Institutional Reference (Configurable by President)'
};
let demoZakatRates: ZakatRateConfig = { ...DEFAULT_ZAKAT_RATES };

const INITIAL_TEACHER_LOGS: TeacherClassLog[] = [
  {
    id: 'log-1',
    class_id: 'cls-on-tafseer',
    class_name: 'Tafseer-e-Quran Live Halaqah',
    class_name_hi: 'तफ़सीर-ए-क़ुरआन लाइव हल्क़ा',
    class_name_ur: 'تفسیرِ قرآن لائیو حلقہ',
    teacher_id: 'tch-001',
    teacher_name: 'Hazrat Maulana Dr. Saeed Ahmad',
    teacher_name_hi: 'हज़रत मौलाना डॉ. सईद अहमद',
    teacher_name_ur: 'حضرت مولانا ڈاکٹر سعید احمد',
    date: '2026-10-11',
    topic_covered: 'Surah Al-Baqarah Ayah 183-188: Philosophy of Fasting and Taqwa',
    duration_minutes: 90,
    attendance_count: 85,
    notes: 'Interactive Q&A held with students regarding modern spiritual challenges.'
  },
  {
    id: 'log-2',
    class_id: 'cls-alima-dawrah',
    class_name: 'Alima Class Level 5: Dawrah (Sahih Bukhari)',
    class_name_hi: 'आलिमा क्लास लेवल 5: दौरा (सहीह बुख़ारी)',
    class_name_ur: 'عالمہ کلاس سال پنجم: دورۂ حدیث (صحیح بخاری)',
    teacher_id: 'tch-004',
    teacher_name: 'Mohtarma Ustaza Fatima Zahra',
    teacher_name_hi: 'मोहतरमा उस्ताज़ा फ़ातिमा ज़हरा',
    teacher_name_ur: 'محترمہ استاذہ فاطمہ زہرا',
    date: '2026-10-12',
    topic_covered: 'Kitab al-Iman: Hadith 8 & 9 (Foundations of Islam)',
    duration_minutes: 120,
    attendance_count: 28,
    notes: 'In-depth analysis of Isnad and linguistic nuances.'
  }
];
let demoTeacherLogs: TeacherClassLog[] = [...INITIAL_TEACHER_LOGS];

// Institutional Faculty Roster Store (under sole Presidential authority)
let demoTeachers: Teacher[] = INITIAL_TEACHERS.map(t => ({
  ...t,
  account_status: t.account_status || (t.is_active ? 'active' : 'suspended'),
  staff_role: t.staff_role || 'teacher',
  employment_status: t.employment_status || (t.is_active ? 'active' : 'suspended'),
  appointed_by: t.appointed_by || 'Qari Muhammad Huzaifa Nawabi (President)',
  appointed_at: t.appointed_at || '2026-08-01T00:00:00Z'
}));

export interface NazimStaffMember {
  id: string;
  profile_id: string;
  employee_id: string;
  name: string;
  name_hi?: string;
  name_ur?: string;
  email?: string;
  phone?: string;
  specialization: string;
  specialization_ur: string;
  staff_role: 'nazim_e_taleemaat';
  is_active: boolean;
  account_status: StaffAccountStatus;
  suspended_at?: string;
  deactivated_at?: string;
  deactivation_reason?: string;
  appointed_by: string;
  appointed_at: string;
  status_notes?: string;
}

const INITIAL_NAZIM_STAFF: NazimStaffMember[] = [
  {
    id: 'nazim-001',
    profile_id: 'usr-taleemaat-01',
    employee_id: 'NZM-001',
    name: 'Moulana Abdul Rehman',
    name_hi: 'मौलाना अब्दुल रहमान',
    name_ur: 'مولانا عبد الرحمٰن صاحب',
    specialization: 'Nazim-e-Taleemaat (Academic Dean)',
    specialization_ur: 'ناظمِ تعلیمات و نگرانی نصاب',
    staff_role: 'nazim_e_taleemaat',
    is_active: true,
    account_status: 'active',
    appointed_by: 'Qari Muhammad Huzaifa Nawabi (President)',
    appointed_at: '2026-08-01T00:00:00Z',
    status_notes: 'Academic oversight governed by President-assigned Nazim permissions.'
  }
];

let demoNazimStaff: NazimStaffMember[] = INITIAL_NAZIM_STAFF.map(n => ({ ...n }));
let demoNazimPermissions: NazimPermissionConfig = { ...DEFAULT_NAZIM_PERMISSIONS };
let demoStaffAuditLogs: StaffAuditLog[] = [
  {
    id: 'stf-audit-init-001',
    action: 'appoint_staff',
    target_id: 'tch-001',
    target_name: 'Dr. Saeed Ahmad',
    target_role: 'teacher',
    actor_name: 'Qari Muhammad Huzaifa Nawabi (President)',
    actor_role: 'president',
    details: 'Institutional faculty charter verified under Presidential authority.',
    timestamp: '2026-08-01T08:00:00+05:30'
  }
];

let demoPrayerLocations: PrayerLocation[] = INITIAL_INDIAN_PRAYER_LOCATIONS.map(l => ({ ...l }));
let demoPrayerSettings: PrayerCalculationSettings = {
  ...DEFAULT_PRAYER_CALCULATION_SETTINGS,
  adjustments: { ...DEFAULT_PRAYER_CALCULATION_SETTINGS.adjustments }
};
let demoPrayerAnnouncements: PrayerAnnouncement[] = INITIAL_PRAYER_ANNOUNCEMENTS.map(a => ({ ...a }));
let demoVerifiedPrayerCalendars: VerifiedPrayerTimetableEntry[] = INITIAL_VERIFIED_PRAYER_CALENDARS.map(v => ({ ...v }));
let demoMosqueJamaatSchedules: MosqueJamaatSchedule[] = INITIAL_MOSQUE_JAMAAT_SCHEDULES.map(j => ({ ...j }));

// Complete Students Store (26 verified authentic institutional records, max capacity 5,000)
let demoStudents: Student[] = INITIAL_STUDENTS.map((s, idx) => {
  const course = OFFICIAL_COURSES.find(c => c.id === s.course_id);
  const enrollment = INITIAL_CLASS_ENROLLMENTS.find(e => e.student_id === s.id);
  const classItem = enrollment ? INITIAL_CLASSES.find(c => c.id === enrollment.class_id) : undefined;
  const guardian = INITIAL_GUARDIANS.find(g => g.student_id === s.id);
  const teacher = classItem ? demoTeachers.find(t => t.id === classItem.teacher_id) : undefined;
  
  const studentAvatars = [
    'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=150&auto=format&fit=crop&q=80',
    'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80',
    'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80',
    'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=150&auto=format&fit=crop&q=80',
    'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=150&auto=format&fit=crop&q=80',
    'https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?w=150&auto=format&fit=crop&q=80'
  ];
  const femaleAvatars = [
    'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
    'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=150&auto=format&fit=crop&q=80',
    'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=150&auto=format&fit=crop&q=80',
    'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=150&auto=format&fit=crop&q=80'
  ];

  const avatar = s.is_alima 
    ? femaleAvatars[idx % femaleAvatars.length] 
    : studentAvatars[idx % studentAvatars.length];

  return {
    ...s,
    course_name: course ? course.name : s.course_id,
    avatar_url: s.avatar_url || avatar,
    assigned_class_id: classItem?.id || enrollment?.class_id,
    assigned_class_name: classItem?.name || 'Class Batch',
    assigned_teacher_name: teacher ? teacher.name : 'Faculty Member',
    assigned_teacher_name_ur: teacher ? teacher.name_ur : 'استاذِ محترم',
    guardian_phone: guardian?.guardian_phone || '',
    guardian_name: guardian?.guardian_name || s.father_name,
    guardian_relation: guardian?.guardian_relation || 'Father',
    city: s.city || ''
  };
});

// Phase 4 Stores: Advertisements
let demoAdvertisements: Advertisement[] = [...INITIAL_ADVERTISEMENTS];

// Phase 3.5 Stores
let demoVideoLessons: VideoLesson[] = [...INITIAL_VIDEO_LESSONS];
let demoFreeTrialConfigs: FreeTrialConfig[] = [...INITIAL_FREE_TRIAL_CONFIGS];
let demoTrialClaims: StudentTrialClaim[] = [...INITIAL_TRIAL_CLAIMS];
let demoBoards: { [classId: string]: DigitalBoardState } = { ...INITIAL_DIGITAL_BOARDS };
let demoAdmissions: AdmissionApplication[] = [];

// Active Supabase Realtime Channels map for digital boards
const activeSupabaseBoardChannels: { [classId: string]: any } = {};

// Helper to persist video lessons across sessions/refreshes
function persistLessons() {
  try {
    if (typeof window !== 'undefined') {
      localStorage.setItem('jh_video_lessons', JSON.stringify(demoVideoLessons));
    }
  } catch (e) {}
}

function persistAdmissions() {
  try {
    if (typeof window !== 'undefined') {
      localStorage.setItem('jh_admissions_local', JSON.stringify(demoAdmissions));
    }
  } catch (e) {}
}

function persistTeachers() {
  try {
    if (typeof window !== 'undefined') {
      localStorage.setItem('jh_teachers_local', JSON.stringify(demoTeachers));
    }
  } catch (e) {}
}

function persistClasses() {
  try {
    if (typeof window !== 'undefined') {
      localStorage.setItem('jh_classes_local', JSON.stringify(demoClasses));
    }
  } catch (e) {}
}

function persistEnrollments() {
  try {
    if (typeof window !== 'undefined') {
      localStorage.setItem('jh_enrollments_local', JSON.stringify(demoClassEnrollments));
    }
  } catch (e) {}
}

function persistStudents() {
  try {
    if (typeof window !== 'undefined') {
      localStorage.setItem('jh_students_local', JSON.stringify(demoStudents));
    }
  } catch (e) {}
}

function persistSubjects() {
  try {
    if (typeof window !== 'undefined') {
      localStorage.setItem('jh_course_subjects_local', JSON.stringify(demoSubjects));
    }
  } catch (e) {}
}

function persistBooks() {
  try {
    if (typeof window !== 'undefined') {
      localStorage.setItem('jh_books_local', JSON.stringify(demoBooks));
    }
  } catch (e) {}
}

function persistHolidays() {
  try {
    if (typeof window !== 'undefined') {
      localStorage.setItem('jh_holidays_local', JSON.stringify(demoHolidays));
    }
  } catch (e) {}
}

function persistFreeTrialConfigs() {
  try {
    if (typeof window !== 'undefined') {
      localStorage.setItem('jh_free_trial_configs_local', JSON.stringify(demoFreeTrialConfigs));
    }
  } catch (e) {}
}

function persistTeacherLogs() {
  try {
    if (typeof window !== 'undefined') {
      localStorage.setItem('jh_teacher_logs_local', JSON.stringify(demoTeacherLogs));
    }
  } catch (e) {}
}

function persistZakatRates() {
  try {
    if (typeof window !== 'undefined') {
      localStorage.setItem('jh_zakat_rates_v1', JSON.stringify(demoZakatRates));
    }
  } catch (e) {}
}

function persistAdvertisements(notify = true): { ok: boolean; error?: string } {
  try {
    if (typeof window !== 'undefined') {
      localStorage.setItem('jh_ads_local', JSON.stringify(demoAdvertisements));
      if (notify) {
        window.dispatchEvent(new CustomEvent('jh_advertisements_updated'));
      }
    }
    return { ok: true };
  } catch (e: any) {
    console.error('[Advertisement Storage Error]:', e);
    return {
      ok: false,
      error: e?.name === 'QuotaExceededError'
        ? 'Browser storage quota exceeded. Please use a smaller image or configure Supabase Cloud Storage.'
        : (e?.message || 'Failed to persist advertisement data.')
    };
  }
}

async function readAndOptimizeImageForLocalPersistence(file: File, format: 'jpg' | 'jpeg' | 'png' | 'webp'): Promise<string> {
  const rawDataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string' && reader.result.startsWith('data:image/')) {
        resolve(reader.result);
      } else {
        reject(new Error('Invalid image data URL produced.'));
      }
    };
    reader.onerror = () => reject(new Error('Failed to read selected image file.'));
    reader.readAsDataURL(file);
  });

  // If already compact (<= 350 KB) or running outside full DOM canvas, return directly
  if (file.size <= 350 * 1024 || typeof document === 'undefined') {
    return rawDataUrl;
  }

  // Optimize larger local preview images cleanly so they fit localStorage reliably without quota errors
  return new Promise<string>((resolve) => {
    const img = new Image();
    img.onload = () => {
      try {
        const MAX_DIM = 1400;
        let { width, height } = img;
        if (width > MAX_DIM || height > MAX_DIM) {
          const ratio = Math.min(MAX_DIM / width, MAX_DIM / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(rawDataUrl);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const outputMime = format === 'png' ? 'image/webp' : format === 'webp' ? 'image/webp' : 'image/jpeg';
        const optimized = canvas.toDataURL(outputMime, 0.82);
        resolve(optimized && optimized.length < rawDataUrl.length ? optimized : rawDataUrl);
      } catch {
        resolve(rawDataUrl);
      }
    };
    img.onerror = () => resolve(rawDataUrl);
    img.src = rawDataUrl;
  });
}

// In-memory demo store for class enrollments
let demoClassEnrollments: ClassEnrollment[] = [...INITIAL_CLASS_ENROLLMENTS];

// Persistent initialization from browser storage (ensures reload/logout/login does not reset state)
try {
  if (typeof window !== 'undefined') {
    const savedLessons = localStorage.getItem('jh_video_lessons');
    if (savedLessons) {
      const parsedLessons = JSON.parse(savedLessons);
      if (Array.isArray(parsedLessons) && parsedLessons.length > 0) {
        demoVideoLessons = parsedLessons;
      }
    }
    const savedTrials = localStorage.getItem('jh_student_trials');
    if (savedTrials) {
      const parsed = JSON.parse(savedTrials);
      if (Array.isArray(parsed) && parsed.length > 0) {
        demoTrialClaims = parsed;
      }
    }
    const savedBoards = localStorage.getItem('jh_boards_snapshot');
    if (savedBoards) {
      const parsedBoards = JSON.parse(savedBoards);
      if (parsedBoards && typeof parsedBoards === 'object') {
        demoBoards = { ...demoBoards, ...parsedBoards };
      }
    }
    const savedAdmissions = localStorage.getItem('jh_admissions_local');
    if (savedAdmissions) {
      const parsedAdmissions = JSON.parse(savedAdmissions);
      if (Array.isArray(parsedAdmissions)) {
        demoAdmissions = parsedAdmissions;
      }
    }
    const savedTeachers = localStorage.getItem('jh_teachers_local');
    if (savedTeachers) {
      const parsedTeachers = JSON.parse(savedTeachers);
      if (Array.isArray(parsedTeachers) && parsedTeachers.length > 0) {
        demoTeachers = parsedTeachers;
      }
    }
    const savedClasses = localStorage.getItem('jh_classes_local');
    if (savedClasses) {
      const parsedClasses = JSON.parse(savedClasses);
      if (Array.isArray(parsedClasses) && parsedClasses.length > 0) {
        demoClasses = parsedClasses;
      }
    }
    const savedEnrollments = localStorage.getItem('jh_enrollments_local');
    if (savedEnrollments) {
      const parsedEnrollments = JSON.parse(savedEnrollments);
      if (Array.isArray(parsedEnrollments) && parsedEnrollments.length > 0) {
        demoClassEnrollments = parsedEnrollments;
      }
    }
    const savedStudents = localStorage.getItem('jh_students_local');
    if (savedStudents) {
      const parsedStudents = JSON.parse(savedStudents);
      if (Array.isArray(parsedStudents) && parsedStudents.length > 0) {
        demoStudents = parsedStudents;
      }
    }
    const savedAds = localStorage.getItem('jh_ads_local');
    if (savedAds) {
      const parsedAds = JSON.parse(savedAds);
      if (Array.isArray(parsedAds) && parsedAds.length > 0) {
        demoAdvertisements = parsedAds;
      }
    }
    const savedQR = localStorage.getItem('jh_qr_configs_v2');
    if (savedQR) {
      const parsedQR = JSON.parse(savedQR);
      if (Array.isArray(parsedQR) && parsedQR.length > 0) {
        // Merge with INITIAL_QR_CONFIGS so newly added categories always exist and normalize legacy account types
        const byType = new Map(
          parsedQR.map((c: QRPaymentConfig) => [
            c.type,
            { ...c, account_type: normalizeAccountType(c.account_type) }
          ])
        );
        demoQRConfigs = INITIAL_QR_CONFIGS.map(def => {
          const merged = { ...def, ...(byType.get(def.type) || {}) };
          return { ...merged, account_type: normalizeAccountType(merged.account_type) };
        });
      }
    }
    const savedPayments = localStorage.getItem('jh_payment_records_v2');
    if (savedPayments) {
      const parsedPay = JSON.parse(savedPayments);
      if (Array.isArray(parsedPay)) {
        demoPaymentRecords = parsedPay;
      }
    }
    const savedPayAudit = localStorage.getItem('jh_payment_audit_v2');
    if (savedPayAudit) {
      const parsedAudit = JSON.parse(savedPayAudit);
      if (Array.isArray(parsedAudit)) {
        demoPaymentAuditLogs = parsedAudit;
      }
    }
    const savedFees = localStorage.getItem('jh_fee_invoices_v1');
    if (savedFees) {
      const parsedFees = JSON.parse(savedFees);
      if (Array.isArray(parsedFees)) {
        demoFeeInvoices = parsedFees;
      }
    }
    const savedLedger = localStorage.getItem('jh_ledger_entries_v1');
    if (savedLedger) {
      const parsedLedger = JSON.parse(savedLedger);
      if (Array.isArray(parsedLedger)) {
        demoLedgerEntries = parsedLedger;
      }
    }
    const savedPerms = localStorage.getItem('jh_accountant_perms_v1');
    if (savedPerms) {
      const parsedPerms = JSON.parse(savedPerms);
      if (parsedPerms && typeof parsedPerms === 'object') {
        demoAccountantPermissions = { ...DEFAULT_ACCOUNTANT_PERMISSIONS, ...parsedPerms };
      }
    }
    const savedImdad = localStorage.getItem('jh_imdad_applications_v1');
    if (savedImdad) {
      const parsedImdad = JSON.parse(savedImdad);
      if (Array.isArray(parsedImdad)) {
        demoImdadApplications = parsedImdad;
      }
    }
    const savedSubjects = localStorage.getItem('jh_course_subjects_local');
    if (savedSubjects) {
      const parsedSubj = JSON.parse(savedSubjects);
      if (Array.isArray(parsedSubj) && parsedSubj.length > 0) {
        demoSubjects = parsedSubj;
      }
    }
    const savedBooks = localStorage.getItem('jh_books_local');
    if (savedBooks) {
      const parsedBooks = JSON.parse(savedBooks);
      if (Array.isArray(parsedBooks)) {
        demoBooks = parsedBooks;
      }
    }
    const savedHolidays = localStorage.getItem('jh_holidays_local');
    if (savedHolidays) {
      const parsedHolidays = JSON.parse(savedHolidays);
      if (Array.isArray(parsedHolidays) && parsedHolidays.length > 0) {
        demoHolidays = parsedHolidays;
      }
    }
    const savedFreeTrials = localStorage.getItem('jh_free_trial_configs_local');
    if (savedFreeTrials) {
      const parsedFT = JSON.parse(savedFreeTrials);
      if (Array.isArray(parsedFT) && parsedFT.length > 0) {
        demoFreeTrialConfigs = parsedFT;
      }
    }
    const savedTeacherLogs = localStorage.getItem('jh_teacher_logs_local');
    if (savedTeacherLogs) {
      const parsedLogs = JSON.parse(savedTeacherLogs);
      if (Array.isArray(parsedLogs)) {
        demoTeacherLogs = parsedLogs;
      }
    }
    const savedZakatRates = localStorage.getItem('jh_zakat_rates_v1');
    if (savedZakatRates) {
      const parsedZakat = JSON.parse(savedZakatRates);
      if (parsedZakat && typeof parsedZakat === 'object') {
        demoZakatRates = { ...DEFAULT_ZAKAT_RATES, ...parsedZakat, currency: 'INR' };
      }
    }
    const savedPolicies = localStorage.getItem('jh_zakat_imdad_policies_v1');
    if (savedPolicies) {
      const parsedPolicies = JSON.parse(savedPolicies);
      if (parsedPolicies && typeof parsedPolicies === 'object') {
        demoZakatImdadPolicies = { ...DEFAULT_ZAKAT_IMDAD_POLICIES, ...parsedPolicies };
      }
    }
    const savedDailyContent = localStorage.getItem('jh_daily_islamic_content_v1');
    if (savedDailyContent) {
      const parsedDaily = JSON.parse(savedDailyContent);
      if (Array.isArray(parsedDaily) && parsedDaily.length > 0) {
        demoDailyIslamicContent = parsedDaily;
      }
    }
    const savedNazimStaff = localStorage.getItem('jh_nazim_staff_v1');
    if (savedNazimStaff) {
      const parsedNazimStaff = JSON.parse(savedNazimStaff);
      if (Array.isArray(parsedNazimStaff)) {
        demoNazimStaff = parsedNazimStaff;
      }
    }
    const savedNazimPerms = localStorage.getItem('jh_nazim_perms_v1');
    if (savedNazimPerms) {
      const parsedNazimPerms = JSON.parse(savedNazimPerms);
      if (parsedNazimPerms && typeof parsedNazimPerms === 'object') {
        demoNazimPermissions = { ...DEFAULT_NAZIM_PERMISSIONS, ...parsedNazimPerms };
      }
    }
    const savedStaffAudit = localStorage.getItem('jh_staff_audit_v1');
    if (savedStaffAudit) {
      const parsedStaffAudit = JSON.parse(savedStaffAudit);
      if (Array.isArray(parsedStaffAudit)) {
        demoStaffAuditLogs = parsedStaffAudit;
      }
    }
    const savedPrayerLocs = localStorage.getItem('jh_prayer_locations_v1');
    if (savedPrayerLocs) {
      const parsedLocs = JSON.parse(savedPrayerLocs);
      if (Array.isArray(parsedLocs) && parsedLocs.length > 0) {
        // Preserve any user-added/edited locations while ensuring newly introduced canonical Indian cities (e.g. Saharanpur UP) exist
        const existingIds = new Set(parsedLocs.map((l: any) => l?.id));
        const missingCanonical = INITIAL_INDIAN_PRAYER_LOCATIONS.filter(l => !existingIds.has(l.id)).map(l => ({ ...l }));
        demoPrayerLocations = [...parsedLocs, ...missingCanonical];
      }
    }
    const savedPrayerSettings = localStorage.getItem('jh_prayer_settings_v1');
    if (savedPrayerSettings) {
      const parsedSettings = JSON.parse(savedPrayerSettings);
      if (parsedSettings && typeof parsedSettings === 'object') {
        demoPrayerSettings = {
          ...DEFAULT_PRAYER_CALCULATION_SETTINGS,
          ...parsedSettings,
          calculation_method: normalizeCalculationMethodKey(parsedSettings.calculation_method),
          adjustments: {
            ...DEFAULT_PRAYER_CALCULATION_SETTINGS.adjustments,
            ...(parsedSettings.adjustments || {})
          }
        };
      }
    }
    const savedPrayerAnns = localStorage.getItem('jh_prayer_announcements_v1');
    if (savedPrayerAnns) {
      const parsedAnns = JSON.parse(savedPrayerAnns);
      if (Array.isArray(parsedAnns)) {
        demoPrayerAnnouncements = parsedAnns;
      }
    }
    const savedVerifiedCalendars = localStorage.getItem('jh_prayer_verified_calendar_v1');
    if (savedVerifiedCalendars) {
      const parsedVerified = JSON.parse(savedVerifiedCalendars);
      if (Array.isArray(parsedVerified)) {
        demoVerifiedPrayerCalendars = parsedVerified;
      }
    }
    const savedJamaat = localStorage.getItem('jh_prayer_jamaat_schedules_v1');
    if (savedJamaat) {
      const parsedJamaat = JSON.parse(savedJamaat);
      if (Array.isArray(parsedJamaat) && parsedJamaat.length > 0) {
        demoMosqueJamaatSchedules = parsedJamaat;
      }
    }
  }
} catch (e) {
  // Graceful fallback
}

function persistPrayerStores(notify = true) {
  try {
    if (typeof window !== 'undefined' && typeof localStorage !== 'undefined') {
      localStorage.setItem('jh_prayer_locations_v1', JSON.stringify(demoPrayerLocations));
      localStorage.setItem('jh_prayer_settings_v1', JSON.stringify(demoPrayerSettings));
      localStorage.setItem('jh_prayer_announcements_v1', JSON.stringify(demoPrayerAnnouncements));
      localStorage.setItem('jh_prayer_verified_calendar_v1', JSON.stringify(demoVerifiedPrayerCalendars));
      localStorage.setItem('jh_prayer_jamaat_schedules_v1', JSON.stringify(demoMosqueJamaatSchedules));
      if (notify && typeof window.dispatchEvent === 'function') {
        window.dispatchEvent(new CustomEvent('jh_prayer_updated'));
      }
    }
  } catch (e) {
    console.warn('Failed to persist prayer stores:', e);
  }
}

function persistStaffGovernanceStores(notify = true) {
  try {
    if (typeof window !== 'undefined' && typeof localStorage !== 'undefined') {
      localStorage.setItem('jh_teachers_local', JSON.stringify(demoTeachers));
      localStorage.setItem('jh_nazim_staff_v1', JSON.stringify(demoNazimStaff));
      localStorage.setItem('jh_nazim_perms_v1', JSON.stringify(demoNazimPermissions));
      localStorage.setItem('jh_staff_audit_v1', JSON.stringify(demoStaffAuditLogs));
      if (notify && typeof window.dispatchEvent === 'function') {
        window.dispatchEvent(new CustomEvent('jh_staff_updated'));
      }
    }
  } catch (e) {
    console.warn('Failed to persist staff governance stores:', e);
  }
}

function persistDailyContent(notify = true) {
  try {
    if (typeof window !== 'undefined' && typeof localStorage !== 'undefined') {
      localStorage.setItem('jh_daily_islamic_content_v1', JSON.stringify(demoDailyIslamicContent));
      if (notify && typeof window.dispatchEvent === 'function') {
        window.dispatchEvent(new CustomEvent('jh_daily_content_updated'));
      }
    }
  } catch (e) {
    console.warn('Failed to persist daily Islamic content:', e);
  }
}

function persistFinanceStores(notify = true) {
  try {
    if (typeof window !== 'undefined' && typeof localStorage !== 'undefined') {
      localStorage.setItem('jh_qr_configs_v2', JSON.stringify(demoQRConfigs));
      localStorage.setItem('jh_payment_records_v2', JSON.stringify(demoPaymentRecords));
      localStorage.setItem('jh_payment_audit_v2', JSON.stringify(demoPaymentAuditLogs));
      localStorage.setItem('jh_fee_invoices_v1', JSON.stringify(demoFeeInvoices));
      localStorage.setItem('jh_ledger_entries_v1', JSON.stringify(demoLedgerEntries));
      localStorage.setItem('jh_accountant_perms_v1', JSON.stringify(demoAccountantPermissions));
      localStorage.setItem('jh_imdad_applications_v1', JSON.stringify(demoImdadApplications));
      localStorage.setItem('jh_zakat_imdad_policies_v1', JSON.stringify(demoZakatImdadPolicies));
      if (notify && typeof window.dispatchEvent === 'function') {
        window.dispatchEvent(new CustomEvent('jh_finance_updated'));
      }
    }
  } catch (e) {
    console.warn('Failed to persist finance stores:', e);
  }
}

// Helper to detect if user is strictly running client-side simulated preview
function isDemoPreviewSession(): boolean {
  if (typeof window === 'undefined' || typeof sessionStorage === 'undefined') return false;
  return !!sessionStorage.getItem('jh_preview_role');
}

function isMissingTableOrRpcError(error: any): boolean {
  const code = String(error?.code || '').toUpperCase();
  const msg = String(error?.message || '').toLowerCase();
  return (
    code === '42P01' ||
    code === 'PGRST205' ||
    code === '42883' ||
    code === 'PGRST202' ||
    msg.includes('does not exist') ||
    msg.includes('could not find the table') ||
    msg.includes('could not find the function')
  );
}

function generateUniqueReceiptNumber(preferred?: string): string {
  const existing = new Set(
    demoPaymentRecords
      .map(r => (r.receipt_number || '').trim().toUpperCase())
      .filter(Boolean)
  );
  if (preferred && preferred.trim() && !existing.has(preferred.trim().toUpperCase())) {
    return preferred.trim();
  }
  const datePart = getKolkataCurrentDate().replace(/-/g, '');
  for (let i = 0; i < 12; i++) {
    const suffix = Math.floor(10000 + Math.random() * 90000).toString();
    const candidate = `REC-JHB-${datePart}-${suffix}`;
    if (!existing.has(candidate.toUpperCase())) {
      return candidate;
    }
  }
  return `REC-JHB-${datePart}-${Date.now().toString().slice(-6)}`;
}

async function authorizeAcademicOrAdminAction(options: {
  actorRole?: string;
  allowedRoles: string[];
  requiredNazimPermission?: keyof Omit<NazimPermissionConfig, 'id' | 'updated_by' | 'updated_at' | 'cloud_synced'>;
  actorContext?: FinanceActorContext;
  actionLabel: string;
}): Promise<{
  authorized: boolean;
  role?: string;
  userId?: string;
  isLiveSession?: boolean;
  error?: string;
}> {
  const rawRole = (options.actorRole || '').trim().toLowerCase();
  if (!rawRole || rawRole === 'admin' || rawRole === 'nazim' || !options.allowedRoles.includes(rawRole)) {
    return {
      authorized: false,
      error: `42501 Access Denied: Authorized role (${options.allowedRoles.join(' / ')}) is required to ${options.actionLabel}.`
    };
  }

  if (options.actorContext?.actorIsActive === false) {
    return {
      authorized: false,
      error: `Access Denied: Deactivated or suspended accounts cannot ${options.actionLabel}.`
    };
  }

  if (isDemoPreviewSession()) {
    const previewRole = (sessionStorage.getItem('jh_preview_role') || '').trim().toLowerCase();
    if (previewRole !== rawRole || !options.allowedRoles.includes(previewRole)) {
      return {
        authorized: false,
        error: `Access Denied: Session role mismatch for ${options.actionLabel}.`
      };
    }
    if (
      previewRole === 'nazim_e_taleemaat' &&
      options.requiredNazimPermission &&
      !demoNazimPermissions[options.requiredNazimPermission]
    ) {
      return {
        authorized: false,
        error: `42501 Access Denied: Nazim-e-Taleemaat permission "${options.requiredNazimPermission}" has not been granted by the President.`
      };
    }
    return {
      authorized: true,
      role: previewRole,
      userId: options.actorContext?.actorUserId || `prf-${previewRole}-preview`,
      isLiveSession: false
    };
  }

  if (isSupabaseConfigured() && supabase) {
    let sessionUser: any = null;
    try {
      const sessRes = await supabase.auth?.getSession?.();
      sessionUser = sessRes?.data?.session?.user || null;
    } catch {
      sessionUser = null;
    }

    if (!sessionUser?.id) {
      return {
        authorized: false,
        error: `Access Denied: Active authenticated institutional session is required to ${options.actionLabel}.`
      };
    }

    if (options.actorContext?.actorUserId && options.actorContext.actorUserId !== sessionUser.id) {
      return {
        authorized: false,
        error: `Access Denied: Authenticated user identity mismatch for ${options.actionLabel}.`
      };
    }

    try {
      const { data: profileRow, error: profileErr } = await supabase
        .from('profiles')
        .select('id, role, is_active')
        .eq('id', sessionUser.id)
        .maybeSingle();

      if (profileErr || !profileRow) {
        return {
          authorized: false,
          error: `Access Denied: Could not verify your profile (${profileErr?.message || 'profile not found'}).`
        };
      }
      if (profileRow.is_active !== true) {
        return { authorized: false, error: 'Access Denied: Your institutional profile is suspended or deactivated.' };
      }
      const dbRole = String(profileRow.role || '').trim().toLowerCase();
      if (!options.allowedRoles.includes(dbRole)) {
        return {
          authorized: false,
          error: `Access Denied: Database role "${dbRole || 'unknown'}" is not authorized to ${options.actionLabel}.`
        };
      }

      if (dbRole === 'nazim_e_taleemaat' && options.requiredNazimPermission) {
        const { data: nazimPermRow, error: npErr } = await supabase
          .from('nazim_permissions')
          .select('*')
          .limit(1)
          .maybeSingle();

        if (npErr) {
          if (!isMissingTableOrRpcError(npErr)) {
            return {
              authorized: false,
              error: `Access Denied: Failed to verify Nazim-e-Taleemaat permission (${npErr.message}).`
            };
          }
          if (!demoNazimPermissions[options.requiredNazimPermission]) {
            return {
              authorized: false,
              error: `42501 Access Denied: Nazim-e-Taleemaat permission "${options.requiredNazimPermission}" is disabled.`
            };
          }
        } else if (nazimPermRow) {
          if (!nazimPermRow[options.requiredNazimPermission]) {
            return {
              authorized: false,
              error: `42501 Access Denied: Nazim-e-Taleemaat permission "${options.requiredNazimPermission}" is revoked by the President.`
            };
          }
        } else if (!DEFAULT_NAZIM_PERMISSIONS[options.requiredNazimPermission]) {
          return {
            authorized: false,
            error: `42501 Access Denied: Nazim-e-Taleemaat permission "${options.requiredNazimPermission}" is disabled by default.`
          };
        }
      }

      return {
        authorized: true,
        role: dbRole,
        userId: sessionUser.id,
        isLiveSession: true
      };
    } catch (err: any) {
      return {
        authorized: false,
        error: `Access Denied: Profile verification failed (${err?.message || 'database error'}).`
      };
    }
  }

  return {
    authorized: false,
    error: `Access Denied: Active authenticated or preview session required to ${options.actionLabel}.`
  };
}

function packTeacherLogNotes(log: {
  topic_covered: string;
  class_name?: string;
  class_name_hi?: string;
  class_name_ur?: string;
  teacher_name?: string;
  teacher_name_hi?: string;
  teacher_name_ur?: string;
  attendance_count?: number;
  notes?: string;
}): string {
  return `[JHBS_LOG]${JSON.stringify({
    topic_covered: log.topic_covered,
    class_name: log.class_name,
    class_name_hi: log.class_name_hi,
    class_name_ur: log.class_name_ur,
    teacher_name: log.teacher_name,
    teacher_name_hi: log.teacher_name_hi,
    teacher_name_ur: log.teacher_name_ur,
    attendance_count: log.attendance_count,
    notes: log.notes || ''
  })}`;
}

function unpackTeacherLogNotes(rawNotes?: string | null): Partial<TeacherClassLog> {
  const val = (rawNotes || '').trim();
  if (val.startsWith('[JHBS_LOG]')) {
    try {
      const parsed = JSON.parse(val.slice('[JHBS_LOG]'.length));
      if (parsed && typeof parsed === 'object') {
        return {
          topic_covered: parsed.topic_covered || 'Class Session',
          class_name: parsed.class_name,
          class_name_hi: parsed.class_name_hi,
          class_name_ur: parsed.class_name_ur,
          teacher_name: parsed.teacher_name,
          teacher_name_hi: parsed.teacher_name_hi,
          teacher_name_ur: parsed.teacher_name_ur,
          attendance_count: typeof parsed.attendance_count === 'number' ? parsed.attendance_count : undefined,
          notes: parsed.notes || ''
        };
      }
    } catch {
      // Fallback to raw text
    }
  }
  return {
    topic_covered: val ? val.split('\n')[0].slice(0, 120) : 'Scheduled Teaching Session',
    notes: val
  };
}

function maskStudentNamePII(name?: string): string {
  const raw = (name || '').trim();
  if (!raw) return 'Student Record Protected';
  return raw
    .split(/\s+/)
    .map(part => (part.length <= 1 ? '*' : `${part[0]}${'*'.repeat(Math.min(part.length - 1, 4))}`))
    .join(' ');
}

async function authorizeFinanceAction(options: {
  actorRole?: string;
  actorContext?: FinanceActorContext;
  requiredPermission?: keyof Omit<AccountantPermissionConfig, 'id' | 'updated_by' | 'updated_at' | 'cloud_synced'>;
  presidentOnly?: boolean;
  actionLabel: string;
}): Promise<{
  authorized: boolean;
  role?: 'president' | 'accountant';
  userId?: string;
  isLiveSession?: boolean;
  error?: string;
}> {
  const rawRole = (options.actorRole || '').trim().toLowerCase();
  if (!rawRole || (rawRole !== 'president' && rawRole !== 'accountant')) {
    return {
      authorized: false,
      error: `Access Denied: Explicit authenticated President or authorized Accountant role is required for ${options.actionLabel}.`
    };
  }

  if (options.actorContext?.actorIsActive === false) {
    return {
      authorized: false,
      error: `Access Denied: Deactivated accounts cannot perform ${options.actionLabel}.`
    };
  }

  if (options.presidentOnly && rawRole !== 'president') {
    return {
      authorized: false,
      error: `Access Denied: Only the President may perform ${options.actionLabel}.`
    };
  }

  // Simulated Demo Preview Mode (strictly bounded by sessionStorage jh_preview_role)
  if (isDemoPreviewSession()) {
    const previewRole = (sessionStorage.getItem('jh_preview_role') || '').trim().toLowerCase();
    if (previewRole !== rawRole || (previewRole !== 'president' && previewRole !== 'accountant')) {
      return {
        authorized: false,
        error: `Access Denied: Active session role mismatch for ${options.actionLabel}.`
      };
    }
    if (options.presidentOnly && previewRole !== 'president') {
      return {
        authorized: false,
        error: `Access Denied: Only the President may perform ${options.actionLabel}.`
      };
    }
    if (
      previewRole === 'accountant' &&
      options.requiredPermission &&
      !demoAccountantPermissions[options.requiredPermission]
    ) {
      return {
        authorized: false,
        error: `Access Denied: Accountant permission "${options.requiredPermission}" is currently disabled by the President.`
      };
    }
    return {
      authorized: true,
      role: previewRole as 'president' | 'accountant',
      userId: options.actorContext?.actorUserId || `prf-${previewRole}-preview`,
      isLiveSession: false
    };
  }

  // Live Supabase Mode: NEVER trust client-provided role strings alone — verify session & public.profiles
  if (isSupabaseConfigured() && supabase) {
    let sessionUser: any = null;
    try {
      const sessRes = await supabase.auth?.getSession?.();
      sessionUser = sessRes?.data?.session?.user || null;
    } catch {
      sessionUser = null;
    }

    if (!sessionUser?.id) {
      return {
        authorized: false,
        error: `Access Denied: Active authenticated institutional session is required for ${options.actionLabel}.`
      };
    }

    if (options.actorContext?.actorUserId && options.actorContext.actorUserId !== sessionUser.id) {
      return {
        authorized: false,
        error: `Access Denied: Authenticated user identity mismatch for ${options.actionLabel}.`
      };
    }

    try {
      const { data: profileRow, error: profileErr } = await supabase
        .from('profiles')
        .select('id, role, is_active, full_name')
        .eq('id', sessionUser.id)
        .maybeSingle();

      if (profileErr || !profileRow) {
        return {
          authorized: false,
          error: `Access Denied: Could not verify your institutional profile from Supabase (${profileErr?.message || 'profile not found'}).`
        };
      }

      if (profileRow.is_active !== true) {
        return {
          authorized: false,
          error: `Access Denied: Your institutional profile is inactive.`
        };
      }

      const dbRole = String(profileRow.role || '').trim().toLowerCase();
      if (dbRole !== 'president' && dbRole !== 'accountant') {
        return {
          authorized: false,
          error: `Access Denied: Database role "${dbRole || 'unknown'}" is not authorized for ${options.actionLabel}.`
        };
      }

      if (options.presidentOnly && dbRole !== 'president') {
        return {
          authorized: false,
          error: `Access Denied: Only an active President may perform ${options.actionLabel}.`
        };
      }

      if (dbRole === 'accountant' && options.requiredPermission) {
        const { data: permRow, error: permErr } = await supabase
          .from('accountant_permissions')
          .select('*')
          .limit(1)
          .maybeSingle();

        if (permErr) {
          if (!isMissingTableOrRpcError(permErr)) {
            return {
              authorized: false,
              error: `Access Denied: Could not verify Accountant permission matrix (${permErr.message}).`
            };
          }
          if (!demoAccountantPermissions[options.requiredPermission]) {
            return {
              authorized: false,
              error: `Access Denied: Accountant permission "${options.requiredPermission}" is disabled.`
            };
          }
        } else if (permRow) {
          if (!permRow[options.requiredPermission]) {
            return {
              authorized: false,
              error: `Access Denied: Accountant permission "${options.requiredPermission}" is disabled in institutional policy.`
            };
          }
        } else if (!DEFAULT_ACCOUNTANT_PERMISSIONS[options.requiredPermission]) {
          return {
            authorized: false,
            error: `Access Denied: Accountant permission "${options.requiredPermission}" is disabled by default.`
          };
        }
      }

      return {
        authorized: true,
        role: dbRole as 'president' | 'accountant',
        userId: sessionUser.id,
        isLiveSession: true
      };
    } catch (err: any) {
      return {
        authorized: false,
        error: `Access Denied: Institutional profile verification failed (${err?.message || 'database error'}).`
      };
    }
  }

  return {
    authorized: false,
    error: `Access Denied: No active authenticated session or preview session available for ${options.actionLabel}.`
  };
}

// Helper to validate UUID format
const isUuid = (val?: string | null): boolean => !!val && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(val);

// Helper to generate RFC4122 v4 compliant UUID for PostgreSQL primary keys
const generateSecureUUID = (): string => {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    try {
      return crypto.randomUUID();
    } catch {
      // Fallback to RFC4122 compliant v4 generator
    }
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
};

export const supabaseDataService = {
  // COURSES
  async getCourses(): Promise<{ data: Course[]; isLive: boolean; error?: string }> {
    if (!isSupabaseConfigured() || !supabase) {
      return { data: OFFICIAL_COURSES, isLive: false };
    }
    try {
      const { data, error } = await supabase
        .from('courses')
        .select('*');

      if (error) {
        return { data: OFFICIAL_COURSES, isLive: false, error: `Database error [${error.code}]: ${error.message}` };
      }
      if (!data || data.length === 0) {
        return { data: OFFICIAL_COURSES, isLive: true };
      }
      return { data: OFFICIAL_COURSES, isLive: true };
    } catch (err: any) {
      return { data: OFFICIAL_COURSES, isLive: false, error: err?.message };
    }
  },

  // PUBLIC TIMETABLE (Sanitized - strips internal meeting links for non-authenticated public users)
  async getPublicTimetable(): Promise<ClassItem[]> {
    if (!isSupabaseConfigured() || !supabase) {
      return INITIAL_CLASSES.map(cls => ({
        ...cls,
        meeting_link: undefined
      }));
    }
    const demoFallback = isDemoPreviewSession();
    try {
      // Query sanitized columns only — never select meeting_link for public consumption
      const { data, error } = await supabase
        .from('classes')
        .select('id, course_id, course_name, course_name_urdu, group_name, teacher_name, teacher_name_urdu, class_type, room_location, schedule_days, start_time, end_time, status');

      if (error) {
        console.error('[getPublicTimetable] cloud read failed:', error.message);
        return demoFallback ? INITIAL_CLASSES.map(cls => ({ ...cls, meeting_link: undefined })) : [];
      }
      if (!data || data.length === 0) {
        return demoFallback ? INITIAL_CLASSES.map(cls => ({ ...cls, meeting_link: undefined })) : [];
      }

      const dayNames = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

      return data.map((item: any) => {
        const fallback = INITIAL_CLASSES.find(c => c.id === item.id);
        const isAlima = item.course_id === 'alima-course' || !!item.is_alima_only || item.id?.includes('alim');
        
        // Convert numeric or string days
        let formattedDays: string[] = ['Monday', 'Wednesday'];
        if (Array.isArray(item.schedule_days) && item.schedule_days.length > 0) {
          if (typeof item.schedule_days[0] === 'number') {
            formattedDays = item.schedule_days.map((d: number) => dayNames[d - 1] || 'Mon');
          } else {
            formattedDays = item.schedule_days;
          }
        }

        const timeStr = item.start_time && item.end_time 
          ? `${item.start_time.slice(0, 5)} - ${item.end_time.slice(0, 5)}`
          : (item.start_time || item.schedule_time || fallback?.schedule_time || '10:00 AM');

        return {
          id: item.id,
          name: item.group_name || item.course_name || fallback?.name || 'Class',
          name_ur: item.course_name_urdu || fallback?.name_ur || item.group_name || 'کلاس',
          course_id: item.course_id || fallback?.course_id || 'core',
          teacher_id: item.teacher_id || fallback?.teacher_id || 'tch-01',
          teacher_name: item.teacher_name || fallback?.teacher_name || 'Assigned Instructor',
          teacher_name_ur: item.teacher_name_urdu || fallback?.teacher_name_ur || 'معلم صاحب',
          class_type: item.class_type || 'online',
          schedule_days: formattedDays,
          schedule_time: timeStr,
          status: item.status || 'scheduled',
          is_alima_only: isAlima,
          room_number: item.room_location || fallback?.room_number
        };
      });
    } catch (err: any) {
      console.error('[getPublicTimetable] cloud read error:', err?.message || err);
      return demoFallback ? INITIAL_CLASSES.map(cls => ({ ...cls, meeting_link: undefined })) : [];
    }
  },

  // AUTHENTICATED CLASSES (with access control)
  async getClasses(options?: CloudReadOptions): Promise<ClassItem[]> {
    if (!isSupabaseConfigured() || !supabase) return [...demoClasses];
    const demoMode = isDemoPreviewSession();
    try {
      // Query explicit permitted columns only (meeting_link is revoked from table SELECT and resolved strictly via RPC)
      const { data, error } = await supabase
        .from('classes')
        .select('id, course_id, course_name, course_name_urdu, group_name, teacher_id, teacher_name, teacher_name_urdu, class_type, room_location, date, start_time, end_time, schedule_days, status, created_at, updated_at');

      if (error) {
        handleCloudReadError('getClasses', error, options);
        return demoMode ? [...demoClasses] : [];
      }
      if (!data || data.length === 0) {
        return demoMode ? [...demoClasses] : [];
      }

      const dayNames = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

      const remoteList = data.map((item: any) => {
        const fallback = demoClasses.find(c => c.id === item.id) || INITIAL_CLASSES.find(c => c.id === item.id);
        const isAlima = item.course_id === 'alima-course' || !!item.is_alima_only || item.id?.includes('alim');

        let formattedDays: string[] = ['Monday', 'Wednesday'];
        if (Array.isArray(item.schedule_days) && item.schedule_days.length > 0) {
          if (typeof item.schedule_days[0] === 'number') {
            formattedDays = item.schedule_days.map((d: number) => dayNames[d - 1] || 'Mon');
          } else {
            formattedDays = item.schedule_days;
          }
        }

        const timeStr = item.start_time && item.end_time 
          ? `${item.start_time.slice(0, 5)} - ${item.end_time.slice(0, 5)}`
          : (item.start_time || item.schedule_time || fallback?.schedule_time || '10:00 AM');

        return {
          id: item.id,
          name: item.group_name || item.course_name || fallback?.name || 'Class',
          name_ur: item.course_name_urdu || fallback?.name_ur || item.group_name || 'کلاس',
          course_id: item.course_id || fallback?.course_id || 'core',
          teacher_id: item.teacher_id || (demoMode ? (fallback?.teacher_id || 'tch-01') : ''),
          teacher_name: item.teacher_name || fallback?.teacher_name || 'Assigned Instructor',
          teacher_name_ur: item.teacher_name_urdu || fallback?.teacher_name_ur || 'معلم صاحب',
          class_type: item.class_type || 'hybrid',
          schedule_days: formattedDays,
          schedule_time: timeStr,
          // Direct table query never exposes live meeting links; links are resolved via get_class_meeting_link RPC
          meeting_link: isDemoPreviewSession() ? fallback?.meeting_link : undefined,
          status: item.status || 'scheduled',
          is_alima_only: isAlima,
          room_number: item.room_location || fallback?.room_number,
          description: fallback?.description,
          description_ur: fallback?.description_ur,
          start_date: fallback?.start_date,
          end_date: fallback?.end_date,
          capacity: fallback?.capacity,
          is_active: fallback?.is_active ?? (item.status !== 'cancelled')
        };
      });

      if (!demoMode) {
        return remoteList;
      }

      // Demo preview only: merge custom local classes not yet in remote DB
      const remoteIds = new Set(remoteList.map(r => r.id));
      const customLocalClasses = demoClasses.filter(c => !remoteIds.has(c.id));
      return [...customLocalClasses, ...remoteList];
    } catch (err: any) {
      if (err instanceof Error && err.message.startsWith('getClasses cloud read failed:')) throw err;
      handleCloudReadError('getClasses', err, options);
      return demoMode ? [...demoClasses] : [];
    }
  },

  // PRESIDENTIAL CLASS CREATION & MANAGEMENT (Custom Extra Classes)
  async createClass(
    classData: {
      name: string;
      name_hi?: string;
      name_ur: string;
      class_type: 'online' | 'offline' | 'hybrid';
      course_id?: string;
      teacher_id: string;
      teacher_name: string;
      teacher_name_ur?: string;
      description?: string;
      description_hi?: string;
      description_ur?: string;
      schedule_days: (WeekdayName | string)[];
      start_time: string;
      end_time: string;
      start_date?: string;
      end_date?: string;
      capacity?: number;
      is_active: boolean;
      room_number?: string;
      meeting_link?: string;
    },
    caller?: { role?: string; fullName?: string }
  ): Promise<{ success: boolean; data?: ClassItem; isDemo?: boolean; isLive?: boolean; error?: string }> {
    const auth = await authorizeAcademicOrAdminAction({
      actorRole: caller?.role,
      allowedRoles: ['president'],
      actionLabel: 'create or configure classes'
    });
    if (!auth.authorized) {
      return {
        success: false,
        error: auth.error || `Authorization Error [42501]: Only the President of JAMIA HASSAN BIN SABIT is authorized to create and configure new classes.`
      };
    }

    if (!classData.name?.trim()) {
      return { success: false, error: 'Class Name (English) is required.' };
    }
    if (!classData.name_ur?.trim()) {
      return { success: false, error: 'Class Name (Urdu) is required.' };
    }
    if (!classData.teacher_id) {
      return { success: false, error: 'An assigned instructor is required.' };
    }

    // Format schedule time string
    const scheduleTimeStr = classData.start_time && classData.end_time
      ? `${classData.start_time} - ${classData.end_time}`
      : '10:00 AM - 11:30 AM';

    const cleanCourseId = classData.course_id && classData.course_id !== 'none' ? classData.course_id : 'specialized-course';
    const isAlimaOnly = cleanCourseId === 'alima-course' || classData.name.toLowerCase().includes('alima') || classData.name_ur.includes('عالمہ');

    // Generate custom class ID
    const sanitizedPrefix = classData.name.toLowerCase().replace(/[^a-z0-9]/g, '-').slice(0, 15);
    const newClassId = `cls-${sanitizedPrefix}-${Date.now().toString().slice(-4)}`;

    const newClass: ClassItem = {
      id: newClassId,
      name: classData.name.trim(),
      name_hi: classData.name_hi?.trim(),
      name_ur: classData.name_ur.trim(),
      course_id: cleanCourseId,
      teacher_id: classData.teacher_id,
      teacher_name: classData.teacher_name,
      teacher_name_ur: classData.teacher_name_ur || classData.teacher_name,
      class_type: classData.class_type,
      schedule_days: classData.schedule_days.length > 0 ? classData.schedule_days : ['Monday', 'Wednesday'],
      schedule_time: scheduleTimeStr,
      start_time: classData.start_time,
      end_time: classData.end_time,
      start_date: classData.start_date,
      end_date: classData.end_date,
      description: classData.description,
      description_hi: classData.description_hi,
      description_ur: classData.description_ur,
      capacity: classData.capacity || 40,
      is_active: classData.is_active,
      status: classData.is_active ? 'scheduled' : 'cancelled',
      is_alima_only: isAlimaOnly,
      room_number: classData.class_type === 'offline' ? classData.room_number : undefined,
      meeting_link: classData.class_type === 'online' ? classData.meeting_link : undefined
    };

    // Live authenticated mode: save to cloud first; never report success on failure
    if (isSupabaseConfigured() && supabase && !isDemoPreviewSession()) {
      try {
        const { error: dbError } = await supabase
          .from('classes')
          .insert({
            id: newClass.id,
            course_id: cleanCourseId,
            group_name: newClass.name,
            course_name: newClass.name,
            course_name_urdu: newClass.name_ur,
            teacher_id: newClass.teacher_id,
            teacher_name: newClass.teacher_name,
            teacher_name_urdu: newClass.teacher_name_ur,
            class_type: newClass.class_type,
            room_location: newClass.room_number || null,
            schedule_days: newClass.schedule_days,
            start_time: newClass.start_time || '10:00:00',
            end_time: newClass.end_time || '11:30:00',
            status: newClass.status
          });

        if (dbError) {
          return { success: false, error: `Failed to save class [${dbError.code || 'ERR'}]: ${dbError.message}` };
        }

        demoClasses.unshift(newClass);
        persistClasses();
        return { success: true, data: newClass, isLive: true };
      } catch (err: any) {
        return { success: false, error: `Failed to save class: ${err?.message || 'Network error'}` };
      }
    }

    // Demo preview / offline mode only
    demoClasses.unshift(newClass);
    persistClasses();
    return { success: true, data: newClass, isDemo: true };
  },

  // UPDATE / DEACTIVATE / ARCHIVE CLASS
  async updateClass(
    classId: string,
    updates: Partial<ClassItem>,
    caller?: { role?: string; fullName?: string }
  ): Promise<{ success: boolean; data?: ClassItem; isDemo?: boolean; error?: string }> {
    const auth = await authorizeAcademicOrAdminAction({
      actorRole: caller?.role,
      allowedRoles: ['president'],
      actionLabel: 'modify class configurations'
    });
    if (!auth.authorized) {
      return {
        success: false,
        error: auth.error || `Authorization Error [42501]: Only the President can modify class configurations.`
      };
    }

    const index = demoClasses.findIndex(c => c.id === classId);

    if (isSupabaseConfigured() && supabase && !isDemoPreviewSession()) {
      try {
        const payload: any = {};
        if (updates.name) payload.group_name = updates.name;
        if (updates.name_ur) payload.course_name_urdu = updates.name_ur;
        if (updates.teacher_id) payload.teacher_id = updates.teacher_id;
        if (updates.teacher_name) payload.teacher_name = updates.teacher_name;
        if (updates.teacher_name_ur) payload.teacher_name_urdu = updates.teacher_name_ur;
        if (updates.class_type) payload.class_type = updates.class_type;
        if (updates.room_number !== undefined) payload.room_location = updates.room_number;
        if (updates.status) payload.status = updates.status;

        const { error } = await supabase
          .from('classes')
          .update(payload)
          .eq('id', classId);

        if (error) {
          return { success: false, error: `Failed to update class [${error.code || 'ERR'}]: ${error.message}` };
        }

        if (index !== -1) {
          demoClasses[index] = { ...demoClasses[index], ...updates };
          persistClasses();
        }
        return { success: true, data: index !== -1 ? demoClasses[index] : ({ id: classId, ...updates } as ClassItem) };
      } catch (err: any) {
        return { success: false, error: `Failed to update class: ${err?.message || 'Network error'}` };
      }
    }

    if (index === -1) {
      return { success: false, error: 'Class not found.' };
    }
    demoClasses[index] = {
      ...demoClasses[index],
      ...updates
    };
    persistClasses();
    return { success: true, data: demoClasses[index], isDemo: true };
  },

  // ENROLL STUDENT IN CLASS
  async enrollStudentInClass(
    classId: string,
    studentId: string,
    caller?: { role?: string; fullName?: string }
  ): Promise<{ success: boolean; isDemo?: boolean; error?: string }> {
    const auth = await authorizeAcademicOrAdminAction({
      actorRole: caller?.role,
      allowedRoles: ['president', 'nazim_e_taleemaat'],
      actionLabel: 'enroll students in classes'
    });
    if (!auth.authorized) {
      return {
        success: false,
        error: auth.error || `Authorization Error [42501]: Enrollment requires Presidential or Academic Dean authority.`
      };
    }

    const targetStudent = demoStudents.find(s => s.id === studentId) || INITIAL_STUDENTS.find(s => s.id === studentId);
    if (!targetStudent) {
      return { success: false, error: 'Student record not found.' };
    }

    const alreadyEnrolled = demoClassEnrollments.some(e => e.class_id === classId && e.student_id === studentId);
    if (alreadyEnrolled) {
      return { success: false, error: 'Student is already enrolled in this class.' };
    }

    const newEnrollment: ClassEnrollment = {
      id: `enr-${classId}-${studentId}-${Date.now().toString().slice(-4)}`,
      class_id: classId,
      student_id: studentId,
      student_name: targetStudent.name,
      student_name_ur: targetStudent.name_ur,
      student_reg: targetStudent.student_registration_no,
      father_name: targetStudent.father_name,
      father_name_ur: targetStudent.father_name_ur,
      status: 'active',
      enrolled_at: new Date().toISOString(),
      is_alima: targetStudent.is_alima
    };

    if (isSupabaseConfigured() && supabase && !isDemoPreviewSession()) {
      try {
        const enrUuid = generateSecureUUID();
        let { error: insErr } = await supabase
          .from('class_enrollments')
          .insert({
            id: enrUuid,
            class_id: classId,
            student_id: studentId,
            status: 'active'
          });
        if (insErr && String(insErr.code || '') === '42703') {
          // Verified Prod schema omits class_enrollments.status column — retry without it
          const retry = await supabase
            .from('class_enrollments')
            .insert({
              id: enrUuid,
              class_id: classId,
              student_id: studentId
            });
          insErr = retry.error;
        }
        if (insErr) {
          return { success: false, error: `Enrollment failed [${insErr.code || 'ERR'}]: ${insErr.message}` };
        }
        demoClassEnrollments.push(newEnrollment);
        persistEnrollments();
        return { success: true, isDemo: false };
      } catch (err: any) {
        return { success: false, error: `Enrollment failed: ${err?.message || 'Network error'}` };
      }
    }

    demoClassEnrollments.push(newEnrollment);
    persistEnrollments();

    return { success: true, isDemo: true };
  },

  // SECURE MEETING LINK RESOLUTION
  async getClassMeetingLink(
    classId: string, 
    studentId?: string, 
    teacherId?: string,
    userRole?: string
  ): Promise<{ link: string | null; isDemo?: boolean; error?: string }> {
    // 1. Boundary check: Alima class strict female segregation
    const targetClass = INITIAL_CLASSES.find(c => c.id === classId);
    const isAlimaClass = Boolean(targetClass?.is_alima_only || targetClass?.course_id === 'alima-course');
    if (isAlimaClass) {
      if (userRole === 'teacher') {
        return { 
          link: null, 
          error: 'Access denied: Male faculty cannot access Banat/Alima classroom meetings. Restricted to female Alima teachers.' 
        };
      }
      if (userRole === 'nazim_e_taleemaat') {
        return {
          link: null,
          error: 'Access denied: Female Alima live classes are restricted to female faculty and enrolled female students under strict Purdah protocols.'
        };
      }
    }

    // If in demo preview mode, simulate verified resolution according to role
    if (isDemoPreviewSession()) {
      const matched = INITIAL_CLASSES.find(c => c.id === classId);
      return { 
        link: matched?.meeting_link || 'https://meet.google.com/hbn-tafs-live', 
        isDemo: true 
      };
    }

    if (!isSupabaseConfigured() || !supabase) {
      return { link: null, error: 'Database connection unconfigured' };
    }

    try {
      // Attempt secure RPC call on live Supabase
      const { data: rpcLink, error: rpcErr } = await supabase.rpc('get_class_meeting_link', {
        p_class_id: classId
      });

      if (rpcErr) {
        // Disambiguate authorization rejection (42501) vs technical / infrastructure error
        const isAuthError = rpcErr.code === '42501' || rpcErr.message?.toLowerCase().includes('denied') || rpcErr.message?.toLowerCase().includes('purdah');
        return { 
          link: null, 
          error: isAuthError 
            ? `Authorization denied [42501]: ${rpcErr.message}` 
            : `Meeting link RPC unavailable [${rpcErr.code || 'ERR'}]: ${rpcErr.message} (Note: Class enrollment and schedule access remain intact).` 
        };
      }

      // Check availability and response shape:
      let linkValue: string | null = null;
      if (typeof rpcLink === 'string' && rpcLink.trim().length > 0) {
        linkValue = rpcLink.trim();
      } else if (rpcLink && typeof rpcLink === 'object' && typeof (rpcLink as any).meeting_link === 'string') {
        linkValue = (rpcLink as any).meeting_link.trim();
      }

      if (linkValue) {
        return { link: linkValue };
      }

      return { link: null, error: 'No live meeting link registered for this class.' };
    } catch (err: any) {
      return { 
        link: null, 
        error: `RPC communication error: ${err?.message || 'Network unreachable'} (Note: Class enrollment and schedule access remain intact).` 
      };
    }
  },

  // ADMISSIONS FETCH
  async getAdmissions(options?: CloudReadOptions): Promise<AdmissionApplication[]> {
    let remoteAdmissions: AdmissionApplication[] = [];
    const demoMode = isDemoPreviewSession() || !isSupabaseConfigured() || !supabase;

    if (!demoMode && supabase) {
      try {
        const { data, error } = await supabase
          .from('admissions')
          .select('*')
          .order('created_at', { ascending: false });

        if (!error && data && data.length > 0) {
          remoteAdmissions = data.map((item: any) => {
            const courseObj = OFFICIAL_COURSES.find(c => c.id === (item.course_selection || item.course_id));
            return {
              id: item.id,
              application_no: item.application_no || `JH-${String(item.id).slice(0, 8)}`,
              applicant_name: item.student_name || item.applicant_name || 'Applicant',
              father_name: item.father_name || '',
              email: item.email || '',
              phone: item.phone || '',
              gender: ((item.gender?.toLowerCase() === 'female') ? 'female' : 'male') as 'male' | 'female',
              course_id: item.course_selection || item.course_id || 'deeniyat',
              course_name: courseObj ? courseObj.name : (item.course_name || 'Diniyat'),
              requested_level: item.requested_level || 'Year 1',
              previous_education: item.previous_education || '',
              status: item.status || 'pending',
              reviewed_by: item.reviewed_by,
              decision_notes: item.remarks || item.decision_notes,
              applied_at: item.created_at || item.applied_at || new Date().toISOString()
            };
          });
        }
      } catch (err: any) {
        handleCloudReadError('getAdmissions', err, options);
        return [];
      }

      // Live mode: never mix demo or cached local admissions into production list
      return remoteAdmissions.sort(
        (a, b) => new Date(b.applied_at).getTime() - new Date(a.applied_at).getTime()
      );
    }

    // Demo preview / offline only: merge baseline fallbacks, local submissions, and remote records
    const combinedMap = new Map<string, AdmissionApplication>();
    for (const fb of this.getAdmissionsFallbacks()) {
      combinedMap.set(fb.id, fb);
    }
    for (const local of demoAdmissions) {
      combinedMap.set(local.id, local);
    }
    for (const rem of remoteAdmissions) {
      combinedMap.set(rem.id, rem);
    }

    return Array.from(combinedMap.values()).sort(
      (a, b) => new Date(b.applied_at).getTime() - new Date(a.applied_at).getTime()
    );
  },

  getAdmissionsFallbacks(): AdmissionApplication[] {
    return [
      {
        id: 'adm-101',
        application_no: 'JH-ADM-2026-100101',
        applicant_name: 'Muhammad Umar Farooq',
        father_name: 'Farooq Ahmad',
        email: 'demo-applicant-101@demo.invalid',
        phone: '',
        gender: 'male',
        course_id: 'deeniyat',
        course_name: 'Diniyat',
        requested_level: 'Year 1',
        previous_education: 'Nazra-ul-Quran Completed | Preferred Mode: Both',
        status: 'pending',
        applied_at: new Date(Date.now() - 86400000 * 2).toISOString()
      },
      {
        id: 'adm-102',
        application_no: 'JH-ADM-2026-100102',
        applicant_name: 'Zainab Bint Tariq',
        father_name: 'Tariq Mahmood',
        email: 'demo-applicant-102@demo.invalid',
        phone: '',
        gender: 'female',
        course_id: 'alima-course',
        course_name: '5-Year Alima Course for Women',
        requested_level: 'Level 1: I’dadiyah',
        previous_education: 'Matriculation & Nazra Quran | Preferred Mode: Online Only',
        status: 'under_review',
        applied_at: new Date(Date.now() - 86400000 * 4).toISOString()
      }
    ];
  },

  // ADMISSION SUBMISSION (Strict Error Propagation & Real Schema Alignment)
  async submitAdmission(application: Omit<AdmissionApplication, 'id' | 'applied_at' | 'status'>): Promise<{ success: boolean; id?: string; isDemo?: boolean; error?: string }> {
    if (!application.applicant_name?.trim() || !application.father_name?.trim() || !application.email?.trim() || !application.phone?.trim()) {
      return { success: false, error: 'Missing required admission fields (Name, Father Name, Email, Phone)' };
    }

    // Generate client-side UUID and formal application number
    const admissionId = generateSecureUUID();
    const applicationNo = `JH-ADM-${new Date().getFullYear()}-${Math.floor(100000 + Math.random() * 900000)}`;

    // Real DB constraints mapping:
    // 1. admissions_gender_check requires capitalized 'Male' or 'Female'
    const normalizedGender = (application.gender === 'female' || (application.gender as string)?.toLowerCase() === 'female') ? 'Female' : 'Male';
    // 2. course_selection maps to verified courses.id (deeniyat, alima-course, etc.)
    const courseSelection = application.course_id || 'deeniyat';

    const localRecord: AdmissionApplication = {
      id: admissionId,
      application_no: applicationNo,
      applicant_name: application.applicant_name.trim(),
      father_name: application.father_name.trim(),
      email: application.email.trim(),
      phone: application.phone.trim(),
      gender: application.gender,
      course_id: courseSelection,
      course_name: application.course_name,
      requested_level: application.requested_level,
      previous_education: application.previous_education,
      status: 'pending',
      applied_at: new Date().toISOString()
    };

    // Demo preview / offline only: persist to local admissions store
    if (isDemoPreviewSession() || !isSupabaseConfigured() || !supabase) {
      demoAdmissions = [localRecord, ...demoAdmissions.filter(a => a.id !== admissionId)];
      persistAdmissions();
      return { success: true, id: applicationNo, isDemo: true };
    }

    try {
      // Real database insertion payload matching actual Supabase admissions schema:
      // CRITICAL FIX FOR 42501:
      // We do NOT call .select('id') here! Calling .select() instructs PostgREST to append RETURNING id,
      // which triggers PostgreSQL's SELECT RLS policy. Because public anonymous users are strictly
      // restricted from SELECTing admissions data (to protect applicants' privacy), RETURNING triggers 42501.
      // Pure INSERT without .select() evaluates only the INSERT RLS policy, returning HTTP 201 Created.
      const dbPayload: Record<string, any> = {
        id: admissionId,
        application_no: applicationNo,
        course_selection: courseSelection,
        student_name: application.applicant_name.trim(),
        father_name: application.father_name.trim(),
        email: application.email.trim(),
        phone: application.phone.trim(),
        gender: normalizedGender,
        previous_education: application.previous_education || null,
        status: 'pending',
        created_at: new Date().toISOString()
      };

      const { error } = await supabase
        .from('admissions')
        .insert([dbPayload]);

      if (error) {
        console.error('[submitAdmission database insertion error]:', error);
        return { 
          success: false, 
          error: `Database insertion error [${error.code || 'ERR'}]: ${error.message}` 
        };
      }

      demoAdmissions = [localRecord, ...demoAdmissions.filter(a => a.id !== admissionId)];
      persistAdmissions();
      return { success: true, id: applicationNo };
    } catch (err: any) {
      return { 
        success: false, 
        error: `Submission failed: ${err?.message || 'Network error'}` 
      };
    }
  },

  // ADMISSION REVIEW (Strict Error Propagation & Role Segregation)
  async reviewAdmission(
    id: string, 
    status: 'accepted' | 'rejected' | 'under_review' | 'interview_scheduled', 
    notes?: string, 
    reviewerName?: string,
    callerRole?: string
  ): Promise<{ success: boolean; isDemo?: boolean; error?: string }> {
    // Institutional role boundary & President-controlled Nazim permission check:
    if (callerRole === 'nazim_e_taleemaat') {
      if (status === 'accepted' || status === 'rejected') {
        return {
          success: false,
          error: '42501: Final admission acceptance or rejection requires President authorization. Nazim-e-Taleemaat is restricted to academic evaluation and recommendations (under_review, interview_scheduled).'
        };
      }
      const nazimAuth = await authorizeAcademicOrAdminAction({
        actorRole: callerRole,
        allowedRoles: ['president', 'nazim_e_taleemaat'],
        requiredNazimPermission: 'can_review_admissions_academic',
        actionLabel: 'submit academic admission evaluations'
      });
      if (!nazimAuth.authorized) {
        return { success: false, error: nazimAuth.error };
      }
    } else if (callerRole !== 'president') {
      return {
        success: false,
        error: '42501: Only President or permitted Nazim-e-Taleemaat may review admission applications.'
      };
    }

    const applyLocalReview = () => {
      demoAdmissions = demoAdmissions.map(item =>
        item.id === id
          ? { ...item, status, decision_notes: notes || item.decision_notes, reviewed_by: reviewerName || item.reviewed_by }
          : item
      );
      persistAdmissions();
    };

    // Demo preview / offline only: update local store
    if (isDemoPreviewSession() || !isSupabaseConfigured() || !supabase) {
      applyLocalReview();
      return { success: true, isDemo: true };
    }

    try {
      const { error: rpcErr } = await supabase.rpc('review_admission_application', {
        p_admission_id: id,
        p_status: status,
        p_decision_notes: notes || ''
      });

      if (rpcErr) {
        return {
          success: false,
          error: `Database rejected admission review [${rpcErr.code || 'ERR'}]: ${rpcErr.message}`
        };
      }

      applyLocalReview();
      return { success: true };
    } catch (err: any) {
      return { success: false, error: `Review operation failed: ${err?.message || 'Unknown network error'}` };
    }
  },

  // ====================================================================
  // INSTITUTIONAL FACULTY & STAFF GOVERNANCE (SOLE PRESIDENT AUTHORITY)
  // ====================================================================

  async getTeachers(callerRole?: string, options?: CloudReadOptions): Promise<Teacher[]> {
    const canSeeContactPII = (callerRole || '').trim().toLowerCase() === 'president';
    const sanitizeTeacherRow = (t: Teacher): Teacher => ({
      ...t,
      email: canSeeContactPII ? t.email : '',
      phone: canSeeContactPII ? t.phone : ''
    });

    if (isSupabaseConfigured() && supabase && !isDemoPreviewSession()) {
      try {
        // Explicitly query verified public directory fields only — strictly omit profile_id, employee_code, and non-existent teachers.is_active
        const { data, error } = await supabase
          .from('teachers')
          .select('id, name, name_urdu, qualification, qualification_urdu, specialization, is_online_teacher, is_offline_teacher, is_alima_teacher, avatar_url');
        if (error) {
          handleCloudReadError('getTeachers', error, options);
          return [];
        }
        // Live mode: return database teachers only, do not pad with demo faculty
        return (data || []).map((r: any) => sanitizeTeacherRow({
          id: r.id,
          profile_id: '',
          employee_id: '',
          name: r.name || 'Teacher',
          name_ur: r.name_urdu || r.name || '',
          specialization: r.specialization || '',
          specialization_ur: r.specialization || '',
          is_alima_teacher: Boolean(r.is_alima_teacher),
          is_active: true,
          avatar_url: r.avatar_url || undefined,
          phone: '',
          email: '',
          qualification: r.qualification || '',
          qualification_ur: r.qualification_urdu || r.qualification || ''
        } as Teacher));
      } catch (err: any) {
        if (err instanceof Error && err.message.startsWith('getTeachers cloud read failed:')) throw err;
        handleCloudReadError('getTeachers', err, options);
        return [];
      }
    }
    return demoTeachers.map(sanitizeTeacherRow);
  },

  async hireTeacher(
    data: {
      name: string;
      name_ur?: string;
      specialization: string;
      specialization_ur?: string;
      employee_id?: string;
      is_alima_teacher?: boolean;
      notes?: string;
    },
    actorRole?: string
  ): Promise<{ success: boolean; teacher?: Teacher; error?: string }> {
    const auth = await authorizeAcademicOrAdminAction({
      actorRole,
      allowedRoles: ['president'],
      actionLabel: 'hire or appoint teachers'
    });
    if (!auth.authorized) {
      return {
        success: false,
        error: auth.error || '42501: Only the President of JAMIA HASSAN BIN SABIT is authorized to hire, appoint, or onboard teachers and faculty staff.'
      };
    }

    if (!data.name?.trim() || !data.specialization?.trim()) {
      return { success: false, error: 'Teacher name and specialization are required.' };
    }

    const teacherId = `tch-${Date.now().toString().slice(-4)}`;
    const empId = data.employee_id?.trim() || `EMP-${Math.floor(100 + Math.random() * 900)}`;
    const profId = `prf-${teacherId}`;

    const newTeacher: Teacher = {
      id: teacherId,
      profile_id: profId,
      employee_id: empId,
      name: data.name.trim(),
      name_ur: data.name_ur?.trim() || data.name.trim(),
      specialization: data.specialization.trim(),
      specialization_ur: data.specialization_ur?.trim() || data.specialization.trim(),
      is_alima_teacher: !!data.is_alima_teacher,
      is_active: true,
      employment_status: 'active',
      appointed_by: 'Qari Muhammad Huzaifa Nawabi (President)',
      appointed_at: new Date().toISOString(),
      status_notes: data.notes || 'Formally appointed by President of JAMIA HASSAN BIN SABIT'
    };

    demoTeachers = [newTeacher, ...demoTeachers];
    persistTeachers();

    if (auth.isLiveSession && isSupabaseConfigured() && supabase) {
      try {
        await supabase.from('teachers').insert([{
          id: teacherId,
          profile_id: profId,
          employee_code: empId,
          name: newTeacher.name,
          name_urdu: newTeacher.name_ur,
          qualification: 'Alim / Fazil',
          qualification_urdu: 'عالم / فاضل',
          specialization: newTeacher.specialization,
          is_online_teacher: true,
          is_offline_teacher: true,
          is_alima_teacher: newTeacher.is_alima_teacher
        }]);
      } catch (err) {
        console.warn('[hireTeacher Supabase write warn]:', err);
      }
    }

    return { success: true, teacher: newTeacher };
  },

  async updateTeacherEmploymentStatus(
    teacherId: string,
    status: 'active' | 'suspended' | 'dismissed' | 'on_leave',
    reason?: string,
    actorRole?: string
  ): Promise<{ success: boolean; error?: string }> {
    const auth = await authorizeAcademicOrAdminAction({
      actorRole,
      allowedRoles: ['president'],
      actionLabel: 'modify faculty employment status'
    });
    if (!auth.authorized) {
      return {
        success: false,
        error: auth.error || '42501: Only the President of JAMIA HASSAN BIN SABIT is authorized to dismiss, remove, suspend, or change employment status of faculty staff.'
      };
    }

    const tIndex = demoTeachers.findIndex(t => t.id === teacherId);
    if (tIndex === -1) {
      return { success: false, error: 'Teacher record not found.' };
    }

    demoTeachers[tIndex] = {
      ...demoTeachers[tIndex],
      employment_status: status,
      is_active: status === 'active',
      status_notes: reason || `Employment status updated to ${status} by President`
    };
    persistTeachers();

    if (auth.isLiveSession && isSupabaseConfigured() && supabase) {
      try {
        await supabase
          .from('teachers')
          .update({ is_active: status === 'active' })
          .eq('id', teacherId);
      } catch (err) {
        console.warn('[updateTeacherEmploymentStatus Supabase write warn]:', err);
      }
    }

    return { success: true };
  },

  // CLASS ENROLLMENTS (Actual registered students enrolled per class)
  async getClassEnrollments(classId: string): Promise<{
    data: (ClassEnrollment & { student?: Student })[];
    isLive: boolean;
    isDemo: boolean;
    error?: string;
  }> {
    // 1. If connected to live Supabase, query assigned_class_roster or class_enrollments
    if (isSupabaseConfigured() && supabase && !isDemoPreviewSession()) {
      try {
        const { data: viewData, error: viewError } = await supabase
          .from('assigned_class_roster')
          .select('*')
          .eq('class_id', classId);

        if (!viewError && viewData && viewData.length > 0) {
          const mapped = viewData.map((row: any) => ({
            id: row.enrollment_id || `enr-${row.class_id}-${row.student_id}`,
            class_id: row.class_id,
            student_id: row.student_id,
            status: 'active' as const,
            enrolled_at: row.enrolled_at || new Date().toISOString(),
            student_name: row.student_name,
            student_name_ur: row.student_name,
            student_reg: row.student_id,
            father_name: row.father_name,
            is_alima: !!row.is_alima,
            student: {
              id: row.student_id,
              profile_id: row.student_id,
              student_registration_no: row.student_id,
              name: row.student_name,
              father_name: row.father_name,
              course_id: row.course_id,
              status: 'active' as const,
              is_alima: !!row.is_alima,
              enrollment_date: row.enrolled_at || '2026-08-01'
            }
          }));
          return { data: mapped, isLive: true, isDemo: false };
        }

        const { data: tableData, error: tableError } = await supabase
          .from('class_enrollments')
          .select('id, class_id, student_id, enrolled_at')
          .eq('class_id', classId);

        if (!tableError && tableData && tableData.length > 0) {
          const studentIds = tableData.map((t: any) => t.student_id);
          const { data: studentsData } = await supabase
            .from('students')
            .select('*')
            .in('id', studentIds);

          const studentMap = new Map((studentsData || []).map((s: any) => [s.id, s]));

          const mapped = tableData.map((row: any) => {
            const stObj: any = studentMap.get(row.student_id) || {};
            return {
              id: row.id,
              class_id: row.class_id,
              student_id: row.student_id,
              status: 'active' as const,
              enrolled_at: row.enrolled_at,
              student_name: stObj.name || row.student_id,
              student_reg: row.student_id,
              father_name: stObj.father_name,
              is_alima: !!stObj.is_alima,
              student: {
                id: row.student_id,
                profile_id: stObj.profile_id || row.student_id,
                student_registration_no: row.student_id,
                name: stObj.name || row.student_id,
                father_name: stObj.father_name,
                course_id: stObj.course_id || 'diniyat',
                status: stObj.status || 'active',
                is_alima: !!stObj.is_alima,
                enrollment_date: row.enrolled_at || '2026-08-01'
              }
            };
          });
          return { data: mapped, isLive: true, isDemo: false };
        }
      } catch (err: any) {
        console.warn(`[getClassEnrollments query error]:`, err);
      }
    }

    // 2. Demo & Fallback institutional registry (Strict class-to-student mapping with custom extra classes support)
    const enrollments = demoClassEnrollments.filter(e => e.class_id === classId);
    const populated = enrollments.map(enr => {
      const student = INITIAL_STUDENTS.find(s => s.id === enr.student_id);
      return {
        ...enr,
        student_name: student?.name || enr.student_name,
        student_name_ur: student?.name_ur || enr.student_name_ur,
        student_reg: student?.student_registration_no || enr.student_reg,
        father_name: student?.father_name || enr.father_name,
        father_name_ur: student?.father_name_ur || enr.father_name_ur,
        is_alima: student?.is_alima ?? enr.is_alima,
        student
      };
    });

    return {
      data: populated,
      isLive: false,
      isDemo: true,
      error: isDemoPreviewSession() ? undefined : 'Live Supabase unconfigured or no database records found; showing verified institutional registry.'
    };
  },

  // ATTENDANCE (Strict Error Propagation, Enrolled Student Integration & Real Database Operations)
  async getAttendance(classId: string, date?: string): Promise<AttendanceRecord[]> {
    const sessionDate = date || getKolkataCurrentDate();
    const key = `${classId}_${sessionDate}`;

    const targetCls = INITIAL_CLASSES.find(c => c.id === classId);
    const classMode: 'online' | 'offline' = targetCls?.class_type === 'online' 
      ? 'online' 
      : (targetCls?.class_type === 'offline' 
        ? 'offline' 
        : (classId.includes('online') || classId.includes('live') || classId.includes('spoken') ? 'online' : 'offline'));

    // Retrieve actual enrolled students for this class
    const enrollmentsResult = await this.getClassEnrollments(classId);
    const enrolledStudents = enrollmentsResult.data;

    const generateRoster = () => {
      return enrolledStudents.map((enr, idx) => ({
        id: `att-${classId}-${enr.student_id}-${sessionDate}`,
        class_id: classId,
        student_id: enr.student_id,
        student_name: enr.student_name || enr.student?.name || enr.student_id,
        date: sessionDate,
        attendance_date: sessionDate,
        status: 'present' as const,
        mode: classMode
      }));
    };

    // If strictly in client-side preview demo session, use persistent local storage
    if (isDemoPreviewSession()) {
      if (demoAttendanceStore[key] && demoAttendanceStore[key].length > 0) {
        const stored = [...demoAttendanceStore[key]];
        (stored as any).isDemo = true;
        (stored as any).isDatabase = false;
        return stored;
      }
      const initial = generateRoster();
      demoAttendanceStore[key] = initial;
      persistAttendanceStore(demoAttendanceStore);
      (initial as any).isDemo = true;
      (initial as any).isDatabase = false;
      return initial;
    }

    if (!isSupabaseConfigured() || !supabase) {
      if (demoAttendanceStore[key] && demoAttendanceStore[key].length > 0) {
        const stored = [...demoAttendanceStore[key]];
        (stored as any).isDemo = true;
        (stored as any).isDatabase = false;
        (stored as any).error = 'Database unconfigured: Operating in persistent browser preview mode.';
        return stored;
      }
      const initial = generateRoster();
      demoAttendanceStore[key] = initial;
      persistAttendanceStore(demoAttendanceStore);
      (initial as any).isDemo = true;
      (initial as any).isDatabase = false;
      (initial as any).error = 'Database unconfigured: Supabase environment credentials missing.';
      return initial;
    }

    try {
      // Query using real database column 'attendance_date'
      const { data, error } = await supabase
        .from('attendance_records')
        .select('*')
        .eq('class_id', classId)
        .eq('attendance_date', sessionDate);

      if (!error && data && data.length > 0) {
        const mapped: AttendanceRecord[] = data.map((row: any) => {
          const matchedEnr = enrolledStudents.find(e => e.student_id === row.student_id);
          const matchedStudent = INITIAL_STUDENTS.find(s => s.id === row.student_id);
          return {
            id: row.id,
            class_id: row.class_id,
            student_id: row.student_id,
            student_name: matchedEnr?.student_name || matchedStudent?.name || row.student_id,
            date: row.attendance_date,
            attendance_date: row.attendance_date,
            status: row.status,
            notes: row.remarks || undefined,
            remarks: row.remarks || undefined,
            recorded_by: row.marked_by || undefined,
            marked_by: row.marked_by || undefined,
            mode: classMode,
            is_corrected: row.remarks?.includes('[تصحیح') || false,
            created_at: row.created_at,
            updated_at: row.updated_at
          };
        });
        (mapped as any).isDatabase = true;
        (mapped as any).isDemo = false;
        return mapped;
      }

      // If no records in database for this date, provide initial roster
      const roster = generateRoster();
      (roster as any).isDatabase = false;
      (roster as any).isDemo = false;
      if (error) {
        (roster as any).error = `Database read error [${error.code}]: ${error.message}`;
        console.warn(`[getAttendance] Live database read returned [${error.code}]: ${error.message}`);
      }
      return roster;
    } catch (err: any) {
      const roster = generateRoster();
      (roster as any).isDatabase = false;
      (roster as any).isDemo = false;
      (roster as any).error = `Database connection exception: ${err?.message || 'Network error'}`;
      console.warn(`[getAttendance] Query exception:`, err);
      return roster;
    }
  },

  async markAttendance(
    records: AttendanceRecord[], 
    classInfo?: Partial<ClassItem>,
    caller?: { role?: string; teacherId?: string; fullName?: string }
  ): Promise<{ 
    success: boolean; 
    isDemo?: boolean; 
    error?: string; 
    count?: number; 
    notifications?: number;
    holidayWarning?: string;
  }> {
    const classId = records[0]?.class_id || classInfo?.id || 'general-class';
    const targetCls = INITIAL_CLASSES.find(c => c.id === classId);

    const auth = await authorizeAcademicOrAdminAction({
      actorRole: caller?.role,
      allowedRoles: ['president', 'nazim_e_taleemaat', 'teacher', 'alima'],
      actorContext: caller?.teacherId ? { actorUserId: caller.teacherId } : undefined,
      actionLabel: 'submit academic attendance records'
    });
    if (!auth.authorized) {
      return {
        success: false,
        error: auth.error || `Security violation [42501]: Role '${caller?.role || 'unknown'}' is not authorized to submit academic attendance records.`
      };
    }

    const effectiveRole = auth.role || caller?.role;
    const effectiveTeacherId = auth.userId || caller?.teacherId;

    // Strict Role Enforcement:
    // 1. Teacher / Alima: can only manage attendance for assigned classes
    // 2. President: full institutional attendance authority
    // 3. Nazim-e-Taleemaat: limited academic oversight
    // 4. Parents / Students / Accountant / Unauthenticated: strictly forbidden (42501)
    if ((effectiveRole === 'teacher' || effectiveRole === 'alima') && targetCls) {
      const isAssigned =
        targetCls.teacher_id === effectiveTeacherId ||
        targetCls.teacher_id === caller?.teacherId ||
        (caller?.fullName && targetCls.teacher_name_ur && caller.fullName === targetCls.teacher_name_ur) ||
        (caller?.fullName && targetCls.teacher_name && caller.fullName === targetCls.teacher_name) ||
        (isDemoPreviewSession() && targetCls.teacher_id === 'tch-001' && (caller?.teacherId?.includes('teacher') || caller?.fullName?.includes('سعید')));

      if (!isAssigned) {
        return {
          success: false,
          error: `Authorization restriction [42501]: Only the assigned instructor (${targetCls.teacher_name_ur || targetCls.teacher_name}) can record attendance for ${targetCls.name_ur || targetCls.name}.`
        };
      }
    }

    const sessionDate = records[0]?.date || records[0]?.attendance_date || getKolkataCurrentDate();
    const mode = records[0]?.mode || (targetCls?.class_type === 'online' ? 'online' : (targetCls?.class_type === 'offline' ? 'offline' : 'offline'));
    const className = classInfo?.name || targetCls?.name || classId;

    // Check institutional holiday or unscheduled session integrity
    let holidayWarning: string | undefined;
    const holidayMatch = INITIAL_HOLIDAYS.find(h => sessionDate >= h.start_date && sessionDate <= h.end_date);
    if (holidayMatch) {
      holidayWarning = `Institutional Notice: Date ${sessionDate} falls within '${holidayMatch.title_ur || holidayMatch.title}' (${holidayMatch.announcement_ur || holidayMatch.announcement}). Please verify this was an authorized exceptional class.`;
    }

    // Generate parent notifications for each Present / Absent record
    let notifsCount = 0;
    records.forEach(rec => {
      const guardian = demoGuardians.find(g => g.student_id === rec.student_id);
      const deliveryStatus = guardian && guardian.is_verified ? 'simulated' : 'no_verified_contact';
      const statusTextUr = rec.status === 'present' ? 'حاضر (PRESENT)' : (rec.status === 'excused' ? 'رخصت (LEAVE)' : 'غیر حاضر (ABSENT)');

      const messageBody = `جامعہ حسّان بن ثابتؓ: آپ کے زیرِ کفالت طالب علم ${rec.student_name || rec.student_id} کو آج بتاریخ ${sessionDate} کے ${className} — ${mode.toUpperCase()} سیشن میں ${statusTextUr} درج کیا گیا ہے۔ (JHBS Notification Service)`;

      const alreadyExists = demoNotifications.some(
        n => n.class_id === rec.class_id && n.student_id === rec.student_id && n.session_date === sessionDate && !n.is_correction
      );

      if (!alreadyExists) {
        demoNotifications.unshift({
          id: `notif-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
          attendance_id: rec.id,
          class_id: rec.class_id,
          class_name: className,
          student_id: rec.student_id,
          student_name: rec.student_name || rec.student_id,
          class_mode: mode as 'online' | 'offline',
          session_date: sessionDate,
          status: rec.status === 'present' ? 'present' : 'absent',
          recipient_phone: guardian?.guardian_phone,
          recipient_email: guardian?.guardian_email,
          delivery_status: deliveryStatus,
          message_body: messageBody,
          sent_at: new Date().toISOString(),
          is_correction: false,
          retry_count: 0
        });
        notifsCount++;
      }
    });

    if (notifsCount > 0) {
      persistNotifications(demoNotifications);
    }

    // If demo preview session, persist to local storage
    if (isDemoPreviewSession()) {
      const key = `${classId}_${sessionDate}`;
      demoAttendanceStore[key] = records;
      persistAttendanceStore(demoAttendanceStore);
      return { 
        success: true, 
        isDemo: true, 
        count: records.length, 
        notifications: notifsCount,
        holidayWarning 
      };
    }

    if (!isSupabaseConfigured() || !supabase) {
      // In unconfigured state, store locally with explicit error disclosure
      const key = `${classId}_${sessionDate}`;
      demoAttendanceStore[key] = records;
      persistAttendanceStore(demoAttendanceStore);
      return { 
        success: true, 
        isDemo: true, 
        count: records.length, 
        notifications: notifsCount,
        error: 'Notice: Live Supabase database is not configured. Records saved to local browser storage only.',
        holidayWarning
      };
    }

    // Helper to validate UUID format
    const isUuid = (val?: string | null) => !!val && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(val);

    // Map records strictly to real Supabase attendance_records columns:
    // Columns: id, class_id, student_id, attendance_date, status, remarks, marked_by
    const dbPayload = records.map(rec => {
      return {
        ...(isUuid(rec.id) ? { id: rec.id } : { id: generateSecureUUID() }),
        class_id: rec.class_id,
        student_id: rec.student_id,
        attendance_date: rec.date || rec.attendance_date || sessionDate,
        status: rec.status,
        remarks: rec.notes || rec.remarks || null,
        marked_by: caller?.teacherId || null
      };
    });

    try {
      // Upsert using the actual database columns: class_id, student_id, attendance_date
      const { error } = await supabase.from('attendance_records').upsert(dbPayload, {
        onConflict: 'class_id,student_id,attendance_date'
      });

      if (error) {
        // Never mask real database failure as success!
        return { 
          success: false, 
          error: `Failed to persist attendance [${error.code}]: ${error.message}` 
        };
      }

      // Update in-memory and local cache ONLY after verified database success
      const key = `${classId}_${sessionDate}`;
      demoAttendanceStore[key] = records;
      persistAttendanceStore(demoAttendanceStore);

      return { 
        success: true, 
        isDemo: false,
        count: records.length, 
        notifications: notifsCount,
        holidayWarning 
      };
    } catch (err: any) {
      return { 
        success: false, 
        error: `Database network error: ${err?.message || 'Network communication error'}` 
      };
    }
  },

  // DAILY ATTENDANCE HISTORY & AUDIT TRAIL
  async getAttendanceHistory(filters: {
    classId?: string;
    date?: string;
    startDate?: string;
    endDate?: string;
    mode?: 'online' | 'offline';
    studentId?: string;
    status?: string;
  }): Promise<{ data: AttendanceRecord[]; isLive: boolean; isDemo: boolean; error?: string }> {
    // 1. Live Supabase Query
    if (isSupabaseConfigured() && supabase && !isDemoPreviewSession()) {
      try {
        let query = supabase.from('attendance_records').select('*');
        if (filters.classId && filters.classId !== 'all') {
          query = query.eq('class_id', filters.classId);
        }
        if (filters.date) {
          query = query.eq('attendance_date', filters.date);
        }
        if (filters.startDate) {
          query = query.gte('attendance_date', filters.startDate);
        }
        if (filters.endDate) {
          query = query.lte('attendance_date', filters.endDate);
        }
        if (filters.status && filters.status !== 'all') {
          query = query.eq('status', filters.status);
        }
        if (filters.studentId) {
          query = query.eq('student_id', filters.studentId);
        }
        query = query.order('attendance_date', { ascending: false });

        const { data, error } = await query;
        if (error) {
          return {
            data: [],
            isLive: false,
            isDemo: false,
            error: `Attendance history read failed [${error.code || 'ERR'}]: ${error.message}`
          };
        }

        const mapped: AttendanceRecord[] = (data || []).map((row: any) => {
          const student = INITIAL_STUDENTS.find(s => s.id === row.student_id);
          const targetCls = INITIAL_CLASSES.find(c => c.id === row.class_id);
          const classMode = targetCls?.class_type === 'online' ? 'online' : 'offline';
          return {
            id: row.id,
            class_id: row.class_id,
            student_id: row.student_id,
            student_name: student?.name || row.student_id,
            date: row.attendance_date,
            attendance_date: row.attendance_date,
            status: row.status,
            notes: row.remarks || undefined,
            remarks: row.remarks || undefined,
            recorded_by: row.marked_by || undefined,
            marked_by: row.marked_by || undefined,
            mode: classMode,
            is_corrected: row.remarks?.includes('[تصحیح') || false,
            created_at: row.created_at,
            updated_at: row.updated_at
          };
        });

        // Filter by mode if specified
        const filtered = filters.mode && (filters.mode as string) !== 'all'
          ? mapped.filter(r => r.mode === filters.mode)
          : mapped;

        return { data: filtered, isLive: true, isDemo: false };
      } catch (err: any) {
        return {
          data: [],
          isLive: false,
          isDemo: false,
          error: `Attendance history read failed: ${err?.message || 'Network error'}`
        };
      }
    }

    // 2. Demo Store Query across persistent memory
    const allRecords: AttendanceRecord[] = [];
    for (const key in demoAttendanceStore) {
      allRecords.push(...demoAttendanceStore[key]);
    }

    let filtered = allRecords;
    if (filters.classId && filters.classId !== 'all') {
      filtered = filtered.filter(r => r.class_id === filters.classId);
    }
    if (filters.date) {
      filtered = filtered.filter(r => (r.date === filters.date || r.attendance_date === filters.date));
    }
    if (filters.startDate) {
      filtered = filtered.filter(r => (r.date || r.attendance_date || '') >= filters.startDate!);
    }
    if (filters.endDate) {
      filtered = filtered.filter(r => (r.date || r.attendance_date || '') <= filters.endDate!);
    }
    if (filters.status && filters.status !== 'all') {
      filtered = filtered.filter(r => r.status === filters.status);
    }
    if (filters.studentId) {
      filtered = filtered.filter(r => r.student_id === filters.studentId);
    }
    if (filters.mode && (filters.mode as string) !== 'all') {
      filtered = filtered.filter(r => r.mode === filters.mode);
    }

    // Sort descending by date
    filtered.sort((a, b) => (b.date || b.attendance_date || '').localeCompare(a.date || a.attendance_date || ''));

    return {
      data: filtered,
      isLive: false,
      isDemo: true
    };
  },

  async correctAttendanceRecord(
    attendanceId: string, 
    newStatus: 'present' | 'absent' | 'excused', 
    reason: string, 
    teacherName?: string,
    classInfo?: Partial<ClassItem>,
    caller?: { role?: string; teacherId?: string; fullName?: string }
  ): Promise<{ success: boolean; isDemo?: boolean; error?: string }> {
    const auth = await authorizeAcademicOrAdminAction({
      actorRole: caller?.role,
      allowedRoles: ['president', 'teacher', 'alima'],
      actorContext: caller?.teacherId ? { actorUserId: caller.teacherId } : undefined,
      actionLabel: 'correct finalized attendance records'
    });
    if (!auth.authorized) {
      return {
        success: false,
        error: auth.error || `Security violation [42501]: Role '${caller?.role || 'unknown'}' is not authorized to correct finalized attendance records.`
      };
    }

    const effectiveRole = auth.role || caller?.role;
    const effectiveTeacherId = auth.userId || caller?.teacherId;

    // Role check: Only assigned teacher or President may submit corrections
    if ((effectiveRole === 'teacher' || effectiveRole === 'alima') && classInfo?.id) {
      const targetCls = INITIAL_CLASSES.find(c => c.id === classInfo.id);
      if (targetCls) {
        const isAssigned =
          targetCls.teacher_id === effectiveTeacherId ||
          targetCls.teacher_id === caller?.teacherId ||
          (caller?.fullName && targetCls.teacher_name_ur && caller.fullName === targetCls.teacher_name_ur) ||
          (caller?.fullName && targetCls.teacher_name && caller.fullName === targetCls.teacher_name) ||
          (isDemoPreviewSession() && targetCls.teacher_id === 'tch-001' && (caller?.teacherId?.includes('teacher') || caller?.fullName?.includes('سعید')));

        if (!isAssigned) {
          return {
            success: false,
            error: `Authorization Error [42501]: Only the assigned instructor (${targetCls.teacher_name_ur || targetCls.teacher_name}) can correct attendance for this class.`
          };
        }
      }
    }

    if (!reason || reason.trim().length < 5) {
      return {
        success: false,
        error: 'Audit Requirement: A comprehensive correction reason (at least 5 characters) must be documented.'
      };
    }

    // Find and update record across memory store
    let targetRec: AttendanceRecord | undefined;
    for (const key in demoAttendanceStore) {
      const found = demoAttendanceStore[key].find(r => r.id === attendanceId);
      if (found) {
        targetRec = found;
        const oldStatus = found.status;
        found.previous_status = oldStatus;
        found.status = newStatus;
        found.is_corrected = true;
        found.corrected_at = new Date().toISOString();
        found.corrected_by = teacherName || caller?.fullName || 'Assigned Instructor';
        found.correction_reason = reason;
        break;
      }
    }

    if (targetRec) {
      persistAttendanceStore(demoAttendanceStore);

      // Dispatch audited correction notification
      const guardian = demoGuardians.find(g => g.student_id === targetRec!.student_id);
      const deliveryStatus = guardian && guardian.is_verified ? 'simulated' : 'no_verified_contact';
      const statusUr = newStatus === 'present' ? 'حاضر (PRESENT)' : (newStatus === 'excused' ? 'رخصت (LEAVE)' : 'غیر حاضر (ABSENT)');

      demoNotifications.unshift({
        id: `notif-corr-${Date.now()}`,
        attendance_id: targetRec.id,
        class_id: targetRec.class_id,
        class_name: classInfo?.name || targetRec.class_id,
        student_id: targetRec.student_id,
        student_name: targetRec.student_name || targetRec.student_id,
        class_mode: targetRec.mode || 'offline',
        session_date: targetRec.date,
        status: newStatus === 'absent' ? 'absent' : 'present',
        recipient_phone: guardian?.guardian_phone,
        recipient_email: guardian?.guardian_email,
        delivery_status: deliveryStatus,
        message_body: `جامعہ حسّان بن ثابتؓ (تصحیح شدہ ریکارڈ): طالب علم ${targetRec.student_name} کی حاضری برائے تاریخ ${targetRec.date} ترمیم کر کے ${statusUr} درج کر دی گئی ہے۔ تصحیح کی وجہ: ${reason} (بذریعہ: ${teacherName || caller?.fullName || 'استاذ صاحب'})`,
        sent_at: new Date().toISOString(),
        is_correction: true,
        retry_count: 0
      });
      persistNotifications(demoNotifications);
    }

    if (isDemoPreviewSession() || !isSupabaseConfigured() || !supabase) {
      return { success: true, isDemo: true };
    }

    try {
      const { error } = await supabase
        .from('attendance_records')
        .update({
          status: newStatus,
          remarks: `[تصحیح: ${reason}] (By: ${teacherName || caller?.fullName || 'Instructor'})`,
          marked_by: caller?.teacherId || null
        })
        .eq('id', attendanceId);

      if (error) {
        return { success: false, error: `Database rejected correction [${error.code}]: ${error.message}` };
      }
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err?.message || 'Correction failed' };
    }
  },

  // PARENT NOTIFICATIONS LOG QUERY
  async getAttendanceNotifications(classId?: string): Promise<AttendanceNotification[]> {
    if (classId) {
      return demoNotifications.filter(n => n.class_id === classId);
    }
    return demoNotifications;
  },

  async recordDispatchedNotification(notif: AttendanceNotification): Promise<void> {
    demoNotifications.unshift(notif);
  },

  // REGISTERED GUARDIANS QUERY
  async getStudentGuardians(studentId?: string): Promise<StudentGuardian[]> {
    if (!isDemoPreviewSession() && isSupabaseConfigured() && supabase) {
      try {
        let query = supabase.from('student_guardians').select('*');
        if (studentId) {
          query = query.eq('student_id', studentId);
        }
        const { data, error } = await query;
        if (error) {
          console.warn('[getStudentGuardians cloud read warn]:', error.message);
          return [];
        }
        return (data || []).map((row: any) => ({
          id: row.id,
          student_id: row.student_id,
          guardian_name: row.guardian_name || '',
          guardian_phone: row.guardian_phone || '',
          guardian_email: row.guardian_email || undefined,
          guardian_relation: row.guardian_relation || 'Father',
          is_verified: Boolean(row.is_verified),
          user_profile_id: row.user_profile_id || row.guardian_profile_id || undefined,
          created_at: row.created_at || ''
        } as StudentGuardian));
      } catch (err: any) {
        console.warn('[getStudentGuardians cloud read error]:', err?.message || err);
        return [];
      }
    }
    if (studentId) {
      return demoGuardians.filter(g => g.student_id === studentId);
    }
    return demoGuardians;
  },

  // COURSE LEARNING MODE CONFIGURATION (President Oversight)
  async updateCourseLearningMode(courseId: string, mode: 'online' | 'offline' | 'both'): Promise<{ success: boolean; error?: string }> {
    const course = OFFICIAL_COURSES.find(c => c.id === courseId);
    if (course) {
      course.learning_mode = mode;
    }

    if (isDemoPreviewSession() || !isSupabaseConfigured() || !supabase) {
      return { success: true };
    }

    try {
      const { error } = await supabase
        .from('courses')
        .update({ learning_mode: mode })
        .eq('id', courseId);

      if (error) {
        return { success: false, error: `Update failed [${error.code}]: ${error.message}` };
      }
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err?.message || 'Error updating course mode' };
    }
  },

  // TEACHER CLASS LOGS (Prod public.teacher_class_logs compatible + strict role isolation)
  async getTeacherLogs(
    teacherId?: string,
    callerRole?: string,
    callerUserId?: string,
    options?: CloudReadOptions
  ): Promise<TeacherClassLog[]> {
    const normalizedRole = (callerRole || '').trim().toLowerCase();

    // Nazim-e-Taleemaat only views logs if President granted can_view_teacher_logs
    if (normalizedRole === 'nazim_e_taleemaat' && !demoNazimPermissions.can_view_teacher_logs) {
      return [];
    }

    // Strictly prevent other unauthorized roles from inspecting faculty teaching logs
    if (
      normalizedRole &&
      !['president', 'nazim_e_taleemaat', 'teacher'].includes(normalizedRole)
    ) {
      return [];
    }

    // Teacher isolation: a teacher can ONLY inspect their own logs (never other teachers' private records)
    const effectiveTeacherFilter =
      normalizedRole === 'teacher'
        ? callerUserId || teacherId || '__unauthorized_no_teacher_id__'
        : teacherId;

    if (normalizedRole === 'teacher') {
      const matchedTeacher = demoTeachers.find(
        t => t.id === effectiveTeacherFilter || t.profile_id === effectiveTeacherFilter
      );
      if (matchedTeacher && matchedTeacher.account_status && matchedTeacher.account_status !== 'active') {
        return [];
      }
    }

    const filterAndSort = (items: TeacherClassLog[]) => {
      const filtered = effectiveTeacherFilter
        ? items.filter(l => {
            if (l.teacher_id === effectiveTeacherFilter) return true;
            const matchedRec = demoTeachers.find(t => t.id === l.teacher_id || t.profile_id === l.teacher_id);
            return !!(
              matchedRec &&
              (matchedRec.id === effectiveTeacherFilter || matchedRec.profile_id === effectiveTeacherFilter)
            );
          })
        : items;
      return filtered.sort((a, b) => (b.date || '').localeCompare(a.date || ''));
    };

    if (!isDemoPreviewSession() && isSupabaseConfigured() && supabase) {
      try {
        let query = supabase
          .from('teacher_class_logs')
          .select('id, class_id, teacher_id, session_date, duration_minutes, notes, created_at')
          .order('session_date', { ascending: false });
        if (effectiveTeacherFilter) {
          query = query.eq('teacher_id', effectiveTeacherFilter);
        }
        const { data, error } = await query;
        if (error) {
          handleCloudReadError('getTeacherLogs', error, options);
          return [];
        }
        if (Array.isArray(data)) {
          const remoteLogs: TeacherClassLog[] = data.map((row: any) => {
            const unpacked = unpackTeacherLogNotes(row.notes);
            const cls = demoClasses.find(c => c.id === row.class_id);
            const tch = demoTeachers.find(t => t.id === row.teacher_id);
            return {
              id: row.id,
              class_id: row.class_id,
              class_name: unpacked.class_name || cls?.name || row.class_id,
              class_name_hi: unpacked.class_name_hi || cls?.name_hi,
              class_name_ur: unpacked.class_name_ur || cls?.name_ur,
              teacher_id: row.teacher_id,
              teacher_name: unpacked.teacher_name || tch?.name || row.teacher_id,
              teacher_name_hi: unpacked.teacher_name_hi || tch?.name_hi,
              teacher_name_ur: unpacked.teacher_name_ur || tch?.name_ur,
              date: row.session_date,
              topic_covered: unpacked.topic_covered || 'Scheduled Class Session',
              duration_minutes: Number(row.duration_minutes || 60),
              attendance_count: unpacked.attendance_count,
              notes: unpacked.notes || '',
              cloud_synced: true
            };
          });
          // Live mode: return database logs only, never mix demo cached logs
          return filterAndSort(remoteLogs);
        }
      } catch (err: any) {
        if (err instanceof Error && err.message.startsWith('getTeacherLogs cloud read failed:')) throw err;
        handleCloudReadError('getTeacherLogs', err, options);
        return [];
      }
    }

    return filterAndSort(demoTeacherLogs.map(l => ({ ...l })));
  },

  async recordTeacherLog(log: Omit<TeacherClassLog, 'id'>): Promise<{ success: boolean; id?: string; log?: TeacherClassLog; isDemo?: boolean; error?: string }> {
    if (!log.class_id || !log.teacher_id || !log.topic_covered?.trim()) {
      return { success: false, error: 'Class, instructor, and lesson topic are required.' };
    }
    const cleanDuration = Number(log.duration_minutes) > 0 ? Number(log.duration_minutes) : 60;
    const sessionDate = log.date || getKolkataCurrentDate();
    const cls = demoClasses.find(c => c.id === log.class_id);
    const tch = demoTeachers.find(t => t.id === log.teacher_id);

    const logId = generateSecureUUID();
    const newEntry: TeacherClassLog = {
      id: logId,
      class_id: log.class_id,
      class_name: log.class_name || cls?.name || log.class_id,
      class_name_hi: log.class_name_hi || cls?.name_hi,
      class_name_ur: log.class_name_ur || cls?.name_ur,
      teacher_id: log.teacher_id,
      teacher_name: log.teacher_name || tch?.name || log.teacher_id,
      teacher_name_hi: log.teacher_name_hi || tch?.name_hi,
      teacher_name_ur: log.teacher_name_ur || tch?.name_ur,
      date: sessionDate,
      topic_covered: log.topic_covered.trim(),
      duration_minutes: cleanDuration,
      attendance_count: log.attendance_count,
      notes: log.notes?.trim() || '',
      cloud_synced: false
    };

    if (isDemoPreviewSession() || !isSupabaseConfigured() || !supabase) {
      demoTeacherLogs.unshift(newEntry);
      persistTeacherLogs();
      return { success: true, id: logId, log: newEntry, isDemo: true };
    }

    try {
      let hasLiveSession = false;
      try {
        const sessRes = await supabase.auth?.getSession?.();
        hasLiveSession = !!sessRes?.data?.session?.user?.id;
      } catch {
        hasLiveSession = false;
      }

      if (!hasLiveSession) {
        demoTeacherLogs.unshift(newEntry);
        persistTeacherLogs();
        return {
          success: true,
          id: logId,
          log: newEntry,
          isDemo: true,
          error: 'Saved in browser session. Sign in with Supabase credentials for cloud sync.'
        };
      }

      // Strictly write verified Prod schema columns (id, class_id, teacher_id, session_date, duration_minutes, notes)
      const packedNotes = packTeacherLogNotes(newEntry);
      const { error } = await supabase.from('teacher_class_logs').insert([
        {
          id: logId,
          class_id: newEntry.class_id,
          teacher_id: newEntry.teacher_id,
          session_date: sessionDate,
          duration_minutes: cleanDuration,
          notes: packedNotes
        }
      ]);

      if (error) {
        return { success: false, error: `Database insert failed [${error.code}]: ${error.message}` };
      }

      newEntry.cloud_synced = true;
      demoTeacherLogs.unshift(newEntry);
      persistTeacherLogs();
      return { success: true, id: logId, log: newEntry };
    } catch (err: any) {
      return { success: false, error: `Error saving log: ${err?.message || 'Network error'}` };
    }
  },

  // ZAKAT & IMDAD
  async getZakatFunds(): Promise<ZakatFund[]> {
    if (isDemoPreviewSession() || !isSupabaseConfigured() || !supabase) {
      return ZAKAT_FUNDS;
    }
    try {
      const { data, error } = await supabase.from('zakat_funds').select('*');
      if (error) {
        // Live table may not exist yet; never show demo fund numbers as real data.
        console.warn('[getZakatFunds live read warn]:', error.message);
        return [];
      }
      return (data || []).map((row: any) => ({
        ...row,
        balance: Number(row.balance || 0),
        target_amount: Number(row.target_amount || 0)
      } as ZakatFund));
    } catch (err: any) {
      console.warn('[getZakatFunds live read error]:', err?.message || err);
      return [];
    }
  },

  async getZakatRateConfig(): Promise<ZakatRateConfig> {
    return { ...demoZakatRates, currency: 'INR' };
  },

  async updateZakatRateConfig(
    rates: Partial<Pick<ZakatRateConfig, 'gold_rate_per_gram' | 'silver_rate_per_gram' | 'nisab_gold_grams' | 'nisab_silver_grams'>>,
    actorRole: string,
    actorName: string,
    actorContext?: FinanceActorContext
  ): Promise<{ success: boolean; config?: ZakatRateConfig; error?: string }> {
    const auth = await authorizeFinanceAction({
      actorRole,
      actorContext,
      presidentOnly: true,
      actionLabel: 'configure institutional Zakat Nisab metal rates'
    });
    if (!auth.authorized) {
      return { success: false, error: auth.error || 'Access Denied: Only the President may update Zakat metal rates.' };
    }

    const gold = Number(rates.gold_rate_per_gram ?? demoZakatRates.gold_rate_per_gram);
    const silver = Number(rates.silver_rate_per_gram ?? demoZakatRates.silver_rate_per_gram);
    if (!Number.isFinite(gold) || gold <= 0 || !Number.isFinite(silver) || silver <= 0) {
      return { success: false, error: 'Gold and Silver INR rates per gram must be positive numbers.' };
    }

    const nowIso = new Date().toISOString();
    demoZakatRates = {
      gold_rate_per_gram: gold,
      silver_rate_per_gram: silver,
      nisab_gold_grams: Number(rates.nisab_gold_grams ?? demoZakatRates.nisab_gold_grams) || 87.48,
      nisab_silver_grams: Number(rates.nisab_silver_grams ?? demoZakatRates.nisab_silver_grams) || 612.36,
      currency: 'INR',
      updated_at: nowIso,
      updated_by: (actorName || '').trim() || 'Qari Muhammad Huzaifa Nawabi (President)'
    };
    persistZakatRates();

    demoPaymentAuditLogs.unshift({
      id: generateSecureUUID(),
      payment_type: 'zakat',
      action: 'update',
      changed_by: demoZakatRates.updated_by || 'President',
      timestamp: nowIso,
      details: `Updated INR Zakat reference rates: Gold ₹${gold}/g, Silver ₹${silver}/g.`,
      cloud_synced: false
    });
    persistFinanceStores();

    return { success: true, config: { ...demoZakatRates } };
  },

  async getZakatImdadPolicies(): Promise<ZakatImdadPolicyConfig> {
    if (!isDemoPreviewSession() && isSupabaseConfigured() && supabase) {
      try {
        const { data, error } = await supabase
          .from('zakat_imdad_policies')
          .select('*')
          .limit(1)
          .maybeSingle();
        if (!error && data) {
          const synced: ZakatImdadPolicyConfig = { ...DEFAULT_ZAKAT_IMDAD_POLICIES, ...data, cloud_synced: true };
          demoZakatImdadPolicies = synced;
          persistFinanceStores(false);
          return synced;
        }
      } catch (err) {
        console.warn('[Finance] Cloud Zakat/Imdad policies read failed:', err);
      }
    }
    return { ...demoZakatImdadPolicies };
  },

  async updateZakatImdadPolicies(
    updates: Partial<ZakatImdadPolicyConfig>,
    actorRole: string,
    actorName: string,
    actorContext?: FinanceActorContext
  ): Promise<{ success: boolean; policies?: ZakatImdadPolicyConfig; error?: string }> {
    const isGovernanceChange =
      typeof updates.require_president_final_approval === 'boolean' ||
      typeof updates.allow_accountant_application_registration === 'boolean' ||
      typeof updates.allow_accountant_disbursement_after_approval === 'boolean' ||
      typeof updates.strict_shariah_segregation === 'boolean';

    const auth = await authorizeFinanceAction({
      actorRole,
      actorContext,
      presidentOnly: isGovernanceChange,
      requiredPermission: 'can_manage_policies',
      actionLabel: 'configure Zakat & Imdad policies and eligibility rules'
    });
    if (!auth.authorized) {
      return {
        success: false,
        error: auth.error || 'Access Denied: Only the President or an explicitly authorized officer may modify Zakat & Imdad policies.'
      };
    }

    if (updates.max_single_disbursement_inr !== undefined && (!Number.isFinite(Number(updates.max_single_disbursement_inr)) || Number(updates.max_single_disbursement_inr) <= 0)) {
      return { success: false, error: 'Maximum single disbursement limit must be a positive INR amount.' };
    }

    const nowIso = new Date().toISOString();
    const updaterLabel = (actorName || '').trim() || (auth.role === 'president' ? 'President' : 'Accountant');
    const nextPolicies: ZakatImdadPolicyConfig = {
      ...demoZakatImdadPolicies,
      ...updates,
      max_single_disbursement_inr: Number(updates.max_single_disbursement_inr ?? demoZakatImdadPolicies.max_single_disbursement_inr) || 50000,
      require_president_final_approval:
        auth.role === 'president'
          ? (updates.require_president_final_approval ?? demoZakatImdadPolicies.require_president_final_approval)
          : true,
      updated_by: updaterLabel,
      updated_at: nowIso,
      cloud_synced: auth.isLiveSession ? true : false
    };

    if (auth.isLiveSession && isSupabaseConfigured() && supabase) {
      const { cloud_synced: _ignore, ...dbRow } = nextPolicies;
      const { error } = await supabase
        .from('zakat_imdad_policies')
        .upsert({ ...dbRow, updated_by_user_id: auth.userId || null }, { onConflict: 'id' });
      if (error && !isMissingTableOrRpcError(error)) {
        return { success: false, error: `Cloud policy update failed: ${error.message}` };
      }
      if (!error) {
        await supabase.from('payment_audit_logs').insert([
          {
            id: generateSecureUUID(),
            payment_type: 'policy',
            action: 'policy_update',
            changed_by: updaterLabel,
            changed_by_user_id: auth.userId || null,
            timestamp: nowIso,
            details: `Updated Zakat/Imdad Governance Policies (Cap ₹${nextPolicies.max_single_disbursement_inr}, DocRequired=${nextPolicies.require_supporting_document}, PresidentFinalApproval=${nextPolicies.require_president_final_approval}).`
          }
        ]);
      }
    }

    demoZakatImdadPolicies = nextPolicies;
    demoPaymentAuditLogs.unshift({
      id: generateSecureUUID(),
      payment_type: 'policy',
      action: 'policy_update',
      changed_by: updaterLabel,
      timestamp: nowIso,
      details: `Updated Zakat/Imdad Governance Policies (Cap ₹${nextPolicies.max_single_disbursement_inr}, DocRequired=${nextPolicies.require_supporting_document}, PresidentFinalApproval=${nextPolicies.require_president_final_approval}).`,
      cloud_synced: auth.isLiveSession ? true : false
    });
    persistFinanceStores();
    return { success: true, policies: { ...demoZakatImdadPolicies } };
  },

  maskImdadApplicantPrivacy(app: ImdadApplication, viewerRole?: string): ImdadApplication {
    const roleLower = (viewerRole || '').trim().toLowerCase();
    if (roleLower === 'president') {
      return { ...app };
    }
    const maskId = (val?: string) => {
      const trimmed = (val || '').trim();
      if (!trimmed) return '';
      if (trimmed.length <= 4) return '••••';
      return `${'•'.repeat(Math.min(8, trimmed.length - 4))}${trimmed.slice(-4)}`;
    };
    const maskPhone = (val?: string) => {
      const trimmed = (val || '').trim();
      if (!trimmed) return '';
      if (trimmed.length <= 4) return '••••';
      return `${'•'.repeat(Math.min(6, trimmed.length - 4))}${trimmed.slice(-4)}`;
    };
    return {
      ...app,
      cnic_or_id: maskId(app.cnic_or_id),
      phone: maskPhone(app.phone)
    };
  },

  async getImdadApplications(viewerRole?: string, options?: CloudReadOptions): Promise<ImdadApplication[]> {
    const applyMask = (list: ImdadApplication[]) =>
      viewerRole ? list.map(a => this.maskImdadApplicantPrivacy(a, viewerRole)) : list.map(a => ({ ...a }));

    if (!isDemoPreviewSession() && isSupabaseConfigured() && supabase) {
      try {
        const { data, error } = await supabase
          .from('imdad_applications')
          .select('*')
          .order('applied_at', { ascending: false });
        if (error) {
          handleCloudReadError('getImdadApplications', error, options);
          return [];
        }
        if (!error && Array.isArray(data)) {
          const synced = data.map((row: any) => ({ ...row, cloud_synced: true }));
          if (synced.length > 0) {
            demoImdadApplications = synced;
            persistFinanceStores(false);
          }
          return applyMask(synced);
        }
      } catch (err: any) {
        if (err instanceof Error && err.message.startsWith('getImdadApplications cloud read failed:')) throw err;
        handleCloudReadError('getImdadApplications', err, options);
        return [];
      }
    }
    return applyMask(demoImdadApplications);
  },

  async submitImdadApplication(application: Omit<ImdadApplication, 'id' | 'status' | 'applied_at'>): Promise<{ success: boolean; id: string; isDemo?: boolean; error?: string }> {
    const newId = generateSecureUUID();
    const nowIso = new Date().toISOString();
    const newEntry: ImdadApplication = {
      ...application,
      fund_type: application.fund_type || 'imdad',
      id: newId,
      status: 'submitted',
      registered_by: application.registered_by || application.applicant_name,
      registered_by_role: application.registered_by_role || 'public_applicant',
      applied_at: nowIso,
      cloud_synced: false
    };

    if (isDemoPreviewSession() || !isSupabaseConfigured() || !supabase) {
      demoImdadApplications.unshift(newEntry);
      persistFinanceStores();
      return { success: true, id: newId, isDemo: true };
    }

    try {
      const { data, error } = await supabase
        .from('imdad_applications')
        .insert([{
          id: newId,
          applicant_name: newEntry.applicant_name,
          cnic_or_id: newEntry.cnic_or_id,
          phone: newEntry.phone,
          fund_type: newEntry.fund_type,
          category: newEntry.category,
          requested_amount: newEntry.requested_amount,
          family_members: newEntry.family_members,
          supporting_doc_name: newEntry.supporting_doc_name || null,
          supporting_doc_url: newEntry.supporting_doc_url || null,
          notes: newEntry.notes,
          status: 'submitted',
          applied_at: nowIso
        }])
        .select('id')
        .single();

      if (error) {
        return { success: false, id: '', error: `Database insert failed [${error.code}]: ${error.message}` };
      }

      const savedId = data?.id || newId;
      demoImdadApplications.unshift({ ...newEntry, id: savedId, cloud_synced: true });
      persistFinanceStores();
      return { success: true, id: savedId };
    } catch (err: any) {
      return { success: false, id: '', error: err?.message || 'Network error' };
    }
  },

  async registerImdadApplication(
    application: Omit<ImdadApplication, 'id' | 'status' | 'applied_at'>,
    actorRole: string,
    actorName: string,
    actorContext?: FinanceActorContext
  ): Promise<{ success: boolean; application?: ImdadApplication; error?: string }> {
    const auth = await authorizeFinanceAction({
      actorRole,
      actorContext,
      requiredPermission: 'can_register_imdad_applications',
      actionLabel: 'register Zakat and Imdad applications with supporting documentation'
    });
    if (!auth.authorized) {
      return {
        success: false,
        error: auth.error || 'Access Denied: Authorized President or permitted Accountant role required to register Zakat/Imdad applications.'
      };
    }
    if (auth.role === 'accountant' && !demoZakatImdadPolicies.allow_accountant_application_registration) {
      return {
        success: false,
        error: 'Policy Restriction: Accountant Zakat/Imdad application intake is currently disabled by Presidential Policy.'
      };
    }
    if (!application.applicant_name?.trim() || !application.requested_amount || Number(application.requested_amount) <= 0) {
      return { success: false, error: 'Applicant name and positive requested INR amount are required.' };
    }
    if (
      demoZakatImdadPolicies.require_supporting_document &&
      !application.supporting_doc_name?.trim() &&
      !application.supporting_doc_url?.trim()
    ) {
      return {
        success: false,
        error: 'Institutional policy requires attaching or specifying a supporting verification document reference.'
      };
    }

    const newId = generateSecureUUID();
    const nowIso = new Date().toISOString();
    const registrarLabel = (actorName || '').trim() || (auth.role === 'president' ? 'President' : 'Accountant');
    const created: ImdadApplication = {
      ...application,
      fund_type: application.fund_type || 'imdad',
      id: newId,
      status: 'submitted',
      requested_amount: Number(application.requested_amount),
      family_members: Math.max(1, Number(application.family_members || 1)),
      registered_by: registrarLabel,
      registered_by_role: auth.role,
      applied_at: nowIso,
      cloud_synced: auth.isLiveSession ? true : false
    };

    if (auth.isLiveSession && isSupabaseConfigured() && supabase) {
      const { error } = await supabase
        .from('imdad_applications')
        .insert([{
          id: newId,
          applicant_name: created.applicant_name,
          cnic_or_id: created.cnic_or_id,
          phone: created.phone,
          fund_type: created.fund_type,
          category: created.category,
          requested_amount: created.requested_amount,
          family_members: created.family_members,
          supporting_doc_name: created.supporting_doc_name || null,
          supporting_doc_url: created.supporting_doc_url || null,
          supporting_doc_path: created.supporting_doc_path || null,
          registered_by: registrarLabel,
          registered_by_user_id: auth.userId || null,
          registered_by_role: auth.role,
          notes: created.notes || null,
          status: 'submitted',
          applied_at: nowIso
        }]);
      if (error) {
        return { success: false, error: `Cloud application registration failed: ${error.message}` };
      }
      if (!error) {
        await supabase.from('payment_audit_logs').insert([
          {
            id: generateSecureUUID(),
            payment_type: created.fund_type || 'imdad',
            action: 'imdad_register',
            changed_by: registrarLabel,
            changed_by_user_id: auth.userId || null,
            timestamp: nowIso,
            details: `Registered ${created.fund_type?.toUpperCase()} application for ${created.applicant_name} (₹${created.requested_amount}) awaiting President approval.`
          }
        ]);
      }
    }

    demoImdadApplications.unshift(created);
    demoPaymentAuditLogs.unshift({
      id: generateSecureUUID(),
      payment_type: created.fund_type || 'imdad',
      action: 'imdad_register',
      changed_by: registrarLabel,
      timestamp: nowIso,
      details: `Registered ${created.fund_type?.toUpperCase()} application for ${created.applicant_name} (₹${created.requested_amount}) awaiting President approval.`,
      cloud_synced: auth.isLiveSession ? true : false
    });
    persistFinanceStores();
    return { success: true, application: { ...created } };
  },

  async updateImdadApplicationStatus(
    applicationId: string,
    status: 'submitted' | 'verified' | 'approved' | 'disbursed' | 'rejected',
    decisionNotes: string,
    actorRole: string,
    actorName: string,
    actorContext?: FinanceActorContext,
    approvedAmount?: number
  ): Promise<{ success: boolean; application?: ImdadApplication; ledgerEntry?: FinancialLedgerEntry; error?: string }> {
    if (status === 'disbursed') {
      return this.disburseImdadApplication(
        { applicationId, disbursedAmount: approvedAmount, notes: decisionNotes },
        actorRole,
        actorName,
        actorContext
      );
    }

    const isFinalDecision = status === 'approved' || status === 'rejected';
    const auth = await authorizeFinanceAction({
      actorRole,
      actorContext,
      presidentOnly: isFinalDecision,
      requiredPermission: isFinalDecision ? undefined : 'can_verify_payments',
      actionLabel: isFinalDecision
        ? 'grant final President approval or rejection for Zakat and Imdad disbursement applications'
        : 'complete initial document verification for Zakat and Imdad applications'
    });
    if (!auth.authorized) {
      return {
        success: false,
        error: auth.error || (isFinalDecision
          ? 'Access Denied: Only the President holds final approval or rejection authority for Zakat & Imdad applications.'
          : 'Access Denied: Only the President or an authorized Accountant may verify application intake.')
      };
    }

    const idx = demoImdadApplications.findIndex(a => a.id === applicationId);
    if (idx === -1 && !auth.isLiveSession) {
      return { success: false, error: 'Imdad application not found.' };
    }

    const current = idx !== -1 ? demoImdadApplications[idx] : undefined;
    if (current && !isFinalDecision && ['approved', 'disbursed', 'rejected'].includes(current.status) && auth.role !== 'president') {
      return {
        success: false,
        error: 'Access Denied: Once a President final decision or disbursement exists, only the President may modify status.'
      };
    }

    const nowIso = new Date().toISOString();
    const reviewerLabel = (actorName || '').trim() || (auth.role === 'president' ? 'President' : 'Accountant');
    const cleanNotes = (decisionNotes || '').trim();
    const effectiveApprovedAmount =
      status === 'approved'
        ? Math.max(1, Number(approvedAmount ?? current?.approved_amount ?? current?.requested_amount ?? 0))
        : current?.approved_amount;

    const auditAction: PaymentAuditLog['action'] =
      status === 'approved'
        ? 'imdad_approve'
        : status === 'rejected'
          ? 'imdad_reject'
          : 'imdad_verify';
    const fundType = current?.fund_type || 'imdad';

    if (auth.isLiveSession && isSupabaseConfigured() && supabase) {
      const updatePayload: any = {
        status,
        reviewed_by: reviewerLabel,
        reviewed_by_user_id: auth.userId || null,
        updated_at: nowIso
      };
      if (status === 'verified') {
        updatePayload.verified_by = reviewerLabel;
        updatePayload.verified_at = nowIso;
      }
      if (isFinalDecision) {
        updatePayload.president_decision_by = reviewerLabel;
        updatePayload.president_decision_at = nowIso;
        updatePayload.president_decision_notes = cleanNotes || null;
        if (effectiveApprovedAmount) {
          updatePayload.approved_amount = effectiveApprovedAmount;
        }
      }
      if (cleanNotes) {
        updatePayload.notes = cleanNotes;
      }

      const { error } = await supabase
        .from('imdad_applications')
        .update(updatePayload)
        .eq('id', applicationId);

      if (error) {
        return { success: false, error: `Cloud Imdad update failed: ${error.message}` };
      }

      if (!error) {
        await supabase.from('payment_audit_logs').insert([
          {
            id: generateSecureUUID(),
            payment_type: fundType,
            action: auditAction,
            changed_by: reviewerLabel,
            changed_by_user_id: auth.userId || null,
            timestamp: nowIso,
            details: `${isFinalDecision ? 'President final decision' : 'Application intake status'}: ${applicationId} -> ${status.toUpperCase()}${effectiveApprovedAmount && status === 'approved' ? ` (Approved INR ₹${effectiveApprovedAmount})` : ''}${cleanNotes ? ` (${cleanNotes})` : ''}.`
          }
        ]);
      }
    }

    if (idx !== -1 && current) {
      demoImdadApplications[idx] = {
        ...current,
        status,
        verified_by: status === 'verified' ? reviewerLabel : current.verified_by,
        verified_at: status === 'verified' ? nowIso : current.verified_at,
        president_decision_by: isFinalDecision ? reviewerLabel : current.president_decision_by,
        president_decision_at: isFinalDecision ? nowIso : current.president_decision_at,
        president_decision_notes: isFinalDecision ? cleanNotes : current.president_decision_notes,
        approved_amount: status === 'approved' ? effectiveApprovedAmount : current.approved_amount,
        notes: cleanNotes ? (current.notes ? `${current.notes}\n[${reviewerLabel}]: ${cleanNotes}` : cleanNotes) : current.notes,
        cloud_synced: auth.isLiveSession ? true : current.cloud_synced
      };
    }

    demoPaymentAuditLogs.unshift({
      id: generateSecureUUID(),
      payment_type: fundType,
      action: auditAction,
      changed_by: reviewerLabel,
      timestamp: nowIso,
      details: `${isFinalDecision ? 'President final decision' : 'Application intake status'}: ${applicationId} -> ${status.toUpperCase()}${effectiveApprovedAmount && status === 'approved' ? ` (Approved INR ₹${effectiveApprovedAmount})` : ''}${cleanNotes ? ` (${cleanNotes})` : ''}.`,
      cloud_synced: auth.isLiveSession ? true : false
    });
    persistFinanceStores();

    return {
      success: true,
      application: idx !== -1 ? { ...demoImdadApplications[idx] } : undefined
    };
  },

  async disburseImdadApplication(
    options: {
      applicationId: string;
      disbursedAmount?: number;
      paymentMode?: 'bank_transfer' | 'upi_qr' | 'cash' | 'cheque';
      disbursementReference?: string;
      notes?: string;
    },
    actorRole: string,
    actorName: string,
    actorContext?: FinanceActorContext
  ): Promise<{ success: boolean; application?: ImdadApplication; ledgerEntry?: FinancialLedgerEntry; error?: string }> {
    const auth = await authorizeFinanceAction({
      actorRole,
      actorContext,
      requiredPermission: 'can_record_approved_disbursements',
      actionLabel: 'record approved Zakat and Imdad disbursements'
    });
    if (!auth.authorized) {
      return {
        success: false,
        error: auth.error || 'Access Denied: President or authorized Accountant with disbursement permission required.'
      };
    }
    if (auth.role === 'accountant' && !demoZakatImdadPolicies.allow_accountant_disbursement_after_approval) {
      return {
        success: false,
        error: 'Policy Restriction: Accountant post-approval disbursement recording is currently disabled by President.'
      };
    }

    const idx = demoImdadApplications.findIndex(a => a.id === options.applicationId);
    if (idx === -1) {
      return { success: false, error: 'Zakat/Imdad application record not found.' };
    }

    const current = demoImdadApplications[idx];
    if (current.status !== 'approved') {
      return {
        success: false,
        error:
          current.status === 'disbursed'
            ? 'This application has already been disbursed and recorded in the segregated ledger.'
            : `Pre-approval disbursement blocked: Application status is "${current.status.toUpperCase()}". Final President approval is mandatory before disbursement can be recorded.`
      };
    }

    const amountToDisburse = Number(options.disbursedAmount ?? current.approved_amount ?? current.requested_amount);
    if (!Number.isFinite(amountToDisburse) || amountToDisburse <= 0) {
      return { success: false, error: 'Disbursement amount must be a positive INR figure.' };
    }
    if (
      auth.role === 'accountant' &&
      amountToDisburse > demoZakatImdadPolicies.max_single_disbursement_inr
    ) {
      return {
        success: false,
        error: `Policy Cap Exceeded: Amount ₹${amountToDisburse} exceeds the Accountant single disbursement ceiling (₹${demoZakatImdadPolicies.max_single_disbursement_inr}). President must disburse directly.`
      };
    }

    const nowIso = new Date().toISOString();
    const todayIST = getKolkataCurrentDate();
    const actorLabel = (actorName || '').trim() || (auth.role === 'president' ? 'President' : 'Accountant');
    const fundCategory: 'zakat' | 'imdad' = current.fund_type === 'zakat' ? 'zakat' : 'imdad';
    const paymentMode = options.paymentMode || 'bank_transfer';
    const refNo =
      (options.disbursementReference || '').trim() ||
      `DISB-${fundCategory.toUpperCase()}-${todayIST.replace(/-/g, '')}-${Math.floor(1000 + Math.random() * 9000)}`;
    const ledgerId = generateSecureUUID();

    const ledgerEntry: FinancialLedgerEntry = {
      id: ledgerId,
      entry_type: 'expense',
      category: fundCategory,
      title: `${fundCategory === 'zakat' ? 'Zakat' : 'Imdad'} Approved Disbursement — ${current.applicant_name}`,
      title_hi: `${fundCategory === 'zakat' ? 'ज़कात' : 'इमदाद'} स्वीकृत वितरण — ${current.applicant_name}`,
      title_ur: `${fundCategory === 'zakat' ? 'زکوٰۃ' : 'امداد'} منظور شدہ ادائیگی — ${current.applicant_name}`,
      amount: amountToDisburse,
      date: todayIST,
      payment_mode: paymentMode,
      reference_no: refNo,
      linked_imdad_id: current.id,
      approved_by_president: current.president_decision_by || 'Qari Muhammad Huzaifa Nawabi (President)',
      is_verified_immutable: true,
      notes: (options.notes || '').trim() || `Category: ${current.category}. President Approved: ${current.president_decision_by || 'President'}.`,
      recorded_by: actorLabel,
      created_at: nowIso,
      cloud_synced: auth.isLiveSession ? true : false
    };

    if (auth.isLiveSession && isSupabaseConfigured() && supabase) {
      const { cloud_synced: _ignoreLedger, ...dbLedger } = ledgerEntry;
      const { error: ledErr } = await supabase
        .from('financial_ledger')
        .insert([{ ...dbLedger, recorded_by_user_id: auth.userId || null }]);
      if (ledErr) {
        return { success: false, error: `Cloud disbursement ledger insert failed: ${ledErr.message}` };
      }

      const { error: imdErr } = await supabase
        .from('imdad_applications')
        .update({
          status: 'disbursed',
          approved_amount: amountToDisburse,
          disbursed_by: actorLabel,
          disbursed_at: nowIso,
          disbursement_mode: paymentMode,
          disbursement_reference: refNo,
          disbursement_ledger_id: ledgerId,
          updated_at: nowIso
        })
        .eq('id', current.id);
      if (imdErr) {
        return { success: false, error: `Cloud disbursement status update failed: ${imdErr.message}` };
      }

      await supabase.from('payment_audit_logs').insert([
        {
          id: generateSecureUUID(),
          payment_type: fundCategory,
          action: 'imdad_disbursement',
          changed_by: actorLabel,
          changed_by_user_id: auth.userId || null,
          timestamp: nowIso,
          details: `Recorded ${fundCategory.toUpperCase()} disbursement of ₹${amountToDisburse} to ${current.applicant_name} (Ref: ${refNo}, Approved by: ${ledgerEntry.approved_by_president}).`
        }
      ]);
    }

    demoImdadApplications[idx] = {
      ...current,
      status: 'disbursed',
      approved_amount: amountToDisburse,
      disbursed_by: actorLabel,
      disbursed_at: nowIso,
      disbursement_mode: paymentMode,
      disbursement_reference: refNo,
      disbursement_ledger_id: ledgerId,
      cloud_synced: auth.isLiveSession ? true : current.cloud_synced
    };

    demoLedgerEntries.unshift(ledgerEntry);
    demoPaymentAuditLogs.unshift({
      id: generateSecureUUID(),
      payment_type: fundCategory,
      action: 'imdad_disbursement',
      changed_by: actorLabel,
      timestamp: nowIso,
      details: `Recorded ${fundCategory.toUpperCase()} disbursement of ₹${amountToDisburse} to ${current.applicant_name} (Ref: ${refNo}, Approved by: ${ledgerEntry.approved_by_president}).`,
      cloud_synced: auth.isLiveSession ? true : false
    });
    persistFinanceStores();

    return {
      success: true,
      application: { ...demoImdadApplications[idx] },
      ledgerEntry
    };
  },

  // ENROLLMENT LIFECYCLE ACTIVATION (Authorized Workflow)
  async activateClassEnrollment(enrollmentId: string): Promise<{ success: boolean; isDemo?: boolean; error?: string }> {
    if (isDemoPreviewSession()) {
      return { success: true, isDemo: true };
    }

    if (!isSupabaseConfigured() || !supabase) {
      return { success: false, error: 'Database service is not configured' };
    }

    try {
      const { error: rpcErr } = await supabase.rpc('activate_class_enrollment', {
        p_enrollment_id: enrollmentId
      });

      if (!rpcErr) {
        return { success: true };
      }

      return { success: false, error: `Activation failed [${rpcErr.code}]: ${rpcErr.message}` };
    } catch (err: any) {
      return { success: false, error: err?.message || 'Network error' };
    }
  },

  // ====================================================================
  // PHASE 3.1: PUBLIC WEEKLY PROGRAMS & EVENTS
  // ====================================================================
  async getWeeklyPrograms(): Promise<WeeklyProgram[]> {
    if (isDemoPreviewSession() || !isSupabaseConfigured() || !supabase) {
      return INITIAL_WEEKLY_PROGRAMS;
    }
    try {
      const { data, error } = await supabase
        .from('weekly_programs')
        .select('*')
        .order('id', { ascending: true });

      if (error || !data || data.length === 0) {
        return INITIAL_WEEKLY_PROGRAMS;
      }
      return data;
    } catch {
      return INITIAL_WEEKLY_PROGRAMS;
    }
  },

  // ====================================================================
  // PHASE 3.1: PUBLIC MEDIA GALLERY (VIDEOS & PHOTOGRAPHY)
  // ====================================================================
  async getMediaItems(category?: string): Promise<MediaItem[]> {
    if (isDemoPreviewSession() || !isSupabaseConfigured() || !supabase) {
      if (!category || category === 'all') return INITIAL_MEDIA_ITEMS;
      return INITIAL_MEDIA_ITEMS.filter(m => m.category === category);
    }
    try {
      let query = supabase.from('media_gallery').select('*').order('date', { ascending: false });
      if (category && category !== 'all') {
        query = query.eq('category', category);
      }
      const { data, error } = await query;
      if (error || !data || data.length === 0) {
        if (!category || category === 'all') return INITIAL_MEDIA_ITEMS;
        return INITIAL_MEDIA_ITEMS.filter(m => m.category === category);
      }
      return data;
    } catch {
      if (!category || category === 'all') return INITIAL_MEDIA_ITEMS;
      return INITIAL_MEDIA_ITEMS.filter(m => m.category === category);
    }
  },

  // ====================================================================
  // PHASE 3.1 + FINANCE DEPT: SEGREGATED QR PAYMENT CONFIGURATIONS
  // Supports all 5 categories: imdad, zakat, fees, donations, educational_support
  // ====================================================================
  async getQRPaymentConfigs(options?: CloudReadOptions): Promise<QRPaymentConfig[]> {
    if (!isDemoPreviewSession() && isSupabaseConfigured() && supabase) {
      try {
        const { data, error } = await supabase
          .from('qr_payment_configs')
          .select('*');

        if (!error && Array.isArray(data) && data.length > 0) {
          const byType = new Map(
            data.map((d: any) => [
              d.type,
              {
                ...d,
                account_type: normalizeAccountType(d.account_type),
                cloud_synced: true
              }
            ])
          );
          const merged = INITIAL_QR_CONFIGS.map(def => {
            const combined = { ...def, ...(byType.get(def.type) || {}) };
            return { ...combined, account_type: normalizeAccountType(combined.account_type) };
          });
          demoQRConfigs = merged;
          persistFinanceStores(false);
          return merged.map(c => ({ ...c }));
        }
        if (error) {
          handleCloudReadError('getQRPaymentConfigs', error, options);
          return [];
        }
      } catch (err: any) {
        if (err instanceof Error && err.message.startsWith('getQRPaymentConfigs cloud read failed:')) throw err;
        handleCloudReadError('getQRPaymentConfigs', err, options);
        return [];
      }
    }
    return demoQRConfigs.map(c => ({ ...c, account_type: normalizeAccountType(c.account_type) }));
  },

  async uploadPaymentQRImage(
    category: PaymentCategory,
    file: File,
    authorizedRole?: string,
    actorContext?: FinanceActorContext
  ): Promise<{
    success: boolean;
    file_name: string;
    file_size_bytes: number;
    file_url?: string;
    storage_path?: string;
    storage_type: 'cloud' | 'local_preview' | 'storage_error_fallback';
    cloud_notice?: string;
    error?: string;
  }> {
    const auth = await authorizeFinanceAction({
      actorRole: authorizedRole,
      actorContext,
      requiredPermission: 'can_manage_payment_settings',
      actionLabel: 'upload payment QR images'
    });

    if (!auth.authorized) {
      return {
        success: false,
        file_name: file.name,
        file_size_bytes: file.size,
        storage_type: 'local_preview',
        error: auth.error || 'Access Denied: Only the President (or an explicitly authorized Accountant) can upload payment QR codes.'
      };
    }

    const lowerName = file.name.toLowerCase().trim();
    const mime = (file.type || '').toLowerCase();
    const hasExtension = lowerName.includes('.');
    const ext = hasExtension ? lowerName.split('.').pop() || '' : '';
    const allowedExts = ['jpg', 'jpeg', 'png', 'webp'];
    const allowedMimes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];

    if ((hasExtension && !allowedExts.includes(ext)) || (mime !== '' && !allowedMimes.includes(mime))) {
      return {
        success: false,
        file_name: file.name,
        file_size_bytes: file.size,
        storage_type: 'local_preview',
        error: 'Invalid QR image format. Only PNG, JPG, JPEG, and WEBP files are allowed.'
      };
    }

    if (file.size === 0) {
      return {
        success: false,
        file_name: file.name,
        file_size_bytes: 0,
        storage_type: 'local_preview',
        error: 'Selected QR image file is empty.'
      };
    }

    const MAX_QR_BYTES = 5 * 1024 * 1024;
    if (file.size > MAX_QR_BYTES) {
      return {
        success: false,
        file_name: file.name,
        file_size_bytes: file.size,
        storage_type: 'local_preview',
        error: `QR image exceeds 5 MB limit (${(file.size / (1024 * 1024)).toFixed(1)} MB).`
      };
    }

    const format: 'png' | 'webp' | 'jpg' | 'jpeg' =
      ext === 'png' || mime === 'image/png'
        ? 'png'
        : ext === 'webp' || mime === 'image/webp'
          ? 'webp'
          : 'jpg';

    if (auth.isLiveSession && isSupabaseConfigured() && supabase) {
      try {
        const cleanName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
        const storagePath = `qr_codes/${category}_${Date.now()}_${cleanName}`;
        const contentType = format === 'png' ? 'image/png' : format === 'webp' ? 'image/webp' : 'image/jpeg';

        const { data, error } = await supabase.storage
          .from('payment-qr-codes')
          .upload(storagePath, file, { contentType, cacheControl: '3600', upsert: false });

        if (!error && data) {
          const { data: pub } = supabase.storage.from('payment-qr-codes').getPublicUrl(storagePath);
          if (pub?.publicUrl) {
            return {
              success: true,
              file_name: file.name,
              file_size_bytes: file.size,
              file_url: pub.publicUrl,
              storage_path: storagePath,
              storage_type: 'cloud',
              cloud_notice: 'QR code image uploaded to Supabase Storage bucket ("payment-qr-codes").'
            };
          }
        }

        return {
          success: false,
          file_name: file.name,
          file_size_bytes: file.size,
          storage_type: 'storage_error_fallback',
          error: `Cloud QR upload failed: ${error?.message || 'Bucket payment-qr-codes unavailable'}.`
        };
      } catch (err: any) {
        return {
          success: false,
          file_name: file.name,
          file_size_bytes: file.size,
          storage_type: 'storage_error_fallback',
          error: err?.message || 'Cloud QR upload error.'
        };
      }
    }

    try {
      const optimized = await readAndOptimizeImageForLocalPersistence(file, format);
      return {
        success: true,
        file_name: file.name,
        file_size_bytes: file.size,
        file_url: optimized,
        storage_type: 'local_preview',
        cloud_notice: 'QR code image saved locally for preview mode.'
      };
    } catch (err: any) {
      return {
        success: false,
        file_name: file.name,
        file_size_bytes: file.size,
        storage_type: 'local_preview',
        error: err?.message || 'Failed to read QR image file.'
      };
    }
  },

  async uploadPaymentProofImage(
    file: File
  ): Promise<{
    success: boolean;
    file_name: string;
    file_url?: string;
    storage_path?: string;
    storage_type: 'cloud' | 'local_preview';
    error?: string;
  }> {
    const lowerName = file.name.toLowerCase().trim();
    const mime = (file.type || '').toLowerCase();
    const ext = lowerName.includes('.') ? lowerName.split('.').pop() || '' : '';
    const allowedExts = ['jpg', 'jpeg', 'png', 'webp'];
    const allowedMimes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];

    if ((ext && !allowedExts.includes(ext)) || (mime && !allowedMimes.includes(mime))) {
      return {
        success: false,
        file_name: file.name,
        storage_type: 'local_preview',
        error: 'Only PNG, JPG, JPEG, and WEBP screenshots are allowed for payment proof.'
      };
    }
    if (file.size === 0 || file.size > 5 * 1024 * 1024) {
      return {
        success: false,
        file_name: file.name,
        storage_type: 'local_preview',
        error: file.size === 0 ? 'Selected proof file is empty.' : 'Payment proof screenshot must be 5 MB or smaller.'
      };
    }

    const format: 'png' | 'webp' | 'jpg' = ext === 'png' ? 'png' : ext === 'webp' ? 'webp' : 'jpg';

    if (isSupabaseConfigured() && supabase && !isDemoPreviewSession()) {
      try {
        const cleanName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
        const storagePath = `proofs/${Date.now()}_${cleanName}`;
        const contentType = format === 'png' ? 'image/png' : format === 'webp' ? 'image/webp' : 'image/jpeg';
        const { data, error } = await supabase.storage
          .from('payment-proofs')
          .upload(storagePath, file, { contentType, cacheControl: '3600', upsert: false });

        if (!error && data) {
          // payment-proofs is a private bucket; store storage_path cleanly and signed URL when available
          let resolvedUrl = storagePath;
          try {
            const { data: signed } = await supabase.storage
              .from('payment-proofs')
              .createSignedUrl(storagePath, 3600);
            if (signed?.signedUrl) {
              resolvedUrl = signed.signedUrl;
            }
          } catch {
            // Keep storagePath reference for authorized verification
          }
          return {
            success: true,
            file_name: file.name,
            file_url: resolvedUrl,
            storage_path: storagePath,
            storage_type: 'cloud'
          };
        }

        if (!isMissingTableOrRpcError(error) && !String(error?.message || '').toLowerCase().includes('bucket')) {
          return {
            success: false,
            file_name: file.name,
            storage_type: 'local_preview',
            error: `Cloud payment proof upload failed: ${error?.message || 'Storage error'}`
          };
        }
      } catch (err: any) {
        return {
          success: false,
          file_name: file.name,
          storage_type: 'local_preview',
          error: `Cloud payment proof upload failed: ${err?.message || 'Network/Storage error'}`
        };
      }
    }

    try {
      const optimized = await readAndOptimizeImageForLocalPersistence(file, format);
      return {
        success: true,
        file_name: file.name,
        file_url: optimized,
        storage_type: 'local_preview'
      };
    } catch (err: any) {
      return {
        success: false,
        file_name: file.name,
        storage_type: 'local_preview',
        error: err?.message || 'Failed to read payment proof file.'
      };
    }
  },

  async getPaymentProofSignedUrl(
    record: Pick<PaymentRecord, 'id' | 'proof_storage_path' | 'proof_image_url'>,
    actorRole?: string,
    actorContext?: FinanceActorContext
  ): Promise<{ success: boolean; url?: string; isSigned?: boolean; error?: string }> {
    const auth = await authorizeFinanceAction({
      actorRole,
      actorContext,
      requiredPermission: 'can_view_submissions',
      actionLabel: 'view payment proof screenshots'
    });
    if (!auth.authorized) {
      return { success: false, error: auth.error || 'Access Denied: Insufficient permission to inspect payment proofs.' };
    }

    const storagePath = (record.proof_storage_path || '').trim();
    if (storagePath && !isDemoPreviewSession() && isSupabaseConfigured() && supabase?.storage) {
      try {
        const { data, error } = await supabase.storage
          .from('payment-proofs')
          .createSignedUrl(storagePath, 3600);
        if (!error && data?.signedUrl) {
          return { success: true, url: data.signedUrl, isSigned: true };
        }
        return {
          success: false,
          error: `Could not generate fresh signed proof URL: ${error?.message || 'storage unavailable'}`
        };
      } catch (err: any) {
        return {
          success: false,
          error: `Signed proof URL error: ${err?.message || 'network/storage error'}`
        };
      }
    }

    if (record.proof_image_url) {
      return { success: true, url: record.proof_image_url, isSigned: false };
    }

    return { success: false, error: 'No payment proof image or storage path attached to this record.' };
  },

  async updateQRPaymentConfig(
    id: string,
    updates: Partial<QRPaymentConfig>,
    authorizedRole?: string,
    authorizedBy?: string,
    actorContext?: FinanceActorContext
  ): Promise<{ success: boolean; config?: QRPaymentConfig; error?: string }> {
    const auth = await authorizeFinanceAction({
      actorRole: authorizedRole,
      actorContext,
      requiredPermission: 'can_manage_payment_settings',
      actionLabel: 'modify QR and bank payment configurations'
    });

    if (!auth.authorized) {
      return {
        success: false,
        error:
          auth.error ||
          'Access Denied: Only the President (or an explicitly President-authorized Accountant) may modify QR and bank payment configurations.'
      };
    }

    const timestamp = new Date().toISOString();
    const current = demoQRConfigs.find(c => c.id === id);
    if (!current) {
      return { success: false, error: 'Payment category configuration not found.' };
    }

    const normalizedAccountType = normalizeAccountType(updates.account_type ?? current.account_type);
    const updatedConfig: QRPaymentConfig = {
      ...current,
      ...updates,
      account_type: normalizedAccountType,
      last_updated: getKolkataCurrentDate(),
      last_updated_by: authorizedBy || (auth.role === 'president' ? 'President' : 'Accountant'),
      cloud_synced: auth.isLiveSession ? true : false
    };

    const auditEntry: PaymentAuditLog = {
      id: generateSecureUUID(),
      payment_type: updatedConfig.type,
      action: updates.is_configured === false ? 'clear' : updates.is_active === false ? 'deactivate' : 'update',
      changed_by: authorizedBy || (auth.role === 'president' ? 'President' : 'Accountant'),
      timestamp,
      details: `Updated ${updatedConfig.type.toUpperCase()} configuration (Bank=${updatedConfig.bank_name || 'N/A'}, UPI=${updatedConfig.upi_id || 'N/A'}, Type=${normalizedAccountType}, QR=${updatedConfig.qr_image_url ? 'Custom Image' : 'Auto/None'}).`,
      cloud_synced: auth.isLiveSession ? true : false
    };

    if (auth.isLiveSession && isSupabaseConfigured() && supabase) {
      const { cloud_synced: _ignore1, ...dbPayload } = updatedConfig;
      const { error } = await supabase
        .from('qr_payment_configs')
        .upsert(
          {
            ...dbPayload,
            updated_at: timestamp,
            updated_by_user_id: auth.userId || null
          },
          { onConflict: 'id' }
        );
      if (error) {
        return {
          success: false,
          error: `Cloud database failed to save QR payment configuration: ${error.message}`
        };
      }

      const { cloud_synced: _ignoreLog, ...dbAudit } = auditEntry;
      await supabase
        .from('payment_audit_logs')
        .insert([{ ...dbAudit, changed_by_user_id: auth.userId || null }]);
    }

    demoQRConfigs = demoQRConfigs.map(c => (c.id === id ? updatedConfig : c));
    demoPaymentAuditLogs.unshift(auditEntry);
    persistFinanceStores();

    return { success: true, config: updatedConfig };
  },

  // ====================================================================
  // PHASE 3.1 + FINANCE DEPT: PAYMENT TRANSACTIONS & STRICT VERIFICATION
  // Payments always start in 'pending_verification'. Receipts ONLY generated after verification.
  // ====================================================================
  async getPaymentRecords(filterType?: string, options?: CloudReadOptions): Promise<PaymentRecord[]> {
    if (!isDemoPreviewSession() && isSupabaseConfigured() && supabase) {
      try {
        let query = supabase
          .from('payment_records')
          .select('*')
          .order('submitted_at', { ascending: false });
        if (filterType && filterType !== 'all') {
          query = query.eq('payment_type', filterType);
        }
        const { data, error } = await query;
        if (!error && Array.isArray(data)) {
          const synced = data.map((r: any) => ({ ...r, cloud_synced: true }));
          if (!filterType || filterType === 'all') {
            demoPaymentRecords = synced;
            persistFinanceStores(false);
          }
          return synced;
        }
        if (error) {
          handleCloudReadError('getPaymentRecords', error, options);
          return [];
        }
      } catch (err: any) {
        if (err instanceof Error && err.message.startsWith('getPaymentRecords cloud read failed:')) throw err;
        handleCloudReadError('getPaymentRecords', err, options);
        return [];
      }
    }

    let records = demoPaymentRecords.map(r => ({ ...r }));
    if (filterType && filterType !== 'all') {
      records = records.filter(r => r.payment_type === filterType);
    }
    return records.sort((a, b) => new Date(b.submitted_at || b.date).getTime() - new Date(a.submitted_at || a.date).getTime());
  },

  // Legacy live fee_payments receipts (mapped to PaymentRecord shape for dashboards)
  async getLegacyFeePayments(options?: CloudReadOptions): Promise<PaymentRecord[]> {
    if (isDemoPreviewSession() || !isSupabaseConfigured() || !supabase) {
      return [];
    }
    try {
      const { data, error } = await supabase
        .from('fee_payments')
        .select('*')
        .order('payment_date', { ascending: false });
      if (error) {
        handleCloudReadError('getLegacyFeePayments', error, options);
        return [];
      }
      return (data || []).map((row: any) => {
        const receipt = String(row.receipt_number || '');
        const paymentType: PaymentCategory = receipt.startsWith('HSB-ZKT')
          ? 'zakat'
          : receipt.startsWith('HSB-IMD')
          ? 'imdad'
          : 'fees';
        return {
          id: row.id,
          payment_type: paymentType,
          donor_or_student_name: row.payer_name || '',
          contact_phone: row.mobile_number || '',
          amount: Number(row.amount || 0),
          transaction_id: row.reference_number || receipt,
          reference_number: row.reference_number || '',
          date: row.payment_date || row.created_at || '',
          status: (row.status || 'pending_verification') as PaymentRecord['status'],
          receipt_number: row.receipt_number || undefined,
          receipt_issued_at: row.verified_at || row.payment_date || undefined,
          student_id: row.student_id || undefined,
          submitted_at: row.created_at || undefined,
          cloud_synced: true
        };
      });
    } catch (err: any) {
      if (err instanceof Error && err.message.startsWith('getLegacyFeePayments cloud read failed:')) throw err;
      handleCloudReadError('getLegacyFeePayments', err, options);
      return [];
    }
  },

  mergePaymentRecords(...lists: PaymentRecord[][]): PaymentRecord[] {
    const byId = new Map<string, PaymentRecord>();
    lists.forEach(list => list.forEach(record => byId.set(record.id, record)));
    return Array.from(byId.values()).sort(
      (a, b) => new Date(b.date || b.submitted_at || '').getTime() - new Date(a.date || a.submitted_at || '').getTime()
    );
  },

  async getPaymentRecordByReference(query: string): Promise<PaymentRecord | null> {
    const cleaned = (query || '').trim().toUpperCase();
    if (!cleaned) return null;

    if (!isDemoPreviewSession() && isSupabaseConfigured() && supabase) {
      try {
        const { data: rpcData, error: rpcErr } = await supabase.rpc('lookup_payment_status_by_ref', {
          p_query: cleaned
        });
        if (!rpcErr && Array.isArray(rpcData) && rpcData.length > 0) {
          const row = rpcData[0];
          return {
            id: row.id,
            payment_type: row.payment_type,
            donor_or_student_name: row.donor_or_student_name,
            contact_phone: '',
            amount: Number(row.amount || 0),
            transaction_id: row.transaction_id,
            reference_number: row.reference_number,
            date: row.date,
            status: row.status,
            receipt_number: row.receipt_number || undefined,
            receipt_issued_at: row.receipt_issued_at || undefined,
            rejection_reason: row.rejection_reason || undefined,
            student_reg_no: row.student_reg_no || undefined,
            submitted_at: row.submitted_at || undefined,
            cloud_synced: true
          };
        }
      } catch (err) {
        console.warn('[Finance] Public payment lookup RPC fallback:', err);
      }
    }

    const match = demoPaymentRecords.find(
      r =>
        r.reference_number.toUpperCase() === cleaned ||
        r.transaction_id.toUpperCase() === cleaned ||
        (r.receipt_number && r.receipt_number.toUpperCase() === cleaned) ||
        (r.student_reg_no && r.student_reg_no.toUpperCase() === cleaned)
    );
    return match ? { ...match } : null;
  },

  async submitPaymentTransaction(payment: {
    payment_type: PaymentCategory;
    donor_or_student_name: string;
    contact_phone: string;
    email?: string;
    amount: number;
    transaction_id: string;
    payment_method?: 'qr_upi' | 'bank_transfer' | 'cash' | 'upi_manual';
    proof_image_url?: string;
    proof_storage_path?: string;
    proof_file_name?: string;
    fee_invoice_id?: string;
    student_reg_no?: string;
    student_id?: string;
    course_name?: string;
    notes?: string;
  }): Promise<{ success: boolean; record: PaymentRecord; error?: string }> {
    const cleanTxn = (payment.transaction_id || '').trim();
    if (!cleanTxn) {
      return {
        success: false,
        record: null as any,
        error: 'Transaction ID / UTR reference is required.'
      };
    }

    if (!payment.amount || payment.amount <= 0) {
      return {
        success: false,
        record: null as any,
        error: 'Payment amount must be greater than zero.'
      };
    }

    // Duplicate Transaction/UTR Guard (allows resubmission ONLY if earlier one was rejected)
    const duplicate = demoPaymentRecords.find(
      r => r.status !== 'rejected' && r.transaction_id.trim().toUpperCase() === cleanTxn.toUpperCase()
    );
    if (duplicate) {
      return {
        success: false,
        record: null as any,
        error: `Duplicate Transaction ID / UTR detected ("${cleanTxn}" is already logged under ${duplicate.reference_number}).`
      };
    }

    const prefixMap: Record<PaymentCategory, string> = {
      imdad: 'IMD',
      zakat: 'ZKT',
      fees: 'FEE',
      donations: 'DON',
      educational_support: 'EDU'
    };
    const prefix = prefixMap[payment.payment_type] || 'PAY';
    const uniqueRef = `REF-${prefix}-${Date.now().toString().slice(-6)}-${Math.floor(10 + Math.random() * 89)}`;
    const nowIso = new Date().toISOString();

    const newRecord: PaymentRecord = {
      id: generateSecureUUID(),
      payment_type: payment.payment_type,
      donor_or_student_name: payment.donor_or_student_name.trim(),
      contact_phone: payment.contact_phone.trim(),
      email: payment.email?.trim() || undefined,
      amount: Number(payment.amount),
      transaction_id: cleanTxn,
      reference_number: uniqueRef,
      date: getKolkataCurrentDate(),
      status: 'pending_verification',
      payment_method: payment.payment_method || 'qr_upi',
      proof_image_url: payment.proof_image_url,
      proof_storage_path: payment.proof_storage_path,
      proof_file_name: payment.proof_file_name,
      fee_invoice_id: payment.fee_invoice_id,
      student_reg_no: payment.student_reg_no,
      student_id: payment.student_id,
      course_name: payment.course_name,
      notes: payment.notes?.trim() || undefined,
      receipt_number: undefined, // Issued ONLY after verification
      submitted_at: nowIso,
      cloud_synced: false
    };

    if (!isDemoPreviewSession() && isSupabaseConfigured() && supabase) {
      const { cloud_synced: _ignoreSync, ...dbPayload } = newRecord;
      const { error } = await supabase.from('payment_records').insert([
        {
          ...dbPayload,
          receipt_number: null,
          receipt_issued_at: null,
          verified_by: null,
          verified_at: null,
          rejection_reason: null
        }
      ]);

      if (error) {
        if (error.code === '23505') {
          return {
            success: false,
            record: null as any,
            error: `Duplicate Transaction ID / UTR rejected by database ("${cleanTxn}").`
          };
        }
        return {
          success: false,
          record: null as any,
          error: `Cloud database could not record payment submission: ${error.message}`
        };
      }
      newRecord.cloud_synced = true;
    }

    demoPaymentRecords.unshift(newRecord);
    persistFinanceStores();

    return { success: true, record: newRecord };
  },

  async verifyPaymentRecord(
    recordId: string,
    verifiedBy: string,
    receiptNumber?: string,
    actorRole?: string,
    verificationNotes?: string,
    actorContext?: FinanceActorContext
  ): Promise<{ success: boolean; receipt_number: string; error?: string }> {
    // STRICT SECURITY: NEVER permit verification if actorRole is missing, undefined, unauthorized, or inactive
    const auth = await authorizeFinanceAction({
      actorRole,
      actorContext,
      requiredPermission: 'can_verify_payments',
      actionLabel: 'verify payment transactions'
    });

    if (!auth.authorized) {
      return {
        success: false,
        receipt_number: '',
        error: auth.error || 'Access Denied: You do not have permission to verify payments.'
      };
    }

    const target = demoPaymentRecords.find(r => r.id === recordId);
    if (!target && !auth.isLiveSession) {
      return { success: false, receipt_number: '', error: 'Payment record not found.' };
    }

    if (!auth.isLiveSession && target && target.status === 'verified') {
      return {
        success: false,
        receipt_number: target.receipt_number || '',
        error: 'Payment record is already verified.'
      };
    }

    let finalReceiptNo = generateUniqueReceiptNumber(receiptNumber);
    const nowIso = new Date().toISOString();
    const verifierLabel = (verifiedBy || '').trim() || (auth.role === 'president' ? 'President' : 'Accountant');

    if (auth.isLiveSession && isSupabaseConfigured() && supabase) {
      const { data: rpcData, error: rpcErr } = await supabase.rpc('verify_payment_record', {
        p_record_id: recordId,
        p_verification_notes: verificationNotes || null
      });

      if (rpcErr) {
        return {
          success: false,
          receipt_number: '',
          error: `Payment verification rejected by server [${rpcErr.code || 'ERR'}]: ${rpcErr.message}`
        };
      }

      if (rpcData) {
        finalReceiptNo =
          typeof rpcData === 'string'
            ? rpcData
            : (rpcData as any).receipt_number || finalReceiptNo;
      }
    }

    demoPaymentRecords = demoPaymentRecords.map(r =>
      r.id === recordId
        ? {
            ...r,
            status: 'verified',
            receipt_number: finalReceiptNo,
            receipt_issued_at: nowIso,
            verified_by: verifierLabel,
            verified_at: nowIso,
            rejection_reason: undefined,
            verification_notes: verificationNotes || r.verification_notes,
            cloud_synced: auth.isLiveSession ? true : r.cloud_synced
          }
        : r
    );

    if (target?.fee_invoice_id) {
      demoFeeInvoices = demoFeeInvoices.map(inv =>
        inv.id === target.fee_invoice_id || inv.invoice_no === target.fee_invoice_id
          ? { ...inv, status: 'paid', cloud_synced: auth.isLiveSession ? true : inv.cloud_synced }
          : inv
      );
    }

    if (target && !demoLedgerEntries.some(e => e.linked_payment_id === recordId)) {
      demoLedgerEntries.unshift({
        id: generateSecureUUID(),
        entry_type: 'income',
        category: target.payment_type,
        title: `${target.payment_type.toUpperCase()} Verified Payment — ${target.donor_or_student_name}`,
        amount: target.amount,
        date: target.date || getKolkataCurrentDate(),
        payment_mode: target.payment_method === 'cash' ? 'cash' : target.payment_method === 'bank_transfer' ? 'bank_transfer' : 'upi_qr',
        reference_no: finalReceiptNo,
        linked_payment_id: recordId,
        notes: target.notes || `UTR/TXN: ${target.transaction_id}`,
        recorded_by: verifierLabel,
        created_at: nowIso,
        cloud_synced: auth.isLiveSession ? true : false
      });
    }

    if (target) {
      demoPaymentAuditLogs.unshift({
        id: generateSecureUUID(),
        payment_type: target.payment_type,
        action: 'verify_payment',
        changed_by: verifierLabel,
        timestamp: nowIso,
        details: `Verified ${target.reference_number} (${target.amount}) and issued official receipt ${finalReceiptNo}.`,
        cloud_synced: auth.isLiveSession ? true : false
      });
    }

    persistFinanceStores();

    return { success: true, receipt_number: finalReceiptNo };
  },

  async rejectPaymentRecord(
    recordId: string,
    actorRole: string,
    actorName: string,
    reason: string,
    actorContext?: FinanceActorContext
  ): Promise<{ success: boolean; error?: string }> {
    const auth = await authorizeFinanceAction({
      actorRole,
      actorContext,
      requiredPermission: 'can_reject_payments',
      actionLabel: 'reject payment transactions'
    });

    if (!auth.authorized) {
      return {
        success: false,
        error: auth.error || 'Access Denied: You do not have permission to reject payments.'
      };
    }

    const cleanReason = (reason || '').trim();
    if (cleanReason.length < 3) {
      return {
        success: false,
        error: 'Please enter a valid rejection reason (minimum 3 characters).'
      };
    }

    const target = demoPaymentRecords.find(r => r.id === recordId);
    if (!target && !auth.isLiveSession) {
      return { success: false, error: 'Payment record not found.' };
    }

    const nowIso = new Date().toISOString();
    const reviewerLabel = (actorName || '').trim() || (auth.role === 'president' ? 'President' : 'Accountant');

    if (auth.isLiveSession && isSupabaseConfigured() && supabase) {
      const { error: rpcErr } = await supabase.rpc('reject_payment_record', {
        p_record_id: recordId,
        p_reason: cleanReason
      });

      if (rpcErr) {
        return {
          success: false,
          error: `Payment rejection failed on server [${rpcErr.code || 'ERR'}]: ${rpcErr.message}`
        };
      }
    }

    demoPaymentRecords = demoPaymentRecords.map(r =>
      r.id === recordId
        ? {
            ...r,
            status: 'rejected',
            rejection_reason: cleanReason,
            receipt_number: undefined,
            receipt_issued_at: undefined,
            verified_by: reviewerLabel,
            verified_at: nowIso,
            cloud_synced: auth.isLiveSession ? true : r.cloud_synced
          }
        : r
    );

    if (target) {
      demoPaymentAuditLogs.unshift({
        id: generateSecureUUID(),
        payment_type: target.payment_type,
        action: 'reject_payment',
        changed_by: reviewerLabel,
        timestamp: nowIso,
        details: `Rejected ${target.reference_number} (TXN: ${target.transaction_id}). Reason: ${cleanReason}`,
        cloud_synced: auth.isLiveSession ? true : false
      });
    }

    persistFinanceStores();
    return { success: true };
  },

  // ====================================================================
  // PHASE 3.1 + FINANCE DEPT: FEE INVOICES, LEDGER & ACCOUNTANT RBAC
  // Zero hardcoded fake UPI handles!
  // ====================================================================
  getStudentFeeAccount(
    studentRegNo: string,
    options?: {
      verificationPhoneLast4?: string;
      actorRole?: string;
      actorStudentId?: string;
      isStaffOrOwner?: boolean;
    }
  ): {
    found: boolean;
    pii_masked?: boolean;
    requires_verification?: boolean;
    student_name?: string;
    student_reg?: string;
    course_name?: string;
    month?: string;
    amount_due: number;
    invoice_no?: string;
    status: 'paid' | 'unpaid' | 'waived' | 'overdue';
    upi_payment_uri?: string;
  } {
    const cleaned = studentRegNo.trim().toUpperCase();
    const invoiceMatch = demoFeeInvoices.find(inv => (inv.student_reg || '').toUpperCase() === cleaned);
    if (!invoiceMatch) {
      return { found: false, amount_due: 0, status: 'unpaid' };
    }

    const studentRec = demoStudents.find(
      s => s.student_registration_no.toUpperCase() === cleaned || s.id === invoiceMatch.student_id
    );
    const guardianRec = demoGuardians.find(g => g.student_id === (studentRec?.id || invoiceMatch.student_id));
    const roleLower = (options?.actorRole || '').trim().toLowerCase();
    const isStaff = ['president', 'accountant', 'nazim_e_taleemaat'].includes(roleLower);
    const isOwner = !!options?.actorStudentId && (
      options.actorStudentId === invoiceMatch.student_id ||
      options.actorStudentId === studentRec?.id ||
      options.actorStudentId === studentRec?.profile_id
    );
    const cleanLast4 = (options?.verificationPhoneLast4 || '').replace(/\D/g, '');
    const storedPhones = [studentRec?.guardian_phone || '', guardianRec?.guardian_phone || '']
      .map(p => p.replace(/\D/g, ''))
      .filter(p => p.length >= 4);
    const phoneVerified = cleanLast4.length === 4 && storedPhones.some(p => p.slice(-4) === cleanLast4);
    const isVerifiedAccess = Boolean(options?.isStaffOrOwner || isStaff || isOwner || phoneVerified);

    const feeConfig = demoQRConfigs.find(c => c.type === 'fees');
    const verifiedUpiId =
      feeConfig && feeConfig.is_configured && feeConfig.is_active && feeConfig.upi_id?.trim()
        ? feeConfig.upi_id.trim()
        : undefined;

    const upiUri = verifiedUpiId
      ? `upi://pay?pa=${encodeURIComponent(verifiedUpiId)}&pn=${encodeURIComponent(feeConfig?.account_title || 'JAMIA HASSAN BIN SABIT')}&am=${invoiceMatch.amount}&cu=INR&tn=${encodeURIComponent(`Fee-${cleaned}-${invoiceMatch.invoice_no}`)}`
      : undefined;

    const rawName = invoiceMatch.student_name || studentRec?.name || 'Registered Student';

    return {
      found: true,
      pii_masked: !isVerifiedAccess,
      requires_verification: !isVerifiedAccess,
      student_name: isVerifiedAccess ? rawName : maskStudentNamePII(rawName),
      student_reg: cleaned,
      course_name: isVerifiedAccess ? (studentRec?.course_name || 'Academic Program') : 'Verified Program (Sign in or verify phone for details)',
      month: invoiceMatch.month_year,
      amount_due: invoiceMatch.status === 'unpaid' || invoiceMatch.status === 'overdue' ? invoiceMatch.amount : 0,
      invoice_no: invoiceMatch.invoice_no,
      status: invoiceMatch.status,
      upi_payment_uri: isVerifiedAccess ? upiUri : undefined
    };
  },

  async getFeeInvoices(options?: CloudReadOptions): Promise<FeeInvoice[]> {
    if (!isDemoPreviewSession() && isSupabaseConfigured() && supabase) {
      try {
        const { data, error } = await supabase
          .from('fee_invoices')
          .select('*')
          .order('due_date', { ascending: false });
        if (!error && Array.isArray(data)) {
          const synced = data.map((inv: any) => ({ ...inv, cloud_synced: true }));
          if (synced.length > 0) {
            demoFeeInvoices = synced;
            persistFinanceStores(false);
          }
          return synced;
        }
        if (error) {
          handleCloudReadError('getFeeInvoices', error, options);
          return [];
        }
      } catch (err: any) {
        if (err instanceof Error && err.message.startsWith('getFeeInvoices cloud read failed:')) throw err;
        handleCloudReadError('getFeeInvoices', err, options);
        return [];
      }
    }
    return demoFeeInvoices.map(f => ({ ...f }));
  },

  async updateFeeInvoiceStatus(
    invoiceId: string,
    status: 'paid' | 'unpaid' | 'waived' | 'overdue',
    actorRole: string,
    actorName: string,
    actorContext?: FinanceActorContext
  ): Promise<{ success: boolean; error?: string }> {
    const auth = await authorizeFinanceAction({
      actorRole,
      actorContext,
      requiredPermission: 'can_manage_fees',
      actionLabel: 'update fee invoice records'
    });
    if (!auth.authorized) {
      return { success: false, error: auth.error || 'Access Denied: Insufficient permission to update fee records.' };
    }

    const nowIso = new Date().toISOString();
    if (auth.isLiveSession && isSupabaseConfigured() && supabase) {
      const { error } = await supabase
        .from('fee_invoices')
        .update({ status, updated_at: nowIso })
        .eq('id', invoiceId);
      if (error) {
        return { success: false, error: `Cloud fee invoice update failed: ${error.message}` };
      }
      await supabase.from('payment_audit_logs').insert([
        {
          id: generateSecureUUID(),
          payment_type: 'fees',
          action: 'update',
          changed_by: actorName,
          changed_by_user_id: auth.userId || null,
          timestamp: nowIso,
          details: `Updated Fee Invoice ${invoiceId} status to ${status.toUpperCase()}.`
        }
      ]);
    }

    demoFeeInvoices = demoFeeInvoices.map(inv =>
      inv.id === invoiceId
        ? { ...inv, status, cloud_synced: auth.isLiveSession ? true : inv.cloud_synced }
        : inv
    );
    demoPaymentAuditLogs.unshift({
      id: generateSecureUUID(),
      payment_type: 'fees',
      action: 'update',
      changed_by: actorName,
      timestamp: nowIso,
      details: `Updated Fee Invoice ${invoiceId} status to ${status.toUpperCase()}.`,
      cloud_synced: auth.isLiveSession ? true : false
    });
    persistFinanceStores();
    return { success: true };
  },

  async createFeeInvoice(
    input: { student_reg: string; student_name: string; amount: number; month_year: string; due_date: string },
    actorRole: string,
    actorContext?: FinanceActorContext
  ): Promise<{ success: boolean; invoice?: FeeInvoice; error?: string }> {
    const auth = await authorizeFinanceAction({
      actorRole,
      actorContext,
      requiredPermission: 'can_manage_fees',
      actionLabel: 'create fee challans'
    });
    if (!auth.authorized) {
      return { success: false, error: auth.error || 'Access Denied: Insufficient permission to create fee challans.' };
    }
    if (!input.student_reg.trim() || !input.student_name.trim() || !input.amount || input.amount <= 0) {
      return { success: false, error: 'Valid student registration, student name, and positive fee amount are required.' };
    }

    const num = `RCP-${Math.floor(200 + Math.random() * 799)}-${Date.now().toString().slice(-3)}`;
    const created: FeeInvoice = {
      id: num,
      invoice_no: num,
      student_id: `std-${Date.now().toString().slice(-4)}`,
      student_name: input.student_name.trim(),
      student_reg: input.student_reg.trim().toUpperCase(),
      amount: Number(input.amount),
      due_date: input.due_date,
      month_year: input.month_year,
      status: 'unpaid',
      cloud_synced: auth.isLiveSession ? true : false
    };

    if (auth.isLiveSession && isSupabaseConfigured() && supabase) {
      const { cloud_synced: _ignore, ...dbRow } = created;
      const { error } = await supabase.from('fee_invoices').insert([
        { ...dbRow, created_by_user_id: auth.userId || null }
      ]);
      if (error) {
        return { success: false, error: `Cloud fee challan creation failed: ${error.message}` };
      }
    }

    demoFeeInvoices.unshift(created);
    persistFinanceStores();
    return { success: true, invoice: created };
  },

  async getFinancialLedgerEntries(options?: CloudReadOptions): Promise<FinancialLedgerEntry[]> {
    if (!isDemoPreviewSession() && isSupabaseConfigured() && supabase) {
      try {
        const { data, error } = await supabase
          .from('financial_ledger')
          .select('*')
          .order('date', { ascending: false });
        if (!error && Array.isArray(data)) {
          const synced = data.map((e: any) => ({ ...e, cloud_synced: true }));
          if (synced.length > 0) {
            demoLedgerEntries = synced;
            persistFinanceStores(false);
          }
          return synced;
        }
        if (error) {
          handleCloudReadError('getFinancialLedgerEntries', error, options);
          return [];
        }
      } catch (err: any) {
        if (err instanceof Error && err.message.startsWith('getFinancialLedgerEntries cloud read failed:')) throw err;
        handleCloudReadError('getFinancialLedgerEntries', err, options);
        return [];
      }
    }
    return demoLedgerEntries
      .map(e => ({ ...e }))
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  },

  async addFinancialLedgerEntry(
    entry: Omit<FinancialLedgerEntry, 'id' | 'created_at' | 'recorded_by'>,
    actorRole: string,
    actorName: string,
    actorContext?: FinanceActorContext
  ): Promise<{ success: boolean; entry?: FinancialLedgerEntry; error?: string }> {
    const auth = await authorizeFinanceAction({
      actorRole,
      actorContext,
      requiredPermission: 'can_view_income_expense',
      actionLabel: 'record income/expense ledger entries'
    });
    if (!auth.authorized) {
      return { success: false, error: auth.error || 'Access Denied: Insufficient permission to record income/expense entries.' };
    }
    if (!entry.title.trim() || !entry.amount || entry.amount <= 0) {
      return { success: false, error: 'Title and positive amount are required.' };
    }

    const nowIso = new Date().toISOString();
    const created: FinancialLedgerEntry = {
      ...entry,
      id: generateSecureUUID(),
      recorded_by: actorName,
      is_verified_immutable: true,
      created_at: nowIso,
      cloud_synced: auth.isLiveSession ? true : false
    };

    if (auth.isLiveSession && isSupabaseConfigured() && supabase) {
      const { cloud_synced: _ignore, ...dbRow } = created;
      const { error } = await supabase
        .from('financial_ledger')
        .insert([{ ...dbRow, recorded_by_user_id: auth.userId || null }]);
      if (error) {
        return { success: false, error: `Cloud ledger save failed: ${error.message}` };
      }
      await supabase.from('payment_audit_logs').insert([
        {
          id: generateSecureUUID(),
          payment_type: (['zakat', 'imdad', 'fees', 'donations', 'educational_support'].includes(created.category)
            ? created.category
            : 'settings') as any,
          action: 'ledger_entry',
          changed_by: actorName,
          changed_by_user_id: auth.userId || null,
          timestamp: nowIso,
          details: `Recorded ${created.entry_type.toUpperCase()} (${created.category}): ${created.title} — ₹${created.amount}`
        }
      ]);
    }

    demoLedgerEntries.unshift(created);
    demoPaymentAuditLogs.unshift({
      id: generateSecureUUID(),
      payment_type: (['zakat', 'imdad', 'fees', 'donations', 'educational_support'].includes(created.category)
        ? created.category
        : 'settings') as any,
      action: 'ledger_entry',
      changed_by: actorName,
      timestamp: nowIso,
      details: `Recorded ${created.entry_type.toUpperCase()} (${created.category}): ${created.title} — ₹${created.amount}`,
      cloud_synced: auth.isLiveSession ? true : false
    });
    persistFinanceStores();
    return { success: true, entry: created };
  },

  async recordDirectFinanceReceipt(
    input: {
      payment_type: PaymentCategory;
      donor_or_student_name: string;
      contact_phone: string;
      amount: number;
      transaction_id: string;
      payment_method: 'qr_upi' | 'bank_transfer' | 'cash' | 'upi_manual';
      fee_invoice_id?: string;
      student_reg_no?: string;
      notes?: string;
    },
    actorRole: string,
    actorName: string,
    actorContext?: FinanceActorContext
  ): Promise<{ success: boolean; paymentRecord?: PaymentRecord; ledgerEntry?: FinancialLedgerEntry; receipt_number?: string; error?: string }> {
    const auth = await authorizeFinanceAction({
      actorRole,
      actorContext,
      requiredPermission: input.payment_type === 'fees' ? 'can_manage_fees' : 'can_verify_payments',
      actionLabel: 'record received Zakat, Imdad, donation, or fee payments'
    });
    if (!auth.authorized) {
      return {
        success: false,
        error: auth.error || 'Access Denied: President or authorized Accountant permission required to enter receipts.'
      };
    }
    if (auth.role === 'accountant' && !demoAccountantPermissions.can_verify_payments) {
      return {
        success: false,
        error: 'Access Denied: Accountant payment verification permission is disabled by the President.'
      };
    }

    const cleanName = (input.donor_or_student_name || '').trim();
    const cleanTxn = (input.transaction_id || '').trim();
    const cleanAmount = Number(input.amount);
    if (!cleanName || !cleanTxn || !Number.isFinite(cleanAmount) || cleanAmount <= 0) {
      return { success: false, error: 'Donor/Student name, transaction/voucher reference, and positive INR amount are required.' };
    }

    const duplicateTxn = demoPaymentRecords.some(
      r => r.status !== 'rejected' && !r.is_reversed && r.transaction_id.trim().toLowerCase() === cleanTxn.toLowerCase()
    );
    if (duplicateTxn) {
      return { success: false, error: `Duplicate Reference/UTR: "${cleanTxn}" is already recorded on an active payment.` };
    }

    const nowIso = new Date().toISOString();
    const todayIST = getKolkataCurrentDate();
    const actorLabel = (actorName || '').trim() || (auth.role === 'president' ? 'President' : 'Accountant Office');
    const receiptNo = generateUniqueReceiptNumber();
    const paymentId = generateSecureUUID();
    const ledgerId = generateSecureUUID();
    const modeMap: FinancialLedgerEntry['payment_mode'] =
      input.payment_method === 'cash' ? 'cash' : input.payment_method === 'bank_transfer' ? 'bank_transfer' : 'upi_qr';

    const newPayment: PaymentRecord = {
      id: paymentId,
      payment_type: input.payment_type,
      donor_or_student_name: cleanName,
      contact_phone: (input.contact_phone || '').trim(),
      amount: cleanAmount,
      transaction_id: cleanTxn,
      reference_number: `JHB-${todayIST.replace(/-/g, '')}-${Math.floor(1000 + Math.random() * 9000)}`,
      date: todayIST,
      status: 'verified',
      payment_method: input.payment_method,
      fee_invoice_id: input.fee_invoice_id?.trim() || undefined,
      student_reg_no: input.student_reg_no?.trim() || undefined,
      notes: input.notes?.trim() || undefined,
      receipt_number: receiptNo,
      receipt_issued_at: nowIso,
      verified_by: actorLabel,
      verified_at: nowIso,
      submitted_at: nowIso,
      recorded_by_role: auth.role,
      is_verified_immutable: true,
      cloud_synced: auth.isLiveSession ? true : false
    };

    const newLedger: FinancialLedgerEntry = {
      id: ledgerId,
      entry_type: 'income',
      category: input.payment_type,
      title: `${input.payment_type.toUpperCase()} Receipt — ${cleanName}`,
      amount: cleanAmount,
      date: todayIST,
      payment_mode: modeMap,
      reference_no: receiptNo,
      linked_payment_id: paymentId,
      is_verified_immutable: true,
      notes: input.notes?.trim() || `Direct office intake | TXN/Ref: ${cleanTxn}`,
      recorded_by: actorLabel,
      created_at: nowIso,
      cloud_synced: auth.isLiveSession ? true : false
    };

    if (auth.isLiveSession && isSupabaseConfigured() && supabase) {
      const { cloud_synced: _i1, ...dbPayment } = newPayment;
      const { error: payErr } = await supabase.from('payment_records').insert([{ ...dbPayment, created_by_user_id: auth.userId || null }]);
      if (payErr) {
        return { success: false, error: `Cloud payment insert failed: ${payErr.message}` };
      }

      const { cloud_synced: _i2, ...dbLedger } = newLedger;
      const { error: ledErr } = await supabase.from('financial_ledger').insert([{ ...dbLedger, recorded_by_user_id: auth.userId || null }]);
      if (ledErr) {
        return {
          success: false,
          error: `Payment saved, but ledger insert failed [${ledErr.code || 'ERR'}]: ${ledErr.message}. Contact President to reverse this receipt manually.`
        };
      }

      if (newPayment.fee_invoice_id) {
        await supabase.from('fee_invoices').update({ status: 'paid' }).eq('id', newPayment.fee_invoice_id);
      }

      await supabase.from('payment_audit_logs').insert([
        {
          id: generateSecureUUID(),
          payment_type: input.payment_type,
          action: 'verify_payment',
          changed_by: actorLabel,
          changed_by_user_id: auth.userId || null,
          timestamp: nowIso,
          details: `Direct office receipt ${receiptNo} recorded for ${input.payment_type.toUpperCase()} — ${cleanName} (₹${cleanAmount}, Ref: ${cleanTxn}).`
        }
      ]);
    }

    demoPaymentRecords.unshift(newPayment);
    demoLedgerEntries.unshift(newLedger);
    if (newPayment.fee_invoice_id) {
      demoFeeInvoices = demoFeeInvoices.map(inv =>
        inv.id === newPayment.fee_invoice_id || inv.invoice_no === newPayment.fee_invoice_id
          ? { ...inv, status: 'paid', cloud_synced: auth.isLiveSession ? true : inv.cloud_synced }
          : inv
      );
    }
    demoPaymentAuditLogs.unshift({
      id: generateSecureUUID(),
      payment_type: input.payment_type,
      action: 'verify_payment',
      changed_by: actorLabel,
      timestamp: nowIso,
      details: `Direct office receipt ${receiptNo} recorded for ${input.payment_type.toUpperCase()} — ${cleanName} (₹${cleanAmount}, Ref: ${cleanTxn}).`,
      cloud_synced: auth.isLiveSession ? true : false
    });
    persistFinanceStores();

    return {
      success: true,
      paymentRecord: newPayment,
      ledgerEntry: newLedger,
      receipt_number: receiptNo
    };
  },

  async reverseFinancialTransaction(
    input: { ledgerEntryId: string; reason: string },
    actorRole: string,
    actorName: string,
    actorContext?: FinanceActorContext
  ): Promise<{ success: boolean; reversalEntry?: FinancialLedgerEntry; originalEntry?: FinancialLedgerEntry; error?: string }> {
    const auth = await authorizeFinanceAction({
      actorRole,
      actorContext,
      presidentOnly: true,
      actionLabel: 'authorize financial transaction reversals'
    });
    if (!auth.authorized) {
      return {
        success: false,
        error: auth.error || 'Access Denied: Only the President may authorize financial transaction reversals.'
      };
    }

    const cleanReason = (input.reason || '').trim();
    if (cleanReason.length < 5) {
      return {
        success: false,
        error: 'Mandatory audit reason (minimum 5 characters) is required for any financial reversal.'
      };
    }

    const idx = demoLedgerEntries.findIndex(e => e.id === input.ledgerEntryId);
    if (idx === -1) {
      return { success: false, error: 'Financial ledger entry not found.' };
    }

    const original = demoLedgerEntries[idx];
    if (original.is_reversed) {
      return { success: false, error: 'This ledger entry has already been reversed.' };
    }
    if (original.reversal_of_entry_id) {
      return { success: false, error: 'A reversal counter-entry cannot itself be reversed.' };
    }

    const nowIso = new Date().toISOString();
    const todayIST = getKolkataCurrentDate();
    const presidentLabel = (actorName || '').trim() || 'Qari Muhammad Huzaifa Nawabi (President)';
    const reversalId = generateSecureUUID();
    const reversalRef = `REV-${original.reference_no || original.id.slice(0, 8)}`;

    const counterEntry: FinancialLedgerEntry = {
      id: reversalId,
      entry_type: original.entry_type === 'income' ? 'expense' : 'income',
      category: original.category,
      title: `REVERSAL: ${original.title}`,
      title_hi: original.title_hi ? `उलट प्रविष्टि: ${original.title_hi}` : undefined,
      title_ur: original.title_ur ? `واپسی / تصحیح اندراج: ${original.title_ur}` : undefined,
      amount: original.amount,
      date: todayIST,
      payment_mode: original.payment_mode,
      reference_no: reversalRef,
      linked_payment_id: original.linked_payment_id,
      linked_imdad_id: original.linked_imdad_id,
      approved_by_president: presidentLabel,
      is_verified_immutable: true,
      reversal_of_entry_id: original.id,
      reversal_reason: cleanReason,
      notes: `President-authorized reversal of ${original.reference_no || original.id}. Reason: ${cleanReason}`,
      recorded_by: presidentLabel,
      created_at: nowIso,
      cloud_synced: auth.isLiveSession ? true : false
    };

    const updatedOriginal: FinancialLedgerEntry = {
      ...original,
      is_reversed: true,
      reversed_by_entry_id: reversalId,
      reversal_reason: cleanReason,
      reversed_by: presidentLabel,
      reversed_at: nowIso,
      cloud_synced: auth.isLiveSession ? true : original.cloud_synced
    };

    if (auth.isLiveSession && isSupabaseConfigured() && supabase) {
      const { error: rpcErr } = await supabase.rpc('reverse_financial_ledger_entry', {
        p_entry_id: original.id,
        p_reason: cleanReason
      });
      if (rpcErr) {
        return { success: false, error: `Cloud reversal failed [${rpcErr.code || 'ERR'}]: ${rpcErr.message}` };
      }
    }

    demoLedgerEntries[idx] = updatedOriginal;
    demoLedgerEntries.unshift(counterEntry);

    if (original.linked_payment_id) {
      demoPaymentRecords = demoPaymentRecords.map(pr =>
        pr.id === original.linked_payment_id
          ? {
              ...pr,
              is_reversed: true,
              reversal_reason: cleanReason,
              reversed_by: presidentLabel,
              reversed_at: nowIso,
              reversed_by_entry_id: reversalId,
              cloud_synced: auth.isLiveSession ? true : pr.cloud_synced
            }
          : pr
      );
    }

    demoPaymentAuditLogs.unshift({
      id: generateSecureUUID(),
      payment_type: (['zakat', 'imdad', 'fees', 'donations', 'educational_support'].includes(original.category)
        ? original.category
        : 'settings') as any,
      action: 'reversal',
      changed_by: presidentLabel,
      timestamp: nowIso,
      details: `President reversed ledger entry ${original.reference_no || original.id} (₹${original.amount}) via counter-entry ${reversalRef}. Reason: ${cleanReason}`,
      cloud_synced: auth.isLiveSession ? true : false
    });
    persistFinanceStores();

    return {
      success: true,
      reversalEntry: counterEntry,
      originalEntry: updatedOriginal
    };
  },

  async deleteFinancialLedgerEntry(
    _entryId: string,
    _actorRole: string,
    _actorName: string,
    _actorContext?: FinanceActorContext
  ): Promise<{ success: boolean; error?: string }> {
    // P0 Security Policy: Permanent hard deletion of financial ledger entries is strictly disabled.
    // All ledger corrections must use President-authorized transaction reversal (reverseFinancialTransaction)
    // with a mandatory audit reason to preserve historical balances and immutable audit logs.
    return {
      success: false,
      error:
        '42501 Security Policy: Direct deletion of financial ledger transactions is permanently disabled. Use President Transaction Reversal (reverseFinancialTransaction) with a mandatory audit reason to preserve historical INR balances and immutable audit trails.'
    };
  },

  async getAccountantPermissions(): Promise<AccountantPermissionConfig> {
    if (!isDemoPreviewSession() && isSupabaseConfigured() && supabase) {
      try {
        const { data, error } = await supabase
          .from('accountant_permissions')
          .select('*')
          .limit(1)
          .maybeSingle();
        if (!error && data) {
          const synced: AccountantPermissionConfig = { ...DEFAULT_ACCOUNTANT_PERMISSIONS, ...data, cloud_synced: true };
          demoAccountantPermissions = synced;
          persistFinanceStores(false);
          return synced;
        }
      } catch (err) {
        console.warn('[Finance] Cloud accountant permissions read failed:', err);
      }
    }
    return { ...demoAccountantPermissions };
  },

  async updateAccountantPermissions(
    updates: Partial<AccountantPermissionConfig>,
    actorRole: string,
    actorName: string,
    actorContext?: FinanceActorContext
  ): Promise<{ success: boolean; permissions?: AccountantPermissionConfig; error?: string }> {
    const auth = await authorizeFinanceAction({
      actorRole,
      actorContext,
      presidentOnly: true,
      actionLabel: 'modify Accountant financial permissions'
    });
    if (!auth.authorized) {
      return {
        success: false,
        error: auth.error || 'Access Denied: Only the President may modify Accountant financial permissions.'
      };
    }

    const nowIso = new Date().toISOString();
    const nextPerms: AccountantPermissionConfig = {
      ...demoAccountantPermissions,
      ...updates,
      updated_by: actorName,
      updated_at: nowIso,
      cloud_synced: auth.isLiveSession ? true : false
    };

    if (auth.isLiveSession && isSupabaseConfigured() && supabase) {
      const { cloud_synced: _ignore, ...dbRow } = nextPerms;
      const { error } = await supabase
        .from('accountant_permissions')
        .upsert({ ...dbRow, updated_by_user_id: auth.userId || null }, { onConflict: 'id' });
      if (error) {
        return {
          success: false,
          error: `Cloud database permission update failed: ${error.message}`
        };
      }
      await supabase.from('payment_audit_logs').insert([
        {
          id: generateSecureUUID(),
          payment_type: 'permissions',
          action: 'permission_update',
          changed_by: actorName,
          changed_by_user_id: auth.userId || null,
          timestamp: nowIso,
          details: `Updated Accountant RBAC permissions (QR/Bank Settings Access=${nextPerms.can_manage_payment_settings}, Verify=${nextPerms.can_verify_payments}, Reject=${nextPerms.can_reject_payments}).`
        }
      ]);
    }

    demoAccountantPermissions = nextPerms;
    demoPaymentAuditLogs.unshift({
      id: generateSecureUUID(),
      payment_type: 'permissions',
      action: 'permission_update',
      changed_by: actorName,
      timestamp: nowIso,
      details: `Updated Accountant RBAC permissions (QR/Bank Settings Access=${nextPerms.can_manage_payment_settings}, Verify=${nextPerms.can_verify_payments}, Reject=${nextPerms.can_reject_payments}).`,
      cloud_synced: auth.isLiveSession ? true : false
    });
    persistFinanceStores();

    return { success: true, permissions: { ...demoAccountantPermissions } };
  },

  // ====================================================================
  // PHASE 3.3: PRESIDENT-CONTROLLED PAYMENT SETTINGS & AUDIT LOGS
  // ====================================================================
  async updatePresidentPaymentSettings(
    type: PaymentCategory,
    updates: Partial<QRPaymentConfig>,
    authorizedRole: string,
    authorizedBy: string,
    actorContext?: FinanceActorContext
  ): Promise<{ success: boolean; config?: QRPaymentConfig; error?: string }> {
    const auth = await authorizeFinanceAction({
      actorRole: authorizedRole,
      actorContext,
      requiredPermission: 'can_manage_payment_settings',
      actionLabel: 'configure or modify institutional payment accounts'
    });

    if (!auth.authorized) {
      return {
        success: false,
        error:
          auth.error ||
          'Access Denied: Only the President (صدرِ محترم) has authority to configure or modify institutional payment accounts.'
      };
    }

    const timestamp = new Date().toISOString();
    const existing = demoQRConfigs.find(c => c.type === type);
    if (!existing) {
      return { success: false, error: `Unknown payment category "${type}".` };
    }

    const normalizedType = normalizeAccountType(updates.account_type ?? existing.account_type);
    const updatedConfig: QRPaymentConfig = {
      ...existing,
      ...updates,
      account_type: normalizedType,
      is_configured: updates.is_configured ?? true,
      last_updated: getKolkataCurrentDate(),
      last_updated_by: authorizedBy || (auth.role === 'president' ? 'President' : 'Accountant'),
      cloud_synced: auth.isLiveSession ? true : false
    };

    const newLog: PaymentAuditLog = {
      id: generateSecureUUID(),
      payment_type: type,
      action: updates.is_configured === false ? 'clear' : updates.is_active === false ? 'deactivate' : 'update',
      changed_by: authorizedBy || 'President',
      timestamp,
      details:
        updates.is_configured === false
          ? `Payment details for ${type.toUpperCase()} reset to unconfigured state.`
          : `Payment credentials for ${type.toUpperCase()} updated: UPI=${updates.upi_id || 'N/A'}, Account=${updates.account_number || 'N/A'}, Bank=${updates.bank_name || 'N/A'}, Type=${normalizedType}, Active=${updates.is_active ?? true}.`,
      cloud_synced: auth.isLiveSession ? true : false
    };

    if (auth.isLiveSession && isSupabaseConfigured() && supabase) {
      const { cloud_synced: _ignore1, ...dbPayload } = updatedConfig;
      const { error } = await supabase
        .from('qr_payment_configs')
        .upsert(
          {
            ...dbPayload,
            updated_at: timestamp,
            updated_by_user_id: auth.userId || null
          },
          { onConflict: 'id' }
        );
      if (error) {
        return {
          success: false,
          error: `Cloud database failed to save payment settings: ${error.message}`
        };
      }

      const { cloud_synced: _ignore2, ...dbLog } = newLog;
      await supabase
        .from('payment_audit_logs')
        .insert([{ ...dbLog, changed_by_user_id: auth.userId || null }]);
    }

    demoQRConfigs = demoQRConfigs.map(c => (c.type === type ? updatedConfig : c));
    demoPaymentAuditLogs.unshift(newLog);
    persistFinanceStores();

    return { success: true, config: updatedConfig };
  },

  async updatePresidentPaymentConfig(
    type: PaymentCategory,
    updates: Partial<QRPaymentConfig>,
    authorizedRole: string,
    authorizedBy: string,
    actorContext?: FinanceActorContext
  ): Promise<{ success: boolean; config?: QRPaymentConfig; error?: string }> {
    return this.updatePresidentPaymentSettings(type, updates, authorizedRole, authorizedBy, actorContext);
  },

  async getPaymentAuditLogs(options?: CloudReadOptions): Promise<PaymentAuditLog[]> {
    if (!isDemoPreviewSession() && isSupabaseConfigured() && supabase) {
      try {
        const { data, error } = await supabase
          .from('payment_audit_logs')
          .select('*')
          .order('timestamp', { ascending: false });
        if (error) {
          handleCloudReadError('getPaymentAuditLogs', error, options);
          return [];
        }
        if (!error && Array.isArray(data)) {
          const synced = data.map((l: any) => ({ ...l, cloud_synced: true }));
          if (synced.length > 0) {
            demoPaymentAuditLogs = synced;
            persistFinanceStores(false);
          }
          return synced;
        }
      } catch (err: any) {
        if (err instanceof Error && err.message.startsWith('getPaymentAuditLogs cloud read failed:')) throw err;
        handleCloudReadError('getPaymentAuditLogs', err, options);
        return [];
      }
    }
    return demoPaymentAuditLogs.map(l => ({ ...l }));
  },

  // ====================================================================
  // SAFE LOCAL FINANCE BACKUP & IDEMPOTENT CLOUD MIGRATION
  // Preserves all localStorage data (never deletes local records).
  // ====================================================================
  exportLocalFinanceBackup(): {
    exported_at: string;
    institution: string;
    institution_ur: string;
    president: string;
    address: string;
    currency: string;
    counts: {
      qr_configs: number;
      payment_records: number;
      fee_invoices: number;
      ledger_entries: number;
      payment_audit_logs: number;
      imdad_applications: number;
    };
    data: {
      qr_configs: QRPaymentConfig[];
      payment_records: PaymentRecord[];
      fee_invoices: FeeInvoice[];
      ledger_entries: FinancialLedgerEntry[];
      accountant_permissions: AccountantPermissionConfig;
      payment_audit_logs: PaymentAuditLog[];
      imdad_applications: ImdadApplication[];
    };
  } {
    const data = {
      qr_configs: demoQRConfigs.map(c => ({ ...c, account_type: normalizeAccountType(c.account_type) })),
      payment_records: demoPaymentRecords.map(r => ({ ...r })),
      fee_invoices: demoFeeInvoices.map(f => ({ ...f })),
      ledger_entries: demoLedgerEntries.map(e => ({ ...e })),
      accountant_permissions: { ...demoAccountantPermissions },
      payment_audit_logs: demoPaymentAuditLogs.map(l => ({ ...l })),
      imdad_applications: demoImdadApplications.map(a => ({ ...a }))
    };

    return {
      exported_at: new Date().toISOString(),
      institution: 'JAMIA HASSAN BIN SABIT',
      institution_ur: 'جامعہ حسّان بن ثابتؓ',
      president: 'Qari Muhammad Huzaifa Nawabi',
      address: 'B-20/21/1, Okhla Vihar, Shaheen Bagh, New Delhi, India',
      currency: 'INR',
      counts: {
        qr_configs: data.qr_configs.length,
        payment_records: data.payment_records.length,
        fee_invoices: data.fee_invoices.length,
        ledger_entries: data.ledger_entries.length,
        payment_audit_logs: data.payment_audit_logs.length,
        imdad_applications: data.imdad_applications.length
      },
      data
    };
  },

  exportAllBrowserLocalStorageBackup(): {
    schema_version: string;
    exported_at: string;
    origin: string;
    institution: string;
    institution_ur: string;
    president: string;
    address: string;
    currency: string;
    populated_key_count: number;
    total_inspected_keys: number;
    data: Record<string, any>;
  } {
    const knownStaticKeys = [
      'jh_accountant_perms_v1',
      'jh_admissions_local',
      'jh_ads_local',
      'jh_attendance_notifications',
      'jh_attendance_records',
      'jh_boards_snapshot',
      'jh_books_local',
      'jh_classes_local',
      'jh_course_subjects_local',
      'jh_daily_islamic_content_v1',
      'jh_diniyat_levels_local',
      'jh_enrollments_local',
      'jh_fee_invoices_v1',
      'jh_free_trial_configs_local',
      'jh_holidays_local',
      'jh_imdad_applications_v1',
      'jh_ledger_entries_v1',
      'jh_nazim_perms_v1',
      'jh_nazim_staff_v1',
      'jh_payment_audit_v2',
      'jh_payment_records_v2',
      'jh_prayer_announcements_v1',
      'jh_prayer_jamaat_schedules_v1',
      'jh_prayer_locations_v1',
      'jh_prayer_selected_location_v1',
      'jh_prayer_settings_v1',
      'jh_prayer_verified_calendar_v1',
      'jh_president_allowlist_local',
      'jh_qr_configs_v2',
      'jh_staff_audit_v1',
      'jh_students_local',
      'jh_student_trials',
      'jh_teacher_logs_local',
      'jh_teachers_local',
      'jh_video_lessons',
      'jh_zakat_imdad_policies_v1',
      'jh_zakat_rates_v1',
      'madrasa_lang'
    ];

    const allKeys = new Set<string>(knownStaticKeys);
    if (typeof window !== 'undefined' && typeof window.localStorage !== 'undefined') {
      for (let i = 0; i < window.localStorage.length; i += 1) {
        const k = window.localStorage.key(i);
        if (k && (k.startsWith('jh_') || k === 'madrasa_lang')) {
          allKeys.add(k);
        }
      }
    }

    const snapshot: Record<string, any> = {};
    let populatedKeyCount = 0;
    for (const key of Array.from(allKeys).sort()) {
      const raw =
        typeof window !== 'undefined' && typeof window.localStorage !== 'undefined'
          ? window.localStorage.getItem(key)
          : null;
      if (raw === null) {
        snapshot[key] = null;
        continue;
      }
      populatedKeyCount += 1;
      try {
        snapshot[key] = JSON.parse(raw);
      } catch {
        snapshot[key] = raw;
      }
    }

    return {
      schema_version: 'jhbs-browser-backup-v1',
      exported_at: new Date().toISOString(),
      origin: typeof window !== 'undefined' ? window.location?.origin || 'unknown' : 'server',
      institution: 'JAMIA HASSAN BIN SABIT',
      institution_ur: 'جامعہ حسّان بن ثابتؓ',
      president: 'Qari Muhammad Huzaifa Nawabi',
      address: 'B-20/21/1, Okhla Vihar, Shaheen Bagh, New Delhi, India',
      currency: 'INR',
      populated_key_count: populatedKeyCount,
      total_inspected_keys: Object.keys(snapshot).length,
      data: snapshot
    };
  },

  async migrateLocalFinanceToSupabase(
    actorRole: string,
    actorContext?: FinanceActorContext
  ): Promise<{
    success: boolean;
    migrated: {
      qr_configs: number;
      fee_invoices: number;
      payment_records: number;
      ledger_entries: number;
      payment_audit_logs: number;
      imdad_applications: number;
      accountant_permissions: number;
    };
    skipped_duplicates: number;
    error?: string;
  }> {
    const emptyCounts = {
      qr_configs: 0,
      fee_invoices: 0,
      payment_records: 0,
      ledger_entries: 0,
      payment_audit_logs: 0,
      imdad_applications: 0,
      accountant_permissions: 0
    };

    const auth = await authorizeFinanceAction({
      actorRole,
      actorContext,
      presidentOnly: true,
      actionLabel: 'migrate local Finance records to Supabase'
    });

    if (!auth.authorized) {
      return {
        success: false,
        migrated: emptyCounts,
        skipped_duplicates: 0,
        error: auth.error || 'Access Denied: Only the President may migrate Finance data to cloud.'
      };
    }

    if (!auth.isLiveSession || !isSupabaseConfigured() || !supabase) {
      return {
        success: false,
        migrated: emptyCounts,
        skipped_duplicates: 0,
        error: 'Cloud migration requires an active authenticated Supabase President session (not Preview Mode).'
      };
    }

    const migrated = { ...emptyCounts };
    let skipped = 0;

    try {
      // 1. Migrate configured QR payment configs without overwriting already-synced cloud configs
      const { data: existingQR, error: qrFetchErr } = await supabase
        .from('qr_payment_configs')
        .select('id');
      if (qrFetchErr) {
        return { success: false, migrated, skipped_duplicates: skipped, error: `QR table check failed: ${qrFetchErr.message}` };
      }
      const existingQRIds = new Set((existingQR || []).map((r: any) => r.id));
      for (const cfg of demoQRConfigs) {
        if (existingQRIds.has(cfg.id)) {
          skipped++;
          continue;
        }
        const { cloud_synced: _i, ...payload } = {
          ...cfg,
          account_type: normalizeAccountType(cfg.account_type)
        };
        const { error: insErr } = await supabase.from('qr_payment_configs').insert([payload]);
        if (insErr) {
          return { success: false, migrated, skipped_duplicates: skipped, error: `QR migration failed: ${insErr.message}` };
        }
        cfg.cloud_synced = true;
        migrated.qr_configs++;
      }

      // 2. Migrate Accountant Permissions if missing
      const { data: existingPerms, error: permErr } = await supabase
        .from('accountant_permissions')
        .select('id');
      if (permErr) {
        return { success: false, migrated, skipped_duplicates: skipped, error: `Permissions check failed: ${permErr.message}` };
      }
      if (!existingPerms || existingPerms.length === 0) {
        const { cloud_synced: _i, ...permPayload } = demoAccountantPermissions;
        const { error: insPermErr } = await supabase.from('accountant_permissions').insert([permPayload]);
        if (insPermErr) {
          return { success: false, migrated, skipped_duplicates: skipped, error: `Permissions migration failed: ${insPermErr.message}` };
        }
        demoAccountantPermissions.cloud_synced = true;
        migrated.accountant_permissions = 1;
      } else {
        skipped++;
      }

      // 3. Migrate Fee Invoices deduplicated by id/invoice_no
      const { data: existingInv, error: invErr } = await supabase
        .from('fee_invoices')
        .select('id, invoice_no');
      if (invErr) {
        return { success: false, migrated, skipped_duplicates: skipped, error: `Fee invoices check failed: ${invErr.message}` };
      }
      const existingInvKeys = new Set(
        (existingInv || []).flatMap((r: any) => [String(r.id), String(r.invoice_no || '').toUpperCase()])
      );
      for (const inv of demoFeeInvoices) {
        if (existingInvKeys.has(String(inv.id)) || existingInvKeys.has(String(inv.invoice_no).toUpperCase())) {
          skipped++;
          continue;
        }
        const { cloud_synced: _i, ...payload } = inv;
        const { error: insErr } = await supabase.from('fee_invoices').insert([payload]);
        if (insErr) {
          return { success: false, migrated, skipped_duplicates: skipped, error: `Fee invoice migration failed: ${insErr.message}` };
        }
        inv.cloud_synced = true;
        migrated.fee_invoices++;
      }

      // 4. Migrate Payment Records deduplicated by id, reference_number, or active transaction_id
      const { data: existingPay, error: payErr } = await supabase
        .from('payment_records')
        .select('id, reference_number, transaction_id, status');
      if (payErr) {
        return { success: false, migrated, skipped_duplicates: skipped, error: `Payment records check failed: ${payErr.message}` };
      }
      const existingPayIds = new Set((existingPay || []).map((r: any) => String(r.id)));
      const existingPayRefs = new Set((existingPay || []).map((r: any) => String(r.reference_number || '').toUpperCase()));
      const existingActiveTxns = new Set(
        (existingPay || [])
          .filter((r: any) => r.status !== 'rejected')
          .map((r: any) => String(r.transaction_id || '').trim().toUpperCase())
      );

      for (const rec of demoPaymentRecords) {
        const cleanTxn = rec.transaction_id.trim().toUpperCase();
        if (
          existingPayIds.has(String(rec.id)) ||
          existingPayRefs.has(rec.reference_number.toUpperCase()) ||
          (rec.status !== 'rejected' && existingActiveTxns.has(cleanTxn))
        ) {
          skipped++;
          continue;
        }
        const { cloud_synced: _i, ...payload } = rec;
        const { error: insErr } = await supabase.from('payment_records').insert([payload]);
        if (insErr) {
          return { success: false, migrated, skipped_duplicates: skipped, error: `Payment record migration failed: ${insErr.message}` };
        }
        rec.cloud_synced = true;
        migrated.payment_records++;
      }

      // 5. Migrate Financial Ledger deduplicated by id or linked_payment_id
      const { data: existingLed, error: ledErr } = await supabase
        .from('financial_ledger')
        .select('id, linked_payment_id');
      if (ledErr) {
        return { success: false, migrated, skipped_duplicates: skipped, error: `Ledger check failed: ${ledErr.message}` };
      }
      const existingLedIds = new Set((existingLed || []).map((r: any) => String(r.id)));
      const existingLinkedPayIds = new Set(
        (existingLed || []).map((r: any) => r.linked_payment_id).filter(Boolean).map(String)
      );
      for (const entry of demoLedgerEntries) {
        if (
          existingLedIds.has(String(entry.id)) ||
          (entry.linked_payment_id && existingLinkedPayIds.has(String(entry.linked_payment_id)))
        ) {
          skipped++;
          continue;
        }
        const { cloud_synced: _i, ...payload } = entry;
        const { error: insErr } = await supabase.from('financial_ledger').insert([payload]);
        if (insErr) {
          return { success: false, migrated, skipped_duplicates: skipped, error: `Ledger migration failed: ${insErr.message}` };
        }
        entry.cloud_synced = true;
        migrated.ledger_entries++;
      }

      // 6. Migrate Audit Logs deduplicated by id
      const { data: existingLogs, error: logErr } = await supabase
        .from('payment_audit_logs')
        .select('id');
      if (logErr) {
        return { success: false, migrated, skipped_duplicates: skipped, error: `Audit log check failed: ${logErr.message}` };
      }
      const existingLogIds = new Set((existingLogs || []).map((r: any) => String(r.id)));
      for (const log of demoPaymentAuditLogs) {
        if (existingLogIds.has(String(log.id))) {
          skipped++;
          continue;
        }
        const { cloud_synced: _i, ...payload } = log;
        const { error: insErr } = await supabase.from('payment_audit_logs').insert([payload]);
        if (insErr) {
          return { success: false, migrated, skipped_duplicates: skipped, error: `Audit log migration failed: ${insErr.message}` };
        }
        log.cloud_synced = true;
        migrated.payment_audit_logs++;
      }

      // 7. Migrate Imdad Applications deduplicated by id
      const { data: existingImd, error: imdErr } = await supabase
        .from('imdad_applications')
        .select('id');
      if (imdErr) {
        return { success: false, migrated, skipped_duplicates: skipped, error: `Imdad check failed: ${imdErr.message}` };
      }
      const existingImdIds = new Set((existingImd || []).map((r: any) => String(r.id)));
      for (const app of demoImdadApplications) {
        if (existingImdIds.has(String(app.id))) {
          skipped++;
          continue;
        }
        const { cloud_synced: _i, ...payload } = app;
        const { error: insErr } = await supabase.from('imdad_applications').insert([payload]);
        if (insErr) {
          return { success: false, migrated, skipped_duplicates: skipped, error: `Imdad migration failed: ${insErr.message}` };
        }
        app.cloud_synced = true;
        migrated.imdad_applications++;
      }

      // Preserve all localStorage records cleanly with updated cloud_synced flags
      persistFinanceStores();

      return {
        success: true,
        migrated,
        skipped_duplicates: skipped
      };
    } catch (err: any) {
      return {
        success: false,
        migrated,
        skipped_duplicates: skipped,
        error: err?.message || 'Unexpected cloud migration error'
      };
    }
  },

  // ====================================================================
  // PHASE 3.3: WEEKLY TIMETABLE WITH ALL SEVEN DAYS & HOLIDAYS
  // President and Nazim-e-Taleemaat have academic scheduling authorization.
  // ====================================================================
  async getAllClasses(filterMode?: 'all' | 'online' | 'offline'): Promise<ClassItem[]> {
    let list = [...demoClasses];
    if (filterMode && filterMode !== 'all') {
      list = list.filter(c => c.class_type === filterMode);
    }
    return list;
  },

  async updateClassSchedule(
    classId: string,
    updates: Partial<ClassItem>,
    authorizedRole: string,
    authorizedBy: string
  ): Promise<{ success: boolean; updatedClass?: ClassItem; error?: string }> {
    const auth = await authorizeAcademicOrAdminAction({
      actorRole: authorizedRole,
      allowedRoles: ['president', 'nazim_e_taleemaat'],
      actionLabel: 'configure class schedules and holidays'
    });
    if (!auth.authorized) {
      return {
        success: false,
        error: auth.error || 'Access Denied: Only the President and Nazim-e-Taleemaat may configure class schedules and holidays.'
      };
    }

    let found = false;
    let target: ClassItem | undefined;

    demoClasses = demoClasses.map(c => {
      if (c.id === classId) {
        found = true;
        target = { ...c, ...updates };
        return target;
      }
      return c;
    });

    if (!found) {
      return { success: false, error: `Class with ID "${classId}" not found.` };
    }
    persistClasses();

    if (auth.isLiveSession && isSupabaseConfigured() && supabase) {
      try {
        const dbPayload: any = {};
        if (updates.schedule_days) dbPayload.schedule_days = updates.schedule_days;
        if (updates.start_time) dbPayload.start_time = updates.start_time;
        if (updates.end_time) dbPayload.end_time = updates.end_time;
        if (updates.status) dbPayload.status = updates.status;
        if (Object.keys(dbPayload).length > 0) {
          await supabase.from('classes').update(dbPayload).eq('id', classId);
        }
      } catch (e) {}
    }

    return { success: true, updatedClass: target };
  },

  async addClassHolidayException(
    classId: string,
    exception: ClassHolidayException,
    authorizedRole: string,
    authorizedBy: string
  ): Promise<{ success: boolean; error?: string }> {
    const auth = await authorizeAcademicOrAdminAction({
      actorRole: authorizedRole,
      allowedRoles: ['president', 'nazim_e_taleemaat'],
      actionLabel: 'authorize holiday exceptions'
    });
    if (!auth.authorized) {
      return {
        success: false,
        error: auth.error || 'Access Denied: Only the President and Nazim-e-Taleemaat may authorize holiday exceptions.'
      };
    }

    let found = false;
    demoClasses = demoClasses.map(c => {
      if (c.id === classId) {
        found = true;
        const currentExceptions = c.date_exceptions || [];
        const filtered = currentExceptions.filter(e => e.date !== exception.date);
        return {
          ...c,
          date_exceptions: [...filtered, { ...exception, authorized_by: authorizedBy }]
        };
      }
      return c;
    });

    if (!found) {
      return { success: false, error: `Class with ID "${classId}" not found.` };
    }
    persistClasses();

    return { success: true };
  },

  isClassSessionHoliday(classItem: ClassItem, dateStr: string): {
    isHoliday: boolean;
    reason: string;
    isAuthorizedException: boolean;
  } {
    // 1. Check date-specific exceptions first
    if (classItem.date_exceptions && classItem.date_exceptions.length > 0) {
      const match = classItem.date_exceptions.find(e => e.date === dateStr);
      if (match) {
        if (match.type === 'closure') {
          return {
            isHoliday: true,
            reason: match.reason_ur || match.reason || 'Date-Specific Authorized Closure (خصوصی تعطیل)',
            isAuthorizedException: true
          };
        }
        if (match.type === 'authorized_session') {
          return {
            isHoliday: false,
            reason: match.reason_ur || match.reason || 'Authorized One-Time Class Session (خصوصی منظور شدہ نشست)',
            isAuthorizedException: true
          };
        }
      }
    }

    // 2. Check weekly holiday using strict Asia/Kolkata (IST) weekday
    const dayOfWeek = getKolkataWeekday(dateStr);

    if (classItem.weekly_holidays && classItem.weekly_holidays.includes(dayOfWeek)) {
      return {
        isHoliday: true,
        reason: `Weekly Holiday: ${dayOfWeek} (ہفتہ وار تعطیل)`,
        isAuthorizedException: false
      };
    }

    return {
      isHoliday: false,
      reason: 'Regular Scheduled Class Day',
      isAuthorizedException: false
    };
  },

  // ====================================================================
  // PHASE 3.3: MADRASA CALENDAR & OFFICIAL HOLIDAY SERVICES
  // ====================================================================
  async getMadrasaHolidays(filterCategory?: string): Promise<MadrasaHoliday[]> {
    let list = [...demoHolidays];
    if (filterCategory && filterCategory !== 'all') {
      list = list.filter(h => h.category === filterCategory);
    }
    return list;
  },

  async addMadrasaHoliday(
    holiday: Omit<MadrasaHoliday, 'id'>,
    callerRole?: string,
    callerName?: string
  ): Promise<{ success: boolean; holiday?: MadrasaHoliday; error?: string }> {
    const auth = await authorizeAcademicOrAdminAction({
      actorRole: callerRole,
      allowedRoles: ['president', 'nazim_e_taleemaat'],
      actionLabel: 'announce madrasa holidays'
    });
    if (!auth.authorized) {
      return {
        success: false,
        error: auth.error || 'Access Denied: Only President and Nazim-e-Taleemaat may announce madrasa holidays.'
      };
    }

    const newHoliday: MadrasaHoliday = {
      ...holiday,
      id: `hol-${Date.now()}`,
      created_by: callerName || callerRole || 'Administration'
    };
    demoHolidays.unshift(newHoliday);
    persistHolidays();
    return { success: true, holiday: newHoliday };
  },

  async updateMadrasaHoliday(
    id: string,
    updates: Partial<MadrasaHoliday>,
    callerRole?: string
  ): Promise<{ success: boolean; error?: string }> {
    const auth = await authorizeAcademicOrAdminAction({
      actorRole: callerRole,
      allowedRoles: ['president', 'nazim_e_taleemaat'],
      actionLabel: 'modify madrasa holidays'
    });
    if (!auth.authorized) {
      return {
        success: false,
        error: auth.error || 'Access Denied: Only President and Nazim-e-Taleemaat may modify madrasa holidays.'
      };
    }

    let found = false;
    demoHolidays = demoHolidays.map(h => {
      if (h.id === id) {
        found = true;
        return { ...h, ...updates };
      }
      return h;
    });

    if (!found) {
      return { success: false, error: `Holiday with ID "${id}" not found.` };
    }
    persistHolidays();
    return { success: true };
  },

  async deleteMadrasaHoliday(
    id: string,
    callerRole?: string
  ): Promise<{ success: boolean; error?: string }> {
    const auth = await authorizeAcademicOrAdminAction({
      actorRole: callerRole,
      allowedRoles: ['president', 'nazim_e_taleemaat'],
      actionLabel: 'remove madrasa holidays'
    });
    if (!auth.authorized) {
      return {
        success: false,
        error: auth.error || 'Access Denied: Only President and Nazim-e-Taleemaat may remove madrasa holidays.'
      };
    }

    demoHolidays = demoHolidays.filter(h => h.id !== id);
    persistHolidays();
    return { success: true };
  },

  getTodayMadrasaStatus(): {
    isOpen: boolean;
    status: string;
    statusUr: string;
    holidayTitle?: string;
    holidayTitleUr?: string;
    isJumuah: boolean;
  } {
    const dateStr = getKolkataCurrentDate();
    const isFriday = getKolkataWeekday(dateStr) === 'Friday';

    // Check if active holiday matches today in Asia/Kolkata
    const matchingHoliday = demoHolidays.find(h => {
      if (h.is_recurring_weekly && h.recurring_day === 'Friday' && isFriday) return true;
      if (h.status === 'active' && dateStr >= h.start_date && dateStr <= h.end_date) return true;
      return false;
    });

    if (matchingHoliday) {
      return {
        isOpen: false,
        status: matchingHoliday.title,
        statusUr: matchingHoliday.title_ur,
        holidayTitle: matchingHoliday.title,
        holidayTitleUr: matchingHoliday.title_ur,
        isJumuah: isFriday
      };
    }

    return {
      isOpen: true,
      status: 'Madrasa in Regular Academic Session',
      statusUr: 'جامعہ میں باقاعدہ تعلیمی و تدریسی سرگرمیاں جاری ہیں',
      isJumuah: isFriday
    };
  },

  getTimeSlots(): ClassScheduleSlot[] {
    return [...MADRASA_TIME_SLOTS];
  },

  // ====================================================================
  // PHASE 3.3: DYNAMIC ACADEMIC HIERARCHY, SUBJECTS & PDF BOOKS
  // Hierarchy: Course → Year/Level/Darja → Subject → Book → PDF
  // System works correctly with zero books!
  // ====================================================================
  async getCourseSubjects(courseId?: string, levelId?: string): Promise<CourseSubject[]> {
    let list = [...demoSubjects].filter(s => !s.is_archived);
    if (courseId && courseId !== 'all') {
      list = list.filter(s => s.course_id === courseId);
    }
    if (levelId && levelId !== 'all') {
      list = list.filter(s => !s.level_id || s.level_id === levelId);
    }
    return list.sort((a, b) => a.order_index - b.order_index);
  },

  async addCourseSubject(
    subject: Omit<CourseSubject, 'id'>,
    callerRole?: string
  ): Promise<{ success: boolean; subject?: CourseSubject; error?: string }> {
    const auth = await authorizeAcademicOrAdminAction({
      actorRole: callerRole,
      allowedRoles: ['president', 'nazim_e_taleemaat'],
      actionLabel: 'add course subjects'
    });
    if (!auth.authorized) {
      return { success: false, error: auth.error || 'Access Denied: Only President and Nazim-e-Taleemaat may add subjects.' };
    }

    const newSubject: CourseSubject = {
      ...subject,
      id: `subj-${Date.now()}`
    };
    demoSubjects.push(newSubject);
    persistSubjects();
    return { success: true, subject: newSubject };
  },

  async updateCourseSubject(
    id: string,
    updates: Partial<CourseSubject>,
    callerRole?: string
  ): Promise<{ success: boolean; error?: string }> {
    const auth = await authorizeAcademicOrAdminAction({
      actorRole: callerRole,
      allowedRoles: ['president', 'nazim_e_taleemaat'],
      actionLabel: 'edit course subjects'
    });
    if (!auth.authorized) {
      return { success: false, error: auth.error || 'Access Denied: Only President and Nazim-e-Taleemaat may edit subjects.' };
    }

    demoSubjects = demoSubjects.map(s => s.id === id ? { ...s, ...updates } : s);
    persistSubjects();
    return { success: true };
  },

  async deleteCourseSubject(
    id: string,
    callerRole?: string
  ): Promise<{ success: boolean; error?: string }> {
    const auth = await authorizeAcademicOrAdminAction({
      actorRole: callerRole,
      allowedRoles: ['president', 'nazim_e_taleemaat'],
      actionLabel: 'archive course subjects'
    });
    if (!auth.authorized) {
      return { success: false, error: auth.error || 'Access Denied: Only President and Nazim-e-Taleemaat may archive subjects.' };
    }

    demoSubjects = demoSubjects.map(s => s.id === id ? { ...s, is_archived: true } : s);
    persistSubjects();
    return { success: true };
  },

  async getBooks(filters?: {
    course_id?: string;
    level_id?: string;
    subject_id?: string;
    class_id?: string;
    published_only?: boolean;
  }): Promise<BookItem[]> {
    let list = [...demoBooks];

    if (!isDemoPreviewSession() && isSupabaseConfigured() && supabase && !(globalThis as any).__jhBooksMissing) {
      try {
        const { data, error } = await supabase
          .from('books')
          .select('id, title_english, title_urdu, course_id, year_level, subject, author, author_urdu, publisher, description, description_urdu, pdf_url, pdf_name, display_order, status, created_by, created_at, updated_at')
          .order('display_order', { ascending: true });
        if (error) {
          if (isMissingTableOrRpcError(error)) {
            (globalThis as any).__jhBooksMissing = true;
          }
        } else if (Array.isArray(data) && data.length > 0) {
          const localById = new Map(demoBooks.map(b => [b.id, b]));
          const mappedRemote: BookItem[] = data.map((row: any, idx: number) => {
            const localMatch = localById.get(row.id);
            const subjMatch = demoSubjects.find(
              s => s.course_id === row.course_id && (s.name === row.subject || s.id === row.subject || s.name_ur === row.subject)
            );
            return {
              id: row.id,
              title: row.title_english || localMatch?.title || 'Book',
              title_hi: localMatch?.title_hi,
              title_ur: row.title_urdu || localMatch?.title_ur || row.title_english || 'کتاب',
              course_id: row.course_id || localMatch?.course_id || 'diniyat',
              level_id: row.year_level || localMatch?.level_id,
              subject_id: subjMatch?.id || localMatch?.subject_id || row.subject || 'general',
              class_id: localMatch?.class_id,
              author: row.author || localMatch?.author,
              author_hi: localMatch?.author_hi,
              author_ur: row.author_urdu || localMatch?.author_ur,
              publisher: row.publisher || localMatch?.publisher,
              edition: localMatch?.edition,
              language: localMatch?.language || 'Bilingual',
              description: row.description || localMatch?.description,
              description_hi: localMatch?.description_hi,
              description_ur: row.description_urdu || localMatch?.description_ur,
              notes: localMatch?.notes,
              file_name: row.pdf_name || localMatch?.file_name,
              file_size_bytes: localMatch?.file_size_bytes,
              file_url: row.pdf_url || localMatch?.file_url,
              storage_path:
                (typeof row.pdf_url === 'string' &&
                  row.pdf_url.match(/\/storage\/v1\/object\/public\/course-books\/(pdfs\/[^?#]+)/i)?.[1]) ||
                localMatch?.storage_path,
              storage_type: row.pdf_url ? 'cloud' : (localMatch?.storage_type || 'local_preview'),
              is_published: row.status ? row.status === 'published' : (localMatch?.is_published ?? true),
              order_index: Number(row.display_order ?? localMatch?.order_index ?? idx + 1),
              created_at: row.created_at || localMatch?.created_at || new Date().toISOString(),
              updated_at: row.updated_at || localMatch?.updated_at,
              created_by: row.created_by || localMatch?.created_by
            };
          });
          const remoteIds = new Set(mappedRemote.map(b => b.id));
          list = [...mappedRemote, ...demoBooks.filter(b => !remoteIds.has(b.id))];
        }
      } catch {
        // Use local list cleanly
      }
    }

    if (filters?.published_only) {
      list = list.filter(b => b.is_published);
    }
    if (filters?.course_id && filters.course_id !== 'all') {
      list = list.filter(b => b.course_id === filters.course_id);
    }
    if (filters?.level_id && filters.level_id !== 'all') {
      list = list.filter(b => !b.level_id || b.level_id === filters.level_id);
    }
    if (filters?.subject_id && filters.subject_id !== 'all') {
      list = list.filter(b => b.subject_id === filters.subject_id);
    }
    if (filters?.class_id && filters.class_id !== 'all') {
      list = list.filter(b => !b.class_id || b.class_id === filters.class_id);
    }

    return list.sort((a, b) => a.order_index - b.order_index);
  },

  async addBook(
    book: Omit<BookItem, 'id' | 'created_at'>,
    callerRole?: string,
    creatorName?: string
  ): Promise<{ success: boolean; book?: BookItem; error?: string }> {
    const auth = await authorizeAcademicOrAdminAction({
      actorRole: callerRole,
      allowedRoles: ['president', 'nazim_e_taleemaat'],
      actionLabel: 'add books to the syllabus catalogue'
    });
    if (!auth.authorized) {
      return { success: false, error: auth.error || 'Access Denied: Only President and Nazim-e-Taleemaat may add books to the syllabus catalogue.' };
    }

    const nowIso = new Date().toISOString();
    const newBook: BookItem = {
      ...book,
      id: `bk-${Date.now()}`,
      created_at: nowIso,
      created_by: creatorName || callerRole || 'Authorized Faculty'
    };

    if (auth.isLiveSession && isSupabaseConfigured() && supabase && !(globalThis as any).__jhBooksMissing) {
      try {
        const courseObj = OFFICIAL_COURSES.find(c => c.id === newBook.course_id);
        const subjObj = demoSubjects.find(s => s.id === newBook.subject_id);
        const { error: dbErr } = await supabase.from('books').insert([
          {
            id: newBook.id,
            title_english: newBook.title,
            title_urdu: newBook.title_ur,
            course_id: newBook.course_id,
            course_name: courseObj?.name || newBook.course_id,
            course_name_urdu: courseObj?.name_ur || newBook.course_id,
            year_level: newBook.level_id || null,
            subject: subjObj?.name || newBook.subject_id,
            subject_urdu: subjObj?.name_ur || newBook.subject_id,
            author: newBook.author || null,
            author_urdu: newBook.author_ur || null,
            publisher: newBook.publisher || null,
            description: newBook.description || null,
            description_urdu: newBook.description_ur || null,
            pdf_url: newBook.file_url || null,
            pdf_name: newBook.file_name || null,
            display_order: newBook.order_index || 1,
            status: newBook.is_published ? 'published' : 'draft',
            created_by: newBook.created_by,
            created_at: nowIso
          }
        ]);
        if (dbErr && isMissingTableOrRpcError(dbErr)) {
          (globalThis as any).__jhBooksMissing = true;
        }
      } catch {}
    }

    demoBooks.push(newBook);
    persistBooks();
    return { success: true, book: newBook };
  },

  async updateBook(
    id: string,
    updates: Partial<BookItem>,
    callerRole?: string
  ): Promise<{ success: boolean; error?: string }> {
    const auth = await authorizeAcademicOrAdminAction({
      actorRole: callerRole,
      allowedRoles: ['president', 'nazim_e_taleemaat'],
      actionLabel: 'edit syllabus books'
    });
    if (!auth.authorized) {
      return { success: false, error: auth.error || 'Access Denied: Only President and Nazim-e-Taleemaat may edit books.' };
    }

    let found = false;
    let updatedItem: BookItem | undefined;
    demoBooks = demoBooks.map(b => {
      if (b.id === id) {
        found = true;
        updatedItem = { ...b, ...updates, updated_at: new Date().toISOString() };
        return updatedItem;
      }
      return b;
    });

    if (!found) {
      return { success: false, error: `Book with ID "${id}" not found.` };
    }
    persistBooks();

    if (auth.isLiveSession && updatedItem && isSupabaseConfigured() && supabase && !(globalThis as any).__jhBooksMissing) {
      try {
        const subjObj = demoSubjects.find(s => s.id === updatedItem!.subject_id);
        await supabase
          .from('books')
          .update({
            title_english: updatedItem.title,
            title_urdu: updatedItem.title_ur,
            course_id: updatedItem.course_id,
            year_level: updatedItem.level_id || null,
            subject: subjObj?.name || updatedItem.subject_id,
            subject_urdu: subjObj?.name_ur || updatedItem.subject_id,
            author: updatedItem.author || null,
            author_urdu: updatedItem.author_ur || null,
            publisher: updatedItem.publisher || null,
            description: updatedItem.description || null,
            description_urdu: updatedItem.description_ur || null,
            pdf_url: updatedItem.file_url || null,
            pdf_name: updatedItem.file_name || null,
            display_order: updatedItem.order_index,
            status: updatedItem.is_published ? 'published' : 'draft',
            updated_at: updatedItem.updated_at
          })
          .eq('id', id);
      } catch {}
    }

    return { success: true };
  },

  async deleteBook(
    id: string,
    callerRole?: string
  ): Promise<{ success: boolean; error?: string }> {
    const auth = await authorizeAcademicOrAdminAction({
      actorRole: callerRole,
      allowedRoles: ['president', 'nazim_e_taleemaat'],
      actionLabel: 'remove books from the library'
    });
    if (!auth.authorized) {
      return { success: false, error: auth.error || 'Access Denied: Only President and Nazim-e-Taleemaat may remove books from the library.' };
    }

    const targetBook = demoBooks.find(b => b.id === id);
    demoBooks = demoBooks.filter(b => b.id !== id);
    persistBooks();

    if (auth.isLiveSession && isSupabaseConfigured() && supabase && !(globalThis as any).__jhBooksMissing) {
      try {
        await supabase.from('books').delete().eq('id', id);
      } catch {}
    }

    // Safely clean up unreferenced PDF object in 'course-books' bucket
    const derivedPath =
      targetBook?.storage_path ||
      targetBook?.file_url?.match(/\/storage\/v1\/object\/public\/course-books\/(pdfs\/[^?#]+)/i)?.[1];
    if (
      auth.isLiveSession &&
      derivedPath &&
      targetBook?.storage_type === 'cloud' &&
      isSupabaseConfigured() &&
      supabase?.storage
    ) {
      const stillReferencedLocally = demoBooks.some(
        b => b.storage_path === derivedPath || (targetBook.file_url && b.file_url === targetBook.file_url)
      );
      if (!stillReferencedLocally) {
        try {
          await supabase.storage.from('course-books').remove([decodeURIComponent(derivedPath)]);
        } catch {}
      }
    }

    return { success: true };
  },

  async validateAndUploadBookPDF(file: File): Promise<{
    success: boolean;
    file_name: string;
    file_size_bytes: number;
    file_url?: string;
    storage_path?: string;
    storage_type: 'cloud' | 'local_preview';
    cloud_notice?: string;
    error?: string;
  }> {
    if (!file.name.toLowerCase().endsWith('.pdf') && file.type !== 'application/pdf') {
      return {
        success: false,
        file_name: file.name,
        file_size_bytes: file.size,
        storage_type: 'local_preview',
        error: 'Invalid file format: Only PDF documents (.pdf) are permitted in the library catalogue.'
      };
    }

    const MAX_SIZE = 25 * 1024 * 1024;
    if (file.size > MAX_SIZE) {
      return {
        success: false,
        file_name: file.name,
        file_size_bytes: file.size,
        storage_type: 'local_preview',
        error: `File exceeds maximum allowed size (25 MB). Selected file is ${(file.size / (1024 * 1024)).toFixed(1)} MB.`
      };
    }

    let hasLiveSession = false;
    if (!isDemoPreviewSession() && isSupabaseConfigured() && supabase?.auth?.getSession) {
      try {
        const sessRes = await supabase.auth.getSession();
        hasLiveSession = !!sessRes?.data?.session?.user?.id;
      } catch {
        hasLiveSession = false;
      }
    }

    if (!isDemoPreviewSession() && isSupabaseConfigured() && supabase?.storage) {
      const cleanName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
      const path = `pdfs/${Date.now()}_${cleanName}`;
      try {
        const { data, error } = await supabase.storage
          .from('course-books')
          .upload(path, file, { contentType: 'application/pdf', cacheControl: '3600', upsert: false });
        if (!error && data) {
          const { data: pub } = supabase.storage.from('course-books').getPublicUrl(path);
          if (pub?.publicUrl) {
            return {
              success: true,
              file_name: file.name,
              file_size_bytes: file.size,
              file_url: pub.publicUrl,
              storage_path: path,
              storage_type: 'cloud',
              cloud_notice: 'PDF permanently uploaded to Supabase Storage bucket ("course-books").'
            };
          }
        }
        const errMsg = error?.message || 'Storage upload failed';
        if (hasLiveSession) {
          return {
            success: false,
            file_name: file.name,
            file_size_bytes: file.size,
            storage_type: 'local_preview',
            error: `Cloud PDF upload failed (${errMsg}). Verify Supabase Storage bucket "course-books" and President/Nazim storage policies — temporary blob URLs are blocked in live sessions.`
          };
        }
      } catch (err: any) {
        if (hasLiveSession) {
          return {
            success: false,
            file_name: file.name,
            file_size_bytes: file.size,
            storage_type: 'local_preview',
            error: `Cloud PDF upload error (${err?.message || 'network/storage error'}). Temporary blob URLs are blocked in live sessions.`
          };
        }
      }
    }

    const localUrl = typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function' ? URL.createObjectURL(file) : '';
    return {
      success: true,
      file_name: file.name,
      file_size_bytes: file.size,
      file_url: localUrl,
      storage_type: 'local_preview',
      cloud_notice: 'Local preview active (demo/unauthenticated session only). For permanent cross-device access, sign in with cloud storage bucket "course-books" provisioned.'
    };
  },

  // ====================================================================
  // PHASE 3.5: SEPARATE VIDEO LESSONS FOR EVERY CLASS
  // Canonical private video bucket: "course-recordings" (lessons/*)
  // ====================================================================

  async getVideoLessons(filters?: {
    course_id?: string;
    level_id?: string;
    subject_id?: string;
    class_id?: string;
    access_type?: LessonAccessType;
    is_public_free?: boolean;
    teacher_id?: string;
  }): Promise<VideoLesson[]> {
    let result = [...demoVideoLessons];

    if (!isDemoPreviewSession() && isSupabaseConfigured() && supabase && !(globalThis as any).__jhVideoLessonsMissing) {
      try {
        const { data, error } = await supabase
          .from('video_lessons')
          .select('*')
          .order('order_index', { ascending: true });
        if (!error && Array.isArray(data) && data.length > 0) {
          const mappedRemote: VideoLesson[] = data.map((row: any) => ({
            ...row,
            related_book_ids: Array.isArray(row.related_book_ids) ? row.related_book_ids : [],
            storage_type: row.storage_type || 'cloud',
            publication_status: row.publication_status || 'published'
          }));
          const remoteIds = new Set(mappedRemote.map(r => r.id));
          result = [...mappedRemote, ...demoVideoLessons.filter(v => !remoteIds.has(v.id))];
        } else if (error && isMissingTableOrRpcError(error)) {
          (globalThis as any).__jhVideoLessonsMissing = true;
        }
      } catch {
        // Fallback to local/demo catalogue cleanly
      }
    }

    if (filters?.course_id && filters.course_id !== 'all') {
      result = result.filter(v => v.course_id === filters.course_id);
    }
    if (filters?.level_id && filters.level_id !== 'all') {
      result = result.filter(v => v.level_id === filters.level_id);
    }
    if (filters?.subject_id && filters.subject_id !== 'all') {
      result = result.filter(v => v.subject_id === filters.subject_id);
    }
    if (filters?.class_id && filters.class_id !== 'all') {
      result = result.filter(v => v.class_id === filters.class_id);
    }
    if (filters?.access_type) {
      result = result.filter(v => v.access_type === filters.access_type);
    }
    if (filters?.is_public_free !== undefined) {
      result = result.filter(v => v.is_public_free === filters.is_public_free);
    }
    if (filters?.teacher_id) {
      result = result.filter(v => v.assigned_teacher_id === filters.teacher_id);
    }

    return result.sort((a, b) => a.order_index - b.order_index || a.lesson_number - b.lesson_number);
  },

  async getVideoLessonById(id: string): Promise<VideoLesson | null> {
    if (!isDemoPreviewSession() && isSupabaseConfigured() && supabase && !(globalThis as any).__jhVideoLessonsMissing) {
      try {
        const { data, error } = await supabase
          .from('video_lessons')
          .select('*')
          .eq('id', id)
          .maybeSingle();
        if (!error && data) {
          return data as VideoLesson;
        }
        if (error && isMissingTableOrRpcError(error)) {
          (globalThis as any).__jhVideoLessonsMissing = true;
        }
      } catch {}
    }
    const found = demoVideoLessons.find(v => v.id === id);
    return found || null;
  },

  async saveVideoLesson(
    lessonData: Partial<VideoLesson>,
    actor: { id: string; role: string; full_name?: string }
  ): Promise<{ success: boolean; lesson?: VideoLesson; error?: string }> {
    const auth = await authorizeAcademicOrAdminAction({
      actorRole: actor.role,
      allowedRoles: ['president', 'nazim_e_taleemaat', 'teacher', 'alima'],
      actorContext: { actorUserId: actor.id },
      actionLabel: 'publish or edit video lessons'
    });
    if (!auth.authorized) {
      return {
        success: false,
        error: auth.error || 'Security Restriction: Only assigned teachers, the President, or Nazim-e-Taleemaat may publish lessons.'
      };
    }

    const effectiveRole = auth.role || actor.role;
    const effectiveActorId = auth.userId || actor.id;
    const isPresident = effectiveRole === 'president';
    const isAcademicAdmin = ['president', 'nazim_e_taleemaat'].includes(effectiveRole);

    // 1. Fully Free Security Enforcement:
    // Only the President can enable or disable Fully Free access for each lesson or video.
    if (!isPresident) {
      if (lessonData.access_type === 'free_in_full' || lessonData.is_public_free === true || lessonData.president_approved_free === true) {
        return {
          success: false,
          error: 'Security Restriction: Only the President (صدرِ جامعہ) has administrative authority to enable or configure "Fully Free" (مکمل مفت) access. Faculty members may only select "Free Trial" or "Restricted".'
        };
      }
    }

    // 2. Reject temporary blob URLs in live authenticated sessions
    if (auth.isLiveSession && lessonData.video_url && lessonData.video_url.startsWith('blob:')) {
      return {
        success: false,
        error: 'Cloud Persistence Error: Temporary browser blob URLs cannot be saved in a live session. Upload the video to Supabase Storage bucket "course-recordings" or provide an authorized HTTPS stream URL.'
      };
    }

    // 3. Class Assignment & Faculty Enforcement:
    // Teachers may manage lessons for their assigned classes only!
    if (!isAcademicAdmin) {
      if (effectiveRole === 'teacher' || effectiveRole === 'alima') {
        const targetClass = demoClasses.find(c => c.id === lessonData.class_id);
        if (targetClass) {
          const isMatchedTeacher =
            targetClass.teacher_id === effectiveActorId ||
            targetClass.teacher_id === actor.id ||
            (isDemoPreviewSession() &&
              ((actor.full_name && targetClass.teacher_name_ur && actor.full_name === targetClass.teacher_name_ur) ||
                (actor.full_name && targetClass.teacher_name && actor.full_name === targetClass.teacher_name)));
          if (!isMatchedTeacher) {
            return {
              success: false,
              error: `Security Restriction: Faculty members may only manage video lessons for classes assigned to them. Class ${targetClass.name_ur || targetClass.name} is assigned to ${targetClass.teacher_name_ur || targetClass.teacher_name}.`
            };
          }
        }
      } else {
        return {
          success: false,
          error: 'Security Restriction: Only assigned teachers, the President, or academic administrators may publish lessons.'
        };
      }
    }

    if (lessonData.id) {
      // Edit existing
      let updated: VideoLesson | null = null;
      const existing = demoVideoLessons.find(item => item.id === lessonData.id) || (await this.getVideoLessonById(lessonData.id));
      if (!existing) {
        return { success: false, error: 'Video lesson not found' };
      }

      if (!isAcademicAdmin && existing.assigned_teacher_id !== effectiveActorId && existing.assigned_teacher_id !== actor.id) {
        return {
          success: false,
          error: 'Security Restriction: You cannot edit video lessons assigned to another instructor.'
        };
      }

      let finalAccessType = lessonData.access_type || existing.access_type;
      let finalPresidentApproved = existing.president_approved_free;
      let finalIsPublicFree = existing.is_public_free;

      if (isPresident) {
        if (lessonData.access_type) {
          finalAccessType = lessonData.access_type;
          const isFree = lessonData.access_type === 'free_in_full';
          finalPresidentApproved = isFree;
          finalIsPublicFree = isFree;
        }
      } else {
        finalAccessType = existing.access_type === 'free_in_full' ? 'free_in_full' : (lessonData.access_type || existing.access_type);
        finalPresidentApproved = existing.president_approved_free;
        finalIsPublicFree = existing.is_public_free;
      }

      updated = {
        ...existing,
        ...lessonData,
        access_type: finalAccessType,
        president_approved_free: finalPresidentApproved,
        is_public_free: finalIsPublicFree,
        president_approved_at: isPresident && finalPresidentApproved ? (existing.president_approved_at || new Date().toISOString()) : existing.president_approved_at,
        president_approved_by: isPresident && finalPresidentApproved ? (actor.full_name || 'Qari Muhammad Huzaifa Nawabi (President)') : existing.president_approved_by,
        updated_at: new Date().toISOString()
      } as VideoLesson;

      if (auth.isLiveSession && isSupabaseConfigured() && supabase && !(globalThis as any).__jhVideoLessonsMissing) {
        try {
          const { error: dbErr } = await supabase
            .from('video_lessons')
            .update({
              title: updated.title,
              title_ur: updated.title_ur,
              description: updated.description || null,
              description_ur: updated.description_ur || null,
              course_id: updated.course_id,
              level_id: updated.level_id || null,
              subject_id: updated.subject_id || null,
              class_id: updated.class_id,
              assigned_teacher_id: updated.assigned_teacher_id || null,
              teacher_name: updated.teacher_name || null,
              teacher_name_ur: updated.teacher_name_ur || null,
              video_url: updated.video_url,
              storage_path: updated.storage_path || null,
              video_type: updated.video_type,
              storage_type: updated.storage_type,
              duration_minutes: updated.duration_minutes || 30,
              duration_formatted: updated.duration_formatted || '30:00',
              publication_status: updated.publication_status,
              access_type: updated.access_type,
              preview_duration_seconds: updated.preview_duration_seconds || 600,
              is_public_free: updated.is_public_free,
              president_approved_free: Boolean(updated.president_approved_free),
              president_approved_by: updated.president_approved_by || null,
              president_approved_at: updated.president_approved_at || null,
              related_notes_title: updated.related_notes_title || null,
              updated_at: updated.updated_at
            })
            .eq('id', updated.id);
          if (dbErr) {
            if (isMissingTableOrRpcError(dbErr)) {
              (globalThis as any).__jhVideoLessonsMissing = true;
            } else {
              return { success: false, error: `Cloud video lesson update failed: ${dbErr.message}` };
            }
          }
        } catch (dbEx: any) {
          return { success: false, error: `Cloud video lesson update failed: ${dbEx?.message || 'database error'}` };
        }
      }

      const existsInLocal = demoVideoLessons.some(item => item.id === lessonData.id);
      demoVideoLessons = existsInLocal
        ? demoVideoLessons.map(item => (item.id === lessonData.id ? updated! : item))
        : [updated, ...demoVideoLessons];

      persistLessons();
      return { success: true, lesson: updated };
    } else {
      const isFreeRequested = lessonData.access_type === 'free_in_full' && isPresident;
      const defaultAccess = isPresident ? (lessonData.access_type || 'free_trial') : (lessonData.access_type === 'restricted' ? 'restricted' : 'free_trial');

      const newLesson: VideoLesson = {
        id: `vid-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        lesson_number: lessonData.lesson_number || (demoVideoLessons.length + 1),
        order_index: lessonData.order_index || (demoVideoLessons.length + 1),
        title: lessonData.title || 'New Class Lesson',
        title_hi: lessonData.title_hi,
        title_ur: lessonData.title_ur || 'نیا تعلیمی سبق',
        description: lessonData.description || '',
        description_hi: lessonData.description_hi,
        description_ur: lessonData.description_ur || '',
        course_id: lessonData.course_id || 'diniyat',
        level_id: lessonData.level_id,
        subject_id: lessonData.subject_id || 'subj-din-aqd',
        class_id: lessonData.class_id || 'cls-diniyat-online',
        assigned_teacher_id: lessonData.assigned_teacher_id || effectiveActorId,
        teacher_name: lessonData.teacher_name || actor.full_name || 'Assigned Faculty',
        teacher_name_ur: lessonData.teacher_name_ur || 'استاذِ محترم',
        video_url: lessonData.video_url || '',
        storage_path: lessonData.storage_path,
        video_type: lessonData.video_type || 'direct_url',
        storage_type: lessonData.storage_type || (lessonData.storage_path ? 'cloud' : 'direct_url'),
        duration_minutes: lessonData.duration_minutes || 30,
        duration_formatted: lessonData.duration_formatted || `${lessonData.duration_minutes || 30}:00`,
        related_book_ids: lessonData.related_book_ids || [],
        related_notes_title: lessonData.related_notes_title,
        related_notes_url: lessonData.related_notes_url,
        publication_status: lessonData.publication_status || 'published',
        access_type: defaultAccess,
        preview_duration_seconds: lessonData.preview_duration_seconds || 600,
        is_public_free: isFreeRequested,
        president_approved_free: isFreeRequested,
        president_approved_at: isFreeRequested ? new Date().toISOString() : undefined,
        president_approved_by: isFreeRequested ? (actor.full_name || 'Qari Muhammad Huzaifa Nawabi (President)') : undefined,
        created_at: new Date().toISOString(),
        created_by: actor.full_name || effectiveRole
      };

      if (auth.isLiveSession && isSupabaseConfigured() && supabase && !(globalThis as any).__jhVideoLessonsMissing) {
        try {
          const { error: dbErr } = await supabase.from('video_lessons').insert([
            {
              id: newLesson.id,
              lesson_number: newLesson.lesson_number,
              order_index: newLesson.order_index,
              title: newLesson.title,
              title_ur: newLesson.title_ur,
              description: newLesson.description || null,
              description_ur: newLesson.description_ur || null,
              course_id: newLesson.course_id,
              level_id: newLesson.level_id || null,
              subject_id: newLesson.subject_id || null,
              class_id: newLesson.class_id,
              assigned_teacher_id: newLesson.assigned_teacher_id || null,
              teacher_name: newLesson.teacher_name || null,
              teacher_name_ur: newLesson.teacher_name_ur || null,
              video_url: newLesson.video_url,
              storage_path: newLesson.storage_path || null,
              video_type: newLesson.video_type,
              storage_type: newLesson.storage_type,
              duration_minutes: newLesson.duration_minutes,
              duration_formatted: newLesson.duration_formatted,
              related_book_ids: newLesson.related_book_ids || [],
              related_notes_title: newLesson.related_notes_title || null,
              related_notes_url: newLesson.related_notes_url || null,
              publication_status: newLesson.publication_status,
              access_type: newLesson.access_type,
              preview_duration_seconds: newLesson.preview_duration_seconds,
              is_public_free: newLesson.is_public_free,
              president_approved_free: Boolean(newLesson.president_approved_free),
              president_approved_by: newLesson.president_approved_by || null,
              president_approved_at: newLesson.president_approved_at || null,
              created_at: newLesson.created_at,
              created_by: newLesson.created_by
            }
          ]);
          if (dbErr) {
            if (isMissingTableOrRpcError(dbErr)) {
              (globalThis as any).__jhVideoLessonsMissing = true;
            } else {
              return { success: false, error: `Cloud video lesson creation failed: ${dbErr.message}` };
            }
          }
        } catch (dbEx: any) {
          return { success: false, error: `Cloud video lesson creation failed: ${dbEx?.message || 'database error'}` };
        }
      }

      demoVideoLessons.push(newLesson);
      persistLessons();
      return { success: true, lesson: newLesson };
    }
  },

  async deleteVideoLesson(
    id: string,
    actor: { id: string; role: string; full_name?: string }
  ): Promise<{ success: boolean; error?: string }> {
    const auth = await authorizeAcademicOrAdminAction({
      actorRole: actor.role,
      allowedRoles: ['president', 'nazim_e_taleemaat', 'teacher', 'alima'],
      actorContext: { actorUserId: actor.id },
      actionLabel: 'delete video lessons'
    });
    if (!auth.authorized) {
      return { success: false, error: auth.error || 'Security Restriction: Unauthorized to delete video lessons.' };
    }

    const existing = demoVideoLessons.find(v => v.id === id) || (await this.getVideoLessonById(id));
    if (!existing) return { success: false, error: 'Lesson not found' };

    const effectiveRole = auth.role || actor.role;
    const isAcademicStaff = ['president', 'nazim_e_taleemaat'].includes(effectiveRole);
    if (!isAcademicStaff && existing.assigned_teacher_id !== (auth.userId || actor.id) && existing.assigned_teacher_id !== actor.id) {
      return { success: false, error: 'Security Restriction: You cannot delete lessons assigned to other teachers.' };
    }

    if (auth.isLiveSession && isSupabaseConfigured() && supabase && !(globalThis as any).__jhVideoLessonsMissing) {
      try {
        const { error: dbErr } = await supabase.from('video_lessons').delete().eq('id', id);
        if (dbErr && !isMissingTableOrRpcError(dbErr)) {
          return { success: false, error: `Cloud video lesson delete failed: ${dbErr.message}` };
        }
      } catch (dbEx: any) {
        return { success: false, error: `Cloud video lesson delete failed: ${dbEx?.message || 'database error'}` };
      }
    }

    demoVideoLessons = demoVideoLessons.filter(v => v.id !== id);
    persistLessons();

    if (
      auth.isLiveSession &&
      existing.storage_path &&
      existing.storage_type === 'cloud' &&
      isSupabaseConfigured() &&
      supabase?.storage
    ) {
      const stillReferenced = demoVideoLessons.some(v => v.storage_path === existing.storage_path);
      if (!stillReferenced) {
        try {
          await supabase.storage.from('course-recordings').remove([existing.storage_path]);
        } catch {}
      }
    }

    return { success: true };
  },

  async updateLessonAccessType(
    id: string,
    access_type: LessonAccessType,
    preview_seconds?: number,
    actor?: { id: string; role: string; full_name?: string } | string
  ): Promise<{ success: boolean; error?: string; lesson?: VideoLesson }> {
    const actorRole = typeof actor === 'string' ? actor : actor?.role;
    const actorName = typeof actor === 'object' ? actor?.full_name : undefined;
    const actorId = typeof actor === 'object' ? actor?.id : undefined;

    // Requirement: Only the President can enable or disable Fully Free access for each lesson or video.
    const auth = await authorizeAcademicOrAdminAction({
      actorRole,
      allowedRoles: ['president'],
      actorContext: actorId ? { actorUserId: actorId } : undefined,
      actionLabel: 'enable or modify Fully Free lesson access'
    });
    if (!auth.authorized) {
      return {
        success: false,
        error: auth.error || 'Security Enforcement: Only the President (صدرِ جامعہ) has the authority to configure lesson access modes and enable or disable "Fully Free" access.'
      };
    }

    let existing = demoVideoLessons.find(item => item.id === id) || (await this.getVideoLessonById(id));
    if (!existing) return { success: false, error: 'Video lesson not found.' };

    const isFreeInFull = access_type === 'free_in_full';
    const nowIso = new Date().toISOString();
    const updatedLesson: VideoLesson = {
      ...existing,
      access_type,
      is_public_free: isFreeInFull,
      president_approved_free: isFreeInFull,
      president_approved_at: isFreeInFull ? nowIso : undefined,
      president_approved_by: isFreeInFull ? (actorName || 'Qari Muhammad Huzaifa Nawabi (President)') : undefined,
      preview_duration_seconds: preview_seconds !== undefined ? preview_seconds : existing.preview_duration_seconds,
      updated_at: nowIso
    };

    if (auth.isLiveSession && isSupabaseConfigured() && supabase && !(globalThis as any).__jhVideoLessonsMissing) {
      try {
        const { error: dbErr } = await supabase
          .from('video_lessons')
          .update({
            access_type: updatedLesson.access_type,
            is_public_free: updatedLesson.is_public_free,
            president_approved_free: Boolean(updatedLesson.president_approved_free),
            president_approved_at: updatedLesson.president_approved_at || null,
            president_approved_by: updatedLesson.president_approved_by || null,
            preview_duration_seconds: updatedLesson.preview_duration_seconds,
            updated_at: updatedLesson.updated_at
          })
          .eq('id', id);
        if (dbErr && !isMissingTableOrRpcError(dbErr)) {
          return { success: false, error: `Cloud access update failed: ${dbErr.message}` };
        }
      } catch (dbEx: any) {
        return { success: false, error: `Cloud access update failed: ${dbEx?.message || 'database error'}` };
      }
    }

    demoVideoLessons = demoVideoLessons.some(item => item.id === id)
      ? demoVideoLessons.map(item => (item.id === id ? updatedLesson : item))
      : [updatedLesson, ...demoVideoLessons];

    persistLessons();
    return { success: true, lesson: updatedLesson };
  },

  // Dedicated query for the Public Free Lessons section
  async getPublicFreeLessons(filters?: {
    course_id?: string;
    access_type?: 'all' | 'free_in_full' | 'free_trial';
  }): Promise<VideoLesson[]> {
    const allLessons = await this.getVideoLessons();
    let result = allLessons.filter(v => {
      if (v.publication_status !== 'published') return false;
      if (v.access_type === 'restricted') return false;
      if (v.access_type === 'free_in_full') {
        return v.president_approved_free !== false;
      }
      if (v.access_type === 'free_trial') {
        return true;
      }
      return false;
    });

    if (filters?.course_id && filters.course_id !== 'all') {
      result = result.filter(v => v.course_id === filters.course_id);
    }

    if (filters?.access_type && filters.access_type !== 'all') {
      result = result.filter(v => v.access_type === filters.access_type);
    }

    return result.sort((a, b) => a.order_index - b.order_index || a.lesson_number - b.lesson_number);
  },

  // Backend verification of playback permission for a specific lesson
  async verifyLessonPlaybackAccess(
    lessonId: string,
    actor?: { id?: string; role?: string; email?: string }
  ): Promise<{
    allowed: boolean;
    accessMode: 'fully_free' | 'enrolled_or_staff' | 'active_trial' | 'preview_only' | 'restricted_locked';
    previewSecondsLimit?: number;
    reason: string;
    reason_ur: string;
    lesson?: VideoLesson;
  }> {
    const lesson = await this.getVideoLessonById(lessonId);
    if (!lesson) {
      return {
        allowed: false,
        accessMode: 'restricted_locked',
        reason: 'Lesson not found.',
        reason_ur: 'درس دستیاب نہیں ہے۔'
      };
    }

    // 1. Fully Free under President approval
    if (lesson.access_type === 'free_in_full' && lesson.president_approved_free !== false) {
      return {
        allowed: true,
        accessMode: 'fully_free',
        reason: 'Granted by Qari Muhammad Huzaifa Nawabi (President) as public Islamic educational Waqf.',
        reason_ur: 'صدرِ جامعہ قاری محمد حذیفہ نوابی کی خصوصی منظوری سے عام رسائی کے لیے مکمل مفت۔',
        lesson
      };
    }

    // 2. Staff & Administration access (strict Purdah enforcement for Alima lessons)
    const targetLessonClass =
      demoClasses.find(c => c.id === lesson.class_id) || INITIAL_CLASSES.find(c => c.id === lesson.class_id);
    const isAlimaRestrictedLesson = Boolean(
      targetLessonClass?.is_alima_only ||
        targetLessonClass?.course_id === 'alima-course' ||
        lesson.course_id === 'alima-course'
    );

    if (actor?.role === 'president') {
      return {
        allowed: true,
        accessMode: 'enrolled_or_staff',
        reason: 'Administrative authorized access.',
        reason_ur: 'صدارتی مجاز رسائی۔',
        lesson
      };
    }

    if (actor?.role === 'nazim_e_taleemaat') {
      if (isAlimaRestrictedLesson && !demoNazimPermissions.can_access_restricted_alima) {
        return {
          allowed: false,
          accessMode: 'restricted_locked',
          reason:
            '42501 Access Denied: Female Alima video lessons are restricted under Purdah protocols unless explicitly authorized by the President.',
          reason_ur:
            'پردہ قواعد کے تحت عالمہ کورس کے مخصوص اسباق ناظمِ تعلیمات کے لیے صدارتی اجازت کے بغیر ممنوع ہیں۔',
          lesson
        };
      }
      return {
        allowed: true,
        accessMode: 'enrolled_or_staff',
        reason: 'Academic oversight authorized access.',
        reason_ur: 'انتظامی مجاز رسائی۔',
        lesson
      };
    }

    // 3. Faculty assigned access (strictly bound to this lesson/class teacher ID + Purdah checks)
    if (actor?.role === 'teacher' || actor?.role === 'alima') {
      if (actor.role === 'teacher' && isAlimaRestrictedLesson) {
        return {
          allowed: false,
          accessMode: 'restricted_locked',
          reason: '42501 Access Denied: Male faculty cannot access Banat/Alima video lessons under Purdah protocols.',
          reason_ur: 'پردہ قواعد کے تحت مرد اساتذہ کے لیے شعبۂ بنات کے اسباق ممنوع ہیں۔',
          lesson
        };
      }
      if (actor.role === 'alima' && !isAlimaRestrictedLesson) {
        return {
          allowed: false,
          accessMode: 'restricted_locked',
          reason: '42501 Access Denied: Alima faculty playback is restricted to explicitly assigned Alima classes.',
          reason_ur: 'معلمات کی رسائی صرف متعلقہ عالمہ کلاسز تک محدود ہے۔',
          lesson
        };
      }
      const matchedTch = actor?.id
        ? demoTeachers.find(
            t =>
              t.id === actor.id ||
              t.profile_id === actor.id ||
              (actor.email && t.email && t.email.toLowerCase() === actor.email.toLowerCase())
          )
        : undefined;
      if (
        matchedTch &&
        (matchedTch.is_active === false ||
          matchedTch.employment_status === 'suspended' ||
          matchedTch.employment_status === 'dismissed')
      ) {
        return {
          allowed: false,
          accessMode: 'restricted_locked',
          reason: '42501 Access Denied: Inactive or suspended faculty cannot access classroom video lessons.',
          reason_ur: 'معطل یا غیر فعال استاذ کے لیے رسائی بند ہے۔',
          lesson
        };
      }
      const candidateIds = new Set<string>();
      if (actor?.id) candidateIds.add(actor.id);
      if (matchedTch?.id) candidateIds.add(matchedTch.id);
      if (matchedTch?.profile_id) candidateIds.add(matchedTch.profile_id);

      const isAssignedFaculty = Boolean(
        (lesson.assigned_teacher_id && candidateIds.has(lesson.assigned_teacher_id)) ||
          (targetLessonClass?.teacher_id && candidateIds.has(targetLessonClass.teacher_id))
      );
      if (isAssignedFaculty && (actor.role !== 'alima' || matchedTch?.is_alima_teacher !== false)) {
        return {
          allowed: true,
          accessMode: 'enrolled_or_staff',
          reason: 'Course faculty authorized playback.',
          reason_ur: 'استاذِ درس کی مجاز رسائی۔',
          lesson
        };
      }
    }

    // 4. Enrolled student access
    if (actor?.id && (actor?.role === 'student' || actor?.role === 'alima')) {
      const matchedStudent = demoStudents.find(
        s => s.id === actor.id || s.profile_id === actor.id
      );
      let isEnrolled =
        (matchedStudent && matchedStudent.assigned_class_id === lesson.class_id) ||
        demoClassEnrollments.some(
          e =>
            e.class_id === lesson.class_id &&
            e.status === 'active' &&
            (e.student_id === actor.id || (matchedStudent && e.student_id === matchedStudent.id))
        );

      if (!isEnrolled && !isDemoPreviewSession() && isSupabaseConfigured() && supabase) {
        try {
          const { data: liveStud } = await supabase
            .from('students')
            .select('id, assigned_class_id')
            .eq('profile_id', actor.id)
            .maybeSingle();
          if (liveStud?.assigned_class_id === lesson.class_id) {
            isEnrolled = true;
          } else if (liveStud?.id) {
            const { data: liveEnr } = await supabase
              .from('class_enrollments')
              .select('id, status')
              .eq('class_id', lesson.class_id)
              .eq('student_id', liveStud.id)
              .eq('status', 'active')
              .maybeSingle();
            if (liveEnr?.id) isEnrolled = true;
          }
        } catch {}
      }

      if (isEnrolled) {
        return {
          allowed: true,
          accessMode: 'enrolled_or_staff',
          reason: 'Enrolled student verified playback.',
          reason_ur: 'باضابطہ داخلہ شدہ طالب علم کی مجاز رسائی۔',
          lesson
        };
      }
    }

    // 5. Restricted lessons cannot be unlocked by one-time free trials
    if (lesson.access_type === 'restricted') {
      return {
        allowed: false,
        accessMode: 'restricted_locked',
        reason: 'This lesson is restricted to officially enrolled students of this class.',
        reason_ur: 'یہ درس باضابطہ داخلہ شدہ طلبہ کے لیے مخصوص ہے۔ صدرِ جامعہ کی جانب سے اسے پبلک فری نہیں رکھا گیا ہے۔',
        lesson
      };
    }

    // 6. Check active one-time free trial
    if (actor?.id) {
      const trial = await this.checkTrialStatus(actor.id, lesson.id, actor.email);
      if (trial.hasActiveTrial) {
        return {
          allowed: true,
          accessMode: 'active_trial',
          reason: `Active one-time free trial. Remaining: ${trial.remainingDays} days.`,
          reason_ur: `فعال آزمائشی رسائی: ${trial.remainingDays} دن باقی۔`,
          lesson
        };
      }
    }

    // 7. Free trial mode without active claim -> preview limited
    return {
      allowed: true,
      accessMode: 'preview_only',
      previewSecondsLimit: lesson.preview_duration_seconds || 600,
      reason: 'Limited time preview available. Register one-time free trial for full lesson.',
      reason_ur: 'محدود پیش نظارہ دستیاب ہے۔ مکمل درس دیکھنے کے لیے ایک بار مفت آزمائش رجسٹر کریں۔',
      lesson
    };
  },

  // Fresh 15-minute Signed URL resolver for private 'course-recordings' bucket
  async getVideoLessonSignedUrl(
    lesson: Pick<VideoLesson, 'id' | 'video_url' | 'storage_path' | 'storage_type' | 'access_type' | 'class_id' | 'assigned_teacher_id' | 'president_approved_free'>,
    actor?: { id?: string; role?: string; email?: string }
  ): Promise<{ success: boolean; url?: string; isSigned?: boolean; error?: string }> {
    const access = await this.verifyLessonPlaybackAccess(lesson.id, actor);
    if (!access.allowed) {
      return { success: false, error: access.reason || 'Access denied: Unauthorized to stream this lesson.' };
    }

    let resolvedStoragePath = (lesson.storage_path || '').trim();
    if (!resolvedStoragePath && lesson.video_url?.startsWith('lessons/')) {
      resolvedStoragePath = lesson.video_url.trim();
    }

    if (!isDemoPreviewSession() && isSupabaseConfigured() && supabase) {
      // Optionally validate server RPC when video_lessons is provisioned
      if (!(globalThis as any).__jhVideoLessonsMissing && typeof supabase.rpc === 'function') {
        try {
          const { data: rpcData, error: rpcErr } = await supabase.rpc('get_authorized_lesson_stream', { p_lesson_id: lesson.id });
          if (rpcErr) {
            if (!isMissingTableOrRpcError(rpcErr)) {
              return { success: false, error: `Stream authorization denied: ${rpcErr.message}` };
            }
          } else if (rpcData && typeof rpcData === 'object') {
            if (rpcData.storage_path) resolvedStoragePath = rpcData.storage_path;
          }
        } catch {}
      }

      if (resolvedStoragePath && lesson.storage_type === 'cloud' && supabase.storage) {
        try {
          const { data, error } = await supabase.storage
            .from('course-recordings')
            .createSignedUrl(resolvedStoragePath, 900);
          if (!error && data?.signedUrl) {
            return { success: true, url: data.signedUrl, isSigned: true };
          }
          return {
            success: false,
            error: `Could not generate signed lesson stream URL: ${error?.message || 'storage unavailable'}`
          };
        } catch (err: any) {
          return {
            success: false,
            error: `Signed lesson stream error: ${err?.message || 'storage error'}`
          };
        }
      }
    }

    return { success: true, url: lesson.video_url, isSigned: false };
  },

  async validateAndUploadVideoFile(file: File): Promise<{
    success: boolean;
    file_name: string;
    file_size_bytes: number;
    video_url?: string;
    storage_path?: string;
    storage_type: 'cloud' | 'local_storage';
    cloud_notice?: string;
    error?: string;
  }> {
    const validTypes = ['video/mp4', 'video/webm', 'video/ogg', 'video/quicktime'];
    const isVideoExtension = /\.(mp4|webm|ogg|mov)$/i.test(file.name);

    if (!validTypes.includes(file.type) && !isVideoExtension) {
      return {
        success: false,
        file_name: file.name,
        file_size_bytes: file.size,
        storage_type: 'local_storage',
        error: 'Invalid video file format. Supported formats: MP4, WebM, MOV, and OGG.'
      };
    }

    const MAX_SIZE = 100 * 1024 * 1024; // 100MB limit
    if (file.size > MAX_SIZE) {
      return {
        success: false,
        file_name: file.name,
        file_size_bytes: file.size,
        storage_type: 'local_storage',
        error: `Video size exceeds maximum browser limit (100 MB). Selected file is ${(file.size / (1024 * 1024)).toFixed(1)} MB. For longer lectures, provide an authorized direct streaming link or YouTube unlisted embed.`
      };
    }

    let hasLiveSession = false;
    if (!isDemoPreviewSession() && isSupabaseConfigured() && supabase?.auth?.getSession) {
      try {
        const sessRes = await supabase.auth.getSession();
        hasLiveSession = !!sessRes?.data?.session?.user?.id;
      } catch {
        hasLiveSession = false;
      }
    }

    if (!isDemoPreviewSession() && isSupabaseConfigured() && supabase?.storage) {
      const cleanName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
      const storagePath = `lessons/${Date.now()}_${cleanName}`;
      const contentType = file.type || (file.name.toLowerCase().endsWith('.webm') ? 'video/webm' : 'video/mp4');
      try {
        const { data, error } = await supabase.storage
          .from('course-recordings')
          .upload(storagePath, file, { contentType, cacheControl: '3600', upsert: false });

        if (!error && data) {
          let previewUrl = storagePath;
          try {
            const { data: signed } = await supabase.storage
              .from('course-recordings')
              .createSignedUrl(storagePath, 900);
            if (signed?.signedUrl) {
              previewUrl = signed.signedUrl;
            }
          } catch {}
          return {
            success: true,
            file_name: file.name,
            file_size_bytes: file.size,
            video_url: previewUrl,
            storage_path: storagePath,
            storage_type: 'cloud',
            cloud_notice: 'Video permanently uploaded to private Supabase Storage bucket ("course-recordings", 15-min signed stream URLs).'
          };
        }

        const errMsg = error?.message || 'Storage upload failed';
        if (hasLiveSession) {
          return {
            success: false,
            file_name: file.name,
            file_size_bytes: file.size,
            storage_type: 'local_storage',
            error: `Cloud video upload failed (${errMsg}). Verify Supabase Storage bucket "course-recordings" and storage policies — temporary blob URLs are blocked in live sessions.`
          };
        }
      } catch (err: any) {
        if (hasLiveSession) {
          return {
            success: false,
            file_name: file.name,
            file_size_bytes: file.size,
            storage_type: 'local_storage',
            error: `Cloud video upload error (${err?.message || 'network/storage error'}). Temporary blob URLs are blocked in live sessions.`
          };
        }
      }
    }

    const localUrl = typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function' ? URL.createObjectURL(file) : '';
    return {
      success: true,
      file_name: file.name,
      file_size_bytes: file.size,
      video_url: localUrl,
      storage_type: 'local_storage',
      cloud_notice: 'Local preview active (demo/unauthenticated session only). Provision Supabase Storage bucket "course-recordings" or enter an authorized HTTPS/YouTube link for permanent cross-device access.'
    };
  },

  // ====================================================================
  // PHASE 3.5: CLASSROOM ENROLLMENT, DIGITAL BOARD & REAL-TIME SECURITY
  // ====================================================================

  async verifyClassroomAccess(
    classId: string,
    actor?: { id?: string; role?: string; email?: string; full_name?: string; is_active?: boolean }
  ): Promise<{
    allowed: boolean;
    canViewClassroom: boolean;
    canWriteBoard: boolean;
    isEnrolledStudent: boolean;
    isAssignedTeacher: boolean;
    isAlimaRestricted: boolean;
    resolvedRole?: string;
    resolvedUserId?: string;
    error?: string;
  }> {
    let targetClass: ClassItem | undefined =
      demoClasses.find(c => c.id === classId) || INITIAL_CLASSES.find(c => c.id === classId);

    if (!targetClass && !isDemoPreviewSession() && isSupabaseConfigured() && supabase) {
      try {
        const liveClasses = await this.getClasses();
        const liveClassItem = liveClasses.find(c => c.id === classId);
        if (liveClassItem) {
          targetClass = liveClassItem;
        }
      } catch {
        // handled cleanly below
      }
    }

    if (!targetClass) {
      return {
        allowed: false,
        canViewClassroom: false,
        canWriteBoard: false,
        isEnrolledStudent: false,
        isAssignedTeacher: false,
        isAlimaRestricted: false,
        error: '404 Classroom Not Found: Requested class does not exist.'
      };
    }

    const isAlimaClass = Boolean(targetClass.is_alima_only || targetClass.course_id === 'alima-course');

    if (actor?.is_active === false) {
      return {
        allowed: false,
        canViewClassroom: false,
        canWriteBoard: false,
        isEnrolledStudent: false,
        isAssignedTeacher: false,
        isAlimaRestricted: isAlimaClass,
        error: '42501 Access Denied: Suspended or deactivated accounts cannot access classrooms.'
      };
    }

    // Authoritative session & identity resolution (prevent unauthenticated or spoofed client role bypass)
    let effectiveRole = '';
    let effectiveUserId = '';
    let isLiveSession = false;

    if (isDemoPreviewSession()) {
      const previewRole = (sessionStorage.getItem('jh_preview_role') || '').trim().toLowerCase();
      if (!previewRole) {
        return {
          allowed: false,
          canViewClassroom: false,
          canWriteBoard: false,
          isEnrolledStudent: false,
          isAssignedTeacher: false,
          isAlimaRestricted: isAlimaClass,
          error: '42501 Access Denied: Active authenticated or preview session is required.'
        };
      }
      if (actor?.role && actor.role.trim().toLowerCase() !== previewRole) {
        return {
          allowed: false,
          canViewClassroom: false,
          canWriteBoard: false,
          isEnrolledStudent: false,
          isAssignedTeacher: false,
          isAlimaRestricted: isAlimaClass,
          error: '42501 Access Denied: Session role mismatch detected.'
        };
      }
      effectiveRole = previewRole;
      effectiveUserId = (actor?.id || '').trim();
    } else if (isSupabaseConfigured() && supabase) {
      let sessionUser: any = null;
      try {
        const sessRes = await supabase.auth?.getSession?.();
        sessionUser = sessRes?.data?.session?.user || null;
      } catch {
        sessionUser = null;
      }

      if (!sessionUser?.id) {
        return {
          allowed: false,
          canViewClassroom: false,
          canWriteBoard: false,
          isEnrolledStudent: false,
          isAssignedTeacher: false,
          isAlimaRestricted: isAlimaClass,
          error: '42501 Access Denied: Please sign in with an enrolled student or authorized faculty account.'
        };
      }

      if (actor?.id && actor.id !== sessionUser.id) {
        return {
          allowed: false,
          canViewClassroom: false,
          canWriteBoard: false,
          isEnrolledStudent: false,
          isAssignedTeacher: false,
          isAlimaRestricted: isAlimaClass,
          error: '42501 Access Denied: Authenticated user identity mismatch.'
        };
      }

      try {
        const { data: profileRow, error: profileErr } = await supabase
          .from('profiles')
          .select('id, role, is_active')
          .eq('id', sessionUser.id)
          .maybeSingle();

        if (profileErr || !profileRow || profileRow.is_active !== true) {
          return {
            allowed: false,
            canViewClassroom: false,
            canWriteBoard: false,
            isEnrolledStudent: false,
            isAssignedTeacher: false,
            isAlimaRestricted: isAlimaClass,
            error: '42501 Access Denied: Active institutional profile is required.'
          };
        }

        effectiveRole = String(profileRow.role || '').trim().toLowerCase();
        effectiveUserId = sessionUser.id;
        isLiveSession = true;

        if (actor?.role && actor.role.trim().toLowerCase() !== effectiveRole) {
          return {
            allowed: false,
            canViewClassroom: false,
            canWriteBoard: false,
            isEnrolledStudent: false,
            isAssignedTeacher: false,
            isAlimaRestricted: isAlimaClass,
            error: '42501 Access Denied: Client role claim does not match database profile role.'
          };
        }
      } catch (err: any) {
        return {
          allowed: false,
          canViewClassroom: false,
          canWriteBoard: false,
          isEnrolledStudent: false,
          isAssignedTeacher: false,
          isAlimaRestricted: isAlimaClass,
          error: `42501 Access Denied: Failed to verify classroom profile (${err?.message || 'database error'}).`
        };
      }
    } else {
      return {
        allowed: false,
        canViewClassroom: false,
        canWriteBoard: false,
        isEnrolledStudent: false,
        isAssignedTeacher: false,
        isAlimaRestricted: isAlimaClass,
        error: '42501 Access Denied: Active authenticated session and class enrollment are required.'
      };
    }

    // Role 1: President (full oversight)
    if (effectiveRole === 'president') {
      return {
        allowed: true,
        canViewClassroom: true,
        canWriteBoard: true,
        isEnrolledStudent: false,
        isAssignedTeacher: false,
        isAlimaRestricted: isAlimaClass,
        resolvedRole: effectiveRole,
        resolvedUserId: effectiveUserId || 'usr-president'
      };
    }

    // Role 2: Nazim-e-Taleemaat (strict Purdah on Alima classes unless explicitly authorized)
    if (effectiveRole === 'nazim_e_taleemaat') {
      let nazimPerms: NazimPermissionConfig = { ...demoNazimPermissions };
      if (isLiveSession && supabase) {
        try {
          const { data: liveNazimRow, error: npErr } = await supabase
            .from('nazim_permissions')
            .select('*')
            .limit(1)
            .maybeSingle();
          if (!npErr && liveNazimRow) {
            nazimPerms = { ...DEFAULT_NAZIM_PERMISSIONS, ...liveNazimRow };
          }
        } catch {
          // fallback to conservative defaults
        }
      }

      if (isAlimaClass && nazimPerms.can_access_restricted_alima !== true) {
        return {
          allowed: false,
          canViewClassroom: false,
          canWriteBoard: false,
          isEnrolledStudent: false,
          isAssignedTeacher: false,
          isAlimaRestricted: true,
          resolvedRole: effectiveRole,
          resolvedUserId: effectiveUserId,
          error:
            '42501 Access Denied: Female Alima classrooms and Digital Boards are restricted under Purdah protocols. Nazim-e-Taleemaat cannot access restricted Alima content without explicit Presidential authorization.'
        };
      }

      if (!nazimPerms.can_view_classes_roster) {
        return {
          allowed: false,
          canViewClassroom: false,
          canWriteBoard: false,
          isEnrolledStudent: false,
          isAssignedTeacher: false,
          isAlimaRestricted: isAlimaClass,
          resolvedRole: effectiveRole,
          resolvedUserId: effectiveUserId,
          error: '42501 Access Denied: Nazim-e-Taleemaat classroom viewing permission is disabled by the President.'
        };
      }

      return {
        allowed: true,
        canViewClassroom: true,
        canWriteBoard: Boolean(nazimPerms.can_manage_curriculum_oversight),
        isEnrolledStudent: false,
        isAssignedTeacher: false,
        isAlimaRestricted: isAlimaClass,
        resolvedRole: effectiveRole,
        resolvedUserId: effectiveUserId
      };
    }

    // Role 3: Faculty (teacher / alima) — must strictly match teacher_id / assigned_teacher_id + Purdah rules
    if (effectiveRole === 'teacher' || effectiveRole === 'alima') {
      if (effectiveRole === 'teacher' && isAlimaClass) {
        return {
          allowed: false,
          canViewClassroom: false,
          canWriteBoard: false,
          isEnrolledStudent: false,
          isAssignedTeacher: false,
          isAlimaRestricted: true,
          resolvedRole: effectiveRole,
          resolvedUserId: effectiveUserId,
          error:
            '42501 Access Denied: Male faculty cannot access or modify Banat/Alima classrooms or digital boards under strict Purdah protocols.'
        };
      }

      if (effectiveRole === 'alima' && !isAlimaClass) {
        return {
          allowed: false,
          canViewClassroom: false,
          canWriteBoard: false,
          isEnrolledStudent: false,
          isAssignedTeacher: false,
          isAlimaRestricted: false,
          resolvedRole: effectiveRole,
          resolvedUserId: effectiveUserId,
          error:
            '42501 Access Denied: Alima teachers are permitted only in their explicitly assigned Alima classes.'
        };
      }

      if (!effectiveUserId) {
        return {
          allowed: false,
          canViewClassroom: false,
          canWriteBoard: false,
          isEnrolledStudent: false,
          isAssignedTeacher: false,
          isAlimaRestricted: isAlimaClass,
          resolvedRole: effectiveRole,
          error: '42501 Access Denied: Teacher identity verification required for classroom assignment.'
        };
      }

      const candidateTeacherIds = new Set<string>([effectiveUserId]);
      let matchedTeacher: Teacher | undefined = demoTeachers.find(
        t =>
          t.id === effectiveUserId ||
          t.profile_id === effectiveUserId ||
          (actor?.email && t.email && t.email.toLowerCase() === actor.email.toLowerCase())
      );

      if (isLiveSession && supabase) {
        try {
          const { data: byProfile } = await supabase
            .from('teachers')
            .select('id, profile_id, is_alima_teacher')
            .eq('profile_id', effectiveUserId)
            .maybeSingle();
          if (byProfile) {
            matchedTeacher = byProfile as Teacher;
          } else {
            const { data: byId } = await supabase
              .from('teachers')
              .select('id, profile_id, is_alima_teacher')
              .eq('id', effectiveUserId)
              .maybeSingle();
            if (byId) matchedTeacher = byId as Teacher;
          }
        } catch {
          // preserve conservative local fallback
        }
      }

      if (matchedTeacher) {
        if (
          matchedTeacher.is_active === false ||
          matchedTeacher.employment_status === 'suspended' ||
          matchedTeacher.employment_status === 'dismissed'
        ) {
          return {
            allowed: false,
            canViewClassroom: false,
            canWriteBoard: false,
            isEnrolledStudent: false,
            isAssignedTeacher: false,
            isAlimaRestricted: isAlimaClass,
            resolvedRole: effectiveRole,
            resolvedUserId: effectiveUserId,
            error: '42501 Access Denied: Suspended or deactivated faculty accounts cannot access classroom boards.'
          };
        }
        if (effectiveRole === 'alima' && matchedTeacher.is_alima_teacher === false) {
          return {
            allowed: false,
            canViewClassroom: false,
            canWriteBoard: false,
            isEnrolledStudent: false,
            isAssignedTeacher: false,
            isAlimaRestricted: isAlimaClass,
            resolvedRole: effectiveRole,
            resolvedUserId: effectiveUserId,
            error: '42501 Access Denied: Faculty account is not designated as an authorized Alima instructor.'
          };
        }
        if (matchedTeacher.id) candidateTeacherIds.add(matchedTeacher.id);
        if (matchedTeacher.profile_id) candidateTeacherIds.add(matchedTeacher.profile_id);
      }

      const assignedTeacherRef = (targetClass as any).assigned_teacher_id || '';
      const isAssigned = Boolean(
        (targetClass.teacher_id && candidateTeacherIds.has(targetClass.teacher_id)) ||
          (assignedTeacherRef && candidateTeacherIds.has(assignedTeacherRef))
      );

      if (!isAssigned) {
        return {
          allowed: false,
          canViewClassroom: false,
          canWriteBoard: false,
          isEnrolledStudent: false,
          isAssignedTeacher: false,
          isAlimaRestricted: isAlimaClass,
          resolvedRole: effectiveRole,
          resolvedUserId: effectiveUserId,
          error:
            '42501 Access Denied: You are not assigned as the instructor (teacher_id mismatch) for this class.'
        };
      }

      return {
        allowed: true,
        canViewClassroom: true,
        canWriteBoard: true,
        isEnrolledStudent: false,
        isAssignedTeacher: true,
        isAlimaRestricted: isAlimaClass,
        resolvedRole: effectiveRole,
        resolvedUserId: effectiveUserId
      };
    }

    // Role 4: Student — strictly verify active class enrollment for this specific classItem.id
    if (effectiveRole === 'student') {
      if (!effectiveUserId) {
        return {
          allowed: false,
          canViewClassroom: false,
          canWriteBoard: false,
          isEnrolledStudent: false,
          isAssignedTeacher: false,
          isAlimaRestricted: isAlimaClass,
          resolvedRole: effectiveRole,
          error: '42501 Access Denied: Verified student enrollment is required to enter this classroom.'
        };
      }

      let matchedStudent: Student | undefined = (demoStudents.length > 0 ? demoStudents : INITIAL_STUDENTS).find(
        s => s.id === effectiveUserId || s.profile_id === effectiveUserId
      );

      if (isLiveSession && supabase) {
        try {
          const { data: liveStud } = await supabase
            .from('students')
            .select('id, profile_id, assigned_class_id, is_alima, status')
            .eq('profile_id', effectiveUserId)
            .maybeSingle();
          if (liveStud) {
            matchedStudent = liveStud as Student;
          } else {
            const { data: liveStudById } = await supabase
              .from('students')
              .select('id, profile_id, assigned_class_id, is_alima, status')
              .eq('id', effectiveUserId)
              .maybeSingle();
            if (liveStudById) matchedStudent = liveStudById as Student;
          }
        } catch {
          // continue cleanly
        }
      }

      if (
        matchedStudent &&
        (matchedStudent.status === 'suspended' || matchedStudent.status === 'withdrawn' || matchedStudent.status === 'inactive')
      ) {
        return {
          allowed: false,
          canViewClassroom: false,
          canWriteBoard: false,
          isEnrolledStudent: false,
          isAssignedTeacher: false,
          isAlimaRestricted: isAlimaClass,
          resolvedRole: effectiveRole,
          resolvedUserId: effectiveUserId,
          error: '42501 Access Denied: Inactive or withdrawn student accounts cannot access classrooms.'
        };
      }

      const candidateStudentIds = new Set<string>([effectiveUserId]);
      if (matchedStudent?.id) candidateStudentIds.add(matchedStudent.id);

      const enrollmentsPool = demoClassEnrollments.length > 0 ? demoClassEnrollments : INITIAL_CLASS_ENROLLMENTS;
      let activeEnrollment = enrollmentsPool.find(
        e => e.class_id === classId && e.status === 'active' && candidateStudentIds.has(e.student_id)
      );

      if (!activeEnrollment && isLiveSession && supabase) {
        try {
          const { data: liveEnr } = await supabase
            .from('class_enrollments')
            .select('id, class_id, student_id, status, is_alima')
            .eq('class_id', classId)
            .in('student_id', Array.from(candidateStudentIds))
            .eq('status', 'active')
            .maybeSingle();
          if (liveEnr) {
            activeEnrollment = liveEnr as ClassEnrollment;
          }
        } catch {
          // continue cleanly
        }
      }

      const isEnrolled = Boolean(activeEnrollment || matchedStudent?.assigned_class_id === classId);
      if (!isEnrolled) {
        return {
          allowed: false,
          canViewClassroom: false,
          canWriteBoard: false,
          isEnrolledStudent: false,
          isAssignedTeacher: false,
          isAlimaRestricted: isAlimaClass,
          resolvedRole: effectiveRole,
          resolvedUserId: effectiveUserId,
          error:
            '42501 Access Denied: You are not enrolled in this class. Classroom board, video lessons, and syllabus materials are restricted to officially enrolled students.'
        };
      }

      if (isAlimaClass && matchedStudent && matchedStudent.is_alima !== true && activeEnrollment?.is_alima !== true) {
        return {
          allowed: false,
          canViewClassroom: false,
          canWriteBoard: false,
          isEnrolledStudent: false,
          isAssignedTeacher: false,
          isAlimaRestricted: true,
          resolvedRole: effectiveRole,
          resolvedUserId: effectiveUserId,
          error:
            '42501 Access Denied: Alima classrooms are restricted strictly to enrolled female Alima students under Purdah protocols.'
        };
      }

      return {
        allowed: true,
        canViewClassroom: true,
        canWriteBoard: false,
        isEnrolledStudent: true,
        isAssignedTeacher: false,
        isAlimaRestricted: isAlimaClass,
        resolvedRole: effectiveRole,
        resolvedUserId: effectiveUserId
      };
    }

    return {
      allowed: false,
      canViewClassroom: false,
      canWriteBoard: false,
      isEnrolledStudent: false,
      isAssignedTeacher: false,
      isAlimaRestricted: isAlimaClass,
      resolvedRole: effectiveRole,
      resolvedUserId: effectiveUserId,
      error: `42501 Access Denied: Role "${effectiveRole || 'unknown'}" is not authorized to enter this digital classroom.`
    };
  },

  async getBoardState(
    class_id: string,
    actor?: { id?: string; role?: string; email?: string; full_name?: string; is_active?: boolean }
  ): Promise<DigitalBoardState> {
    const emptyLockedBoard: DigitalBoardState = {
      class_id,
      version: 0,
      background: 'slate',
      elements: [],
      last_updated_at: '',
      updated_by_user_id: '',
      updated_by_name: '',
      active_teacher_present: false,
      access_denied: true,
      error: '42501 Access Denied: Verified class enrollment or authorized faculty assignment is required to view this digital board.'
    };

    const access = await this.verifyClassroomAccess(class_id, actor);
    if (!access.canViewClassroom) {
      return {
        ...emptyLockedBoard,
        error: access.error || emptyLockedBoard.error
      };
    }

    if (demoBoards[class_id]) {
      return demoBoards[class_id];
    }

    // Default pristine board for this class
    const defaultBoard: DigitalBoardState = {
      class_id,
      version: 1,
      background: 'slate',
      elements: [],
      last_updated_at: new Date().toISOString(),
      updated_by_user_id: '',
      updated_by_name: '',
      active_teacher_present: false
    };

    demoBoards[class_id] = defaultBoard;
    return defaultBoard;
  },

  async saveBoardState(
    class_id: string,
    stateUpdate: Partial<DigitalBoardState>,
    actor: { id: string; role: string; full_name: string; email?: string; is_active?: boolean }
  ): Promise<{ success: boolean; state: DigitalBoardState; error?: string }> {
    const emptySafeBoard: DigitalBoardState = {
      class_id,
      version: 0,
      background: 'slate',
      elements: [],
      last_updated_at: '',
      updated_by_user_id: '',
      updated_by_name: '',
      active_teacher_present: false,
      access_denied: true
    };

    const auth = await authorizeAcademicOrAdminAction({
      actorRole: actor.role,
      allowedRoles: ['president', 'nazim_e_taleemaat', 'teacher', 'alima'],
      actorContext: { actorUserId: actor.id, actorIsActive: actor.is_active },
      actionLabel: 'save digital writing board state'
    });
    if (!auth.authorized) {
      return {
        success: false,
        state: emptySafeBoard,
        error:
          auth.error ||
          '42501 Access Denied: Only the President, authorized Nazim-e-Taleemaat, or the assigned class Teacher/Alima may write to this digital board.'
      };
    }

    const access = await this.verifyClassroomAccess(class_id, {
      id: auth.userId || actor.id,
      role: auth.role || actor.role,
      email: actor.email,
      full_name: actor.full_name,
      is_active: actor.is_active
    });

    if (!access.allowed || !access.canWriteBoard) {
      return {
        success: false,
        state: access.canViewClassroom && demoBoards[class_id] ? demoBoards[class_id] : emptySafeBoard,
        error:
          access.error ||
          '42501 Access Denied: You are not authorized to write or modify this classroom digital board.'
      };
    }

    const current: DigitalBoardState = demoBoards[class_id] || {
      class_id,
      version: 1,
      background: 'slate',
      elements: [],
      last_updated_at: new Date().toISOString(),
      updated_by_user_id: '',
      updated_by_name: '',
      active_teacher_present: false
    };

    const updated: DigitalBoardState = {
      ...current,
      ...stateUpdate,
      class_id,
      version: current.version + 1,
      last_updated_at: new Date().toISOString(),
      updated_by_user_id: access.resolvedUserId || actor.id,
      updated_by_name: actor.full_name,
      active_teacher_present: true,
      access_denied: false,
      error: undefined
    };

    demoBoards[class_id] = updated;

    // 1. Broadcast via Browser BroadcastChannel (for multi-window / multi-tab sessions on same machine)
    try {
      if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
        const bc = new BroadcastChannel(`jh_board_${class_id}`);
        bc.postMessage(updated);
        bc.close();
      }
    } catch (e) {
      // ignore
    }

    // 2. Broadcast via localStorage event
    try {
      if (typeof window !== 'undefined') {
        localStorage.setItem(`jh_board_sync_${class_id}`, JSON.stringify({ ts: Date.now(), state: updated }));
      }
    } catch (e) {
      // ignore
    }

    // 3. Supabase Realtime channel broadcast (if Supabase client is connected)
    try {
      if (activeSupabaseBoardChannels[class_id]) {
        activeSupabaseBoardChannels[class_id].send({
          type: 'broadcast',
          event: 'board_update',
          payload: updated
        });
      } else if (supabase) {
        const channel = supabase.channel(`class-board-${class_id}`, {
          config: { broadcast: { self: false } }
        });
        channel.subscribe((status) => {
          if (status === 'SUBSCRIBED') {
            channel.send({
              type: 'broadcast',
              event: 'board_update',
              payload: updated
            });
          }
        });
        activeSupabaseBoardChannels[class_id] = channel;
      }
    } catch (e) {
      // Supabase realtime channel error handled gracefully
    }

    return { success: true, state: updated };
  },

  subscribeToBoard(
    class_id: string,
    onUpdate: (state: DigitalBoardState) => void,
    onPresenceChange?: (present: boolean) => void,
    onTransportChange?: (transport: 'supabase_realtime' | 'local_broadcast') => void,
    actor?: { id?: string; role?: string; email?: string; full_name?: string; is_active?: boolean }
  ): () => void {
    let active = true;
    let bc: BroadcastChannel | null = null;
    let supabaseChannel: any = null;

    const handleStorage = (e: StorageEvent) => {
      if (!active) return;
      if (e.key === `jh_board_sync_${class_id}` && e.newValue) {
        try {
          const parsed = JSON.parse(e.newValue);
          if (parsed?.state) {
            onUpdate(parsed.state);
            if (onPresenceChange && parsed.state.active_teacher_present !== undefined) {
              onPresenceChange(parsed.state.active_teacher_present);
            }
          }
        } catch (err) {
          // ignore
        }
      }
    };

    const startSubscriptions = () => {
      if (!active) return;

      // A. Browser BroadcastChannel Listener
      try {
        if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
          bc = new BroadcastChannel(`jh_board_${class_id}`);
          bc.onmessage = (event) => {
            if (active && event.data) {
              onUpdate(event.data);
              if (onPresenceChange && event.data.active_teacher_present !== undefined) {
                onPresenceChange(event.data.active_teacher_present);
              }
            }
          };
        }
      } catch (e) {
        // BroadcastChannel fallback
      }

      // B. LocalStorage StorageEvent Listener
      if (typeof window !== 'undefined') {
        window.addEventListener('storage', handleStorage);
      }

      // C. Supabase Realtime Channel
      try {
        if (supabase) {
          supabaseChannel = supabase.channel(`class-board-${class_id}`, {
            config: { broadcast: { ack: false, self: false } }
          })
            .on('broadcast', { event: 'board_update' }, ({ payload }) => {
              if (active && payload) {
                onUpdate(payload);
                if (onPresenceChange && payload.active_teacher_present !== undefined) {
                  onPresenceChange(payload.active_teacher_present);
                }
              }
            })
            .subscribe((status) => {
              if (onTransportChange) {
                onTransportChange(status === 'SUBSCRIBED' ? 'supabase_realtime' : 'local_broadcast');
              }
            });
          activeSupabaseBoardChannels[class_id] = supabaseChannel;
        } else if (onTransportChange) {
          onTransportChange('local_broadcast');
        }
      } catch (e) {
        if (onTransportChange) onTransportChange('local_broadcast');
      }
    };

    // Enforce classroom access verification before subscribing to live board broadcasts
    this.verifyClassroomAccess(class_id, actor)
      .then((access) => {
        if (active && access.canViewClassroom) {
          startSubscriptions();
        }
      })
      .catch(() => {
        // remain unsubscribed on verification failure
      });

    // Return cleanup function
    return () => {
      active = false;
      if (bc) {
        bc.close();
      }
      if (typeof window !== 'undefined') {
        window.removeEventListener('storage', handleStorage);
      }
      if (supabaseChannel && supabase) {
        supabase.removeChannel(supabaseChannel);
        delete activeSupabaseBoardChannels[class_id];
      }
    };
  },

  // ====================================================================
  // PHASE 3.5: FREE TRIAL CONFIGURATION & CLAIMS
  // ====================================================================

  async getFreeTrialConfigs(): Promise<FreeTrialConfig[]> {
    return [...demoFreeTrialConfigs];
  },

  async updateFreeTrialConfig(
    updates: Partial<FreeTrialConfig>,
    actorRole?: string
  ): Promise<{ success: boolean; config?: FreeTrialConfig; error?: string }> {
    const auth = await authorizeAcademicOrAdminAction({
      actorRole,
      allowedRoles: ['president', 'nazim_e_taleemaat'],
      actionLabel: 'change Free Trial settings'
    });
    if (!auth.authorized) {
      return { success: false, error: auth.error || 'Access Denied: Only the President or Nazim-e-Taleemaat may change Free Trial settings.' };
    }

    let found = false;
    let updatedConfig: FreeTrialConfig | null = null;

    demoFreeTrialConfigs = demoFreeTrialConfigs.map(c => {
      if (c.id === (updates.id || 'ft-global-01')) {
        found = true;
        updatedConfig = {
          ...c,
          ...updates,
          updated_at: new Date().toISOString()
        };
        return updatedConfig;
      }
      return c;
    });

    if (!found) {
      updatedConfig = {
        id: `ft-${Date.now()}`,
        course_id: updates.course_id || 'all',
        is_enabled: updates.is_enabled !== undefined ? updates.is_enabled : true,
        trial_duration_days: updates.trial_duration_days || 3,
        trial_type: updates.trial_type || 'full_lesson',
        preview_limit_minutes: updates.preview_limit_minutes || 10,
        terms_note: updates.terms_note || 'One-time institutional free trial granted by the President.',
        terms_note_ur: updates.terms_note_ur || 'صدرِ جامعہ کی جانب سے مجاز ایک بار مفت آزمائشی کلاس۔',
        updated_at: new Date().toISOString()
      };
      demoFreeTrialConfigs.push(updatedConfig);
    }
    persistFreeTrialConfigs();

    return { success: true, config: updatedConfig! };
  },

  async claimFreeTrial(
    student: { id: string; full_name: string; email?: string },
    target: { type: 'lesson' | 'course'; id: string; title: string; title_ur?: string }
  ): Promise<{ success: boolean; claim?: StudentTrialClaim; error?: string }> {
    // Check if free trials are enabled
    const globalConfig = demoFreeTrialConfigs.find(c => c.course_id === 'all') || demoFreeTrialConfigs[0];
    if (globalConfig && !globalConfig.is_enabled) {
      return {
        success: false,
        error: 'Free trials are currently paused by the institutional administration. Please proceed with formal admission.'
      };
    }

    // Check memory and browser storage (dual index by student_id OR student_email)
    let existing = demoTrialClaims.find(
      c => (c.student_id === student.id || (student.email && c.student_email && c.student_email.toLowerCase() === student.email.toLowerCase())) && c.target_id === target.id
    );

    if (!existing && typeof window !== 'undefined') {
      try {
        const stored: StudentTrialClaim[] = JSON.parse(localStorage.getItem('jh_student_trials') || '[]');
        const matched = stored.find(
          c => (c.student_id === student.id || (student.email && c.student_email && c.student_email.toLowerCase() === student.email.toLowerCase())) && c.target_id === target.id
        );
        if (matched) {
          existing = matched;
          if (!demoTrialClaims.some(dc => dc.id === matched.id)) {
            demoTrialClaims.push(matched);
          }
        }
      } catch (e) {
        // ignore
      }
    }

    if (existing) {
      const now = new Date();
      const expires = new Date(existing.expires_at);
      if (now < expires && existing.status === 'active') {
        return { success: true, claim: existing };
      } else {
        return {
          success: false,
          error: 'The one-time free trial for this lesson has already been utilized. To continue full academic access, please complete enrollment.'
        };
      }
    }

    const durationDays = globalConfig?.trial_duration_days || 3;
    const now = new Date();
    const expiry = new Date(now.getTime() + durationDays * 24 * 60 * 60 * 1000);

    const newClaim: StudentTrialClaim = {
      id: `tc-${Date.now()}`,
      student_id: student.id,
      student_email: student.email || '',
      student_name: student.full_name,
      target_type: target.type,
      target_id: target.id,
      target_title: target.title,
      target_title_ur: target.title_ur,
      claimed_at: now.toISOString(),
      expires_at: expiry.toISOString(),
      status: 'active'
    };

    demoTrialClaims.push(newClaim);

    // Save claim in browser storage for persistent verification across refresh/logouts
    try {
      if (typeof window !== 'undefined') {
        const stored: StudentTrialClaim[] = JSON.parse(localStorage.getItem('jh_student_trials') || '[]');
        stored.push(newClaim);
        localStorage.setItem('jh_student_trials', JSON.stringify(stored));
      }
    } catch (e) {
      // ignore
    }

    return { success: true, claim: newClaim };
  },

  async checkTrialStatus(
    studentId: string,
    targetId: string,
    studentEmail?: string
  ): Promise<{
    hasActiveTrial: boolean;
    claim?: StudentTrialClaim;
    remainingDays?: number;
    remainingHours?: number;
    isExpired?: boolean;
  }> {
    // Dual index lookup: ID and Email
    let claim = demoTrialClaims.find(
      c => (c.student_id === studentId || (studentEmail && c.student_email && c.student_email.toLowerCase() === studentEmail.toLowerCase())) && c.target_id === targetId
    );

    if (!claim && typeof window !== 'undefined') {
      try {
        const stored: StudentTrialClaim[] = JSON.parse(localStorage.getItem('jh_student_trials') || '[]');
        claim = stored.find(
          c => (c.student_id === studentId || (studentEmail && c.student_email && c.student_email.toLowerCase() === studentEmail.toLowerCase())) && c.target_id === targetId
        );
        if (claim && !demoTrialClaims.some(dc => dc.id === claim!.id)) {
          demoTrialClaims.push(claim);
        }
      } catch (e) {
        // ignore
      }
    }

    if (!claim) {
      return { hasActiveTrial: false };
    }

    const now = new Date();
    const expiry = new Date(claim.expires_at);
    const diffMs = expiry.getTime() - now.getTime();

    if (diffMs <= 0 || claim.status !== 'active') {
      claim.status = 'expired';
      try {
        if (typeof window !== 'undefined') {
          const stored: StudentTrialClaim[] = JSON.parse(localStorage.getItem('jh_student_trials') || '[]');
          const updated = stored.map(c => c.id === claim!.id ? { ...c, status: 'expired' as const } : c);
          localStorage.setItem('jh_student_trials', JSON.stringify(updated));
        }
      } catch (e) {}

      return { hasActiveTrial: false, claim, isExpired: true };
    }

    const remainingHours = Math.floor(diffMs / (1000 * 60 * 60));
    const remainingDays = Math.ceil(remainingHours / 24);

    return {
      hasActiveTrial: true,
      claim,
      remainingDays,
      remainingHours,
      isExpired: false
    };
  },

  async getAllTrialClaims(): Promise<StudentTrialClaim[]> {
    return [...demoTrialClaims];
  },

  // ====================================================================
  // COMPLETE STUDENTS DIRECTORY & STATUS MANAGEMENT (MAX 5,000 CAPACITY)
  // ====================================================================

  async getStudents(options?: CloudReadOptions): Promise<Student[]> {
    if (isDemoPreviewSession() || !isSupabaseConfigured() || !supabase) {
      return [...demoStudents];
    }
    try {
      // Live students schema: no assigned_class_id / student_registration_no / guardian columns
      const { data, error } = await supabase
        .from('students')
        .select('id, profile_id, name, father_name, address, course_id, status, is_alima, assigned_teacher_id, created_at, updated_at');
      if (error) {
        handleCloudReadError('getStudents', error, options);
        return [];
      }
      return (data || []).map((row: any) => ({
        id: row.id,
        profile_id: row.profile_id || row.id,
        student_registration_no: row.id,
        name: row.name || '',
        father_name: row.father_name || '',
        course_id: row.course_id || '',
        status: row.status || 'active',
        is_alima: Boolean(row.is_alima),
        enrollment_date: row.created_at || ''
      } as Student));
    } catch (err: any) {
      if (err instanceof Error && err.message.startsWith('getStudents cloud read failed:')) throw err;
      handleCloudReadError('getStudents', err, options);
      return [];
    }
  },

  async updateStudentStatus(
    studentId: string,
    status: 'active' | 'inactive' | 'suspended',
    actorRole?: string
  ): Promise<{ success: boolean; student?: Student; error?: string }> {
    const auth = await authorizeAcademicOrAdminAction({
      actorRole,
      allowedRoles: ['president', 'nazim_e_taleemaat'],
      actionLabel: 'update student status'
    });
    if (!auth.authorized) {
      return { success: false, error: auth.error || 'Unauthorized: Only the President or Nazim-e-Taleemaat can update student status.' };
    }

    const index = demoStudents.findIndex(s => s.id === studentId);
    if (index === -1) {
      return { success: false, error: 'Student record not found.' };
    }

    demoStudents[index] = {
      ...demoStudents[index],
      status
    };
    persistStudents();

    return { success: true, student: demoStudents[index] };
  },

  // ====================================================================
  // COMPLETE TEACHERS DIRECTORY & STATUS MANAGEMENT (MAX 2,000 CAPACITY)
  // ====================================================================

  async updateTeacherStatus(
    teacherId: string,
    status: 'active' | 'suspended' | 'on-leave',
    actorRole?: string
  ): Promise<{ success: boolean; teacher?: Teacher; error?: string }> {
    const auth = await authorizeAcademicOrAdminAction({
      actorRole,
      allowedRoles: ['president'],
      actionLabel: 'modify faculty status'
    });
    if (!auth.authorized) {
      return { success: false, error: auth.error || 'Unauthorized: Only the President can modify faculty status.' };
    }

    const index = demoTeachers.findIndex(t => t.id === teacherId);
    if (index === -1) {
      return { success: false, error: 'Teacher record not found.' };
    }

    demoTeachers[index] = {
      ...demoTeachers[index],
      is_active: status === 'active',
      employment_status: status === 'on-leave' ? 'on_leave' : status
    };
    persistTeachers();

    return { success: true, teacher: demoTeachers[index] };
  },

  // ====================================================================
  // ADVERTISEMENT MANAGEMENT (اشتہارات کا انتظام)
  // President-governed ads with cross-device Supabase sync & local fallback
  // ====================================================================

  async getAdvertisements(callerRole?: string): Promise<Advertisement[]> {
    const todayStr = getKolkataCurrentDate();
    const builtInIds = new Set(INITIAL_ADVERTISEMENTS.map(a => a.id));

    if (isSupabaseConfigured() && supabase && !(globalThis as any).__jhAdsTableMissing) {
      try {
        const { data, error } = await supabase
          .from('advertisements')
          .select('*')
          .order('created_at', { ascending: false });

        if (error) {
          if (error.code === 'PGRST205' || error.code === '42P01') {
            (globalThis as any).__jhAdsTableMissing = true;
          }
        } else if (Array.isArray(data) && data.length > 0) {
          const localById = new Map(demoAdvertisements.map(a => [a.id, a]));
          const remoteAds: Advertisement[] = data.map((row: any) => {
            const localMatch = localById.get(row.id);
            return {
              id: row.id,
              title: row.title,
              title_hi: row.title_hi || localMatch?.title_hi,
              title_ur: row.title_ur || localMatch?.title_ur || undefined,
              description: row.description,
              description_hi: row.description_hi || localMatch?.description_hi,
              description_ur: row.description_ur || localMatch?.description_ur || undefined,
              media_type: row.media_type === 'video' ? 'video' : 'image',
              image_url: row.image_url || '',
              image_storage_path: row.image_storage_path || undefined,
              image_storage_type: row.image_storage_type || undefined,
              image_format: row.image_format || undefined,
              image_file_name: row.image_file_name || undefined,
              video_url: row.video_url || undefined,
              video_loop: row.video_loop ?? true,
              video_storage_path: row.video_storage_path || undefined,
              video_storage_type: row.video_storage_type || undefined,
              video_format: row.video_format || undefined,
              destination_link: row.destination_link || 'admissions',
              destination_type: row.destination_type === 'external' ? 'external' : 'in_app',
              cta_text: row.cta_text || undefined,
              cta_text_hi: row.cta_text_hi || localMatch?.cta_text_hi,
              cta_text_ur: row.cta_text_ur || localMatch?.cta_text_ur || undefined,
              placement: row.placement || 'top_banner',
              start_date: row.start_date,
              end_date: row.end_date,
              monthly_rotation_slot: row.monthly_rotation_slot || undefined,
              scheduled_days: Array.isArray(row.scheduled_days) ? row.scheduled_days : undefined,
              scheduled_month: row.scheduled_month ?? undefined,
              scheduled_year: row.scheduled_year ?? undefined,
              duration_seconds: row.duration_seconds ?? 10,
              display_frequency: row.display_frequency || 'continuous',
              status: row.status || 'active',
              created_at: row.created_at,
              updated_at: row.updated_at || undefined,
              created_by_user_id: row.created_by_user_id || undefined,
              updated_by_user_id: row.updated_by_user_id || undefined,
              created_by: row.created_by || undefined,
              impression_count: Number(row.impression_count || 0),
              click_count: Number(row.click_count || 0),
              cloud_synced: true
            };
          });

          const remoteIds = new Set(remoteAds.map(r => r.id));
          // Preserve any custom local ads that were created prior to DB migration / without live session
          // so switching to Supabase never silently discards existing local advertisement data.
          const preservedUnsyncedLocal = demoAdvertisements.filter(
            localAd =>
              localAd.cloud_synced !== true &&
              !builtInIds.has(localAd.id) &&
              !remoteIds.has(localAd.id)
          );

          demoAdvertisements = [...preservedUnsyncedLocal, ...remoteAds];
          persistAdvertisements(false);
        }
      } catch {
        // Fall through cleanly to local store
      }
    }

    // Dynamically compute real-time status according to Asia/Kolkata date
    return demoAdvertisements.map(ad => ({
      ...ad,
      status: getComputedAdStatus(ad, todayStr)
    }));
  },

  getPendingLocalAdvertisements(): { customAds: Advertisement[]; sampleAds: Advertisement[]; totalUnsynced: number } {
    const builtInIds = new Set(INITIAL_ADVERTISEMENTS.map(a => a.id));
    const unsynced = demoAdvertisements.filter(ad => ad.cloud_synced !== true);
    const customAds = unsynced.filter(ad => !builtInIds.has(ad.id));
    const sampleAds = unsynced.filter(ad => builtInIds.has(ad.id));
    return {
      customAds,
      sampleAds,
      totalUnsynced: unsynced.length
    };
  },

  exportLocalAdvertisementsBackup(): string {
    const payload = {
      exported_at: new Date().toISOString(),
      institution: 'JAMIA HASSAN BIN SABIT',
      institution_ur: 'جامعہ حسّان بن ثابتؓ',
      president: 'Qari Muhammad Huzaifa Nawabi',
      address: 'B-20/21/1, Okhla Vihar, Shaheen Bagh, New Delhi, India',
      currency: 'INR',
      advertisements: demoAdvertisements
    };
    return JSON.stringify(payload, null, 2);
  },

  async migrateLocalAdvertisementsToSupabase(
    actorRole?: string,
    options?: { includeSampleAds?: boolean }
  ): Promise<{
    success: boolean;
    migratedCount: number;
    skippedCount: number;
    needsMediaReupload: Array<{ id: string; title: string; reason: string }>;
    errors: string[];
    error?: string;
  }> {
    if (!actorRole || actorRole.trim().toLowerCase() !== 'president') {
      return {
        success: false,
        migratedCount: 0,
        skippedCount: 0,
        needsMediaReupload: [],
        errors: [],
        error: 'Unauthorized: Only the President can migrate advertisements to Supabase.'
      };
    }

    if (!isSupabaseConfigured() || !supabase) {
      return {
        success: false,
        migratedCount: 0,
        skippedCount: 0,
        needsMediaReupload: [],
        errors: [],
        error: 'Supabase is not configured in this environment.'
      };
    }

    let authUserId: string | undefined;
    let resolvedCreatorName = 'Qari Muhammad Huzaifa Nawabi (President)';
    try {
      const sessionRes = typeof supabase.auth?.getSession === 'function'
        ? await supabase.auth.getSession()
        : { data: { session: null } };
      const sessionUser = sessionRes?.data?.session?.user;
      if (!sessionUser?.id) {
        return {
          success: false,
          migratedCount: 0,
          skippedCount: 0,
          needsMediaReupload: [],
          errors: [],
          error: 'Live Supabase Auth President session required. Sign in with real President credentials before migrating to Cloud.'
        };
      }
      authUserId = sessionUser.id;
      resolvedCreatorName = sessionUser.user_metadata?.full_name || resolvedCreatorName;
    } catch {
      return {
        success: false,
        migratedCount: 0,
        skippedCount: 0,
        needsMediaReupload: [],
        errors: [],
        error: 'Failed to verify Supabase Auth session.'
      };
    }

    const builtInIds = new Set(INITIAL_ADVERTISEMENTS.map(a => a.id));
    const includeSamples = options?.includeSampleAds ?? false;
    const candidates = demoAdvertisements.filter(ad => {
      if (ad.cloud_synced === true) return false;
      if (!includeSamples && builtInIds.has(ad.id)) return false;
      return true;
    });

    let migratedCount = 0;
    let skippedCount = 0;
    const needsMediaReupload: Array<{ id: string; title: string; reason: string }> = [];
    const errors: string[] = [];

    for (let i = 0; i < candidates.length; i++) {
      const ad = candidates[i];
      let nextAd: Advertisement = { ...ad };

      // Ephemeral browser blob: URLs cannot be read from another session/device — flag cleanly without losing the record
      if (nextAd.media_type === 'video' && nextAd.video_url?.startsWith('blob:')) {
        needsMediaReupload.push({
          id: nextAd.id,
          title: nextAd.title,
          reason: 'Browser-only blob: video URL cannot be migrated across devices. Please re-select the MP4/WebM file.'
        });
        skippedCount++;
        continue;
      }

      // Promote local Data-URL banner images to the dedicated 10 MB advertisement-images Supabase bucket
      if (nextAd.media_type !== 'video' && nextAd.image_url?.startsWith('data:image/')) {
        try {
          const match = nextAd.image_url.match(/^data:(image\/(jpeg|jpg|png|webp));base64,(.+)$/i);
          if (!match) {
            errors.push(`"${nextAd.title}": Unsupported local image Data URL format.`);
            skippedCount++;
            continue;
          }
          const mime = match[1].toLowerCase() === 'image/jpg' ? 'image/jpeg' : match[1].toLowerCase();
          const ext = mime === 'image/png' ? 'png' : mime === 'image/webp' ? 'webp' : 'jpg';
          const binaryStr = typeof atob === 'function'
            ? atob(match[3])
            : Buffer.from(match[3], 'base64').toString('binary');
          const bytes = new Uint8Array(binaryStr.length);
          for (let b = 0; b < binaryStr.length; b++) {
            bytes[b] = binaryStr.charCodeAt(b);
          }
          const fileName = nextAd.image_file_name || `${nextAd.id}.${ext}`;
          const imageFile = new File([bytes], fileName, { type: mime });
          const uploadRes = await this.uploadAdvertisementImage(imageFile);

          if (!uploadRes.success || uploadRes.storage_type !== 'cloud' || !uploadRes.file_url) {
            errors.push(`"${nextAd.title}": ${uploadRes.error || uploadRes.cloud_notice || 'Cloud image upload failed during migration.'}`);
            skippedCount++;
            continue;
          }

          nextAd.image_url = uploadRes.file_url;
          nextAd.image_storage_path = uploadRes.storage_path;
          nextAd.image_storage_type = 'cloud';
          nextAd.image_format = uploadRes.format;
          nextAd.image_file_name = uploadRes.file_name;
        } catch (convErr: any) {
          errors.push(`"${nextAd.title}": Failed to convert local image for upload (${convErr?.message || 'error'}).`);
          skippedCount++;
          continue;
        }
      }

      try {
        const { error: dbError } = await supabase
          .from('advertisements')
          .upsert([{
            id: nextAd.id,
            title: nextAd.title,
            title_ur: nextAd.title_ur || null,
            description: nextAd.description,
            description_ur: nextAd.description_ur || null,
            media_type: nextAd.media_type === 'video' ? 'video' : 'image',
            image_url: nextAd.image_url || '',
            image_storage_path: nextAd.image_storage_path || null,
            image_storage_type: nextAd.image_storage_type || null,
            image_format: nextAd.image_format || null,
            image_file_name: nextAd.image_file_name || null,
            video_url: nextAd.media_type === 'video' ? (nextAd.video_url || null) : null,
            video_loop: nextAd.video_loop ?? true,
            video_storage_path: nextAd.video_storage_path || null,
            video_storage_type: nextAd.video_storage_type || null,
            video_format: nextAd.video_format || null,
            destination_link: nextAd.destination_link || 'admissions',
            destination_type: nextAd.destination_type || 'in_app',
            cta_text: nextAd.cta_text || null,
            cta_text_ur: nextAd.cta_text_ur || null,
            placement: nextAd.placement,
            start_date: nextAd.start_date,
            end_date: nextAd.end_date,
            monthly_rotation_slot: nextAd.monthly_rotation_slot || null,
            scheduled_days: nextAd.scheduled_days || [],
            scheduled_month: nextAd.scheduled_month ?? 0,
            scheduled_year: nextAd.scheduled_year ?? 0,
            duration_seconds: nextAd.duration_seconds ?? 10,
            display_frequency: nextAd.display_frequency || 'continuous',
            status: nextAd.status || 'active',
            created_at: nextAd.created_at || new Date().toISOString(),
            created_by_user_id: authUserId,
            created_by: nextAd.created_by || resolvedCreatorName
          }], { onConflict: 'id' });

        if (dbError) {
          if (dbError.code === 'PGRST205' || dbError.code === '42P01') {
            (globalThis as any).__jhAdsTableMissing = true;
            return {
              success: false,
              migratedCount,
              skippedCount: candidates.length - migratedCount,
              needsMediaReupload,
              errors: ['public.advertisements table not found. Execute the proposed SQL migration first.'],
              error: 'public.advertisements table not found. Execute the proposed SQL migration first.'
            };
          }
          errors.push(`"${nextAd.title}": ${dbError.message}`);
          skippedCount++;
          continue;
        }

        nextAd.cloud_synced = true;
        nextAd.created_by_user_id = nextAd.created_by_user_id || authUserId;
        const idx = demoAdvertisements.findIndex(item => item.id === nextAd.id);
        if (idx !== -1) {
          demoAdvertisements[idx] = nextAd;
        }
        migratedCount++;
      } catch (err: any) {
        errors.push(`"${nextAd.title}": ${err?.message || 'Database write failed'}`);
        skippedCount++;
      }
    }

    if (migratedCount > 0) {
      persistAdvertisements(true);
    }

    return {
      success: errors.length === 0,
      migratedCount,
      skippedCount,
      needsMediaReupload,
      errors,
      error: errors.length > 0 ? errors.join(' | ') : undefined
    };
  },

  async getActiveAdvertisements(placement?: AdPlacement | 'all'): Promise<Advertisement[]> {
    const todayStr = getKolkataCurrentDate();
    const allAds = await this.getAdvertisements();

    // Dynamically filter advertisements active on today's date in Asia/Kolkata
    return allAds
      .filter(ad => {
        // Must be active (not paused, not upcoming, not expired)
        if (ad.status !== 'active') return false;

        // Check date range
        if (ad.start_date && todayStr < ad.start_date) return false;
        if (ad.end_date && todayStr > ad.end_date) return false;

        // Placement filter
        if (placement && placement !== 'all') {
          if (ad.placement !== 'all' && ad.placement !== placement) {
            return false;
          }
        }

        return true;
      });
  },

  async createAdvertisement(
    adData: Omit<Advertisement, 'id' | 'created_at' | 'click_count' | 'impression_count'>,
    actorRole?: string
  ): Promise<{ success: boolean; ad?: Advertisement; cloud_synced?: boolean; warning?: string; error?: string }> {
    if (!actorRole || actorRole.trim().toLowerCase() !== 'president') {
      return { success: false, error: 'Unauthorized: Only the President can create advertisements.' };
    }

    if (!adData.title?.trim() || !adData.description?.trim()) {
      return { success: false, error: 'Title and description are required.' };
    }
    if (!adData.start_date || !adData.end_date || adData.start_date > adData.end_date) {
      return { success: false, error: 'Please provide a valid start date and end date.' };
    }
    const isVideo = adData.media_type === 'video';
    if (isVideo && !adData.video_url?.trim()) {
      return { success: false, error: 'A valid video file or video URL is required for Video advertisements.' };
    }
    if (!isVideo && !adData.image_url?.trim()) {
      return { success: false, error: 'An image file (JPG, JPEG, PNG, WEBP) or valid image URL is required for Image / Banner advertisements.' };
    }

    let authUserId: string | undefined;
    let resolvedCreatorName = adData.created_by?.trim() || 'Qari Muhammad Huzaifa Nawabi (President)';
    let hasLiveSession = false;

    if (isSupabaseConfigured() && supabase) {
      try {
        const sessionRes = typeof supabase.auth?.getSession === 'function'
          ? await supabase.auth.getSession()
          : { data: { session: null } };
        const sessionUser = sessionRes?.data?.session?.user;
        if (sessionUser?.id) {
          hasLiveSession = true;
          authUserId = sessionUser.id;
          resolvedCreatorName = sessionUser.user_metadata?.full_name || resolvedCreatorName;
        }
      } catch {
        hasLiveSession = false;
      }
    }

    const newAd: Advertisement = {
      ...adData,
      media_type: adData.media_type || 'image',
      video_url: isVideo ? adData.video_url?.trim() : undefined,
      id: `ad-${Date.now()}`,
      created_at: new Date().toISOString(),
      created_by_user_id: authUserId,
      created_by: resolvedCreatorName,
      click_count: 0,
      impression_count: 0,
      cloud_synced: false
    };

    let cloudSynced = false;
    let syncWarning: string | undefined;

    if (isSupabaseConfigured() && supabase && !(globalThis as any).__jhAdsTableMissing) {
      try {
        if (hasLiveSession && authUserId) {
          const { error: dbError } = await supabase
            .from('advertisements')
            .insert([{
              id: newAd.id,
              title: newAd.title,
              title_ur: newAd.title_ur || null,
              description: newAd.description,
              description_ur: newAd.description_ur || null,
              media_type: newAd.media_type,
              image_url: newAd.image_url || '',
              image_storage_path: newAd.image_storage_path || null,
              image_storage_type: newAd.image_storage_type || null,
              image_format: newAd.image_format || null,
              image_file_name: newAd.image_file_name || null,
              video_url: newAd.video_url || null,
              video_loop: newAd.video_loop ?? true,
              video_storage_path: newAd.video_storage_path || null,
              video_storage_type: newAd.video_storage_type || null,
              video_format: newAd.video_format || null,
              destination_link: newAd.destination_link,
              destination_type: newAd.destination_type || 'in_app',
              cta_text: newAd.cta_text || null,
              cta_text_ur: newAd.cta_text_ur || null,
              placement: newAd.placement,
              start_date: newAd.start_date,
              end_date: newAd.end_date,
              monthly_rotation_slot: newAd.monthly_rotation_slot || null,
              scheduled_days: newAd.scheduled_days || [],
              scheduled_month: newAd.scheduled_month ?? 0,
              scheduled_year: newAd.scheduled_year ?? 0,
              duration_seconds: newAd.duration_seconds ?? 10,
              display_frequency: newAd.display_frequency || 'continuous',
              status: newAd.status || 'active',
              created_at: newAd.created_at,
              created_by_user_id: authUserId,
              created_by: resolvedCreatorName
            }]);

          if (dbError) {
            if (dbError.code === 'PGRST205' || dbError.code === '42P01') {
              (globalThis as any).__jhAdsTableMissing = true;
              syncWarning = 'Saved locally in this browser. Run the proposed SQL migration to enable cross-device database sync (public.advertisements table not found).';
            } else {
              return { success: false, error: `Database save failed [${dbError.code || 'RLS'}]: ${dbError.message}` };
            }
          } else {
            cloudSynced = true;
            newAd.cloud_synced = true;
          }
        } else if (isDemoPreviewSession()) {
          syncWarning = 'Saved in local browser preview session. Sign in as live President for cross-device database persistence.';
        }
      } catch (err: any) {
        return { success: false, error: err?.message || 'Failed to sync advertisement to Supabase database.' };
      }
    }

    demoAdvertisements.unshift(newAd);
    const persisted = persistAdvertisements(true);
    if (!persisted.ok) {
      demoAdvertisements.shift();
      return { success: false, error: persisted.error || 'Failed to save advertisement.' };
    }

    return { success: true, ad: newAd, cloud_synced: cloudSynced, warning: syncWarning };
  },

  async updateAdvertisement(
    id: string,
    updates: Partial<Advertisement>,
    actorRole?: string
  ): Promise<{ success: boolean; ad?: Advertisement; cloud_synced?: boolean; warning?: string; error?: string }> {
    if (!actorRole || actorRole.trim().toLowerCase() !== 'president') {
      return { success: false, error: 'Unauthorized: Only the President can modify advertisements.' };
    }

    const index = demoAdvertisements.findIndex(a => a.id === id);
    if (index === -1) {
      return { success: false, error: 'Advertisement not found.' };
    }

    const previous = demoAdvertisements[index];
    const nextMediaType = updates.media_type ?? previous.media_type ?? 'image';
    const nextTitle = updates.title !== undefined ? updates.title : previous.title;
    const nextDesc = updates.description !== undefined ? updates.description : previous.description;
    const nextStart = updates.start_date !== undefined ? updates.start_date : previous.start_date;
    const nextEnd = updates.end_date !== undefined ? updates.end_date : previous.end_date;
    const nextImageUrl = updates.image_url !== undefined ? updates.image_url : previous.image_url;
    const nextVideoUrl = nextMediaType === 'video'
      ? (updates.video_url !== undefined ? updates.video_url : previous.video_url)
      : undefined;

    if (!nextTitle?.trim() || !nextDesc?.trim()) {
      return { success: false, error: 'Title and description are required.' };
    }
    if (!nextStart || !nextEnd || nextStart > nextEnd) {
      return { success: false, error: 'Please provide a valid start date and end date.' };
    }
    if (nextMediaType === 'video' && !nextVideoUrl?.trim()) {
      return { success: false, error: 'A valid video file or URL is required for Video advertisements.' };
    }
    if (nextMediaType !== 'video' && !nextImageUrl?.trim()) {
      return { success: false, error: 'An image file or valid image URL is required for Image / Banner advertisements.' };
    }

    const updatedAd: Advertisement = {
      ...previous,
      ...updates,
      media_type: nextMediaType,
      video_url: nextVideoUrl,
      updated_at: new Date().toISOString()
    };

    let cloudSynced = false;
    let syncWarning: string | undefined;

    if (isSupabaseConfigured() && supabase && !(globalThis as any).__jhAdsTableMissing) {
      try {
        const sessionRes = typeof supabase.auth?.getSession === 'function'
          ? await supabase.auth.getSession()
          : { data: { session: null } };
        const hasLiveSession = !!sessionRes?.data?.session?.user;

        if (hasLiveSession) {
          const sessionUserId = sessionRes?.data?.session?.user?.id;
          const { error: dbError } = await supabase
            .from('advertisements')
            .update({
              title: updatedAd.title,
              title_ur: updatedAd.title_ur || null,
              description: updatedAd.description,
              description_ur: updatedAd.description_ur || null,
              media_type: updatedAd.media_type,
              image_url: updatedAd.image_url || '',
              image_storage_path: updatedAd.image_storage_path || null,
              image_storage_type: updatedAd.image_storage_type || null,
              image_format: updatedAd.image_format || null,
              image_file_name: updatedAd.image_file_name || null,
              video_url: updatedAd.video_url || null,
              video_loop: updatedAd.video_loop ?? true,
              video_storage_path: updatedAd.video_storage_path || null,
              video_storage_type: updatedAd.video_storage_type || null,
              video_format: updatedAd.video_format || null,
              destination_link: updatedAd.destination_link,
              destination_type: updatedAd.destination_type || 'in_app',
              cta_text: updatedAd.cta_text || null,
              cta_text_ur: updatedAd.cta_text_ur || null,
              placement: updatedAd.placement,
              start_date: updatedAd.start_date,
              end_date: updatedAd.end_date,
              monthly_rotation_slot: updatedAd.monthly_rotation_slot || null,
              scheduled_days: updatedAd.scheduled_days || [],
              scheduled_month: updatedAd.scheduled_month ?? 0,
              scheduled_year: updatedAd.scheduled_year ?? 0,
              duration_seconds: updatedAd.duration_seconds ?? 10,
              display_frequency: updatedAd.display_frequency || 'continuous',
              status: updatedAd.status || 'active',
              updated_at: updatedAd.updated_at,
              updated_by_user_id: sessionUserId || null
            })
            .eq('id', updatedAd.id);

          if (dbError) {
            if (dbError.code === 'PGRST205' || dbError.code === '42P01') {
              (globalThis as any).__jhAdsTableMissing = true;
              syncWarning = 'Updated locally in this browser. Run the proposed SQL migration to enable cross-device database sync.';
            } else {
              return { success: false, error: `Database update failed [${dbError.code || 'RLS'}]: ${dbError.message}` };
            }
          } else {
            cloudSynced = true;
          }
        }
      } catch (err: any) {
        return { success: false, error: err?.message || 'Failed to update advertisement in Supabase database.' };
      }
    }

    demoAdvertisements[index] = updatedAd;

    const persisted = persistAdvertisements(true);
    if (!persisted.ok) {
      demoAdvertisements[index] = previous;
      return { success: false, error: persisted.error || 'Failed to update advertisement.' };
    }

    return { success: true, ad: demoAdvertisements[index], cloud_synced: cloudSynced, warning: syncWarning };
  },

  async deleteAdvertisement(
    id: string,
    actorRole?: string
  ): Promise<{
    success: boolean;
    cleaned_media_paths?: string[];
    skipped_shared_media_paths?: string[];
    warning?: string;
    error?: string;
  }> {
    if (!actorRole || actorRole.trim().toLowerCase() !== 'president') {
      return { success: false, error: 'Unauthorized: Only the President can delete advertisements.' };
    }

    const index = demoAdvertisements.findIndex(a => a.id === id);
    if (index === -1) {
      return { success: false, error: 'Advertisement not found.' };
    }

    const targetAd = demoAdvertisements[index];
    let hasLiveSession = false;

    if (isSupabaseConfigured() && supabase) {
      try {
        const sessionRes = typeof supabase.auth?.getSession === 'function'
          ? await supabase.auth.getSession()
          : { data: { session: null } };
        hasLiveSession = !!sessionRes?.data?.session?.user;

        if (hasLiveSession && !(globalThis as any).__jhAdsTableMissing) {
          const { error: dbError } = await supabase
            .from('advertisements')
            .delete()
            .eq('id', id);

          if (dbError) {
            if (dbError.code === 'PGRST205' || dbError.code === '42P01') {
              (globalThis as any).__jhAdsTableMissing = true;
            } else {
              return { success: false, error: `Database delete failed: ${dbError.message}` };
            }
          }
        }
      } catch (err: any) {
        return { success: false, error: err?.message || 'Failed to delete advertisement from database.' };
      }
    }

    // Remove the advertisement record first
    demoAdvertisements.splice(index, 1);
    persistAdvertisements(true);

    // Reference-counted safe cloud media cleanup:
    // Only delete storage files that belong to our Supabase Storage buckets and are NOT
    // referenced by any remaining advertisement (either locally or in Supabase).
    const cleanedMediaPaths: string[] = [];
    const skippedSharedMediaPaths: string[] = [];
    const cleanupWarnings: string[] = [];

    const extractCloudStorageAsset = (
      storagePath: string | undefined,
      storageType: string | undefined,
      url: string | undefined,
      kind: 'image' | 'video'
    ): { bucket: 'advertisement-images' | 'advertisements'; path: string; url?: string } | null => {
      if (storageType === 'external_url' || storageType === 'local_preview') {
        return null;
      }

      if (url) {
        const publicMatch = url.match(/\/storage\/v1\/object\/public\/(advertisement-images|advertisements)\/((?:ad_images|ad_videos)\/[^?#]+)/i);
        if (publicMatch) {
          const cleanPath = decodeURIComponent(publicMatch[2]).replace(/^\/+/, '');
          if (!cleanPath.includes('..')) {
            return {
              bucket: publicMatch[1] as 'advertisement-images' | 'advertisements',
              path: cleanPath,
              url
            };
          }
        }
      }

      if (storageType === 'cloud' && storagePath) {
        const normalized = storagePath.replace(/^\/+/, '');
        if ((normalized.startsWith('ad_images/') || normalized.startsWith('ad_videos/')) && !normalized.includes('..')) {
          return {
            bucket: kind === 'video' || normalized.startsWith('ad_videos/') ? 'advertisements' : 'advertisement-images',
            path: normalized,
            url
          };
        }
      }

      return null;
    };

    const candidateAssets = [
      extractCloudStorageAsset(targetAd.image_storage_path, targetAd.image_storage_type, targetAd.image_url, 'image'),
      extractCloudStorageAsset(targetAd.video_storage_path, targetAd.video_storage_type, targetAd.video_url, 'video')
    ].filter((item): item is NonNullable<typeof item> => item !== null);

    if (candidateAssets.length > 0 && isSupabaseConfigured() && supabase?.storage) {
      for (const asset of candidateAssets) {
        // 1. Check remaining in-memory / local ads
        const referencedLocally = demoAdvertisements.some(other =>
          other.image_storage_path === asset.path ||
          other.video_storage_path === asset.path ||
          (asset.url && (other.image_url === asset.url || other.video_url === asset.url))
        );
        if (referencedLocally) {
          skippedSharedMediaPaths.push(`${asset.bucket}/${asset.path}`);
          continue;
        }

        // 2. When live DB is active, double-check remaining rows in public.advertisements
        if (hasLiveSession && !(globalThis as any).__jhAdsTableMissing) {
          try {
            const safeVal = (v: string) => `"${v.replace(/"/g, '')}"`;
            const filters = [
              `image_storage_path.eq.${safeVal(asset.path)}`,
              `video_storage_path.eq.${safeVal(asset.path)}`
            ];
            if (asset.url) {
              filters.push(`image_url.eq.${safeVal(asset.url)}`);
              filters.push(`video_url.eq.${safeVal(asset.url)}`);
            }
            const { data: refRows, error: refErr } = await supabase
              .from('advertisements')
              .select('id')
              .or(filters.join(','))
              .limit(1);

            if (refErr) {
              // Conservatively skip deletion if reference verification fails
              skippedSharedMediaPaths.push(`${asset.bucket}/${asset.path}`);
              cleanupWarnings.push(`Skipped storage cleanup for ${asset.path}: could not verify shared references (${refErr.message}).`);
              continue;
            }
            if (Array.isArray(refRows) && refRows.length > 0) {
              skippedSharedMediaPaths.push(`${asset.bucket}/${asset.path}`);
              continue;
            }
          } catch {
            skippedSharedMediaPaths.push(`${asset.bucket}/${asset.path}`);
            continue;
          }
        }

        // 3. Safe to remove unreferenced cloud object
        try {
          const storageApi = supabase.storage.from(asset.bucket);
          if (typeof storageApi?.remove === 'function') {
            const { error: rmErr } = await storageApi.remove([asset.path]);
            if (rmErr) {
              cleanupWarnings.push(`Ad deleted, but cloud file ${asset.bucket}/${asset.path} cleanup returned: ${rmErr.message}`);
            } else {
              cleanedMediaPaths.push(`${asset.bucket}/${asset.path}`);
            }
          }
        } catch (rmEx: any) {
          cleanupWarnings.push(`Ad deleted, but cloud file ${asset.bucket}/${asset.path} cleanup failed: ${rmEx?.message || 'error'}`);
        }
      }
    }

    return {
      success: true,
      cleaned_media_paths: cleanedMediaPaths,
      skipped_shared_media_paths: skippedSharedMediaPaths,
      warning: cleanupWarnings.length > 0 ? cleanupWarnings.join(' ') : undefined
    };
  },

  async recordAdImpression(id: string): Promise<void> {
    const ad = demoAdvertisements.find(a => a.id === id);
    if (ad) {
      ad.impression_count = (ad.impression_count || 0) + 1;
      persistAdvertisements(false);
    }
    if (isSupabaseConfigured() && supabase && !(globalThis as any).__jhAdsTableMissing) {
      try {
        let visitorKey = 'session-visitor';
        if (typeof sessionStorage !== 'undefined') {
          let existing = sessionStorage.getItem('jh_ad_visitor_key');
          if (!existing) {
            existing = generateSecureUUID();
            sessionStorage.setItem('jh_ad_visitor_key', existing);
          }
          visitorKey = existing;
        }
        await supabase.rpc('increment_ad_impression', { p_ad_id: id, p_visitor_key: visitorKey });
      } catch {
        // Non-blocking rate-limited analytics call
      }
    }
  },

  async recordAdClick(id: string): Promise<void> {
    const ad = demoAdvertisements.find(a => a.id === id);
    if (ad) {
      ad.click_count = (ad.click_count || 0) + 1;
      persistAdvertisements(false);
    }
    if (isSupabaseConfigured() && supabase && !(globalThis as any).__jhAdsTableMissing) {
      try {
        let visitorKey = 'session-visitor';
        if (typeof sessionStorage !== 'undefined') {
          let existing = sessionStorage.getItem('jh_ad_visitor_key');
          if (!existing) {
            existing = generateSecureUUID();
            sessionStorage.setItem('jh_ad_visitor_key', existing);
          }
          visitorKey = existing;
        }
        await supabase.rpc('increment_ad_click', { p_ad_id: id, p_visitor_key: visitorKey });
      } catch {
        // Non-blocking rate-limited analytics call
      }
    }
  },

  // ====================================================================
  // IMAGE / BANNER ADVERTISEMENT UPLOAD & SECURE STORAGE
  // Validates JPG, JPEG, PNG, WEBP formats, sizes, and connects to Supabase Storage
  // ====================================================================

  async uploadAdvertisementImage(file: File): Promise<{
    success: boolean;
    file_name: string;
    file_size_bytes: number;
    file_url?: string;
    storage_path?: string;
    storage_type: 'cloud' | 'local_preview' | 'storage_error_fallback';
    format: 'jpg' | 'jpeg' | 'png' | 'webp' | 'unknown';
    cloud_notice?: string;
    error?: string;
  }> {
    const lowerName = file.name.toLowerCase().trim();
    const mime = (file.type || '').toLowerCase();
    const hasExtension = lowerName.includes('.');
    const ext = hasExtension ? lowerName.split('.').pop() || '' : '';

    const allowedExts = ['jpg', 'jpeg', 'png', 'webp'];
    const allowedMimes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];

    const extensionRejected = hasExtension && !allowedExts.includes(ext);
    const mimeRejected = mime !== '' && !allowedMimes.includes(mime);

    const isJpg = ext === 'jpg' || (!hasExtension && mime === 'image/jpeg');
    const isJpeg = ext === 'jpeg' || (!hasExtension && mime === 'image/jpg');
    const isPng = ext === 'png' || (!hasExtension && mime === 'image/png');
    const isWebp = ext === 'webp' || (!hasExtension && mime === 'image/webp');

    if (extensionRejected || mimeRejected || (!isJpg && !isJpeg && !isPng && !isWebp)) {
      return {
        success: false,
        file_name: file.name,
        file_size_bytes: file.size,
        format: 'unknown',
        storage_type: 'local_preview',
        error: 'Invalid image format. Only JPG, JPEG, PNG, and WEBP image files are supported.'
      };
    }

    const format: 'jpg' | 'jpeg' | 'png' | 'webp' = isPng
      ? 'png'
      : isWebp
        ? 'webp'
        : isJpg
          ? 'jpg'
          : 'jpeg';

    if (file.size === 0) {
      return {
        success: false,
        file_name: file.name,
        file_size_bytes: file.size,
        format,
        storage_type: 'local_preview',
        error: 'Selected image file is empty (0 bytes).'
      };
    }

    const MAX_SIZE = 10 * 1024 * 1024; // 10 MB
    if (file.size > MAX_SIZE) {
      return {
        success: false,
        file_name: file.name,
        file_size_bytes: file.size,
        format,
        storage_type: 'local_preview',
        error: `Image exceeds maximum allowed size of 10 MB (Selected file: ${(file.size / (1024 * 1024)).toFixed(1)} MB).`
      };
    }

    // Attempt Supabase Cloud Storage upload when configured
    if (isSupabaseConfigured() && supabase) {
      let hasLiveSession = false;
      try {
        if (typeof supabase.auth?.getSession === 'function') {
          const sessionRes = await supabase.auth.getSession();
          hasLiveSession = !!sessionRes?.data?.session?.user;
        }
      } catch {
        hasLiveSession = false;
      }

      try {
        const cleanName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
        const storagePath = `ad_images/${Date.now()}_${cleanName}`;
        const contentType =
          format === 'png'
            ? 'image/png'
            : format === 'webp'
              ? 'image/webp'
              : 'image/jpeg';

        const { data, error } = await supabase.storage
          .from('advertisement-images')
          .upload(storagePath, file, {
            contentType,
            cacheControl: '3600',
            upsert: false
          });

        if (!error && data) {
          const { data: publicData } = supabase.storage
            .from('advertisement-images')
            .getPublicUrl(storagePath);

          if (publicData?.publicUrl) {
            return {
              success: true,
              file_name: file.name,
              file_size_bytes: file.size,
              file_url: publicData.publicUrl,
              storage_path: storagePath,
              storage_type: 'cloud',
              format,
              cloud_notice: 'Image permanently uploaded to Supabase Cloud Storage bucket ("advertisement-images", 10 MB server-enforced limit).'
            };
          }
        }

        const errMsg = error?.message || 'Bucket access restricted';
        const isBucketNotFound =
          errMsg.toLowerCase().includes('bucket') && errMsg.toLowerCase().includes('not found');

        // When logged into a real Supabase session, never silently fake cloud persistence
        if (hasLiveSession) {
          return {
            success: false,
            file_name: file.name,
            file_size_bytes: file.size,
            format,
            storage_type: 'storage_error_fallback',
            error: isBucketNotFound
              ? 'Supabase Storage error: Bucket "advertisement-images" not found. Run the proposed advertisements storage migration in Supabase to create the 10 MB image bucket and storage policies.'
              : `Supabase Storage upload failed (${errMsg}). Verify President storage policies on the "advertisement-images" bucket.`
          };
        }

        // Unauthenticated Preview / Demo session fallback with explicit diagnostic
        const optimizedDataUrl = await readAndOptimizeImageForLocalPersistence(file, format);
        return {
          success: true,
          file_name: file.name,
          file_size_bytes: file.size,
          file_url: optimizedDataUrl,
          storage_path: storagePath,
          storage_type: 'storage_error_fallback',
          format,
          cloud_notice: isBucketNotFound
            ? 'Bucket "advertisement-images" not found in Supabase Storage. Using local browser preview only — cloud storage was not written (run the storage migration and sign in as President for cross-device persistence).'
            : `Supabase Storage unavailable (${errMsg}). Using local optimized image for preview persistence — cloud storage was not written.`
        };
      } catch (uploadErr: any) {
        if (hasLiveSession) {
          return {
            success: false,
            file_name: file.name,
            file_size_bytes: file.size,
            format,
            storage_type: 'storage_error_fallback',
            error: `Cloud image upload error: ${uploadErr?.message || 'network/storage error'}`
          };
        }
        try {
          const optimizedDataUrl = await readAndOptimizeImageForLocalPersistence(file, format);
          return {
            success: true,
            file_name: file.name,
            file_size_bytes: file.size,
            file_url: optimizedDataUrl,
            storage_type: 'storage_error_fallback',
            format,
            cloud_notice: `Cloud image upload error (${uploadErr?.message || 'network/storage error'}). Using local optimized image for preview persistence.`
          };
        } catch (readErr: any) {
          return {
            success: false,
            file_name: file.name,
            file_size_bytes: file.size,
            format,
            storage_type: 'storage_error_fallback',
            error: readErr?.message || 'Failed to read or upload the selected image.'
          };
        }
      }
    }

    // Fallback when Supabase is unconfigured
    try {
      const optimizedDataUrl = await readAndOptimizeImageForLocalPersistence(file, format);
      return {
        success: true,
        file_name: file.name,
        file_size_bytes: file.size,
        file_url: optimizedDataUrl,
        storage_type: 'local_preview',
        format,
        cloud_notice: 'Supabase Storage is not configured. Using local optimized image for preview session.'
      };
    } catch (readErr: any) {
      return {
        success: false,
        file_name: file.name,
        file_size_bytes: file.size,
        format,
        storage_type: 'local_preview',
        error: readErr?.message || 'Failed to read the selected image file.'
      };
    }
  },

  // ====================================================================
  // VIDEO ADVERTISEMENT UPLOAD & SECURE STORAGE
  // Validates MP4 / WebM formats, sizes, and connects to Supabase Storage
  // ====================================================================

  async uploadAdvertisementVideo(file: File): Promise<{
    success: boolean;
    file_name: string;
    file_size_bytes: number;
    file_url?: string;
    storage_path?: string;
    storage_type: 'cloud' | 'local_preview' | 'storage_error_fallback';
    format: 'mp4' | 'webm' | 'unknown';
    cloud_notice?: string;
    error?: string;
  }> {
    // 1. Video format validation: MP4 and WebM only
    const lowerName = file.name.toLowerCase();
    const isMp4 = lowerName.endsWith('.mp4') || file.type === 'video/mp4';
    const isWebm = lowerName.endsWith('.webm') || file.type === 'video/webm';

    if (!isMp4 && !isWebm) {
      return {
        success: false,
        file_name: file.name,
        file_size_bytes: file.size,
        format: 'unknown',
        storage_type: 'local_preview',
        error: 'Invalid video format. Only MP4 (.mp4) and WebM (.webm) video files are supported.'
      };
    }

    const format: 'mp4' | 'webm' = isWebm ? 'webm' : 'mp4';

    // 2. Video size check: Maximum 100 MB
    const MAX_SIZE = 100 * 1024 * 1024;
    if (file.size > MAX_SIZE) {
      return {
        success: false,
        file_name: file.name,
        file_size_bytes: file.size,
        format,
        storage_type: 'local_preview',
        error: `Video exceeds maximum allowed size of 100 MB (Selected file: ${(file.size / (1024 * 1024)).toFixed(1)} MB).`
      };
    }

    // 3. Cloud Storage attempt with Supabase Storage if configured
    if (isSupabaseConfigured() && supabase) {
      let hasLiveSession = false;
      try {
        if (typeof supabase.auth?.getSession === 'function') {
          const sessionRes = await supabase.auth.getSession();
          hasLiveSession = !!sessionRes?.data?.session?.user;
        }
      } catch {
        hasLiveSession = false;
      }

      try {
        const cleanName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
        const storagePath = `ad_videos/${Date.now()}_${cleanName}`;
        
        const { data, error } = await supabase.storage
          .from('advertisements')
          .upload(storagePath, file, {
            contentType: format === 'webm' ? 'video/webm' : 'video/mp4',
            cacheControl: '3600',
            upsert: false
          });

        if (!error && data) {
          const { data: publicData } = supabase.storage
            .from('advertisements')
            .getPublicUrl(storagePath);

          return {
            success: true,
            file_name: file.name,
            file_size_bytes: file.size,
            file_url: publicData.publicUrl,
            storage_path: storagePath,
            storage_type: 'cloud',
            format,
            cloud_notice: 'Video successfully uploaded and secured in Supabase Cloud Storage bucket ("advertisements").'
          };
        }

        const errMsg = error?.message || 'access restriction';
        const isBucketNotFound =
          errMsg.toLowerCase().includes('bucket') && errMsg.toLowerCase().includes('not found');

        if (hasLiveSession) {
          return {
            success: false,
            file_name: file.name,
            file_size_bytes: file.size,
            format,
            storage_type: 'storage_error_fallback',
            error: isBucketNotFound
              ? 'Supabase Storage error: Bucket "advertisements" not found. Run the proposed advertisements storage migration in Supabase to create the bucket and storage policies.'
              : `Supabase Storage video upload failed (${errMsg}). Verify President storage policies on the "advertisements" bucket.`
          };
        }

        // If bucket is not provisioned or preview mode has no live JWT, use safe session object URL
        const localUrl = URL.createObjectURL(file);
        return {
          success: true,
          file_name: file.name,
          file_size_bytes: file.size,
          file_url: localUrl,
          storage_path: storagePath,
          storage_type: 'storage_error_fallback',
          format,
          cloud_notice: `Supabase Storage Notice: Bucket "advertisements" returned (${errMsg}). Object URL loaded for active session playback only.`
        };
      } catch (uploadErr: any) {
        if (hasLiveSession) {
          return {
            success: false,
            file_name: file.name,
            file_size_bytes: file.size,
            format,
            storage_type: 'storage_error_fallback',
            error: `Cloud video upload error: ${uploadErr?.message || 'network/storage error'}`
          };
        }
        const localUrl = URL.createObjectURL(file);
        return {
          success: true,
          file_name: file.name,
          file_size_bytes: file.size,
          file_url: localUrl,
          storage_path: `ad_videos/${Date.now()}`,
          storage_type: 'storage_error_fallback',
          format,
          cloud_notice: `Cloud upload error: ${uploadErr.message}. Local object URL activated for preview.`
        };
      }
    }

    // 4. Fallback for demo / preview mode without live Supabase storage credentials
    const localUrl = URL.createObjectURL(file);
    return {
      success: true,
      file_name: file.name,
      file_size_bytes: file.size,
      file_url: localUrl,
      storage_type: 'local_preview',
      format,
      cloud_notice: 'Supabase Storage is unconfigured in current environment. Local preview URL generated for playback in this session.'
    };
  },

  // ====================================================================
  // DAILY ISLAMIC REMINDER — روزانہ کی دینی رہنمائی (PRESIDENT-GOVERNED)
  // ====================================================================
  async getDailyIslamicContents(): Promise<DailyIslamicContent[]> {
    if (!isDemoPreviewSession() && isSupabaseConfigured() && supabase) {
      try {
        const { data, error } = await supabase
          .from('daily_islamic_content')
          .select('*')
          .order('scheduled_date', { ascending: false });
        if (!error && Array.isArray(data) && data.length > 0) {
          const synced = data.map((row: any) => ({ ...row, cloud_synced: true }));
          demoDailyIslamicContent = synced;
          persistDailyContent(false);
          return synced;
        }
      } catch (err) {
        console.warn('[DailyIslamicContent] Cloud fetch fallback:', err);
      }
    }
    return [...demoDailyIslamicContent]
      .map(c => ({ ...c }))
      .sort((a, b) => (b.scheduled_date || '').localeCompare(a.scheduled_date || ''));
  },

  async getActiveDailyIslamicContent(targetDateIST?: string): Promise<DailyIslamicContent> {
    const today = (targetDateIST || getKolkataCurrentDate()).trim();
    const list = await this.getDailyIslamicContents();
    const activePool = list.filter(item => item.is_active && (item.status === 'published' || item.status === 'scheduled'));

    const exactToday = activePool.find(item => item.scheduled_date === today);
    if (exactToday) return exactToday;

    const publishedDue = activePool
      .filter(item => item.status === 'published' && item.scheduled_date <= today)
      .sort((a, b) => b.scheduled_date.localeCompare(a.scheduled_date));
    if (publishedDue.length > 0) return publishedDue[0];

    const anyPublished = activePool.find(item => item.status === 'published');
    if (anyPublished) return anyPublished;

    return { ...INITIAL_DAILY_ISLAMIC_CONTENT[0] };
  },

  async saveDailyIslamicContent(
    input: Partial<DailyIslamicContent> & { id?: string },
    actorRole: string,
    actorName: string,
    actorContext?: FinanceActorContext
  ): Promise<{ success: boolean; content?: DailyIslamicContent; error?: string }> {
    const auth = await authorizeFinanceAction({
      actorRole,
      actorContext,
      presidentOnly: true,
      actionLabel: 'manage and publish Daily Islamic Reminder content'
    });
    if (!auth.authorized) {
      return {
        success: false,
        error: auth.error || 'Access Denied: Only the President may create, schedule, or publish Daily Islamic Reminder content.'
      };
    }

    const nextStatus: DailyIslamicContentStatus = input.status || 'draft';
    const isGoingLive = nextStatus === 'published' || nextStatus === 'scheduled';
    const hadithArabic = (input.hadith_arabic || '').trim();
    const hadithEn = (input.hadith_translation_en || '').trim();
    const hadithUr = (input.hadith_translation_ur || '').trim();
    const hadithSource = (input.hadith_source || '').trim();
    const quranArabic = (input.quran_arabic || '').trim();
    const quranRef = (input.quran_reference || '').trim();

    if (isGoingLive) {
      if (!hadithArabic || !hadithEn || !hadithUr || hadithSource.length < 4) {
        return {
          success: false,
          error: 'Authentic Hadith Arabic text, English & Urdu translations, and a verified Hadith Source/Reference (minimum 4 characters) are strictly required before publishing or scheduling.'
        };
      }
      if (!quranArabic || quranRef.length < 3) {
        return {
          success: false,
          error: 'Quranic verse Arabic text and verified Surah/Ayah reference are required before publishing or scheduling.'
        };
      }
    }

    const nowIso = new Date().toISOString();
    const presidentLabel = (actorName || '').trim() || 'Qari Muhammad Huzaifa Nawabi (President)';
    const existing = input.id ? demoDailyIslamicContent.find(c => c.id === input.id) : undefined;
    const savedId = existing?.id || input.id || generateSecureUUID();

    const record: DailyIslamicContent = {
      id: savedId,
      scheduled_date: (input.scheduled_date || existing?.scheduled_date || getKolkataCurrentDate()).trim(),
      status: nextStatus,
      is_active: input.is_active ?? existing?.is_active ?? (nextStatus !== 'inactive' && nextStatus !== 'draft'),
      hadith_arabic: hadithArabic || existing?.hadith_arabic || '',
      hadith_translation_en: hadithEn || existing?.hadith_translation_en || '',
      hadith_translation_hi: (input.hadith_translation_hi ?? existing?.hadith_translation_hi ?? '').trim(),
      hadith_translation_ur: hadithUr || existing?.hadith_translation_ur || '',
      hadith_source: hadithSource || existing?.hadith_source || '',
      reminder_title_en: (input.reminder_title_en ?? existing?.reminder_title_en ?? '').trim(),
      reminder_title_hi: (input.reminder_title_hi ?? existing?.reminder_title_hi ?? '').trim(),
      reminder_title_ur: (input.reminder_title_ur ?? existing?.reminder_title_ur ?? '').trim(),
      reminder_body_en: (input.reminder_body_en ?? existing?.reminder_body_en ?? '').trim(),
      reminder_body_hi: (input.reminder_body_hi ?? existing?.reminder_body_hi ?? '').trim(),
      reminder_body_ur: (input.reminder_body_ur ?? existing?.reminder_body_ur ?? '').trim(),
      quran_arabic: quranArabic || existing?.quran_arabic || '',
      quran_translation_en: (input.quran_translation_en ?? existing?.quran_translation_en ?? '').trim(),
      quran_translation_hi: (input.quran_translation_hi ?? existing?.quran_translation_hi ?? '').trim(),
      quran_translation_ur: (input.quran_translation_ur ?? existing?.quran_translation_ur ?? '').trim(),
      quran_reference: quranRef || existing?.quran_reference || '',
      dua_arabic: (input.dua_arabic ?? existing?.dua_arabic ?? '').trim(),
      dua_translation_en: (input.dua_translation_en ?? existing?.dua_translation_en ?? '').trim(),
      dua_translation_hi: (input.dua_translation_hi ?? existing?.dua_translation_hi ?? '').trim(),
      dua_translation_ur: (input.dua_translation_ur ?? existing?.dua_translation_ur ?? '').trim(),
      dua_reference: (input.dua_reference ?? existing?.dua_reference ?? '').trim() || undefined,
      created_by: existing?.created_by || presidentLabel,
      updated_by: presidentLabel,
      created_at: existing?.created_at || nowIso,
      updated_at: nowIso,
      cloud_synced: auth.isLiveSession ? true : false
    };

    if (auth.isLiveSession && isSupabaseConfigured() && supabase) {
      const { cloud_synced: _ignore, ...dbRow } = record;
      const { error } = await supabase
        .from('daily_islamic_content')
        .upsert({ ...dbRow, updated_by_user_id: auth.userId || null }, { onConflict: 'id' });
      if (error && !isMissingTableOrRpcError(error)) {
        return { success: false, error: `Cloud Daily Islamic Content save failed: ${error.message}` };
      }
      if (!error) {
        await supabase.from('payment_audit_logs').insert([
          {
            id: generateSecureUUID(),
            payment_type: 'daily_content',
            action: 'content_update',
            changed_by: presidentLabel,
            changed_by_user_id: auth.userId || null,
            timestamp: nowIso,
            details: `Saved Daily Islamic Content (${record.scheduled_date}, Status=${record.status}, Source=${record.hadith_source}).`
          }
        ]);
      }
    }

    if (existing) {
      demoDailyIslamicContent = demoDailyIslamicContent.map(c => (c.id === savedId ? record : c));
    } else {
      demoDailyIslamicContent.unshift(record);
    }
    demoPaymentAuditLogs.unshift({
      id: generateSecureUUID(),
      payment_type: 'daily_content',
      action: 'content_update',
      changed_by: presidentLabel,
      timestamp: nowIso,
      details: `Saved Daily Islamic Content (${record.scheduled_date}, Status=${record.status}, Source=${record.hadith_source}).`,
      cloud_synced: auth.isLiveSession ? true : false
    });
    persistDailyContent();
    persistFinanceStores(false);

    return { success: true, content: { ...record } };
  },

  async toggleDailyIslamicContentActive(
    id: string,
    isActive: boolean,
    actorRole: string,
    actorName: string,
    actorContext?: FinanceActorContext
  ): Promise<{ success: boolean; content?: DailyIslamicContent; error?: string }> {
    const existing = demoDailyIslamicContent.find(c => c.id === id);
    if (!existing) {
      return { success: false, error: 'Daily Islamic Content item not found.' };
    }
    return this.saveDailyIslamicContent(
      {
        ...existing,
        is_active: isActive,
        status: isActive ? (existing.status === 'inactive' ? 'published' : existing.status) : 'inactive'
      },
      actorRole,
      actorName,
      actorContext
    );
  },

  async deleteDailyIslamicContent(
    id: string,
    actorRole: string,
    actorName: string,
    actorContext?: FinanceActorContext
  ): Promise<{ success: boolean; error?: string }> {
    const auth = await authorizeFinanceAction({
      actorRole,
      actorContext,
      presidentOnly: true,
      actionLabel: 'delete Daily Islamic Reminder entries'
    });
    if (!auth.authorized) {
      return { success: false, error: auth.error || 'Access Denied: Only the President may remove Daily Islamic Content.' };
    }

    const nowIso = new Date().toISOString();
    const presidentLabel = (actorName || '').trim() || 'Qari Muhammad Huzaifa Nawabi (President)';

    if (auth.isLiveSession && isSupabaseConfigured() && supabase) {
      const { error } = await supabase.from('daily_islamic_content').delete().eq('id', id);
      if (error && !isMissingTableOrRpcError(error)) {
        return { success: false, error: `Cloud delete failed: ${error.message}` };
      }
    }

    demoDailyIslamicContent = demoDailyIslamicContent.filter(c => c.id !== id);
    demoPaymentAuditLogs.unshift({
      id: generateSecureUUID(),
      payment_type: 'daily_content',
      action: 'content_update',
      changed_by: presidentLabel,
      timestamp: nowIso,
      details: `Removed Daily Islamic Content item ${id}.`,
      cloud_synced: auth.isLiveSession ? true : false
    });
    persistDailyContent();
    persistFinanceStores(false);
    return { success: true };
  },

  // ====================================================================
  // INDIA-WIDE PRAYER TIMETABLE DATA & PRESIDENT MANAGEMENT
  // ====================================================================

  async getPrayerLocations(includeInactive = false, callerRole?: string): Promise<PrayerLocation[]> {
    const isPresident = (callerRole || '').trim().toLowerCase() === 'president';
    const showAll = includeInactive && isPresident;

    if (!isDemoPreviewSession() && isSupabaseConfigured() && supabase && !(globalThis as any).__jhPrayerLocMissing) {
      try {
        const { data, error } = await supabase
          .from('prayer_locations')
          .select('*')
          .order('state_ut', { ascending: true });
        if (error) {
          if (isMissingTableOrRpcError(error)) {
            (globalThis as any).__jhPrayerLocMissing = true;
          }
        } else if (Array.isArray(data) && data.length > 0) {
          const remote: PrayerLocation[] = data.map((row: any) => ({
            id: row.id,
            state_ut: row.state_ut,
            state_ut_hi: row.state_ut_hi || row.state_ut,
            state_ut_ur: row.state_ut_ur || row.state_ut,
            region_type: row.region_type === 'union_territory' ? 'union_territory' : 'state',
            district: row.district,
            district_hi: row.district_hi || row.district,
            district_ur: row.district_ur || row.district,
            city: row.city,
            city_hi: row.city_hi || row.city,
            city_ur: row.city_ur || row.city,
            latitude: Number(row.latitude),
            longitude: Number(row.longitude),
            timezone: row.timezone || 'Asia/Kolkata',
            is_institution_default: !!row.is_institution_default,
            is_active: row.is_active !== false,
            created_by: row.created_by,
            updated_at: row.updated_at,
            cloud_synced: true
          }));
          const byId = new Map(remote.map(r => [r.id, r]));
          const merged = [
            ...remote,
            ...demoPrayerLocations.filter(l => !byId.has(l.id))
          ];
          return showAll ? merged : merged.filter(l => l.is_active);
        }
      } catch (err) {
        console.warn('[Prayer] Cloud locations fetch failed:', err);
      }
    }

    return showAll ? demoPrayerLocations.map(l => ({ ...l })) : demoPrayerLocations.filter(l => l.is_active).map(l => ({ ...l }));
  },

  async savePrayerLocation(
    input: Partial<PrayerLocation> & { id?: string },
    actorRole: string,
    actorName: string,
    actorContext?: FinanceActorContext
  ): Promise<{ success: boolean; location?: PrayerLocation; error?: string }> {
    const auth = await authorizeAcademicOrAdminAction({
      actorRole,
      allowedRoles: ['president'],
      actorContext,
      actionLabel: 'add or edit prayer timetable locations'
    });
    if (!auth.authorized) {
      return { success: false, error: auth.error || '42501 Access Denied: Only the President may manage prayer locations.' };
    }

    const lat = Number(input.latitude);
    const lng = Number(input.longitude);
    if (!input.state_ut?.trim() || !input.district?.trim() || !input.city?.trim()) {
      return { success: false, error: 'State/UT, District, and City names are required.' };
    }
    if (!Number.isFinite(lat) || lat < -90 || lat > 90 || !Number.isFinite(lng) || lng < -180 || lng > 180) {
      return { success: false, error: 'Valid geographical coordinates (Latitude -90..90, Longitude -180..180) are required.' };
    }

    const nowIso = new Date().toISOString();
    const presidentLabel = (actorName || '').trim() || 'Qari Muhammad Huzaifa Nawabi (President)';
    const existing = input.id ? demoPrayerLocations.find(l => l.id === input.id) : undefined;
    const savedId = existing?.id || input.id || `loc-custom-${Date.now().toString().slice(-6)}`;

    const record: PrayerLocation = {
      id: savedId,
      state_ut: input.state_ut.trim(),
      state_ut_hi: (input.state_ut_hi || input.state_ut).trim(),
      state_ut_ur: (input.state_ut_ur || input.state_ut).trim(),
      region_type: input.region_type === 'union_territory' ? 'union_territory' : 'state',
      district: input.district.trim(),
      district_hi: (input.district_hi || input.district).trim(),
      district_ur: (input.district_ur || input.district).trim(),
      city: input.city.trim(),
      city_hi: (input.city_hi || input.city).trim(),
      city_ur: (input.city_ur || input.city).trim(),
      latitude: lat,
      longitude: lng,
      timezone: (input.timezone || 'Asia/Kolkata').trim(),
      is_institution_default: existing?.is_institution_default || false,
      is_active: input.is_active ?? existing?.is_active ?? true,
      created_by: existing?.created_by || presidentLabel,
      updated_at: nowIso,
      cloud_synced: !!auth.isLiveSession
    };

    if (auth.isLiveSession && isSupabaseConfigured() && supabase) {
      const { cloud_synced: _ignore, ...dbRow } = record;
      const { error } = await supabase.from('prayer_locations').upsert(dbRow, { onConflict: 'id' });
      if (error && !isMissingTableOrRpcError(error)) {
        return { success: false, error: `Cloud prayer location save failed: ${error.message}` };
      }
    }

    if (existing) {
      demoPrayerLocations = demoPrayerLocations.map(l => (l.id === savedId ? record : l));
    } else {
      demoPrayerLocations = [record, ...demoPrayerLocations];
    }

    demoStaffAuditLogs.unshift({
      id: generateSecureUUID(),
      action: 'prayer_location_update',
      target_id: savedId,
      target_name: `${record.city}, ${record.district}, ${record.state_ut}`,
      target_role: 'prayer_location',
      actor_id: auth.userId,
      actor_name: presidentLabel,
      actor_role: 'president',
      details: `${existing ? 'Updated' : 'Added'} prayer location (${record.latitude.toFixed(4)}, ${record.longitude.toFixed(4)}) active=${record.is_active}.`,
      timestamp: nowIso,
      cloud_synced: !!auth.isLiveSession
    });
    persistPrayerStores();
    persistStaffGovernanceStores(false);

    return { success: true, location: { ...record } };
  },

  async togglePrayerLocationActive(
    id: string,
    isActive: boolean,
    actorRole: string,
    actorName: string,
    actorContext?: FinanceActorContext
  ): Promise<{ success: boolean; location?: PrayerLocation; error?: string }> {
    if (id === INSTITUTION_DEFAULT_LOCATION_ID && !isActive) {
      return {
        success: false,
        error: 'The primary institution campus location (Shaheen Bagh, New Delhi) cannot be deactivated.'
      };
    }
    const existing = demoPrayerLocations.find(l => l.id === id);
    if (!existing) {
      return { success: false, error: 'Prayer location not found.' };
    }
    return this.savePrayerLocation({ ...existing, is_active: isActive }, actorRole, actorName, actorContext);
  },

  async deletePrayerLocation(
    id: string,
    actorRole: string,
    actorName: string,
    actorContext?: FinanceActorContext
  ): Promise<{ success: boolean; error?: string }> {
    const auth = await authorizeAcademicOrAdminAction({
      actorRole,
      allowedRoles: ['president'],
      actorContext,
      actionLabel: 'remove prayer timetable locations'
    });
    if (!auth.authorized) {
      return { success: false, error: auth.error || '42501 Access Denied: Only the President may remove prayer locations.' };
    }
    if (id === INSTITUTION_DEFAULT_LOCATION_ID) {
      return { success: false, error: 'Cannot delete the default institution location (B-20/21/1, Shaheen Bagh, New Delhi).' };
    }
    const existing = demoPrayerLocations.find(l => l.id === id);
    if (!existing) {
      return { success: false, error: 'Prayer location not found.' };
    }

    if (auth.isLiveSession && isSupabaseConfigured() && supabase) {
      const { error } = await supabase.from('prayer_locations').delete().eq('id', id);
      if (error && !isMissingTableOrRpcError(error)) {
        return { success: false, error: `Cloud location delete failed: ${error.message}` };
      }
    }

    demoPrayerLocations = demoPrayerLocations.filter(l => l.id !== id);
    const nowIso = new Date().toISOString();
    const presidentLabel = (actorName || '').trim() || 'Qari Muhammad Huzaifa Nawabi (President)';
    demoStaffAuditLogs.unshift({
      id: generateSecureUUID(),
      action: 'prayer_location_update',
      target_id: id,
      target_name: `${existing.city}, ${existing.state_ut}`,
      target_role: 'prayer_location',
      actor_id: auth.userId,
      actor_name: presidentLabel,
      actor_role: 'president',
      details: `Removed prayer location ${existing.city} (${existing.state_ut}).`,
      timestamp: nowIso,
      cloud_synced: !!auth.isLiveSession
    });
    persistPrayerStores();
    persistStaffGovernanceStores(false);
    return { success: true };
  },

  async getPrayerSettings(): Promise<PrayerCalculationSettings> {
    if (!isDemoPreviewSession() && isSupabaseConfigured() && supabase && !(globalThis as any).__jhPrayerSetMissing) {
      try {
        const { data, error } = await supabase
          .from('prayer_settings')
          .select('*')
          .limit(1)
          .maybeSingle();
        if (error) {
          if (isMissingTableOrRpcError(error)) {
            (globalThis as any).__jhPrayerSetMissing = true;
          }
        } else if (data) {
          demoPrayerSettings = {
            ...DEFAULT_PRAYER_CALCULATION_SETTINGS,
            ...data,
            calculation_method: normalizeCalculationMethodKey(data.calculation_method),
            adjustments: {
              ...DEFAULT_PRAYER_CALCULATION_SETTINGS.adjustments,
              ...(data.adjustments || {})
            },
            cloud_synced: true
          };
          return { ...demoPrayerSettings, adjustments: { ...demoPrayerSettings.adjustments } };
        }
      } catch (err) {
        console.warn('[Prayer] Cloud settings fetch failed:', err);
      }
    }
    return {
      ...demoPrayerSettings,
      calculation_method: normalizeCalculationMethodKey(demoPrayerSettings.calculation_method),
      adjustments: { ...demoPrayerSettings.adjustments }
    };
  },

  async updatePrayerSettings(
    updates: Partial<PrayerCalculationSettings>,
    actorRole: string,
    actorName: string,
    actorContext?: FinanceActorContext
  ): Promise<{ success: boolean; settings?: PrayerCalculationSettings; error?: string }> {
    const auth = await authorizeAcademicOrAdminAction({
      actorRole,
      allowedRoles: ['president'],
      actorContext,
      actionLabel: 'configure prayer calculation methods, adjustments, and Jumu’ah schedule'
    });
    if (!auth.authorized) {
      return {
        success: false,
        error: auth.error || '42501 Access Denied: Only the President may modify prayer calculation settings or Jumu’ah schedule.'
      };
    }

    const effectiveAllowOverride =
      updates.allow_asr_juristic_override !== undefined
        ? !!updates.allow_asr_juristic_override
        : !!demoPrayerSettings.allow_asr_juristic_override;
    const requestedAsr = updates.asr_method ?? demoPrayerSettings.asr_method;

    if (requestedAsr === 'Shafi' && !effectiveAllowOverride) {
      return {
        success: false,
        error:
          'Hanafi Asr is the institutional default. President must explicitly authorize Asr juristic override (allow_asr_juristic_override = true) before changing away from Hanafi.'
      };
    }

    const nowIso = new Date().toISOString();
    const presidentLabel = (actorName || '').trim() || 'Qari Muhammad Huzaifa Nawabi (President)';
    const next: PrayerCalculationSettings = {
      ...demoPrayerSettings,
      ...updates,
      calculation_method: normalizeCalculationMethodKey(
        updates.calculation_method ?? demoPrayerSettings.calculation_method
      ),
      allow_asr_juristic_override: effectiveAllowOverride,
      asr_method: effectiveAllowOverride ? requestedAsr : 'Hanafi',
      adjustments: {
        ...demoPrayerSettings.adjustments,
        ...(updates.adjustments || {})
      },
      updated_by: presidentLabel,
      updated_at: nowIso,
      cloud_synced: !!auth.isLiveSession
    };

    if (auth.isLiveSession && isSupabaseConfigured() && supabase) {
      const { cloud_synced: _ignore, ...dbRow } = next;
      const { error } = await supabase.from('prayer_settings').upsert(dbRow, { onConflict: 'id' });
      if (error && !isMissingTableOrRpcError(error)) {
        return { success: false, error: `Cloud prayer settings update failed: ${error.message}` };
      }
    }

    demoPrayerSettings = next;
    demoStaffAuditLogs.unshift({
      id: generateSecureUUID(),
      action: 'prayer_settings_update',
      target_id: next.id,
      target_name: `${next.calculation_method} / ${next.asr_method}`,
      target_role: 'prayer_settings',
      actor_id: auth.userId,
      actor_name: presidentLabel,
      actor_role: 'president',
      details: `Updated prayer calculation settings: method=${next.calculation_method}, mode=${next.timetable_mode || 'hybrid_verified_first'}, asr=${next.asr_method} (override=${!!next.allow_asr_juristic_override}), Jumu'ah Khutbah=${next.jumuah_khutbah_time}, Iqamah=${next.jumuah_iqamah_time}.`,
      timestamp: nowIso,
      cloud_synced: !!auth.isLiveSession
    });
    persistPrayerStores();
    persistStaffGovernanceStores(false);
    return { success: true, settings: { ...next, adjustments: { ...next.adjustments } } };
  },

  async getPrayerAnnouncements(includeAll = false, callerRole?: string, options?: CloudReadOptions): Promise<PrayerAnnouncement[]> {
    const norm = (callerRole || '').trim().toLowerCase();
    const canInspectDrafts =
      norm === 'president' || (norm === 'nazim_e_taleemaat' && demoNazimPermissions.can_manage_prayer_announcements);

    if (!isDemoPreviewSession() && isSupabaseConfigured() && supabase) {
      try {
        const { data, error } = await supabase
          .from('prayer_announcements')
          .select('*')
          .order('scheduled_date', { ascending: false });
        if (error) {
          if (isMissingTableOrRpcError(error)) {
            // Table not deployed on live yet: use demo fallback, do not show a read-error banner
            (globalThis as any).__jhPrayerAnnMissing = true;
          } else {
            handleCloudReadError('getPrayerAnnouncements', error, options);
            return [];
          }
        } else {
          const remote: PrayerAnnouncement[] = (data || []).map((row: any) => ({ ...row, cloud_synced: true }));
          return includeAll && canInspectDrafts
            ? remote
            : remote.filter(a => a.is_active && (a.status === 'published' || a.status === 'scheduled'));
        }
      } catch (err: any) {
        if (err instanceof Error && err.message.startsWith('getPrayerAnnouncements cloud read failed:')) throw err;
        handleCloudReadError('getPrayerAnnouncements', err, options);
        return [];
      }
    }

    const sorted = [...demoPrayerAnnouncements].sort((a, b) => (b.scheduled_date || '').localeCompare(a.scheduled_date || ''));
    return includeAll && canInspectDrafts
      ? sorted
      : sorted.filter(a => a.is_active && (a.status === 'published' || a.status === 'scheduled'));
  },

  async savePrayerAnnouncement(
    input: Partial<PrayerAnnouncement> & { id?: string },
    actorRole: string,
    actorName: string,
    actorContext?: FinanceActorContext
  ): Promise<{ success: boolean; announcement?: PrayerAnnouncement; error?: string }> {
    const auth = await authorizeAcademicOrAdminAction({
      actorRole,
      allowedRoles: ['president', 'nazim_e_taleemaat'],
      requiredNazimPermission: 'can_manage_prayer_announcements',
      actorContext,
      actionLabel: 'add, edit, schedule, or publish prayer announcements'
    });
    if (!auth.authorized) {
      return {
        success: false,
        error:
          auth.error ||
          '42501 Access Denied: Only President (or Nazim-e-Taleemaat with explicit permission) may manage prayer announcements.'
      };
    }

    if (!input.title_en?.trim() || !input.body_en?.trim()) {
      return { success: false, error: 'Announcement title and message details are required.' };
    }

    const nowIso = new Date().toISOString();
    const actorLabel = (actorName || '').trim() || (auth.role === 'president' ? 'President' : 'Nazim-e-Taleemaat');
    const existing = input.id ? demoPrayerAnnouncements.find(a => a.id === input.id) : undefined;
    const savedId = existing?.id || input.id || generateSecureUUID();
    const nextStatus: PrayerAnnouncementStatus = input.status || existing?.status || 'published';

    const record: PrayerAnnouncement = {
      id: savedId,
      title_en: input.title_en.trim(),
      title_hi: (input.title_hi || input.title_en).trim(),
      title_ur: (input.title_ur || input.title_en).trim(),
      body_en: input.body_en.trim(),
      body_hi: (input.body_hi || input.body_en).trim(),
      body_ur: (input.body_ur || input.body_en).trim(),
      category: input.category || existing?.category || 'general',
      scheduled_date: (input.scheduled_date || existing?.scheduled_date || getKolkataCurrentDate()).trim(),
      status: nextStatus,
      is_active: input.is_active ?? existing?.is_active ?? (nextStatus !== 'inactive' && nextStatus !== 'draft'),
      location_id: input.location_id !== undefined ? input.location_id : existing?.location_id ?? null,
      created_by: existing?.created_by || actorLabel,
      updated_by: actorLabel,
      created_at: existing?.created_at || nowIso,
      updated_at: nowIso,
      cloud_synced: !!auth.isLiveSession
    };

    if (auth.isLiveSession && isSupabaseConfigured() && supabase) {
      const { cloud_synced: _ignore, ...dbRow } = record;
      const { error } = await supabase.from('prayer_announcements').upsert(dbRow, { onConflict: 'id' });
      if (error && !isMissingTableOrRpcError(error)) {
        return { success: false, error: `Cloud announcement save failed: ${error.message}` };
      }
    }

    if (existing) {
      demoPrayerAnnouncements = demoPrayerAnnouncements.map(a => (a.id === savedId ? record : a));
    } else {
      demoPrayerAnnouncements.unshift(record);
    }

    demoStaffAuditLogs.unshift({
      id: generateSecureUUID(),
      action: 'prayer_content_update',
      target_id: savedId,
      target_name: record.title_en,
      target_role: 'prayer_announcement',
      actor_id: auth.userId,
      actor_name: actorLabel,
      actor_role: auth.role || actorRole,
      details: `${existing ? 'Updated' : 'Published'} prayer announcement (${record.category}, status=${record.status}).`,
      timestamp: nowIso,
      cloud_synced: !!auth.isLiveSession
    });
    persistPrayerStores();
    persistStaffGovernanceStores(false);
    return { success: true, announcement: { ...record } };
  },

  async deletePrayerAnnouncement(
    id: string,
    actorRole: string,
    actorName: string,
    actorContext?: FinanceActorContext
  ): Promise<{ success: boolean; error?: string }> {
    const auth = await authorizeAcademicOrAdminAction({
      actorRole,
      allowedRoles: ['president'],
      actorContext,
      actionLabel: 'delete prayer announcements'
    });
    if (!auth.authorized) {
      return { success: false, error: auth.error || '42501 Access Denied: Only the President may remove prayer announcements.' };
    }
    const existing = demoPrayerAnnouncements.find(a => a.id === id);
    if (!existing) {
      return { success: false, error: 'Announcement not found.' };
    }

    if (auth.isLiveSession && isSupabaseConfigured() && supabase) {
      const { error } = await supabase.from('prayer_announcements').delete().eq('id', id);
      if (error && !isMissingTableOrRpcError(error)) {
        return { success: false, error: `Cloud announcement delete failed: ${error.message}` };
      }
    }

    demoPrayerAnnouncements = demoPrayerAnnouncements.filter(a => a.id !== id);
    const nowIso = new Date().toISOString();
    const presidentLabel = (actorName || '').trim() || 'Qari Muhammad Huzaifa Nawabi (President)';
    demoStaffAuditLogs.unshift({
      id: generateSecureUUID(),
      action: 'prayer_content_update',
      target_id: id,
      target_name: existing.title_en,
      target_role: 'prayer_announcement',
      actor_id: auth.userId,
      actor_name: presidentLabel,
      actor_role: 'president',
      details: `Removed prayer announcement "${existing.title_en}".`,
      timestamp: nowIso,
      cloud_synced: !!auth.isLiveSession
    });
    persistPrayerStores();
    persistStaffGovernanceStores(false);
    return { success: true };
  },

  // ====================================================================
  // VERIFIED TIMETABLE CALENDAR MODE & SEPARATE MOSQUE JAMA'AT SCHEDULES
  // (Strictly President-only write access; never mix start times & Jama'at)
  // ====================================================================

  async getVerifiedPrayerCalendars(
    locationId?: string,
    includeDrafts = false,
    callerRole?: string
  ): Promise<VerifiedPrayerTimetableEntry[]> {
    const isPresident = (callerRole || '').trim().toLowerCase() === 'president';
    const allowDrafts = includeDrafts && isPresident;

    if (!isDemoPreviewSession() && isSupabaseConfigured() && supabase && !(globalThis as any).__jhVerifiedPrayerMissing) {
      try {
        let query = supabase
          .from('verified_prayer_timetables')
          .select('*')
          .order('date_iso', { ascending: true });
        if (locationId) {
          query = query.eq('location_id', locationId);
        }
        const { data, error } = await query;
        if (error) {
          if (isMissingTableOrRpcError(error)) {
            (globalThis as any).__jhVerifiedPrayerMissing = true;
          }
        } else if (Array.isArray(data)) {
          const remote: VerifiedPrayerTimetableEntry[] = data.map((row: any) => ({ ...row, cloud_synced: true }));
          const byId = new Map(remote.map(r => [r.id, r]));
          const combined = [...remote, ...demoVerifiedPrayerCalendars.filter(v => !byId.has(v.id))];
          return combined
            .filter(v => (!locationId || v.location_id === locationId) && (allowDrafts || (v.is_active && v.status === 'published')))
            .sort((a, b) => a.date_iso.localeCompare(b.date_iso));
        }
      } catch (err) {
        console.warn('[Prayer] Cloud verified calendar read warn:', err);
      }
    }

    return demoVerifiedPrayerCalendars
      .filter(v => (!locationId || v.location_id === locationId) && (allowDrafts || (v.is_active && v.status === 'published')))
      .map(v => ({ ...v }))
      .sort((a, b) => a.date_iso.localeCompare(b.date_iso));
  },

  async saveVerifiedPrayerEntry(
    input: Partial<VerifiedPrayerTimetableEntry> & { id?: string },
    actorRole: string,
    actorName: string,
    actorContext?: FinanceActorContext
  ): Promise<{ success: boolean; entry?: VerifiedPrayerTimetableEntry; error?: string }> {
    const auth = await authorizeAcademicOrAdminAction({
      actorRole,
      allowedRoles: ['president'],
      actorContext,
      actionLabel: 'verify, enter, or publish official prayer calendar entries'
    });
    if (!auth.authorized) {
      return {
        success: false,
        error: auth.error || '42501 Access Denied: Only the President may manage verified prayer calendars.'
      };
    }

    const targetLocId = (input.location_id || '').trim();
    const dateIso = (input.date_iso || '').trim();
    if (!targetLocId || !dateIso || !/^\d{4}-\d{2}-\d{2}$/.test(dateIso)) {
      return { success: false, error: 'Valid location_id and YYYY-MM-DD date are required.' };
    }
    const matchedLoc = demoPrayerLocations.find(l => l.id === targetLocId);
    if (!matchedLoc) {
      return { success: false, error: `Unknown prayer location_id "${targetLocId}". Entry cannot be published without a registered city.` };
    }

    const slots = [
      { key: 'fajr', val: input.fajr },
      { key: 'sunrise', val: input.sunrise },
      { key: 'dhuhr', val: input.dhuhr },
      { key: 'asr', val: input.asr },
      { key: 'maghrib', val: input.maghrib },
      { key: 'isha', val: input.isha }
    ];
    for (const slot of slots) {
      if (!slot.val?.trim() || !isValidPrayerTimeString(slot.val)) {
        return {
          success: false,
          error: `Valid time format required for ${slot.key} (all six Shariah prayer start times: Fajr, Sunrise, Dhuhr, Asr, Maghrib, Isha must be complete).`
        };
      }
    }
    if (input.sehri_ends && !isValidPrayerTimeString(input.sehri_ends)) {
      return { success: false, error: 'Invalid time format for sehri_ends.' };
    }
    if (input.iftar && !isValidPrayerTimeString(input.iftar)) {
      return { success: false, error: 'Invalid time format for iftar.' };
    }

    const sourceName = (input.source_name || '').trim();
    const sourceReference = (input.source_reference || '').trim();
    const verifier = (input.verified_by || actorName || '').trim();
    const nextStatus: 'draft' | 'published' = input.status === 'draft' ? 'draft' : 'published';

    if (sourceName.length < 3) {
      return { success: false, error: 'Official source attribution (source_name, min 3 chars) is required.' };
    }
    if (verifier.length < 3) {
      return { success: false, error: 'Verified-by President identity is required.' };
    }
    if (nextStatus === 'published' && sourceReference.length < 3) {
      return {
        success: false,
        error: 'Verified Calendar publication requires a valid source_reference (e.g. edition, page, or official document reference).'
      };
    }

    const nowIso = new Date().toISOString();
    const presidentLabel = verifier;
    const cityLabel = (input.city || matchedLoc.city || targetLocId).trim();

    // Reuse entry id if same id or same (location_id + date_iso) exists
    const existing = demoVerifiedPrayerCalendars.find(
      v => v.id === input.id || (v.location_id === targetLocId && v.date_iso === dateIso)
    );
    const savedId = existing?.id || input.id || generateSecureUUID();

    const record: VerifiedPrayerTimetableEntry = {
      id: savedId,
      location_id: targetLocId,
      city: cityLabel,
      date_iso: dateIso,
      fajr: input.fajr!.trim(),
      sunrise: input.sunrise!.trim(),
      dhuhr: input.dhuhr!.trim(),
      asr: input.asr!.trim(),
      maghrib: input.maghrib!.trim(),
      isha: input.isha!.trim(),
      sehri_ends: (input.sehri_ends || input.fajr)!.trim(),
      iftar: (input.iftar || input.maghrib)!.trim(),
      source_name: sourceName,
      source_reference: sourceReference,
      verification_notes: (input.verification_notes || '').trim(),
      verified_by: presidentLabel,
      verified_at: nowIso,
      status: nextStatus,
      is_active: input.is_active ?? true,
      cloud_synced: !!auth.isLiveSession
    };

    if (auth.isLiveSession && isSupabaseConfigured() && supabase) {
      const { cloud_synced: _ignore, ...dbRow } = record;
      const { error } = await supabase.from('verified_prayer_timetables').upsert(dbRow, { onConflict: 'id' });
      if (error && !isMissingTableOrRpcError(error)) {
        return { success: false, error: `Cloud verified calendar save failed: ${error.message}` };
      }
    }

    if (existing) {
      demoVerifiedPrayerCalendars = demoVerifiedPrayerCalendars.map(v => (v.id === savedId ? record : v));
    } else {
      demoVerifiedPrayerCalendars = [record, ...demoVerifiedPrayerCalendars];
    }

    demoStaffAuditLogs.unshift({
      id: generateSecureUUID(),
      action: 'verified_prayer_calendar_update',
      target_id: savedId,
      target_name: `${record.city} (${record.date_iso})`,
      target_role: 'verified_prayer_calendar',
      actor_id: auth.userId,
      actor_name: presidentLabel,
      actor_role: 'president',
      details: `${existing ? 'Updated' : 'Saved'} [${record.status}] verified prayer calendar for ${record.city} on ${record.date_iso} [Source: ${record.source_name} | Ref: ${record.source_reference || 'draft'}].`,
      timestamp: nowIso,
      cloud_synced: !!auth.isLiveSession
    });
    persistPrayerStores();
    persistStaffGovernanceStores(false);
    return { success: true, entry: { ...record } };
  },

  async publishVerifiedPrayerEntry(
    id: string,
    actorRole: string,
    actorName: string,
    actorContext?: FinanceActorContext
  ): Promise<{ success: boolean; entry?: VerifiedPrayerTimetableEntry; error?: string }> {
    const auth = await authorizeAcademicOrAdminAction({
      actorRole,
      allowedRoles: ['president'],
      actorContext,
      actionLabel: 'approve and publish verified prayer calendar entries'
    });
    if (!auth.authorized) {
      return {
        success: false,
        error: auth.error || '42501 Access Denied: Only the President may approve and publish verified prayer calendars.'
      };
    }

    const existing = demoVerifiedPrayerCalendars.find(v => v.id === id);
    if (!existing) {
      return { success: false, error: 'Verified calendar entry not found.' };
    }

    return this.saveVerifiedPrayerEntry(
      {
        ...existing,
        status: 'published',
        is_active: true,
        verified_by: (actorName || existing.verified_by || '').trim()
      },
      actorRole,
      actorName,
      actorContext
    );
  },

  async importVerifiedPrayerEntries(
    entries: Array<Partial<VerifiedPrayerTimetableEntry>>,
    actorRole: string,
    actorName: string,
    actorContext?: FinanceActorContext
  ): Promise<{ success: boolean; importedCount: number; error?: string }> {
    const auth = await authorizeAcademicOrAdminAction({
      actorRole,
      allowedRoles: ['president'],
      actorContext,
      actionLabel: 'bulk import verified prayer calendar entries'
    });
    if (!auth.authorized) {
      return {
        success: false,
        importedCount: 0,
        error: auth.error || '42501 Access Denied: Only the President may import verified prayer calendars.'
      };
    }

    if (!Array.isArray(entries) || entries.length === 0) {
      return { success: false, importedCount: 0, error: 'No verified calendar entries provided.' };
    }

    // Atomic pre-validation so partial invalid batches do not pollute verified calendars
    for (let i = 0; i < entries.length; i += 1) {
      const item = entries[i];
      const locId = (item.location_id || '').trim();
      const dateIso = (item.date_iso || '').trim();
      if (!locId || !demoPrayerLocations.some(l => l.id === locId)) {
        return { success: false, importedCount: 0, error: `Batch item ${i + 1}: Unknown or missing location_id "${locId}".` };
      }
      if (!dateIso || !/^\d{4}-\d{2}-\d{2}$/.test(dateIso)) {
        return { success: false, importedCount: 0, error: `Batch item ${i + 1}: Valid YYYY-MM-DD date_iso is required.` };
      }
      if (
        !isValidPrayerTimeString(item.fajr) ||
        !isValidPrayerTimeString(item.sunrise) ||
        !isValidPrayerTimeString(item.dhuhr) ||
        !isValidPrayerTimeString(item.asr) ||
        !isValidPrayerTimeString(item.maghrib) ||
        !isValidPrayerTimeString(item.isha)
      ) {
        return {
          success: false,
          importedCount: 0,
          error: `Batch item ${i + 1} (${dateIso}): Incomplete or malformed Shariah prayer start times.`
        };
      }
      const st = item.status === 'draft' ? 'draft' : 'published';
      if ((item.source_name || '').trim().length < 3) {
        return { success: false, importedCount: 0, error: `Batch item ${i + 1} (${dateIso}): Official source_name is required.` };
      }
      if (st === 'published' && (item.source_reference || '').trim().length < 3) {
        return {
          success: false,
          importedCount: 0,
          error: `Batch item ${i + 1} (${dateIso}): Published entry requires source_reference.`
        };
      }
      if (((item.verified_by || actorName || '').trim()).length < 3) {
        return {
          success: false,
          importedCount: 0,
          error: `Batch item ${i + 1} (${dateIso}): Verified-by identity is required.`
        };
      }
    }

    let importedCount = 0;
    for (const item of entries) {
      const res = await this.saveVerifiedPrayerEntry(item, actorRole, actorName, actorContext);
      if (!res.success) {
        return { success: false, importedCount, error: res.error };
      }
      importedCount += 1;
    }
    return { success: true, importedCount };
  },

  async deleteVerifiedPrayerEntry(
    id: string,
    actorRole: string,
    actorName: string,
    actorContext?: FinanceActorContext
  ): Promise<{ success: boolean; error?: string }> {
    const auth = await authorizeAcademicOrAdminAction({
      actorRole,
      allowedRoles: ['president'],
      actorContext,
      actionLabel: 'remove verified prayer calendar entries'
    });
    if (!auth.authorized) {
      return { success: false, error: auth.error || '42501 Access Denied: Only the President may delete verified calendar entries.' };
    }

    const existing = demoVerifiedPrayerCalendars.find(v => v.id === id);
    if (!existing) {
      return { success: false, error: 'Verified calendar entry not found.' };
    }

    if (auth.isLiveSession && isSupabaseConfigured() && supabase) {
      const { error } = await supabase.from('verified_prayer_timetables').delete().eq('id', id);
      if (error && !isMissingTableOrRpcError(error)) {
        return { success: false, error: `Cloud delete failed: ${error.message}` };
      }
    }

    demoVerifiedPrayerCalendars = demoVerifiedPrayerCalendars.filter(v => v.id !== id);
    const nowIso = new Date().toISOString();
    const presidentLabel = (actorName || '').trim() || 'Qari Muhammad Huzaifa Nawabi (President)';
    demoStaffAuditLogs.unshift({
      id: generateSecureUUID(),
      action: 'verified_prayer_calendar_update',
      target_id: id,
      target_name: `${existing.city} (${existing.date_iso})`,
      target_role: 'verified_prayer_calendar',
      actor_id: auth.userId,
      actor_name: presidentLabel,
      actor_role: 'president',
      details: `Removed verified prayer calendar entry for ${existing.city} (${existing.date_iso}).`,
      timestamp: nowIso,
      cloud_synced: !!auth.isLiveSession
    });
    persistPrayerStores();
    persistStaffGovernanceStores(false);
    return { success: true };
  },

  async getMosqueJamaatSchedules(locationId?: string, includeInactive = false, callerRole?: string): Promise<MosqueJamaatSchedule[]> {
    const isPresident = (callerRole || '').trim().toLowerCase() === 'president';
    const allowInactive = includeInactive && isPresident;

    if (!isDemoPreviewSession() && isSupabaseConfigured() && supabase && !(globalThis as any).__jhJamaatMissing) {
      try {
        let query = supabase.from('mosque_jamaat_schedules').select('*').order('effective_from', { ascending: false });
        if (locationId) {
          query = query.eq('location_id', locationId);
        }
        const { data, error } = await query;
        if (error) {
          if (isMissingTableOrRpcError(error)) {
            (globalThis as any).__jhJamaatMissing = true;
          }
        } else if (Array.isArray(data) && data.length > 0) {
          const remote: MosqueJamaatSchedule[] = data.map((row: any) => ({ ...row, cloud_synced: true }));
          const byId = new Map(remote.map(r => [r.id, r]));
          const combined = [...remote, ...demoMosqueJamaatSchedules.filter(j => !byId.has(j.id))];
          return combined.filter(j => (!locationId || j.location_id === locationId) && (allowInactive || j.is_active));
        }
      } catch (err) {
        console.warn('[Prayer] Cloud mosque Jamaat schedule read warn:', err);
      }
    }

    return demoMosqueJamaatSchedules
      .filter(j => (!locationId || j.location_id === locationId) && (allowInactive || j.is_active))
      .map(j => ({ ...j }));
  },

  async saveMosqueJamaatSchedule(
    input: Partial<MosqueJamaatSchedule> & { id?: string },
    actorRole: string,
    actorName: string,
    actorContext?: FinanceActorContext
  ): Promise<{ success: boolean; schedule?: MosqueJamaatSchedule; error?: string }> {
    const auth = await authorizeAcademicOrAdminAction({
      actorRole,
      allowedRoles: ['president'],
      actorContext,
      actionLabel: 'configure mosque Jama’at congregation timings'
    });
    if (!auth.authorized) {
      return {
        success: false,
        error: auth.error || '42501 Access Denied: Only the President may manage mosque Jama’at schedules.'
      };
    }

    if (!input.location_id?.trim() || !input.masjid_name_en?.trim()) {
      return { success: false, error: 'Target city/location and Masjid name are required.' };
    }

    const nowIso = new Date().toISOString();
    const presidentLabel = (actorName || '').trim() || 'Qari Muhammad Huzaifa Nawabi (President)';
    const existing = demoMosqueJamaatSchedules.find(
      j => j.id === input.id || (j.location_id === input.location_id?.trim() && !input.id)
    );
    const savedId = existing?.id || input.id || generateSecureUUID();

    const record: MosqueJamaatSchedule = {
      id: savedId,
      location_id: input.location_id.trim(),
      masjid_name_en: input.masjid_name_en.trim(),
      masjid_name_hi: (input.masjid_name_hi || input.masjid_name_en).trim(),
      masjid_name_ur: (input.masjid_name_ur || input.masjid_name_en).trim(),
      fajr_jamaat: (input.fajr_jamaat || '').trim(),
      dhuhr_jamaat: (input.dhuhr_jamaat || '').trim(),
      asr_jamaat: (input.asr_jamaat || '').trim(),
      maghrib_jamaat: (input.maghrib_jamaat || '').trim(),
      isha_jamaat: (input.isha_jamaat || '').trim(),
      jumuah_bayan_time: (input.jumuah_bayan_time || '').trim(),
      jumuah_khutbah_time: (input.jumuah_khutbah_time || '01:15 PM').trim(),
      jumuah_jamaat_time: (input.jumuah_jamaat_time || '01:45 PM').trim(),
      effective_from: (input.effective_from || getKolkataCurrentDate()).trim(),
      notes_en: (input.notes_en || '').trim(),
      notes_hi: (input.notes_hi || input.notes_en || '').trim(),
      notes_ur: (input.notes_ur || input.notes_en || '').trim(),
      is_active: input.is_active ?? true,
      updated_by: presidentLabel,
      updated_at: nowIso,
      cloud_synced: !!auth.isLiveSession
    };

    if (auth.isLiveSession && isSupabaseConfigured() && supabase) {
      const { cloud_synced: _ignore, ...dbRow } = record;
      const { error } = await supabase.from('mosque_jamaat_schedules').upsert(dbRow, { onConflict: 'id' });
      if (error && !isMissingTableOrRpcError(error)) {
        return { success: false, error: `Cloud mosque Jama'at save failed: ${error.message}` };
      }
    }

    if (existing) {
      demoMosqueJamaatSchedules = demoMosqueJamaatSchedules.map(j => (j.id === savedId ? record : j));
    } else {
      demoMosqueJamaatSchedules = [record, ...demoMosqueJamaatSchedules];
    }

    demoStaffAuditLogs.unshift({
      id: generateSecureUUID(),
      action: 'mosque_jamaat_update',
      target_id: savedId,
      target_name: record.masjid_name_en,
      target_role: 'mosque_jamaat_schedule',
      actor_id: auth.userId,
      actor_name: presidentLabel,
      actor_role: 'president',
      details: `Saved separate Mosque Jama'at schedule for ${record.masjid_name_en} (effective ${record.effective_from}).`,
      timestamp: nowIso,
      cloud_synced: !!auth.isLiveSession
    });
    persistPrayerStores();
    persistStaffGovernanceStores(false);
    return { success: true, schedule: { ...record } };
  },

  async deleteMosqueJamaatSchedule(
    id: string,
    actorRole: string,
    actorName: string,
    actorContext?: FinanceActorContext
  ): Promise<{ success: boolean; error?: string }> {
    const auth = await authorizeAcademicOrAdminAction({
      actorRole,
      allowedRoles: ['president'],
      actorContext,
      actionLabel: 'remove mosque Jama’at schedules'
    });
    if (!auth.authorized) {
      return { success: false, error: auth.error || '42501 Access Denied: Only the President may remove Jama’at schedules.' };
    }
    if (id === 'jamaat-jamia-campus') {
      return { success: false, error: 'Primary Jamia Campus Masjid schedule cannot be deleted (edit instead).' };
    }
    const existing = demoMosqueJamaatSchedules.find(j => j.id === id);
    if (!existing) {
      return { success: false, error: 'Mosque Jama’at schedule not found.' };
    }

    if (auth.isLiveSession && isSupabaseConfigured() && supabase) {
      const { error } = await supabase.from('mosque_jamaat_schedules').delete().eq('id', id);
      if (error && !isMissingTableOrRpcError(error)) {
        return { success: false, error: `Cloud delete failed: ${error.message}` };
      }
    }

    demoMosqueJamaatSchedules = demoMosqueJamaatSchedules.filter(j => j.id !== id);
    const nowIso = new Date().toISOString();
    const presidentLabel = (actorName || '').trim() || 'Qari Muhammad Huzaifa Nawabi (President)';
    demoStaffAuditLogs.unshift({
      id: generateSecureUUID(),
      action: 'mosque_jamaat_update',
      target_id: id,
      target_name: existing.masjid_name_en,
      target_role: 'mosque_jamaat_schedule',
      actor_id: auth.userId,
      actor_name: presidentLabel,
      actor_role: 'president',
      details: `Removed Mosque Jama'at schedule "${existing.masjid_name_en}".`,
      timestamp: nowIso,
      cloud_synced: !!auth.isLiveSession
    });
    persistPrayerStores();
    persistStaffGovernanceStores(false);
    return { success: true };
  },

  // ====================================================================
  // PRESIDENT-CONTROLLED NAZIM PERMISSIONS & COMPLETE STAFF GOVERNANCE
  // ====================================================================

  async getNazimPermissions(options?: CloudReadOptions): Promise<NazimPermissionConfig> {
    if (!isDemoPreviewSession() && isSupabaseConfigured() && supabase) {
      try {
        const { data, error } = await supabase.from('nazim_permissions').select('*').limit(1).maybeSingle();
        if (error) {
          if (isMissingTableOrRpcError(error)) {
            // Table not deployed on live yet: use default permissions, not a read failure
            (globalThis as any).__jhNazimPermsMissing = true;
            return { ...demoNazimPermissions };
          }
          handleCloudReadError('getNazimPermissions', error, options);
          return { ...demoNazimPermissions };
        }
        if (data) {
          demoNazimPermissions = { ...DEFAULT_NAZIM_PERMISSIONS, ...data, cloud_synced: true };
          return { ...demoNazimPermissions };
        }
      } catch (err: any) {
        if (err instanceof Error && err.message.startsWith('getNazimPermissions cloud read failed:')) throw err;
        handleCloudReadError('getNazimPermissions', err, options);
        return { ...demoNazimPermissions };
      }
    }
    return { ...demoNazimPermissions };
  },

  async updateNazimPermissions(
    updates: Partial<NazimPermissionConfig>,
    actorRole: string,
    actorName: string,
    actorContext?: FinanceActorContext
  ): Promise<{ success: boolean; permissions?: NazimPermissionConfig; error?: string }> {
    const auth = await authorizeAcademicOrAdminAction({
      actorRole,
      allowedRoles: ['president'],
      actorContext,
      actionLabel: 'grant or revoke Nazim-e-Taleemaat academic permissions'
    });
    if (!auth.authorized) {
      return {
        success: false,
        error: auth.error || '42501 Access Denied: Only the President may configure Nazim-e-Taleemaat permissions.'
      };
    }

    const nowIso = new Date().toISOString();
    const presidentLabel = (actorName || '').trim() || 'Qari Muhammad Huzaifa Nawabi (President)';
    const next: NazimPermissionConfig = {
      ...demoNazimPermissions,
      ...updates,
      id: demoNazimPermissions.id || 'nazim-perms-default',
      updated_by: presidentLabel,
      updated_at: nowIso,
      cloud_synced: !!auth.isLiveSession
    };

    if (auth.isLiveSession && isSupabaseConfigured() && supabase) {
      const { cloud_synced: _ignore, ...dbRow } = next;
      const { error } = await supabase.from('nazim_permissions').upsert(dbRow, { onConflict: 'id' });
      if (error && !isMissingTableOrRpcError(error)) {
        return { success: false, error: `Cloud Nazim permission save failed: ${error.message}` };
      }
    }

    demoNazimPermissions = next;
    demoStaffAuditLogs.unshift({
      id: generateSecureUUID(),
      action: 'nazim_permission_update',
      target_id: 'nazim_e_taleemaat',
      target_name: 'Nazim-e-Taleemaat Role Permissions',
      target_role: 'nazim_e_taleemaat',
      actor_id: auth.userId,
      actor_name: presidentLabel,
      actor_role: 'president',
      details: `Updated Nazim permissions: logs=${next.can_view_teacher_logs}, admissions=${next.can_review_admissions_academic}, classes=${next.can_view_classes_roster}, curriculum=${next.can_manage_curriculum_oversight}, prayer_announcements=${next.can_manage_prayer_announcements}.`,
      timestamp: nowIso,
      cloud_synced: !!auth.isLiveSession
    });
    persistStaffGovernanceStores();
    return { success: true, permissions: { ...next } };
  },

  async getStaffDirectory(actorRole: string, options?: CloudReadOptions): Promise<{
    authorized: boolean;
    teachers: Teacher[];
    nazimStaff: NazimStaffMember[];
    error?: string;
  }> {
    const auth = await authorizeAcademicOrAdminAction({
      actorRole,
      allowedRoles: ['president'],
      actionLabel: 'inspect institutional staff directory and account governance'
    });
    if (!auth.authorized) {
      return { authorized: false, teachers: [], nazimStaff: [], error: auth.error };
    }
    if (isDemoPreviewSession() || !isSupabaseConfigured() || !supabase) {
      return {
        authorized: true,
        teachers: demoTeachers.map(t => ({ ...t })),
        nazimStaff: demoNazimStaff.map(n => ({ ...n }))
      };
    }
    try {
      // Live schema safe columns: teachers has employee_code (not employee_id), no is_active/account_status
      const [teachersRes, nazimRes] = await Promise.all([
        supabase
          .from('teachers')
          .select('id, profile_id, employee_code, name, name_urdu, qualification, qualification_urdu, specialization, is_online_teacher, is_offline_teacher, is_alima_teacher, avatar_url, created_at, updated_at'),
        supabase
          .from('profiles')
          .select('id, full_name, role, phone, is_active, created_at, updated_at')
      ]);
      if (teachersRes.error) {
        handleCloudReadError('getStaffDirectory', teachersRes.error, options);
        return { authorized: true, teachers: [], nazimStaff: [] };
      }
      if (nazimRes.error) {
        handleCloudReadError('getStaffDirectory', nazimRes.error, options);
        return { authorized: true, teachers: [], nazimStaff: [] };
      }
      const teachers: Teacher[] = (teachersRes.data || []).map((row: any) => ({
        id: row.id,
        profile_id: row.profile_id || '',
        employee_id: row.employee_code || '',
        name: row.name || 'Teacher',
        name_hi: row.name || '',
        name_ur: row.name_urdu || row.name || '',
        qualification: row.qualification || '',
        qualification_ur: row.qualification_urdu || row.qualification || '',
        specialization: row.specialization || '',
        specialization_ur: row.specialization || '',
        is_alima_teacher: Boolean(row.is_alima_teacher),
        is_active: true,
        account_status: 'active',
        teaching_mode: row.is_online_teacher && row.is_offline_teacher ? 'both' : row.is_online_teacher ? 'online' : row.is_offline_teacher ? 'offline' : undefined,
        email: '',
        phone: '',
        avatar_url: row.avatar_url || undefined
      } as Teacher));
      // Live app_role enum has no 'nazim_e_taleemaat' value, so filter in code
      // instead of sending an invalid enum literal to the database.
      const nazimRows = (nazimRes.data || []).filter((row: any) => {
        const role = String(row.role || '').toLowerCase();
        return role === 'nazim_e_taleemaat' || role === 'nazim';
      });
      const nazimStaff: NazimStaffMember[] = nazimRows.map((row: any) => ({
        id: row.id,
        profile_id: row.id,
        employee_id: '',
        name: row.full_name || 'Nazim-e-Taleemaat',
        name_hi: row.full_name || '',
        name_ur: row.full_name ||'',
        email: '',
        phone: row.phone || '',
        specialization: 'Nazim-e-Taleemaat (Academic Dean)',
        specialization_ur: 'ناظمِ تعلیمات',
        staff_role: 'nazim_e_taleemaat',
        is_active: row.is_active !== false,
        account_status: row.is_active === false ? 'suspended' : 'active',
        appointed_by: 'President',
        appointed_at: row.created_at || ''
      }));
      return { authorized: true, teachers, nazimStaff };
    } catch (err: any) {
      if (err instanceof Error && err.message.startsWith('getStaffDirectory cloud read failed:')) throw err;
      handleCloudReadError('getStaffDirectory', err, options);
      return { authorized: true, teachers: [], nazimStaff: [] };
    }
  },

  async appointStaffMember(
    input: {
      name: string;
      name_ur?: string;
      name_hi?: string;
      staff_role: 'teacher' | 'nazim_e_taleemaat';
      specialization: string;
      specialization_ur?: string;
      qualification?: string;
      teaching_mode?: 'online' | 'offline' | 'both';
      is_alima_teacher?: boolean;
      email?: string;
      phone?: string;
      assigned_class_ids?: string[];
      notes?: string;
    },
    actorRole: string,
    actorName: string,
    actorContext?: FinanceActorContext
  ): Promise<{ success: boolean; staffId?: string; error?: string }> {
    const auth = await authorizeAcademicOrAdminAction({
      actorRole,
      allowedRoles: ['president'],
      actorContext,
      actionLabel: 'appoint new Teachers or Nazim-e-Taleemaat staff'
    });
    if (!auth.authorized) {
      return { success: false, error: auth.error || '42501 Access Denied: Only the President may appoint staff.' };
    }

    if (input.staff_role !== 'teacher' && input.staff_role !== 'nazim_e_taleemaat') {
      return {
        success: false,
        error: 'Security Rule: President staff appointment supports Teacher or Nazim-e-Taleemaat only. President roles are protected.'
      };
    }

    if (!input.name?.trim() || !input.specialization?.trim()) {
      return { success: false, error: 'Full name and specialization/designation are required.' };
    }

    const nowIso = new Date().toISOString();
    const presidentLabel = (actorName || '').trim() || 'Qari Muhammad Huzaifa Nawabi (President)';

    if (input.staff_role === 'nazim_e_taleemaat') {
      const id = `nazim-${Date.now().toString().slice(-5)}`;
      const empId = `NZM-${Math.floor(100 + Math.random() * 899)}`;
      const entry: NazimStaffMember = {
        id,
        profile_id: `prf-${id}`,
        employee_id: empId,
        name: input.name.trim(),
        name_hi: input.name_hi?.trim() || input.name.trim(),
        name_ur: input.name_ur?.trim() || input.name.trim(),
        email: input.email?.trim() || '',
        phone: input.phone?.trim() || '',
        specialization: input.specialization.trim(),
        specialization_ur: input.specialization_ur?.trim() || input.specialization.trim(),
        staff_role: 'nazim_e_taleemaat',
        is_active: true,
        account_status: 'active',
        appointed_by: presidentLabel,
        appointed_at: nowIso,
        status_notes: input.notes?.trim() || 'Formally appointed as Nazim-e-Taleemaat by the President.'
      };
      demoNazimStaff = [entry, ...demoNazimStaff];
      demoStaffAuditLogs.unshift({
        id: generateSecureUUID(),
        action: 'appoint_staff',
        target_id: id,
        target_name: entry.name,
        target_role: 'nazim_e_taleemaat',
        actor_id: auth.userId,
        actor_name: presidentLabel,
        actor_role: 'president',
        details: `Appointed Nazim-e-Taleemaat "${entry.name}" (${empId}).`,
        timestamp: nowIso,
        cloud_synced: !!auth.isLiveSession
      });
      persistStaffGovernanceStores();
      return { success: true, staffId: id };
    }

    const teacherId = `tch-${Date.now().toString().slice(-5)}`;
    const empId = `EMP-${Math.floor(100 + Math.random() * 899)}`;
    const assignedIds = Array.isArray(input.assigned_class_ids) ? input.assigned_class_ids : [];
    const assignedNames = demoClasses.filter(c => assignedIds.includes(c.id)).map(c => c.name);

    const newTeacher: Teacher = {
      id: teacherId,
      profile_id: `prf-${teacherId}`,
      employee_id: empId,
      name: input.name.trim(),
      name_hi: input.name_hi?.trim() || input.name.trim(),
      name_ur: input.name_ur?.trim() || input.name.trim(),
      specialization: input.specialization.trim(),
      specialization_ur: input.specialization_ur?.trim() || input.specialization.trim(),
      qualification: input.qualification?.trim() || 'Alim / Fazil',
      qualification_ur: input.qualification?.trim() || 'عالم / فاضل',
      email: input.email?.trim() || '',
      phone: input.phone?.trim() || '',
      teaching_mode: input.teaching_mode || 'both',
      is_alima_teacher: !!input.is_alima_teacher,
      is_active: true,
      employment_status: 'active',
      account_status: 'active',
      staff_role: 'teacher',
      assigned_class_ids: assignedIds,
      assigned_classes_names: assignedNames,
      appointed_by: presidentLabel,
      appointed_at: nowIso,
      status_notes: input.notes?.trim() || 'Formally appointed by President of JAMIA HASSAN BIN SABIT.'
    };

    demoTeachers = [newTeacher, ...demoTeachers];
    if (assignedIds.length > 0) {
      demoClasses = demoClasses.map(c =>
        assignedIds.includes(c.id)
          ? { ...c, teacher_id: teacherId, teacher_name: newTeacher.name, teacher_name_ur: newTeacher.name_ur }
          : c
      );
      persistClasses();
    }

    if (auth.isLiveSession && isSupabaseConfigured() && supabase) {
      await supabase.from('teachers').insert([
        {
          id: teacherId,
          profile_id: newTeacher.profile_id,
          employee_code: empId,
          name: newTeacher.name,
          name_urdu: newTeacher.name_ur,
          qualification: newTeacher.qualification,
          qualification_urdu: newTeacher.qualification_ur,
          specialization: newTeacher.specialization,
          is_online_teacher: newTeacher.teaching_mode !== 'offline',
          is_offline_teacher: newTeacher.teaching_mode !== 'online',
          is_alima_teacher: newTeacher.is_alima_teacher
        }
      ]);
    }

    demoStaffAuditLogs.unshift({
      id: generateSecureUUID(),
      action: 'appoint_staff',
      target_id: teacherId,
      target_name: newTeacher.name || teacherId,
      target_role: 'teacher',
      actor_id: auth.userId,
      actor_name: presidentLabel,
      actor_role: 'president',
      details: `Appointed Teacher "${newTeacher.name}" (${empId}) — Classes assigned: ${assignedIds.length}.`,
      timestamp: nowIso,
      cloud_synced: !!auth.isLiveSession
    });
    persistStaffGovernanceStores();
    return { success: true, staffId: teacherId };
  },

  async updateStaffAccountStatus(
    staffId: string,
    nextStatus: StaffAccountStatus,
    reason: string,
    actorRole: string,
    actorName: string,
    actorContext?: FinanceActorContext
  ): Promise<{ success: boolean; error?: string }> {
    const auth = await authorizeAcademicOrAdminAction({
      actorRole,
      allowedRoles: ['president'],
      actorContext,
      actionLabel: 'activate, suspend, or deactivate staff accounts'
    });
    if (!auth.authorized) {
      return { success: false, error: auth.error || '42501 Access Denied: Only the President may change staff account status.' };
    }

    // Strictly protect President accounts from suspension, demotion, or deactivation
    const lowerId = (staffId || '').trim().toLowerCase();
    if (lowerId.includes('president') || lowerId === 'usr-president-01') {
      return {
        success: false,
        error: 'Security Protection: President accounts cannot be suspended, deactivated, or demoted.'
      };
    }

    if ((nextStatus === 'suspended' || nextStatus === 'deactivated') && (!reason || reason.trim().length < 4)) {
      return {
        success: false,
        error: 'An audit reason (minimum 4 characters) is mandatory when suspending or deactivating a staff account.'
      };
    }

    const nowIso = new Date().toISOString();
    const presidentLabel = (actorName || '').trim() || 'Qari Muhammad Huzaifa Nawabi (President)';
    const auditAction: StaffAuditAction =
      nextStatus === 'active'
        ? 'activate_account'
        : nextStatus === 'suspended'
          ? 'suspend_account'
          : 'deactivate_account';

    const tIdx = demoTeachers.findIndex(t => t.id === staffId || t.profile_id === staffId);
    if (tIdx !== -1) {
      const target = demoTeachers[tIdx];
      demoTeachers[tIdx] = {
        ...target,
        is_active: nextStatus === 'active',
        account_status: nextStatus,
        employment_status: nextStatus === 'active' ? 'active' : nextStatus === 'suspended' ? 'suspended' : 'dismissed',
        suspended_at: nextStatus === 'suspended' ? nowIso : undefined,
        deactivated_at: nextStatus === 'deactivated' ? nowIso : undefined,
        deactivation_reason: nextStatus === 'active' ? undefined : reason.trim(),
        status_notes: `Account ${nextStatus} by President: ${reason.trim() || 'Reactivated'}`
      };

      if (auth.isLiveSession && isSupabaseConfigured() && supabase) {
        await supabase
          .from('teachers')
          .update({
            is_active: nextStatus === 'active',
            account_status: nextStatus
          })
          .eq('id', target.id);
      }

      demoStaffAuditLogs.unshift({
        id: generateSecureUUID(),
        action: auditAction,
        target_id: target.id,
        target_name: target.name || target.id,
        target_role: 'teacher',
        actor_id: auth.userId,
        actor_name: presidentLabel,
        actor_role: 'president',
        reason: reason.trim(),
        details: `Teacher "${target.name}" status changed to ${nextStatus.toUpperCase()}.`,
        timestamp: nowIso,
        cloud_synced: !!auth.isLiveSession
      });
      persistStaffGovernanceStores();
      return { success: true };
    }

    const nIdx = demoNazimStaff.findIndex(n => n.id === staffId || n.profile_id === staffId);
    if (nIdx !== -1) {
      const target = demoNazimStaff[nIdx];
      demoNazimStaff[nIdx] = {
        ...target,
        is_active: nextStatus === 'active',
        account_status: nextStatus,
        suspended_at: nextStatus === 'suspended' ? nowIso : undefined,
        deactivated_at: nextStatus === 'deactivated' ? nowIso : undefined,
        deactivation_reason: nextStatus === 'active' ? undefined : reason.trim(),
        status_notes: `Account ${nextStatus} by President: ${reason.trim() || 'Reactivated'}`
      };

      demoStaffAuditLogs.unshift({
        id: generateSecureUUID(),
        action: auditAction,
        target_id: target.id,
        target_name: target.name,
        target_role: 'nazim_e_taleemaat',
        actor_id: auth.userId,
        actor_name: presidentLabel,
        actor_role: 'president',
        reason: reason.trim(),
        details: `Nazim-e-Taleemaat "${target.name}" status changed to ${nextStatus.toUpperCase()}.`,
        timestamp: nowIso,
        cloud_synced: !!auth.isLiveSession
      });
      persistStaffGovernanceStores();
      return { success: true };
    }

    return { success: false, error: 'Staff record not found.' };
  },

  async assignClassesToTeacher(
    teacherId: string,
    classIds: string[],
    actorRole: string,
    actorName: string,
    actorContext?: FinanceActorContext
  ): Promise<{ success: boolean; error?: string }> {
    const auth = await authorizeAcademicOrAdminAction({
      actorRole,
      allowedRoles: ['president'],
      actorContext,
      actionLabel: 'assign teaching classes to faculty members'
    });
    if (!auth.authorized) {
      return { success: false, error: auth.error || '42501 Access Denied: Only the President may assign classes to teachers.' };
    }

    const tIdx = demoTeachers.findIndex(t => t.id === teacherId);
    if (tIdx === -1) {
      return { success: false, error: 'Teacher record not found.' };
    }

    const target = demoTeachers[tIdx];
    const selectedSet = new Set(classIds);
    const assignedNames = demoClasses.filter(c => selectedSet.has(c.id)).map(c => c.name);

    demoTeachers[tIdx] = {
      ...target,
      assigned_class_ids: [...classIds],
      assigned_classes_names: assignedNames
    };

    demoClasses = demoClasses.map(c => {
      if (selectedSet.has(c.id)) {
        return {
          ...c,
          teacher_id: target.id,
          teacher_name: target.name || c.teacher_name,
          teacher_name_ur: target.name_ur || c.teacher_name_ur
        };
      }
      return c;
    });
    persistClasses();

    const nowIso = new Date().toISOString();
    const presidentLabel = (actorName || '').trim() || 'Qari Muhammad Huzaifa Nawabi (President)';
    demoStaffAuditLogs.unshift({
      id: generateSecureUUID(),
      action: 'assign_classes',
      target_id: target.id,
      target_name: target.name || target.id,
      target_role: 'teacher',
      actor_id: auth.userId,
      actor_name: presidentLabel,
      actor_role: 'president',
      details: `Assigned ${classIds.length} class batch(es) to "${target.name}": ${assignedNames.join(', ') || 'None'}.`,
      timestamp: nowIso,
      cloud_synced: !!auth.isLiveSession
    });
    persistStaffGovernanceStores();
    return { success: true };
  },

  /**
   * Authorized Permanent Staff Account Deletion:
   * - Strictly President-only.
   * - Strictly protects President accounts.
   * - Enforces Deactivation-Before-Deletion workflow.
   * - Requires explicit confirmation phrase ('PERMANENTLY DELETE') and audit reason.
   * - Writes immutable entry into staff_audit_logs before deleting staff directory record.
   */
  async initiatePermanentStaffDeletion(
    staffId: string,
    confirmationPhrase: string,
    reason: string,
    actorRole: string,
    actorName: string,
    actorContext?: FinanceActorContext
  ): Promise<{ success: boolean; authRemovalNote?: string; error?: string }> {
    const auth = await authorizeAcademicOrAdminAction({
      actorRole,
      allowedRoles: ['president'],
      actorContext,
      actionLabel: 'permanently delete deactivated staff accounts'
    });
    if (!auth.authorized) {
      return {
        success: false,
        error: auth.error || '42501 Access Denied: Only the President may initiate permanent staff account deletion.'
      };
    }

    const lowerId = (staffId || '').trim().toLowerCase();
    if (lowerId.includes('president') || lowerId === 'usr-president-01') {
      return {
        success: false,
        error: 'Security Protection: President accounts cannot be permanently deleted or demoted.'
      };
    }

    if (confirmationPhrase.trim().toUpperCase() !== 'PERMANENTLY DELETE') {
      return {
        success: false,
        error: 'Confirmation phrase mismatch: Type "PERMANENTLY DELETE" exactly to proceed.'
      };
    }

    if (!reason || reason.trim().length < 5) {
      return {
        success: false,
        error: 'An immutable audit reason (minimum 5 characters) is mandatory for permanent account deletion.'
      };
    }

    const teacherTarget = demoTeachers.find(t => t.id === staffId || t.profile_id === staffId);
    const nazimTarget = !teacherTarget ? demoNazimStaff.find(n => n.id === staffId || n.profile_id === staffId) : undefined;
    const target = teacherTarget || nazimTarget;

    if (!target) {
      return { success: false, error: 'Target staff account record not found.' };
    }

    const currentAccountStatus = target.account_status || (target.is_active ? 'active' : 'suspended');
    if (currentAccountStatus !== 'deactivated' || target.is_active !== false) {
      return {
        success: false,
        error:
          'Deactivation-before-deletion policy: Staff account must be set to DEACTIVATED first before permanent deletion can be executed.'
      };
    }

    const nowIso = new Date().toISOString();
    const presidentLabel = (actorName || '').trim() || 'Qari Muhammad Huzaifa Nawabi (President)';

    // Write immutable audit record BEFORE deletion
    const auditRecord: StaffAuditLog = {
      id: generateSecureUUID(),
      action: 'permanent_delete_account',
      target_id: target.id,
      target_name: target.name || target.id,
      target_role: teacherTarget ? 'teacher' : 'nazim_e_taleemaat',
      actor_id: auth.userId,
      actor_name: presidentLabel,
      actor_role: 'president',
      reason: reason.trim(),
      details: `Authorized permanent deletion executed for previously deactivated ${teacherTarget ? 'Teacher' : 'Nazim-e-Taleemaat'} "${target.name}" (${target.employee_id}).`,
      timestamp: nowIso,
      cloud_synced: !!auth.isLiveSession
    };

    if (auth.isLiveSession && isSupabaseConfigured() && supabase) {
      const { data: rpcRes, error: rpcErr } = await supabase.rpc('permanently_delete_deactivated_staff', {
        p_staff_id: target.id,
        p_reason: reason.trim()
      });
      if (rpcErr && !isMissingTableOrRpcError(rpcErr)) {
        return { success: false, error: `Database permanent deletion rejected: ${rpcErr.message}` };
      }
      if (rpcRes && rpcRes.success === false) {
        return { success: false, error: rpcRes.error || 'Database permanent deletion rejected.' };
      }
    }

    demoStaffAuditLogs.unshift(auditRecord);
    if (teacherTarget) {
      demoTeachers = demoTeachers.filter(t => t.id !== teacherTarget.id);
    } else if (nazimTarget) {
      demoNazimStaff = demoNazimStaff.filter(n => n.id !== nazimTarget.id);
    }
    persistStaffGovernanceStores();

    return {
      success: true,
      authRemovalNote:
        'Institutional directory & profile record removed with immutable audit entry. Note: Deleting underlying Supabase auth.users credentials requires invoking a server-side Edge Function using SUPABASE_SERVICE_ROLE_KEY.'
    };
  },

  async getStaffAuditLogs(actorRole: string, options?: CloudReadOptions): Promise<{ authorized: boolean; logs: StaffAuditLog[]; error?: string }> {
    const auth = await authorizeAcademicOrAdminAction({
      actorRole,
      allowedRoles: ['president'],
      actionLabel: 'view staff and prayer governance audit logs'
    });
    if (!auth.authorized) {
      return { authorized: false, logs: [], error: auth.error };
    }
    if (isDemoPreviewSession() || !isSupabaseConfigured() || !supabase) {
      return {
        authorized: true,
        logs: demoStaffAuditLogs.map(l => ({ ...l }))
      };
    }
    try {
      const { data, error } = await supabase
        .from('staff_audit_logs')
        .select('*')
        .order('timestamp', { ascending: false });
      if (error) {
        if (isMissingTableOrRpcError(error)) {
          // Table is not deployed on live yet: show empty audit log, not a read failure
          (globalThis as any).__jhStaffAuditLogsMissing = true;
          return { authorized: true, logs: [] };
        }
        handleCloudReadError('getStaffAuditLogs', error, options);
        return { authorized: true, logs: [] };
      }
      return {
        authorized: true,
        logs: (data || []).map((row: any) => ({ ...row, cloud_synced: true })) as StaffAuditLog[]
      };
    } catch (err: any) {
      if (err instanceof Error && err.message.startsWith('getStaffAuditLogs cloud read failed:')) throw err;
      handleCloudReadError('getStaffAuditLogs', err, options);
      return { authorized: true, logs: [] };
    }
  }
};



