import React, { useState, useEffect } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { useAuth } from '../../context/AuthContext';
import { supabaseDataService } from '../../services/supabaseDataService';
import { ClassItem, MadrasaHoliday, WeekdayName, ClassHolidayException } from '../../types';
import { WEEKDAY_OPTIONS, MADRASA_TIME_SLOTS } from '../../data/madrasaData';
import { getKolkataCurrentDate } from '../../utils/adScheduleUtils';
import { 
  Calendar, 
  CalendarDays, 
  Clock, 
  Plus, 
  Edit3, 
  Trash2, 
  CheckCircle, 
  AlertTriangle, 
  Coffee, 
  ShieldCheck, 
  Layers, 
  User, 
  Save, 
  X,
  Sparkles
} from 'lucide-react';

export const PresidentTimetableHolidaysTab: React.FC = () => {
  const { language, direction, fontClass, pickText, formatNumber, formatDate, formatText } = useLanguage();
  const { role, profile } = useAuth();

  const [activeSubTab, setActiveSubTab] = useState<'holidays' | 'classes'>('holidays');
  const [holidays, setHolidays] = useState<MadrasaHoliday[]>([]);
  const [classes, setClasses] = useState<ClassItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [notice, setNotice] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Add Holiday Modal State
  const [showAddHolidayModal, setShowAddHolidayModal] = useState<boolean>(false);
  const [holidayForm, setHolidayForm] = useState({
    title: '',
    title_hi: '',
    title_ur: '',
    hijri_date: '',
    hijri_date_hi: '',
    hijri_date_ur: '',
    start_date: getKolkataCurrentDate(),
    end_date: getKolkataCurrentDate(),
    category: 'islamic' as MadrasaHoliday['category'],
    applies_to: 'all' as MadrasaHoliday['applies_to'],
    status: 'upcoming' as MadrasaHoliday['status'],
    announcement: '',
    announcement_hi: '',
    announcement_ur: ''
  });

  // Edit Class Schedule Modal State
  const [editingClass, setEditingClass] = useState<ClassItem | null>(null);
  const [classScheduleDays, setClassScheduleDays] = useState<string[]>([]);
  const [classScheduleTime, setClassScheduleTime] = useState<string>('');

  const loadData = async () => {
    setLoading(true);
    const hols = await supabaseDataService.getMadrasaHolidays();
    setHolidays(hols);
    const cls = await supabaseDataService.getAllClasses();
    setClasses(cls);
    setLoading(false);
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleAddHolidaySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await supabaseDataService.addMadrasaHoliday(
      holidayForm,
      profile?.role || role || '',
      profile?.full_name || 'President'
    );
    if (res.success) {
      setShowAddHolidayModal(false);
      setHolidayForm({
        title: '',
        title_hi: '',
        title_ur: '',
        hijri_date: '',
        hijri_date_hi: '',
        hijri_date_ur: '',
        start_date: getKolkataCurrentDate(),
        end_date: getKolkataCurrentDate(),
        category: 'islamic',
        applies_to: 'all',
        status: 'upcoming',
        announcement: '',
        announcement_hi: '',
        announcement_ur: ''
      });
      setNotice(
        pickText(
          'Holiday announcement recorded successfully.',
          'अवकाश की आधिकारिक घोषणा सफलतापूर्वक दर्ज की गई।',
          'تعطیل کا باضابطہ اعلان کامیابی سے شامل کر دیا گیا۔'
        )
      );
      await loadData();
      setTimeout(() => setNotice(null), 4000);
    } else if (res.error) {
      setNotice(res.error);
    }
  };

  const handleToggleHolidayStatus = async (holiday: MadrasaHoliday) => {
    const nextStatus = holiday.status === 'active' ? 'completed' : holiday.status === 'upcoming' ? 'active' : 'upcoming';
    const res = await supabaseDataService.updateMadrasaHoliday(holiday.id, { status: nextStatus }, profile?.role || role || '');
    if (res.success) {
      await loadData();
    } else if (res.error) {
      setNotice(res.error);
    }
  };

  const handleDeleteHoliday = async (id: string) => {
    const res = await supabaseDataService.deleteMadrasaHoliday(id, profile?.role || role || '');
    setConfirmDeleteId(null);
    if (res.success) {
      await loadData();
    } else if (res.error) {
      setNotice(res.error);
    }
  };

  const handleSaveClassSchedule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingClass) return;

    const res = await supabaseDataService.updateClassSchedule(
      editingClass.id,
      {
        schedule_days: classScheduleDays,
        schedule_time: classScheduleTime
      },
      profile?.role || role || '',
      profile?.full_name || 'President'
    );

    if (res.success) {
      setEditingClass(null);
      setNotice(
        pickText(
          'Class schedule successfully updated.',
          'कक्षा का शिक्षण समय सफलतापूर्वक अपडेट किया गया।',
          'کلاس کے تدریسی اوقات کامیابی سے اپڈیٹ ہو گئے۔'
        )
      );
      await loadData();
      setTimeout(() => setNotice(null), 4000);
    } else if (res.error) {
      setNotice(res.error);
    }
  };

  const localizeDay = (dayId: string) => {
    const found = WEEKDAY_OPTIONS.find(
      d => d.id.toLowerCase() === dayId.toLowerCase() || d.name_en.toLowerCase() === dayId.toLowerCase() || d.name_ur === dayId
    );
    if (!found) return dayId;
    return language === 'ur' ? found.name_ur : language === 'hi' ? found.name_hi : found.name_en;
  };

  const categoryLabel = (cat: MadrasaHoliday['category']) => {
    const map: Record<MadrasaHoliday['category'], [string, string, string]> = {
      islamic: ['Islamic & Religious Holiday', 'इस्लामी एवं धार्मिक अवकाश', 'اسلامی و دینی تعطیل'],
      academic_break: ['Academic Break', 'शैक्षणिक अवकाश', 'تعلیمی تعطیلات'],
      weekly_jumuah: ["Weekly Jumu'ah", 'साप्ताहिक जुमा अवकाश', 'ہفتہ وار جمعہ'],
      exam_period: ['Examinations', 'परीक्षा अवधि', 'امتحانات'],
      admissions_period: ['Admissions Window', 'प्रवेश अवधि', 'داخلہ مہم']
    };
    const [en, hi, ur] = map[cat] || [cat, cat, cat];
    return pickText(en, hi, ur);
  };

  const statusLabel = (st: MadrasaHoliday['status']) => {
    if (st === 'active') return pickText('ACTIVE', 'सक्रिय', 'فعال');
    if (st === 'upcoming') return pickText('UPCOMING', 'आगामी', 'آنے والی');
    return pickText('COMPLETED', 'पूर्ण', 'مکمل');
  };

  return (
    <div dir={direction} className={`space-y-6 animate-in fade-in duration-300 ${fontClass}`}>
      {/* Top Banner */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs text-emerald-800 font-semibold mb-1">
            <CalendarDays className="w-4 h-4 text-emerald-600" />
            <span>{pickText('ACADEMIC SCHEDULE & CALENDAR GOVERNANCE', 'शैक्षणिक समय-सारणी एवं कैलेंडर संचालन', 'نظام الاوقات و تعلیمی کیلنڈر')}</span>
          </div>
          <h2 className={`text-2xl font-bold text-slate-900 ${fontClass}`}>
            {pickText(
              'Timetable & Madrasa Calendar Management',
              'समय-सारणी एवं मदरसा कैलेंडर प्रबंधन',
              'نظام الاوقات و سالانہ تعلیمی تعطیلات کا انتظام'
            )}
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            {pickText(
              'Preserve teaching schedules, adjust time slots, and announce official Islamic and academic breaks.',
              'शिक्षण समय-सारणी सुरक्षित रखें, समय स्लॉट अपडेट करें और आधिकारिक इस्लामी व शैक्षणिक अवकाश घोषित करें।',
              'تدریسی نظام الاوقات کی نگرانی، اوقات کار میں ترمیم اور سرکاری دینی و تعلیمی تعطیلات کا اعلان۔'
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="bg-slate-100 p-1 rounded-xl inline-flex gap-1">
            <button
              onClick={() => setActiveSubTab('holidays')}
              className={`px-4 py-2 rounded-lg text-xs font-bold transition-all ${
                activeSubTab === 'holidays' ? 'bg-emerald-850 text-white shadow' : 'text-slate-600'
              }`}
            >
              {pickText('Holidays & Calendar', 'अवकाश एवं कैलेंडर', 'تعطیلات و کیلنڈر')}
            </button>
            <button
              onClick={() => setActiveSubTab('classes')}
              className={`px-4 py-2 rounded-lg text-xs font-bold transition-all ${
                activeSubTab === 'classes' ? 'bg-emerald-850 text-white shadow' : 'text-slate-600'
              }`}
            >
              {pickText('Class Schedules', 'कक्षा समय-सारणी', 'کلاسوں کے اوقات')}
            </button>
          </div>

          {activeSubTab === 'holidays' && (
            <button
              onClick={() => setShowAddHolidayModal(true)}
              className="px-4 py-2 bg-emerald-800 hover:bg-emerald-900 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow"
            >
              <Plus className="w-4 h-4 text-gold-300" />
              <span>{pickText('Add Holiday', 'अवकाश जोड़ें', 'تعطیل شامل کریں')}</span>
            </button>
          )}
        </div>
      </div>

      {notice && (
        <div className={`p-4 bg-emerald-50 border border-emerald-300 rounded-2xl text-xs sm:text-sm text-emerald-900 flex items-center gap-2 shadow-sm animate-in fade-in ${fontClass}`}>
          <CheckCircle className="w-5 h-5 text-emerald-600 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {/* SUBTAB 1: HOLIDAYS & CALENDAR */}
      {activeSubTab === 'holidays' && (
        <div className="space-y-4">
          {loading ? (
            <div className="bg-white rounded-3xl p-8 text-center text-xs text-slate-500 border border-slate-200">
              {pickText('Loading calendar...', 'कैलेंडर लोड हो रहा है...', 'کیلنڈر لوڈ ہو رہا ہے...')}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {holidays.map(hol => (
                <div key={hol.id} className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-4 flex flex-col justify-between">
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <button
                        onClick={() => handleToggleHolidayStatus(hol)}
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                          hol.status === 'active'
                            ? 'bg-emerald-100 text-emerald-800'
                            : hol.status === 'upcoming'
                            ? 'bg-blue-100 text-blue-800'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                        title={pickText('Click to toggle status', 'स्थिति बदलने के लिए क्लिक करें', 'حالت تبدیل کرنے کے لیے کلک کریں')}
                      >
                        {statusLabel(hol.status)} ({pickText('Toggle', 'बदलें', 'تبدیل')})
                      </button>

                      {confirmDeleteId === hol.id ? (
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleDeleteHoliday(hol.id)}
                            className="px-2 py-0.5 bg-rose-600 text-white rounded text-[10px] font-bold"
                          >
                            {pickText('Confirm', 'पुष्टि', 'تصدیق')}
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="px-2 py-0.5 bg-slate-200 text-slate-700 rounded text-[10px]"
                          >
                            {pickText('Cancel', 'रद्द', 'نہیں')}
                          </button>
                        </div>
                      ) : (
                        <button
                          onClick={() => setConfirmDeleteId(hol.id)}
                          className="p-1 rounded text-slate-400 hover:text-rose-600"
                          title={pickText('Delete', 'हटाएँ', 'حذف کریں')}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>

                    <div>
                      <h3 className={`text-xl font-bold text-slate-900 ${fontClass}`}>
                        {pickText(hol.title, hol.title_hi, hol.title_ur)}
                      </h3>
                    </div>

                    <div className="p-3 bg-slate-50 rounded-xl text-xs space-y-1 font-mono">
                      <p>
                        <strong>{pickText('Hijri Date:', 'हिजरी तिथि:', 'ہجری تاریخ:')}</strong>{' '}
                        {pickText(
                          hol.hijri_date || hol.hijri_date_ur || '',
                          hol.hijri_date_hi || hol.hijri_date || hol.hijri_date_ur || '',
                          hol.hijri_date_ur || hol.hijri_date || ''
                        )}
                      </p>
                      <p>
                        <strong>{pickText('Range:', 'अवधि:', 'مدت:')}</strong>{' '}
                        <span className="tabular-nums">{formatDate(hol.start_date)} → {formatDate(hol.end_date)}</span>
                      </p>
                      <p>
                        <strong>{pickText('Category:', 'श्रेणी:', 'شعبہ:')}</strong> {categoryLabel(hol.category)}
                      </p>
                    </div>

                    {(hol.announcement_ur || hol.announcement_hi || hol.announcement) && (
                      <p className={`text-xs text-slate-600 leading-relaxed bg-amber-50/60 p-2.5 rounded-xl border border-amber-200/60 ${fontClass}`}>
                        {pickText(
                          hol.announcement || hol.announcement_hi || hol.announcement_ur || '',
                          hol.announcement_hi || hol.announcement || hol.announcement_ur || '',
                          hol.announcement_ur || hol.announcement || hol.announcement_hi || ''
                        )}
                      </p>
                    )}
                  </div>

                  <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-400">
                    <span>{pickText('Applies to:', 'लागू:', 'اطلاق:')} {hol.applies_to}</span>
                    <span className="font-mono">{pickText('By:', 'द्वारा:', 'منجانب:')} {hol.created_by || pickText('President', 'अध्यक्ष', 'صدر')}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* SUBTAB 2: CLASS SCHEDULES */}
      {activeSubTab === 'classes' && (
        <div className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-start text-xs sm:text-sm">
              <thead className="bg-slate-100 border-b border-slate-200 text-slate-700 font-bold">
                <tr>
                  <th className="py-3 px-4 text-start">{pickText('Class', 'कक्षा', 'کلاس')}</th>
                  <th className="py-3 px-4 text-start">{pickText('Instructor', 'शिक्षक', 'استاذ')}</th>
                  <th className="py-3 px-4 text-start">{pickText('Type', 'प्रकार', 'قسم')}</th>
                  <th className="py-3 px-4 text-start">{pickText('Schedule Days', 'कक्षा के दिन', 'تدریسی ایام')}</th>
                  <th className="py-3 px-4 text-start">{pickText('Timing', 'समय', 'اوقات')}</th>
                  <th className="py-3 px-4 text-center">{pickText('Action', 'कार्रवाई', 'عمل')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {classes.map(cls => (
                  <tr key={cls.id} className="hover:bg-slate-50">
                    <td className={`py-3 px-4 font-bold text-slate-900 ${fontClass}`}>
                      {pickText(cls.name, cls.name_hi, cls.name_ur)}
                    </td>
                    <td className={`py-3 px-4 text-slate-700 ${fontClass}`}>
                      {pickText(cls.teacher_name, cls.teacher_name, cls.teacher_name_ur)}
                    </td>
                    <td className="py-3 px-4">
                      <span className="px-2 py-0.5 rounded text-[11px] font-semibold bg-slate-100 uppercase">
                        {cls.class_type === 'online'
                          ? pickText('Online', 'ऑनलाइन', 'آن لائن')
                          : pickText('Offline', 'ऑफ़लाइन', 'حضوری')}
                      </span>
                    </td>
                    <td className={`py-3 px-4 text-slate-700 ${fontClass}`}>
                      {cls.schedule_days.map(localizeDay).join(language === 'ur' ? '، ' : ', ')}
                    </td>
                    <td className="py-3 px-4 text-slate-800 font-medium whitespace-nowrap tabular-nums">
                      {formatText(cls.schedule_time)}
                    </td>
                    <td className="py-3 px-4 text-center">
                      <button
                        onClick={() => {
                          setEditingClass(cls);
                          setClassScheduleDays([...cls.schedule_days]);
                          setClassScheduleTime(cls.schedule_time);
                        }}
                        className="px-3 py-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 rounded-lg text-xs font-semibold flex items-center gap-1 mx-auto"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>{pickText('Edit Schedule', 'समय संपादित करें', 'اوقات میں ترمیم')}</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* MODAL 1: ADD HOLIDAY */}
      {showAddHolidayModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div dir={direction} className={`bg-white rounded-3xl w-full max-w-lg p-6 sm:p-8 shadow-2xl space-y-5 animate-in zoom-in-95 ${fontClass}`}>
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className={`text-xl font-bold text-slate-900 ${fontClass}`}>
                {pickText('Announce Madrasa Holiday', 'मदरसा अवकाश घोषित करें', 'جامعہ کی سرکاری تعطیل کا اعلان')}
              </h3>
              <button
                onClick={() => setShowAddHolidayModal(false)}
                className="p-1 rounded-xl bg-slate-100 hover:bg-slate-200"
              >
                <X className="w-4 h-4 text-slate-600" />
              </button>
            </div>

            <form onSubmit={handleAddHolidaySubmit} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    {pickText('Title (Urdu) *', 'शीर्षक (उर्दू) *', 'عنوان (اردو) *')}
                  </label>
                  <input
                    type="text"
                    required
                    dir="rtl"
                    value={holidayForm.title_ur}
                    onChange={e => setHolidayForm({ ...holidayForm, title_ur: e.target.value })}
                    placeholder="مثال: تعطیلاتِ عید الاضحیٰ"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-urdu"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    {pickText('Title (English) *', 'शीर्षक (अंग्रेज़ी) *', 'عنوان (انگریزی) *')}
                  </label>
                  <input
                    type="text"
                    required
                    value={holidayForm.title}
                    onChange={e => setHolidayForm({ ...holidayForm, title: e.target.value })}
                    placeholder="e.g. Eid-ul-Adha Break"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    {pickText('Title (Hindi)', 'शीर्षक (हिन्दी)', 'عنوان (ہندی)')}
                  </label>
                  <input
                    type="text"
                    value={holidayForm.title_hi}
                    onChange={e => setHolidayForm({ ...holidayForm, title_hi: e.target.value })}
                    placeholder="उदा. ईद-उल-अज़हा अवकाश"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-hindi"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    {pickText('Start Date *', 'प्रारंभ तिथि *', 'آغاز کی تاریخ *')}
                  </label>
                  <input
                    type="date"
                    required
                    value={holidayForm.start_date}
                    onChange={e => setHolidayForm({ ...holidayForm, start_date: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    {pickText('End Date *', 'समाप्ति तिथि *', 'اختتام کی تاریخ *')}
                  </label>
                  <input
                    type="date"
                    required
                    value={holidayForm.end_date}
                    onChange={e => setHolidayForm({ ...holidayForm, end_date: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    {pickText('Hijri Date (Urdu)', 'हिजरी तिथि (उर्दू)', 'ہجری تاریخ (اردو)')}
                  </label>
                  <input
                    type="text"
                    dir="rtl"
                    value={holidayForm.hijri_date_ur}
                    onChange={e => setHolidayForm({ ...holidayForm, hijri_date_ur: e.target.value })}
                    placeholder="۸ تا ۱۳ ذوالحجہ"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-urdu"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    {pickText('Hijri Date (Hindi)', 'हिजरी तिथि (हिन्दी)', 'ہجری تاریخ (ہندی)')}
                  </label>
                  <input
                    type="text"
                    value={holidayForm.hijri_date_hi}
                    onChange={e => setHolidayForm({ ...holidayForm, hijri_date_hi: e.target.value })}
                    placeholder="8 से 13 ज़ुल-हिज्जा"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-hindi"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    {pickText('Category', 'श्रेणी', 'زمرہ')}
                  </label>
                  <select
                    value={holidayForm.category}
                    onChange={e => setHolidayForm({ ...holidayForm, category: e.target.value as any })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl"
                  >
                    <option value="islamic">{categoryLabel('islamic')}</option>
                    <option value="academic_break">{categoryLabel('academic_break')}</option>
                    <option value="weekly_jumuah">{categoryLabel('weekly_jumuah')}</option>
                    <option value="exam_period">{categoryLabel('exam_period')}</option>
                    <option value="admissions_period">{categoryLabel('admissions_period')}</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    {pickText('Announcement Note (English)', 'घोषणा टिप्पणी (अंग्रेज़ी)', 'اعلان کا متن (انگریزی)')}
                  </label>
                  <textarea
                    rows={2}
                    value={holidayForm.announcement}
                    onChange={e => setHolidayForm({ ...holidayForm, announcement: e.target.value })}
                    placeholder="All regular sessions remain suspended during the holiday."
                    className="w-full p-2 bg-slate-50 border border-slate-300 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    {pickText('Announcement Note (Hindi)', 'घोषणा टिप्पणी (हिन्दी)', 'اعلان کا متن (ہندی)')}
                  </label>
                  <textarea
                    rows={2}
                    value={holidayForm.announcement_hi}
                    onChange={e => setHolidayForm({ ...holidayForm, announcement_hi: e.target.value })}
                    placeholder="अवकाश के दौरान सभी नियमित सत्र स्थगित रहेंगे।"
                    className="w-full p-2 bg-slate-50 border border-slate-300 rounded-xl font-hindi"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  {pickText('Announcement Note (Urdu)', 'घोषणा टिप्पणी (उर्दू)', 'اعلان کا متن (اردو)')}
                </label>
                <textarea
                  rows={2}
                  dir="rtl"
                  value={holidayForm.announcement_ur}
                  onChange={e => setHolidayForm({ ...holidayForm, announcement_ur: e.target.value })}
                  placeholder="تعطیل کے دوران تمام تدریسی حلقہ جات موقوف رہیں گے۔"
                  className="w-full p-2 bg-slate-50 border border-slate-300 rounded-xl font-urdu"
                />
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setShowAddHolidayModal(false)}
                  className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-xl"
                >
                  {pickText('Cancel', 'रद्द करें', 'منسوخ')}
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-emerald-850 hover:bg-emerald-900 text-white rounded-xl font-bold shadow"
                >
                  {pickText('Publish Holiday', 'अवकाश प्रकाशित करें', 'تعطیل شائع کریں')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: EDIT CLASS SCHEDULE */}
      {editingClass && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div dir={direction} className={`bg-white rounded-3xl w-full max-w-lg p-6 sm:p-8 shadow-2xl space-y-5 animate-in zoom-in-95 ${fontClass}`}>
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className={`text-xl font-bold text-slate-900 ${fontClass}`}>
                  {pickText(editingClass.name, editingClass.name_hi, editingClass.name_ur)}
                </h3>
                <p className="text-xs text-slate-500">
                  {pickText('Edit schedule days and timing', 'कक्षा के दिन व समय संपादित करें', 'تدریسی ایام اور اوقات میں ترمیم')}
                </p>
              </div>
              <button
                onClick={() => setEditingClass(null)}
                className="p-1 rounded-xl bg-slate-100 hover:bg-slate-200"
              >
                <X className="w-4 h-4 text-slate-600" />
              </button>
            </div>

            <form onSubmit={handleSaveClassSchedule} className="space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-2">
                  {pickText('Schedule Days', 'कक्षा के दिन', 'تدریسی ایام')}
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {WEEKDAY_OPTIONS.map(d => {
                    const isChecked = classScheduleDays.includes(d.id);
                    return (
                      <label
                        key={d.id}
                        className={`p-2 rounded-xl border text-center cursor-pointer transition-colors ${
                          isChecked ? 'bg-emerald-800 text-white border-emerald-800' : 'bg-slate-50 border-slate-200 text-slate-700'
                        }`}
                      >
                        <input
                          type="checkbox"
                          className="sr-only"
                          checked={isChecked}
                          onChange={e => {
                            if (e.target.checked) {
                              setClassScheduleDays([...classScheduleDays, d.id]);
                            } else {
                              setClassScheduleDays(classScheduleDays.filter(day => day !== d.id));
                            }
                          }}
                        />
                        <span className={`font-bold block ${fontClass}`}>{pickText(d.name_en, d.name_hi, d.name_ur)}</span>
                        <span className="text-[10px] block opacity-80">{d.name_en}</span>
                      </label>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  {pickText('Time Slot / Hours', 'समय स्लॉट / घंटे', 'تدریسی اوقات')}
                </label>
                <input
                  type="text"
                  value={classScheduleTime}
                  onChange={e => setClassScheduleTime(e.target.value)}
                  placeholder="08:00 AM - 09:30 AM"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-medium"
                />
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setEditingClass(null)}
                  className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-xl"
                >
                  {pickText('Cancel', 'रद्द करें', 'منسوخ')}
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-emerald-850 hover:bg-emerald-900 text-white rounded-xl font-bold shadow"
                >
                  {pickText('Save Schedule', 'समय-सारणी सहेजें', 'محفوظ کریں')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
