import React, { useState, useEffect } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { useAuth } from '../../context/AuthContext';
import { OFFICIAL_COURSES, INITIAL_CLASSES, WEEKDAY_OPTIONS } from '../../data/madrasaData';
import { supabaseDataService } from '../../services/supabaseDataService';
import {
  TeacherClassLog,
  AdmissionApplication,
  ClassItem,
  NazimPermissionConfig,
  PrayerAnnouncement
} from '../../types';
import { DEFAULT_NAZIM_PERMISSIONS } from '../../data/indianLocationsData';
import { getKolkataCurrentDate } from '../../utils/adScheduleUtils';
import { PrayerAnnouncementsManager } from './PresidentPrayerManagementTab';
import { 
  BookOpen, 
  Calendar, 
  CheckCircle, 
  FileCheck, 
  User, 
  RefreshCw,
  XCircle,
  GraduationCap,
  Lock,
  Megaphone,
  AlertCircle
} from 'lucide-react';

export const NazimDashboard: React.FC = () => {
  const { language, direction, fontClass, pickText, formatNumber, formatDate, formatText } = useLanguage();
  const { profile } = useAuth();
  const [activeTab, setActiveTab] = useState<'curriculum' | 'logs' | 'admissions' | 'classes' | 'prayer_announcements'>('curriculum');
  const [logs, setLogs] = useState<TeacherClassLog[]>([]);
  const [admissions, setAdmissions] = useState<AdmissionApplication[]>([]);
  const [classesList, setClassesList] = useState<ClassItem[]>(INITIAL_CLASSES);
  const [nazimPerms, setNazimPerms] = useState<NazimPermissionConfig>(DEFAULT_NAZIM_PERMISSIONS);
  const [announcements, setAnnouncements] = useState<PrayerAnnouncement[]>([]);
  const [editingAnnId, setEditingAnnId] = useState<string | null>(null);
  const [annForm, setAnnForm] = useState({
    title_en: '',
    title_hi: '',
    title_ur: '',
    body_en: '',
    body_hi: '',
    body_ur: '',
    category: 'jumuah' as PrayerAnnouncement['category'],
    scheduled_date: getKolkataCurrentDate(),
    status: 'published' as PrayerAnnouncement['status']
  });
  const [refreshingLogs, setRefreshingLogs] = useState(false);
  const [actionNotice, setActionNotice] = useState<string | null>(null);
  const [readError, setReadError] = useState<string | null>(null);
  const [readLoading, setReadLoading] = useState(false);

  const loadData = async () => {
    setReadLoading(true);
    setReadError(null);
    try {
      const roleVal = profile?.role || 'nazim_e_taleemaat';
      const readOpts = { throwOnError: true };
      const [perms, l, a, c] = await Promise.all([
        supabaseDataService.getNazimPermissions(readOpts),
        supabaseDataService.getTeacherLogs(undefined, roleVal, profile?.id, readOpts),
        supabaseDataService.getAdmissions(readOpts),
        supabaseDataService.getClasses(readOpts)
      ]);
      setNazimPerms(perms);
      setLogs(l);
      setAdmissions(a);
      if (c.length > 0) setClassesList(c);
      if (perms.can_manage_prayer_announcements) {
        const anns = await supabaseDataService.getPrayerAnnouncements(true, roleVal, readOpts);
        setAnnouncements(anns);
      }
    } catch (err: any) {
      setReadError(err?.message || 'Nazim dashboard data load failed.');
    } finally {
      setReadLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile?.role, profile?.id]);

  const handleRefreshLogs = async () => {
    setRefreshingLogs(true);
    setReadError(null);
    try {
      const latestLogs = await supabaseDataService.getTeacherLogs(
        undefined,
        profile?.role || 'nazim_e_taleemaat',
        profile?.id,
        { throwOnError: true }
      );
      setLogs(latestLogs);
    } catch (err: any) {
      setReadError(err?.message || 'Teacher logs load failed.');
    } finally {
      setRefreshingLogs(false);
    }
  };

  const handleSaveNazimAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    setActionError(null);
    const res = await supabaseDataService.savePrayerAnnouncement(
      { ...annForm, id: editingAnnId || undefined },
      profile?.role || 'nazim_e_taleemaat',
      profile?.full_name || 'Nazim-e-Taleemaat',
      { actorUserId: profile?.id }
    );
    if (res.success) {
      setEditingAnnId(null);
      setAnnForm({
        title_en: '',
        title_hi: '',
        title_ur: '',
        body_en: '',
        body_hi: '',
        body_ur: '',
        category: 'jumuah',
        scheduled_date: getKolkataCurrentDate(),
        status: 'published'
      });
      const latest = await supabaseDataService.getPrayerAnnouncements(true, profile?.role || 'nazim_e_taleemaat');
      setAnnouncements(latest);
      setActionNotice(
        pickText(
          'Prayer announcement saved under President-granted announcement permission.',
          'अध्यक्ष द्वारा प्रदत्त अनुमति के अंतर्गत नमाज़ घोषणा सहेजी गई।',
          'صدرِ محترم کے تفویض کردہ اختیار کے تحت اعلانِ نماز محفوظ ہو گیا۔'
        )
      );
      setTimeout(() => setActionNotice(null), 4000);
    } else {
      setActionError(res.error || 'Failed to save prayer announcement.');
    }
  };

  const [actionError, setActionError] = useState<string | null>(null);

  const handleAcademicReview = async (id: string, notes: string) => {
    setActionError(null);
    const res = await supabaseDataService.reviewAdmission(
      id, 
      'under_review', 
      notes || 'Academically reviewed & verified by Nazim-e-Taleemaat for presidential decision', 
      profile?.full_name,
      profile?.role
    );
    if (res.success) {
      setAdmissions(prev => prev.map(item => item.id === id ? { ...item, status: 'under_review' } : item));
      setActionNotice(
        res.isDemo
          ? pickText(
              `[Demo Preview Mode] Application ${id} marked under academic review.`,
              `[डेमो मोड] आवेदन ${id} शैक्षणिक समीक्षा के लिए चिह्नित किया गया।`,
              `[ڈیمو موڈ] درخواست ${id} تعلیمی جائزے کے لیے مقرر کر دی گئی۔`
            )
          : pickText(
              `Database updated: Academic evaluation submitted for application ${id}.`,
              `डेटाबेस अपडेट: आवेदन ${id} के लिए शैक्षणिक मूल्यांकन प्रस्तुत।`,
              `ریکارڈ اپڈیٹ: درخواست ${id} کے لیے تعلیمی سفارش جمع کر دی گئی۔`
            )
      );
      setTimeout(() => setActionNotice(null), 4000);
    } else {
      setActionError(res.error || pickText('Failed to submit academic evaluation.', 'शैक्षणिक मूल्यांकन जमा करने में विफल।', 'تعلیمی جائزہ جمع کرانے میں ناکامی۔'));
    }
  };

  const localizeDay = (dayId: string) => {
    const found = WEEKDAY_OPTIONS.find(
      d => d.id.toLowerCase() === dayId.toLowerCase() || d.name_en.toLowerCase() === dayId.toLowerCase() || d.name_ur === dayId
    );
    if (!found) return dayId;
    return language === 'ur' ? found.name_ur : language === 'hi' ? found.name_hi : found.name_en;
  };

  return (
    <div dir={direction} className={`space-y-8 animate-in fade-in duration-300 ${fontClass}`}>
      {/* Banner */}
      <div className="bg-gradient-to-r from-emerald-900 via-teal-900 to-slate-900 text-white p-6 sm:p-8 rounded-3xl shadow-xl border-b-4 border-emerald-400 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-700/50 text-emerald-200 text-xs font-bold border border-emerald-500/30">
            <GraduationCap className="w-4 h-4 text-emerald-300" />
            <span>
              {pickText('Academic Directorate & Curriculum Dean', 'शैक्षणिक निदेशालय एवं पाठ्यक्रम अधिष्ठाता', 'شعبۂ تعلیمات و تدریسی نگرانی')}
            </span>
          </div>
          <h2 className={`text-2xl sm:text-3xl font-bold text-white ${fontClass}`}>
            {pickText(
              'Nazim-e-Taleemaat Academic Directorate',
              'नाज़िम-ए-तालीमात (शैक्षणिक निदेशालय)',
              'ڈیش بورڈ: ناظمِ تعلیمات (Dean of Academics)'
            )}
          </h2>
          <p className="text-xs sm:text-sm text-emerald-200">
            {profile?.full_name} | {profile?.email}
          </p>
        </div>

        <div className="flex gap-2">
          <span className="text-xs bg-emerald-800/80 px-3 py-1.5 rounded-xl border border-emerald-600 font-mono">
            {pickText('TALEEMAAT ROLE: ACTIVE', 'तालीमात भूमिका: सक्रिय', 'ناظمِ تعلیمات: فعال')}
          </span>
        </div>
      </div>

      {readError && (
        <div className={`p-3.5 bg-amber-50 text-amber-950 rounded-xl border border-amber-300 text-xs flex flex-wrap items-center justify-between gap-2 ${fontClass}`} role="alert">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
            <div>
              <div className="font-bold">{pickText('Dashboard data could not be loaded', 'डैशबोर्ड डेटा लोड नहीं हो सका', 'ڈیش بورڈ ڈیٹا لوڈ نہیں ہو سکا')}</div>
              <div className="text-[11px] opacity-80 break-words">{readError}</div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => loadData()}
            disabled={readLoading}
            className="px-3 py-1.5 rounded-lg bg-amber-600 text-white font-bold text-xs hover:bg-amber-700 disabled:opacity-60"
          >
            {readLoading ? pickText('Retrying...', 'पुनः प्रयास...', 'دوبارہ کوشش...') : pickText('Retry', 'पुनः प्रयास करें', 'دوبارہ کوشش کریں')}
          </button>
        </div>
      )}

      {actionNotice && (
        <div className="p-3 bg-emerald-50 text-emerald-900 rounded-xl border border-emerald-200 text-xs flex items-center gap-2">
          <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{actionNotice}</span>
        </div>
      )}

      {actionError && (
        <div className="p-3.5 bg-red-50 text-red-800 rounded-xl border border-red-200 text-xs flex items-center justify-between">
          <div className="flex items-center gap-2 font-mono">
            <XCircle className="w-4 h-4 text-red-600 shrink-0" />
            <span>{actionError}</span>
          </div>
          <button onClick={() => setActionError(null)} className="text-xs text-red-500 font-bold hover:underline">
            {pickText('Dismiss', 'बंद करें', 'بند کریں')}
          </button>
        </div>
      )}

      {/* Tabs */}
      <div className="flex border-b border-slate-200 text-xs sm:text-sm font-semibold gap-2 overflow-x-auto">
        <button
          onClick={() => setActiveTab('curriculum')}
          className={`pb-3 px-4 border-b-2 transition-colors flex items-center gap-1.5 whitespace-nowrap ${
            activeTab === 'curriculum' ? 'border-emerald-700 text-emerald-900 font-bold' : 'border-transparent text-slate-500 hover:text-slate-900'
          }`}
        >
          <BookOpen className="w-4 h-4 text-emerald-700" />
          <span>{pickText('8 Academic Curricula & Levels', '8 शैक्षणिक पाठ्यक्रम एवं स्तर', '۸ نصابی شعبہ جات و درجات')}</span>
        </button>

        <button
          onClick={() => setActiveTab('logs')}
          className={`pb-3 px-4 border-b-2 transition-colors flex items-center gap-1.5 whitespace-nowrap ${
            activeTab === 'logs' ? 'border-emerald-700 text-emerald-900 font-bold' : 'border-transparent text-slate-500 hover:text-slate-900'
          }`}
        >
          <FileCheck className="w-4 h-4 text-emerald-700" />
          <span>{pickText('Teacher Lecture Logs', 'शिक्षक व्याख्यान लॉग', 'اساتذہ کے لیکچر لاگز')}</span>
        </button>

        <button
          onClick={() => setActiveTab('admissions')}
          className={`pb-3 px-4 border-b-2 transition-colors flex items-center gap-1.5 whitespace-nowrap ${
            activeTab === 'admissions' ? 'border-emerald-700 text-emerald-900 font-bold' : 'border-transparent text-slate-500 hover:text-slate-900'
          }`}
        >
          <User className="w-4 h-4 text-emerald-700" />
          <span>{pickText('Academic Admissions Review', 'शैक्षणिक प्रवेश समीक्षा', 'تعلیمی جائزہ برائے داخلہ')}</span>
        </button>

        <button
          onClick={() => setActiveTab('classes')}
          className={`pb-3 px-4 border-b-2 transition-colors flex items-center gap-1.5 whitespace-nowrap ${
            activeTab === 'classes' ? 'border-emerald-700 text-emerald-900 font-bold' : 'border-transparent text-slate-500 hover:text-slate-900'
          }`}
        >
          <Calendar className="w-4 h-4 text-emerald-700" />
          <span>{pickText('Timetable & Classes', 'समय-सारणी एवं कक्षाएँ', 'کلاسز و نظام الاوقات')}</span>
        </button>

        {nazimPerms.can_manage_prayer_announcements && (
          <button
            onClick={() => setActiveTab('prayer_announcements')}
            className={`pb-3 px-4 border-b-2 transition-colors flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === 'prayer_announcements'
                ? 'border-emerald-700 text-emerald-900 font-bold'
                : 'border-transparent text-slate-500 hover:text-slate-900'
            }`}
          >
            <Megaphone className="w-4 h-4 text-emerald-700" />
            <span>{pickText('Prayer Announcements', 'नमाज़ घोषणाएँ', 'اعلاناتِ نماز')}</span>
          </button>
        )}
      </div>

      {/* Tab 1: Curriculum & 8 Courses */}
      {activeTab === 'curriculum' && !nazimPerms.can_manage_curriculum_oversight && (
        <div className="p-6 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-center gap-2.5">
          <Lock className="w-4 h-4 text-amber-700 shrink-0" />
          <span>
            {pickText(
              'Permission Revoked: Curriculum oversight has been restricted by the President.',
              'अधिकार प्रतिबंधित: पाठ्यक्रम निगरानी अधिकार अध्यक्ष द्वारा रोका गया है।',
              'اجازت معطل: صدرِ محترم کی جانب سے نصابی نگرانی کا اختیار فی الوقت موقوف ہے۔'
            )}
          </span>
        </div>
      )}
      {activeTab === 'curriculum' && nazimPerms.can_manage_curriculum_oversight && (
        <div className="space-y-4">
          <div className={`bg-slate-50 p-4 rounded-2xl border border-slate-200 text-xs text-slate-700 leading-relaxed ${fontClass}`}>
            {pickText(
              'The Academic Dean oversees all 8 accredited programs, ensuring syllabus coverage, exam standards, and Banat 5-year progression.',
              'नाज़िम-ए-तालीमात सभी 8 मान्यता प्राप्त पाठ्यक्रमों, वार्षिक परीक्षाओं, पुस्तक वितरण और बनात 5-वर्षीय स्तरों के शिक्षण मानकों की निगरानी करते हैं।',
              'ناظمِ تعلیمات تمام ۸ نصابی پروگراموں اور شعبۂ بنات کے ۵ درجات کے سالانہ امتحانات، کتب کی تقسیم اور اساتذہ کے اسباق کی نگرانی کے ذمہ دار ہیں۔'
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {OFFICIAL_COURSES.map(course => (
              <div key={course.id} className="p-5 rounded-2xl border border-slate-200 bg-white shadow-sm space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-mono font-bold bg-slate-100 px-2 py-0.5 rounded text-slate-600">
                    {course.code}
                  </span>
                  <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full tabular-nums">
                    {formatNumber(course.total_levels)} {pickText('Levels', 'स्तर', 'درجات')}
                  </span>
                </div>
                <h4 className={`text-base font-bold text-slate-900 ${fontClass}`}>
                  {pickText(course.name, course.name_hi, course.name_ur)}
                </h4>
                <p className={`text-xs text-slate-600 leading-relaxed ${fontClass}`}>
                  {pickText(course.description, course.description_hi, course.description_ur)}
                </p>
                {course.levels && (
                  <div className="pt-2 border-t border-slate-100 space-y-1">
                    <span className={`text-[11px] font-bold ${course.id === 'alima-course' ? 'text-purple-900' : 'text-emerald-950'}`}>
                      {course.id === 'alima-course'
                        ? pickText('5 Alima Progression Levels:', '5 आलिमा (बनात) क्रमिक स्तर:', 'تفصیلی ۵ درجات (شعبۂ بنات):')
                        : pickText('5 Diniyat Academic Progression Levels:', '5 दीनीयात क्रमिक स्तर:', 'تفصیلی ۵ درجات (دینیات نصاب):')}
                    </span>
                    <ul className={`text-xs space-y-1 text-slate-600 ${fontClass}`}>
                      {course.levels.map(l => (
                        <li key={l.id} className="flex items-center gap-1.5">
                          <span className={`w-1.5 h-1.5 rounded-full ${course.id === 'alima-course' ? 'bg-purple-600' : 'bg-emerald-600'}`}></span>
                          <span>{pickText(l.level_name, l.level_name_hi, l.level_name_ur)}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tab 2: Teacher Lecture Logs */}
      {activeTab === 'logs' && !nazimPerms.can_view_teacher_logs && (
        <div className="p-6 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-center gap-2.5">
          <Lock className="w-4 h-4 text-amber-700 shrink-0" />
          <span>
            {pickText(
              'Permission Not Granted: Viewing teacher lecture logs requires explicit President authorization.',
              'अनुमति नहीं: शिक्षक व्याख्यान लॉग देखने के लिए अध्यक्षीय अनुमति आवश्यक है।',
              'اجازت محدود: اساتذہ کے تدریسی لاگز دیکھنے کے لیے صدارتی منظوری درکار ہے۔'
            )}
          </span>
        </div>
      )}
      {activeTab === 'logs' && nazimPerms.can_view_teacher_logs && (
        <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
              <FileCheck className="w-4 h-4 text-emerald-700" />
              <span>
                {pickText(
                  'Daily Classroom Logs Submitted by Instructors',
                  'शिक्षकों द्वारा प्रस्तुत दैनिक कक्षा लॉग',
                  'اساتذۂ کرام کے روزانہ تدریسی لاگز'
                )}
              </span>
            </h3>
            <button
              type="button"
              onClick={handleRefreshLogs}
              disabled={refreshingLogs}
              className="px-3 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-semibold flex items-center gap-1.5 border border-emerald-200"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${refreshingLogs ? 'animate-spin' : ''}`} />
              <span>{pickText('Refresh', 'रीफ़्रेश करें', 'تازہ کریں')}</span>
            </button>
          </div>

          <div className="divide-y divide-slate-100">
            {logs.map(log => (
              <div key={log.id} className="py-4 space-y-2 text-xs sm:text-sm">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
                  <div className={`font-bold text-emerald-950 ${fontClass}`}>
                    {pickText(
                      log.class_name || log.class_id,
                      log.class_name_hi || log.class_name || log.class_id,
                      log.class_name_ur || log.class_name || log.class_id
                    )}{' '}
                    (
                    {pickText(
                      log.teacher_name || log.teacher_id,
                      log.teacher_name_hi || log.teacher_name || log.teacher_id,
                      log.teacher_name_ur || log.teacher_name || log.teacher_id
                    )}
                    )
                  </div>
                  <div className="flex flex-wrap items-center gap-3 text-slate-500 text-xs">
                    <span className="tabular-nums">{pickText('Date:', 'तिथि:', 'تاریخ:')} {formatDate(log.date)}</span>
                    <span className="tabular-nums">
                      {pickText('Duration:', 'अवधि:', 'دورانیہ:')} {formatNumber(log.duration_minutes)} {pickText('mins', 'मिनट', 'منٹ')}
                    </span>
                    <span className="font-bold text-emerald-700 tabular-nums">
                      {pickText('Attendance:', 'उपस्थिति:', 'حاضری:')} {formatNumber(log.attendance_count)} {pickText('Students', 'छात्र', 'طلبہ')}
                    </span>
                  </div>
                </div>
                <div className={`bg-slate-50 p-3 rounded-xl border border-slate-200 text-slate-700 ${fontClass}`}>
                  <strong>{pickText('Topic Covered:', 'पढ़ाया गया विषय:', 'تدریسی عنوان:')}</strong> {log.topic_covered}
                  {log.notes && (
                    <p className="text-xs text-slate-500 mt-1">
                      {pickText('Notes:', 'टिप्पणी:', 'ملاحظات:')} {log.notes}
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tab 3: Academic Admissions Review */}
      {activeTab === 'admissions' && !nazimPerms.can_review_admissions_academic && (
        <div className="p-6 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-center gap-2.5">
          <Lock className="w-4 h-4 text-amber-700 shrink-0" />
          <span>
            {pickText(
              'Permission Not Granted: Academic admission evaluation is currently disabled by the President.',
              'अनुमति नहीं: शैक्षणिक प्रवेश समीक्षा वर्तमान में अध्यक्ष द्वारा बंद की गई है।',
              'اجازت محدود: داخلوں کے تعلیمی جائزے کا اختیار صدرِ محترم کی جانب سے فی الوقت بند ہے۔'
            )}
          </span>
        </div>
      )}
      {activeTab === 'admissions' && nazimPerms.can_review_admissions_academic && (
        <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 border-b border-slate-100 pb-3">
            <div>
              <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                <User className="w-4 h-4 text-emerald-700" />
                <span>
                  {pickText(
                    'Academic Admissions Evaluation & Recommendations',
                    'शैक्षणिक प्रवेश मूल्यांकन एवं अनुशंसाएँ',
                    'شعبۂ داخلہ: علمی جانچ و تعلیمی سفارشات'
                  )}
                </span>
              </h3>
              <p className={`text-[11px] text-slate-500 mt-0.5 ${fontClass}`}>
                {pickText(
                  'Notice: Final admission acceptance/rejection is strictly reserved for the President. The Academic Dean evaluates prerequisites and submits academic recommendations.',
                  'सूचना: अंतिम प्रवेश स्वीकृति/अस्वीकृति केवल अध्यक्ष के लिए सुरक्षित है। नाज़िम-ए-तालीमात शैक्षणिक योग्यता की जाँच कर अनुशंसा प्रस्तुत करते हैं।',
                  'نوٹ: حتمی منظوری (Acceptance) یا مستردگی کا فیصلہ صرف صدرِ محترم کے دستخط سے نافذ ہوتا ہے۔ ناظمِ تعلیمات علمی قابلیت کی جانچ کے بعد سفارش پیش کرتے ہیں۔'
                )}
              </p>
            </div>
            <span className="text-[10px] font-mono font-bold bg-emerald-50 text-emerald-800 px-2.5 py-1 rounded-full border border-emerald-200">
              {pickText('ACADEMIC REVIEW SCOPE', 'शैक्षणिक समीक्षा क्षेत्र', 'تعلیمی جائزہ دائرہ کار')}
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-start text-xs sm:text-sm border-collapse">
              <thead>
                <tr className="bg-slate-100 border-b border-slate-200 text-slate-700 font-bold">
                  <th className="p-3 text-start">{pickText('Applicant & Father', 'आवेदक व पिता', 'امیدوار و ولدیت')}</th>
                  <th className="p-3 text-start">{pickText('Course & Level', 'पाठ्यक्रम व स्तर', 'کورس و درجہ')}</th>
                  <th className="p-3 text-start">{pickText('Previous Education', 'पिछली शिक्षा', 'سابقہ تعلیم')}</th>
                  <th className="p-3 text-start">{pickText('Status', 'स्थिति', 'حالت')}</th>
                  <th className="p-3 text-center">{pickText('Evaluation / Action', 'समीक्षा / अनुशंसा', 'تعلیمی جانچ / سفارش')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {admissions.map(adm => (
                  <tr key={adm.id} className="hover:bg-slate-50">
                    <td className="p-3">
                      <div className={`font-bold text-slate-900 ${fontClass}`}>{adm.applicant_name}</div>
                      <div className="text-[11px] text-slate-500">
                        {pickText('S/o', 'पिता:', 'ولد')} {adm.father_name} ({formatText(adm.phone)})
                      </div>
                      {adm.application_no && (
                        <div className="text-[10px] font-mono text-emerald-800 font-bold">{formatText(adm.application_no)}</div>
                      )}
                    </td>
                    <td className="p-3">
                      <div className={`font-medium text-emerald-950 ${fontClass}`}>{adm.course_name}</div>
                      <div className="text-[11px] text-slate-500">{adm.requested_level || pickText('General', 'सामान्य', 'عمومی')}</div>
                    </td>
                    <td className={`p-3 text-slate-600 ${fontClass}`}>
                      {adm.previous_education || '—'}
                    </td>
                    <td className="p-3">
                      <span className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                        adm.status === 'accepted' ? 'bg-emerald-100 text-emerald-800' :
                        adm.status === 'rejected' ? 'bg-red-100 text-red-800' : 'bg-amber-100 text-amber-800'
                      }`}>
                        {adm.status === 'accepted' ? pickText('Accepted', 'स्वीकृत', 'منظور شدہ') :
                         adm.status === 'rejected' ? pickText('Rejected', 'अस्वीकृत', 'مسترد شدہ') :
                         adm.status === 'under_review' ? pickText('Under Review', 'समीक्षाधीन', 'زیرِ جائزہ') : pickText('Pending', 'लंबित', 'منتظر')}
                      </span>
                    </td>
                    <td className="p-3 text-center">
                      {adm.status === 'pending' ? (
                        <button
                          onClick={() => handleAcademicReview(adm.id, 'علمی شرائط و امتحان مکمل — برائے حتمی صدارتی منظوری تجویز کردہ')}
                          className="px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-sm transition-colors"
                          title={pickText('Submit Academic Recommendation', 'शैक्षणिक अनुशंसा भेजें', 'تعلیمی سفارش جمع کرائیں')}
                        >
                          <FileCheck className="w-3.5 h-3.5" />
                          <span>{pickText('Submit Recommendation', 'अध्यक्ष को अनुशंसा भेजें', 'سفارش برائے صدارتی منظوری')}</span>
                        </button>
                      ) : adm.status === 'under_review' ? (
                        <span className="text-[11px] text-amber-800 bg-amber-50 px-2.5 py-1 rounded-full font-medium border border-amber-200">
                          {pickText('Awaiting President Decision', 'अध्यक्षीय निर्णय की प्रतीक्षा', 'صدارتی فیصلے کی منتظر')}
                        </span>
                      ) : (
                        <span className="text-[11px] text-slate-400 font-mono">
                          {pickText('Finalized', 'अंतिम रूप दिया गया', 'حتمی فیصلہ')}
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 4: Classes */}
      {activeTab === 'classes' && !nazimPerms.can_view_classes_roster && (
        <div className="p-6 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-center gap-2.5">
          <Lock className="w-4 h-4 text-amber-700 shrink-0" />
          <span>
            {pickText(
              'Permission Not Granted: Classes roster inspection is restricted by the President.',
              'अनुमति नहीं: कक्षा सूची देखना अध्यक्ष द्वारा प्रतिबंधित है।',
              'اجازت محدود: کلاسز و نظام الاوقات دیکھنے کی اجازت صدرِ محترم نے موقوف کر رکھی ہے۔'
            )}
          </span>
        </div>
      )}
      {activeTab === 'classes' && nazimPerms.can_view_classes_roster && (
        <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
              <Calendar className="w-4 h-4 text-emerald-700" />
              <span>{pickText('Online & Offline Classes Roster', 'ऑनलाइन एवं ऑफ़लाइन कक्षा सूची', 'آن لائن و حضوری کلاسز و نظام الاوقات')}</span>
            </h3>
            <span className="text-xs font-mono font-bold bg-slate-100 text-slate-700 px-2.5 py-0.5 rounded-full tabular-nums">
              {formatNumber(classesList.length)} {pickText('BATCHES', 'बैच', 'حلقے')}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {classesList.map(cls => {
              const isOnline = cls.class_type === 'online';
              return (
                <div key={cls.id} className="p-4 rounded-2xl border border-slate-200 bg-slate-50/70 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-mono font-bold bg-white px-2 py-0.5 rounded border border-slate-200">
                      {cls.id}
                    </span>
                    <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full capitalize ${
                      isOnline ? 'bg-teal-100 text-teal-850' : 'bg-amber-100 text-amber-900'
                    }`}>
                      {isOnline ? pickText('Online', 'ऑनलाइन', 'آن لائن') : pickText('Offline', 'ऑफ़लाइन', 'حضوری')}
                    </span>
                  </div>
                  <h4 className={`font-bold text-slate-900 ${fontClass}`}>
                    {pickText(cls.name, cls.name_hi, cls.name_ur)}
                  </h4>
                  <div className={`text-xs text-slate-600 ${fontClass}`}>
                    {pickText('Instructor:', 'शिक्षक:', 'استاذ صاحب:')}{' '}
                    {pickText(cls.teacher_name, cls.teacher_name, cls.teacher_name_ur)}
                  </div>
                  <div className="text-xs text-slate-600">
                    {pickText('Days:', 'दिन:', 'ایام:')}{' '}
                    {cls.schedule_days.map(localizeDay).join(language === 'ur' ? '، ' : ', ')} ({formatText(cls.schedule_time)})
                  </div>
                  <div className={`pt-2 border-t border-slate-200/80 text-[11px] text-slate-500 ${fontClass}`}>
                    {isOnline
                      ? pickText('Virtual Classroom (Secure Meet Link)', 'वर्चुअल क्लासरूम (सुरक्षित मीट लिंक)', 'ورچوئل کلاس روم (محفوظ گوگل میٹ لنک)')
                      : pickText(
                          `On-Campus (${cls.room_number || 'Main Campus'})`,
                          `कैंपस कक्ष (${cls.room_number || 'मुख्य परिसर'})`,
                          `حضوری کیمپس (${cls.room_number || 'مرکزی دارالعلوم'})`
                        )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Tab 5: Limited Prayer Announcements Only (President-Granted Permission) */}
      {activeTab === 'prayer_announcements' && nazimPerms.can_manage_prayer_announcements && (
        <div className="space-y-4">
          <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900">
            {pickText(
              'Scope Notice: Under President delegation, Nazim-e-Taleemaat may publish prayer announcements only. Calculation methods, minute offsets, and location registries remain strictly President-only.',
              'सीमा सूचना: अध्यक्ष द्वारा प्रदत्त अधिकार के अंतर्गत आप केवल नमाज़ घोषणाएँ प्रकाशित कर सकते हैं। गणना नियम व स्थान केवल अध्यक्ष के लिए सुरक्षित हैं।',
              'دائرۂ اختیار: صدارتی منظوری کے تحت ناظمِ تعلیمات صرف اعلاناتِ نماز شائع کر سکتے ہیں۔ حسابی قواعد اور مقامات میں ترمیم صرف صدرِ محترم کر سکتے ہیں۔'
            )}
          </div>
          <PrayerAnnouncementsManager
            announcements={announcements}
            annForm={annForm}
            setAnnForm={setAnnForm}
            editingAnnId={editingAnnId}
            setEditingAnnId={setEditingAnnId}
            onSubmit={handleSaveNazimAnnouncement}
            canDelete={false}
          />
        </div>
      )}
    </div>
  );
};
