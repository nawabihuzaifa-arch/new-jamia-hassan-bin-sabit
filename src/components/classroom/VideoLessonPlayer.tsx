import React, { useState, useEffect, useRef } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { useAuth } from '../../context/AuthContext';
import { VideoLesson, BookItem } from '../../types';
import { supabaseDataService } from '../../services/supabaseDataService';
import { 
  Play, 
  Pause, 
  Volume2, 
  VolumeX, 
  Maximize, 
  RotateCcw, 
  FileText, 
  BookOpen, 
  Clock, 
  User, 
  Sparkles, 
  Lock, 
  AlertCircle, 
  CheckCircle, 
  ExternalLink,
  ShieldAlert,
  ChevronRight,
  Download,
  Share2
} from 'lucide-react';

interface VideoLessonPlayerProps {
  lesson: VideoLesson;
  relatedBooks?: BookItem[];
  onOpenBookPDF?: (book: BookItem) => void;
  onOpenAdmission?: () => void;
  onRequestTrial?: (lesson: VideoLesson) => void;
  hasActiveTrial?: boolean;
  trialExpiresAt?: string;
  isEnrolledInClass?: boolean;
}

export const VideoLessonPlayer: React.FC<VideoLessonPlayerProps> = ({
  lesson,
  relatedBooks = [],
  onOpenBookPDF,
  onOpenAdmission,
  onRequestTrial,
  hasActiveTrial = false,
  trialExpiresAt,
  isEnrolledInClass = false
}) => {
  const { direction, fontClass, pickText, formatNumber, formatText } = useLanguage();
  const { isAuthenticated, profile } = useAuth();

  const videoRef = useRef<HTMLVideoElement | null>(null);

  // Playback States
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [isMuted, setIsMuted] = useState(false);
  const [playbackSpeed, setPlaybackSpeed] = useState<number>(1);
  const [playbackError, setPlaybackError] = useState<string | null>(null);
  const [worksheetNotice, setWorksheetNotice] = useState<string | null>(null);
  const [resolvedVideoUrl, setResolvedVideoUrl] = useState<string>(lesson.video_url);

  // Preview Mode Limiter (e.g. 10-minute preview for Free Trial or unverified viewers)
  const isFullyFree = lesson.access_type === 'free_in_full' && lesson.president_approved_free !== false;
  const isTrialMode = !isFullyFree && !isEnrolledInClass && (lesson.access_type === 'free_trial' || hasActiveTrial);
  const isRestrictedLocked = !isFullyFree && !hasActiveTrial && !isEnrolledInClass && lesson.access_type === 'restricted';

  const previewSecondsLimit = lesson.preview_duration_seconds || 600; // default 10 minutes
  const [previewExpired, setPreviewExpired] = useState(false);

  useEffect(() => {
    let active = true;
    setResolvedVideoUrl(lesson.video_url);
    setPlaybackError(null);
    if (!isRestrictedLocked && lesson.storage_type === 'cloud' && lesson.storage_path) {
      supabaseDataService
        .getVideoLessonSignedUrl(lesson, {
          id: profile?.id,
          role: profile?.role,
          email: profile?.email
        })
        .then((res) => {
          if (!active) return;
          if (res.success && res.url) {
            setResolvedVideoUrl(res.url);
          } else if (res.error) {
            setPlaybackError(res.error);
          }
        })
        .catch(() => {});
    }
    return () => {
      active = false;
    };
  }, [lesson.id, lesson.video_url, lesson.storage_path, lesson.storage_type, isRestrictedLocked, profile?.id, profile?.role, profile?.email]);

  // YouTube / Vimeo Embed Detection
  const getEmbedInfo = (url: string) => {
    if (!url) return { isEmbed: false, embedUrl: '' };

    // YouTube
    const ytMatch = url.match(/(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=))([\w-]{11})/);
    if (ytMatch) {
      return {
        isEmbed: true,
        type: 'youtube',
        embedUrl: `https://www.youtube-nocookie.com/embed/${ytMatch[1]}?autoplay=0&rel=0`
      };
    }

    // Vimeo
    const vimeoMatch = url.match(/vimeo\.com\/(?:channels\/(?:\w+\/)?|groups\/(?:[^\/]*)\/videos\/|album\/(?:\d+)\/video\/|video\/|)(\d+)/);
    if (vimeoMatch) {
      return {
        isEmbed: true,
        type: 'vimeo',
        embedUrl: `https://player.vimeo.com/video/${vimeoMatch[1]}`
      };
    }

    return { isEmbed: false, embedUrl: url };
  };

  const embedInfo = getEmbedInfo(resolvedVideoUrl);

  // Track playback time and enforce preview limits
  const handleTimeUpdate = () => {
    if (!videoRef.current) return;
    const cur = videoRef.current.currentTime;
    setCurrentTime(cur);

    if (isTrialMode && !hasActiveTrial && cur >= previewSecondsLimit) {
      videoRef.current.pause();
      setIsPlaying(false);
      setPreviewExpired(true);
    }
  };

  const handleLoadedMetadata = () => {
    if (videoRef.current) {
      setDuration(videoRef.current.duration);
    }
  };

  const togglePlay = () => {
    if (!videoRef.current) return;
    if (previewExpired) return;

    if (videoRef.current.paused) {
      videoRef.current.play().then(() => setIsPlaying(true)).catch((err) => {
        setPlaybackError('Unable to autoplay video. Please click play or verify network connection.');
      });
    } else {
      videoRef.current.pause();
      setIsPlaying(false);
    }
  };

  const toggleMute = () => {
    if (!videoRef.current) return;
    videoRef.current.muted = !videoRef.current.muted;
    setIsMuted(videoRef.current.muted);
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = Number(e.target.value);
    if (videoRef.current) {
      if (isTrialMode && !hasActiveTrial && val > previewSecondsLimit) {
        videoRef.current.currentTime = previewSecondsLimit;
        setPreviewExpired(true);
      } else {
        videoRef.current.currentTime = val;
        setCurrentTime(val);
      }
    }
  };

  const handleSpeedChange = (speed: number) => {
    if (!videoRef.current) return;
    videoRef.current.playbackRate = speed;
    setPlaybackSpeed(speed);
  };

  const handleFullscreen = () => {
    if (videoRef.current) {
      if (videoRef.current.requestFullscreen) {
        videoRef.current.requestFullscreen();
      }
    }
  };

  const formatTime = (secs: number) => {
    if (isNaN(secs)) return '00:00';
    const m = Math.floor(secs / 60);
    const s = Math.floor(secs % 60);
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  return (
    <div dir={direction} className={`bg-slate-900 rounded-3xl border border-slate-800 overflow-hidden shadow-2xl flex flex-col text-white ${fontClass}`}>
      {/* Video Viewport Area */}
      <div className="relative bg-black w-full aspect-video flex items-center justify-center overflow-hidden">
        {isRestrictedLocked ? (
          // Restricted Access Screen (Not Free & Not Enrolled)
          <div className="p-8 text-center max-w-md space-y-4">
            <div className="w-16 h-16 rounded-3xl bg-amber-950/80 border border-amber-600/50 flex items-center justify-center text-amber-400 mx-auto shadow-xl">
              <Lock className="w-8 h-8" />
            </div>
            <h4 className={`text-xl font-bold ${fontClass} text-white`}>
              {pickText('Restricted Academic Lecture', 'प्रतिबंधित शैक्षणिक व्याख्यान', 'یہ درس باضابطہ داخل طلبہ کے لیے مختص ہے')}
            </h4>
            <p className={`text-xs sm:text-sm text-slate-300 ${fontClass} leading-relaxed`}>
              {pickText(
                'This recording is reserved for officially enrolled students and is not active in the President-approved Fully Free catalog. Enrolled students and faculty may log in, or prospective students may claim an eligible free trial.',
                'यह रिकॉर्डिंग आधिकारिक रूप से नामांकित छात्रों के लिए आरक्षित है। नामांकित छात्र और शिक्षक लॉग इन कर सकते हैं, या नए छात्र निःशुल्क परीक्षण का लाभ उठा सकते हैं।',
                'یہ درس صدرِ جامعہ کی جانب سے مکمل مفت سیکشن میں شامل نہیں ہے۔ اسے دیکھنے کے لیے باضابطہ کلاس میں داخلہ لیں یا اگر اجازت ہو تو ایک بار مفت آزمائش شروع فرمائیں۔'
              )}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              {onRequestTrial && (
                <button
                  onClick={() => onRequestTrial(lesson)}
                  className={`px-5 py-2.5 rounded-xl bg-gold-600 hover:bg-gold-500 text-slate-950 text-xs font-bold ${fontClass} shadow-lg shadow-gold-900/30 transition-all flex items-center gap-2`}
                >
                  <Sparkles className="w-4 h-4 text-slate-950" />
                  <span>{pickText('Claim Free Trial', 'निःशुल्क परीक्षण प्राप्त करें', 'مفت آزمائشی کلاس لیں')}</span>
                </button>
              )}
              {onOpenAdmission && (
                <button
                  onClick={onOpenAdmission}
                  className={`px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold ${fontClass} transition-all shadow`}
                >
                  {pickText('Apply for Admission', 'प्रवेश के लिए आवेदन करें', 'داخلہ فارم پُر کریں')}
                </button>
              )}
            </div>
          </div>
        ) : previewExpired ? (
          // Preview Expired Notice
          <div className="p-8 text-center max-w-md space-y-4">
            <div className="w-16 h-16 rounded-3xl bg-rose-950 border border-rose-700 flex items-center justify-center text-rose-400 mx-auto shadow-xl">
              <Clock className="w-8 h-8" />
            </div>
            <h4 className={`text-xl font-bold ${fontClass} text-white`}>
              {pickText('Preview Limit Reached', 'पूर्वावलोकन सीमा पूर्ण हुई', 'آزمائشی پیش نظارہ مکمل ہو گیا')}
            </h4>
            <p className={`text-xs sm:text-sm text-slate-300 ${fontClass} leading-relaxed`}>
              {pickText(
                `You have completed the initial ${formatNumber(Math.round(previewSecondsLimit / 60))}-minute free preview. To watch the full lecture, activate your free trial or proceed with admission.`,
                `आपने ${formatNumber(Math.round(previewSecondsLimit / 60))}-मिनट का प्रारंभिक निःशुल्क पूर्वावलोकन पूरा कर लिया है। पूरा पाठ देखने के लिए निःशुल्क परीक्षण सक्रिय करें या प्रवेश लें।`,
                `آپ نے اس درس کا ${formatNumber(Math.round(previewSecondsLimit / 60))} منٹ کا مفت پیش نظارہ مشاہدہ فرما لیا ہے۔ مکمل سبق اور آئندہ کی کلاسز کے لیے براہِ کرم باضابطہ داخلہ حاصل کریں۔`
              )}
            </p>
            <div className="flex items-center justify-center gap-3 pt-2">
              <button
                onClick={() => {
                  if (videoRef.current) {
                    videoRef.current.currentTime = 0;
                    setPreviewExpired(false);
                    videoRef.current.play();
                  }
                }}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold flex items-center gap-1.5"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{pickText('Replay Preview', 'पुनः देखें', 'دوبارہ دیکھیں')}</span>
              </button>
              {onRequestTrial && (
                <button
                  onClick={() => onRequestTrial(lesson)}
                  className={`px-5 py-2 rounded-xl bg-gold-600 hover:bg-gold-500 text-slate-950 text-xs font-bold ${fontClass} transition-all`}
                >
                  {pickText('Start Full Free Trial', 'पूर्ण निःशुल्क परीक्षण शुरू करें', 'مکمل مفت آزمائش شروع کریں')}
                </button>
              )}
            </div>
          </div>
        ) : embedInfo.isEmbed ? (
          // YouTube / Vimeo IFrame Embed
          <iframe
            src={embedInfo.embedUrl}
            title={lesson.title}
            className="w-full h-full border-0"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          />
        ) : (
          // Native HTML5 Video Player
          <>
            <video
              ref={videoRef}
              src={resolvedVideoUrl}
              onTimeUpdate={handleTimeUpdate}
              onLoadedMetadata={handleLoadedMetadata}
              onError={() => setPlaybackError(pickText('Video source unreachable. The stream URL is being updated by the department.', 'वीडियो स्रोत उपलब्ध नहीं है। विभाग द्वारा लिंक अपडेट किया जा रहा है।', 'ویڈیو لنک فی الحال دستیاب نہیں ہے، شعبۂ تعلیمات اسے اپ ڈیٹ کر رہا ہے۔'))}
              onClick={togglePlay}
              className="w-full h-full object-contain cursor-pointer"
              playsInline
            />

            {/* Custom Control Bar Overlay */}
            <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-black/90 via-black/50 to-transparent p-4 flex flex-col gap-2">
              {/* Progress Slider */}
              <div className="flex items-center gap-2">
                <input
                  type="range"
                  min={0}
                  max={duration || 100}
                  value={currentTime}
                  onChange={handleSeek}
                  className="w-full h-1.5 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-emerald-500"
                />
              </div>

              <div className="flex items-center justify-between text-xs">
                {/* Left: Play/Pause & Time */}
                <div className="flex items-center gap-3">
                  <button
                    onClick={togglePlay}
                    className="p-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white transition-all shadow"
                  >
                    {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 fill-white" />}
                  </button>

                  <button onClick={toggleMute} className="text-slate-300 hover:text-white">
                    {isMuted ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4" />}
                  </button>

                  <span className="font-mono text-[11px] text-slate-300">
                    {formatTime(currentTime)} / {formatTime(duration)}
                  </span>
                </div>

                {/* Right: Speed & Fullscreen */}
                <div className="flex items-center gap-2">
                  <div className="flex items-center gap-1 bg-black/40 px-2 py-0.5 rounded-lg border border-white/10 text-[10px]">
                    {[1, 1.25, 1.5].map((spd) => (
                      <button
                        key={spd}
                        onClick={() => handleSpeedChange(spd)}
                        className={`px-1.5 py-0.5 rounded font-bold ${
                          playbackSpeed === spd ? 'bg-emerald-600 text-white' : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        {spd}x
                      </button>
                    ))}
                  </div>

                  <button onClick={handleFullscreen} className="text-slate-300 hover:text-white p-1">
                    <Maximize className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          </>
        )}

        {/* Top Badges Overlay */}
        <div className="absolute top-3 inset-x-3 flex items-center justify-between pointer-events-none">
          {/* Access Badge */}
          <div>
            {isFullyFree ? (
              <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-600 text-white shadow-lg ${fontClass}`}>
                <CheckCircle className="w-3.5 h-3.5" />
                <span>{pickText('FULLY FREE (PRESIDENT APPROVED)', 'पूर्णतः निःशुल्क (अध्यक्ष द्वारा स्वीकृत)', 'مکمل مفت (صدر کی منظوری سے)')}</span>
              </span>
            ) : hasActiveTrial ? (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-gold-600 text-slate-950 shadow-lg">
                <Sparkles className="w-3.5 h-3.5 text-slate-950" />
                <span>{pickText('Active Free Trial', 'सक्रिय निःशुल्क परीक्षण', 'آزمائشی سہولت فعال')}</span>
              </span>
            ) : isTrialMode ? (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-600 text-white shadow-lg">
                <Clock className="w-3.5 h-3.5" />
                <span>{pickText('Free Preview', 'निःशुल्क पूर्वावलोकन', 'پیش نظارہ (10-Min Preview)')}</span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-slate-800 text-gold-300 border border-gold-500/40">
                <Lock className="w-3.5 h-3.5" />
                <span>{pickText('Enrolled Only', 'केवल नामांकित छात्रों हेतु', 'باضابطہ کلاس')}</span>
              </span>
            )}
          </div>

          {/* Storage Status Indicator */}
          <div className="bg-black/60 backdrop-blur-md px-2.5 py-1 rounded-xl text-[10px] font-mono text-slate-300 border border-white/10">
            {lesson.storage_type === 'cloud'
              ? pickText('Cloud Stream', 'क्लाउड स्ट्रीम', 'کلاؤڈ اسٹریم')
              : lesson.storage_type === 'local_storage'
              ? pickText('Local Video', 'स्थानीय वीडियो', 'لوکل ویڈیو')
              : pickText('Authorized Video Stream', 'अधिकृत वीडियो स्ट्रीम', 'مصدقہ ویڈیو اسٹریم')}
          </div>
        </div>
      </div>

      {/* Lesson Details & Metadata Section */}
      <div className="p-6 space-y-6">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-4 border-b border-slate-800 pb-5">
          <div className="space-y-2 max-w-2xl">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold font-mono px-2.5 py-0.5 rounded-full bg-emerald-950 text-emerald-300 border border-emerald-800">
                {pickText('Lesson', 'पाठ', 'سبق')} #{formatNumber(lesson.lesson_number)}
              </span>
              <span className="text-xs text-slate-400 font-mono">
                {lesson.class_id}
              </span>
            </div>

            <h3 className={`text-xl sm:text-2xl font-bold ${fontClass} text-white leading-tight`}>
              {pickText(lesson.title, lesson.title, lesson.title_ur)}
            </h3>

            <p className={`text-xs sm:text-sm text-slate-300 leading-relaxed ${fontClass}`}>
              {pickText(lesson.description, lesson.description, lesson.description_ur)}
            </p>
          </div>

          {/* Teacher and Duration Info */}
          <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800 flex flex-col gap-2 shrink-0 md:min-w-[200px]">
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <User className="w-4 h-4 text-emerald-400" />
              <span>{pickText('Instructor:', 'शिक्षक:', 'استاذِ محترم:')}</span>
            </div>
            <div className={`font-semibold text-sm text-white ${fontClass}`}>
              {pickText(lesson.teacher_name || '', lesson.teacher_name || '', lesson.teacher_name_ur || lesson.teacher_name || '')}
            </div>
            <div className="flex items-center gap-2 text-xs text-slate-400 pt-1 border-t border-slate-900">
              <Clock className="w-3.5 h-3.5 text-gold-400" />
              <span>{formatText(lesson.duration_formatted || `${lesson.duration_minutes} min`)}</span>
            </div>
          </div>
        </div>

        {/* Free Lesson Islamic Note */}
        {isFullyFree && (
          <div className="bg-emerald-950/60 border border-emerald-700/60 p-4 rounded-2xl flex items-start gap-3 text-xs sm:text-sm text-emerald-200">
            <CheckCircle className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
            <div className={`${fontClass} leading-relaxed`}>
              <strong>{pickText('Public Islamic Educational Waqf:', 'सार्वजनिक इस्लामी शैक्षणिक वक्फ़:', 'عامۃ المسلمین کے لیے مفت تعلیمی سہولت:')}</strong>{' '}
              {pickText(
                'This full lecture is provided as a free public academic service. Students may watch the entire lesson without entering payment details or scanning a QR code.',
                'यह संपूर्ण व्याख्यान एक निःशुल्क सार्वजनिक शैक्षणिक सेवा के रूप में उपलब्ध है। छात्र बिना किसी शुल्क या भुगतान विवरण के पूरा पाठ देख सकते हैं।',
                'یہ مکمل درس جامعہ حسّان بن ثابتؓ کی جانب سے تعلیمی خیر خواہی کے تحت تمام طلبہ و طالبات کے لیے بلا معاوضہ میسر ہے۔ کسی فیس یا ادائیگی کے بغیر مکمل سبق ملاحظہ فرمائیں۔'
              )}
            </div>
          </div>
        )}

        {/* Associated Books & Notes Section */}
        <div className="space-y-3">
          <h4 className={`text-sm font-bold text-slate-300 ${fontClass} flex items-center gap-2`}>
            <BookOpen className="w-4 h-4 text-gold-400" />
            <span>{pickText('Related Books & Lesson Notes', 'संबंधित पुस्तकें और पाठ नोट्स', 'متعلقہ درسی کتب و وضاحتی نوٹس')}</span>
          </h4>

          {worksheetNotice && (
            <div className="p-2.5 rounded-xl bg-emerald-950/70 border border-emerald-700/60 text-emerald-200 text-xs flex items-center justify-between gap-2">
              <span>{worksheetNotice}</span>
              <button onClick={() => setWorksheetNotice(null)} className="text-emerald-400 hover:text-white font-bold">&times;</button>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {lesson.related_notes_title && (
              <div className="bg-slate-950 p-3.5 rounded-xl border border-slate-800 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-emerald-950 border border-emerald-700 flex items-center justify-center text-emerald-400">
                    <FileText className="w-4 h-4" />
                  </div>
                  <div>
                    <div className={`text-xs font-semibold text-white ${fontClass}`}>{lesson.related_notes_title}</div>
                    <div className="text-[10px] text-slate-400">{pickText('Class Study Worksheet', 'कक्षा अध्ययन कार्यपत्रक', 'کلاس ورک شیٹ و نوٹس')}</div>
                  </div>
                </div>
                <button
                  onClick={() => {
                    setWorksheetNotice(
                      pickText(
                        `Worksheet ready: ${lesson.related_notes_title}`,
                        `कार्यपत्रक तैयार है: ${lesson.related_notes_title}`,
                        `ورک شیٹ تیار ہے: ${lesson.related_notes_title}`
                      )
                    );
                  }}
                  className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-emerald-300 text-xs font-semibold flex items-center gap-1"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>{pickText('View', 'देखें', 'ڈاؤن لوڈ')}</span>
                </button>
              </div>
            )}

            {relatedBooks.length > 0 ? (
              relatedBooks.map((b) => (
                <div key={b.id} className="bg-slate-950 p-3.5 rounded-xl border border-slate-800 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-lg bg-amber-950 border border-amber-700 flex items-center justify-center text-amber-400">
                      <BookOpen className="w-4 h-4" />
                    </div>
                    <div>
                      <div className={`text-xs font-semibold text-white ${fontClass}`}>{pickText(b.title, b.title, b.title_ur || b.title)}</div>
                      <div className="text-[10px] text-slate-400">
                        {pickText(b.author || 'Institutional Text', b.author || 'संस्थागत पुस्तक', b.author_ur || b.author || 'ادارہ جاتی کتاب')}
                      </div>
                    </div>
                  </div>
                  {onOpenBookPDF && (
                    <button
                      onClick={() => onOpenBookPDF(b)}
                      className="px-3 py-1 rounded-lg bg-gold-600/20 hover:bg-gold-600/30 text-gold-300 text-xs font-semibold border border-gold-500/30 flex items-center gap-1"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>{pickText('Read', 'पढ़ें', 'مطالعہ')}</span>
                    </button>
                  )}
                </div>
              ))
            ) : (
              <div className="text-xs text-slate-500 italic p-3 bg-slate-950/50 rounded-xl border border-slate-800">
                {pickText('No additional PDF books linked to this lesson.', 'इस पाठ से कोई अतिरिक्त पीडीएफ पुस्तक संलग्न नहीं है।', 'اس سبق کے لیے مزید نصابی کتب لائبریری سے عنقریب شامل کی جائیں گی۔')}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
