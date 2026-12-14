// Active institutional roles permitted for selection, navigation, and active dashboards
export type ActiveAppRole = 
  | 'president' 
  | 'nazim_e_taleemaat' 
  | 'teacher' 
  | 'student' 
  | 'alima' 
  | 'parent' 
  | 'accountant';

// Legacy roles preserved only for historical database records and restricted notice
export type LegacyAppRole = 'admin';

export type AppRole = ActiveAppRole | LegacyAppRole;

export interface UserProfile {
  id: string;
  email: string;
  full_name: string;
  role: AppRole;
  phone?: string;
  is_active: boolean;
  created_at: string;
  updated_at?: string;
}

export interface Teacher {
  id: string;
  profile_id: string;
  employee_id: string;
  name?: string;
  name_hi?: string;
  name_ur?: string;
  specialization: string;
  specialization_hi?: string;
  specialization_ur: string;
  is_alima_teacher: boolean;
  is_active: boolean;
  employment_status?: 'active' | 'suspended' | 'dismissed' | 'on_leave';
  account_status?: StaffAccountStatus;
  staff_role?: 'teacher' | 'nazim_e_taleemaat';
  suspended_at?: string;
  deactivated_at?: string;
  deactivation_reason?: string;
  deleted_at?: string;
  appointed_by?: string;
  appointed_at?: string;
  status_notes?: string;
  profile?: UserProfile;
  avatar_url?: string;
  phone?: string;
  email?: string;
  teaching_mode?: 'online' | 'offline' | 'both';
  assigned_course_ids?: string[];
  assigned_class_ids?: string[];
  assigned_classes_names?: string[];
  qualification?: string;
  qualification_ur?: string;
}

export interface Student {
  id: string;
  profile_id: string;
  student_registration_no: string;
  name?: string;
  name_hi?: string;
  name_ur?: string;
  father_name?: string;
  father_name_hi?: string;
  father_name_ur?: string;
  course_id: string;
  course_name?: string;
  current_level?: string;
  status: 'active' | 'graduated' | 'suspended' | 'withdrawn' | 'pending' | 'inactive';
  is_alima: boolean;
  enrollment_date: string;
  profile?: UserProfile;
  avatar_url?: string;
  assigned_class_id?: string;
  assigned_class_name?: string;
  assigned_teacher_name?: string;
  assigned_teacher_name_ur?: string;
  guardian_phone?: string;
  guardian_name?: string;
  guardian_relation?: string;
  city?: string;
}

export interface CourseLevel {
  id: string;
  course_id: string;
  level_number: number;
  level_name: string;
  level_name_ur: string;
  level_name_hi?: string;
  description?: string;
  description_ur?: string;
  description_hi?: string;
}

export interface Course {
  id: string;
  code: string;
  name: string;
  name_ur: string;
  name_hi?: string;
  description: string;
  description_ur: string;
  description_hi?: string;
  duration: string;
  duration_ur: string;
  duration_hi?: string;
  is_alima_only: boolean;
  total_levels: number;
  levels?: CourseLevel[];
  category: 'core' | 'girls' | 'quran' | 'specialized';
  learning_mode?: 'online' | 'offline' | 'both';
}

export type WeekdayName = 'Saturday' | 'Sunday' | 'Monday' | 'Tuesday' | 'Wednesday' | 'Thursday' | 'Friday';

export interface ClassHolidayException {
  date: string; // YYYY-MM-DD
  type: 'closure' | 'authorized_session';
  reason?: string;
  reason_ur?: string;
  authorized_by?: string;
}

export interface ClassItem {
  id: string;
  name: string;
  name_hi?: string;
  name_ur: string;
  course_id: string;
  teacher_id: string;
  teacher_name?: string;
  teacher_name_ur?: string;
  class_type: 'online' | 'offline' | 'hybrid';
  schedule_days: (WeekdayName | string)[];
  schedule_time: string;
  start_time?: string;
  end_time?: string;
  timezone?: string;
  meeting_link?: string;
  status: 'scheduled' | 'live' | 'completed' | 'cancelled';
  is_alima_only: boolean;
  room_number?: string;
  batch?: string;
  level_id?: string;
  description?: string;
  description_hi?: string;
  description_ur?: string;
  start_date?: string;
  end_date?: string;
  capacity?: number;
  is_active?: boolean;
  weekly_holidays?: (WeekdayName | string)[];
  date_exceptions?: ClassHolidayException[];
}

export interface ClassEnrollment {
  id: string;
  class_id: string;
  student_id: string;
  status: 'unknown' | 'active' | 'completed' | 'withdrawn' | 'pending_verification';
  enrolled_at: string;
  student_name?: string;
  student_name_ur?: string;
  student_reg?: string;
  father_name?: string;
  father_name_ur?: string;
  is_alima?: boolean;
  guardian_id?: string;
}

export interface AdmissionApplication {
  id: string;
  application_no?: string;
  applicant_name: string;
  father_name: string;
  email: string;
  phone: string;
  gender: 'male' | 'female';
  course_id: string;
  course_name?: string;
  requested_level?: string;
  previous_education?: string;
  status: 'pending' | 'under_review' | 'accepted' | 'rejected' | 'interview_scheduled';
  reviewed_by?: string;
  decision_notes?: string;
  applied_at: string;
}

export interface AttendanceRecord {
  id: string;
  class_id: string;
  student_id: string;
  student_name?: string;
  date: string;
  attendance_date?: string; // Real Supabase column name
  status: 'present' | 'absent' | 'late' | 'excused';
  notes?: string;
  remarks?: string; // Real Supabase column name
  recorded_by?: string;
  marked_by?: string; // Real Supabase column name
  mode?: 'online' | 'offline';
  is_corrected?: boolean;
  corrected_at?: string;
  corrected_by?: string;
  previous_status?: string;
  correction_reason?: string;
  created_at?: string;
  updated_at?: string;
}

export interface DbAttendanceRow {
  id: string;
  class_id: string;
  student_id: string;
  attendance_date: string;
  status: string;
  remarks: string | null;
  marked_by: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface StudentGuardian {
  id: string;
  student_id: string;
  student_name?: string;
  guardian_name: string;
  guardian_phone: string;
  guardian_email?: string;
  guardian_relation: string;
  is_verified: boolean;
  user_profile_id?: string;
  created_at: string;
}

export interface AttendanceNotification {
  id: string;
  attendance_id: string;
  class_id: string;
  class_name?: string;
  student_id: string;
  student_name: string;
  class_mode: 'online' | 'offline';
  session_date: string;
  status: 'present' | 'absent';
  recipient_phone?: string;
  recipient_email?: string;
  delivery_status: 'sent' | 'simulated' | 'no_verified_contact' | 'failed';
  message_body: string;
  sent_at: string;
  is_correction?: boolean;
  retry_count?: number;
}

export interface TeacherClassLog {
  id: string;
  class_id: string;
  class_name?: string;
  class_name_hi?: string;
  class_name_ur?: string;
  teacher_id: string;
  teacher_name?: string;
  teacher_name_hi?: string;
  teacher_name_ur?: string;
  date: string;
  topic_covered: string;
  duration_minutes: number;
  notes?: string;
  attendance_count?: number;
  cloud_synced?: boolean;
}

export interface FeeInvoice {
  id: string;
  student_id: string;
  student_name?: string;
  student_reg?: string;
  amount: number;
  due_date: string;
  status: 'paid' | 'unpaid' | 'waived' | 'overdue';
  month_year: string;
  invoice_no: string;
  cloud_synced?: boolean;
}

export interface ZakatFund {
  id: string;
  title: string;
  title_ur: string;
  title_hi?: string;
  category: 'talib_ilm' | 'kutub' | 'taam' | 'general';
  balance: number;
  target_amount: number;
  description: string;
  description_ur: string;
  description_hi?: string;
}

export interface ImdadApplication {
  id: string;
  applicant_name: string;
  cnic_or_id: string;
  phone: string;
  fund_type?: 'zakat' | 'imdad';
  category: 'student_scholarship' | 'monthly_ration' | 'medical_aid' | 'widow_support';
  requested_amount: number;
  approved_amount?: number;
  status: 'submitted' | 'verified' | 'approved' | 'disbursed' | 'rejected';
  family_members: number;
  notes?: string;
  supporting_doc_name?: string;
  supporting_doc_url?: string;
  supporting_doc_path?: string;
  registered_by?: string;
  registered_by_role?: string;
  verified_by?: string;
  verified_at?: string;
  president_decision_by?: string;
  president_decision_at?: string;
  president_decision_notes?: string;
  disbursed_by?: string;
  disbursed_at?: string;
  disbursement_mode?: 'bank_transfer' | 'upi_qr' | 'cash' | 'cheque';
  disbursement_reference?: string;
  disbursement_ledger_id?: string;
  applied_at: string;
  cloud_synced?: boolean;
}

export interface WeeklyProgram {
  id: string;
  title: string;
  title_hi?: string;
  title_ur: string;
  speaker: string;
  speaker_hi?: string;
  speaker_ur: string;
  day_time: string;
  day_time_hi?: string;
  day_time_ur: string;
  location: string;
  location_hi?: string;
  location_ur: string;
  mode: 'online' | 'offline' | 'hybrid';
  category: 'dars' | 'halaqah' | 'majlis' | 'conference' | 'quran_circle';
  status: 'upcoming' | 'ongoing' | 'recorded';
  audience: 'brothers' | 'sisters' | 'all';
  live_stream_url?: string;
  description: string;
  description_hi?: string;
  description_ur: string;
}

export interface MediaItem {
  id: string;
  title: string;
  title_hi?: string;
  title_ur: string;
  category: 'lecture' | 'photo' | 'conference' | 'recitation' | 'campus';
  media_type: 'video' | 'photo';
  url: string;
  thumbnail_url: string;
  date: string;
  speaker?: string;
  speaker_hi?: string;
  speaker_ur?: string;
  duration?: string;
  description: string;
  description_hi?: string;
  description_ur: string;
}

export type PaymentCategory =
  | 'zakat'
  | 'imdad'
  | 'fees'
  | 'donations'
  | 'educational_support';

export type QRPaymentAccountType = 'savings' | 'current' | 'trust' | 'waqf' | 'zakat_dedicated';

export interface QRPaymentConfig {
  id: string;
  type: PaymentCategory;
  title: string;
  title_ur: string;
  title_hi?: string;
  is_configured: boolean; // false = empty/unconfigured state; true = President entered verified details
  upi_id?: string;
  account_title?: string;
  account_number?: string;
  bank_name?: string;
  branch?: string;
  ifsc_or_iban?: string;
  account_type?: QRPaymentAccountType;
  qr_image_url?: string;
  qr_storage_path?: string;
  qr_storage_type?: 'cloud' | 'external_url' | 'local_preview' | 'auto_upi';
  is_active: boolean;
  bank_enabled?: boolean;
  upi_enabled?: boolean;
  instructions: string;
  instructions_ur: string;
  instructions_hi?: string;
  reference_prefix: string;
  provider_status?: string;
  last_updated?: string;
  last_updated_by?: string;
  cloud_synced?: boolean;
}

export interface PaymentAuditLog {
  id: string;
  payment_type: PaymentCategory | 'settings' | 'permissions' | 'policy' | 'daily_content';
  action:
    | 'create'
    | 'update'
    | 'activate'
    | 'deactivate'
    | 'clear'
    | 'verify_payment'
    | 'reject_payment'
    | 'ledger_entry'
    | 'permission_update'
    | 'reversal'
    | 'correction'
    | 'policy_update'
    | 'imdad_register'
    | 'imdad_verify'
    | 'imdad_approve'
    | 'imdad_reject'
    | 'imdad_disbursement'
    | 'content_update';
  changed_by: string;
  timestamp: string;
  details: string;
  cloud_synced?: boolean;
}

export interface PaymentRecord {
  id: string;
  payment_type: PaymentCategory;
  donor_or_student_name: string;
  contact_phone: string;
  email?: string;
  amount: number;
  transaction_id: string;
  reference_number: string;
  date: string;
  status: 'pending_verification' | 'verified' | 'rejected';
  payment_method?: 'qr_upi' | 'bank_transfer' | 'cash' | 'upi_manual';
  proof_image_url?: string;
  proof_storage_path?: string;
  proof_file_name?: string;
  fee_invoice_id?: string;
  student_reg_no?: string;
  student_id?: string;
  course_name?: string;
  notes?: string;
  receipt_number?: string;
  receipt_issued_at?: string;
  verified_by?: string;
  verified_at?: string;
  rejection_reason?: string;
  verification_notes?: string;
  submitted_at?: string;
  recorded_by_role?: string;
  is_verified_immutable?: boolean;
  is_reversed?: boolean;
  reversal_reason?: string;
  reversed_by?: string;
  reversed_at?: string;
  reversed_by_entry_id?: string;
  cloud_synced?: boolean;
}

export interface FinancialLedgerEntry {
  id: string;
  entry_type: 'income' | 'expense';
  category:
    | PaymentCategory
    | 'salaries'
    | 'utilities'
    | 'maintenance'
    | 'kitchen_ration'
    | 'scholarships'
    | 'books_printing'
    | 'other';
  title: string;
  title_hi?: string;
  title_ur?: string;
  amount: number;
  date: string;
  payment_mode: 'bank_transfer' | 'upi_qr' | 'cash' | 'cheque';
  reference_no?: string;
  linked_payment_id?: string;
  linked_imdad_id?: string;
  notes?: string;
  recorded_by: string;
  approved_by_president?: string;
  is_verified_immutable?: boolean;
  is_reversed?: boolean;
  reversed_by_entry_id?: string;
  reversal_of_entry_id?: string;
  reversal_reason?: string;
  reversed_by?: string;
  reversed_at?: string;
  created_at: string;
  cloud_synced?: boolean;
}

export interface AccountantPermissionConfig {
  id: string;
  can_view_submissions: boolean;
  can_verify_payments: boolean;
  can_reject_payments: boolean;
  can_manage_fees: boolean;
  can_generate_receipts: boolean;
  can_view_reports: boolean;
  can_view_income_expense: boolean;
  can_manage_payment_settings: boolean; // Default false — President exclusive by default
  can_register_imdad_applications: boolean; // Default true — intake & document verification
  can_record_approved_disbursements: boolean; // Default true — strictly post-President approval only
  can_manage_policies: boolean; // Default false — President governs Zakat/Imdad policies
  updated_by: string;
  updated_at: string;
  cloud_synced?: boolean;
}

export interface ZakatImdadPolicyConfig {
  id: string;
  require_president_final_approval: boolean;
  allow_accountant_application_registration: boolean;
  allow_accountant_disbursement_after_approval: boolean;
  require_supporting_document: boolean;
  max_single_disbursement_inr: number;
  strict_shariah_segregation: boolean;
  active_categories: Array<'student_scholarship' | 'monthly_ration' | 'medical_aid' | 'widow_support'>;
  zakat_eligibility_rules_en: string;
  zakat_eligibility_rules_hi: string;
  zakat_eligibility_rules_ur: string;
  imdad_eligibility_rules_en: string;
  imdad_eligibility_rules_hi: string;
  imdad_eligibility_rules_ur: string;
  updated_by: string;
  updated_at: string;
  cloud_synced?: boolean;
}

export type DailyIslamicContentStatus = 'draft' | 'scheduled' | 'published' | 'inactive';

export interface DailyIslamicContent {
  id: string;
  scheduled_date: string; // YYYY-MM-DD (Asia/Kolkata IST)
  status: DailyIslamicContentStatus;
  is_active: boolean;
  hadith_arabic: string;
  hadith_translation_en: string;
  hadith_translation_hi: string;
  hadith_translation_ur: string;
  hadith_source: string;
  reminder_title_en: string;
  reminder_title_hi: string;
  reminder_title_ur: string;
  reminder_body_en: string;
  reminder_body_hi: string;
  reminder_body_ur: string;
  quran_arabic: string;
  quran_translation_en: string;
  quran_translation_hi: string;
  quran_translation_ur: string;
  quran_reference: string;
  dua_arabic: string;
  dua_translation_en: string;
  dua_translation_hi: string;
  dua_translation_ur: string;
  dua_reference?: string;
  created_by: string;
  updated_by?: string;
  created_at: string;
  updated_at?: string;
  cloud_synced?: boolean;
}

export interface CourseSubject {
  id: string;
  course_id: string;
  level_id?: string; // Links to CourseLevel (e.g. alima-lvl-1, din-lvl-1)
  name: string;
  name_hi?: string;
  name_ur: string;
  code?: string;
  order_index: number;
  is_archived?: boolean;
}

export interface BookItem {
  id: string;
  title: string;
  title_hi?: string;
  title_ur: string;
  course_id: string;
  level_id?: string; // Optional: Year/Level/Darja
  subject_id: string; // Links to CourseSubject
  class_id?: string; // Optional: batch or class mapping
  author?: string;
  author_hi?: string;
  author_ur?: string;
  publisher?: string;
  edition?: string;
  language: 'Arabic' | 'Urdu' | 'English' | 'Bilingual';
  description?: string;
  description_hi?: string;
  description_ur?: string;
  notes?: string;
  file_name?: string;
  file_size_bytes?: number;
  file_url?: string; // Cloud public/signed URL or preview URL
  storage_path?: string; // Permanent object path in 'course-books' bucket (e.g. pdfs/...)
  cover_url?: string;
  storage_type: 'cloud' | 'local_preview' | 'external_link';
  is_published: boolean;
  order_index: number;
  created_at: string;
  updated_at?: string;
  created_by?: string;
}

export interface MadrasaHoliday {
  id: string;
  title: string;
  title_hi?: string;
  title_ur: string;
  hijri_date?: string;
  hijri_date_hi?: string;
  hijri_date_ur?: string;
  start_date: string; // YYYY-MM-DD
  end_date: string;   // YYYY-MM-DD
  category: 'islamic' | 'academic_break' | 'weekly_jumuah' | 'exam_period' | 'admissions_period';
  is_recurring_weekly?: boolean;
  recurring_day?: WeekdayName;
  applies_to: 'all' | 'online_only' | 'offline_only';
  status: 'upcoming' | 'active' | 'completed';
  announcement?: string;
  announcement_hi?: string;
  announcement_ur?: string;
  created_by?: string;
}

export interface ClassScheduleSlot {
  slot_id: string;
  time_range: string;
  time_range_ur: string;
  name: string;
  name_hi?: string;
  name_ur: string;
  is_prayer_time?: boolean;
}

export interface ZakatRateConfig {
  gold_rate_per_gram: number;
  silver_rate_per_gram: number;
  nisab_gold_grams: number;
  nisab_silver_grams: number;
  currency: 'INR';
  updated_at: string;
  updated_by?: string;
}

// ====================================================================
// PHASE 3.5: VIDEO LESSONS, DIGITAL BOARD & FREE TRIALS
// ====================================================================

export type LessonAccessType = 'free_in_full' | 'free_trial' | 'restricted';
export type LessonPublishStatus = 'draft' | 'published' | 'archived';
export type VideoStorageType = 'cloud' | 'external_authorized' | 'youtube' | 'vimeo' | 'direct_url' | 'local_storage';

export interface VideoLesson {
  id: string;
  lesson_number: number;
  order_index: number;
  title: string;
  title_hi?: string;
  title_ur: string;
  description: string;
  description_hi?: string;
  description_ur: string;
  course_id: string;
  level_id?: string; // Optional: Year/Level/Darja
  subject_id: string; // Links to CourseSubject
  class_id: string; // Strictly mapped to specific authorized class
  assigned_teacher_id: string;
  teacher_name?: string;
  teacher_name_hi?: string;
  teacher_name_ur?: string;
  video_url: string;
  storage_path?: string; // Permanent object path in private 'course-recordings' bucket
  video_type: 'direct_url' | 'youtube' | 'vimeo' | 'uploaded';
  storage_type: VideoStorageType;
  duration_minutes?: number;
  duration_formatted?: string;
  thumbnail_url?: string;
  related_book_ids?: string[]; // Referenced BookItem IDs
  related_notes_title?: string;
  related_notes_url?: string;
  publication_status: LessonPublishStatus;
  access_type: LessonAccessType;
  preview_duration_seconds?: number; // e.g. 600 (10 mins)
  is_public_free: boolean;
  president_approved_free?: boolean; // Fully Free option is under President control
  president_approved_at?: string;
  president_approved_by?: string;
  created_at: string;
  updated_at?: string;
  created_by?: string;
}

export type BoardToolType = 'pen' | 'eraser' | 'line' | 'arrow' | 'rectangle' | 'circle' | 'text';
export type BoardBackgroundType = 'slate' | 'green_chalkboard' | 'whiteboard' | 'lined_paper' | 'islamic_grid';

export interface BoardDrawElement {
  id: string;
  tool: BoardToolType;
  points?: { x: number; y: number }[];
  startX?: number;
  startY?: number;
  endX?: number;
  endY?: number;
  color: string;
  strokeWidth: number;
  text?: string;
  fontSize?: number;
  createdAt: number;
}

export interface DigitalBoardState {
  class_id: string;
  version: number;
  background: BoardBackgroundType;
  elements: BoardDrawElement[];
  last_updated_at: string;
  updated_by_user_id: string;
  updated_by_name: string;
  active_teacher_present: boolean;
  access_denied?: boolean;
  error?: string;
}

export interface FreeTrialConfig {
  id: string;
  course_id?: string; // 'all' or specific course ID
  lesson_id?: string;
  is_enabled: boolean;
  trial_duration_days: number;
  trial_type: 'full_lesson' | 'preview_timed' | 'full_course_access';
  preview_limit_minutes: number;
  terms_note: string;
  terms_note_ur: string;
  updated_by?: string;
  updated_at: string;
}

export interface StudentTrialClaim {
  id: string;
  student_id: string;
  student_email?: string;
  student_name: string;
  target_type: 'lesson' | 'course';
  target_id: string;
  target_title: string;
  target_title_ur?: string;
  claimed_at: string;
  expires_at: string;
  status: 'active' | 'expired' | 'converted_to_enrolled' | 'revoked';
}

export type AdPlacement = 
  | 'homepage_hero' 
  | 'top_banner' 
  | 'courses_section' 
  | 'classes_directory' 
  | 'notice_bar' 
  | 'all';

export type AdDisplayFrequency = 
  | 'continuous' 
  | 'once_per_session' 
  | 'daily' 
  | 'interval';

export type AdMediaType = 'image' | 'video' | 'banner';

export interface Advertisement {
  id: string;
  title: string;
  title_ur?: string;
  title_hi?: string;
  description: string;
  description_ur?: string;
  description_hi?: string;
  media_type?: AdMediaType;
  image_url: string;
  image_storage_path?: string;
  image_storage_type?: 'cloud' | 'external_url' | 'local_preview' | 'storage_error_fallback';
  image_format?: 'jpg' | 'jpeg' | 'png' | 'webp' | 'unknown';
  image_file_name?: string;
  video_url?: string;
  video_loop?: boolean; // Optional loop setting (defaults to true)
  video_storage_path?: string;
  video_storage_type?: 'cloud' | 'external_url' | 'local_preview' | 'storage_error_fallback';
  video_format?: 'mp4' | 'webm' | 'unknown';
  destination_link: string; // URL or internal tab link (e.g. 'admissions', 'courses', 'zakat', 'free_lessons')
  destination_type?: 'in_app' | 'external';
  cta_text?: string;
  cta_text_ur?: string;
  cta_text_hi?: string;
  placement: AdPlacement;
  start_date: string; // YYYY-MM-DD
  end_date: string;   // YYYY-MM-DD
  monthly_rotation_slot?: 1 | 2 | 3; // 1: 1st–10th, 2: 11th–20th, 3: 21st–End of month
  scheduled_days?: number[]; // Specific calendar days of the month (optional)
  scheduled_month?: number;  // 1-12, or 0 / undefined for all months
  scheduled_year?: number;   // e.g. 2026, 2027 or 0 / undefined for any year
  duration_seconds?: number; // e.g. 10 seconds if rotating
  display_frequency: AdDisplayFrequency;
  status: 'active' | 'upcoming' | 'paused' | 'expired' | 'scheduled';
  created_at: string;
  created_by_user_id?: string;
  updated_by_user_id?: string;
  created_by?: string;
  updated_at?: string;
  click_count?: number;
  impression_count?: number;
  cloud_synced?: boolean;
}

export interface AdConflict {
  ad1Id: string;
  ad1Title: string;
  ad2Id: string;
  ad2Title: string;
  placement: AdPlacement;
  overlapStart: string;
  overlapEnd: string;
}

// ====================================================================
// INDIA-WIDE PRAYER TIMETABLE & PRESIDENT-CONTROLLED STAFF GOVERNANCE
// ====================================================================

export type StaffAccountStatus = 'active' | 'suspended' | 'deactivated';

export type PrayerCalculationMethodKey =
  | 'DarulUloomDeobandIndia'
  | 'MuslimWorldLeague'
  | 'MoonsightingCommittee'
  | 'UmmAlQura'
  | 'Egyptian'
  | 'NorthAmerica';

export type PrayerTimetableSourceMode =
  | 'hybrid_verified_first'
  | 'calculated_estimate_only'
  | 'verified_calendar_only';

export type AsrJuristicMethod = 'Hanafi' | 'Shafi';

export interface PrayerLocation {
  id: string;
  state_ut: string;
  state_ut_hi: string;
  state_ut_ur: string;
  region_type: 'state' | 'union_territory';
  district: string;
  district_hi: string;
  district_ur: string;
  city: string;
  city_hi: string;
  city_ur: string;
  latitude: number;
  longitude: number;
  timezone: string; // Default 'Asia/Kolkata' across India
  is_institution_default?: boolean;
  is_active: boolean;
  created_by?: string;
  updated_at?: string;
  cloud_synced?: boolean;
}

export interface PrayerCalculationSettings {
  id: string;
  calculation_method: PrayerCalculationMethodKey;
  timetable_mode?: PrayerTimetableSourceMode;
  asr_method: AsrJuristicMethod;
  allow_asr_juristic_override?: boolean;
  high_latitude_rule?: 'MiddleOfTheNight' | 'SeventhOfTheNight' | 'TwilightAngle';
  sehri_imsak_offset_minutes: number; // Minutes before Fajr for Ramadan Sehri precaution
  iftar_offset_minutes: number; // Minutes after Maghrib for Iftar precaution
  adjustments: {
    fajr: number;
    sunrise: number;
    dhuhr: number;
    asr: number;
    maghrib: number;
    isha: number;
  };
  jumuah_khutbah_time: string; // e.g. '01:15 PM'
  jumuah_iqamah_time: string; // e.g. '01:45 PM'
  jumuah_location_note_en: string;
  jumuah_location_note_hi: string;
  jumuah_location_note_ur: string;
  updated_by: string;
  updated_at: string;
  cloud_synced?: boolean;
}

export interface VerifiedPrayerTimetableEntry {
  id: string;
  location_id: string;
  city: string;
  date_iso: string; // YYYY-MM-DD (Asia/Kolkata IST)
  fajr: string; // Shariah start time (e.g. '05:10 AM')
  sunrise: string;
  dhuhr: string;
  asr: string;
  maghrib: string;
  isha: string;
  sehri_ends?: string;
  iftar?: string;
  source_name: string; // e.g. 'Darul Uloom Deoband Printed Awqat Calendar'
  source_reference?: string; // Publication edition, year, page or authority reference
  verification_notes?: string;
  verified_by: string;
  verified_at: string;
  status: 'draft' | 'published';
  is_active: boolean;
  cloud_synced?: boolean;
}

export interface MosqueJamaatSchedule {
  id: string;
  location_id: string;
  masjid_name_en: string;
  masjid_name_hi: string;
  masjid_name_ur: string;
  fajr_jamaat: string;
  dhuhr_jamaat: string;
  asr_jamaat: string;
  maghrib_jamaat: string;
  isha_jamaat: string;
  jumuah_bayan_time?: string;
  jumuah_khutbah_time: string;
  jumuah_jamaat_time: string;
  effective_from: string; // YYYY-MM-DD
  notes_en?: string;
  notes_hi?: string;
  notes_ur?: string;
  is_active: boolean;
  updated_by: string;
  updated_at: string;
  cloud_synced?: boolean;
}

export type PrayerAnnouncementStatus = 'draft' | 'scheduled' | 'published' | 'inactive';

export interface PrayerAnnouncement {
  id: string;
  title_en: string;
  title_hi: string;
  title_ur: string;
  body_en: string;
  body_hi: string;
  body_ur: string;
  category: 'jumuah' | 'ramadan' | 'calculation_notice' | 'general';
  scheduled_date: string; // YYYY-MM-DD (Asia/Kolkata)
  status: PrayerAnnouncementStatus;
  is_active: boolean;
  location_id?: string | null;
  created_by: string;
  updated_by?: string;
  created_at: string;
  updated_at?: string;
  cloud_synced?: boolean;
}

export interface PrayerDayTimings {
  date_iso: string;
  weekday: string;
  is_friday: boolean;
  fajr: Date;
  sunrise: Date;
  dhuhr: Date;
  asr: Date;
  maghrib: Date;
  isha: Date;
  sehri_imsak: Date;
  sehri_ends_fajr: Date;
  iftar: Date;
  formatted: {
    fajr: string;
    sunrise: string;
    dhuhr: string;
    asr: string;
    maghrib: string;
    isha: string;
    sehri_imsak: string;
    sehri_ends_fajr: string;
    iftar: string;
  };
}

export interface NazimPermissionConfig {
  id: string;
  can_view_teacher_logs: boolean;
  can_review_admissions_academic: boolean;
  can_view_classes_roster: boolean;
  can_manage_curriculum_oversight: boolean;
  can_manage_prayer_announcements: boolean; // Limited announcement/Jumu'ah permission if President enables; default false
  can_access_restricted_alima?: boolean; // Strict Purdah boundary: always false/disabled unless President explicitly authorizes
  updated_by: string;
  updated_at: string;
  cloud_synced?: boolean;
}

export type StaffAuditAction =
  | 'appoint_staff'
  | 'remove_staff'
  | 'activate_account'
  | 'suspend_account'
  | 'deactivate_account'
  | 'permanent_delete_account'
  | 'assign_classes'
  | 'nazim_permission_update'
  | 'prayer_location_update'
  | 'prayer_settings_update'
  | 'prayer_content_update'
  | 'verified_prayer_calendar_update'
  | 'mosque_jamaat_update';

export interface StaffAuditLog {
  id: string;
  action: StaffAuditAction;
  target_id: string;
  target_name: string;
  target_role: string;
  actor_id?: string;
  actor_name: string;
  actor_role: string;
  reason?: string;
  details: string;
  timestamp: string;
  cloud_synced?: boolean;
}
