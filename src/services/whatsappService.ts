import { StudentGuardian, AttendanceNotification } from '../types';
import { INITIAL_GUARDIANS } from '../data/madrasaData';
import { supabaseDataService } from './supabaseDataService';

export interface WhatsAppMessagePayload {
  studentId: string;
  studentName: string;
  courseName: string;
  classMode: 'online' | 'offline';
  sessionDate: string;
  status: 'present' | 'absent';
  attendanceId?: string;
  classId?: string;
}

export interface PreparedWhatsAppMessage {
  studentName: string;
  courseName: string;
  classMode: 'online' | 'offline';
  sessionDate: string;
  status: 'present' | 'absent';
  guardianName: string;
  guardianPhone: string;
  isVerified: boolean;
  messageText: string;
  messageTextUr: string;
  whatsAppUrl: string | null;
  warning?: string;
}

/**
 * Normalizes phone numbers to international digits-only format suitable for wa.me URL
 * Example: "+91 00000 00000" -> "910000000000"
 */
export function formatPhoneForWhatsApp(phone: string): string {
  return phone.replace(/[^\d]/g, '');
}

/**
 * Prepares the official verified WhatsApp attendance notification message
 * strictly according to institutional standards
 */
export function prepareWhatsAppAttendanceMessage(
  payload: WhatsAppMessagePayload,
  guardiansList: StudentGuardian[] = INITIAL_GUARDIANS
): PreparedWhatsAppMessage {
  const { studentId, studentName, courseName, classMode, sessionDate, status } = payload;
  const modeUpper = classMode.toUpperCase();

  // Find linked guardian
  const guardian = guardiansList.find(g => g.student_id === studentId) || {
    id: `grd-fallback-${studentId}`,
    student_id: studentId,
    student_name: studentName,
    guardian_name: 'Walid / Guardian',
    guardian_phone: '',
    guardian_relation: 'Father',
    is_verified: false,
    created_at: new Date().toISOString()
  };

  // 1. Mandatory English institutional text (exact match to specifications)
  const messageText = status === 'present'
    ? `Assalamu Alaikum. JAMIA HASSAN BIN SABIT: Your child ${studentName} was marked PRESENT in ${courseName}, ${modeUpper} class on ${sessionDate}.`
    : `Assalamu Alaikum. JAMIA HASSAN BIN SABIT: Your child ${studentName} was marked ABSENT in ${courseName}, ${modeUpper} class on ${sessionDate}. Please contact the institution if you need clarification.`;

  // 2. Urdu institutional translation
  const messageTextUr = status === 'present'
    ? `السلام علیکم۔ جامعہ حسّان بن ثابتؓ: آپ کے زیرِ کفالت طالب علم ${studentName} کو آج بتاریخ ${sessionDate} کے ${courseName} (${classMode === 'online' ? 'آن لائن' : 'حضوری / کیمپس'}) کلاس میں باقاعدہ حاضر (PRESENT) درج کیا گیا ہے۔`
    : `السلام علیکم۔ جامعہ حسّان بن ثابتؓ: آپ کے زیرِ کفالت طالب علم ${studentName} کو آج بتاریخ ${sessionDate} کے ${courseName} (${classMode === 'online' ? 'آن لائن' : 'حضوری / کیمپس'}) کلاس میں غیر حاضر (ABSENT) درج کیا گیا ہے۔ برائے مہربانی معلومات یا وضاحت کیلئے جامعہ سے رابطہ فرمائیں۔`;

  let whatsAppUrl: string | null = null;
  let warning: string | undefined = undefined;

  if (!guardian.guardian_phone || !guardian.guardian_phone.trim()) {
    warning = 'No registered guardian phone number on file for this student.';
  } else if (!guardian.is_verified) {
    warning = 'Guardian contact number is not yet officially verified. Under institutional child-safety rules, automated messages must only be sent to verified guardians.';
  } else {
    const cleanPhone = formatPhoneForWhatsApp(guardian.guardian_phone);
    if (cleanPhone.length >= 10) {
      // Build prefilled WhatsApp URL: Teacher presses Send in WhatsApp
      whatsAppUrl = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(messageText)}`;
    } else {
      warning = 'Invalid guardian phone number format.';
    }
  }

  return {
    studentName,
    courseName,
    classMode,
    sessionDate,
    status,
    guardianName: guardian.guardian_name,
    guardianPhone: guardian.guardian_phone,
    isVerified: guardian.is_verified,
    messageText,
    messageTextUr,
    whatsAppUrl,
    warning
  };
}

/**
 * Records a dispatched WhatsApp attendance message into the audit log
 */
export async function logWhatsAppNotification(
  payload: WhatsAppMessagePayload,
  prepared: PreparedWhatsAppMessage
): Promise<void> {
  const newNotif: AttendanceNotification = {
    id: `notif-wa-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
    attendance_id: payload.attendanceId || `att-${Date.now()}`,
    class_id: payload.classId || 'class-attendance',
    class_name: payload.courseName,
    student_id: payload.studentId,
    student_name: payload.studentName,
    class_mode: payload.classMode,
    session_date: payload.sessionDate,
    status: payload.status,
    recipient_phone: prepared.guardianPhone,
    delivery_status: prepared.isVerified ? 'simulated' : 'no_verified_contact',
    message_body: prepared.messageText,
    sent_at: new Date().toISOString(),
    is_correction: false,
    retry_count: 0
  };

  await supabaseDataService.recordDispatchedNotification(newNotif);
}
