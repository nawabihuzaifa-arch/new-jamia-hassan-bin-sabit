import React, { useState, useEffect } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { useAuth } from '../../context/AuthContext';
import { OFFICIAL_COURSES, WEEKDAY_OPTIONS, INITIAL_STUDENTS } from '../../data/madrasaData';
import { ClassItem, Teacher, ClassEnrollment, Student, WeekdayName } from '../../types';
import { supabaseDataService } from '../../services/supabaseDataService';
import { 
  Video, 
  MapPin, 
  Calendar, 
  Clock, 
  User, 
  GraduationCap, 
  Search, 
  CheckCircle, 
  ShieldCheck, 
  ExternalLink,
  BookOpen,
  Filter,
  CheckSquare,
  Layers,
  Plus,
  Users,
  AlertCircle,
  X,
  UserPlus,
  Sparkles,
  Info
} from 'lucide-react';
import { ClassDigitalRoomView } from '../classroom/ClassDigitalRoomView';
import { AdvertisementBanner } from './AdvertisementBanner';

interface ClassesDirectoryViewProps {
  initialMode?: 'all' | 'online' | 'offline';
  onSelectCourseForAdmission: (courseId: string) => void;
  onNavigateToAttendance: (mode: 'online' | 'offline') => void;
}

export const ClassesDirectoryView: React.FC<ClassesDirectoryViewProps> = ({
  initialMode = 'all',
  onSelectCourseForAdmission,
  onNavigateToAttendance
}) => {
  const { language, direction, fontClass, pickText, formatNumber, formatText } = useLanguage();
  const { role, profile } = useAuth();
  const [activeMode, setActiveMode] = useState<'all' | 'online' | 'offline'>(initialMode);
  const [selectedCourseFilter, setSelectedCourseFilter] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [activeRoomClass, setActiveRoomClass] = useState<ClassItem | null>(null);

  // Dynamic classes state loaded from supabaseDataService (with local storage persistence)
  const [classesList, setClassesList] = useState<ClassItem[]>([]);
  const [teachersList, setTeachersList] = useState<Teacher[]>([]);
  const [isLoadingClasses, setIsLoadingClasses] = useState(false);
  const [readError, setReadError] = useState<string | null>(null);

  // Presidential Add New Class Modal State
  const [showAddClassModal, setShowAddClassModal] = useState(false);
  const [showPresidentOnlyNotice, setShowPresidentOnlyNotice] = useState(false);
  const [isSubmittingClass, setIsSubmittingClass] = useState(false);
  const [classFormFeedback, setClassFormFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // New Class Form State (supports standard and custom extra classes)
  const [newClassForm, setNewClassForm] = useState<{
    name: string;
    name_ur: string;
    class_type: 'online' | 'offline' | 'hybrid';
    course_id: string;
    teacher_id: string;
    description: string;
    description_ur: string;
    schedule_days: WeekdayName[];
    start_time: string;
    end_time: string;
    start_date: string;
    end_date: string;
    capacity: number;
    is_active: boolean;
    room_number: string;
    meeting_link: string;
  }>({
    name: '',
    name_ur: '',
    class_type: initialMode === 'all' ? 'online' : initialMode,
    course_id: 'none',
    teacher_id: 'tch-001',
    description: '',
    description_ur: '',
    schedule_days: ['Monday', 'Wednesday', 'Friday'],
    start_time: '10:00 AM',
    end_time: '11:30 AM',
    start_date: '2026-08-01',
    end_date: '2027-06-30',
    capacity: 40,
    is_active: true,
    room_number: 'Hall 101 (Main Campus)',
    meeting_link: 'https://meet.google.com/jhb-live'
  });

  // Class Roster / Details Modal State
  const [selectedClassForRoster, setSelectedClassForRoster] = useState<ClassItem | null>(null);
  const [rosterEnrollments, setRosterEnrollments] = useState<(ClassEnrollment & { student?: Student })[]>([]);
  const [isLoadingRoster, setIsLoadingRoster] = useState(false);
  const [selectedStudentToEnroll, setSelectedStudentToEnroll] = useState<string>('');
  const [enrollFeedback, setEnrollFeedback] = useState<string | null>(null);

  // Load Classes and Teachers from service
  const loadClassesAndTeachers = async () => {
    setIsLoadingClasses(true);
    setReadError(null);
    try {
      const readOpts = { throwOnError: true };
      const [cls, tchs] = await Promise.all([
        supabaseDataService.getClasses(readOpts),
        supabaseDataService.getTeachers(undefined, readOpts)
      ]);
      setClassesList(cls);
      setTeachersList(tchs);
    } catch (e: any) {
      setReadError(e?.message || 'Classes load failed.');
    } finally {
      setIsLoadingClasses(false);
    }
  };

  useEffect(() => {
    loadClassesAndTeachers();
  }, []);

  // Filtered classes according to mode, course, and search
  const filteredClasses = classesList.filter(cls => {
    const matchesMode = activeMode === 'all'
      ? true
      : activeMode === 'online' 
        ? cls.class_type === 'online' || cls.class_type === 'hybrid'
        : cls.class_type === 'offline' || cls.class_type === 'hybrid';

    const matchesCourse = selectedCourseFilter === 'all' || cls.course_id === selectedCourseFilter;

    const matchesSearch = 
      cls.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (cls.name_ur && cls.name_ur.includes(searchTerm)) ||
      (cls.teacher_name && cls.teacher_name.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (cls.teacher_name_ur && cls.teacher_name_ur.includes(searchTerm)) ||
      cls.id.toLowerCase().includes(searchTerm.toLowerCase());

    return matchesMode && matchesCourse && matchesSearch;
  });

  // Handle opening New Class Modal (strictly President-only — never auto-promote unauthorized users)
  const handleOpenAddClass = () => {
    if (role !== 'president') {
      setShowPresidentOnlyNotice(true);
      return;
    }
    setNewClassForm(prev => ({
      ...prev,
      class_type: activeMode === 'all' ? 'online' : activeMode,
      teacher_id: teachersList[0]?.id || 'tch-001'
    }));
    setClassFormFeedback(null);
    setShowAddClassModal(true);
  };

  // Preset example click handler for extra classes (Special Tajweed, Arabic Speaking, etc.)
  const handleApplyPresetExample = (preset: { name: string; name_ur: string; course_id?: string }) => {
    setNewClassForm(prev => ({
      ...prev,
      name: preset.name,
      name_ur: preset.name_ur,
      course_id: preset.course_id || 'none'
    }));
  };

  // Submit New Class
  const handleCreateNewClass = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmittingClass(true);
    setClassFormFeedback(null);

    const assignedTeacher = teachersList.find(t => t.id === newClassForm.teacher_id);

    const res = await supabaseDataService.createClass({
      name: newClassForm.name,
      name_ur: newClassForm.name_ur,
      class_type: newClassForm.class_type,
      course_id: newClassForm.course_id,
      teacher_id: newClassForm.teacher_id,
      teacher_name: assignedTeacher?.name || 'Assigned Instructor',
      teacher_name_ur: assignedTeacher?.name_ur || 'معلم صاحب',
      description: newClassForm.description,
      description_ur: newClassForm.description_ur,
      schedule_days: newClassForm.schedule_days,
      start_time: newClassForm.start_time,
      end_time: newClassForm.end_time,
      start_date: newClassForm.start_date,
      end_date: newClassForm.end_date,
      capacity: Number(newClassForm.capacity) || 40,
      is_active: newClassForm.is_active,
      room_number: newClassForm.room_number,
      meeting_link: newClassForm.meeting_link
    }, { role, fullName: profile?.full_name });

    setIsSubmittingClass(false);

    if (res.success && res.data) {
      setClassFormFeedback({
        type: 'success',
        message: pickText(
          `Class "${res.data.name}" has been successfully created and registered!`,
          `कक्षा "${res.data.name}" सफलतापूर्वक बनाई और पंजीकृत की गई!`,
          `کلاس "${res.data.name_ur}" کامیابی کے ساتھ تشکیل پا کر رجسٹر ہو گئی ہے!`
        )
      });
      await loadClassesAndTeachers();
      setTimeout(() => {
        setShowAddClassModal(false);
        setClassFormFeedback(null);
        // Reset form
        setNewClassForm({
          name: '',
          name_ur: '',
          class_type: activeMode === 'all' ? 'online' : activeMode,
          course_id: 'none',
          teacher_id: teachersList[0]?.id || 'tch-001',
          description: '',
          description_ur: '',
          schedule_days: ['Monday', 'Wednesday', 'Friday'],
          start_time: '10:00 AM',
          end_time: '11:30 AM',
          start_date: '2026-08-01',
          end_date: '2027-06-30',
          capacity: 40,
          is_active: true,
          room_number: 'Hall 101 (Main Campus)',
          meeting_link: 'https://meet.google.com/jhb-live'
        });
      }, 1500);
    } else {
      setClassFormFeedback({
        type: 'error',
        message: res.error || pickText('Failed to create class. Please verify inputs.', 'कक्षा बनाने में विफल। कृपया विवरण जांचें।', 'کلاس تشکیل دینے میں ناکامی۔')
      });
    }
  };

  // Toggle class active status
  const handleToggleClassActive = async (cls: ClassItem) => {
    const nextActive = !cls.is_active;
    const res = await supabaseDataService.updateClass(cls.id, {
      is_active: nextActive,
      status: nextActive ? 'scheduled' : 'cancelled'
    }, { role, fullName: profile?.full_name });

    if (res.success) {
      await loadClassesAndTeachers();
    }
  };

  // Open Roster Drawer
  const handleOpenRoster = async (cls: ClassItem) => {
    setSelectedClassForRoster(cls);
    setIsLoadingRoster(true);
    setEnrollFeedback(null);
    try {
      const enr = await supabaseDataService.getClassEnrollments(cls.id);
      setRosterEnrollments(enr.data);
    } catch (e) {
      console.warn('Error loading enrollments:', e);
    } finally {
      setIsLoadingRoster(false);
    }
  };

  // Enroll student in selected class
  const handleEnrollStudent = async () => {
    if (!selectedClassForRoster || !selectedStudentToEnroll) return;
    setEnrollFeedback(null);
    const res = await supabaseDataService.enrollStudentInClass(
      selectedClassForRoster.id,
      selectedStudentToEnroll,
      { role, fullName: profile?.full_name }
    );
    if (res.success) {
      setEnrollFeedback(
        pickText(
          'Student successfully enrolled!',
          'छात्र सफलतापूर्वक नामांकित हो गया!',
          'طالب علم کو کامیابی سے شامل کر لیا گیا ہے۔'
        )
      );
      const enr = await supabaseDataService.getClassEnrollments(selectedClassForRoster.id);
      setRosterEnrollments(enr.data);
      setSelectedStudentToEnroll('');
    } else {
      setEnrollFeedback(res.error || pickText('Enrollment failed.', 'नामांकन विफल रहा।', 'داخلہ ناکام رہا۔'));
    }
  };

  const getDayLabel = (day: string) => {
    const found = WEEKDAY_OPTIONS.find(w => w.id === day);
    if (!found) return day.slice(0, 3);
    if (language === 'en') return found.name_en.slice(0, 3);
    if (language === 'hi') return found.name_hi;
    return found.name_ur;
  };

  return (
    <div dir={direction} className={`max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8 animate-in fade-in duration-300 ${fontClass}`}>
      {readError && (
        <div className={`p-4 bg-amber-50 border border-amber-300 text-amber-950 rounded-2xl text-xs sm:text-sm flex flex-wrap items-center justify-between gap-3 shadow-xs ${fontClass}`} role="alert">
          <div className="flex items-center gap-2.5">
            <AlertCircle className="w-5 h-5 text-amber-600 shrink-0" />
            <div>
              <div className="font-bold">{pickText('Classes could not be loaded', 'कक्षाएँ लोड नहीं हो सकीं', 'کلاسز لوڈ نہیں ہو سکیں')}</div>
              <div className="text-[11px] opacity-80 break-words">{readError}</div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => loadClassesAndTeachers()}
            disabled={isLoadingClasses}
            className="px-4 py-2 rounded-xl bg-amber-600 text-white font-bold text-xs hover:bg-amber-700 disabled:opacity-60"
          >
            {isLoadingClasses ? pickText('Retrying...', 'पुनः प्रयास...', 'دوبارہ کوشش...') : pickText('Retry', 'पुनः प्रयास करें', 'دوبارہ کوشش کریں')}
          </button>
        </div>
      )}

      {/* Hero Header */}
      <div className={`p-8 sm:p-10 rounded-3xl text-white shadow-xl border-b-4 ${
        activeMode === 'online'
          ? 'bg-gradient-to-r from-teal-950 via-emerald-900 to-teal-900 border-teal-400'
          : activeMode === 'offline'
            ? 'bg-gradient-to-r from-amber-950 via-yellow-950 to-stone-900 border-amber-400'
            : 'bg-gradient-to-r from-emerald-950 via-slate-900 to-teal-950 border-gold-400'
      }`}>
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <div className={`inline-flex items-center gap-2 px-3.5 py-1 rounded-full text-xs font-bold ${
              activeMode === 'online'
                ? 'bg-teal-800/80 text-teal-200 border border-teal-600/40'
                : activeMode === 'offline'
                  ? 'bg-amber-800/80 text-amber-200 border border-amber-600/40'
                  : 'bg-emerald-800/80 text-gold-300 border border-gold-400/40'
            }`}>
              {activeMode === 'online' ? (
                <Video className="w-3.5 h-3.5" />
              ) : activeMode === 'offline' ? (
                <MapPin className="w-3.5 h-3.5" />
              ) : (
                <Layers className="w-3.5 h-3.5" />
              )}
              <span>
                {activeMode === 'online'
                  ? pickText('Online Learning Circles (Virtual Campus)', 'ऑनलाइन शिक्षण मंडल (वर्चुअल कैंपस)', 'آن لائن تعلیمی حلقہ جات (ورچوئل کیمپس)')
                  : activeMode === 'offline'
                    ? pickText('On-Campus Teaching Circles (Physical Campus)', 'कैंपस शिक्षण मंडल (प्रत्यक्ष कैंपस)', 'حضوری تدریسی حلقہ جات (مرکزی کیمپس)')
                    : pickText('Classes Directory & Custom Class Management', 'कक्षा निर्देशिका व कस्टम कक्षा प्रबंधन', 'جامعہ حسّان بن ثابتؓ — کلاسوں کی فہرست و ایڈ نیو کلاس')}
              </span>
            </div>

            <h1 className={`text-3xl sm:text-4xl font-bold leading-tight ${fontClass}`}>
              {activeMode === 'online'
                ? pickText('Online Classes & Virtual Batches', 'ऑनलाइन कक्षाएँ एवं वर्चुअल बैच', 'جامعہ حسّان بن ثابتؓ — آن لائن کلاسز و بیجز')
                : activeMode === 'offline'
                  ? pickText('Offline On-Campus Classes & Batches', 'ऑफ़लाइन कैंपस कक्षाएँ एवं बैच', 'جامعہ حسّان بن ثابتؓ — حضوری کلاسز و بیجز')
                  : pickText('Classes Directory & Batch Management', 'कक्षा निर्देशिका एवं बैच प्रबंधन', 'جامعہ حسّان بن ثابتؓ — کلاسوں کی فہرست (ڈائریکٹری)')}
            </h1>

            {/* DIRECTLY BELOW HEADING: PROMINENT "+ Add New Class" BUTTON */}
            <div className="pt-2 pb-1">
              <button
                onClick={handleOpenAddClass}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-3 px-6 sm:px-8 py-3.5 sm:py-4 rounded-2xl bg-gradient-to-r from-amber-400 via-amber-500 to-amber-600 hover:from-amber-300 hover:to-amber-500 text-slate-950 font-black text-sm sm:text-base shadow-2xl transition-all transform hover:-translate-y-0.5 border-2 border-amber-200 ring-4 ring-gold-400/40 active:scale-95 cursor-pointer"
                title={pickText('Presidential Authority: Add New Standard or Custom Extra Class', 'अध्यक्षीय अधिकार: नई कक्षा जोड़ें', 'صدارتی اختیار: نئی کلاس شامل کریں')}
              >
                <Plus className="w-5 h-5 sm:w-6 sm:h-6 stroke-[3] text-slate-950 shrink-0" />
                <span className={`${fontClass} text-base sm:text-lg font-black whitespace-nowrap`}>
                  {pickText('+ Add New Class', '+ नई कक्षा जोड़ें', '+ نئی کلاس شامل کریں')}
                </span>
                <span className="text-xs bg-slate-950 text-gold-300 px-3 py-1 rounded-full font-bold uppercase tracking-wider shrink-0 font-sans">
                  {pickText('President', 'अध्यक्ष', 'صدرِ محترم')}
                </span>
              </button>
            </div>

            <p className={`text-sm sm:text-base text-slate-200 leading-relaxed ${fontClass}`}>
              {activeMode === 'online'
                ? pickText(
                    'Interactive online sessions with secure meeting links, experienced faculty, and live attendance tracking across all 8 official courses.',
                    'सभी ८ पाठ्यक्रमों में सुरक्षित मीटिंग लिंक, अनुभवी शिक्षकों और लाइव उपस्थिति ट्रैकिंग के साथ ऑनलाइन कक्षाएँ।',
                    'دنیا بھر سے طلبہ و طالبات کے لیے براہ راست آن لائن اسباق، لائیو کلاس رومز اور انفرادی رہنمائی۔ تمام ۸ سرکاری کورسز میں آن لائن بیجز میسر ہیں۔'
                  )
                : activeMode === 'offline'
                  ? pickText(
                      'Physical classroom education conducted at Main Campus and Banat Academy with certified faculty and strict daily on-campus attendance.',
                      'मुख्य कैंपस व बनात अकादमी में अनुभवी शिक्षकों की देखरेख में दैनिक प्रत्यक्ष कक्षाएँ।',
                      'مرکزی کیمپس اور شعبۂ بنات میں باقاعدہ روزانہ کی بنیاد پر اساتذۂ کرام کے سامنے بیٹھ کر باضابطہ درسی تعلیم، علمی تربیت اور حاضری کا نظام۔'
                    )
                  : pickText(
                      'Explore all online and offline batches across our 8 official courses and custom extra classes. Authorized presidential management.',
                      'सभी ८ आधिकारिक पाठ्यक्रमों एवं विशेष कक्षाओं के ऑनलाइन व ऑफ़लाइन बैच देखें।',
                      'تمام ۸ سرکاری کورسز، آن لائن بیجز، حضوری کلاسز اور خصوصی اضافی کلاسز کی مکمل فہرست۔ صدرِ محترم یہاں سے کسی بھی وقت نئی کلاس تشکیل دے سکتے ہیں۔'
                    )}
            </p>
          </div>

          {/* Quick Mode Toggle & Attendance Link */}
          <div className="flex flex-col sm:flex-row md:flex-col gap-3 shrink-0">
            <div className="bg-black/25 backdrop-blur-md p-1.5 rounded-2xl flex items-center border border-white/10 gap-1">
              <button
                onClick={() => setActiveMode('all')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
                  activeMode === 'all' ? 'bg-emerald-700 text-white shadow-md' : 'text-slate-300 hover:text-white'
                }`}
              >
                <Layers className="w-3.5 h-3.5" />
                <span>{pickText('All', 'सभी', 'تمام')}</span>
              </button>
              <button
                onClick={() => setActiveMode('online')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
                  activeMode === 'online' ? 'bg-teal-600 text-white shadow-md' : 'text-slate-300 hover:text-white'
                }`}
              >
                <Video className="w-3.5 h-3.5" />
                <span>{pickText('Online', 'ऑनलाइन', 'آن لائن')}</span>
              </button>
              <button
                onClick={() => setActiveMode('offline')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
                  activeMode === 'offline' ? 'bg-amber-600 text-white shadow-md' : 'text-slate-300 hover:text-white'
                }`}
              >
                <MapPin className="w-3.5 h-3.5" />
                <span>{pickText('Offline', 'ऑफ़लाइन', 'حضوری')}</span>
              </button>
            </div>

            <button
              onClick={handleOpenAddClass}
              className="px-5 py-3 rounded-2xl bg-gradient-to-r from-amber-400 via-amber-500 to-amber-600 hover:from-amber-300 hover:to-amber-500 text-slate-950 text-xs sm:text-sm font-black shadow-xl flex items-center justify-center gap-2 transition-all transform hover:-translate-y-0.5 border-2 border-amber-300/80 ring-2 ring-gold-400/40"
            >
              <Plus className="w-4 h-4 sm:w-5 sm:h-5 stroke-[3] text-slate-950" />
              <span className={fontClass}>{pickText('+ Add New Class', '+ नई कक्षा जोड़ें', '+ نئی کلاس شامل کریں')}</span>
              {role === 'president' ? (
                <span className="text-[10px] bg-slate-950 text-gold-300 px-2 py-0.5 rounded-full font-bold">
                  {pickText('President', 'अध्यक्ष', 'صدرِ محترم')}
                </span>
              ) : (
                <span className="text-[10px] bg-emerald-950/20 text-slate-900 px-2 py-0.5 rounded-full font-bold">
                  {pickText('President Only', 'केवल अध्यक्ष', 'صرف صدرِ محترم')}
                </span>
              )}
            </button>

            <button
              onClick={() => onNavigateToAttendance(activeMode === 'offline' ? 'offline' : 'online')}
              className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-white text-xs font-bold flex items-center justify-center gap-2 transition-colors"
            >
              <CheckSquare className="w-4 h-4 text-gold-400" />
              <span>
                {activeMode === 'offline'
                  ? pickText('Offline Attendance & WhatsApp Logs', 'ऑफ़लाइन उपस्थिति व व्हाट्सएप लॉग', 'حضوری حاضری و واٹس ایپ نوٹیفکیشن')
                  : pickText('Online Attendance & Logs', 'ऑनलाइन उपस्थिति व लॉग', 'آن لائن حاضری و والدین نوٹیفکیشن')}
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* Classes Directory Targeted Advertisement */}
      <AdvertisementBanner
        placement="classes_directory"
        language={language}
        className="rounded-2xl overflow-hidden shadow-sm"
      />

      {/* Filter and Search Bar */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute start-3 top-3.5" />
          <input
            type="text"
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            placeholder={pickText('Search by class or teacher...', 'कक्षा या शिक्षक के नाम से खोजें...', 'کلاس یا استاذ کے نام سے تلاش کریں...')}
            className="w-full ps-9 pe-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
          <div className="flex flex-wrap items-center gap-2 min-w-0 max-w-full">
            <span className="text-xs font-bold text-slate-500 whitespace-nowrap flex items-center gap-1">
              <Filter className="w-3.5 h-3.5" />
              {pickText('Filter Course:', 'पाठ्यक्रम चुनें:', 'کورس منتخب کریں:')}
            </span>
            <select
              value={selectedCourseFilter}
              onChange={e => setSelectedCourseFilter(e.target.value)}
              className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-600 w-full sm:w-auto max-w-full min-w-0"
            >
              <option value="all">{pickText('All Courses & Extra Classes', 'सभी पाठ्यक्रम व अतिरिक्त कक्षाएँ', 'تمام کورسز و اضافی کلاسز')}</option>
              {OFFICIAL_COURSES.map(c => (
                <option key={c.id} value={c.id}>
                  {pickText(c.name, c.name_hi, c.name_ur)} ({pickText(c.duration, c.duration_hi, c.duration)})
                </option>
              ))}
              <option value="specialized-course">{pickText('Special Extra Classes', 'विशेष अतिरिक्त कक्षाएँ', 'خصوصی / اضافی کلاسز')}</option>
            </select>
          </div>

          <button
            onClick={handleOpenAddClass}
            className="px-3.5 py-2 bg-emerald-850 hover:bg-emerald-900 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-sm transition-colors shrink-0"
          >
            <Plus className="w-3.5 h-3.5 text-gold-400" />
            <span>{pickText('+ Add New Class', '+ नई कक्षा जोड़ें', '+ نئی کلاس شامل کریں')}</span>
          </button>
        </div>
      </div>

      {/* Classes Grid */}
      {filteredClasses.length === 0 ? (
        <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center space-y-4 shadow-sm">
          <BookOpen className="w-12 h-12 text-slate-300 mx-auto" />
          <h3 className={`text-base font-bold text-slate-800 ${fontClass}`}>
            {pickText('No classes matching your filter', 'आपके फ़िल्टर से कोई कक्षा मेल नहीं खाती', 'اس فلٹر کے مطابق کوئی کلاس دستیاب نہیں ہے')}
          </h3>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            {pickText(
              'The President can create any standard or custom extra class using the "+ Add New Class" button above.',
              'अध्यक्ष ऊपर दिए गए "+ नई कक्षा जोड़ें" बटन से कोई भी नई या विशेष कक्षा बना सकते हैं।',
              'صدرِ محترم اوپر دیے گئے "+ نئی کلاس شامل کریں" بٹن سے کوئی بھی حسبِ ضرورت کلاس تشکیل دے سکتے ہیں۔'
            )}
          </p>
          <div className="flex justify-center gap-3 pt-2">
            <button
              onClick={() => { setSelectedCourseFilter('all'); setSearchTerm(''); }}
              className="px-4 py-2 bg-slate-200 text-slate-800 rounded-xl text-xs font-bold hover:bg-slate-300"
            >
              {pickText('Reset All Filters', 'सभी फ़िल्टर रीसेट करें', 'تمام فلٹرز ری سیٹ کریں')}
            </button>
            <button
              onClick={handleOpenAddClass}
              className="px-4 py-2 bg-emerald-850 text-white rounded-xl text-xs font-bold hover:bg-emerald-900 flex items-center gap-1.5 shadow-sm"
            >
              <Plus className="w-3.5 h-3.5 text-gold-400" />
              <span>{pickText('+ Add New Class', '+ नई कक्षा जोड़ें', '+ نئی کلاس شامل کریں')}</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredClasses.map(cls => {
            const isOnline = cls.class_type === 'online';
            const courseObj = OFFICIAL_COURSES.find(c => c.id === cls.course_id);

            return (
              <div
                key={cls.id}
                className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm hover:shadow-md transition-shadow flex flex-col justify-between space-y-5"
              >
                <div className="space-y-4">
                  {/* Top Badges */}
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-mono font-bold px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 border border-slate-200">
                      {cls.id}
                    </span>
                    <span className={`text-[11px] font-bold px-3 py-1 rounded-full flex items-center gap-1 ${
                      isOnline 
                        ? 'bg-teal-100 text-teal-900 border border-teal-200' 
                        : 'bg-amber-100 text-amber-900 border border-amber-200'
                    }`}>
                      {isOnline ? <Video className="w-3 h-3" /> : <MapPin className="w-3 h-3" />}
                      <span>
                        {isOnline
                          ? pickText('Online (Virtual)', 'ऑनलाइन (वर्चुअल)', 'آن لائن (ورچوئل)')
                          : pickText('Offline (Campus)', 'ऑफ़लाइन (कैंपस)', 'حضوری (کیمپس)')}
                      </span>
                    </span>
                  </div>

                  {/* Class Name & Course */}
                  <div>
                    <h3 className={`font-bold text-slate-900 text-base ${fontClass} leading-snug`}>
                      {pickText(cls.name, cls.name_hi || cls.name, cls.name_ur || cls.name)}
                    </h3>
                    {courseObj && (
                      <span className={`text-xs text-emerald-800 font-semibold ${fontClass} mt-0.5 block`}>
                        {pickText(courseObj.name, courseObj.name_hi || courseObj.name, courseObj.name_ur)} ({pickText(courseObj.duration, courseObj.duration_hi || courseObj.duration, courseObj.duration_ur || courseObj.duration)})
                      </span>
                    )}
                  </div>

                  {/* Metadata List */}
                  <div className="space-y-2 pt-2 border-t border-slate-100 text-xs text-slate-600">
                    <div className="flex items-center gap-2">
                      <User className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className={fontClass}>
                        {pickText(cls.teacher_name, cls.teacher_name, cls.teacher_name_ur || cls.teacher_name)}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span>{formatText(cls.schedule_time)}</span>
                    </div>

                    <div className="flex items-center gap-2">
                      <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className={fontClass}>
                        {cls.schedule_days.map(d => getDayLabel(d)).join(language === 'ur' ? '، ' : ', ')}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 pt-1 font-medium">
                      {isOnline ? (
                        <>
                          <Video className="w-3.5 h-3.5 text-teal-600 shrink-0" />
                          <span className="text-teal-900 font-mono text-[11px]">
                            {cls.room_number || pickText('Google Meet (RLS Verified)', 'गूगल मीट (RLS सत्यापित)', 'گوگل میٹ (مصدقہ)')}
                          </span>
                        </>
                      ) : (
                        <>
                          <MapPin className="w-3.5 h-3.5 text-amber-700 shrink-0" />
                          <span className={`text-amber-950 ${fontClass} text-xs`}>
                            {cls.room_number || pickText('Main Campus Hall', 'मुख्य कैंपस हॉल', 'مرکزی کیمپس ہال')}
                          </span>
                        </>
                      )}
                    </div>

                    {cls.capacity && (
                      <div className="flex items-center gap-2 pt-1 text-slate-500 text-[11px] font-mono">
                        <Users className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span>
                          {pickText(
                            `Max Capacity: ${formatNumber(cls.capacity)} Students`,
                            `अधिकतम क्षमता: ${formatNumber(cls.capacity)} छात्र`,
                            `زیادہ سے زیادہ گنجائش: ${formatNumber(cls.capacity)} طلبہ`
                          )}
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Actions */}
                <div className="pt-4 border-t border-slate-100 space-y-2">
                  <button
                    onClick={() => onSelectCourseForAdmission(cls.course_id || 'specialized-course')}
                    className="w-full py-2.5 px-4 rounded-xl bg-emerald-850 hover:bg-emerald-900 text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-sm transition-colors"
                  >
                    <GraduationCap className="w-4 h-4 text-gold-400" />
                    <span>
                      {isOnline
                        ? pickText('Apply for Online Class', 'ऑनलाइन कक्षा में प्रवेश लें', 'اس آن لائن کلاس میں داخلہ لیں')
                        : pickText('Apply for Offline Class', 'ऑफ़लाइन कक्षा में प्रवेश लें', 'اس حضوری کلاس میں داخلہ لیں')}
                    </span>
                  </button>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      onClick={() => handleOpenRoster(cls)}
                      className="py-2 px-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold flex items-center justify-center gap-1 transition-colors"
                      title={pickText('View Class Schedule & Student Roster', 'कक्षा समय-सारिणी और छात्र सूची देखें', 'کلاس شیڈول اور طلبہ فہرست دیکھیں')}
                    >
                      <Users className="w-3.5 h-3.5 text-emerald-800" />
                      <span>{pickText('Roster', 'छात्र सूची', 'طلبہ فہرست')}</span>
                    </button>

                    <button
                      onClick={() => onNavigateToAttendance(isOnline ? 'online' : 'offline')}
                      className="py-2 px-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold flex items-center justify-center gap-1 transition-colors"
                    >
                      <CheckSquare className="w-3.5 h-3.5 text-emerald-700" />
                      <span>{pickText('Attendance', 'उपस्थिति', 'حاضری')}</span>
                    </button>
                  </div>

                  <button
                    onClick={() => setActiveRoomClass(cls)}
                    className={`w-full py-2 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold ${fontClass} flex items-center justify-center gap-1.5 transition-colors shadow-sm`}
                  >
                    <Layers className="w-3.5 h-3.5 text-gold-400" />
                    <span>{pickText('Classroom & Digital Board', 'कक्षा और डिजिटल बोर्ड', 'آن لائن کلاس روم و ڈیجیٹل بورڈ')}</span>
                  </button>

                  {/* Presidential Quick Status Toggle */}
                  {role === 'president' && (
                    <button
                      onClick={() => handleToggleClassActive(cls)}
                      className={`w-full py-1.5 px-3 rounded-lg text-[11px] font-bold transition-colors border ${
                        cls.is_active === false
                          ? 'bg-emerald-50 text-emerald-850 border-emerald-300 hover:bg-emerald-100'
                          : 'bg-rose-50 text-rose-800 border-rose-200 hover:bg-rose-100'
                      }`}
                    >
                      {cls.is_active === false
                        ? pickText('✓ Activate Class', '✓ कक्षा सक्रिय करें', '✓ کلاس فعال کریں')
                        : pickText('⊘ Deactivate Class', '⊘ कक्षा निष्क्रिय करें', '⊘ غیر فعال / محفوظ کریں')}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Presidential Authority Notice Modal for non-presidents */}
      {showPresidentOnlyNotice && (
        <div dir={direction} className={`fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm animate-in fade-in ${fontClass}`}>
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-8 shadow-2xl border-2 border-amber-400 space-y-6 text-slate-800">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-amber-100 flex items-center justify-center text-amber-700 font-bold">
                  <ShieldCheck className="w-6 h-6" />
                </div>
                <div>
                  <h3 className={`text-lg font-bold ${fontClass} text-slate-900`}>
                    {pickText('Presidential Authority Required', 'अध्यक्षीय अधिकार आवश्यक है', 'اختیارِ صدارت درکار ہے')}
                  </h3>
                  <p className="text-xs text-amber-700 font-medium">
                    {pickText('Only President can create & manage classes', 'केवल अध्यक्ष ही कक्षाएँ बना और प्रबंधित कर सकते हैं', 'صرف صدرِ محترم نئی کلاس تشکیل دے سکتے ہیں')}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowPresidentOnlyNotice(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className={`p-4 rounded-2xl bg-amber-50 border border-amber-200 text-xs sm:text-sm text-amber-950 leading-relaxed ${fontClass}`}>
              {pickText(
                'Access Denied: Creating new classes, custom extra classes (such as Special Tajweed, Arabic Speaking, or Weekend Quran), and faculty assignment is strictly restricted to an authenticated President (Qari Muhammad Huzaifa Nawabi) under the governance of JAMIA HASSAN BIN SABIT.',
                'पहुंच अस्वीकृत: जामिया हस्सान बिन साबित के संस्थागत नियमों के अनुसार, नई कक्षाएँ, विशेष अतिरिक्त कक्षाएँ (जैसे स्पेशल तजवीद, अरबी स्पोकन, या वीकेंड कुरआन) बनाना और शिक्षकों की नियुक्ति केवल प्रमाणित अध्यक्ष (क़ारी मुहम्मद हुज़ैफ़ा नवाबी) के लिए आरक्षित है।',
                'رسائی مسترد: جامعہ حسّان بن ثابتؓ کے باضابطہ قوانین کے مطابق، کسی بھی نئی کلاس یا خصوصی اضافی حلقے کی تشکیل اور اساتذہ کی تعیناتی کا اختیار صرف مصدقہ صدرِ جامعہ قاری محمد حذیفہ نوابی کے پاس ہے۔ براہِ کرم اپنے صدارتی اکاؤنٹ سے لاگ ان کریں۔'
              )}
            </div>

            <div className="space-y-3 pt-2">
              <button
                onClick={() => setShowPresidentOnlyNotice(false)}
                className="w-full py-2.5 px-4 rounded-xl bg-emerald-850 hover:bg-emerald-900 text-white text-xs font-bold transition-colors"
              >
                {pickText('Close Notice', 'सूचना बंद करें', 'بند کریں')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 1: + Add New Class & Custom Extra Class (President Exclusive) */}
      {showAddClassModal && (
        <div dir={direction} className={`fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto ${fontClass}`}>
          <div className="bg-white rounded-3xl max-w-2xl w-full p-6 sm:p-8 space-y-5 shadow-2xl border border-slate-200 animate-in fade-in zoom-in-95 my-8 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-emerald-850 flex items-center justify-center text-gold-400">
                  <Plus className="w-5 h-5" />
                </div>
                <div>
                  <h4 className={`text-lg font-bold ${fontClass} text-slate-900`}>
                    {pickText('Add New Class & Custom Extra Class', 'नई कक्षा और कस्टम अतिरिक्त कक्षा जोड़ें', 'نئی کلاس یا اضافی بیج تشکیل دیں')}
                  </h4>
                  <p className={`text-xs text-slate-500 ${fontClass}`}>
                    {pickText(
                      'Configure and register any standard course batch or custom special extra class.',
                      'किसी भी मानक पाठ्यक्रम बैच या विशेष अतिरिक्त कक्षा को कॉन्फ़िगर और पंजीकृत करें।',
                      'صدرِ محترم جامعہ کے تحت کسی بھی کورس یا اضافی ضرورت کے مطابق نیا تعلیمی بیج باضابطہ شروع کر سکتے ہیں۔'
                    )}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowAddClassModal(false)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-600 font-bold transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Preset Quick Examples */}
            <div className="bg-amber-50/70 p-3.5 rounded-2xl border border-amber-200/80 space-y-2">
              <span className={`text-[11px] font-bold text-amber-950 flex items-center gap-1 ${fontClass}`}>
                <Sparkles className="w-3.5 h-3.5 text-amber-600" />
                {pickText('Quick Extra Class Examples (Click to fill):', 'त्वरित अतिरिक्त कक्षा उदाहरण (भरने के लिए क्लिक करें):', 'فوری اضافی کلاس کے نمونے (ایک کلک سے نام بھریں):')}
              </span>
              <div className="flex flex-wrap gap-1.5">
                {[
                  { name: 'Special Tajweed Class', name_hi: 'स्पेशल तजवीद कक्षा', name_ur: 'خصوصی تجوید کلاس', course_id: 'tajweed-qiraat' },
                  { name: 'Arabic Speaking Class', name_hi: 'अरबी संभाषण कक्षा', name_ur: 'عربی بول چال کلاس', course_id: 'arabic-language' },
                  { name: 'Weekend Quran Class', name_hi: 'सप्ताहांत कुरआन कक्षा', name_ur: 'ہفتہ وار قرآن کلاس', course_id: 'nazra-ul-quran' },
                  { name: 'Extra Hifz Revision Class', name_hi: 'अतिरिक्त हिफ़्ज़ दोहराई कक्षा', name_ur: 'اضافی حفظِ قرآن دورہ کلاس', course_id: 'hifz-ul-quran' },
                  { name: 'Special Urdu Class', name_hi: 'स्पेशल उर्दू भाषा कक्षा', name_ur: 'خصوصی اردو زبان کلاس', course_id: 'urdu-language' }
                ].map((preset, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleApplyPresetExample(preset)}
                    className={`px-2.5 py-1 bg-white hover:bg-amber-100 text-amber-900 rounded-lg text-[11px] font-bold border border-amber-300/80 shadow-2xs ${fontClass} transition-colors`}
                  >
                    + {pickText(preset.name, preset.name_hi, preset.name_ur)}
                  </button>
                ))}
              </div>
            </div>

            {classFormFeedback && (
              <div className={`p-3.5 rounded-xl border text-xs flex items-center gap-2 ${
                classFormFeedback.type === 'success' 
                  ? 'bg-emerald-50 text-emerald-900 border-emerald-200' 
                  : 'bg-rose-50 text-rose-900 border-rose-200'
              }`}>
                {classFormFeedback.type === 'success' ? <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" /> : <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />}
                <span className={`font-medium ${fontClass}`}>{classFormFeedback.message}</span>
              </div>
            )}

            <form onSubmit={handleCreateNewClass} className="space-y-4 text-xs">
              {/* 1. Class Names (English & Urdu) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    {pickText('Class Name (English) *', 'कक्षा का नाम (अंग्रेज़ी) *', 'کلاس کا انگریزی نام *')}
                  </label>
                  <input
                    type="text"
                    required
                    value={newClassForm.name}
                    onChange={e => setNewClassForm({ ...newClassForm, name: e.target.value })}
                    placeholder={pickText('e.g. Special Tajweed Class', 'जैसे: Special Tajweed Class', 'e.g. Special Tajweed Class')}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-600 font-medium"
                  />
                </div>

                <div>
                  <label className={`block font-bold text-slate-700 mb-1 ${fontClass}`}>
                    {pickText('Class Name (Urdu) *', 'कक्षा का नाम (उर्दू) *', 'کلاس کا اردو نام *')}
                  </label>
                  <input
                    type="text"
                    required
                    dir="rtl"
                    value={newClassForm.name_ur}
                    onChange={e => setNewClassForm({ ...newClassForm, name_ur: e.target.value })}
                    placeholder="مثلاً: خصوصی تجوید و قراءت کلاس"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-600 font-urdu font-medium"
                  />
                </div>
              </div>

              {/* 2. Class Type & Optional Course */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    {pickText('Class Type *', 'कक्षा का प्रकार *', 'کلاس کی نوعیت (Online / Offline) *')}
                  </label>
                  <select
                    value={newClassForm.class_type}
                    onChange={e => setNewClassForm({ ...newClassForm, class_type: e.target.value as any })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-600 font-bold"
                  >
                    <option value="offline">{pickText('Offline (On-Campus)', 'ऑफ़लाइन (कैंपस में)', 'حضوری کلاس (Offline On-Campus)')}</option>
                    <option value="online">{pickText('Online (Virtual)', 'ऑनलाइन (वर्चुअल)', 'آن لائن کلاس (Online Virtual)')}</option>
                    <option value="hybrid">{pickText('Hybrid (Both)', 'हाइब्रिड (दोनों)', 'مشترکہ (Hybrid Both)')}</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    {pickText('Select Course (Optional)', 'पाठ्यक्रम चुनें (वैकल्पिक)', 'منسلک کورس (اختیاری)')}
                  </label>
                  <select
                    value={newClassForm.course_id}
                    onChange={e => setNewClassForm({ ...newClassForm, course_id: e.target.value })}
                    className={`w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-600 ${fontClass}`}
                  >
                    <option value="none">{pickText('Extra / Special Class (No Course Bound)', 'अतिरिक्त / विशेष कक्षा (कोई पाठ्यक्रम नहीं)', 'خصوصی / اضافی کلاس (کوئی کورس منسلک نہیں)')}</option>
                    {OFFICIAL_COURSES.map(c => (
                      <option key={c.id} value={c.id}>
                        {pickText(c.name, c.name_hi || c.name, c.name_ur)} ({pickText(c.duration, c.duration_hi || c.duration, c.duration_ur || c.duration)})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* 3. Assign Teacher */}
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  {pickText('Assign Teacher *', 'शिक्षक नियुक्त करें *', 'استاذ صاحب کی تعیناتی (Assign Teacher) *')}
                </label>
                <select
                  value={newClassForm.teacher_id}
                  onChange={e => setNewClassForm({ ...newClassForm, teacher_id: e.target.value })}
                  className={`w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-600 ${fontClass} font-medium`}
                >
                  {teachersList.map(t => (
                    <option key={t.id} value={t.id}>
                      {pickText(t.name, t.name, t.name_ur)} — {pickText(t.specialization, t.specialization, t.specialization_ur)}
                    </option>
                  ))}
                </select>
              </div>

              {/* 4. Class Descriptions */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    {pickText('Class Description (English)', 'कक्षा विवरण (अंग्रेज़ी)', 'تفصیل (English)')}
                  </label>
                  <textarea
                    rows={2}
                    value={newClassForm.description}
                    onChange={e => setNewClassForm({ ...newClassForm, description: e.target.value })}
                    placeholder={pickText('Objectives and scope of this batch...', 'इस बैच के उद्देश्य और विषय-क्षेत्र...', 'Objectives and scope of this batch...')}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-600"
                  />
                </div>

                <div>
                  <label className={`block font-bold text-slate-700 mb-1 ${fontClass}`}>
                    {pickText('Class Description (Urdu)', 'कक्षा विवरण (उर्दू)', 'تفصیل (اردو)')}
                  </label>
                  <textarea
                    rows={2}
                    dir="rtl"
                    value={newClassForm.description_ur}
                    onChange={e => setNewClassForm({ ...newClassForm, description_ur: e.target.value })}
                    placeholder="اس بیج کے تدریسی اہداف و مقاصد..."
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-600 font-urdu"
                  />
                </div>
              </div>

              {/* 5. Schedule Days */}
              <div>
                <label className="block font-bold text-slate-700 mb-1.5">
                  {pickText('Class Days *', 'कक्षा के दिन *', 'تدریسی ایام (Class Days) *')}
                </label>
                <div className="grid grid-cols-3 sm:grid-cols-7 gap-1.5">
                  {(['Saturday', 'Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'] as WeekdayName[]).map(day => {
                    const isSelected = newClassForm.schedule_days.includes(day);
                    return (
                      <button
                        key={day}
                        type="button"
                        onClick={() => {
                          if (isSelected) {
                            setNewClassForm({
                              ...newClassForm,
                              schedule_days: newClassForm.schedule_days.filter(d => d !== day)
                            });
                          } else {
                            setNewClassForm({
                              ...newClassForm,
                              schedule_days: [...newClassForm.schedule_days, day]
                            });
                          }
                        }}
                        className={`py-1.5 px-2 rounded-lg text-xs font-bold transition-all border ${
                          isSelected
                            ? 'bg-emerald-850 text-white border-emerald-950 shadow-2xs'
                            : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        {language === 'en' ? day.slice(0, 3) : getDayLabel(day)}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 6. Start Time & End Time */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    {pickText('Start Time *', 'प्रारंभ समय *', 'شروع وقت (Start Time) *')}
                  </label>
                  <input
                    type="text"
                    required
                    value={newClassForm.start_time}
                    onChange={e => setNewClassForm({ ...newClassForm, start_time: e.target.value })}
                    placeholder="10:00 AM"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    {pickText('End Time *', 'समाप्ति समय *', 'اختتام وقت (End Time) *')}
                  </label>
                  <input
                    type="text"
                    required
                    value={newClassForm.end_time}
                    onChange={e => setNewClassForm({ ...newClassForm, end_time: e.target.value })}
                    placeholder="11:30 AM"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl"
                  />
                </div>
              </div>

              {/* 7. Start Date & End Date */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    {pickText('Start Date', 'प्रारंभ तिथि', 'آغاز تاریخ (Start Date)')}
                  </label>
                  <input
                    type="date"
                    value={newClassForm.start_date}
                    onChange={e => setNewClassForm({ ...newClassForm, start_date: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    {pickText('End Date', 'समाप्ति तिथि', 'اختتام تاریخ (End Date)')}
                  </label>
                  <input
                    type="date"
                    value={newClassForm.end_date}
                    onChange={e => setNewClassForm({ ...newClassForm, end_date: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl"
                  />
                </div>
              </div>

              {/* 8. Capacity & Location/Link */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    {pickText('Max Student Capacity', 'अधिकतम छात्र क्षमता', 'زیادہ سے زیادہ گنجائش (Capacity)')}
                  </label>
                  <input
                    type="number"
                    min={5}
                    max={200}
                    value={newClassForm.capacity}
                    onChange={e => setNewClassForm({ ...newClassForm, capacity: Number(e.target.value) })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-bold"
                  />
                </div>

                <div>
                  {newClassForm.class_type === 'online' ? (
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">
                        {pickText('Google Meet URL', 'गूगल मीट लिंक', 'گوگل میٹ / لائیو روم لنک')}
                      </label>
                      <input
                        type="url"
                        value={newClassForm.meeting_link}
                        onChange={e => setNewClassForm({ ...newClassForm, meeting_link: e.target.value })}
                        placeholder="https://meet.google.com/jhb-abc"
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-mono"
                      />
                    </div>
                  ) : (
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">
                        {pickText('Room Location / Hall', 'कक्ष स्थान / हॉल', 'کمرہ نمبر / کیمپس ہال')}
                      </label>
                      <input
                        type="text"
                        value={newClassForm.room_number}
                        onChange={e => setNewClassForm({ ...newClassForm, room_number: e.target.value })}
                        placeholder="Room 102 (Main Campus)"
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl"
                      />
                    </div>
                  )}
                </div>
              </div>

              {/* 9. Class Status: Active / Inactive */}
              <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-xl border border-slate-200">
                <input
                  type="checkbox"
                  id="isActiveClassCheckbox"
                  checked={newClassForm.is_active}
                  onChange={e => setNewClassForm({ ...newClassForm, is_active: e.target.checked })}
                  className="w-4 h-4 text-emerald-600 rounded focus:ring-emerald-500"
                />
                <label htmlFor="isActiveClassCheckbox" className="font-bold text-slate-800 cursor-pointer">
                  {pickText('Set Class Status: Active', 'कक्षा स्थिति सक्रिय रखें', 'کلاس فوری طور پر فعال رہے (Active Status)')}
                </label>
              </div>

              {/* Actions */}
              <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => setShowAddClassModal(false)}
                  className="px-4 py-2 border border-slate-300 text-slate-700 rounded-xl hover:bg-slate-50 font-semibold"
                >
                  {pickText('Cancel', 'रद्द करें', 'منسوخ')}
                </button>

                <button
                  type="submit"
                  disabled={isSubmittingClass}
                  className="px-6 py-2.5 bg-emerald-850 hover:bg-emerald-900 text-white rounded-xl font-bold shadow-md flex items-center gap-2 transition-transform hover:-translate-y-0.5 disabled:opacity-50"
                >
                  <Plus className="w-4 h-4 text-gold-400 stroke-[3]" />
                  <span>
                    {isSubmittingClass
                      ? pickText('Saving...', 'सहेजा जा रहा है...', 'محفوظ ہو رہا ہے...')
                      : pickText('Save & Register Class', 'सहेजें और कक्षा पंजीकृत करें', 'کلاس محفوظ و رجسٹر کریں')}
                  </span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: Class Schedule & Student Roster Drawer */}
      {selectedClassForRoster && (
        <div dir={direction} className={`fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 ${fontClass}`}>
          <div className="bg-white rounded-3xl max-w-2xl w-full p-6 sm:p-8 space-y-5 shadow-2xl border border-slate-200 animate-in fade-in zoom-in-95 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-emerald-850 flex items-center justify-center text-gold-400">
                  <Users className="w-5 h-5" />
                </div>
                <div>
                  <h4 className={`text-lg font-bold ${fontClass} text-slate-900`}>
                    {pickText(selectedClassForRoster.name, selectedClassForRoster.name_hi || selectedClassForRoster.name, selectedClassForRoster.name_ur || selectedClassForRoster.name)}
                  </h4>
                  <span className="text-xs text-slate-500 font-mono">
                    {pickText('ID', 'आईडी', 'شناخت')}: {selectedClassForRoster.id} • {selectedClassForRoster.class_type.toUpperCase()}
                  </span>
                </div>
              </div>
              <button
                onClick={() => setSelectedClassForRoster(null)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-600 font-bold"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Schedule Details Card */}
            <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
              <div>
                <span className="text-slate-500 block">{pickText('Teacher:', 'शिक्षक:', 'استاذ صاحب:')}</span>
                <span className={`font-bold text-slate-800 ${fontClass}`}>
                  {pickText(selectedClassForRoster.teacher_name, selectedClassForRoster.teacher_name, selectedClassForRoster.teacher_name_ur || selectedClassForRoster.teacher_name)}
                </span>
              </div>
              <div>
                <span className="text-slate-500 block">{pickText('Timing:', 'समय:', 'اوقاتِ کار:')}</span>
                <span className="font-bold text-slate-800">{formatText(selectedClassForRoster.schedule_time)}</span>
              </div>
              <div>
                <span className="text-slate-500 block">{pickText('Days:', 'दिन:', 'تدریسی ایام:')}</span>
                <span className={`font-bold text-slate-800 ${fontClass}`}>
                  {selectedClassForRoster.schedule_days.map(d => getDayLabel(d)).join(language === 'ur' ? '، ' : ', ')}
                </span>
              </div>
              <div>
                <span className="text-slate-500 block">{pickText('Location / Link:', 'स्थान / लिंक:', 'مقام / لنک:')}</span>
                <span className="font-semibold text-slate-800">{selectedClassForRoster.room_number || pickText('Google Meet', 'गूगल मीट', 'گوگل میٹ')}</span>
              </div>
              <div>
                <span className="text-slate-500 block">{pickText('Capacity:', 'क्षमता:', 'گنجائش:')}</span>
                <span className="font-bold text-slate-800">
                  {pickText(
                    `${formatNumber(selectedClassForRoster.capacity || 40)} Students`,
                    `${formatNumber(selectedClassForRoster.capacity || 40)} छात्र`,
                    `${formatNumber(selectedClassForRoster.capacity || 40)} طلبہ`
                  )}
                </span>
              </div>
              <div>
                <span className="text-slate-500 block">{pickText('Status:', 'स्थिति:', 'حالت:')}</span>
                <span className={`font-bold uppercase ${selectedClassForRoster.is_active === false ? 'text-rose-700' : 'text-emerald-700'}`}>
                  {selectedClassForRoster.is_active === false
                    ? pickText('Inactive', 'निष्क्रिय', 'غیر فعال')
                    : pickText('Active', 'सक्रिय', 'فعال')}
                </span>
              </div>
            </div>

            {/* Enroll New Student to this Class (President & Academic Dean) */}
            {(role === 'president' || role === 'nazim_e_taleemaat') && (
              <div className="p-4 bg-emerald-50/60 rounded-2xl border border-emerald-200/80 space-y-2">
                <div className={`flex items-center gap-1.5 text-xs font-bold text-emerald-950 ${fontClass}`}>
                  <UserPlus className="w-4 h-4 text-emerald-700" />
                  <span>{pickText('Enroll Student into this Class:', 'इस कक्षा में छात्र को नामांकित करें:', 'اس کلاس میں طالب علم کو داخل کریں:')}</span>
                </div>

                <div className="flex gap-2">
                  <select
                    value={selectedStudentToEnroll}
                    onChange={e => setSelectedStudentToEnroll(e.target.value)}
                    className="flex-1 px-3 py-2 bg-white border border-emerald-300 rounded-xl text-xs font-medium focus:ring-2 focus:ring-emerald-600"
                  >
                    <option value="">{pickText('-- Select Student from Register --', '-- रजिस्टर से छात्र चुनें --', '-- طالب علم منتخب کریں --')}</option>
                    {INITIAL_STUDENTS.map(s => (
                      <option key={s.id} value={s.id}>
                        {formatText(s.student_registration_no)} — {pickText(s.name, s.name, s.name_ur)} ({s.father_name})
                      </option>
                    ))}
                  </select>

                  <button
                    type="button"
                    onClick={handleEnrollStudent}
                    disabled={!selectedStudentToEnroll}
                    className="px-4 py-2 bg-emerald-850 hover:bg-emerald-900 text-white rounded-xl text-xs font-bold shadow disabled:opacity-50"
                  >
                    {pickText('Enroll', 'नामांकित करें', 'داخل کریں')}
                  </button>
                </div>

                {enrollFeedback && (
                  <p className={`text-xs text-emerald-800 font-medium ${fontClass} pt-1`}>{enrollFeedback}</p>
                )}
              </div>
            )}

            {/* Enrolled Students Roster List */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <h5 className={`font-bold text-slate-800 text-sm ${fontClass}`}>
                  {pickText('Class Enrolled Students Roster:', 'कक्षा में नामांकित छात्र सूची:', 'کلاس میں رجسٹرڈ طلبہ:')}
                </h5>
                <span className="text-xs font-mono font-bold bg-slate-100 text-slate-700 px-2.5 py-0.5 rounded-full">
                  {pickText(`${formatNumber(rosterEnrollments.length)} Enrolled`, `${formatNumber(rosterEnrollments.length)} नामांकित`, `${formatNumber(rosterEnrollments.length)} داخل`)}
                </span>
              </div>

              {isLoadingRoster ? (
                <div className="p-8 text-center text-xs text-slate-500 font-medium">
                  {pickText('Loading roster...', 'सूची लोड हो रही है...', 'فہرست لوڈ ہو رہی ہے...')}
                </div>
              ) : rosterEnrollments.length === 0 ? (
                <div className="p-6 bg-slate-50 rounded-2xl text-center text-xs text-slate-500 border border-slate-200">
                  {pickText('No students enrolled in this class yet.', 'इस कक्षा में अभी कोई छात्र नामांकित नहीं है।', 'اس کلاس میں فی الحال کوئی طالب علم رجسٹر نہیں ہے۔')}
                </div>
              ) : (
                <div className="border border-slate-200 rounded-2xl overflow-hidden">
                  <table className="w-full text-start text-xs">
                    <thead className="bg-slate-100 border-b border-slate-200 text-slate-700 font-bold">
                      <tr>
                        <th className="p-2.5 text-start">{pickText('Reg ID', 'पंजीकरण सं.', 'رجسٹریشن نمبر')}</th>
                        <th className="p-2.5 text-start">{pickText('Student Name', 'छात्र का नाम', 'طالب علم')}</th>
                        <th className="p-2.5 text-start">{pickText('Father Name', 'पिता का नाम', 'ولدیت')}</th>
                        <th className="p-2.5 text-start">{pickText('Status', 'स्थिति', 'حالت')}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {rosterEnrollments.map((enr, idx) => (
                        <tr key={idx} className="hover:bg-slate-50">
                          <td className="p-2.5 font-mono text-[11px] text-slate-600">{formatText(enr.student_reg || enr.student_id)}</td>
                          <td className={`p-2.5 font-bold text-slate-900 ${fontClass}`}>
                            {pickText(enr.student_name || enr.student_id, enr.student_name || enr.student_id, enr.student_name_ur || enr.student_name || enr.student_id)}
                          </td>
                          <td className={`p-2.5 text-slate-600 ${fontClass}`}>
                            {pickText(enr.father_name || '—', enr.father_name || '—', enr.father_name_ur || enr.father_name || '—')}
                          </td>
                          <td className="p-2.5">
                            <span className="px-2 py-0.5 bg-emerald-100 text-emerald-900 rounded-full font-bold text-[10px] uppercase">
                              {enr.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <div className="pt-3 border-t border-slate-100 flex justify-end">
              <button
                type="button"
                onClick={() => setSelectedClassForRoster(null)}
                className="px-5 py-2 bg-slate-800 text-white rounded-xl text-xs font-bold hover:bg-slate-700"
              >
                {pickText('Close', 'बंद करें', 'بند کریں')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Class Digital Room View (Board, Videos & Live Session) */}
      {activeRoomClass && (
        <ClassDigitalRoomView
          classItem={activeRoomClass}
          isOpen={!!activeRoomClass}
          onClose={() => setActiveRoomClass(null)}
        />
      )}
    </div>
  );
};

