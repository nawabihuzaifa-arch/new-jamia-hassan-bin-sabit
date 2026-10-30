// ====================================================================
// JAMIYA HASSAN BIN SABIT (جامعہ حسّان بن ثابتؓ)
// Component: Attendance Sheet with Class-Teacher Gated WhatsApp Alerts
// ====================================================================

import React, { useState, useEffect } from 'react';
import { 
  CheckCircle2, 
  XCircle, 
  Clock, 
  Send, 
  AlertTriangle, 
  ShieldCheck, 
  Check, 
  AlertCircle 
} from 'lucide-react';
import { AttendanceStatus, ClassRoom } from '../../types/database';
import { AttendanceService, StudentAttendanceRow } from '../../services/attendance.service';
import { useAuth } from '../../contexts/AuthContext';
import { useLanguage } from '../../contexts/LanguageContext';

interface AttendanceSheetProps {
  selectedClass: ClassRoom;
}

export const AttendanceSheet: React.FC<AttendanceSheetProps> = ({ selectedClass }) => {
  const { user } = useAuth();
  const { direction } = useLanguage();
  const isRTL = direction === 'rtl';

  const [roster, setRoster] = useState<StudentAttendanceRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionMessage, setActionMessage] = useState<{ text: string; type: 'success' | 'error' | 'info' } | null>(null);
  const [sendingAlert, setSendingAlert] = useState<string | null>(null);

  // Check if current user is assigned class teacher or President
  const isAssigned = user ? AttendanceService.isTeacherAssignedToClass(user.role, user.id, selectedClass.id) : false;
  const isNazimTaleemaat = user?.role === 'nazim_taleemaat';

  const loadRoster = async () => {
    setLoading(true);
    const data = await AttendanceService.getClassRosterWithAttendance(selectedClass.id);
    setRoster(data);
    setLoading(false);
  };

  useEffect(() => {
    loadRoster();
  }, [selectedClass.id]);

  const handleStatusChange = async (studentId: string, status: AttendanceStatus) => {
    if (!user || !isAssigned) {
      setActionMessage({
        text: 'Unauthorized: Only the assigned class teacher can mark attendance.',
        type: 'error',
      });
      return;
    }

    try {
      await AttendanceService.markAttendance({
        class_id: selectedClass.id,
        student_id: studentId,
        teacher_id: user.id,
        teacher_role: user.role,
        attendance_date: new Date().toISOString().split('T')[0],
        status,
      });

      setActionMessage({
        text: 'حاضری کامیابی سے محفوظ کر لی گئی۔ (Attendance status updated)',
        type: 'success',
      });
      loadRoster();
    } catch (err: any) {
      setActionMessage({ text: err.message, type: 'error' });
    }
  };

  const handleSendWhatsApp = async (studentId: string, sessionType: 'arrival' | 'departure') => {
    if (!user) return;

    setSendingAlert(`${studentId}_${sessionType}`);
    setActionMessage(null);

    const result = await AttendanceService.sendWhatsAppAttendanceAlert({
      class_id: selectedClass.id,
      student_id: studentId,
      teacher_id: user.id,
      teacher_role: user.role,
      session_type: sessionType,
    });

    setSendingAlert(null);

    if (result.success) {
      setActionMessage({
        text: result.message || 'واٹس ایپ اطلاع کامیابی کے ساتھ ارسال کر دی گئی۔ (WhatsApp notification sent)',
        type: 'success',
      });
      loadRoster();
    } else {
      setActionMessage({
        text: result.error || 'اطلاع ارسال کرنے میں ناکامی۔ (Failed to send notification)',
        type: result.delivery_status === 'cancelled' ? 'info' : 'error',
      });
      loadRoster();
    }
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
      {/* Alert Banner */}
      {actionMessage && (
        <div
          className={`p-4 flex items-center justify-between text-sm ${
            actionMessage.type === 'success'
              ? 'bg-emerald-50 text-emerald-800 border-b border-emerald-200'
              : actionMessage.type === 'error'
              ? 'bg-red-50 text-red-800 border-b border-red-200'
              : 'bg-amber-50 text-amber-800 border-b border-amber-200'
          }`}
        >
          <div className="flex items-center gap-2">
            {actionMessage.type === 'success' && <CheckCircle2 className="w-5 h-5 text-emerald-600" />}
            {actionMessage.type === 'error' && <XCircle className="w-5 h-5 text-red-600" />}
            {actionMessage.type === 'info' && <AlertCircle className="w-5 h-5 text-amber-600" />}
            <span>{actionMessage.text}</span>
          </div>
          <button onClick={() => setActionMessage(null)} className="text-xs font-semibold hover:underline">
            بند کریں (Dismiss)
          </button>
        </div>
      )}

      {/* Role Permission Guidance Notice */}
      <div className="px-6 py-3 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2 text-slate-700">
          <ShieldCheck className="w-4 h-4 text-emerald-600" />
          <span>
            <strong>Class:</strong> {selectedClass.name_en} ({selectedClass.name_ur})
          </span>
          <span className="text-slate-400">|</span>
          <span>
            {selectedClass.is_online ? '🌐 Online Cohort' : `🏫 Room ${selectedClass.room_number}`}
          </span>
        </div>

        <div>
          {isAssigned ? (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 font-medium">
              <Check className="w-3.5 h-3.5" /> مجاز استاد (Assigned Faculty - WhatsApp Dispatch Authorized)
            </span>
          ) : isNazimTaleemaat ? (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-blue-100 text-blue-800 font-medium">
              <AlertTriangle className="w-3.5 h-3.5" /> ناظم تعلیمات (Read-Only Attendance Inspection)
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-red-100 text-red-800 font-medium">
              <XCircle className="w-3.5 h-3.5" /> غیر مجاز (Unassigned Faculty - Access Denied)
            </span>
          )}
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-100/75 text-slate-700 text-xs uppercase tracking-wider border-b border-slate-200">
            <tr>
              <th className="px-6 py-3">طالب علم (Student)</th>
              <th className="px-6 py-3">والد / سرپرست (Parent)</th>
              <th className="px-6 py-3 text-center">حاضری (Status)</th>
              <th className="px-6 py-3 text-center">آمد و رخصت (Arrival / Departure)</th>
              <th className="px-6 py-3 text-right">واٹس ایپ الرٹ (WhatsApp Alert)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {loading ? (
              <tr>
                <td colSpan={5} className="py-8 text-center text-slate-500">
                  لوڈ ہو رہا ہے... (Loading Class Roster...)
                </td>
              </tr>
            ) : roster.length === 0 ? (
              <tr>
                <td colSpan={5} className="py-8 text-center text-slate-500">
                  اس کلاس میں کوئی طالب علم درج نہیں ہے۔ (No students enrolled in this class.)
                </td>
              </tr>
            ) : (
              roster.map(({ student, parent, attendance, latest_notification }) => {
                const currentStatus = attendance?.status || 'present';
                const hasConsent = parent.whatsapp_notifications_enabled;

                return (
                  <tr key={student.id} className="hover:bg-slate-50/75 transition-colors">
                    {/* Student Info */}
                    <td className="px-6 py-4">
                      <div className="font-semibold text-slate-900 font-urdu text-base">
                        {student.profile?.full_name_ur}
                      </div>
                      <div className="text-xs text-slate-500">{student.profile?.full_name_en}</div>
                      <div className="text-[11px] text-slate-400 font-mono mt-0.5">
                        Roll: {student.admission_number}
                      </div>
                    </td>

                    {/* Parent Info */}
                    <td className="px-6 py-4">
                      <div className="font-medium text-slate-800">{parent.profile?.full_name_ur}</div>
                      <div className="text-xs text-slate-500">{parent.whatsapp_number}</div>
                      <div className="mt-1">
                        {hasConsent ? (
                          <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
                            واٹس ایپ رضا مندی فعال (Consent Active)
                          </span>
                        ) : (
                          <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-medium bg-amber-50 text-amber-700 border border-amber-200">
                            رضا مندی غیر فعال (No Consent)
                          </span>
                        )}
                      </div>
                    </td>

                    {/* Attendance Status Buttons */}
                    <td className="px-6 py-4">
                      <div className="flex items-center justify-center gap-1.5">
                        <button
                          disabled={!isAssigned}
                          onClick={() => handleStatusChange(student.id, 'present')}
                          className={`px-2.5 py-1 text-xs font-semibold rounded-md border transition-all ${
                            currentStatus === 'present'
                              ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                              : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50 disabled:opacity-50'
                          }`}
                        >
                          حاضر (P)
                        </button>
                        <button
                          disabled={!isAssigned}
                          onClick={() => handleStatusChange(student.id, 'absent')}
                          className={`px-2.5 py-1 text-xs font-semibold rounded-md border transition-all ${
                            currentStatus === 'absent'
                              ? 'bg-red-600 text-white border-red-600 shadow-sm'
                              : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50 disabled:opacity-50'
                          }`}
                        >
                          غیر حاضر (A)
                        </button>
                        <button
                          disabled={!isAssigned}
                          onClick={() => handleStatusChange(student.id, 'late')}
                          className={`px-2.5 py-1 text-xs font-semibold rounded-md border transition-all ${
                            currentStatus === 'late'
                              ? 'bg-amber-600 text-white border-amber-600 shadow-sm'
                              : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50 disabled:opacity-50'
                          }`}
                        >
                          تاخیر (L)
                        </button>
                      </div>
                    </td>

                    {/* Timestamps */}
                    <td className="px-6 py-4 text-center">
                      <div className="text-xs font-mono text-slate-700 flex items-center justify-center gap-1">
                        <Clock className="w-3.5 h-3.5 text-slate-400" />
                        <span>آمد: {attendance?.arrival_time || '--:--'}</span>
                      </div>
                      <div className="text-[11px] font-mono text-slate-500 mt-1">
                        رخصت: {attendance?.departure_time || '--:--'}
                      </div>
                    </td>

                    {/* WhatsApp Action Buttons */}
                    <td className="px-6 py-4 text-right">
                      {isAssigned ? (
                        <div className="flex flex-col items-end gap-1.5">
                          <button
                            disabled={!hasConsent || sendingAlert === `${student.id}_arrival`}
                            onClick={() => handleSendWhatsApp(student.id, 'arrival')}
                            className="inline-flex items-center gap-1 px-3 py-1 bg-emerald-600 text-white text-xs font-medium rounded-lg hover:bg-emerald-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                          >
                            <Send className="w-3 h-3" />
                            {sendingAlert === `${student.id}_arrival`
                              ? 'ارسال ہو رہا ہے...'
                              : 'اطلاع آمد (Send Arrival)'}
                          </button>

                          <button
                            disabled={!hasConsent || sendingAlert === `${student.id}_departure`}
                            onClick={() => handleSendWhatsApp(student.id, 'departure')}
                            className="inline-flex items-center gap-1 px-3 py-1 bg-sky-600 text-white text-xs font-medium rounded-lg hover:bg-sky-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                          >
                            <Send className="w-3 h-3" />
                            {sendingAlert === `${student.id}_departure`
                              ? 'ارسال ہو رہا ہے...'
                              : 'اطلاع رخصت (Send Departure)'}
                          </button>

                          {/* Last delivery indicator */}
                          {latest_notification && (
                            <div className="text-[10px] text-slate-500 mt-0.5">
                              Status: <span className="font-semibold text-emerald-600 uppercase">{latest_notification.delivery_status}</span>
                            </div>
                          )}
                        </div>
                      ) : (
                        <span className="text-xs text-slate-400 italic">
                          صرف مجاز استاد کے لیے (Assigned Teacher Only)
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
