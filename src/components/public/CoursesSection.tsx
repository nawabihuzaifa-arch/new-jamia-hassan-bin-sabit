import React, { useState } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { Course } from '../../types';
import { OFFICIAL_COURSES } from '../../data/madrasaData';
import { 
  BookOpen, 
  Clock, 
  Layers, 
  ChevronRight, 
  ChevronLeft, 
  GraduationCap, 
  CheckCircle2, 
  Sparkles,
  Heart
} from 'lucide-react';
import { AdvertisementBanner } from './AdvertisementBanner';

interface CoursesSectionProps {
  onSelectCourseForAdmission: (courseId: string) => void;
  initialModeFilter?: 'all' | 'online' | 'offline' | 'both';
  onNavigate?: (tab: string) => void;
}

export const CoursesSection: React.FC<CoursesSectionProps> = ({ 
  onSelectCourseForAdmission,
  initialModeFilter = 'all',
  onNavigate
}) => {
  const { language, t, pickText, fontClass, direction, formatNumber } = useLanguage();
  const tr = (en: string, hi: string, ur: string) =>
    language === 'ur' ? ur : language === 'hi' ? hi : en;

  const [selectedCourse, setSelectedCourse] = useState<Course | null>(null);
  const [modeFilter, setModeFilter] = useState<'all' | 'online' | 'offline' | 'both'>(initialModeFilter);

  const filteredCourses = OFFICIAL_COURSES.filter(course => {
    if (modeFilter === 'all') return true;
    const mode = course.learning_mode || 'both';
    if (modeFilter === 'both') return mode === 'both';
    if (modeFilter === 'online') return mode === 'online' || mode === 'both';
    if (modeFilter === 'offline') return mode === 'offline' || mode === 'both';
    return true;
  });

  return (
    <section id="courses-section" dir={direction} className={`py-20 bg-slate-50 border-b border-slate-200 ${fontClass}`}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Heading */}
        <div className="text-center max-w-3xl mx-auto mb-10 space-y-3">
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold">
            <BookOpen className="w-4 h-4" />
            <span>{tr('Standardized Curricula (Online & Offline)', 'मानकीकृत पाठ्यक्रम (ऑनलाइन एवं ऑफ़लाइन)', 'جامع نصابِ تعلیم (آن لائن و حضوری)')}</span>
          </div>
          <h2 className={`text-3xl sm:text-4xl font-bold ${fontClass} text-emerald-950`}>
            {t('courses_title')}
          </h2>
          <p className="text-slate-600 text-sm sm:text-base">
            {t('courses_subtitle')}
          </p>

          {/* Online vs Offline Course Filter Bar */}
          <div className="pt-4 flex flex-wrap items-center justify-center gap-2">
            {[
              { id: 'all', label_en: 'All 8 Official Courses', label_hi: 'सभी ८ आधिकारिक पाठ्यक्रम', label_ur: 'تمام ۸ سرکاری کورسز' },
              { id: 'offline', label_en: 'Offline Courses (Campus)', label_hi: 'ऑफ़लाइन पाठ्यक्रम (परिसर)', label_ur: 'حضوری کورسز (کیمپس)' },
              { id: 'online', label_en: 'Online Courses (Virtual)', label_hi: 'ऑनलाइन पाठ्यक्रम (वर्चुअल)', label_ur: 'آن لائن کورسز (ورچوئل)' },
              { id: 'both', label_en: 'Dual Mode (Both)', label_hi: 'दोनों माध्यम (ऑनलाइन व ऑफ़लाइन)', label_ur: 'آن لائن و حضوری دونوں' }
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setModeFilter(tab.id as any)}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                  modeFilter === tab.id
                    ? 'bg-emerald-850 text-white shadow-sm ring-2 ring-emerald-600/30'
                    : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-100'
                }`}
              >
                <span>{pickText(tab.label_en, tab.label_hi, tab.label_ur)}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Courses Section Targeted Advertisement (Cleanly hidden if none scheduled) */}
        <div className="mb-8">
          <AdvertisementBanner 
            placement="courses_section" 
            language={language}
            onNavigate={onNavigate}
            className="rounded-2xl overflow-hidden shadow-sm"
          />
        </div>

        {/* 8 Official Courses Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {filteredCourses.map((course) => {
            const isAlima = course.id === 'alima-course';
            return (
              <div
                key={course.id}
                className={`flex flex-col justify-between rounded-2xl p-6 bg-white border transition-all duration-300 hover:shadow-xl hover:-translate-y-1 ${
                  isAlima 
                    ? 'border-purple-300 shadow-purple-50 ring-2 ring-purple-100' 
                    : 'border-slate-200 hover:border-emerald-300 shadow-sm'
                }`}
              >
                <div className="space-y-4">
                  {/* Top Badge */}
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-mono font-bold text-slate-500 bg-slate-100 px-2.5 py-1 rounded">
                      {course.code}
                    </span>
                    {isAlima ? (
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold text-purple-700 bg-purple-50 border border-purple-200 px-2.5 py-0.5 rounded-full">
                        <Heart className="w-3 h-3 text-purple-600 fill-purple-200" />
                        <span>{tr('Banat (5 Levels)', 'बनात विभाग (५ स्तर)', 'شعبۂ بنات (۵ درجات)')}</span>
                      </span>
                    ) : (
                      <span className="text-[11px] font-medium text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full">
                        {pickText(course.duration, course.duration_hi, course.duration_ur)}
                      </span>
                    )}
                  </div>

                  {/* Title */}
                  <h3 className={`text-lg font-bold ${fontClass} text-slate-900 leading-snug`}>
                    {pickText(course.name, course.name_hi, course.name_ur)}
                  </h3>

                  {/* Description */}
                  <p className="text-xs text-slate-600 leading-relaxed">
                    {pickText(course.description, course.description_hi, course.description_ur)}
                  </p>

                  {/* Meta Details */}
                  <div className="pt-2 border-t border-slate-100 space-y-2 text-xs text-slate-500">
                    <div className="flex items-center gap-2">
                      <Clock className="w-3.5 h-3.5 text-emerald-600" />
                      <span>{pickText(course.duration, course.duration_hi, course.duration_ur)}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Layers className="w-3.5 h-3.5 text-emerald-600" />
                      <span>
                        {formatNumber(course.total_levels)} {tr('Academic Levels', 'शैक्षणिक स्तर / वर्ष', 'تعلیمی درجات / سال')}
                      </span>
                    </div>

                    {/* Distinct Online / Offline Mode Presence */}
                    <div className="pt-1.5 flex flex-wrap gap-1.5 text-[10px] font-semibold">
                      <span className="inline-flex items-center gap-1 text-teal-800 bg-teal-50 border border-teal-200 px-2 py-0.5 rounded-md">
                        <span className="w-1.5 h-1.5 rounded-full bg-teal-500"></span>
                        <span>{tr('Online Mode', 'ऑनलाइन कक्षाएं उपलब्ध', 'آن لائن کلاسز دستیاب')}</span>
                      </span>
                      <span className="inline-flex items-center gap-1 text-amber-800 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-md">
                        <span className="w-1.5 h-1.5 rounded-full bg-amber-500"></span>
                        <span>{tr('Offline Campus', 'ऑफ़लाइन परिसर उपलब्ध', 'حضوری کیمپس دستیاب')}</span>
                      </span>
                    </div>
                  </div>
                </div>

                {/* Card Action Buttons */}
                <div className="pt-6 space-y-2">
                  {course.levels && course.levels.length > 0 && (
                    <button
                      onClick={() => setSelectedCourse(course)}
                      className={`w-full py-2 px-3 font-bold text-xs rounded-lg border transition-colors flex items-center justify-center gap-1.5 ${
                        isAlima 
                          ? 'bg-purple-50 hover:bg-purple-100 text-purple-900 border-purple-200' 
                          : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-900 border-emerald-200'
                      }`}
                    >
                      <Sparkles className={`w-3.5 h-3.5 ${isAlima ? 'text-purple-600' : 'text-emerald-600'}`} />
                      <span>
                        {isAlima 
                          ? tr('View 5 Alima Levels', '५ आलिमा स्तर देखें', '۵ سالہ درجات کی تفصیل')
                          : tr('View 5 Diniyat Years', '५ वर्षीय दीनियात पाठ्यक्रम देखें', '۵ سالہ نصاب و درجات')}
                      </span>
                    </button>
                  )}

                  <button
                    onClick={() => onSelectCourseForAdmission(course.id)}
                    className="w-full py-2.5 px-3 bg-emerald-850 hover:bg-emerald-900 text-white font-semibold text-xs rounded-lg shadow-sm transition-colors flex items-center justify-center gap-1"
                  >
                    <GraduationCap className="w-3.5 h-3.5 text-gold-400" />
                    <span>{t('btn_apply_now')}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 5-Levels Curriculum Modal (Diniyat 5 Years & Alima Course 5 Years) */}
      {selectedCourse && selectedCourse.levels && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div dir={direction} className={`bg-white rounded-3xl max-w-3xl w-full max-h-[90vh] overflow-y-auto shadow-2xl border p-6 sm:p-8 space-y-6 animate-in fade-in zoom-in-95 duration-200 ${fontClass} ${
            selectedCourse.id === 'alima-course' ? 'border-purple-200' : 'border-emerald-200'
          }`}>
            <div className={`flex items-center justify-between border-b pb-4 ${
              selectedCourse.id === 'alima-course' ? 'border-purple-100' : 'border-emerald-100'
            }`}>
              <div>
                <span className={`text-xs font-bold px-3 py-1 rounded-full ${
                  selectedCourse.id === 'alima-course' ? 'text-purple-700 bg-purple-100' : 'text-emerald-800 bg-emerald-100'
                }`}>
                  {selectedCourse.code} • {pickText(selectedCourse.duration, selectedCourse.duration_hi, selectedCourse.duration_ur)}
                </span>
                <h3 className={`text-2xl font-bold ${fontClass} mt-1 ${
                  selectedCourse.id === 'alima-course' ? 'text-purple-950' : 'text-emerald-950'
                }`}>
                  {pickText(selectedCourse.name, selectedCourse.name_hi, selectedCourse.name_ur)}
                </h3>
              </div>
              <button
                onClick={() => setSelectedCourse(null)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-500 font-bold"
              >
                ✕
              </button>
            </div>

            <p className="text-xs sm:text-sm text-slate-600">
              {pickText(selectedCourse.description, selectedCourse.description_hi, selectedCourse.description_ur)}
            </p>

            {/* 5-Level Breakdown */}
            <div className="space-y-4">
              <h4 className={`font-bold text-sm flex items-center gap-2 ${
                selectedCourse.id === 'alima-course' ? 'text-purple-900' : 'text-emerald-900'
              }`}>
                <Layers className={`w-4 h-4 ${selectedCourse.id === 'alima-course' ? 'text-purple-600' : 'text-emerald-600'}`} />
                <span>
                  {selectedCourse.id === 'alima-course' 
                    ? t('alima_5_levels_title')
                    : tr('Diniyat 5-Year Curriculum Structure', 'दीनियात ५ वर्षीय पाठ्यक्रम संरचना', 'دینیات: ۵ سالہ درجات و نصابی تقسیم')}
                </span>
              </h4>

              <div className="space-y-3">
                {selectedCourse.levels.map((lvl) => (
                  <div
                    key={lvl.id}
                    className={`p-4 rounded-xl border transition-colors ${
                      selectedCourse.id === 'alima-course' 
                        ? 'border-purple-100 bg-purple-50/50 hover:bg-purple-50' 
                        : 'border-emerald-100 bg-emerald-50/40 hover:bg-emerald-50/70'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className={`w-6 h-6 rounded-full text-white text-xs font-bold flex items-center justify-center shrink-0 ${
                            selectedCourse.id === 'alima-course' ? 'bg-purple-700' : 'bg-emerald-800'
                          }`}>
                            {formatNumber(lvl.level_number)}
                          </span>
                          <h5 className={`font-bold text-sm text-slate-900 ${fontClass}`}>
                            {pickText(lvl.level_name, lvl.level_name_hi, lvl.level_name_ur)}
                          </h5>
                        </div>
                        <p className={`text-xs text-slate-600 mt-1.5 ps-8 ${fontClass}`}>
                          {pickText(lvl.description, lvl.description_hi, lvl.description_ur)}
                        </p>
                      </div>
                      <CheckCircle2 className={`w-4 h-4 shrink-0 mt-1 ${
                        selectedCourse.id === 'alima-course' ? 'text-purple-600' : 'text-emerald-600'
                      }`} />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Footer Modal Action */}
            <div className={`pt-4 border-t flex items-center justify-between ${
              selectedCourse.id === 'alima-course' ? 'border-purple-100' : 'border-emerald-100'
            }`}>
              <button
                onClick={() => setSelectedCourse(null)}
                className="px-4 py-2 border border-slate-300 text-slate-700 rounded-lg text-xs font-semibold hover:bg-slate-50"
              >
                {t('btn_close')}
              </button>

              <button
                onClick={() => {
                  onSelectCourseForAdmission(selectedCourse.id);
                  setSelectedCourse(null);
                }}
                className={`px-5 py-2.5 text-white rounded-lg text-xs font-bold shadow flex items-center gap-2 transition-colors ${
                  selectedCourse.id === 'alima-course' 
                    ? 'bg-purple-800 hover:bg-purple-700' 
                    : 'bg-emerald-850 hover:bg-emerald-900'
                }`}
              >
                <GraduationCap className="w-4 h-4 text-gold-400" />
                <span>
                  {selectedCourse.id === 'alima-course' 
                    ? tr('Apply for Alima Program', 'आलिमा कार्यक्रम हेतु आवेदन करें', 'عالمہ کورس میں داخلہ لیں')
                    : tr('Apply for 5-Year Diniyat', '५ वर्षीय दीनियात हेतु आवेदन करें', 'دینیات ۵ سالہ کورس میں داخلہ لیں')}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
