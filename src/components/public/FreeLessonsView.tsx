import React, { useState, useEffect } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { useAuth } from '../../context/AuthContext';
import { supabaseDataService } from '../../services/supabaseDataService';
import { OFFICIAL_COURSES } from '../../data/madrasaData';
import { VideoLesson, BookItem, StudentTrialClaim } from '../../types';
import { VideoLessonPlayer } from '../classroom/VideoLessonPlayer';
import { 
  Sparkles, 
  Play, 
  CheckCircle, 
  BookOpen, 
  Clock, 
  User, 
  Filter, 
  ShieldCheck, 
  Lock, 
  ExternalLink, 
  Layers, 
  Video, 
  X, 
  Calendar,
  AlertCircle
} from 'lucide-react';

interface FreeLessonsViewProps {
  onOpenAdmission?: (courseId?: string) => void;
  onOpenClassRoom?: (classId: string) => void;
}

export const FreeLessonsView: React.FC<FreeLessonsViewProps> = ({
  onOpenAdmission
}) => {
  const { language, direction, fontClass, pickText, formatNumber } = useLanguage();
  const { profile } = useAuth();

  const [lessons, setLessons] = useState<VideoLesson[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [selectedCourse, setSelectedCourse] = useState<string>('all');
  const [selectedAccessType, setSelectedAccessType] = useState<'all' | 'free_in_full' | 'free_trial'>('all');

  // Active playing lesson modal
  const [activeLesson, setActiveLesson] = useState<VideoLesson | null>(null);

  // Free Trial State
  const [showTrialModal, setShowTrialModal] = useState(false);
  const [trialTargetLesson, setTrialTargetLesson] = useState<VideoLesson | null>(null);
  const [applicantName, setApplicantName] = useState(profile?.full_name || '');
  const [applicantEmail, setApplicantEmail] = useState(profile?.email || '');
  const [trialSuccessNotice, setTrialSuccessNotice] = useState<string | null>(null);
  const [trialErrorNotice, setTrialErrorNotice] = useState<string | null>(null);
  const [activeClaims, setActiveClaims] = useState<StudentTrialClaim[]>([]);

  // Load Lessons and Trial status
  const loadLessons = async () => {
    setLoading(true);
    try {
      const data = await supabaseDataService.getPublicFreeLessons({
        course_id: selectedCourse,
        access_type: selectedAccessType
      });
      setLessons(data);
      const claims = await supabaseDataService.getAllTrialClaims();
      setActiveClaims(claims);
    } catch (err) {
      console.error('Failed to load free lessons:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadLessons();
  }, [selectedCourse, selectedAccessType]);

  // Filtered List
  const filteredLessons = lessons.filter((les) => {
    if (les.access_type === 'restricted') {
      return false;
    }
    if (les.access_type === 'free_in_full' && les.president_approved_free === false) {
      return false;
    }
    if (selectedCourse !== 'all' && les.course_id !== selectedCourse) {
      return false;
    }
    if (selectedAccessType !== 'all' && les.access_type !== selectedAccessType) {
      return false;
    }
    return true;
  });

  const handleClaimTrialSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!applicantName.trim()) {
      setTrialErrorNotice(
        pickText(
          'Please provide your name to register your one-time trial.',
          'एक बार का ट्रायल पंजीकृत करने के लिए कृपया अपना नाम दर्ज करें।',
          'مفت آزمائشی رسائی کے لیے اپنا نام درج فرمائیں۔'
        )
      );
      return;
    }
    if (!trialTargetLesson) return;

    setTrialErrorNotice(null);
    try {
      const res = await supabaseDataService.claimFreeTrial(
        {
          id: profile?.id || `guest-${Date.now()}`,
          full_name: applicantName,
          email: applicantEmail
        },
        {
          type: 'lesson',
          id: trialTargetLesson.id,
          title: trialTargetLesson.title,
          title_ur: trialTargetLesson.title_ur
        }
      );

      if (res.success && res.claim) {
        setTrialSuccessNotice(
          pickText(
            `Congratulations! 3-day free trial activated for "${trialTargetLesson.title}".`,
            `बधाई हो! "${trialTargetLesson.title}" के लिए ३-दिवसीय निःशुल्क ट्रायल सक्रिय हो गया है।`,
            `مبارک! آپ کو "${trialTargetLesson.title_ur}" کے لیے ۳ روزہ مفت آزمائشی رسائی تفویض کر دی گئی ہے۔`
          )
        );
        setActiveClaims(prev => [...prev, res.claim!]);
        setTimeout(() => {
          setShowTrialModal(false);
          setTrialSuccessNotice(null);
          setActiveLesson(trialTargetLesson);
        }, 1800);
      } else {
        setTrialErrorNotice(res.error || pickText('Failed to claim trial.', 'ट्रायल सक्रिय करने में विफल।', 'آزمائشی رسائی حاصل کرنے میں ناکامی۔'));
      }
    } catch (err: any) {
      setTrialErrorNotice(err?.message || pickText('Error claiming trial', 'ट्रायल त्रुटि', 'آزمائشی رسائی میں خرابی'));
    }
  };

  const hasTrialForLesson = (lessonId: string) => {
    return activeClaims.some(c => c.target_id === lessonId && c.status === 'active');
  };

  return (
    <div dir={direction} className={`max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10 animate-in fade-in duration-300 ${fontClass}`}>
      {/* Hero Banner */}
      <div className="bg-gradient-to-r from-emerald-950 via-teal-900 to-emerald-900 rounded-3xl p-8 sm:p-12 text-white shadow-2xl border-b-4 border-gold-500 relative overflow-hidden">
        <div className="absolute top-0 end-0 -me-20 -mt-20 w-80 h-80 rounded-full bg-gold-500/10 blur-3xl pointer-events-none"></div>

        <div className="max-w-3xl space-y-4">
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-emerald-800/80 text-gold-300 border border-gold-500/40 text-xs font-bold">
            <Sparkles className="w-3.5 h-3.5 text-gold-400" />
            <span>
              {pickText('Free Lessons & One-Time Free Trials', 'निःशुल्क पाठ एवं एक-बार ट्रायल', 'دروسِ مجانیہ و مفت آزمائشی اسباق')}
            </span>
          </div>

          <h1 className={`text-3xl sm:text-5xl font-bold leading-tight text-white ${fontClass}`}>
            {pickText(
              'Public Free Lessons & Trial Classrooms',
              'सार्वजनिक निःशुल्क पाठ एवं ट्रायल कक्षाएँ',
              'جامعہ حسّان بن ثابتؓ — مفت تعلیمی اسباق و لیکچرز'
            )}
          </h1>

          <p className={`text-sm sm:text-base text-emerald-100 leading-relaxed ${fontClass}`}>
            {pickText(
              'As part of our Islamic educational mission, selected masterclasses across foundational courses are made freely available to students worldwide without requiring payment or QR scans.',
              'दीनी शिक्षा के प्रसार हेतु हमारे आदरणीय उस्तादों के चयनित विशेष पाठ दुनिया भर के विद्यार्थियों के लिए बिना किसी शुल्क या QR स्कैन के निःशुल्क उपलब्ध हैं।',
              'علمِ دین کی نشر و اشاعت کے تحت جامعہ کے اساتذۂ کرام کے منتخب اسباق عامۃ المسلمین کے لیے بلامعاوضہ پیش کیے جا رہے ہیں۔ طلبہ بغیر کسی فیس یا ادائیگی کے یہ اسباق مکمل دیکھ سکتے ہیں۔'
            )}
          </p>

          <div className="pt-2 flex flex-wrap items-center gap-4 text-xs">
            <div className="flex items-center gap-2 bg-black/25 px-3 py-1.5 rounded-xl border border-white/10">
              <CheckCircle className="w-4 h-4 text-emerald-400" />
              <span>
                {pickText(
                  'No Payment or QR Required for Free Lessons',
                  'निःशुल्क पाठों के लिए कोई भुगतान या QR आवश्यक नहीं',
                  'کوئی ادائیگی یا کیو آر درکار نہیں'
                )}
              </span>
            </div>
            <div className="flex items-center gap-2 bg-black/25 px-3 py-1.5 rounded-xl border border-white/10">
              <Clock className="w-4 h-4 text-gold-400" />
              <span>
                {pickText(
                  'One-Time 3-Day Free Trial Available',
                  'अध्यक्ष द्वारा स्वीकृत ३-दिवसीय निःशुल्क ट्रायल',
                  'صدرِ جامعہ کی جانب سے ایک بار مفت آزمائش کی سہولت'
                )}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
        {/* Course Filter */}
        <div className="flex items-center gap-2 overflow-x-auto pb-2 md:pb-0">
          <span className={`text-xs font-bold text-slate-500 shrink-0 flex items-center gap-1.5 ${fontClass}`}>
            <Filter className="w-3.5 h-3.5 text-emerald-700" />
            <span>{pickText('Course:', 'पाठ्यक्रम:', 'کورس:')}</span>
          </span>
          <button
            onClick={() => setSelectedCourse('all')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all shrink-0 ${
              selectedCourse === 'all'
                ? 'bg-emerald-800 text-white shadow-sm'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            {pickText('All Courses', 'सभी पाठ्यक्रम', 'تمام کورسز')}
          </button>
          {OFFICIAL_COURSES.map((c) => (
            <button
              key={c.id}
              onClick={() => setSelectedCourse(c.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all shrink-0 ${fontClass} ${
                selectedCourse === c.id
                  ? 'bg-emerald-800 text-white shadow-sm'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {pickText(c.name, c.name_hi, c.name_ur)}
            </button>
          ))}
        </div>

        {/* Access Type Filter */}
        <div className="flex items-center gap-1.5 shrink-0 bg-slate-100 p-1 rounded-xl">
          <button
            onClick={() => setSelectedAccessType('all')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
              selectedAccessType === 'all' ? 'bg-white text-emerald-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {pickText('All', 'सभी', 'سبھی')}
          </button>
          <button
            onClick={() => setSelectedAccessType('free_in_full')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
              selectedAccessType === 'free_in_full' ? 'bg-emerald-700 text-white shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {pickText('Fully Free', 'पूर्णतः निःशुल्क', 'مفت مکمل')}
          </button>
          <button
            onClick={() => setSelectedAccessType('free_trial')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
              selectedAccessType === 'free_trial' ? 'bg-gold-600 text-slate-950 shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {pickText('Free Trial', 'निःशुल्क ट्रायल', 'مفت آزمائش')}
          </button>
        </div>
      </div>

      {/* Video Cards Grid */}
      {loading ? (
        <div className="text-center py-20 text-slate-500 space-y-3">
          <div className="w-8 h-8 border-4 border-emerald-600 border-t-transparent rounded-full animate-spin mx-auto"></div>
          <p className={`text-xs ${fontClass}`}>
            {pickText('Loading video lessons...', 'वीडियो पाठ लोड हो रहे हैं...', 'دروس لوڈ ہو رہے ہیں...')}
          </p>
        </div>
      ) : filteredLessons.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-3xl border border-slate-200 p-8 space-y-3">
          <Video className="w-12 h-12 text-slate-300 mx-auto" />
          <h3 className={`font-bold text-slate-700 text-lg ${fontClass}`}>
            {pickText('No lessons found for this filter', 'इस फ़िल्टर के लिए कोई पाठ उपलब्ध नहीं है', 'اس فلٹر کے تحت کوئی مفت درس دستیاب نہیں ہے')}
          </h3>
          <p className="text-xs text-slate-500">
            {pickText(
              'Try selecting All Courses to view all available lectures.',
              'सभी उपलब्ध व्याख्यान देखने के लिए "सभी पाठ्यक्रम" चुनें।',
              'تمام کورسز منتخب کر کے دوبارہ ملاحظہ فرمائیں۔'
            )}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredLessons.map((lesson) => {
            const isFullFree = lesson.access_type === 'free_in_full' && lesson.president_approved_free !== false;
            const hasTrial = hasTrialForLesson(lesson.id);

            return (
              <div
                key={lesson.id}
                className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-sm hover:shadow-md transition-all flex flex-col justify-between group"
              >
                {/* Thumbnail / Header Area */}
                <div>
                  <div className="relative bg-slate-900 aspect-video flex items-center justify-center overflow-hidden">
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-black/40"></div>

                    <div className="relative z-10 text-center p-4 space-y-2">
                      <div className="w-12 h-12 rounded-full bg-emerald-600/90 text-white mx-auto flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform">
                        <Play className="w-6 h-6 fill-white ml-0.5" />
                      </div>
                      <span className="text-[11px] font-mono font-semibold text-emerald-300 bg-emerald-950/80 px-2 py-0.5 rounded-md border border-emerald-800">
                        {pickText('Lesson', 'पाठ', 'سبق')} #{formatNumber(lesson.lesson_number)} • {lesson.duration_formatted}
                      </span>
                    </div>

                    {/* Top Access Badge */}
                    <div className="absolute top-3 start-3 z-20">
                      {isFullFree ? (
                        <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-600 text-white shadow ${fontClass}`}>
                          <CheckCircle className="w-3 h-3" />
                          <span>
                            {pickText('FULLY FREE (APPROVED)', 'पूर्णतः निःशुल्क', 'مکمل مفت (صدر کی منظوری سے)')}
                          </span>
                        </span>
                      ) : hasTrial ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-gold-500 text-slate-950 shadow">
                          <Sparkles className="w-3 h-3 text-slate-950" />
                          <span>{pickText('TRIAL ACTIVE', 'ट्रायल सक्रिय', 'آزمائش فعال')}</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-600 text-white shadow">
                          <Clock className="w-3 h-3" />
                          <span>{pickText('FREE TRIAL', 'निःशुल्क ट्रायल', 'مفت آزمائش')}</span>
                        </span>
                      )}
                    </div>

                    {/* Class ID badge */}
                    <div className="absolute top-3 end-3 z-20">
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-black/60 text-slate-300 backdrop-blur-sm border border-white/10">
                        {lesson.class_id}
                      </span>
                    </div>
                  </div>

                  {/* Body Content */}
                  <div className="p-5 space-y-3">
                    <h3 className={`font-bold text-slate-900 text-base sm:text-lg line-clamp-2 leading-snug group-hover:text-emerald-800 transition-colors ${fontClass}`}>
                      {pickText(lesson.title, lesson.title_hi, lesson.title_ur)}
                    </h3>

                    <p className={`text-xs text-slate-600 line-clamp-2 leading-relaxed ${fontClass}`}>
                      {pickText(lesson.description, lesson.description_hi, lesson.description_ur)}
                    </p>

                    <div className={`pt-2 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500 ${fontClass}`}>
                      <div className="flex items-center gap-1.5">
                        <User className="w-3.5 h-3.5 text-emerald-700" />
                        <span>
                          {pickText(
                            lesson.teacher_name,
                            lesson.teacher_name_hi || lesson.teacher_name,
                            lesson.teacher_name_ur || lesson.teacher_name
                          )}
                        </span>
                      </div>
                      <div className="flex items-center gap-1 text-[11px] text-slate-400 font-mono">
                        <Clock className="w-3 h-3 text-gold-600" />
                        <span>{lesson.duration_formatted}</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Card Actions Footer */}
                <div className="p-5 pt-0 flex items-center gap-2">
                  <button
                    onClick={() => setActiveLesson(lesson)}
                    className={`flex-1 py-2.5 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white text-xs font-bold transition-all shadow-sm flex items-center justify-center gap-2 ${fontClass}`}
                  >
                    <Play className="w-3.5 h-3.5 fill-white" />
                    <span>{pickText('Watch Now', 'अभी देखें', 'ابھی دیکھیں')}</span>
                  </button>

                  {!isFullFree && !hasTrial && (
                    <button
                      onClick={() => {
                        setTrialTargetLesson(lesson);
                        setShowTrialModal(true);
                      }}
                      className={`px-3.5 py-2.5 rounded-xl bg-gold-500 hover:bg-gold-600 text-slate-950 text-xs font-bold transition-all shadow-sm flex items-center gap-1 ${fontClass}`}
                      title={pickText('Claim Free Trial', 'निःशुल्क ट्रायल लें', 'مفت آزمائشی سہولت حاصل کریں')}
                    >
                      <Sparkles className="w-3.5 h-3.5 text-slate-950" />
                      <span className="hidden sm:inline">{pickText('Free Trial', 'ट्रायल', 'مفت آزمائش')}</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Video Modal Player */}
      {activeLesson && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
          <div className="bg-slate-900 border border-slate-700 rounded-3xl w-full max-w-4xl max-h-[95vh] overflow-y-auto shadow-2xl relative">
            <button
              onClick={() => setActiveLesson(null)}
              className="absolute top-4 end-4 z-40 w-9 h-9 rounded-full bg-black/60 text-white flex items-center justify-center hover:bg-black/90 transition-all border border-white/20"
            >
              <X className="w-5 h-5" />
            </button>

            <VideoLessonPlayer
              lesson={activeLesson}
              hasActiveTrial={hasTrialForLesson(activeLesson.id)}
              onRequestTrial={(les) => {
                setTrialTargetLesson(les);
                setShowTrialModal(true);
              }}
              onOpenAdmission={() => {
                setActiveLesson(null);
                if (onOpenAdmission) onOpenAdmission(activeLesson.course_id);
              }}
            />
          </div>
        </div>
      )}

      {/* One-Time Free Trial Request Modal */}
      {showTrialModal && trialTargetLesson && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-4">
          <div className={`bg-white rounded-3xl border border-gold-500/50 max-w-md w-full p-6 sm:p-8 space-y-5 shadow-2xl relative animate-in zoom-in-95 duration-200 ${fontClass}`}>
            <button
              onClick={() => {
                setShowTrialModal(false);
                setTrialErrorNotice(null);
              }}
              className="absolute top-4 end-4 text-slate-400 hover:text-slate-600"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="text-center space-y-2">
              <div className="w-12 h-12 rounded-2xl bg-gold-100 text-gold-700 flex items-center justify-center mx-auto border border-gold-300">
                <Sparkles className="w-6 h-6 text-gold-600" />
              </div>
              <h3 className={`text-xl font-bold text-slate-900 ${fontClass}`}>
                {pickText('Start One-Time Free Trial', 'एक-बार का निःशुल्क ट्रायल शुरू करें', 'ایک بار مفت آزمائشی کلاس شروع کریں')}
              </h3>
              <p className={`text-xs text-slate-500 leading-relaxed ${fontClass}`}>
                {pickText(
                  'Authorized by the President of JAMIA HASSAN BIN SABIT: You will receive 3 days of complete trial access to this course lecture.',
                  'जामिया हस्सान बिन साबित के अध्यक्ष द्वारा अनुमोदित: आपको इस पाठ्यक्रम व्याख्यान के लिए ३ दिनों का पूर्ण ट्रायल मिलेगा।',
                  'صدرِ جامعہ کی جانب سے منظور شدہ تعلیمی سہولت کے تحت آپ کو اس کلاس کے لیے ۳ دن کی مفت آزمائشی رسائی حاصل ہو گی۔'
                )}
              </p>
            </div>

            {/* Target Lesson Banner */}
            <div className="p-3.5 bg-slate-50 rounded-2xl border border-slate-200 space-y-1">
              <span className="text-[10px] font-mono text-emerald-800 font-bold bg-emerald-100 px-2 py-0.5 rounded">
                {trialTargetLesson.class_id}
              </span>
              <div className={`font-bold text-sm text-slate-800 ${fontClass}`}>
                {pickText(trialTargetLesson.title, trialTargetLesson.title_hi, trialTargetLesson.title_ur)}
              </div>
            </div>

            {trialErrorNotice && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{trialErrorNotice}</span>
              </div>
            )}

            {trialSuccessNotice && (
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center gap-2">
                <CheckCircle className="w-4 h-4 shrink-0 text-emerald-600" />
                <span className={`${fontClass} font-bold`}>{trialSuccessNotice}</span>
              </div>
            )}

            <form onSubmit={handleClaimTrialSubmit} className="space-y-4">
              <div>
                <label className={`block text-xs font-bold text-slate-700 mb-1 ${fontClass}`}>
                  {pickText('Student Name:', 'छात्र का नाम:', 'طالب علم کا نام:')}
                </label>
                <input
                  type="text"
                  required
                  value={applicantName}
                  onChange={(e) => setApplicantName(e.target.value)}
                  placeholder={pickText('Full Name', 'पूरा नाम', 'مکمل نام درج فرمائیں')}
                  className={`w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs sm:text-sm focus:outline-none focus:border-emerald-600 ${fontClass}`}
                />
              </div>

              <div>
                <label className={`block text-xs font-bold text-slate-700 mb-1 ${fontClass}`}>
                  {pickText('Email or Contact Phone:', 'ईमेल या संपर्क फ़ोन:', 'ای میل یا واٹس ایپ رابطہ (اختیاری):')}
                </label>
                <input
                  type="text"
                  value={applicantEmail}
                  onChange={(e) => setApplicantEmail(e.target.value)}
                  placeholder="contact@example.com"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs sm:text-sm focus:outline-none focus:border-emerald-600 font-mono"
                />
              </div>

              <div className="pt-2 flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setShowTrialModal(false)}
                  className={`flex-1 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold ${fontClass}`}
                >
                  {pickText('Cancel', 'रद्द करें', 'منسوخ')}
                </button>
                <button
                  type="submit"
                  className={`flex-1 py-2.5 rounded-xl bg-gold-600 hover:bg-gold-500 text-slate-950 text-xs font-bold shadow-md shadow-gold-900/20 flex items-center justify-center gap-1.5 ${fontClass}`}
                >
                  <Sparkles className="w-3.5 h-3.5 text-slate-950" />
                  <span>{pickText('Activate 3-Day Trial', '३-दिवसीय ट्रायल सक्रिय करें', 'آزمائش شروع کریں')}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
