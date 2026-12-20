import React, { useEffect, useState } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { useAuth } from '../../context/AuthContext';
import { NazimStaffMember, supabaseDataService } from '../../services/supabaseDataService';
import {
  ClassItem,
  NazimPermissionConfig,
  StaffAccountStatus,
  StaffAuditLog,
  Teacher
} from '../../types';
import { DEFAULT_NAZIM_PERMISSIONS } from '../../data/indianLocationsData';
import {
  ShieldCheck,
  UserPlus,
  Users,
  Lock,
  AlertTriangle,
  CheckCircle2,
  BookOpen,
  Trash2,
  Power,
  PauseCircle,
  History
} from 'lucide-react';

export const PresidentStaffGovernanceTab: React.FC = () => {
  const { direction, fontClass, pickText, t, formatNumber } = useLanguage();
  const { profile } = useAuth();

  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [nazimStaff, setNazimStaff] = useState<NazimStaffMember[]>([]);
  const [classes, setClasses] = useState<ClassItem[]>([]);
  const [nazimPerms, setNazimPerms] = useState<NazimPermissionConfig>(DEFAULT_NAZIM_PERMISSIONS);
  const [auditLogs, setAuditLogs] = useState<StaffAuditLog[]>([]);
  const [notice, setNotice] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [readError, setReadError] = useState<string | null>(null);
  const [readLoading, setReadLoading] = useState(false);

  // Appoint Form
  const [appointForm, setAppointForm] = useState({
    name: '',
    name_hi: '',
    name_ur: '',
    staff_role: 'teacher' as 'teacher' | 'nazim_e_taleemaat',
    specialization: '',
    qualification: 'Alim / Fazil',
    teaching_mode: 'both' as 'online' | 'offline' | 'both',
    is_alima_teacher: false,
    email: '',
    phone: '',
    assigned_class_ids: [] as string[]
  });

  // Modals: Assign Classes, Status Change (Suspend/Deactivate/Activate), Permanent Deletion
  const [assignModalTeacher, setAssignModalTeacher] = useState<Teacher | null>(null);
  const [assignClassSelection, setAssignClassSelection] = useState<string[]>([]);

  const [statusModalTarget, setStatusModalTarget] = useState<{
    id: string;
    name: string;
    nextStatus: StaffAccountStatus;
  } | null>(null);
  const [statusReason, setStatusReason] = useState('');

  const [deleteModalTarget, setDeleteModalTarget] = useState<{
    id: string;
    name: string;
    accountStatus: StaffAccountStatus;
  } | null>(null);
  const [deletePhrase, setDeletePhrase] = useState('');
  const [deleteReason, setDeleteReason] = useState('');

  const actorRole = profile?.role || 'guest';
  const actorName = profile?.full_name || 'President';

  const loadGovernanceState = async () => {
    setReadLoading(true);
    setReadError(null);
    try {
      const readOpts = { throwOnError: true };
      const [dir, perms, cls, logsRes] = await Promise.all([
        supabaseDataService.getStaffDirectory(actorRole, readOpts),
        supabaseDataService.getNazimPermissions(readOpts),
        supabaseDataService.getClasses(readOpts),
        supabaseDataService.getStaffAuditLogs(actorRole, readOpts)
      ]);
      if (dir.authorized) {
        setTeachers(dir.teachers);
        setNazimStaff(dir.nazimStaff);
      }
      setNazimPerms(perms);
      setClasses(cls);
      if (logsRes.authorized) {
        setAuditLogs(logsRes.logs);
      }
    } catch (err: any) {
      setReadError(err?.message || 'Staff governance data load failed.');
    } finally {
      setReadLoading(false);
    }
  };

  useEffect(() => {
    loadGovernanceState();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [actorRole]);

  const showSuccess = (msg: string) => {
    setErrorMsg(null);
    setNotice(msg);
    setTimeout(() => setNotice(null), 5000);
  };

  const handleAppointStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    const res = await supabaseDataService.appointStaffMember(appointForm, actorRole, actorName, {
      actorUserId: profile?.id
    });
    if (res.success) {
      setAppointForm({
        name: '',
        name_hi: '',
        name_ur: '',
        staff_role: 'teacher',
        specialization: '',
        qualification: 'Alim / Fazil',
        teaching_mode: 'both',
        is_alima_teacher: false,
        email: '',
        phone: '',
        assigned_class_ids: []
      });
      await loadGovernanceState();
      showSuccess(
        pickText(
          'Staff appointment recorded cleanly with audit entry.',
          'स्टाफ़ नियुक्ति ऑडिट लॉग के साथ सहेजी गई।',
          'اسٹاف کا تقرر مکمل آڈٹ ریکارڈ کے ساتھ نافذ ہو گیا۔'
        )
      );
    } else {
      setErrorMsg(res.error || 'Failed to appoint staff member.');
    }
  };

  const handleToggleNazimPerm = async (
    key: keyof Pick<
      NazimPermissionConfig,
      | 'can_view_teacher_logs'
      | 'can_review_admissions_academic'
      | 'can_view_classes_roster'
      | 'can_manage_curriculum_oversight'
      | 'can_manage_prayer_announcements'
    >
  ) => {
    setErrorMsg(null);
    const updated = { ...nazimPerms, [key]: !nazimPerms[key] };
    const res = await supabaseDataService.updateNazimPermissions(updated, actorRole, actorName, {
      actorUserId: profile?.id
    });
    if (res.success && res.permissions) {
      setNazimPerms(res.permissions);
      await loadGovernanceState();
      showSuccess(
        pickText(
          'Nazim-e-Taleemaat permissions updated by President.',
          'नाज़िम-ए-तालीमात के अधिकार अध्यक्ष द्वारा अपडेट किए गए।',
          'ناظمِ تعلیمات کے اختیارات صدرِ محترم کی ہدایت کے مطابق اپڈیٹ کر دیے گئے۔'
        )
      );
    } else {
      setErrorMsg(res.error || 'Failed to update Nazim permissions.');
    }
  };

  const handleConfirmStatusChange = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!statusModalTarget) return;
    setErrorMsg(null);
    const res = await supabaseDataService.updateStaffAccountStatus(
      statusModalTarget.id,
      statusModalTarget.nextStatus,
      statusReason,
      actorRole,
      actorName,
      { actorUserId: profile?.id }
    );
    if (res.success) {
      setStatusModalTarget(null);
      setStatusReason('');
      await loadGovernanceState();
      showSuccess(
        pickText(
          'Staff account status updated and logged.',
          'स्टाफ़ खाते की स्थिति अपडेट व लॉग की गई।',
          'اکاؤنٹ کی کیفیت تبدیل اور آڈٹ لاگ میں درج کر دی گئی۔'
        )
      );
    } else {
      setErrorMsg(res.error || 'Status change failed.');
    }
  };

  const handleConfirmClassAssign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!assignModalTeacher) return;
    setErrorMsg(null);
    const res = await supabaseDataService.assignClassesToTeacher(
      assignModalTeacher.id,
      assignClassSelection,
      actorRole,
      actorName,
      { actorUserId: profile?.id }
    );
    if (res.success) {
      setAssignModalTeacher(null);
      await loadGovernanceState();
      showSuccess(
        pickText(
          'Class assignments updated for instructor.',
          'शिक्षक के लिए कक्षा आवंटन अपडेट किया गया।',
          'استاذِ محترم کی تفویض کردہ کلاسز اپڈیٹ ہو گئیں۔'
        )
      );
    } else {
      setErrorMsg(res.error || 'Class assignment failed.');
    }
  };

  const handleExecutePermanentDelete = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!deleteModalTarget) return;
    setErrorMsg(null);
    const res = await supabaseDataService.initiatePermanentStaffDeletion(
      deleteModalTarget.id,
      deletePhrase,
      deleteReason,
      actorRole,
      actorName,
      { actorUserId: profile?.id }
    );
    if (res.success) {
      setDeleteModalTarget(null);
      setDeletePhrase('');
      setDeleteReason('');
      await loadGovernanceState();
      showSuccess(
        res.authRemovalNote ||
          pickText(
            'Deactivated staff record permanently deleted with immutable audit entry.',
            'निष्क्रिय स्टाफ़ खाता स्थायी रूप से हटाया गया और ऑडिट लॉग सुरक्षित है।',
            'غیر فعال اسٹاف اکاؤنٹ مستقل طور پر حذف اور آڈٹ ریکارڈ محفوظ کر دیا گیا۔'
          )
      );
    } else {
      setErrorMsg(res.error || 'Permanent deletion rejected.');
    }
  };

  const renderAccountBadge = (status?: StaffAccountStatus, isActive?: boolean) => {
    const resolved: StaffAccountStatus = status || (isActive === false ? 'suspended' : 'active');
    if (resolved === 'active') {
      return (
        <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-900 text-[10px] font-bold uppercase">
          {pickText('Active', 'सक्रिय', 'فعال')}
        </span>
      );
    }
    if (resolved === 'suspended') {
      return (
        <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 text-[10px] font-bold uppercase">
          {pickText('Suspended', 'निलंबित', 'معطل')}
        </span>
      );
    }
    return (
      <span className="px-2 py-0.5 rounded-full bg-red-100 text-red-900 text-[10px] font-bold uppercase">
        {pickText('Deactivated', 'निष्क्रिय', 'غیر فعال')}
      </span>
    );
  };

  return (
    <div dir={direction} className={`space-y-6 ${fontClass}`}>
      {/* Header & Protected President Guard Notice */}
      <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-bold">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-700" />
              <span>{pickText('Supreme President Governance', 'सुप्रीम अध्यक्षीय शासन', 'اعلیٰ صدارتی اختیارات')}</span>
            </div>
            <h3 className="text-lg sm:text-xl font-bold text-slate-900">{t('tab_staff_governance')}</h3>
            <p className="text-xs text-slate-500">
              {pickText(
                'Appoint Teachers & Nazim-e-Taleemaat, grant/revoke Nazim permissions, assign teaching classes, suspend/deactivate staff, and initiate authorized deletion after deactivation.',
                'शिक्षकों व नाज़िम-ए-तालीमात की नियुक्ति, अधिकार नियंत्रण, कक्षा आवंटन, निलंबन/निष्क्रियण और सुरक्षित खाता विलोपन प्रबंधित करें।',
                'اساتذہ و ناظمِ تعلیمات کی تقرری، ناظم کے اختیارات کی منظوری، کلاسز کی تفویض، معطلی/غیر فعالی اور ضابطہ کار حذف کا نظام۔'
              )}
            </p>
          </div>

          <div className="flex items-center gap-3 text-xs">
            <div className="px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-center">
              <div className="text-[11px] text-slate-500">{pickText('Teachers', 'शिक्षक', 'اساتذہ')}</div>
              <div className="font-bold text-slate-900 text-base tabular-nums">{formatNumber(teachers.length)}</div>
            </div>
            <div className="px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-center">
              <div className="text-[11px] text-slate-500">Nazim</div>
              <div className="font-bold text-slate-900 text-base tabular-nums">{formatNumber(nazimStaff.length)}</div>
            </div>
          </div>
        </div>

        <div className="p-3.5 rounded-2xl bg-emerald-950 text-emerald-100 text-xs flex items-start gap-2.5">
          <Lock className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
          <span>
            {pickText(
              'Protected President Account Policy: President Qari Muhammad Huzaifa Nawabi’s authority and account cannot be suspended, demoted, or deleted by any subordinate role. Deactivation-before-deletion is enforced for all staff.',
              'संरक्षित अध्यक्ष नीति: अध्यक्ष क़ारी मुहम्मद हुज़ैफ़ा नवाबी का खाता किसी भी अधीनस्थ भूमिका द्वारा निलंबित, पदावनत या हटाया नहीं जा सकता। किसी भी स्टाफ़ को स्थायी रूप से हटाने से पहले निष्क्रिय करना अनिवार्य है।',
              'محفوظ صدارتی اکاؤنٹ پالیسی: صدرِ محترم قاری محمد حذیفہ نوابی کے اکاؤنٹ کو کوئی بھی ماتحت معطل، کم یا حذف نہیں کر سکتا۔ اسٹاف کو مستقل حذف کرنے سے پہلے غیر فعال کرنا لازمی ہے۔'
            )}
          </span>
        </div>
      </div>

      {notice && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {readError && (
        <div className={`p-3.5 rounded-xl bg-amber-50 border border-amber-300 text-amber-950 text-xs flex flex-wrap items-center justify-between gap-2 ${fontClass}`} role="alert">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
            <div>
              <div className="font-bold">{pickText('Staff governance data could not be loaded', 'स्टाफ़ गवर्नेंस डेटा लोड नहीं हो सका', 'اسٹاف گورننس ڈیٹا لوڈ نہیں ہو سکا')}</div>
              <div className="text-[11px] opacity-80 break-words">{readError}</div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => loadGovernanceState()}
            disabled={readLoading}
            className="px-3 py-1.5 rounded-lg bg-amber-600 text-white font-bold text-xs hover:bg-amber-700 disabled:opacity-60"
          >
            {readLoading ? pickText('Retrying...', 'पुनः प्रयास...', 'دوبارہ کوشش...') : pickText('Retry', 'पुनः प्रयास करें', 'دوبارہ کوشش کریں')}
          </button>
        </div>
      )}

      {errorMsg && (
        <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-900 text-xs flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* SECTION 1: NAZIM-E-TALEEMAAT PERMISSIONS MATRIX */}
      <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-4">
        <div className="border-b border-slate-100 pb-3">
          <h4 className="font-bold text-base text-slate-900 flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-emerald-700" />
            <span>
              {pickText(
                'Nazim-e-Taleemaat Permission Matrix (President-Controlled)',
                'नाज़िम-ए-तालीमात अधिकार नियंत्रण मैट्रिक्स',
                'ناظمِ تعلیمات کے تفویض کردہ تعلیمی اختیارات'
              )}
            </span>
          </h4>
          <p className="text-xs text-slate-500 mt-0.5">
            {pickText(
              'Nazim receives ONLY the academic permissions toggled ON below. Financial governance, staff appointment/deletion, and prayer calculation rules stay strictly President-only.',
              'नाज़िम को केवल नीचे सक्षम किए गए शैक्षणिक अधिकार मिलते हैं। वित्त, स्टाफ़ नियुक्ति/विलोपन और नमाज़ गणना नियम केवल अध्यक्ष के पास रहते हैं।',
              'ناظمِ تعلیمات کو صرف ذیل میں فعال کردہ تعلیمی اختیارات حاصل ہوں گے۔ مالیات، تقرر و برطرفی اور اوقاتِ نماز کے قواعد صرف صدرِ محترم کے پاس رہیں گے۔'
            )}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
          {(
            [
              {
                key: 'can_view_teacher_logs' as const,
                en: 'View Teacher Lecture Logs',
                hi: 'शिक्षक व्याख्यान लॉग देखना',
                ur: 'اساتذہ کے تدریسی لاگز دیکھنا'
              },
              {
                key: 'can_review_admissions_academic' as const,
                en: 'Academic Review of Admissions (No Final Decree)',
                hi: 'प्रवेश शैक्षणिक समीक्षा (अंतिम स्वीकृति नहीं)',
                ur: 'داخلوں کا تعلیمی جائزہ (حتمی منظوری نہیں)'
              },
              {
                key: 'can_view_classes_roster' as const,
                en: 'View Online/Offline Classes Roster',
                hi: 'ऑनलाइन/ऑफ़लाइन कक्षा सूची देखना',
                ur: 'کلاسز و نظام الاوقات دیکھنا'
              },
              {
                key: 'can_manage_curriculum_oversight' as const,
                en: '8 Courses Curriculum & Syllabus Oversight',
                hi: 'पाठ्यक्रम और सिलेबस निगरानी',
                ur: '۸ کورسز نصابی نگرانی'
              },
              {
                key: 'can_manage_prayer_announcements' as const,
                en: 'Publish Prayer Announcements Only (No Settings)',
                hi: 'केवल नमाज़ घोषणाएँ प्रकाशित करना (सेटिंग्स नहीं)',
                ur: 'صرف اعلاناتِ نماز شائع کرنا (حسابِ اوقات نہیں)'
              }
            ]
          ).map(perm => {
            const enabled = !!nazimPerms[perm.key];
            return (
              <div
                key={perm.key}
                className={`p-3.5 rounded-2xl border flex items-center justify-between gap-3 ${
                  enabled ? 'bg-emerald-50/70 border-emerald-300' : 'bg-slate-50 border-slate-200'
                }`}
              >
                <span className="font-semibold text-slate-800">{pickText(perm.en, perm.hi, perm.ur)}</span>
                <button
                  type="button"
                  onClick={() => handleToggleNazimPerm(perm.key)}
                  className={`px-3 py-1 rounded-lg text-[11px] font-bold transition-colors shrink-0 ${
                    enabled
                      ? 'bg-emerald-800 hover:bg-emerald-900 text-white'
                      : 'bg-slate-200 hover:bg-slate-300 text-slate-700'
                  }`}
                >
                  {enabled ? pickText('Granted', 'अनुमत', 'فعال') : pickText('Revoked', 'अवरुद्ध', 'معطل')}
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* SECTION 2: APPOINT NEW TEACHER OR NAZIM-E-TALEEMAAT */}
      <form onSubmit={handleAppointStaff} className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-4 text-xs">
        <h4 className="font-bold text-base text-slate-900 flex items-center gap-2 border-b border-slate-100 pb-3">
          <UserPlus className="w-5 h-5 text-emerald-700" />
          <span>
            {pickText(
              'Appoint New Teacher or Nazim-e-Taleemaat',
              'नया शिक्षक या नाज़िम-ए-तालीमात नियुक्त करें',
              'نئے استاذ یا ناظمِ تعلیمات کا تقرر کریں'
            )}
          </span>
        </h4>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Staff Role *</label>
            <select
              value={appointForm.staff_role}
              onChange={e =>
                setAppointForm({ ...appointForm, staff_role: e.target.value as 'teacher' | 'nazim_e_taleemaat' })
              }
              className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-bold"
            >
              <option value="teacher">{pickText('Teacher / Faculty', 'शिक्षक / उस्ताद', 'استاذ / معلمہ')}</option>
              <option value="nazim_e_taleemaat">
                {pickText('Nazim-e-Taleemaat', 'नाज़िम-ए-तालीमात', 'ناظمِ تعلیمات')}
              </option>
            </select>
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Full Name (English) *</label>
            <input
              type="text"
              required
              value={appointForm.name}
              onChange={e => setAppointForm({ ...appointForm, name: e.target.value })}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl"
              placeholder="e.g. Maulana Tariq Jameel Qasmi"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Full Name (Urdu)</label>
            <input
              type="text"
              dir="rtl"
              value={appointForm.name_ur}
              onChange={e => setAppointForm({ ...appointForm, name_ur: e.target.value })}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-urdu"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Specialization / Designation *</label>
            <input
              type="text"
              required
              value={appointForm.specialization}
              onChange={e => setAppointForm({ ...appointForm, specialization: e.target.value })}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl"
              placeholder="e.g. Hifz-ul-Quran & Tajweed"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Qualification</label>
            <input
              type="text"
              value={appointForm.qualification}
              onChange={e => setAppointForm({ ...appointForm, qualification: e.target.value })}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Teaching Mode</label>
            <select
              value={appointForm.teaching_mode}
              onChange={e =>
                setAppointForm({ ...appointForm, teaching_mode: e.target.value as 'online' | 'offline' | 'both' })
              }
              disabled={appointForm.staff_role !== 'teacher'}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl disabled:opacity-50"
            >
              <option value="both">Online & Campus</option>
              <option value="online">Online Only</option>
              <option value="offline">Campus Only</option>
            </select>
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Email (Optional)</label>
            <input
              type="email"
              value={appointForm.email}
              onChange={e => setAppointForm({ ...appointForm, email: e.target.value })}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-mono"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Phone (Optional)</label>
            <input
              type="text"
              value={appointForm.phone}
              onChange={e => setAppointForm({ ...appointForm, phone: e.target.value })}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-mono"
            />
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            className="px-5 py-2.5 bg-emerald-900 hover:bg-emerald-800 text-white rounded-xl font-bold shadow flex items-center gap-1.5"
          >
            <UserPlus className="w-4 h-4 text-amber-300" />
            <span>{pickText('Appoint Staff Member', 'नियुक्ति जारी करें', 'تقرر نامہ جاری کریں')}</span>
          </button>
        </div>
      </form>

      {/* SECTION 3: NAZIM-E-TALEEMAAT & TEACHERS LIFECYCLE TABLE */}
      <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-5">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <h4 className="font-bold text-base text-slate-900 flex items-center gap-2">
            <Users className="w-5 h-5 text-emerald-700" />
            <span>
              {pickText(
                'Appointed Staff Accounts, Class Assignment & Lifecycle Controls',
                'नियुक्त स्टाफ़ खाते, कक्षा आवंटन व नियंत्रण',
                'جملہ مقرر کردہ اساتذہ و ناظم اکاؤنٹس اور لائف سائیکل کنٹرول'
              )}
            </span>
          </h4>
        </div>

        {/* Nazim-e-Taleemaat Roster */}
        <div className="space-y-2">
          <h5 className="text-xs font-bold uppercase tracking-wider text-slate-600">
            Nazim-e-Taleemaat ({formatNumber(nazimStaff.length)})
          </h5>
          <div className="overflow-x-auto">
            <table className="w-full text-start text-xs border-collapse">
              <thead>
                <tr className="bg-slate-100 text-slate-700 font-bold border-b border-slate-200">
                  <th className="p-2.5 text-start">Name & ID</th>
                  <th className="p-2.5 text-start">Designation</th>
                  <th className="p-2.5 text-start">Status</th>
                  <th className="p-2.5 text-end">President Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {nazimStaff.map(n => (
                  <tr key={n.id} className="hover:bg-slate-50">
                    <td className="p-2.5">
                      <div className="font-bold text-slate-900">{pickText(n.name, n.name_hi || n.name, n.name_ur || n.name)}</div>
                      <div className="font-mono text-[10px] text-slate-500">{n.employee_id} • {n.id}</div>
                    </td>
                    <td className="p-2.5 text-slate-600">{n.specialization}</td>
                    <td className="p-2.5">{renderAccountBadge(n.account_status, n.is_active)}</td>
                    <td className="p-2.5 text-end space-x-1 whitespace-nowrap">
                      {n.account_status !== 'active' && (
                        <button
                          type="button"
                          onClick={() => setStatusModalTarget({ id: n.id, name: n.name, nextStatus: 'active' })}
                          className="px-2 py-1 rounded bg-emerald-100 hover:bg-emerald-200 text-emerald-900 font-bold"
                        >
                          Activate
                        </button>
                      )}
                      {n.account_status === 'active' && (
                        <button
                          type="button"
                          onClick={() => setStatusModalTarget({ id: n.id, name: n.name, nextStatus: 'suspended' })}
                          className="px-2 py-1 rounded bg-amber-100 hover:bg-amber-200 text-amber-900 font-bold"
                        >
                          Suspend
                        </button>
                      )}
                      {n.account_status !== 'deactivated' && (
                        <button
                          type="button"
                          onClick={() => setStatusModalTarget({ id: n.id, name: n.name, nextStatus: 'deactivated' })}
                          className="px-2 py-1 rounded bg-rose-100 hover:bg-rose-200 text-rose-900 font-bold"
                        >
                          Deactivate
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={n.account_status !== 'deactivated'}
                        onClick={() =>
                          setDeleteModalTarget({
                            id: n.id,
                            name: n.name,
                            accountStatus: n.account_status
                          })
                        }
                        title={
                          n.account_status !== 'deactivated'
                            ? 'Must deactivate account first before permanent deletion'
                            : 'Initiate permanent deletion'
                        }
                        className="px-2 py-1 rounded bg-red-700 hover:bg-red-800 text-white font-bold disabled:opacity-35 disabled:cursor-not-allowed"
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Teachers Roster */}
        <div className="space-y-2 pt-2">
          <h5 className="text-xs font-bold uppercase tracking-wider text-slate-600">
            Faculty & Teachers ({formatNumber(teachers.length)})
          </h5>
          <div className="overflow-x-auto">
            <table className="w-full text-start text-xs border-collapse">
              <thead>
                <tr className="bg-slate-100 text-slate-700 font-bold border-b border-slate-200">
                  <th className="p-2.5 text-start">Teacher</th>
                  <th className="p-2.5 text-start">Specialization</th>
                  <th className="p-2.5 text-start">Assigned Classes</th>
                  <th className="p-2.5 text-start">Status</th>
                  <th className="p-2.5 text-end">President Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {teachers.map(tch => {
                  const acctStatus: StaffAccountStatus =
                    tch.account_status || (tch.is_active ? 'active' : 'suspended');
                  return (
                    <tr key={tch.id} className="hover:bg-slate-50">
                      <td className="p-2.5">
                        <div className="font-bold text-slate-900">
                          {pickText(tch.name, tch.name_hi || tch.name, tch.name_ur || tch.name)}
                        </div>
                        <div className="font-mono text-[10px] text-slate-500">
                          {tch.employee_id} • {tch.id}
                        </div>
                      </td>
                      <td className="p-2.5 text-slate-600">{tch.specialization}</td>
                      <td className="p-2.5 text-slate-700 max-w-xs">
                        {tch.assigned_classes_names && tch.assigned_classes_names.length > 0
                          ? tch.assigned_classes_names.join(', ')
                          : pickText('None assigned', 'कोई कक्षा नहीं', 'کوئی کلاس نہیں')}
                      </td>
                      <td className="p-2.5">{renderAccountBadge(acctStatus, tch.is_active)}</td>
                      <td className="p-2.5 text-end space-x-1 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => {
                            setAssignModalTeacher(tch);
                            setAssignClassSelection(
                              tch.assigned_class_ids && tch.assigned_class_ids.length > 0
                                ? tch.assigned_class_ids
                                : classes.filter(c => c.teacher_id === tch.id).map(c => c.id)
                            );
                          }}
                          className="px-2 py-1 rounded bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-900 font-bold inline-flex items-center gap-1"
                        >
                          <BookOpen className="w-3 h-3" />
                          <span>{pickText('Assign Classes', 'कक्षाएँ', 'کلاسز')}</span>
                        </button>
                        {acctStatus !== 'active' && (
                          <button
                            type="button"
                            onClick={() => setStatusModalTarget({ id: tch.id, name: tch.name, nextStatus: 'active' })}
                            className="px-2 py-1 rounded bg-emerald-100 hover:bg-emerald-200 text-emerald-900 font-bold inline-flex items-center gap-1"
                          >
                            <Power className="w-3 h-3" />
                            <span>Activate</span>
                          </button>
                        )}
                        {acctStatus === 'active' && (
                          <button
                            type="button"
                            onClick={() => setStatusModalTarget({ id: tch.id, name: tch.name, nextStatus: 'suspended' })}
                            className="px-2 py-1 rounded bg-amber-100 hover:bg-amber-200 text-amber-900 font-bold inline-flex items-center gap-1"
                          >
                            <PauseCircle className="w-3 h-3" />
                            <span>Suspend</span>
                          </button>
                        )}
                        {acctStatus !== 'deactivated' && (
                          <button
                            type="button"
                            onClick={() =>
                              setStatusModalTarget({ id: tch.id, name: tch.name, nextStatus: 'deactivated' })
                            }
                            className="px-2 py-1 rounded bg-rose-100 hover:bg-rose-200 text-rose-900 font-bold"
                          >
                            Deactivate
                          </button>
                        )}
                        <button
                          type="button"
                          disabled={acctStatus !== 'deactivated'}
                          onClick={() =>
                            setDeleteModalTarget({ id: tch.id, name: tch.name, accountStatus: acctStatus })
                          }
                          title={
                            acctStatus !== 'deactivated'
                              ? 'Account must be deactivated before permanent deletion'
                              : 'Initiate permanent deletion'
                          }
                          className="px-2 py-1 rounded bg-red-700 hover:bg-red-800 text-white font-bold disabled:opacity-35 disabled:cursor-not-allowed inline-flex items-center gap-1"
                        >
                          <Trash2 className="w-3 h-3" />
                          <span>Delete</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* SECTION 4: IMMUTABLE GOVERNANCE AUDIT TRAIL */}
      <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-3">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <h4 className="font-bold text-sm text-slate-900 flex items-center gap-2">
            <History className="w-4 h-4 text-emerald-700" />
            <span>
              {pickText(
                'Staff & Prayer Governance Audit Trail (Immutable)',
                'स्टाफ़ और नमाज़ प्रशासन ऑडिट लॉग',
                'اسٹاف اور اوقاتِ نماز انتظامی آڈٹ لاگ'
              )}
            </span>
          </h4>
          <span className="text-[11px] font-mono text-slate-500">
            {formatNumber(auditLogs.length)} {pickText('entries', 'प्रविष्टियाँ', 'اندراجات')}
          </span>
        </div>

        {auditLogs.length === 0 ? (
          <p className="text-xs text-slate-400">
            {pickText('No staff or prayer governance audit entries yet.', 'अभी कोई ऑडिट प्रविष्टि नहीं है।', 'ابھی کوئی آڈٹ اندراج موجود نہیں ہے۔')}
          </p>
        ) : (
          <div className="divide-y divide-slate-100 max-h-64 overflow-y-auto text-xs">
            {auditLogs.slice(0, 25).map(log => (
              <div key={log.id} className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-800 font-mono text-[10px] font-bold uppercase me-2">
                    {log.action}
                  </span>
                  <span className="font-bold text-slate-900">{log.target_name}</span>
                  <p className="text-slate-600 mt-0.5">{log.details}</p>
                  {log.reason && <p className="text-[11px] text-amber-800">Reason: {log.reason}</p>}
                </div>
                <div className="text-[10px] font-mono text-slate-500 shrink-0">
                  <div>{log.actor_name}</div>
                  <div>{log.timestamp}</div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* MODAL A: ASSIGN CLASSES TO TEACHER */}
      {assignModalTeacher && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleConfirmClassAssign}
            className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 space-y-4 text-xs"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h4 className="font-bold text-base text-slate-900">
                Assign Classes — {assignModalTeacher.name}
              </h4>
              <button
                type="button"
                onClick={() => setAssignModalTeacher(null)}
                className="text-slate-500 font-bold"
              >
                ✕
              </button>
            </div>
            <div className="max-h-64 overflow-y-auto space-y-2">
              {classes.map(cls => {
                const checked = assignClassSelection.includes(cls.id);
                return (
                  <label
                    key={cls.id}
                    className={`flex items-center gap-2.5 p-2.5 rounded-xl border cursor-pointer ${
                      checked ? 'bg-emerald-50 border-emerald-300' : 'bg-slate-50 border-slate-200'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() =>
                        setAssignClassSelection(prev =>
                          prev.includes(cls.id) ? prev.filter(id => id !== cls.id) : [...prev, cls.id]
                        )
                      }
                    />
                    <div>
                      <div className="font-bold text-slate-900">{cls.name}</div>
                      <div className="text-[11px] text-slate-500">
                        {cls.class_type} • {cls.schedule_time}
                      </div>
                    </div>
                  </label>
                );
              })}
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setAssignModalTeacher(null)}
                className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 font-semibold"
              >
                {t('btn_cancel')}
              </button>
              <button type="submit" className="px-4 py-2 rounded-xl bg-emerald-900 text-white font-bold">
                Save Assignments
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL B: ACCOUNT STATUS CHANGE */}
      {statusModalTarget && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleConfirmStatusChange}
            className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4 text-xs"
          >
            <h4 className="font-bold text-base text-slate-900">
              Confirm Status Change: {statusModalTarget.name} {'->'} {statusModalTarget.nextStatus.toUpperCase()}
            </h4>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Mandatory Audit Reason *
              </label>
              <textarea
                rows={3}
                required
                value={statusReason}
                onChange={e => setStatusReason(e.target.value)}
                placeholder="Enter official administrative reason..."
                className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setStatusModalTarget(null)}
                className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 font-semibold"
              >
                {t('btn_cancel')}
              </button>
              <button type="submit" className="px-4 py-2 rounded-xl bg-emerald-900 text-white font-bold">
                Confirm & Log
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL C: PERMANENT ACCOUNT DELETION (DEACTIVATED ONLY) */}
      {deleteModalTarget && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleExecutePermanentDelete}
            className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-red-200 space-y-4 text-xs"
          >
            <div className="flex items-center gap-2 text-red-700 font-bold text-base">
              <AlertTriangle className="w-5 h-5 shrink-0" />
              <span>Permanent Staff Account Deletion</span>
            </div>
            <p className="text-slate-600 leading-relaxed">
              Target: <strong>{deleteModalTarget.name}</strong> (Status: <strong>{deleteModalTarget.accountStatus}</strong>).
              This removes the institutional directory/profile record and preserves an immutable audit log entry.
            </p>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Type <strong>PERMANENTLY DELETE</strong> to confirm *
              </label>
              <input
                type="text"
                required
                value={deletePhrase}
                onChange={e => setDeletePhrase(e.target.value)}
                placeholder="PERMANENTLY DELETE"
                className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-mono"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Mandatory Audit Reason *</label>
              <textarea
                rows={2}
                required
                value={deleteReason}
                onChange={e => setDeleteReason(e.target.value)}
                className="w-full p-2 bg-slate-50 border border-slate-300 rounded-xl"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteModalTarget(null)}
                className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 font-semibold"
              >
                {t('btn_cancel')}
              </button>
              <button type="submit" className="px-4 py-2 rounded-xl bg-red-700 hover:bg-red-800 text-white font-bold">
                Permanently Delete Record
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
