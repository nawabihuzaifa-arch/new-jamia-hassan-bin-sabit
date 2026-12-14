import React, { useState } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { OFFICIAL_COURSES } from '../../data/madrasaData';
import { supabaseDataService } from '../../services/supabaseDataService';
import { 
  GraduationCap, 
  X, 
  CheckCircle, 
  AlertCircle, 
  User, 
  Phone, 
  Mail, 
  BookOpen, 
  Send 
} from 'lucide-react';

interface AdmissionModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultCourseId?: string;
}

export const AdmissionModal: React.FC<AdmissionModalProps> = ({
  isOpen,
  onClose,
  defaultCourseId
}) => {
  const { language, t, pickText, fontClass, direction, formatText } = useLanguage();
  const tr = (en: string, hi: string, ur: string) =>
    language === 'ur' ? ur : language === 'hi' ? hi : en;

  const [formData, setFormData] = useState({
    applicant_name: '',
    father_name: '',
    email: '',
    phone: '',
    gender: 'male' as 'male' | 'female',
    course_id: defaultCourseId || 'diniyat',
    requested_level: 'Year 1',
    learning_mode: 'both' as 'both' | 'online' | 'offline',
    previous_education: ''
  });

  const [loading, setLoading] = useState(false);
  const [submittedId, setSubmittedId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!isOpen) return null;

  const selectedCourseObj = OFFICIAL_COURSES.find(c => c.id === formData.course_id);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg(null);

    try {
      const modeLabel = formData.learning_mode === 'both' ? 'Both (Online & Offline)' : formData.learning_mode.toUpperCase();
      const res = await supabaseDataService.submitAdmission({
        applicant_name: formData.applicant_name,
        father_name: formData.father_name,
        email: formData.email,
        phone: formData.phone,
        gender: formData.gender,
        course_id: formData.course_id,
        course_name: `${selectedCourseObj?.name || formData.course_id} [Mode: ${modeLabel}]`,
        requested_level: formData.requested_level,
        previous_education: formData.previous_education ? `${formData.previous_education} | Preferred Mode: ${modeLabel}` : `Preferred Mode: ${modeLabel}`
      });

      if (res.success && res.id) {
        setSubmittedId(res.id);
      } else {
        setErrorMsg(res.error || tr('Submission failed, please check inputs', 'आवेदन विफल रहा, कृपया विवरण जाँचें', 'درخواست جمع نہیں ہو سکی، براہ کرم معلومات چیک کریں'));
      }
    } catch (err: any) {
      setErrorMsg(err?.message || 'Error submitting application');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div dir={direction} className={`bg-white rounded-3xl max-w-2xl w-full max-h-[95vh] overflow-y-auto shadow-2xl border border-slate-200 p-6 sm:p-8 animate-in fade-in zoom-in-95 duration-200 ${fontClass}`}>
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 pb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-800 text-gold-400 flex items-center justify-center">
              <GraduationCap className="w-5 h-5" />
            </div>
            <div>
              <h3 className={`text-xl font-bold ${fontClass} text-emerald-950`}>
                {tr('Online Admission Application', 'ऑनलाइन प्रवेश आवेदन पत्र', 'آن لائن داخلہ فارم')}
              </h3>
              <p className="text-xs text-slate-600 font-semibold">
                {t('madrasa_name')} • {t('institution_address_value')}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-600 font-bold"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {submittedId ? (
          <div className="py-10 text-center space-y-4">
            <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto">
              <CheckCircle className="w-8 h-8" />
            </div>
            <h4 className={`text-2xl font-bold ${fontClass} text-emerald-950`}>
              {tr('Application Successfully Received!', 'आवेदन सफलतापूर्वक प्राप्त हुआ!', 'درخواست کامیابی سے موصول ہوگئی!')}
            </h4>
            <p className="text-sm text-slate-600 max-w-md mx-auto">
              {tr(
                'Your application has been logged for review by the Academic Dean (Nazim-e-Taleemaat).',
                'आपका आवेदन नाज़िम-ए-तालीमात (शैक्षणिक डीन) की समीक्षा हेतु दर्ज कर लिया गया है। शीघ्र ही आपसे संपर्क किया जाएगा।',
                'آپ کی داخلہ درخواست شعبۂ داخلہ اور ناظمِ تعلیمات کے جائزہ کے لیے بھیج دی گئی ہے۔ جلد آپ سے رابطہ کیا جائے گا۔'
              )}
            </p>
            <div className="bg-slate-100 p-3 rounded-xl inline-block text-xs font-mono font-bold text-slate-800 space-y-1">
              <div>{tr('Application ID:', 'आवेदन संख्या:', 'درخواست نمبر:')} {formatText(submittedId)}</div>
              <div className={`text-[11px] font-sans font-normal text-slate-600 ${fontClass}`}>
                {t('madrasa_name')} — {t('institution_address_value')}
              </div>
            </div>
            <div className="pt-4">
              <button
                onClick={onClose}
                className="px-6 py-2.5 bg-emerald-850 hover:bg-emerald-900 text-white font-bold rounded-xl text-xs"
              >
                {t('btn_close')}
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4 pt-4 text-xs sm:text-sm">
            {errorMsg && (
              <div className="p-3 rounded-xl bg-red-50 text-red-700 border border-red-200 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  {tr('Applicant Full Name *', 'आवेदक का पूरा नाम *', 'امیدوار کا پورا نام *')}
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute start-3 top-2.5" />
                  <input
                    type="text"
                    required
                    value={formData.applicant_name}
                    onChange={e => setFormData({ ...formData, applicant_name: e.target.value })}
                    className="w-full ps-9 pe-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-600 focus:bg-white"
                    placeholder="Muhammad Ali"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  {tr('Father / Guardian Name *', 'पिता / अभिभावक का नाम *', 'ولدیت (والد کا نام) *')}
                </label>
                <input
                  type="text"
                  required
                  value={formData.father_name}
                  onChange={e => setFormData({ ...formData, father_name: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-600 focus:bg-white"
                  placeholder="Ahmad Din"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  {tr('Email Address *', 'ईमेल पता *', 'ای میل ایڈریس *')}
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute start-3 top-2.5" />
                  <input
                    type="email"
                    required
                    value={formData.email}
                    onChange={e => setFormData({ ...formData, email: e.target.value })}
                    className="w-full ps-9 pe-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-600 focus:bg-white"
                    placeholder="applicant@example.com"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  {tr('Phone / WhatsApp *', 'फ़ोन / व्हाट्सएप *', 'واٹس ایپ / رابطہ نمبر *')}
                </label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-slate-400 absolute start-3 top-2.5" />
                  <input
                    type="tel"
                    required
                    value={formData.phone}
                    onChange={e => setFormData({ ...formData, phone: e.target.value })}
                    className="w-full ps-9 pe-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-600 focus:bg-white"
                    placeholder="+91 9876543210"
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  {tr('Gender *', 'लिंग (Gender) *', 'جنس (Gender) *')}
                </label>
                <select
                  value={formData.gender}
                  onChange={e => {
                    const g = e.target.value as 'male' | 'female';
                    setFormData({
                      ...formData,
                      gender: g,
                      course_id: g === 'female' ? 'alima-course' : formData.course_id
                    });
                  }}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-600"
                >
                  <option value="male">{tr('Male (Baneen)', 'पुरुष / छात्र (बनीन)', 'مرد / طلبہ')}</option>
                  <option value="female">{tr('Female (Banat Section)', 'महिला / छात्रा (बनात विभाग)', 'عورت / طالبات (شعبۂ بنات)')}</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  {tr('Desired Course *', 'इच्छित पाठ्यक्रम *', 'مطلوبہ کورس *')}
                </label>
                <select
                  value={formData.course_id}
                  onChange={e => setFormData({ ...formData, course_id: e.target.value })}
                  className={`w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-600 ${fontClass}`}
                >
                  {OFFICIAL_COURSES.map(c => (
                    <option key={c.id} value={c.id}>
                      {pickText(c.name, c.name_hi, c.name_ur)}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Preferred Learning Mode (Online, Offline, Both) */}
            <div className="bg-slate-50 border border-slate-200 p-3 rounded-xl space-y-1">
              <label className="block font-bold text-slate-800 text-xs">
                {tr('Preferred Learning Mode *', 'पसंदीदा अध्ययन माध्यम *', 'تعلیمی طریقہ کار (Learning Mode) *')}
              </label>
              <select
                value={formData.learning_mode}
                onChange={e => setFormData({ ...formData, learning_mode: e.target.value as 'both' | 'online' | 'offline' })}
                className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-lg text-xs font-semibold text-slate-900 focus:ring-2 focus:ring-emerald-600"
              >
                <option value="both">{tr('Both Online & Offline (Default Capability)', 'ऑनलाइन एवं ऑफ़लाइन दोनों (सामान्य प्राथमिकता)', 'دونوں موڈز (آن لائن و حضوری / Both Modes) — عمومی ترجیح')}</option>
                <option value="online">{tr('Online Classes Only', 'केवल ऑनलाइन कक्षाएं', 'صرف آن لائن کلاسز (Online Only)')}</option>
                <option value="offline">{tr('Offline Campus Only', 'केवल ऑफ़लाइन परिसर कक्षाएं', 'صرف حضوری / کیمپس کلاسز (Offline Campus Only)')}</option>
              </select>
            </div>

            {/* If Course has multi-year levels (Diniyat 5 Years or Alima 5 Years), display Level selector */}
            {selectedCourseObj?.levels && selectedCourseObj.levels.length > 0 && (
              <div className={`border p-3 rounded-xl space-y-1 ${
                formData.course_id === 'alima-course' 
                  ? 'bg-purple-50 border-purple-200 text-purple-900' 
                  : 'bg-emerald-50 border-emerald-200 text-emerald-950'
              }`}>
                <label className="block font-bold text-xs">
                  {formData.course_id === 'alima-course'
                    ? tr('Select Alima Level (Year 1 - 5):', 'बनात विभाग: आलिमा स्तर (वर्ष १-५) चुनें:', 'شعبۂ بنات: مطلوبہ تعلیمی سال / درجہ منتخب کریں:')
                    : tr('Select Diniyat Academic Year (Year 1 - 5):', 'दीनियात: शैक्षणिक वर्ष (वर्ष १-५) चुनें:', 'دینیات: مطلوبہ تعلیمی سال (۵ سالہ نصاب) منتخب کریں:')}
                </label>
                <select
                  value={formData.requested_level}
                  onChange={e => setFormData({ ...formData, requested_level: e.target.value })}
                  className={`w-full px-3 py-1.5 bg-white border rounded-lg text-xs ${fontClass} font-semibold ${
                    formData.course_id === 'alima-course' ? 'border-purple-300 text-purple-950' : 'border-emerald-300 text-emerald-950'
                  }`}
                >
                  {selectedCourseObj.levels.map(l => (
                    <option key={l.id} value={l.level_name}>
                      {pickText(l.level_name, l.level_name_hi, l.level_name_ur)}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                {tr('Previous Academic Background', 'पिछली शैक्षणिक योग्यता एवं विवरण', 'سابقہ تعلیمی قابلیت و کوائف')}
              </label>
              <textarea
                rows={3}
                value={formData.previous_education}
                onChange={e => setFormData({ ...formData, previous_education: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-600 focus:bg-white text-xs"
                placeholder={tr('e.g. Completed Hifz, Matriculation, etc.', 'जैसे: हिफ़्ज़ पूर्ण, मैट्रिक, दीनियात आदि', 'مثلاً: حفظ مکمل، میٹرک، دینی تعلیم وغیرہ')}
              />
            </div>

            {/* Submission buttons */}
            <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 border border-slate-300 text-slate-700 rounded-xl hover:bg-slate-50 font-medium"
              >
                {t('btn_cancel')}
              </button>

              <button
                type="submit"
                disabled={loading}
                className="px-6 py-2.5 bg-emerald-850 hover:bg-emerald-900 disabled:bg-slate-400 text-white font-bold rounded-xl shadow transition-colors flex items-center gap-2"
              >
                {loading ? (
                  <span>{tr('Submitting...', 'जमा किया जा रहा है...', 'ارسال ہو رہا ہے...')}</span>
                ) : (
                  <>
                    <Send className="w-4 h-4 text-gold-400" />
                    <span>{t('btn_submit')}</span>
                  </>
                )}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
