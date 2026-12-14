import React, { useState, useEffect } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { useAuth } from '../../context/AuthContext';
import { ClassItem, MadrasaHoliday, WeekdayName } from '../../types';
import { supabaseDataService } from '../../services/supabaseDataService';
import { WEEKDAY_OPTIONS, MADRASA_TIME_SLOTS } from '../../data/madrasaData';
import { 
  Calendar, 
  Clock, 
  User, 
  Search, 
  MapPin, 
  Globe2, 
  ShieldCheck, 
  Lock,
  ExternalLink,
  BookOpen,
  Sparkles,
  CalendarDays,
  Coffee,
  CheckCircle,
  AlertCircle
} from 'lucide-react';

interface PublicTimetableProps {
  initialFilterType?: string;
  titleOverride?: string;
  titleOverrideUr?: string;
}

export const PublicTimetable: React.FC<PublicTimetableProps> = ({
  initialFilterType = 'all',
  titleOverride,
  titleOverrideUr
}) => {
  const { language, t, pickText, fontClass, direction, formatNumber, formatText } = useLanguage();
  const tr = (en: string, hi: string, ur: string) =>
    language === 'ur' ? ur : language === 'hi' ? hi : en;

  const getDayLabel = (dayId: string) => {
    const found = WEEKDAY_OPTIONS.find(d => d.id === dayId || d.name_en === dayId);
    return found ? pickText(found.name_en, found.name_hi, found.name_ur) : dayId;
  };

  // Section Navigation: 'timetable' vs 'holidays_calendar'
  const [activeMainTab, setActiveMainTab] = useState<'timetable' | 'holidays_calendar'>('timetable');

  // Timetable State
  const [classes, setClasses] = useState<ClassItem[]>([]);
  const [selectedDay, setSelectedDay] = useState<string>('all');
  const [search, setSearch] = useState('');
  const [filterType, setFilterType] = useState<string>(initialFilterType);
  const [loading, setLoading] = useState(true);

  // Calendar & Holidays State
  const [holidays, setHolidays] = useState<MadrasaHoliday[]>([]);
  const [holidayCategoryFilter, setHolidayCategoryFilter] = useState<string>('all');
  const [todayStatus, setTodayStatus] = useState<ReturnType<typeof supabaseDataService.getTodayMadrasaStatus>>({
    isOpen: true,
    status: 'Madrasa in Regular Academic Session',
    statusUr: 'جامعہ میں باقاعدہ تعلیمی سرگرمیاں جاری ہیں',
    isJumuah: false
  });

  useEffect(() => {
    async function load() {
      setLoading(true);
      const data = await supabaseDataService.getPublicTimetable();
      setClasses(data);
      const hols = await supabaseDataService.getMadrasaHolidays();
      setHolidays(hols);
      const status = supabaseDataService.getTodayMadrasaStatus();
      setTodayStatus(status);
      setLoading(false);
    }
    load();
  }, []);

  // Filtered classes
  const filteredClasses = classes.filter(cls => {
    const matchesSearch = 
      cls.name.toLowerCase().includes(search.toLowerCase()) ||
      (cls.name_ur && cls.name_ur.includes(search)) ||
      (cls.teacher_name && cls.teacher_name.toLowerCase().includes(search.toLowerCase())) ||
      (cls.teacher_name_ur && cls.teacher_name_ur.includes(search));

    const matchesType = filterType === 'all' || cls.class_type === filterType;
    const matchesDay = selectedDay === 'all' || cls.schedule_days.includes(selectedDay);

    return matchesSearch && matchesType && matchesDay;
  });

  // Filtered holidays
  const filteredHolidays = holidays.filter(h => {
    return holidayCategoryFilter === 'all' || h.category === holidayCategoryFilter;
  });

  return (
    <section id="timetable-section" dir={direction} className={`py-16 bg-white ${fontClass}`}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto space-y-3">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold">
            <Calendar className="w-3.5 h-3.5" />
            <span>{tr('Schedules & Academic Calendar', 'समय-सारणी एवं शैक्षणिक कैलेंडर', 'اوقاتِ تدریس و تعطیلات')}</span>
          </div>
          <h2 className={`text-3xl sm:text-4xl font-bold ${fontClass} text-emerald-950`}>
            {tr(
              titleOverride || t('timetable_title'),
              'साप्ताहिक समय-सारणी एवं शैक्षणिक कैलेंडर',
              titleOverrideUr || 'ہفتہ وار نظام الاوقات و تعلیمی کیلنڈر'
            )}
          </h2>
          <p className={`text-slate-600 text-sm sm:text-base ${fontClass}`}>
            {tr(
              t('timetable_subtitle'),
              'जामिया हस्सान बिन साबित की ऑफ़लाइन व ऑनलाइन कक्षाओं, शिक्षकों के समय और वार्षिक अवकाशों का आधिकारिक कार्यक्रम।',
              'جامعہ حسّان بن ثابتؓ کے حضوری و آن لائن تعلیمی حلقہ جات، اساتذہ کے اوقات اور سالانہ تعطیلات کا باضابطہ شیڈول۔'
            )}
          </p>

          {/* Today's Status Banner */}
          <div className={`mt-4 inline-flex items-center gap-2.5 px-5 py-2 rounded-2xl text-xs sm:text-sm font-bold shadow-sm border ${
            todayStatus.isOpen
              ? 'bg-emerald-50 text-emerald-900 border-emerald-300'
              : 'bg-amber-50 text-amber-900 border-amber-300'
          }`}>
            <span className={`w-2.5 h-2.5 rounded-full ${todayStatus.isOpen ? 'bg-emerald-500 animate-pulse' : 'bg-amber-500'}`} />
            <span className={fontClass}>
              {tr(
                `Today's Status: ${todayStatus.status}`,
                `आज की स्थिति: ${todayStatus.isOpen ? 'जामिया नियमित शैक्षणिक सत्र में है' : todayStatus.status}`,
                `آج کی صورتحال: ${todayStatus.statusUr}`
              )}
            </span>
          </div>
        </div>

        {/* Top Two Tabs: Timetable vs Holidays */}
        <div className="flex justify-center">
          <div className="bg-slate-100 p-1.5 rounded-2xl inline-flex gap-1.5 shadow-inner">
            <button
              onClick={() => setActiveMainTab('timetable')}
              className={`px-5 py-2.5 rounded-xl font-bold text-xs sm:text-sm flex items-center gap-2 transition-all ${
                activeMainTab === 'timetable'
                  ? 'bg-emerald-850 text-white shadow'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Clock className="w-4 h-4" />
              <span>{tr('Weekly Class Timetable', 'साप्ताहिक कक्षा समय-सारणी', 'ہفتہ وار کلاس شیڈول')}</span>
            </button>

            <button
              onClick={() => setActiveMainTab('holidays_calendar')}
              className={`px-5 py-2.5 rounded-xl font-bold text-xs sm:text-sm flex items-center gap-2 transition-all ${
                activeMainTab === 'holidays_calendar'
                  ? 'bg-emerald-850 text-white shadow'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <CalendarDays className="w-4 h-4" />
              <span>{tr('Madrasa Calendar & Holidays', 'शैक्षणिक कैलेंडर एवं अवकाश', 'تعلیمی کیلنڈر و تعطیلات')}</span>
            </button>
          </div>
        </div>

        {/* ================================================================ */}
        {/* TAB 1: WEEKLY CLASS TIMETABLE */}
        {/* ================================================================ */}
        {activeMainTab === 'timetable' && (
          <div className="space-y-6 animate-in fade-in">
            {/* Days of Week Selector Bar */}
            <div className="space-y-2">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider block">
                {tr('Filter by Day of Week:', 'सप्ताह के दिन के अनुसार फ़िल्टर करें:', 'دن منتخب فرمائیں:')}
              </span>
              <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-thin">
                <button
                  onClick={() => setSelectedDay('all')}
                  className={`px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-colors ${
                    selectedDay === 'all'
                      ? 'bg-slate-900 text-white shadow'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {tr('All 7 Days', 'सभी ७ दिन (पूरा सप्ताह)', 'تمام ایام (پورے ہفتے کا شیڈول)')}
                </button>

                {WEEKDAY_OPTIONS.map(day => {
                  const isFriday = day.id === 'Friday';
                  return (
                    <button
                      key={day.id}
                      onClick={() => setSelectedDay(day.id)}
                      className={`px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap flex items-center gap-1.5 transition-colors ${
                        selectedDay === day.id
                          ? (isFriday ? 'bg-amber-600 text-white shadow' : 'bg-emerald-800 text-white shadow')
                          : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                      }`}
                    >
                      <span className={fontClass}>{pickText(day.name_en, day.name_hi, day.name_ur)}</span>
                      {isFriday && (
                        <span className="text-[10px] px-1.5 py-0.2 rounded bg-amber-200 text-amber-900 font-normal">
                          {tr("Jumu'ah", 'जुमा', 'جمعہ')}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Friday Jumu'ah Notice */}
            {selectedDay === 'Friday' && (
              <div className="p-4 bg-amber-50 rounded-2xl border border-amber-200 text-xs text-amber-900 flex items-start gap-3">
                <Coffee className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                <div className={`space-y-1 ${fontClass} leading-relaxed`}>
                  <strong className="block text-sm">
                    {tr('Weekly Holiday & Special Friday Program:', 'साप्ताहिक अवकाश एवं विशेष जुमा कार्यक्रम:', 'ہفتہ وار تعطیل و خصوصی جمعہ پروگرام:')}
                  </strong>
                  <p>
                    {tr(
                      'Regular classes remain suspended on Fridays. Special Friday discourse after Jumuah prayers and weekly Majlis & Durood gathering after Asr are held.',
                      'शुक्रवार को नियमित कक्षाएं स्थगित रहती हैं। जुमा की नमाज़ के बाद विशेष बयान और अस्र के बाद साप्ताहिक मजलिस व दरूद शरीफ़ की सभा होती है।',
                      'جمعۃ المبارک کے روز باقاعدہ تدریسی حلقہ جات موقوف رہتے ہیں۔ بعد نمازِ جمعہ خصوصی بیان اور عصر بعد ہفتہ وار مجلس و درود شریف کا حلقہ منعقد ہوتا ہے۔'
                    )}
                  </p>
                </div>
              </div>
            )}

            {/* Search and Filters Bar */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-slate-50 p-4 rounded-2xl border border-slate-200">
              <div className="relative w-full sm:w-96">
                <Search className="w-4 h-4 text-slate-400 absolute start-3 top-3" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder={tr('Search by class, subject, or teacher...', 'कक्षा, विषय या शिक्षक के नाम से खोजें...', 'کلاس، مضمون یا استاد کے نام سے تلاش کریں...')}
                  className="w-full ps-9 pe-4 py-2 bg-white border border-slate-300 rounded-xl text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </div>

              <div className="flex items-center gap-2 w-full sm:w-auto overflow-x-auto">
                {['all', 'online', 'offline', 'hybrid'].map((type) => (
                  <button
                    key={type}
                    onClick={() => setFilterType(type)}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold capitalize whitespace-nowrap transition-colors ${
                      filterType === type
                        ? 'bg-emerald-850 text-white shadow-sm'
                        : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {type === 'all' 
                      ? tr('All Classes', 'सभी कक्षाएं', 'تمام کلاسز')
                      : type}
                  </button>
                ))}
              </div>
            </div>

            {/* Timetable Table Card */}
            <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
              {loading ? (
                <div className="p-12 text-center text-slate-500 text-sm">
                  {tr('Loading timetable...', 'समय-सारणी लोड हो रही है...', 'اوقاتِ کار لوڈ ہو رہے ہیں...')}
                </div>
              ) : filteredClasses.length === 0 ? (
                <div className="p-12 text-center text-slate-500 text-sm">
                  {tr('No matching classes found for the selected day.', 'चयनित दिन के लिए कोई कक्षा नहीं मिली।', 'منتخب کردہ دن یا فلٹر میں کوئی کلاس نہیں ہے۔')}
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-start border-collapse text-xs sm:text-sm">
                    <thead>
                      <tr className="bg-slate-100 border-b border-slate-200 text-slate-700 font-bold">
                        <th className="py-3.5 px-4">{tr('Class & Course', 'कक्षा व पाठ्यक्रम', 'کلاس و عنوان')}</th>
                        <th className="py-3.5 px-4">{tr('Instructor', 'शिक्षक / प्रशिक्षक', 'استاذ / معلم')}</th>
                        <th className="py-3.5 px-4">{tr('Type', 'माध्यम', 'نوعیت')}</th>
                        <th className="py-3.5 px-4">{tr('Schedule Days', 'निर्धारित दिन', 'ایام')}</th>
                        <th className="py-3.5 px-4">{tr('Timing', 'समय', 'اوقات')}</th>
                        <th className="py-3.5 px-4 text-center">{tr('Location / Access', 'स्थान / लिंक', 'مقام / لنک')}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredClasses.map((cls) => {
                        const isOnline = cls.class_type === 'online';
                        return (
                          <tr key={cls.id} className="hover:bg-slate-50/80 transition-colors">
                            <td className="py-3.5 px-4">
                              <div className={`font-bold text-slate-900 ${fontClass}`}>
                                {pickText(cls.name, cls.name, cls.name_ur)}
                              </div>
                              <div className="text-[11px] text-slate-500 font-mono">
                                ID: {formatText(cls.id)} {cls.is_alima_only && <span className="text-amber-700 font-bold ms-1">({tr('Banat Section', 'बनात विभाग', 'شعبۂ بنات')})</span>}
                              </div>
                            </td>

                            <td className="py-3.5 px-4">
                              <div className={`flex items-center gap-1.5 font-medium text-slate-800 ${fontClass}`}>
                                <User className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                                <span>{pickText(cls.teacher_name, cls.teacher_name, cls.teacher_name_ur)}</span>
                              </div>
                            </td>

                            <td className="py-3.5 px-4">
                              <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                                cls.class_type === 'online' 
                                  ? 'bg-rose-100 text-rose-800' 
                                  : cls.class_type === 'offline' 
                                  ? 'bg-emerald-100 text-emerald-800' 
                                  : 'bg-blue-100 text-blue-800'
                              }`}>
                                {cls.class_type === 'online' ? <Globe2 className="w-3 h-3" /> : <MapPin className="w-3 h-3" />}
                                <span className="capitalize">
                                  {cls.class_type === 'online'
                                    ? tr('Online', 'ऑनलाइन', 'آن لائن')
                                    : cls.class_type === 'offline'
                                    ? tr('Offline', 'ऑफ़लाइन', 'حضوری')
                                    : tr('Hybrid', 'मिश्रित (Hybrid)', 'مشترکہ')}
                                </span>
                              </span>
                            </td>

                            <td className={`py-3.5 px-4 text-slate-700 ${fontClass}`}>
                              {cls.schedule_days.map(d => getDayLabel(d)).join(language === 'ur' ? '، ' : ', ')}
                            </td>

                            <td className="py-3.5 px-4 text-slate-700 font-medium whitespace-nowrap">
                              <div className="flex items-center gap-1">
                                <Clock className="w-3.5 h-3.5 text-emerald-600" />
                                <span>{formatText(cls.schedule_time)}</span>
                              </div>
                            </td>

                            <td className="py-3.5 px-4 text-center">
                              {isOnline ? (
                                <span className="inline-flex items-center gap-1 text-[11px] text-amber-700 bg-amber-50 px-2.5 py-1 rounded border border-amber-200" title="Meeting link protected">
                                  <Lock className="w-3 h-3 text-amber-600" />
                                  <span>{tr('Protected', 'सुरक्षित वर्चुअल लिंक', 'محفوظ ورچوئل لنک')}</span>
                                </span>
                              ) : (
                                <span className="text-[11px] text-slate-600 font-medium">
                                  {formatText(cls.room_number || tr('Campus', 'मुख्य परिसर', 'مرکزی کیمپس'))}
                                </span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Standard Time Slots Grid Reference */}
            <div className="p-6 bg-slate-50 rounded-3xl border border-slate-200 space-y-3">
              <span className="text-xs font-bold text-slate-700 uppercase tracking-wider block">
                {tr('Standard Madrasa Schedule Slots:', 'मानक मदरसा शिक्षण समय स्लॉट:', 'معیاری تدریسی اوقات و دورانیے (Standard Madrasa Schedule Slots):')}
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                {MADRASA_TIME_SLOTS.map(slot => (
                  <div key={slot.slot_id} className={`p-3 rounded-xl border text-xs ${
                    slot.is_prayer_time 
                      ? 'bg-amber-50/80 border-amber-200 text-amber-950'
                      : 'bg-white border-slate-200 text-slate-800'
                  }`}>
                    <div className="flex items-center justify-between font-mono font-bold text-[11px] mb-0.5 text-emerald-800">
                      <span>{slot.time_range}</span>
                    </div>
                    <span className={`${fontClass} font-bold block`}>{pickText(slot.name, slot.name, slot.name_ur)}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ================================================================ */}
        {/* TAB 2: MADRASA CALENDAR & HOLIDAYS */}
        {/* ================================================================ */}
        {activeMainTab === 'holidays_calendar' && (
          <div className="space-y-6 animate-in fade-in">
            {/* Category Filter */}
            <div className="flex items-center gap-2 overflow-x-auto pb-2">
              <span className="text-xs font-semibold text-slate-500 shrink-0">{tr('Filter:', 'फ़िल्टर:', 'فلٹر:')}</span>
              {[
                { id: 'all', name: 'All Holidays', name_hi: 'सभी अवकाश', name_ur: 'تمام تعطیلات' },
                { id: 'islamic', name: 'Islamic & Eid Breaks', name_hi: 'इस्लामी एवं ईद अवकाश', name_ur: 'اسلامی و مبارک ایام' },
                { id: 'weekly_jumuah', name: "Weekly Jumu'ah", name_hi: 'साप्ताहिक जुमा', name_ur: 'جمعۃ المبارک' },
                { id: 'exam_period', name: 'Exam Periods', name_hi: 'परीक्षा अवधि', name_ur: 'امتحانی ایام' },
                { id: 'admissions_period', name: 'Admissions Window', name_hi: 'प्रवेश अवधि', name_ur: 'داخلہ جات' }
              ].map(cat => (
                <button
                  key={cat.id}
                  onClick={() => setHolidayCategoryFilter(cat.id)}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-colors ${
                    holidayCategoryFilter === cat.id
                      ? 'bg-emerald-850 text-white shadow'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {pickText(cat.name, cat.name_hi, cat.name_ur)}
                </button>
              ))}
            </div>

            {/* Holidays List */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredHolidays.map(hol => (
                <div
                  key={hol.id}
                  className="p-6 bg-white rounded-3xl border border-slate-200 shadow-sm space-y-3 hover:shadow transition-shadow"
                >
                  <div className="flex items-start justify-between gap-3">
                    <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                      hol.status === 'active'
                        ? 'bg-emerald-100 text-emerald-800'
                        : hol.status === 'upcoming'
                        ? 'bg-blue-100 text-blue-800'
                        : 'bg-slate-100 text-slate-600'
                    }`}>
                      {hol.status.toUpperCase()}
                    </span>

                    <div className="text-end">
                      <span className="text-xs font-mono font-bold text-emerald-900 block">
                        {formatText(hol.hijri_date_ur || hol.hijri_date)}
                      </span>
                      <span className="text-[11px] text-slate-500 font-mono">
                        {formatText(hol.start_date)} {hol.end_date !== hol.start_date ? `${tr('to', 'से', 'تا')} ${formatText(hol.end_date)}` : ''}
                      </span>
                    </div>
                  </div>

                  <div>
                    <h3 className={`text-xl font-bold ${fontClass} text-slate-900`}>
                      {pickText(hol.title, hol.title, hol.title_ur)}
                    </h3>
                    <p className="text-xs text-slate-600 font-semibold">{hol.title}</p>
                  </div>

                  {(hol.announcement_ur || hol.announcement) && (
                    <p className={`text-xs text-slate-700 ${fontClass} leading-relaxed bg-slate-50 p-3 rounded-xl border border-slate-100`}>
                      {pickText(hol.announcement || '', hol.announcement || '', hol.announcement_ur || hol.announcement || '')}
                    </p>
                  )}

                  <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
                    <span>{tr('Applies to:', 'लागू:', 'لاگو:')} {hol.applies_to.replace('_', ' ').toUpperCase()}</span>
                    <span className="font-mono text-emerald-700 font-semibold">JHB Academic Council</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
