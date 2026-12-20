import React, { useState, useEffect } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { useAuth } from '../../context/AuthContext';
import { OFFICIAL_COURSES, INITIAL_CLASSES, WEEKDAY_OPTIONS } from '../../data/madrasaData';
import { ClassItem } from '../../types';
import { 
  Heart, 
  Layers, 
  BookOpen, 
  Video,
  Lock,
  ExternalLink,
  AlertCircle
} from 'lucide-react';
import { supabaseDataService } from '../../services/supabaseDataService';

export const AlimaSection: React.FC = () => {
  const { language, direction, fontClass, pickText, formatNumber, formatText } = useLanguage();
  const { profile } = useAuth();
  const alimaCourse = OFFICIAL_COURSES.find(c => c.id === 'alima-course')!;
  const [selectedLevel, setSelectedLevel] = useState<number>(1);

  const [banatClasses, setBanatClasses] = useState<ClassItem[]>(INITIAL_CLASSES.filter(c => c.is_alima_only));
  const [activeLinks, setActiveLinks] = useState<{ [classId: string]: string }>({});
  const [loadingLinks, setLoadingLinks] = useState<string | null>(null);
  const [alimaLinkError, setAlimaLinkError] = useState<{ [classId: string]: string }>({});
  const [readError, setReadError] = useState<string | null>(null);
  const [classesLoading, setClassesLoading] = useState(false);

  const loadBanatClasses = async () => {
    setClassesLoading(true);
    setReadError(null);
    try {
      const list = await supabaseDataService.getClasses({ throwOnError: true });
      setBanatClasses(list.filter(c => c.is_alima_only));
    } catch (err: any) {
      setReadError(err?.message || 'Alima classes load failed.');
    } finally {
      setClassesLoading(false);
    }
  };

  useEffect(() => {
    loadBanatClasses();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const localizeDay = (dayId: string) => {
    const found = WEEKDAY_OPTIONS.find(
      d => d.id.toLowerCase() === dayId.toLowerCase() || d.name_en.toLowerCase() === dayId.toLowerCase()
    );
    if (!found) return dayId;
    return language === 'ur' ? found.name_ur : language === 'hi' ? found.name_hi : found.name_en;
  };

  const handleFetchBanatMeeting = async (classId: string) => {
    setLoadingLinks(classId);
    setAlimaLinkError(prev => {
      const copy = { ...prev };
      delete copy[classId];
      return copy;
    });
    try {
      const res = await supabaseDataService.getClassMeetingLink(classId, profile?.id, profile?.id, profile?.role);
      if (res.link) {
        setActiveLinks(prev => ({ ...prev, [classId]: res.link! }));
      } else {
        setAlimaLinkError(prev => ({
          ...prev,
          [classId]:
            res.error ||
            pickText(
              'Access denied: Requires active Banat enrollment.',
              'पहुँच अस्वीकृत: सक्रिय बनात नामांकन आवश्यक है।',
              'رسائی مسترد: شعبۂ بنات میں فعال داخلہ درکار ہے۔'
            )
        }));
      }
    } catch (err: any) {
      setAlimaLinkError(prev => ({
        ...prev,
        [classId]: err?.message || pickText('Verification failed', 'सत्यापन विफल', 'تصدیق ناکام رہی')
      }));
    } finally {
      setLoadingLinks(null);
    }
  };

  const levelShortLabel = (lvlNum: number) => {
    if (lvlNum === 1) return pickText("I'dadiyah", 'इदादियाह', 'اعدادیہ');
    if (lvlNum === 2) return pickText('Ula', 'ऊला', 'اولیٰ');
    if (lvlNum === 3) return pickText('Saniyah', 'सानियाह', 'ثانیہ');
    if (lvlNum === 4) return pickText('Salisah', 'सालिसाह', 'ثالثہ');
    return pickText('Dawrah', 'दौरह', 'دورہ');
  };

  return (
    <div dir={direction} className={`space-y-8 animate-in fade-in duration-300 ${fontClass}`}>
      {readError && (
        <div className={`p-4 bg-amber-50 border border-amber-300 text-amber-950 rounded-2xl text-xs sm:text-sm flex flex-wrap items-center justify-between gap-3 shadow-xs ${fontClass}`} role="alert">
          <div className="flex items-center gap-2.5">
            <AlertCircle className="w-5 h-5 text-amber-600 shrink-0" />
            <div>
              <div className="font-bold">{pickText('Alima classes could not be loaded', 'आलिमा कक्षाएँ लोड नहीं हो सकीं', 'عالمہ کلاسز لوڈ نہیں ہو سکیں')}</div>
              <div className="text-[11px] opacity-80 break-words">{readError}</div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => loadBanatClasses()}
            disabled={classesLoading}
            className="px-4 py-2 rounded-xl bg-amber-600 text-white font-bold text-xs hover:bg-amber-700 disabled:opacity-60"
          >
            {classesLoading ? pickText('Retrying...', 'पुनः प्रयास...', 'دوبارہ کوشش...') : pickText('Retry', 'पुनः प्रयास करें', 'دوبارہ کوشش کریں')}
          </button>
        </div>
      )}

      {/* Banner */}
      <div className="bg-gradient-to-r from-purple-950 via-purple-900 to-indigo-950 text-white p-6 sm:p-8 rounded-3xl shadow-xl border-b-4 border-purple-400 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-purple-800/80 text-purple-200 text-xs font-bold border border-purple-600/40">
            <Heart className="w-3.5 h-3.5 fill-purple-300 text-purple-200" />
            <span>
              {pickText(
                'Banat Wing: 5-Year Alima Program',
                'बनात विभाग: ५-वर्षीय आलिमा पाठ्यक्रम',
                'شعبۂ تعلیم البنات و مستند عالمہ کورس'
              )}
            </span>
          </div>
          <h2 className={`text-2xl sm:text-3xl font-bold ${fontClass} text-white mt-1`}>
            {pickText(
              'Banat Academy (Alima Section)',
              'बनात अकादमी (आलिमा विभाग)',
              'شعبۂ بنات: جامعہ حسّان بن ثابتؓ'
            )}
          </h2>
          <p className="text-xs sm:text-sm text-purple-200">
            {profile?.full_name} ({profile?.email})
          </p>
        </div>

        <div className="bg-purple-900/80 px-4 py-2 rounded-xl text-xs font-mono font-bold border border-purple-700">
          {pickText('BANAT PURDAH PROTOCOL: STRICT', 'बनात पर्दा प्रोटोकॉल: कड़ाई से लागू', 'بنات پردہ پروٹوکول: لازمی')}
        </div>
      </div>

      {/* 5-Year Alima Program Levels Progression */}
      <div className="bg-white rounded-3xl border border-purple-200 p-6 sm:p-8 shadow-sm space-y-6">
        <div className="flex items-center justify-between border-b border-purple-100 pb-4">
          <div>
            <h3 className={`font-bold text-slate-900 text-base ${fontClass} flex items-center gap-2`}>
              <Layers className="w-5 h-5 text-purple-700" />
              <span>
                {pickText(
                  '5-Year Alima Curricular Hierarchy',
                  '५-वर्षीय आलिमा पाठ्यक्रम श्रेणीक्रम',
                  'عالمہ کورس کے ۵ سالہ باضابطہ درجات'
                )}
              </span>
            </h3>
            <p className={`text-xs text-slate-500 ${fontClass}`}>
              {pickText(
                'Year 1 through Final Hadith Degree (Sanad-e-Fazilat)',
                'प्रथम वर्ष से अंतिम हदीस उपाधि (सनद-ए-फ़ज़ीलत) तक',
                'سالِ اول تا دورۂ حدیث شریف سندِ فضیلت'
              )}
            </p>
          </div>
        </div>

        {/* Level Badges */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
          {alimaCourse.levels?.map(lvl => (
            <button
              key={lvl.id}
              onClick={() => setSelectedLevel(lvl.level_number)}
              className={`p-3 rounded-xl border text-center transition-all ${
                selectedLevel === lvl.level_number
                  ? 'border-purple-600 bg-purple-100 text-purple-950 font-bold shadow-sm ring-2 ring-purple-300'
                  : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-purple-50'
              }`}
            >
              <div className="text-xs font-mono font-bold text-purple-800">
                {pickText(`Level ${formatNumber(lvl.level_number)}`, `स्तर ${formatNumber(lvl.level_number)}`, `درجہ ${formatNumber(lvl.level_number)}`)}
              </div>
              <div className={`text-xs ${fontClass} mt-0.5 font-semibold line-clamp-1`}>
                {levelShortLabel(lvl.level_number)}
              </div>
            </button>
          ))}
        </div>

        {/* Selected Level Syllabus Overview */}
        {alimaCourse.levels && (
          <div className="p-5 rounded-2xl bg-purple-50/70 border border-purple-200 space-y-2">
            <div className="flex items-center gap-2">
              <span className="w-7 h-7 rounded-full bg-purple-700 text-white font-bold text-xs flex items-center justify-center font-mono">
                {formatNumber(selectedLevel)}
              </span>
              <h4 className={`font-bold text-purple-950 text-sm ${fontClass}`}>
                {pickText(
                  alimaCourse.levels[selectedLevel - 1].level_name,
                  alimaCourse.levels[selectedLevel - 1].level_name_hi,
                  alimaCourse.levels[selectedLevel - 1].level_name_ur
                )}
              </h4>
            </div>
            <p className={`text-xs text-slate-700 ${fontClass} leading-relaxed ps-9`}>
              {pickText(
                alimaCourse.levels[selectedLevel - 1].description,
                alimaCourse.levels[selectedLevel - 1].description_hi,
                alimaCourse.levels[selectedLevel - 1].description_ur
              )}
            </p>
          </div>
        )}
      </div>

      {/* Dedicated Female Classes (Banat) */}
      <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-4">
        <h3 className={`font-bold text-slate-900 text-sm ${fontClass} flex items-center gap-2`}>
          <BookOpen className="w-4 h-4 text-purple-700" />
          <span>
            {pickText(
              'Banat Digital & Physical Classrooms',
              'बनात डिजिटल व परिसर कक्षाएँ',
              'شعبۂ بنات کے لائیو و آف لائن تدریسی حلقہ جات'
            )}
          </span>
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {banatClasses.map(cls => (
            <div key={cls.id} className="p-4 rounded-2xl border border-purple-200 bg-purple-50/30 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-mono font-bold bg-white px-2 py-0.5 rounded border border-purple-200">
                  {formatText(cls.id)}
                </span>
                <span className="text-[10px] font-bold text-purple-800 bg-purple-100 px-2.5 py-0.5 rounded-full">
                  {pickText('Female Ustaza', 'महिला आलिमा शिक्षिका', 'خواتین معلمات')}
                </span>
              </div>
              <h4 className={`font-bold text-slate-900 ${fontClass}`}>
                {pickText(cls.name, cls.name_hi || cls.name, cls.name_ur)}
              </h4>
              <div className={`text-xs text-slate-600 ${fontClass}`}>
                {pickText('Ustaza:', 'उस्ताज़ा:', 'استاذہ:')}{' '}
                {pickText(cls.teacher_name, cls.teacher_name, cls.teacher_name_ur)}
              </div>
              <div className="text-xs text-slate-600">
                {pickText('Schedule:', 'समय:', 'اوقات:')} {cls.schedule_days.map(localizeDay).join(language === 'ur' ? '، ' : ', ')} ({formatText(cls.schedule_time)})
              </div>

              <div className="pt-2 border-t border-purple-200">
                {cls.class_type !== 'offline' ? (
                  activeLinks[cls.id] ? (
                    <a
                      href={activeLinks[cls.id]}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full py-2 bg-purple-700 hover:bg-purple-600 text-white font-bold text-xs rounded-xl shadow flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <Video className="w-3.5 h-3.5" />
                      <span>{pickText('Join Banat Classroom', 'बनात कक्षा में जुड़ें', 'کلاس میں تشریف لائیں')}</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  ) : (
                    <button
                      onClick={() => handleFetchBanatMeeting(cls.id)}
                      disabled={loadingLinks === cls.id}
                      className="w-full py-2 bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs rounded-xl shadow flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50"
                    >
                      <Lock className="w-3.5 h-3.5" />
                      <span>
                        {loadingLinks === cls.id
                          ? pickText('Verifying Purdah Clearance...', 'पर्दा प्रोटोकॉल सत्यापन जारी है...', 'پردہ پروٹوکول توثیق جاری ہے...')
                          : pickText('Fetch Purdah Meeting Link', 'पर्दा मीटिंग लिंक प्राप्त करें', 'محفوظ پردہ میٹنگ لنک حاصل کریں')}
                      </span>
                    </button>
                  )
                ) : (
                  <div className={`text-[11px] text-purple-700 ${fontClass} text-center py-1`}>
                    {pickText(
                      `In-person at Banat Campus (${cls.room_number || 'Ayesha Hall'})`,
                      `बनात परिसर कक्ष में उपस्थिति (${cls.room_number || 'आयशा हॉल'})`,
                      `حاضری برائے بنات کیمپس ہال (${cls.room_number || 'عائشہ ہال'})`
                    )}
                  </div>
                )}

                {alimaLinkError[cls.id] && (
                  <div className="mt-2 p-2 bg-red-50 text-red-800 rounded-lg text-[11px] border border-red-200 flex items-center gap-1.5">
                    <AlertCircle className="w-3.5 h-3.5 text-red-600 shrink-0" />
                    <span>{alimaLinkError[cls.id]}</span>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
