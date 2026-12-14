import React, { useState, useEffect } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { useAuth } from '../../context/AuthContext';
import { supabaseDataService } from '../../services/supabaseDataService';
import { ClassItem, VideoLesson, BookItem } from '../../types';
import { DigitalWritingBoard } from './DigitalWritingBoard';
import { VideoLessonPlayer } from './VideoLessonPlayer';
import { 
  Layers, 
  Video, 
  BookOpen, 
  ExternalLink, 
  X, 
  Plus, 
  Calendar, 
  Clock, 
  User, 
  Lock, 
  CheckCircle, 
  Sparkles, 
  Share2, 
  Radio, 
  Upload, 
  FileText,
  AlertCircle
} from 'lucide-react';

interface ClassDigitalRoomViewProps {
  classItem: ClassItem;
  isOpen: boolean;
  onClose: () => void;
  initialTab?: 'board' | 'videos' | 'materials' | 'meeting';
}

export const ClassDigitalRoomView: React.FC<ClassDigitalRoomViewProps> = ({
  classItem,
  isOpen,
  onClose,
  initialTab = 'board'
}) => {
  const { language, direction, fontClass, pickText, formatNumber, formatText } = useLanguage();
  const { profile } = useAuth();

  const [activeTab, setActiveTab] = useState<'board' | 'videos' | 'materials' | 'meeting'>(initialTab);

  // Video Lessons for this specific class
  const [classVideos, setClassVideos] = useState<VideoLesson[]>([]);
  const [selectedVideo, setSelectedVideo] = useState<VideoLesson | null>(null);
  const [loadingVideos, setLoadingVideos] = useState(false);

  // Books for this class/course
  const [classBooks, setClassBooks] = useState<BookItem[]>([]);

  // Meeting Link Authorization
  const [meetingUrl, setMeetingUrl] = useState<string | null>(null);
  const [loadingLink, setLoadingLink] = useState(false);
  const [meetingError, setMeetingError] = useState<string | null>(null);

  // Teacher Lesson Creation Form Modal
  const [showAddLessonModal, setShowAddLessonModal] = useState(false);
  const [lessonForm, setLessonForm] = useState({
    title: '',
    title_hi: '',
    title_ur: '',
    description: '',
    description_hi: '',
    description_ur: '',
    video_url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4',
    storage_path: '' as string | undefined,
    storage_type: 'direct_url' as 'cloud' | 'external_authorized' | 'youtube' | 'vimeo' | 'direct_url' | 'local_storage',
    video_type: 'direct_url' as 'direct_url' | 'youtube' | 'vimeo' | 'uploaded',
    duration_minutes: 40,
    access_type: 'free_trial' as 'free_in_full' | 'free_trial' | 'restricted',
    publication_status: 'published' as 'published' | 'draft' | 'archived',
    related_notes_title: ''
  });
  const [uploadNotice, setUploadNotice] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  // Service-verified classroom enrollment, assigned faculty, and Purdah access state
  const [classroomAccess, setClassroomAccess] = useState<{
    loading: boolean;
    allowed: boolean;
    canViewClassroom: boolean;
    canWriteBoard: boolean;
    isEnrolledStudent: boolean;
    isAssignedTeacher: boolean;
    isAlimaRestricted: boolean;
    error?: string;
  }>({
    loading: true,
    allowed: false,
    canViewClassroom: false,
    canWriteBoard: false,
    isEnrolledStudent: false,
    isAssignedTeacher: false,
    isAlimaRestricted: Boolean(classItem.is_alima_only || classItem.course_id === 'alima-course')
  });

  const canManageBoard = classroomAccess.allowed && classroomAccess.canWriteBoard;

  // Verify actual classroom enrollment / faculty assignment / Purdah before loading Videos & Books
  useEffect(() => {
    if (!isOpen) return;

    let isCurrent = true;
    async function loadData() {
      setLoadingVideos(true);
      setClassroomAccess(prev => ({ ...prev, loading: true }));
      try {
        const access = await supabaseDataService.verifyClassroomAccess(
          classItem.id,
          profile
            ? {
                id: profile.id,
                role: profile.role,
                email: profile.email,
                full_name: profile.full_name,
                is_active: profile.is_active
              }
            : undefined
        );
        if (!isCurrent) return;

        setClassroomAccess({ loading: false, ...access });

        if (!access.canViewClassroom) {
          setClassVideos([]);
          setSelectedVideo(null);
          setClassBooks([]);
          return;
        }

        const vids = await supabaseDataService.getVideoLessons({ class_id: classItem.id });
        if (!isCurrent) return;
        setClassVideos(vids);
        if (vids.length > 0 && !selectedVideo) {
          setSelectedVideo(vids[0]);
        }

        const bks = await supabaseDataService.getBooks({ course_id: classItem.course_id });
        if (isCurrent) {
          setClassBooks(bks);
        }
      } catch (err) {
        console.error('Error verifying/loading class room data:', err);
        if (isCurrent) {
          setClassroomAccess({
            loading: false,
            allowed: false,
            canViewClassroom: false,
            canWriteBoard: false,
            isEnrolledStudent: false,
            isAssignedTeacher: false,
            isAlimaRestricted: Boolean(classItem.is_alima_only || classItem.course_id === 'alima-course'),
            error: 'Access Denied: Could not verify class enrollment.'
          });
          setClassVideos([]);
          setSelectedVideo(null);
          setClassBooks([]);
        }
      } finally {
        if (isCurrent) setLoadingVideos(false);
      }
    }

    loadData();
    return () => { isCurrent = false; };
  }, [classItem.id, classItem.course_id, classItem.is_alima_only, isOpen, profile?.id, profile?.role, profile?.email, profile?.full_name, profile?.is_active]);

  // Handle meeting link fetch
  const handleFetchMeetingLink = async () => {
    setLoadingLink(true);
    setMeetingError(null);
    try {
      const res = await supabaseDataService.getClassMeetingLink(
        classItem.id,
        profile?.id,
        undefined,
        profile?.role
      );
      if (res.link) {
        setMeetingUrl(res.link);
      } else {
        setMeetingError(res.error || 'Access denied: Valid enrollment required.');
      }
    } catch (err: any) {
      setMeetingError(err?.message || 'Verification error');
    } finally {
      setLoadingLink(false);
    }
  };

  const handleLessonFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFormError(null);
    const res = await supabaseDataService.validateAndUploadVideoFile(file);
    if (!res.success || !res.video_url) {
      setFormError(res.error || pickText('Video upload failed.', 'वीडियो अपलोड विफल रहा।', 'ویڈیو اپ لوڈ ناکام رہا۔'));
      return;
    }
    setLessonForm(prev => ({
      ...prev,
      video_url: res.video_url!,
      storage_path: res.storage_path,
      storage_type: res.storage_type,
      video_type: 'uploaded'
    }));
    setUploadNotice(res.cloud_notice || res.file_name);
  };

  // Handle Video Lesson submission by teacher
  const handleCreateLesson = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!lessonForm.title.trim() && !lessonForm.title_ur.trim()) {
      setFormError(pickText('Please enter a lesson title in English or Urdu.', 'कृपया पाठ का शीर्षक अंग्रेज़ी या उर्दू में दर्ज करें।', 'براہ کرم انگریزی یا اردو میں سبق کا عنوان درج کریں۔'));
      return;
    }

    try {
      const res = await supabaseDataService.saveVideoLesson(
        {
          title: lessonForm.title || lessonForm.title_ur,
          title_hi: lessonForm.title_hi || undefined,
          title_ur: lessonForm.title_ur || lessonForm.title,
          description: lessonForm.description,
          description_hi: lessonForm.description_hi || undefined,
          description_ur: lessonForm.description_ur,
          course_id: classItem.course_id,
          class_id: classItem.id,
          assigned_teacher_id: classItem.teacher_id,
          teacher_name: classItem.teacher_name,
          teacher_name_ur: classItem.teacher_name_ur,
          video_url: lessonForm.video_url,
          storage_path: lessonForm.storage_path || undefined,
          storage_type: lessonForm.storage_type,
          video_type: lessonForm.video_type,
          duration_minutes: lessonForm.duration_minutes,
          duration_formatted: `${lessonForm.duration_minutes}:00`,
          access_type: lessonForm.access_type,
          publication_status: lessonForm.publication_status,
          related_notes_title: lessonForm.related_notes_title || undefined
        },
        {
          id: profile?.id || '',
          role: profile?.role || '',
          full_name: profile?.full_name || classItem.teacher_name
        }
      );

      if (res.success && res.lesson) {
        setClassVideos(prev => [...prev, res.lesson!]);
        setSelectedVideo(res.lesson);
        setShowAddLessonModal(false);
        setUploadNotice(null);
        setLessonForm({
          title: '',
          title_hi: '',
          title_ur: '',
          description: '',
          description_hi: '',
          description_ur: '',
          video_url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4',
          storage_path: '',
          storage_type: 'direct_url',
          video_type: 'direct_url',
          duration_minutes: 40,
          access_type: 'free_trial',
          publication_status: 'published',
          related_notes_title: ''
        });
      } else {
        setFormError(res.error || 'Failed to save lesson.');
      }
    } catch (err: any) {
      setFormError(err?.message || 'Error occurred while saving lesson.');
    }
  };

  if (!isOpen) return null;

  return (
    <div dir={direction} className={`fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-2 sm:p-4 md:p-6 overflow-y-auto ${fontClass}`}>
      <div className="bg-slate-900 border border-slate-700 rounded-3xl w-full max-w-6xl max-h-[96vh] flex flex-col shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200 text-white">
        {/* Top Header */}
        <div className="bg-slate-950 p-4 sm:p-5 border-b border-slate-800 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-emerald-600/20 border border-emerald-500/40 flex items-center justify-center text-emerald-400">
              <Layers className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className={`text-lg sm:text-xl font-bold ${fontClass} text-white`}>
                  {pickText(classItem.name, classItem.name_hi || classItem.name, classItem.name_ur)}
                </h2>
                <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-emerald-950 text-emerald-300 border border-emerald-700">
                  {classItem.class_type}
                </span>
              </div>
              <p className="text-xs text-slate-400 flex items-center gap-2">
                <span>{pickText('Faculty:', 'शिक्षक:', 'استاذ:')}</span>
                <span className="text-slate-200 font-semibold">
                  {pickText(classItem.teacher_name || '', classItem.teacher_name || '', classItem.teacher_name_ur || classItem.teacher_name || '')}
                </span>
                <span>•</span>
                <span>{formatText(classItem.schedule_time)}</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* Realtime 2-User Sync Testing Tip */}
            <div className="hidden lg:flex items-center gap-1.5 px-3 py-1 rounded-xl bg-slate-800 text-[11px] text-slate-300 border border-slate-700">
              <Share2 className="w-3.5 h-3.5 text-gold-400" />
              <span>{pickText('Multi-session live sync active', 'मल्टी-सेशन लाइव सिंक सक्रिय', 'براہ راست دو سیشنز کی جانچ فعال ہے')}</span>
            </div>

            <button
              onClick={onClose}
              className="w-9 h-9 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white flex items-center justify-center transition-all border border-slate-700"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="bg-slate-950/80 px-4 sm:px-6 border-b border-slate-800 flex items-center gap-2 overflow-x-auto text-xs sm:text-sm">
          <button
            onClick={() => setActiveTab('board')}
            className={`py-3 px-4 font-bold ${fontClass} border-b-2 transition-all flex items-center gap-2 shrink-0 ${
              activeTab === 'board'
                ? 'border-emerald-500 text-emerald-400'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Layers className="w-4 h-4" />
            <span>{pickText('Digital Writing Board', 'डिजिटल लेखन बोर्ड', 'ڈیجیٹل رائٹنگ بورڈ')}</span>
          </button>

          <button
            onClick={() => setActiveTab('videos')}
            className={`py-3 px-4 font-bold ${fontClass} border-b-2 transition-all flex items-center gap-2 shrink-0 ${
              activeTab === 'videos'
                ? 'border-emerald-500 text-emerald-400'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Video className="w-4 h-4" />
            <span>{pickText(`Video Lessons (${formatNumber(classVideos.length)})`, `वीडियो पाठ (${formatNumber(classVideos.length)})`, `ریکارڈ شدہ اسباق (${formatNumber(classVideos.length)})`)}</span>
          </button>

          <button
            onClick={() => setActiveTab('materials')}
            className={`py-3 px-4 font-bold ${fontClass} border-b-2 transition-all flex items-center gap-2 shrink-0 ${
              activeTab === 'materials'
                ? 'border-emerald-500 text-emerald-400'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <BookOpen className="w-4 h-4" />
            <span>{pickText(`Syllabus Books (${formatNumber(classBooks.length)})`, `पाठ्यक्रम पुस्तकें (${formatNumber(classBooks.length)})`, `نصابی کتب و نوٹس (${formatNumber(classBooks.length)})`)}</span>
          </button>

          <button
            onClick={() => {
              setActiveTab('meeting');
              if (!meetingUrl) handleFetchMeetingLink();
            }}
            className={`py-3 px-4 font-bold ${fontClass} border-b-2 transition-all flex items-center gap-2 shrink-0 ${
              activeTab === 'meeting'
                ? 'border-emerald-500 text-emerald-400'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Radio className="w-4 h-4" />
            <span>{pickText('Live Meeting Room', 'लाइव मीटिंग कक्ष', 'لائیو کلاس روم لنک')}</span>
          </button>
        </div>

        {/* Tab Contents */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6">
          {classroomAccess.loading ? (
            <div className="max-w-lg mx-auto my-12 p-8 rounded-3xl bg-slate-950 border border-slate-800 text-center space-y-3">
              <div className="w-10 h-10 rounded-full border-2 border-emerald-500 border-t-transparent animate-spin mx-auto" />
              <p className={`text-sm text-slate-300 ${fontClass}`}>
                {pickText(
                  'Verifying class enrollment and security permissions...',
                  'कक्षा नामांकन और सुरक्षा अनुमतियों का सत्यापन हो रहा है...',
                  'کلاس میں داخلے اور سیکیورٹی اجازت نامے کی تصدیق ہو رہی ہے...'
                )}
              </p>
            </div>
          ) : !classroomAccess.canViewClassroom ? (
            <div className="max-w-xl mx-auto my-10 p-8 rounded-3xl bg-slate-950 border border-rose-800/70 text-center space-y-4 shadow-2xl">
              <div className="w-16 h-16 rounded-2xl bg-rose-950/80 border border-rose-700/70 flex items-center justify-center text-rose-400 mx-auto">
                <Lock className="w-8 h-8" />
              </div>
              <h3 className={`text-xl font-bold text-white ${fontClass}`}>
                {classroomAccess.isAlimaRestricted
                  ? pickText(
                      'Restricted Banat / Alima Classroom (Purdah Policy)',
                      'प्रतिबंधित बनात / आलिमा कक्षा (पर्दा नीति)',
                      'مخصوص شعبۂ بنات / عالمہ کلاس روم (پردہ پالیسی)'
                    )
                  : pickText(
                      'Classroom Enrollment Verification Required',
                      'कक्षा नामांकन सत्यापन आवश्यक है',
                      'کلاس روم میں داخلے کی تصدیق ضروری ہے'
                    )}
              </h3>
              <p className={`text-sm text-slate-300 leading-relaxed ${fontClass}`}>
                {classroomAccess.error ||
                  pickText(
                    'Only officially enrolled students of this specific class batch, its assigned instructor, or authorized institutional oversight may access the Digital Board, Video Lessons, and Syllabus Materials.',
                    'केवल इस विशेष बैच में आधिकारिक रूप से नामांकित छात्र, इसके नियुक्त शिक्षक, या अधिकृत प्रबंधन ही डिजिटल बोर्ड, वीडियो पाठ और पाठ्यक्रम सामग्री देख सकते हैं।',
                    'صرف اس کلاس میں باضابطہ داخلہ یافتہ طلبہ، مقرر کردہ استاذ، یا مجاز انتظامیہ ہی ڈیجیٹل بورڈ، ویڈیو اسباق اور نصابی کتب تک رسائی حاصل کر سکتے ہیں۔'
                  )}
              </p>
              <button
                onClick={onClose}
                className={`px-5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold ${fontClass} border border-slate-700`}
              >
                {pickText('Return to Directory', 'निर्देशिका पर लौटें', 'واپس جائیں')}
              </button>
            </div>
          ) : (
            <>
          {/* TAB 1: DIGITAL WRITING BOARD */}
          {activeTab === 'board' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span className={fontClass}>
                  {canManageBoard
                    ? pickText(
                        'You have instructor privileges to write, draw diagrams, and clear the board.',
                        'आपके पास बोर्ड पर लिखने, आरेख बनाने और बोर्ड साफ़ करने के शिक्षक अधिकार हैं।',
                        'آپ اس کلاس کے تفویض کردہ استاذ ہیں — تحریر، ڈرائنگ اور مسودات کا مکمل اختیار حاصل ہے۔'
                      )
                    : pickText(
                        'Student viewing mode: Synchronized in real-time with teacher strokes.',
                        'छात्र दृश्य मोड: शिक्षक के लेखन के साथ रीयल-टाइम में सिंक्रनाइज़।',
                        'طالب علم کا مشاہدہ موڈ: استاذ کے تمام اسباق و تحریریں براہِ راست ظاہر ہو رہی ہیں۔'
                      )}
                </span>
                <span className="font-mono text-emerald-400 font-bold">
                  {canManageBoard
                    ? pickText('TEACHER AUTHORIZED', 'शिक्षक अधिकृत', 'استاذ مجاز')
                    : pickText('STUDENT READ-ONLY', 'छात्र केवल-पठन', 'صرف مشاہدہ')}
                </span>
              </div>

              <DigitalWritingBoard
                classId={classItem.id}
                classNameTitle={pickText(classItem.name, classItem.name_hi || classItem.name, classItem.name_ur)}
                classNameTitleUr={classItem.name_ur}
                teacherName={pickText(classItem.teacher_name || '', classItem.teacher_name || '', classItem.teacher_name_ur || classItem.teacher_name || '')}
                isReadOnly={!canManageBoard}
              />
            </div>
          )}

          {/* TAB 2: RECORDED VIDEO LESSONS */}
          {activeTab === 'videos' && (
            <div className="space-y-6">
              {/* Top Controls: Add Lesson button for teacher */}
              <div className="flex items-center justify-between">
                <div>
                  <h3 className={`text-lg font-bold ${fontClass} text-white`}>
                    {pickText('Class Video Recordings Library', 'कक्षा वीडियो रिकॉर्डिंग लाइब्रेरी', 'اس کلاس کے تمام ریکارڈ شدہ اسباق')}
                  </h3>
                  <p className={`text-xs text-slate-400 ${fontClass}`}>
                    {pickText(
                      'Dedicated video archive for this specific batch.',
                      'इस विशेष बैच के लिए समर्पित वीडियो संग्रह।',
                      'ہر کلاس کا علیحدہ ویڈیو ذخیرہ: اسباق بترتیب اور نصابی نوٹس کے ہمراہ'
                    )}
                  </p>
                </div>

                {canManageBoard && (
                  <button
                    onClick={() => setShowAddLessonModal(true)}
                    className={`px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold ${fontClass} transition-all shadow flex items-center gap-1.5`}
                  >
                    <Plus className="w-4 h-4" />
                    <span>{pickText('Add Video Lesson', 'नया वीडियो पाठ जोड़ें', 'نیا درس شامل کریں')}</span>
                  </button>
                )}
              </div>

              {/* Video Player + Playlist Layout */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                {/* Active Player */}
                <div className="lg:col-span-8">
                  {selectedVideo ? (
                    <VideoLessonPlayer
                      lesson={selectedVideo}
                      relatedBooks={classBooks}
                      isEnrolledInClass={classroomAccess.isEnrolledStudent || classroomAccess.canWriteBoard}
                    />
                  ) : (
                    <div className="bg-slate-950 rounded-3xl border border-slate-800 p-12 text-center text-slate-400 space-y-3">
                      <Video className="w-12 h-12 text-slate-600 mx-auto" />
                      <p className={`text-sm ${fontClass}`}>
                        {pickText('No video selected.', 'कोई वीडियो चयनित नहीं है।', 'اس کلاس کے لیے ابھی کوئی ویڈیو منتخب نہیں ہے۔')}
                      </p>
                    </div>
                  )}
                </div>

                {/* Playlist Sidebar */}
                <div className="lg:col-span-4 space-y-3">
                  <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider font-mono">
                    {pickText(`Lessons in this Batch (${formatNumber(classVideos.length)})`, `इस बैच के पाठ (${formatNumber(classVideos.length)})`, `اس بیج کے اسباق (${formatNumber(classVideos.length)})`)}
                  </h4>

                  <div className="space-y-2.5 max-h-[500px] overflow-y-auto pe-1">
                    {classVideos.map((vid) => {
                      const isSelected = selectedVideo?.id === vid.id;
                      return (
                        <div
                          key={vid.id}
                          onClick={() => setSelectedVideo(vid)}
                          className={`p-3.5 rounded-2xl border cursor-pointer transition-all ${
                            isSelected
                              ? 'bg-emerald-950/70 border-emerald-500 shadow-lg'
                              : 'bg-slate-950/60 border-slate-800 hover:border-slate-700'
                          }`}
                        >
                          <div className="flex items-center justify-between text-[11px] mb-1.5">
                            <span className="font-mono text-emerald-400 font-bold">
                              {pickText('Lesson', 'पाठ', 'سبق')} #{formatNumber(vid.lesson_number)}
                            </span>
                            <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                              vid.access_type === 'free_in_full' 
                                ? 'bg-emerald-900 text-emerald-300' 
                                : vid.access_type === 'free_trial' 
                                ? 'bg-amber-900 text-amber-300' 
                                : 'bg-slate-800 text-slate-400'
                            }`}>
                              {vid.access_type === 'free_in_full'
                                ? pickText('FREE', 'निःशुल्क', 'مفت')
                                : vid.access_type === 'free_trial'
                                ? pickText('TRIAL', 'परीक्षण', 'آزمائشی')
                                : pickText('RESTRICTED', 'सीमित', 'مخصوص')}
                            </span>
                          </div>
                          <div className={`text-xs font-bold text-white ${fontClass} line-clamp-1`}>
                            {pickText(vid.title, vid.title_hi || vid.title, vid.title_ur)}
                          </div>
                          <div className="text-[11px] text-slate-400 font-mono mt-1 flex items-center justify-between">
                            <span>{formatText(vid.duration_formatted || '')}</span>
                            <span className="capitalize text-slate-500">{vid.storage_type}</span>
                          </div>
                        </div>
                      );
                    })}

                    {classVideos.length === 0 && (
                      <div className={`p-6 text-center text-xs text-slate-500 bg-slate-950/40 rounded-2xl border border-slate-800 ${fontClass}`}>
                        {pickText('No recorded lessons uploaded for this class yet.', 'इस कक्षा के लिए अभी तक कोई रिकॉर्डेड पाठ अपलोड नहीं किया गया है।', 'اس کلاس کے لیے ابھی تک کوئی ویڈیو سبق شامل نہیں کیا گیا۔')}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: SYLLABUS BOOKS & NOTES */}
          {activeTab === 'materials' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className={`text-base font-bold ${fontClass} text-white`}>
                  {pickText('Assigned Syllabus Books & References', 'निर्धारित पाठ्यक्रम पुस्तकें एवं संदर्भ', 'اس کلاس کے لیے مقررہ کتب و مطالعاتی مواد')}
                </h3>
                <span className="text-xs text-slate-400 font-mono">
                  {classItem.course_id}
                </span>
              </div>

              {classBooks.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {classBooks.map((b) => (
                    <div key={b.id} className="bg-slate-950 p-4 rounded-2xl border border-slate-800 space-y-3">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-gold-950/80 border border-gold-700/60 flex items-center justify-center text-gold-400">
                          <BookOpen className="w-5 h-5" />
                        </div>
                        <div>
                          <div className={`font-bold text-sm text-white ${fontClass}`}>
                            {pickText(b.title, b.title_hi || b.title, b.title_ur || b.title)}
                          </div>
                          <div className={`text-xs text-slate-400 ${fontClass}`}>
                            {pickText(b.author || '', b.author_hi || b.author || '', b.author_ur || b.author || '')}
                          </div>
                        </div>
                      </div>
                      <p className={`text-xs text-slate-400 line-clamp-2 ${fontClass}`}>
                        {pickText(b.description || '', b.description_hi || b.description || '', b.description_ur || b.description || '')}
                      </p>
                      <div className="pt-2 border-t border-slate-900 flex items-center justify-between text-xs">
                        <span className="text-slate-500">{b.language}</span>
                        {b.file_url && (
                          <a
                            href={b.file_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold flex items-center gap-1 text-xs"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                            <span>{pickText('Read PDF', 'पीडीएफ पढ़ें', 'مطالعہ')}</span>
                          </a>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="bg-slate-950 rounded-3xl border border-slate-800 p-10 text-center text-slate-400 space-y-2">
                  <BookOpen className="w-10 h-10 text-slate-600 mx-auto" />
                  <p className={`text-sm ${fontClass}`}>
                    {pickText(
                      'Syllabus books for this batch will be uploaded by the administration.',
                      'इस बैच की पाठ्यक्रम पुस्तकें प्रशासन द्वारा जल्द ही अपलोड की जाएँगी।',
                      'اس کورس کے لیے کتب کا باضابطہ پی ڈی ایف جلد اپلوڈ کیا جائے گا۔'
                    )}
                  </p>
                </div>
              )}
            </div>
          )}

          {/* TAB 4: LIVE MEETING ROOM */}
          {activeTab === 'meeting' && (
            <div className="max-w-xl mx-auto py-8 text-center space-y-6">
              <div className="w-16 h-16 rounded-3xl bg-emerald-950 border border-emerald-700 flex items-center justify-center text-emerald-400 mx-auto shadow-xl">
                <Radio className="w-8 h-8 animate-pulse text-emerald-400" />
              </div>

              <div className="space-y-2">
                <h3 className={`text-2xl font-bold ${fontClass} text-white`}>
                  {pickText('Live Interactive Classroom Session', 'लाइव इंटरैक्टिव कक्षा सत्र', 'براہِ راست آن لائن کلاس روم')}
                </h3>
                <p className={`text-xs sm:text-sm text-slate-300 ${fontClass} leading-relaxed`}>
                  {pickText(
                    'Classroom meeting link is authenticated and retrieved securely based on verified class enrollment.',
                    'कक्षा मीटिंग लिंक सत्यापित नामांकन के आधार पर सुरक्षित रूप से प्रदान किया जाता है।',
                    'سیکیورٹی قواعد کے تحت لائیو کلاس روم لنک صرف باضابطہ داخل طالب علم یا تفویض کردہ استاذ کے لیے مجاز ہے۔'
                  )}
                </p>
              </div>

              {meetingError && (
                <div className="p-4 rounded-2xl bg-rose-950/80 border border-rose-800 text-rose-300 text-xs flex items-center gap-3 text-start">
                  <AlertCircle className="w-5 h-5 shrink-0 text-rose-400" />
                  <span>{meetingError}</span>
                </div>
              )}

              {meetingUrl ? (
                <div className="p-5 rounded-2xl bg-emerald-950/80 border border-emerald-700 space-y-4">
                  <div className="text-xs text-emerald-300 font-mono flex items-center justify-center gap-2">
                    <CheckCircle className="w-4 h-4 text-emerald-400" />
                    <span>{pickText('Verified Active Classroom Session', 'सत्यापित सक्रिय कक्षा सत्र', 'مصدقہ فعال کلاس روم سیشن')}</span>
                  </div>
                  <a
                    href={meetingUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold ${fontClass} text-sm shadow-xl shadow-emerald-900/50 transition-all`}
                  >
                    <ExternalLink className="w-4 h-4" />
                    <span>{pickText('Enter Live Classroom', 'लाइव कक्षा में प्रवेश करें', 'کلاس روم میں داخل ہوں (Google Meet)')}</span>
                  </a>
                </div>
              ) : (
                <button
                  onClick={handleFetchMeetingLink}
                  disabled={loadingLink}
                  className={`px-6 py-3 rounded-2xl bg-emerald-700 hover:bg-emerald-600 text-white font-bold ${fontClass} text-xs sm:text-sm transition-all shadow disabled:opacity-50`}
                >
                  {loadingLink
                    ? pickText('Verifying enrollment...', 'नामांकन सत्यापित हो रहा है...', 'تصدیق ہو رہی ہے...')
                    : pickText('Access Meeting Room', 'मीटिंग कक्ष खोलें', 'میٹنگ لنک حاصل کریں')}
                </button>
              )}
            </div>
          )}
            </>
          )}
        </div>

        {/* Modal: Teacher Add Video Lesson */}
        {showAddLessonModal && (
          <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
            <div className="bg-slate-900 border border-emerald-600/50 rounded-3xl max-w-lg w-full p-6 space-y-4 shadow-2xl relative">
              <button
                onClick={() => setShowAddLessonModal(false)}
                className="absolute top-4 end-4 text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="space-y-1">
                <h3 className={`text-lg font-bold ${fontClass} text-white`}>
                  {pickText('Publish Recorded Video Lesson', 'रिकॉर्डेड वीडियो पाठ प्रकाशित करें', 'اس کلاس کے لیے نیا ویڈیو درس شامل کریں')}
                </h3>
                <p className="text-xs text-slate-400 font-mono">
                  {pickText('Target Class:', 'लक्षित कक्षा:', 'منتخب کلاس:')} {classItem.id} ({pickText(classItem.name, classItem.name_hi || classItem.name, classItem.name_ur)})
                </p>
              </div>

              {formError && (
                <div className="p-3 rounded-xl bg-rose-950/80 border border-rose-800 text-rose-300 text-xs">
                  {formError}
                </div>
              )}

              <form onSubmit={handleCreateLesson} className="space-y-3 text-xs">
                <div>
                  <label className={`block text-slate-300 ${fontClass} mb-1`}>
                    {pickText('Lesson Title (Urdu):', 'पाठ शीर्षक (उर्दू):', 'عنوان درس (اردو):')}
                  </label>
                  <input
                    type="text"
                    required
                    dir="rtl"
                    value={lessonForm.title_ur}
                    onChange={(e) => setLessonForm({ ...lessonForm, title_ur: e.target.value })}
                    placeholder="مثال: احکامِ طہارت و سننِ وضو کا عملی طریقہ"
                    className="w-full bg-slate-950 text-white rounded-xl px-3 py-2 border border-slate-700 font-urdu focus:outline-none focus:border-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-slate-300 mb-1">
                    {pickText('Lesson Title (English):', 'पाठ शीर्षक (अंग्रेज़ी):', 'عنوان درس (انگریزی):')}
                  </label>
                  <input
                    type="text"
                    value={lessonForm.title}
                    onChange={(e) => setLessonForm({ ...lessonForm, title: e.target.value })}
                    placeholder="e.g. Practical Taharah & Wudu Sunnahs"
                    className="w-full bg-slate-950 text-white rounded-xl px-3 py-2 border border-slate-700 focus:outline-none focus:border-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-slate-300 mb-1">
                    {pickText('Lesson Title (Hindi):', 'पाठ शीर्षक (हिन्दी):', 'عنوان درس (ہندی):')}
                  </label>
                  <input
                    type="text"
                    value={lessonForm.title_hi}
                    onChange={(e) => setLessonForm({ ...lessonForm, title_hi: e.target.value })}
                    placeholder="उदा. तहारत और वज़ू के मसाइल"
                    className="w-full bg-slate-950 text-white rounded-xl px-3 py-2 border border-slate-700 font-hindi focus:outline-none focus:border-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-slate-300 mb-1">
                    {pickText('Video URL (Direct MP4 or YouTube embed):', 'वीडियो लिंक (YouTube / MP4 / Cloud URL):', 'ویڈیو لنک (YouTube / MP4 / Cloud URL):')}
                  </label>
                  <input
                    type="text"
                    required
                    value={lessonForm.video_url}
                    onChange={(e) => setLessonForm({ ...lessonForm, video_url: e.target.value })}
                    className="w-full bg-slate-950 text-white rounded-xl px-3 py-2 border border-slate-700 font-mono focus:outline-none focus:border-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-slate-300 mb-1">
                    {pickText('Or Upload Video File (MP4 / WebM):', 'या वीडियो फ़ाइल अपलोड करें (MP4 / WebM):', 'یا ویڈیو فائل اپ لوڈ کریں (MP4 / WebM):')}
                  </label>
                  <input
                    type="file"
                    accept="video/mp4,video/webm,video/ogg,video/quicktime"
                    onChange={handleLessonFileChange}
                    className="w-full bg-slate-950 text-slate-200 rounded-xl px-3 py-1.5 border border-slate-700"
                  />
                  {uploadNotice && (
                    <span className="text-[10px] text-amber-300 block mt-1">{uploadNotice}</span>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-300 mb-1">
                      {pickText('Duration (Minutes):', 'अवधि (मिनट):', 'دورانیہ (منٹ):')}
                    </label>
                    <input
                      type="number"
                      value={lessonForm.duration_minutes}
                      onChange={(e) => setLessonForm({ ...lessonForm, duration_minutes: Number(e.target.value) })}
                      className="w-full bg-slate-950 text-white rounded-xl px-3 py-2 border border-slate-700 font-mono"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-300 mb-1">
                      {pickText('Access Type:', 'पहुँच का प्रकार:', 'رسائی کی قسم:')}
                    </label>
                    <select
                      value={lessonForm.access_type}
                      onChange={(e) => setLessonForm({ ...lessonForm, access_type: e.target.value as any })}
                      className={`w-full bg-slate-950 text-white rounded-xl px-3 py-2 border border-slate-700 ${fontClass} text-xs`}
                    >
                      <option value="free_trial">{pickText('Free Trial Eligible', 'निःशुल्क परीक्षण पात्र', 'مفت آزمائش (Free Trial Eligible)')}</option>
                      <option value="restricted">{pickText('Restricted to Enrolled Students', 'केवल नामांकित छात्रों के लिए', 'باضابطہ طلبہ (Restricted)')}</option>
                    </select>
                    <p className={`text-[10px] text-amber-400/90 ${fontClass} mt-1`}>
                      {pickText(
                        'Notice: Only the President can approve "Fully Free" access. Faculty may only choose Free Trial or Restricted.',
                        'सूचना: केवल अध्यक्ष ही "पूर्णतः निःशुल्क" की अनुमति दे सकते हैं। शिक्षक केवल परीक्षण या सीमित विकल्प चुन सकते हैं।',
                        'تنبیہ: "مکمل مفت" (Free in Full) قرار دینے کا مجاز صرف صدرِ جامعہ ہیں۔ اساتذہ صرف آزمائشی یا باضابطہ درس اپلوڈ کر سکتے ہیں۔'
                      )}
                    </p>
                  </div>
                </div>

                <div>
                  <label className="block text-slate-300 mb-1">
                    {pickText('Related Notes / Worksheet Title:', 'संबंधित नोट्स / कार्यपत्रक शीर्षक:', 'متعلقہ نوٹس / ورک شیٹ عنوان:')}
                  </label>
                  <input
                    type="text"
                    value={lessonForm.related_notes_title}
                    onChange={(e) => setLessonForm({ ...lessonForm, related_notes_title: e.target.value })}
                    placeholder={pickText('e.g. Summary Notes (PDF)', 'जैसे: सारांश नोट्स (PDF)', 'مثال: خلاصۂ احکامِ طہارت (PDF)')}
                    className={`w-full bg-slate-950 text-white rounded-xl px-3 py-2 border border-slate-700 ${fontClass}`}
                  />
                </div>

                <div className="pt-3 flex items-center justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setShowAddLessonModal(false)}
                    className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300"
                  >
                    {pickText('Cancel', 'रद्द करें', 'منسوخ')}
                  </button>
                  <button
                    type="submit"
                    className={`px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold ${fontClass} shadow`}
                  >
                    {pickText('Publish Lesson', 'पाठ प्रकाशित करें', 'شائع کریں')}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
