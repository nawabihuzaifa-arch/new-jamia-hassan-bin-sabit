import React, { useState, useEffect } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { useAuth } from '../../context/AuthContext';
import { supabaseDataService } from '../../services/supabaseDataService';
import { OFFICIAL_COURSES, INITIAL_CLASSES } from '../../data/madrasaData';
import { ClassItem, VideoLesson, FreeTrialConfig, StudentTrialClaim, LessonAccessType, VideoStorageType } from '../../types';
import { 
  Sparkles, 
  Video, 
  Plus, 
  CheckCircle, 
  Lock, 
  Clock, 
  Trash2, 
  Edit3, 
  Eye, 
  EyeOff, 
  Settings, 
  Layers, 
  User, 
  BookOpen, 
  Check, 
  AlertCircle,
  ExternalLink,
  ShieldCheck,
  RefreshCw
} from 'lucide-react';

export const PresidentVideoLessonsTab: React.FC = () => {
  const { language, direction, fontClass, pickText, formatNumber, formatText } = useLanguage();
  const { profile, isDemoMode } = useAuth();

  const [lessons, setLessons] = useState<VideoLesson[]>([]);
  const [classesList, setClassesList] = useState<ClassItem[]>(INITIAL_CLASSES);
  const [trialConfigs, setTrialConfigs] = useState<FreeTrialConfig[]>([]);
  const [trialClaims, setTrialClaims] = useState<StudentTrialClaim[]>([]);
  const [loading, setLoading] = useState(true);
  const [confirmDeleteLessonId, setConfirmDeleteLessonId] = useState<string | null>(null);

  // Filters
  const [courseFilter, setCourseFilter] = useState<string>('all');
  const [accessFilter, setAccessFilter] = useState<'all' | LessonAccessType>('all');

  // Trial Config Form
  const [trialConfigForm, setTrialConfigForm] = useState<FreeTrialConfig>({
    id: 'ft-global-01',
    course_id: 'all',
    is_enabled: true,
    trial_duration_days: 3,
    trial_type: 'full_lesson',
    preview_limit_minutes: 10,
    terms_note: 'One-time institutional free trial granted by the President.',
    terms_note_ur: 'صدرِ جامعہ کی جانب سے مجاز ایک بار مفت آزمائشی کلاس۔',
    updated_at: new Date().toISOString()
  });

  const [configNotice, setConfigNotice] = useState<string | null>(null);
  const [lessonNotice, setLessonNotice] = useState<string | null>(null);
  const [lessonUploadStatus, setLessonUploadStatus] = useState<string | null>(null);
  const [lessonFormError, setLessonFormError] = useState<string | null>(null);

  // Modal for Adding / Editing Lesson
  const [showLessonModal, setShowLessonModal] = useState(false);
  const [editingLessonId, setEditingLessonId] = useState<string | null>(null);
  const [form, setForm] = useState({
    title: '',
    title_hi: '',
    title_ur: '',
    description: '',
    description_hi: '',
    description_ur: '',
    course_id: 'diniyat',
    level_id: 'din-lvl-1',
    subject_id: 'subj-din-aqd',
    class_id: 'cls-diniyat-online',
    teacher_name: 'Mufti Tariq Mahmood',
    teacher_name_ur: 'مفتی طارق محمود',
    video_url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4',
    storage_path: '' as string | undefined,
    storage_type: 'direct_url' as VideoStorageType,
    video_type: 'direct_url' as 'direct_url' | 'youtube' | 'vimeo' | 'uploaded',
    duration_minutes: 40,
    access_type: 'free_trial' as LessonAccessType,
    preview_duration_seconds: 600,
    publication_status: 'published' as 'published' | 'draft' | 'archived',
    related_notes_title: ''
  });

  const loadData = async () => {
    setLoading(true);
    try {
      const [vids, liveClasses] = await Promise.all([
        supabaseDataService.getVideoLessons(),
        supabaseDataService.getClasses()
      ]);
      setLessons(vids);
      if (liveClasses.length > 0) setClassesList(liveClasses);
      const configs = await supabaseDataService.getFreeTrialConfigs();
      setTrialConfigs(configs);
      if (configs.length > 0) {
        setTrialConfigForm(configs[0]);
      }
      const claims = await supabaseDataService.getAllTrialClaims();
      setTrialClaims(claims);
    } catch (err) {
      console.error('Error loading video lessons data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Save Trial Config
  const handleSaveTrialConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    setConfigNotice(null);
    try {
      const res = await supabaseDataService.updateFreeTrialConfig(
        trialConfigForm,
        profile?.role || ''
      );
      if (res.success) {
        setConfigNotice(
          pickText(
            'Free trial policies updated successfully.',
            'निःशुल्क ट्रायल नियम सफलतापूर्वक सहेजे गए।',
            'مفت آزمائشی قواعد کامیابی سے محفوظ ہو گئے۔'
          )
        );
        setTimeout(() => setConfigNotice(null), 3000);
      } else if (res.error) {
        setConfigNotice(res.error);
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Toggle Access Type directly (President Exclusive Control)
  const handleToggleAccess = async (lessonId: string, targetType: LessonAccessType) => {
    setLessonNotice(null);
    try {
      const res = await supabaseDataService.updateLessonAccessType(
        lessonId,
        targetType,
        targetType === 'free_trial' ? 600 : undefined,
        {
          id: profile?.id || '',
          role: profile?.role || '',
          full_name: profile?.full_name || 'President'
        }
      );
      if (res.success && res.lesson) {
        setLessons(prev => prev.map(l => l.id === lessonId ? res.lesson! : l));
        setLessonNotice(
          targetType === 'free_in_full'
            ? pickText(
                'Lesson granted Fully Free access under Presidential Waqf Approval.',
                'अध्यक्ष की विशेष स्वीकृति से पाठ को पूर्णतः निःशुल्क (Free in Full) किया गया।',
                'درس کو صدر کی خصوصی منظوری سے مکمل مفت (Free in Full) کر دیا گیا۔'
              )
            : targetType === 'restricted'
            ? pickText(
                'Fully Free access disabled. Lesson restricted to enrolled students and removed from Public Free catalog.',
                'पूर्ण निःशुल्क पहुँच समाप्त: पाठ केवल नामांकित छात्रों के लिए सीमित किया गया।',
                'مکمل مفت رسائی منسوخ: درس باضابطہ طلبہ کے لیے مختص کر دیا گیا اور پبلک سیکشن سے ہٹا دیا گیا۔'
              )
            : pickText(
                'Lesson switched to Free Trial mode.',
                'पाठ को निःशुल्क ट्रायल (Free Trial) मोड में बदला गया।',
                'درس کو محدود مدتی مفت آزمائش (Free Trial) میں تبدیل کر دیا گیا۔'
              )
        );
        setTimeout(() => setLessonNotice(null), 4000);
      } else if (!res.success) {
        setLessonNotice(res.error || pickText('Access update failed', 'पहुँच अपडेट विफल', 'رسائی کی تبدیلی ناکام'));
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Delete Lesson
  const handleDeleteLesson = async (lessonId: string) => {
    try {
      const res = await supabaseDataService.deleteVideoLesson(lessonId, { id: profile?.id || '', role: profile?.role || '' });
      setConfirmDeleteLessonId(null);
      if (res.success) {
        setLessons(prev => prev.filter(l => l.id !== lessonId));
      } else if (res.error) {
        setLessonNotice(res.error);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const resetLessonForm = () => {
    setEditingLessonId(null);
    setLessonFormError(null);
    setLessonUploadStatus(null);
    setForm({
      title: '',
      title_hi: '',
      title_ur: '',
      description: '',
      description_hi: '',
      description_ur: '',
      course_id: 'diniyat',
      level_id: 'din-lvl-1',
      subject_id: 'subj-din-aqd',
      class_id: 'cls-diniyat-online',
      teacher_name: 'Mufti Tariq Mahmood',
      teacher_name_ur: 'مفتی طارق محمود',
      video_url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4',
      storage_path: '',
      storage_type: 'direct_url',
      video_type: 'direct_url',
      duration_minutes: 40,
      access_type: 'free_trial',
      preview_duration_seconds: 600,
      publication_status: 'published',
      related_notes_title: ''
    });
  };

  const handleOpenEditLesson = (les: VideoLesson) => {
    setEditingLessonId(les.id);
    setLessonFormError(null);
    setLessonUploadStatus(null);
    setForm({
      title: les.title || '',
      title_hi: les.title_hi || '',
      title_ur: les.title_ur || '',
      description: les.description || '',
      description_hi: les.description_hi || '',
      description_ur: les.description_ur || '',
      course_id: les.course_id || 'diniyat',
      level_id: les.level_id || 'din-lvl-1',
      subject_id: les.subject_id || 'subj-din-aqd',
      class_id: les.class_id || 'cls-diniyat-online',
      teacher_name: les.teacher_name || 'Mufti Tariq Mahmood',
      teacher_name_ur: les.teacher_name_ur || 'مفتی طارق محمود',
      video_url: les.video_url || '',
      storage_path: les.storage_path || '',
      storage_type: les.storage_type || 'direct_url',
      video_type: les.video_type || 'direct_url',
      duration_minutes: les.duration_minutes || 40,
      access_type: les.access_type || 'free_trial',
      preview_duration_seconds: les.preview_duration_seconds || 600,
      publication_status: les.publication_status || 'published',
      related_notes_title: les.related_notes_title || ''
    });
    setShowLessonModal(true);
  };

  const handleLessonVideoFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setLessonFormError(null);
    const res = await supabaseDataService.validateAndUploadVideoFile(file);
    if (!res.success || !res.video_url) {
      setLessonFormError(res.error || pickText('Video upload failed.', 'वीडियो अपलोड विफल रहा।', 'ویڈیو اپ لوڈ ناکام رہا۔'));
      return;
    }
    setForm(prev => ({
      ...prev,
      video_url: res.video_url!,
      storage_path: res.storage_path,
      storage_type: res.storage_type,
      video_type: 'uploaded'
    }));
    setLessonUploadStatus(res.cloud_notice || res.file_name);
  };

  // Save Lesson Form
  const handleSaveLesson = async (e: React.FormEvent) => {
    e.preventDefault();
    setLessonFormError(null);
    try {
      const res = await supabaseDataService.saveVideoLesson(
        {
          id: editingLessonId || undefined,
          title: form.title || form.title_ur,
          title_hi: form.title_hi || undefined,
          title_ur: form.title_ur || form.title,
          description: form.description,
          description_hi: form.description_hi || undefined,
          description_ur: form.description_ur,
          course_id: form.course_id,
          level_id: form.level_id,
          subject_id: form.subject_id,
          class_id: form.class_id,
          teacher_name: form.teacher_name,
          teacher_name_ur: form.teacher_name_ur,
          video_url: form.video_url,
          storage_path: form.storage_path || undefined,
          storage_type: form.storage_type,
          video_type: form.video_type,
          duration_minutes: form.duration_minutes,
          duration_formatted: `${form.duration_minutes}:00`,
          access_type: form.access_type,
          preview_duration_seconds: form.preview_duration_seconds,
          publication_status: form.publication_status,
          related_notes_title: form.related_notes_title || undefined
        },
        {
          id: profile?.id || '',
          role: profile?.role || '',
          full_name: profile?.full_name || 'President'
        }
      );

      if (res.success) {
        setShowLessonModal(false);
        resetLessonForm();
        setLessonNotice(
          editingLessonId
            ? pickText('Video lesson updated successfully.', 'वीडियो पाठ सफलतापूर्वक अपडेट किया गया।', 'ویڈیو سبق کامیابی سے اپ ڈیٹ ہو گیا۔')
            : pickText('New video lesson added successfully.', 'नया वीडियो पाठ सफलतापूर्वक जोड़ा गया।', 'نیا ویڈیو سبق کامیابی سے شامل ہو گیا۔')
        );
        setTimeout(() => setLessonNotice(null), 4000);
        loadData();
      } else if (res.error) {
        setLessonFormError(res.error);
      }
    } catch (err: any) {
      setLessonFormError(err?.message || 'Error saving video lesson.');
    }
  };

  // Filtered lessons
  const filteredLessons = lessons.filter(l => {
    if (courseFilter !== 'all' && l.course_id !== courseFilter) return false;
    if (accessFilter !== 'all' && l.access_type !== accessFilter) return false;
    return true;
  });

  return (
    <div dir={direction} className={`space-y-8 animate-in fade-in duration-300 ${fontClass}`}>
      {/* Tab Header Banner */}
      <div className="bg-gradient-to-r from-emerald-950 via-teal-900 to-emerald-900 text-white p-6 sm:p-8 rounded-3xl shadow-xl border-b-4 border-gold-500 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className={`inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-emerald-800 text-gold-300 border border-gold-500/40 text-xs font-bold ${fontClass}`}>
            <Sparkles className="w-3.5 h-3.5 text-gold-400" />
            <span>{pickText('PRESIDENTIAL ACADEMIC AUTHORITY', 'अध्यक्षीय शैक्षणिक अधिकार', 'صدرِ جامعہ کا تعلیمی اختیار')}</span>
          </div>
          <h2 className={`text-2xl sm:text-3xl font-bold text-white ${fontClass}`}>
            {pickText(
              'Video Classes & Free Trial Management',
              'वीडियो कक्षाएँ एवं निःशुल्क ट्रायल प्रबंधन',
              'ویڈیو اسباق، مفت کلاسز اور ٹرائل کنٹرول'
            )}
          </h2>
          <p className={`text-xs sm:text-sm text-emerald-100 ${fontClass}`}>
            {pickText(
              'Master controls for video lesson libraries, marking fully free lectures, and configuring one-time student trials.',
              'सभी 8 पाठ्यक्रमों के वीडियो पाठों, पूर्णतः निःशुल्क व्याख्यानों और एक-बार के छात्र ट्रायल नियमों का मुख्य नियंत्रण।',
              'تمام ۸ کورسز اور درجات کے ویڈیو اسباق کی تنظیم، مکمل مفت دروس کی تخصیص اور ایک بار مفت آزمائش کے ضوابط۔'
            )}
          </p>
        </div>

        <button
          onClick={() => {
            resetLessonForm();
            setShowLessonModal(true);
          }}
          className={`px-5 py-2.5 rounded-xl bg-gold-500 hover:bg-gold-600 text-slate-950 font-bold text-xs sm:text-sm shadow-lg flex items-center justify-center gap-2 shrink-0 ${fontClass}`}
        >
          <Plus className="w-4 h-4 text-slate-950" />
          <span>{pickText('Add Video Lesson', 'नया वीडियो पाठ जोड़ें', 'نیا ویڈیو سبق شامل کریں')}</span>
        </button>
      </div>

      {/* Presidential Authority & Fully Free Control Policy Banner */}
      <div className="bg-amber-50/90 border border-amber-200 rounded-3xl p-5 flex items-start gap-3.5 shadow-sm">
        <ShieldCheck className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
        <div className="space-y-1 text-xs">
          <div className={`font-bold text-amber-950 text-sm flex items-center gap-2 ${fontClass}`}>
            <span>
              {pickText(
                'Presidential Access Control: "Fully Free" Access Governance',
                'अध्यक्षीय पहुँच नियंत्रण: "पूर्णतः निःशुल्क" (Free in Full) संचालन',
                'ضابطۂ صدارت: "مکمل مفت" (Free in Full) کا اختیار صرف صدرِ جامعہ کے پاس ہے'
              )}
            </span>
          </div>
          <p className={`text-amber-900 leading-relaxed ${fontClass}`}>
            {pickText(
              'The "Fully Free" designation is strictly a President-controlled access setting, not an automatic entitlement. When enabled by the President, the lecture is accessible without payment in the Free Lessons catalog. When disabled by the President, it is immediately revoked from the Free Lessons section and restricted to enrolled students. Faculty members cannot modify this presidential permission.',
              '"पूर्णतः निःशुल्क" विकल्प केवल अध्यक्ष द्वारा नियंत्रित सेटिंग है। अध्यक्ष द्वारा सक्रिय करने पर पाठ बिना शुल्क के निःशुल्क पाठ अनुभाग में उपलब्ध होता है। रद्द करने पर इसे तुरंत हटाकर केवल नामांकित छात्रों तक सीमित कर दिया जाता है।',
              'کسی بھی درس کو "مکمل مفت" قرار دینا از خود یا مستقل فیصلہ نہیں ہے بلکہ یہ صدرِ جامعہ کی خصوصی صوابدید اور وقفِ عام کے تحت ہے۔ جب صدر کسی درس کو "مکمل مفت" کرتے ہیں تو وہ بغیر فیس کے دستیاب ہو جاتا ہے۔ جب صدر اسے منسوخ کرتے ہیں تو درس فوراً "مفت اسباق" کے سیکشن سے ہٹا دیا جاتا ہے اور صرف باضابطہ رجسٹرڈ طلبہ کے لیے محفوظ رہتا ہے۔ اساتذہ یا دیگر عملہ اس اختیار کو تبدیل نہیں کر سکتے۔'
            )}
          </p>
        </div>
      </div>

      {/* Backend & Persistence Status Badge */}
      <div className="bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2">
          <span className={`w-2.5 h-2.5 rounded-full ${isDemoMode ? 'bg-amber-500 animate-pulse' : 'bg-emerald-500'}`}></span>
          <span className={`font-bold text-slate-700 ${fontClass}`}>
            {pickText('Persistence Status:', 'संग्रहण स्थिति:', 'اسٹوریج کیفیت:')}
          </span>
          <span className={`text-slate-600 ${fontClass}`}>
            {isDemoMode
              ? pickText(
                  'Browser Session Storage Active (Preview Mode) — Cloud schema awaiting Production SQL approval',
                  'ब्राउज़र सत्र संग्रहण सक्रिय (प्रीव्यू मोड) — क्लाउड तालिका अनुमोदन की प्रतीक्षा में',
                  'براؤزر سیشن اسٹوریج فعال (پیش نظارہ موڈ) — کلاؤڈ مائیگریشن منظوری کی منتظر ہے'
                )
              : pickText(
                  'Authenticated Session Active — Video catalog synced with browser persistence until cloud SQL approval',
                  'सत्यापित सत्र सक्रिय — क्लाउड तालिका अनुमोदन तक स्थानीय कैटलॉग सक्रिय',
                  'مصدقہ سیشن فعال — کلاؤڈ ٹیبل کی منظوری تک مقامی کیٹلاگ فعال ہے'
                )}
          </span>
        </div>
        <div className="text-[11px] font-mono text-slate-500 bg-white px-2.5 py-1 rounded-lg border border-slate-200">
          Target: public.video_lessons
        </div>
      </div>

      {/* Trial Policy Config */}
      <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-6">
        <div className="flex items-center justify-between border-b border-slate-100 pb-4">
          <div className="space-y-1">
            <h3 className={`font-bold text-slate-900 text-base flex items-center gap-2 ${fontClass}`}>
              <Settings className="w-5 h-5 text-emerald-700" />
              <span>
                {pickText(
                  'One-Time Free Trial Policy',
                  'एक-बार निःशुल्क ट्रायल नीति',
                  'ایک بار مفت آزمائش کے ادارتی ضوابط'
                )}
              </span>
            </h3>
            <p className="text-xs text-slate-500">
              {pickText(
                'Configure whether prospective students can experience trial classes and set the trial access duration.',
                'नए छात्रों के लिए निःशुल्क ट्रायल कक्षा की अनुमति और अवधि निर्धारित करें।',
                'نئے امیدوار طلبہ کے لیے مقررہ مدت تک مفت آزمائشی کلاس کی اجازت و دورانیہ'
              )}
            </p>
          </div>

          <div className="flex items-center gap-2">
            {configNotice && (
              <span className="text-xs text-emerald-700 font-bold bg-emerald-50 px-3 py-1 rounded-xl border border-emerald-200">
                {configNotice}
              </span>
            )}
          </div>
        </div>

        <form onSubmit={handleSaveTrialConfig} className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
          <div>
            <label className={`block text-xs font-bold text-slate-700 mb-1 ${fontClass}`}>
              {pickText('Trial Status:', 'ट्रायल स्थिति:', 'مفت آزمائش کی اجازت:')}
            </label>
            <select
              value={trialConfigForm.is_enabled ? 'enabled' : 'disabled'}
              onChange={(e) => setTrialConfigForm({ ...trialConfigForm, is_enabled: e.target.value === 'enabled' })}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-bold"
            >
              <option value="enabled">{pickText('Enabled Globally', 'वैश्विक रूप से सक्रिय', 'فعال (Enabled Globally)')}</option>
              <option value="disabled">{pickText('Paused', 'रोका गया (Paused)', 'معطل (Paused)')}</option>
            </select>
          </div>

          <div>
            <label className={`block text-xs font-bold text-slate-700 mb-1 ${fontClass}`}>
              {pickText('Trial Duration (Days):', 'ट्रायल अवधि (दिन):', 'ٹرائل دورانیہ (دن):')}
            </label>
            <select
              value={trialConfigForm.trial_duration_days}
              onChange={(e) => setTrialConfigForm({ ...trialConfigForm, trial_duration_days: Number(e.target.value) })}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-bold font-mono"
            >
              <option value={1}>{formatNumber(1)} {pickText('Day', 'दिन', 'دن')}</option>
              <option value={3}>{formatNumber(3)} {pickText('Days (Recommended)', 'दिन (अनुशंसित)', 'دن (تجویز کردہ)')}</option>
              <option value={7}>{formatNumber(7)} {pickText('Days', 'दिन', 'دن')}</option>
              <option value={14}>{formatNumber(14)} {pickText('Days', 'दिन', 'دن')}</option>
            </select>
          </div>

          <div>
            <label className={`block text-xs font-bold text-slate-700 mb-1 ${fontClass}`}>
              {pickText('Preview Limit (Minutes):', 'पूर्वावलोकन सीमा (मिनट):', 'ویڈیو پیش نظارہ حد (منٹ):')}
            </label>
            <input
              type="number"
              value={trialConfigForm.preview_limit_minutes}
              onChange={(e) => setTrialConfigForm({ ...trialConfigForm, preview_limit_minutes: Number(e.target.value) })}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-mono font-bold"
            />
          </div>

          <div>
            <button
              type="submit"
              className={`w-full py-2.5 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white text-xs font-bold transition-all shadow ${fontClass}`}
            >
              {pickText('Save Policy', 'नियम सहेजें', 'قواعد محفوظ کریں')}
            </button>
          </div>
        </form>

        {/* Trial Claims Audit Counter */}
        <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2">
            <User className="w-4 h-4 text-emerald-700" />
            <span className={`text-slate-700 ${fontClass}`}>
              {pickText('Total Recorded Trial Claims:', 'कुल दर्ज ट्रायल आवेदन:', 'کل موصول شدہ مفت آزمائشی درخواستیں:')}
            </span>
            <span className="font-mono font-bold bg-white px-2 py-0.5 rounded border border-slate-200 text-emerald-800 tabular-nums">
              {formatNumber(trialClaims.length)} {pickText('Claims', 'दावे', 'درخواستیں')}
            </span>
          </div>

          <div className="text-[11px] font-mono text-slate-500">
            {pickText(
              'Active trials expire automatically after policy duration.',
              'नीति अवधि समाप्त होने पर सक्रिय ट्रायल स्वतः समाप्त हो जाते हैं।',
              'مقررہ مدت مکمل ہونے پر آزمائشی رسائی خودکار ختم ہو جاتی ہے۔'
            )}
          </div>
        </div>
      </div>

      {/* Video Lessons Master List */}
      <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
          <div>
            <h3 className={`font-bold text-slate-900 text-base flex items-center gap-2 ${fontClass}`}>
              <Video className="w-5 h-5 text-emerald-700" />
              <span>{pickText('Master Video Lessons Catalog', 'सभी पाठ्यक्रमों के वीडियो पाठ सूची', 'تمام کورسز و درجات کے ویڈیو اسباق')}</span>
            </h3>
            <p className="text-xs text-slate-500">
              {pickText(
                'President retains authority to classify any lesson as Fully Free, Free Trial, or Restricted.',
                'किसी भी पाठ को पूर्ण निःशुल्क, निःशुल्क ट्रायल या सीमित के रूप में वर्गीकृत करने का अधिकार अध्यक्ष के पास है।',
                'ہر سبق کی رسائی (مفت مکمل / آزمائش / باضابطہ) تبدیل کرنے کا اختیار صدرِ جامعہ کے پاس ہے'
              )}
            </p>
          </div>

          {lessonNotice && (
            <span className="text-xs text-emerald-700 font-bold bg-emerald-50 px-3 py-1 rounded-xl border border-emerald-200">
              {lessonNotice}
            </span>
          )}
        </div>

        {/* Filter Bar */}
        <div className="flex flex-wrap items-center gap-3">
          <select
            value={courseFilter}
            onChange={(e) => setCourseFilter(e.target.value)}
            className={`px-3 py-2 rounded-xl border border-slate-300 text-xs font-bold ${fontClass}`}
          >
            <option value="all">{pickText('All Courses', 'सभी पाठ्यक्रम', 'تمام کورسز (All Courses)')}</option>
            {OFFICIAL_COURSES.map(c => (
              <option key={c.id} value={c.id}>{pickText(c.name, c.name_hi, c.name_ur)}</option>
            ))}
          </select>

          <select
            value={accessFilter}
            onChange={(e) => setAccessFilter(e.target.value as any)}
            className={`px-3 py-2 rounded-xl border border-slate-300 text-xs font-bold ${fontClass}`}
          >
            <option value="all">{pickText('All Access Types', 'सभी प्रकार', 'تمام اقسام (All Access)')}</option>
            <option value="free_in_full">{pickText('Free in Full', 'पूर्ण निःशुल्क (Free in Full)', 'مفت مکمل (Free in Full)')}</option>
            <option value="free_trial">{pickText('Free Trial', 'निःशुल्क ट्रायल (Free Trial)', 'مفت آزمائش (Free Trial)')}</option>
            <option value="restricted">{pickText('Restricted (Enrolled)', 'केवल नामांकित (Restricted)', 'باضابطہ کلاس (Restricted)')}</option>
          </select>
        </div>

        {/* Lessons Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-start text-xs">
            <thead className={`bg-slate-50 border-b border-slate-200 text-slate-600 ${fontClass}`}>
              <tr>
                <th className="py-3 px-4 text-start">#</th>
                <th className="py-3 px-4 text-start">{pickText('Title', 'पाठ का शीर्षक', 'عنوان درس')}</th>
                <th className="py-3 px-4 text-start">{pickText('Class', 'कक्षा', 'کورس و کلاس')}</th>
                <th className="py-3 px-4 text-start">{pickText('Teacher', 'शिक्षक', 'استاذ')}</th>
                <th className="py-3 px-4 text-start">{pickText('Duration', 'अवधि', 'دورانیہ')}</th>
                <th className="py-3 px-4 text-start">{pickText('Access', 'पहुँच', 'موجودہ رسائی')}</th>
                <th className="py-3 px-4 text-end">{pickText('Actions', 'कार्रवाई', 'اختیارات')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-400">
                    {pickText('Loading video lessons...', 'वीडियो पाठ लोड हो रहे हैं...', 'ویڈیو اسباق لوڈ ہو رہے ہیں...')}
                  </td>
                </tr>
              ) : filteredLessons.map((les) => (
                <tr key={les.id} className="hover:bg-slate-50/70 transition-colors">
                  <td className="py-3.5 px-4 font-mono font-bold text-slate-500 tabular-nums">
                    #{formatNumber(les.lesson_number)}
                  </td>
                  <td className="py-3.5 px-4">
                    <div className={`font-bold text-slate-900 text-sm ${fontClass}`}>
                      {pickText(les.title, les.title_hi, les.title_ur)}
                    </div>
                  </td>
                  <td className="py-3.5 px-4">
                    <span className="font-mono text-[11px] bg-slate-100 text-slate-700 px-2 py-0.5 rounded border border-slate-200">
                      {les.class_id}
                    </span>
                  </td>
                  <td className={`py-3.5 px-4 text-slate-700 ${fontClass}`}>
                    {pickText(
                      les.teacher_name,
                      les.teacher_name_hi || les.teacher_name,
                      les.teacher_name_ur || les.teacher_name
                    )}
                  </td>
                  <td className="py-3.5 px-4 font-mono text-slate-600 tabular-nums">
                    {formatText(les.duration_formatted)}
                  </td>
                  <td className="py-3.5 px-4">
                    {/* President Access Mode Controller */}
                    <div className="space-y-1.5">
                      {les.access_type === 'free_in_full' ? (
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300 ${fontClass}`}>
                            <CheckCircle className="w-3 h-3 text-emerald-600" />
                            <span>{pickText('Free in Full (Approved)', 'पूर्ण निःशुल्क (स्वीकृत)', 'مفت مکمل (منظور شدہ)')}</span>
                          </span>
                          <button
                            onClick={() => handleToggleAccess(les.id, 'restricted')}
                            className={`px-2 py-0.5 rounded text-[10px] font-bold bg-rose-50 text-rose-700 hover:bg-rose-100 border border-rose-200 transition-all shadow-sm ${fontClass}`}
                            title={pickText('Disable Fully Free access', 'निःशुल्क पहुँच समाप्त करें', 'مفت رسائی منسوخ کریں')}
                          >
                            {pickText('Revoke Free', 'निःशुल्क रद्द करें', 'مفت منسوخ کریں')}
                          </button>
                        </div>
                      ) : les.access_type === 'free_trial' ? (
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-300 ${fontClass}`}>
                            <Clock className="w-3 h-3 text-amber-600" />
                            <span>{pickText('Free Trial', 'निःशुल्क ट्रायल', 'مفت آزمائش')}</span>
                          </span>
                          <button
                            onClick={() => handleToggleAccess(les.id, 'free_in_full')}
                            className={`px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-600 text-white hover:bg-emerald-700 shadow-sm transition-all ${fontClass}`}
                          >
                            {pickText('President: Make Free', 'अध्यक्ष: पूर्ण निःशुल्क करें', 'صدر: مفت مکمل کریں')}
                          </button>
                          <button
                            onClick={() => handleToggleAccess(les.id, 'restricted')}
                            className={`px-1.5 py-0.5 rounded text-[10px] text-slate-500 hover:bg-slate-100 ${fontClass}`}
                          >
                            {pickText('Restrict', 'सीमित करें', 'باضابطہ')}
                          </button>
                        </div>
                      ) : (
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700 border border-slate-300 ${fontClass}`}>
                            <Lock className="w-3 h-3 text-slate-500" />
                            <span>{pickText('Restricted (Enrolled)', 'केवल नामांकित', 'باضابطہ طلبہ (Restricted)')}</span>
                          </span>
                          <button
                            onClick={() => handleToggleAccess(les.id, 'free_in_full')}
                            className={`px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-700 text-white hover:bg-emerald-800 shadow-sm transition-all ${fontClass}`}
                          >
                            {pickText('President: Make Free', 'अध्यक्ष: पूर्ण निःशुल्क करें', 'صدر: مفت مکمل کریں')}
                          </button>
                          <button
                            onClick={() => handleToggleAccess(les.id, 'free_trial')}
                            className={`px-1.5 py-0.5 rounded text-[10px] text-amber-700 hover:bg-amber-50 ${fontClass}`}
                          >
                            {pickText('Trial', 'ट्रायल', 'ٹرائل')}
                          </button>
                        </div>
                      )}
                    </div>
                  </td>
                  <td className="py-3.5 px-4 text-end">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleOpenEditLesson(les)}
                        className="p-1.5 rounded-lg text-slate-500 hover:text-amber-700 hover:bg-amber-50 transition-all"
                        title={pickText('Edit Lesson', 'पाठ संपादित करें', 'سبق میں ترمیم')}
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      {confirmDeleteLessonId === les.id ? (
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleDeleteLesson(les.id)}
                            className="px-2 py-0.5 bg-rose-600 text-white rounded text-[10px] font-bold"
                          >
                            {pickText('Confirm', 'पुष्टि', 'حذف')}
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteLessonId(null)}
                            className="px-2 py-0.5 bg-slate-200 text-slate-700 rounded text-[10px]"
                          >
                            {pickText('Cancel', 'रद्द', 'نہیں')}
                          </button>
                        </div>
                      ) : (
                        <button
                          onClick={() => setConfirmDeleteLessonId(les.id)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-all"
                          title={pickText('Delete Lesson', 'पाठ हटाएँ', 'سبق حذف کریں')}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal for Adding / Editing Lesson */}
      {showLessonModal && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto">
          <div dir={direction} className={`bg-white rounded-3xl border border-slate-200 max-w-2xl w-full p-6 space-y-4 shadow-2xl relative my-8 ${fontClass}`}>
            <h3 className={`text-lg font-bold text-slate-900 border-b border-slate-100 pb-2 ${fontClass}`}>
              {editingLessonId
                ? pickText('Edit Video Lesson', 'वीडियो पाठ संपादित करें', 'ویڈیو سبق میں ترمیم کریں')
                : pickText('Add New Video Lesson', 'नया वीडियो पाठ जोड़ें', 'نیا ویڈیو درس شامل فرمائیں')}
            </h3>

            {lessonFormError && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 font-semibold">
                {lessonFormError}
              </div>
            )}

            <form onSubmit={handleSaveLesson} className="space-y-3 text-xs max-h-[75vh] overflow-y-auto pe-1">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-slate-700 font-urdu mb-1">
                    {pickText('Lesson Title (Urdu) *', 'पाठ का शीर्षक (उर्दू) *', 'عنوان درس (اردو) *')}
                  </label>
                  <input
                    type="text"
                    required
                    dir="rtl"
                    value={form.title_ur}
                    onChange={(e) => setForm({ ...form, title_ur: e.target.value })}
                    placeholder="مثال: مقدمۂ علم الصرف و اوزان"
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 font-urdu focus:outline-none focus:border-emerald-600"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 mb-1">
                    {pickText('Title (English)', 'शीर्षक (अंग्रेज़ी)', 'عنوان (انگریزی)')}
                  </label>
                  <input
                    type="text"
                    value={form.title}
                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                    placeholder="e.g. Introduction to Arabic Morphology"
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:outline-none focus:border-emerald-600"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 mb-1">
                    {pickText('Title (Hindi)', 'शीर्षक (हिन्दी)', 'عنوان (ہندی)')}
                  </label>
                  <input
                    type="text"
                    value={form.title_hi}
                    onChange={(e) => setForm({ ...form, title_hi: e.target.value })}
                    placeholder="उदा. अरबी सर्फ़ परिचय"
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 font-hindi focus:outline-none focus:border-emerald-600"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-slate-700 mb-1">
                    {pickText('Description (English)', 'विवरण (अंग्रेज़ी)', 'تفصیل (انگریزی)')}
                  </label>
                  <textarea
                    rows={2}
                    value={form.description}
                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                    className="w-full p-2 rounded-xl border border-slate-300 focus:outline-none focus:border-emerald-600"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 mb-1">
                    {pickText('Description (Hindi)', 'विवरण (हिन्दी)', 'تفصیل (ہندی)')}
                  </label>
                  <textarea
                    rows={2}
                    value={form.description_hi}
                    onChange={(e) => setForm({ ...form, description_hi: e.target.value })}
                    className="w-full p-2 rounded-xl border border-slate-300 font-hindi focus:outline-none focus:border-emerald-600"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 mb-1">
                    {pickText('Description (Urdu)', 'विवरण (उर्दू)', 'تفصیل (اردو)')}
                  </label>
                  <textarea
                    rows={2}
                    dir="rtl"
                    value={form.description_ur}
                    onChange={(e) => setForm({ ...form, description_ur: e.target.value })}
                    className="w-full p-2 rounded-xl border border-slate-300 font-urdu focus:outline-none focus:border-emerald-600"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className={`block text-slate-700 mb-1 ${fontClass}`}>
                    {pickText('Course:', 'पाठ्यक्रम:', 'کورس:')}
                  </label>
                  <select
                    value={form.course_id}
                    onChange={(e) => setForm({ ...form, course_id: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300"
                  >
                    {OFFICIAL_COURSES.map(c => (
                      <option key={c.id} value={c.id}>{pickText(c.name, c.name_hi, c.name_ur)}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className={`block text-slate-700 mb-1 ${fontClass}`}>
                    {pickText('Class / Batch:', 'कक्षा / बैच:', 'کلاس / بیچ:')}
                  </label>
                  <select
                    value={form.class_id}
                    onChange={(e) => setForm({ ...form, class_id: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 font-mono text-xs"
                  >
                    {classesList.map(cls => (
                      <option key={cls.id} value={cls.id}>{pickText(cls.name, cls.name_hi, cls.name_ur)}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 mb-1">
                    {pickText('Video Stream Link (MP4 / YouTube):', 'वीडियो स्ट्रीम लिंक (MP4 / YouTube):', 'ویڈیو لنک (MP4 / YouTube):')}
                  </label>
                  <input
                    type="text"
                    required
                    value={form.video_url}
                    onChange={(e) => setForm({ ...form, video_url: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 font-mono"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 mb-1">
                    {pickText('Or Upload Video File (MP4 / WebM):', 'या वीडियो फ़ाइल अपलोड करें (MP4 / WebM):', 'یا ویڈیو فائل اپ لوڈ کریں (MP4 / WebM):')}
                  </label>
                  <input
                    type="file"
                    accept="video/mp4,video/webm,video/ogg,video/quicktime"
                    onChange={handleLessonVideoFileUpload}
                    className="w-full px-3 py-1.5 rounded-xl border border-slate-300 bg-slate-50"
                  />
                  {lessonUploadStatus && (
                    <span className="text-[10px] text-amber-700 block mt-1">{lessonUploadStatus}</span>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className={`block text-slate-700 mb-1 font-bold ${fontClass}`}>
                    {pickText('Access Mode (President Control):', 'पहुँच मोड (अध्यक्ष नियंत्रण):', 'رسائی کا موڈ (صدرِ جامعہ کا اختیار):')}
                  </label>
                  <select
                    value={form.access_type}
                    onChange={(e) => setForm({ ...form, access_type: e.target.value as any })}
                    className={`w-full px-3 py-2 rounded-xl border border-slate-300 text-xs ${fontClass}`}
                  >
                    <option value="free_in_full">
                      {pickText('Free in Full — Public Open Access', 'Free in Full — पूर्णतः निःशुल्क (सार्वजनिक)', 'Free in Full — صدرِ جامعہ کی منظوری سے مکمل مفت')}
                    </option>
                    <option value="free_trial">
                      {pickText('Free Trial — Limited Trial', 'Free Trial — सीमित अवधि ट्रायल', 'Free Trial — محدود مدتی مفت آزمائش')}
                    </option>
                    <option value="restricted">
                      {pickText('Restricted — Enrolled Students Only', 'Restricted — केवल नामांकित छात्र', 'Restricted — باضابطہ داخلہ شدہ طلبہ')}
                    </option>
                  </select>
                </div>

                <div>
                  <label className={`block text-slate-700 mb-1 ${fontClass}`}>
                    {pickText('Duration (Minutes):', 'अवधि (मिनट):', 'دورانیہ (منٹ):')}
                  </label>
                  <input
                    type="number"
                    value={form.duration_minutes}
                    onChange={(e) => setForm({ ...form, duration_minutes: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 font-mono"
                  />
                </div>
              </div>

              <div className="pt-3 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setShowLessonModal(false);
                    resetLessonForm();
                  }}
                  className="px-4 py-2 rounded-xl bg-slate-100 text-slate-600"
                >
                  {pickText('Cancel', 'रद्द करें', 'منسوخ')}
                </button>
                <button
                  type="submit"
                  className={`px-5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold ${fontClass}`}
                >
                  {editingLessonId
                    ? pickText('Save Changes', 'परिवर्तन सहेजें', 'تبدیلیاں محفوظ کریں')
                    : pickText('Save Lesson', 'पाठ सहेजें', 'محفوظ کریں')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
