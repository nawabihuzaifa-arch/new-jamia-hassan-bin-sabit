import React, { useEffect, useState } from 'react';
import {
  BookOpenCheck,
  Sparkles,
  Calendar,
  Plus,
  Edit3,
  Trash2,
  CheckCircle2,
  Power,
  AlertTriangle,
  ShieldCheck
} from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { useAuth } from '../../context/AuthContext';
import { DailyIslamicContent, DailyIslamicContentStatus } from '../../types';
import { INITIAL_DAILY_ISLAMIC_CONTENT } from '../../data/madrasaData';
import { supabaseDataService } from '../../services/supabaseDataService';
import { getKolkataCurrentDate } from '../../utils/adScheduleUtils';

export const PresidentDailyContentTab: React.FC = () => {
  const { fontClass, direction, pickText, formatText } = useLanguage();
  const { user, profile, role } = useAuth();

  const [items, setItems] = useState<DailyIslamicContent[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusMessage, setStatusMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);

  const emptyForm = (): Partial<DailyIslamicContent> => ({
    scheduled_date: getKolkataCurrentDate(),
    status: 'published',
    is_active: true,
    hadith_arabic: '',
    hadith_translation_en: '',
    hadith_translation_hi: '',
    hadith_translation_ur: '',
    hadith_source: '',
    reminder_title_en: '',
    reminder_title_hi: '',
    reminder_title_ur: '',
    reminder_body_en: '',
    reminder_body_hi: '',
    reminder_body_ur: '',
    quran_arabic: '',
    quran_translation_en: '',
    quran_translation_hi: '',
    quran_translation_ur: '',
    quran_reference: '',
    dua_arabic: '',
    dua_translation_en: '',
    dua_translation_hi: '',
    dua_translation_ur: '',
    dua_reference: ''
  });

  const [form, setForm] = useState<Partial<DailyIslamicContent>>(emptyForm());

  const actorName = profile?.full_name || user?.user_metadata?.full_name || 'Qari Muhammad Huzaifa Nawabi (President)';
  const actorContext = { actorUserId: user?.id || profile?.id, actorIsActive: profile?.is_active ?? true };

  const loadContent = async () => {
    setLoading(true);
    try {
      const list = await supabaseDataService.getDailyIslamicContents();
      setItems(list);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadContent();
  }, []);

  const handleLoadTemplate = (template: DailyIslamicContent) => {
    setEditingId(null);
    setForm({
      ...template,
      id: undefined,
      scheduled_date: getKolkataCurrentDate(),
      status: 'published',
      is_active: true
    });
    setStatusMessage(null);
  };

  const handleEdit = (item: DailyIslamicContent) => {
    setEditingId(item.id);
    setForm({ ...item });
    setStatusMessage(null);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMessage(null);
    const res = await supabaseDataService.saveDailyIslamicContent(
      { ...form, id: editingId || undefined },
      role || '',
      actorName,
      actorContext
    );
    if (res.success) {
      setStatusMessage({
        type: 'success',
        text: pickText(
          'Daily Islamic Reminder saved and published safely.',
          'दैनिक इस्लामी मार्गदर्शन सफलतापूर्वक सहेजा व प्रकाशित किया गया।',
          'روزانہ کی دینی رہنمائی بحفاظت محفوظ اور شائع کر دی گئی۔'
        )
      });
      setEditingId(null);
      setForm(emptyForm());
      await loadContent();
    } else {
      setStatusMessage({ type: 'error', text: res.error || 'Failed to save content.' });
    }
  };

  const handleToggleActive = async (item: DailyIslamicContent) => {
    setStatusMessage(null);
    const res = await supabaseDataService.toggleDailyIslamicContentActive(
      item.id,
      !item.is_active,
      role || '',
      actorName,
      actorContext
    );
    if (res.success) {
      await loadContent();
    } else {
      setStatusMessage({ type: 'error', text: res.error || 'Toggle failed.' });
    }
  };

  const handleDelete = async (id: string) => {
    setStatusMessage(null);
    const res = await supabaseDataService.deleteDailyIslamicContent(
      id,
      role || '',
      actorName,
      actorContext
    );
    if (res.success) {
      await loadContent();
      setStatusMessage({
        type: 'success',
        text: pickText('Entry removed from schedule.', 'प्रविष्टि हटा दी गई।', 'اندراج شیڈول سے حذف کر دیا گیا۔')
      });
    } else {
      setStatusMessage({ type: 'error', text: res.error || 'Delete failed.' });
    }
  };

  return (
    <div dir={direction} className={`space-y-6 ${fontClass}`}>
      {/* Header & Verification Policy Notice */}
      <div className="bg-emerald-950 text-white rounded-3xl p-6 border border-amber-500/40 shadow-lg flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2 text-amber-300 text-xs font-bold uppercase tracking-wider">
            <ShieldCheck className="w-4 h-4" />
            <span>{pickText('President-Governed Public Home Module', 'अध्यक्ष-नियंत्रित मुख्य पृष्ठ अनुभाग', 'صدرِ جامعہ کے زیرِ نگرانی مرکزی صفحہ')}</span>
          </div>
          <h3 className="text-xl font-bold">
            {pickText(
              'Daily Islamic Reminder — روزانہ کی دینی رہنمائی',
              'दैनिक इस्लामी मार्गदर्शन — روزانہ کی دینی رہنمائی',
              'روزانہ کی دینی رہنمائی — Daily Islamic Reminder'
            )}
          </h3>
          <p className="text-xs text-emerald-200/90 max-w-2xl">
            {pickText(
              'Schedule, edit, publish, or deactivate daily authentic Hadith, Quranic verses, moral lessons, and Masnoon Duas in English, Hindi, and Urdu. Verified Hadith and Quran citations are mandatory before publishing.',
              'अंग्रेज़ी, हिंदी और उर्दू में दैनिक प्रामाणिक हदीस, क़ुरआनी आयत, नैतिक पाठ व मसनून दुआ जोड़ें, संपादित करें व अनुसूचित करें। प्रकाशन से पूर्व प्रामाणिक संदर्भ अनिवार्य है।',
              'انگریزی، ہندی اور اردو میں مستند احادیث، قرآنی آیات، دینی نصیحت اور مسنون دعائیں شامل، ترمیم اور شیڈول کریں۔ اشاعت سے قبل مستند حوالہ لازم ہے۔'
            )}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {INITIAL_DAILY_ISLAMIC_CONTENT.map((tpl, idx) => (
            <button
              key={tpl.id}
              type="button"
              onClick={() => handleLoadTemplate(tpl)}
              className="px-3 py-2 bg-emerald-800 hover:bg-emerald-700 text-amber-200 rounded-xl text-xs font-semibold border border-emerald-600 transition-colors"
            >
              {pickText(`Load Verified Template ${idx + 1}`, `सत्यापित टेम्पलेट ${idx + 1}`, `مستند نمونہ ${idx + 1}`)}
            </button>
          ))}
        </div>
      </div>

      {statusMessage && (
        <div
          className={`p-4 rounded-2xl border text-xs sm:text-sm flex items-start gap-2.5 ${
            statusMessage.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : 'bg-rose-50 border-rose-200 text-rose-900'
          }`}
        >
          {statusMessage.type === 'success' ? (
            <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0" />
          ) : (
            <AlertTriangle className="w-5 h-5 text-rose-700 shrink-0" />
          )}
          <span>{statusMessage.text}</span>
        </div>
      )}

      {/* Editor Form */}
      <form onSubmit={handleSave} className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-5">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <h4 className="font-bold text-slate-900 flex items-center gap-2 text-base">
            {editingId ? <Edit3 className="w-4 h-4 text-amber-600" /> : <Plus className="w-4 h-4 text-emerald-700" />}
            <span>
              {editingId
                ? pickText('Edit Scheduled Islamic Content', 'सामग्री संपादित करें', 'مواد میں ترمیم کریں')
                : pickText('Add & Schedule New Daily Islamic Content', 'नई दैनिक सामग्री जोड़ें', 'نیا دینی مواد شامل اور شیڈول کریں')}
            </span>
          </h4>
          {editingId && (
            <button
              type="button"
              onClick={() => {
                setEditingId(null);
                setForm(emptyForm());
              }}
              className="text-xs text-slate-600 hover:text-slate-900 underline"
            >
              {pickText('Cancel Edit', 'संपादन रद्द करें', 'ترمیم منسوخ کریں')}
            </button>
          )}
        </div>

        {/* Schedule & Status Controls */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 bg-slate-50 p-4 rounded-2xl border border-slate-200 text-xs">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              {pickText('Scheduled IST Date *', 'अनुसूचित तिथि (IST) *', 'شیڈول تاریخ (IST) *')}
            </label>
            <input
              type="date"
              required
              value={form.scheduled_date || ''}
              onChange={e => setForm({ ...form, scheduled_date: e.target.value })}
              className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              {pickText('Publication Status *', 'प्रकाशन स्थिति *', 'اشاعت کی کیفیت *')}
            </label>
            <select
              value={form.status || 'draft'}
              onChange={e => setForm({ ...form, status: e.target.value as DailyIslamicContentStatus })}
              className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl"
            >
              <option value="published">{pickText('Published (Live Eligible)', 'प्रकाशित', 'شائع شدہ')}</option>
              <option value="scheduled">{pickText('Scheduled (Auto on Date)', 'अनुसूचित', 'شیڈول شدہ')}</option>
              <option value="draft">{pickText('Draft', 'प्रारूप', 'مسودہ')}</option>
              <option value="inactive">{pickText('Inactive', 'निष्क्रिय', 'غیر فعال')}</option>
            </select>
          </div>

          <div className="flex items-end pb-1.5">
            <label className="inline-flex items-center gap-2 font-semibold text-slate-800 cursor-pointer">
              <input
                type="checkbox"
                checked={form.is_active ?? true}
                onChange={e => setForm({ ...form, is_active: e.target.checked })}
                className="w-4 h-4 rounded text-emerald-700"
              />
              <span>{pickText('Active for Home Display', 'मुख्य पृष्ठ हेतु सक्रिय', 'ہوم اسکرین کے لیے فعال')}</span>
            </label>
          </div>
        </div>

        {/* Section 1: Authentic Hadith */}
        <div className="space-y-3 border border-emerald-200 bg-emerald-50/40 rounded-2xl p-4 text-xs">
          <h5 className="font-bold text-emerald-900 flex items-center gap-2">
            <BookOpenCheck className="w-4 h-4 text-emerald-700" />
            <span>{pickText('1. Authentic Hadith (Arabic + Source Mandatory)', '१. प्रामाणिक हदीस', '۱۔ مستند حدیثِ مبارکہ (مع حوالہ)')}</span>
          </h5>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Arabic Text *</label>
              <textarea
                rows={2}
                dir="rtl"
                value={form.hadith_arabic || ''}
                onChange={e => setForm({ ...form, hadith_arabic: e.target.value })}
                className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl font-arabic"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Verified Hadith Source / Book & Number *</label>
              <input
                type="text"
                placeholder="e.g., Sahih al-Bukhari: 5027 | صحيح البخاري: ٥٠٢٧"
                value={form.hadith_source || ''}
                onChange={e => setForm({ ...form, hadith_source: e.target.value })}
                className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl"
              />
              <p className="text-[11px] text-amber-800 mt-1">
                {pickText('Never invent or guess Hadith text or references. Cite verified classical collections only.', 'कदापि काल्पनिक हदीस या संदर्भ न लिखें।', 'کبھی بھی غیر مستند حدیث یا فرضی حوالہ درج نہ کریں۔')}
              </p>
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <input
              type="text"
              placeholder="Hadith Translation (English) *"
              value={form.hadith_translation_en || ''}
              onChange={e => setForm({ ...form, hadith_translation_en: e.target.value })}
              className="px-3 py-2 bg-white border border-slate-300 rounded-xl"
            />
            <input
              type="text"
              placeholder="हदीस अनुवाद (हिंदी)"
              value={form.hadith_translation_hi || ''}
              onChange={e => setForm({ ...form, hadith_translation_hi: e.target.value })}
              className="px-3 py-2 bg-white border border-slate-300 rounded-xl"
            />
            <input
              type="text"
              dir="rtl"
              placeholder="حدیث کا اردو ترجمہ *"
              value={form.hadith_translation_ur || ''}
              onChange={e => setForm({ ...form, hadith_translation_ur: e.target.value })}
              className="px-3 py-2 bg-white border border-slate-300 rounded-xl font-urdu"
            />
          </div>
        </div>

        {/* Section 2: Daily Moral Reminder */}
        <div className="space-y-3 border border-slate-200 bg-slate-50/70 rounded-2xl p-4 text-xs">
          <h5 className="font-bold text-slate-900 flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-amber-600" />
            <span>{pickText('2. Short Daily Islamic Reminder / Moral Lesson', '२. संक्षिप्त दैनिक नैतिक पाठ', '۲۔ مختصر دینی نصیحت و اخلاقی سبق')}</span>
          </h5>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <input
              type="text"
              placeholder="Reminder Title (English)"
              value={form.reminder_title_en || ''}
              onChange={e => setForm({ ...form, reminder_title_en: e.target.value })}
              className="px-3 py-2 bg-white border border-slate-300 rounded-xl"
            />
            <input
              type="text"
              placeholder="शीर्षक (हिंदी)"
              value={form.reminder_title_hi || ''}
              onChange={e => setForm({ ...form, reminder_title_hi: e.target.value })}
              className="px-3 py-2 bg-white border border-slate-300 rounded-xl"
            />
            <input
              type="text"
              dir="rtl"
              placeholder="عنوان (اردو)"
              value={form.reminder_title_ur || ''}
              onChange={e => setForm({ ...form, reminder_title_ur: e.target.value })}
              className="px-3 py-2 bg-white border border-slate-300 rounded-xl font-urdu"
            />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <textarea
              rows={2}
              placeholder="Reminder Message (English)"
              value={form.reminder_body_en || ''}
              onChange={e => setForm({ ...form, reminder_body_en: e.target.value })}
              className="px-3 py-2 bg-white border border-slate-300 rounded-xl"
            />
            <textarea
              rows={2}
              placeholder="दैनिक संदेश (हिंदी)"
              value={form.reminder_body_hi || ''}
              onChange={e => setForm({ ...form, reminder_body_hi: e.target.value })}
              className="px-3 py-2 bg-white border border-slate-300 rounded-xl"
            />
            <textarea
              rows={2}
              dir="rtl"
              placeholder="روزانہ کی نصیحت (اردو)"
              value={form.reminder_body_ur || ''}
              onChange={e => setForm({ ...form, reminder_body_ur: e.target.value })}
              className="px-3 py-2 bg-white border border-slate-300 rounded-xl font-urdu"
            />
          </div>
        </div>

        {/* Section 3: Quranic Verse & Section 4: Masnoon Dua */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 text-xs">
          <div className="space-y-2.5 border border-amber-200 bg-amber-50/40 rounded-2xl p-4">
            <h5 className="font-bold text-amber-950">{pickText('3. Quranic Verse', '३. क़ुरआनी आयत', '۳۔ قرآنی آیت مبارکہ')}</h5>
            <input
              type="text"
              dir="rtl"
              placeholder="Quranic Verse Arabic *"
              value={form.quran_arabic || ''}
              onChange={e => setForm({ ...form, quran_arabic: e.target.value })}
              className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl font-arabic"
            />
            <input
              type="text"
              placeholder="Verified Surah & Ayah Reference * (e.g., Surah Taha 20:114)"
              value={form.quran_reference || ''}
              onChange={e => setForm({ ...form, quran_reference: e.target.value })}
              className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl"
            />
            <input
              type="text"
              placeholder="English Translation"
              value={form.quran_translation_en || ''}
              onChange={e => setForm({ ...form, quran_translation_en: e.target.value })}
              className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl"
            />
            <input
              type="text"
              placeholder="हिंदी अनुवाद"
              value={form.quran_translation_hi || ''}
              onChange={e => setForm({ ...form, quran_translation_hi: e.target.value })}
              className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl"
            />
            <input
              type="text"
              dir="rtl"
              placeholder="اردو ترجمہ"
              value={form.quran_translation_ur || ''}
              onChange={e => setForm({ ...form, quran_translation_ur: e.target.value })}
              className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl font-urdu"
            />
          </div>

          <div className="space-y-2.5 border border-slate-200 bg-slate-50/70 rounded-2xl p-4">
            <h5 className="font-bold text-slate-900">{pickText('4. Masnoon Dua / Dhikr', '४. मसनून दुआ / ज़िक्र', '۴۔ مسنون دعا و ذکر')}</h5>
            <input
              type="text"
              dir="rtl"
              placeholder="Masnoon Dua Arabic"
              value={form.dua_arabic || ''}
              onChange={e => setForm({ ...form, dua_arabic: e.target.value })}
              className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl font-arabic"
            />
            <input
              type="text"
              placeholder="Dua Source / Reference (e.g., Sunan Abi Dawud: 1522)"
              value={form.dua_reference || ''}
              onChange={e => setForm({ ...form, dua_reference: e.target.value })}
              className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl"
            />
            <input
              type="text"
              placeholder="English Translation"
              value={form.dua_translation_en || ''}
              onChange={e => setForm({ ...form, dua_translation_en: e.target.value })}
              className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl"
            />
            <input
              type="text"
              placeholder="हिंदी अनुवाद"
              value={form.dua_translation_hi || ''}
              onChange={e => setForm({ ...form, dua_translation_hi: e.target.value })}
              className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl"
            />
            <input
              type="text"
              dir="rtl"
              placeholder="اردو ترجمہ"
              value={form.dua_translation_ur || ''}
              onChange={e => setForm({ ...form, dua_translation_ur: e.target.value })}
              className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl font-urdu"
            />
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            className="px-6 py-2.5 bg-emerald-800 hover:bg-emerald-900 text-white rounded-xl font-bold text-xs sm:text-sm shadow transition-colors"
          >
            {editingId
              ? pickText('Save & Update Schedule', 'परिवर्तन सहेजें', 'ترمیم محفوظ کریں')
              : pickText('Publish / Save Daily Reminder', 'दैनिक सामग्री सहेजें', 'شائع / محفوظ کریں')}
          </button>
        </div>
      </form>

      {/* Scheduled & Published Archive List */}
      <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <h4 className="font-bold text-slate-900 flex items-center gap-2">
            <Calendar className="w-4 h-4 text-emerald-700" />
            <span>{pickText('Scheduled & Published Entries', 'अनुसूचित व प्रकाशित प्रविष्टियाँ', 'شیڈول شدہ اور شائع شدہ فہرست')}</span>
          </h4>
          <span className="text-xs text-slate-500">{formatText(String(items.length))} entries</span>
        </div>

        {loading ? (
          <div className="text-xs text-slate-500 py-4">{pickText('Loading entries...', 'लोड हो रहा है...', 'لوڈ ہو رہا ہے...')}</div>
        ) : (
          <div className="space-y-3">
            {items.map(item => (
              <div
                key={item.id}
                className={`p-4 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                  item.is_active ? 'border-emerald-200 bg-emerald-50/30' : 'border-slate-200 bg-slate-50 opacity-75'
                }`}
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-mono font-bold px-2 py-0.5 rounded bg-slate-800 text-white">
                      {item.scheduled_date}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded font-bold uppercase ${
                        item.status === 'published'
                          ? 'bg-emerald-100 text-emerald-800'
                          : item.status === 'scheduled'
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-slate-200 text-slate-700'
                      }`}
                    >
                      {item.status}
                    </span>
                    <span className="text-[11px] text-slate-500">{item.hadith_source}</span>
                  </div>
                  <div className="font-bold text-sm text-slate-900">{pickText(item.reminder_title_en, item.reminder_title_hi, item.reminder_title_ur) || item.hadith_translation_en}</div>
                  <div className="text-xs text-slate-600 line-clamp-1">{item.quran_reference}</div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleToggleActive(item)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold border flex items-center gap-1.5 ${
                      item.is_active
                        ? 'bg-amber-50 border-amber-300 text-amber-800 hover:bg-amber-100'
                        : 'bg-emerald-50 border-emerald-300 text-emerald-800 hover:bg-emerald-100'
                    }`}
                  >
                    <Power className="w-3.5 h-3.5" />
                    <span>{item.is_active ? pickText('Deactivate', 'निष्क्रिय करें', 'غیر فعال') : pickText('Activate', 'सक्रिय करें', 'فعال')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleEdit(item)}
                    className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-800 flex items-center gap-1"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>{pickText('Edit', 'संपादित करें', 'ترمیم')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(item.id)}
                    className="p-1.5 rounded-xl text-rose-700 hover:bg-rose-50 border border-transparent hover:border-rose-200"
                    title="Delete entry"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
