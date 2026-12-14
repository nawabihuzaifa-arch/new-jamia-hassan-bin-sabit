import React, { useEffect, useState } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { ZAKAT_FUNDS, DEFAULT_ZAKAT_IMDAD_POLICIES } from '../../data/madrasaData';
import { ZakatImdadPolicyConfig } from '../../types';
import { supabaseDataService } from '../../services/supabaseDataService';
import {
  HeartHandshake,
  X,
  CheckCircle,
  Coins,
  HelpCircle,
  ShieldCheck,
  Send,
  FileText
} from 'lucide-react';

interface ZakatImdadModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ZakatImdadModal: React.FC<ZakatImdadModalProps> = ({ isOpen, onClose }) => {
  const { t, pickText, fontClass, direction, formatCurrency, formatPercent, formatText } = useLanguage();
  const [activeTab, setActiveTab] = useState<'donate' | 'imdad'>('donate');
  const [policy, setPolicy] = useState<ZakatImdadPolicyConfig>(DEFAULT_ZAKAT_IMDAD_POLICIES);

  const [imdadForm, setImdadForm] = useState({
    applicant_name: '',
    cnic_or_id: '',
    phone: '',
    fund_type: 'zakat' as 'zakat' | 'imdad',
    category: 'student_scholarship' as 'student_scholarship' | 'monthly_ration' | 'medical_aid' | 'widow_support',
    requested_amount: 15000,
    family_members: 4,
    supporting_doc_name: '',
    notes: ''
  });
  const [imdadSubmitted, setImdadSubmitted] = useState<string | null>(null);
  const [imdadError, setImdadError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    supabaseDataService.getZakatImdadPolicies().then(setPolicy).catch(() => {});
  }, [isOpen]);

  if (!isOpen) return null;

  const handleImdadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setImdadError(null);
    try {
      const res = await supabaseDataService.submitImdadApplication(imdadForm);
      if (res.success) {
        setImdadSubmitted(res.id);
      } else {
        setImdadError(res.error || t('msg_error'));
      }
    } catch (err: any) {
      setImdadError(err?.message || t('msg_error'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div dir={direction} className={`bg-white rounded-3xl max-w-3xl w-full max-h-[92vh] overflow-y-auto shadow-2xl border border-slate-200 p-6 sm:p-8 space-y-6 animate-in fade-in zoom-in-95 duration-200 ${fontClass}`}>
        {/* Top Header */}
        <div className="flex items-center justify-between border-b border-slate-100 pb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-600 text-white flex items-center justify-center shadow shrink-0">
              <HeartHandshake className="w-5 h-5" />
            </div>
            <div>
              <h3 className={`text-xl font-bold text-slate-900 ${fontClass}`}>{t('zakat_title')}</h3>
              <p className={`text-xs text-slate-500 ${fontClass}`}>
                {t('zakat_subtitle')} • {t('madrasa_name')} ({t('currency_full_name')})
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-600 font-bold"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tab Switcher */}
        <div className="flex border-b border-slate-200 text-xs sm:text-sm font-semibold">
          <button
            type="button"
            onClick={() => setActiveTab('donate')}
            className={`pb-3 px-4 border-b-2 transition-colors flex items-center gap-2 ${fontClass} ${
              activeTab === 'donate' ? 'border-amber-600 text-amber-700' : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Coins className="w-4 h-4" />
            <span>{t('zakat_btn_donate')}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('imdad')}
            className={`pb-3 px-4 border-b-2 transition-colors flex items-center gap-2 ${fontClass} ${
              activeTab === 'imdad' ? 'border-amber-600 text-amber-700' : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <HelpCircle className="w-4 h-4" />
            <span>{t('zakat_btn_apply_imdad')}</span>
          </button>
        </div>

        {/* Tab 1: Donate / Zakat */}
        {activeTab === 'donate' && (
          <div className="space-y-6">
            <div className="p-4 bg-emerald-50 rounded-2xl border border-emerald-200 text-xs text-emerald-900 flex items-start gap-3">
              <ShieldCheck className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
              <div className={`space-y-1.5 leading-relaxed ${fontClass}`}>
                <span className="font-bold">
                  {pickText('Shariah Segregation Guarantee:', 'शरई कोष पृथक्करण की गारंटी:', 'شرعی کفالت و شفافیت کی ضمانت:')}
                </span>
                <p>
                  {pickText(
                    policy.zakat_eligibility_rules_en,
                    policy.zakat_eligibility_rules_hi,
                    policy.zakat_eligibility_rules_ur
                  )}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {ZAKAT_FUNDS.map(fund => {
                const percentage = Math.min(100, Math.round((fund.balance / fund.target_amount) * 100));
                return (
                  <div key={fund.id} className="p-5 rounded-2xl border border-slate-200 bg-slate-50/70 space-y-3">
                    <h5 className={`font-bold text-xs sm:text-sm text-slate-900 ${fontClass} leading-relaxed`}>
                      {pickText(fund.title, fund.title_hi, fund.title_ur)}
                    </h5>
                    <div className="text-xs text-slate-600 tabular-nums">
                      {pickText('Current Balance:', 'वर्तमान शेष:', 'موجودہ میزان:')}{' '}
                      <strong className="text-emerald-800">{formatCurrency(fund.balance)}</strong>
                    </div>
                    <div className="w-full bg-slate-200 rounded-full h-1.5 overflow-hidden">
                      <div className="bg-amber-500 h-1.5 rounded-full" style={{ width: `${percentage}%` }} />
                    </div>
                    <div className="text-[11px] text-slate-500 text-end tabular-nums">
                      {formatPercent(percentage, 0)} {pickText('of goal', 'लक्ष्य का', 'ہدف')}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className={`bg-slate-50 border border-slate-200 p-4 rounded-2xl text-xs text-slate-700 leading-relaxed ${fontClass}`}>
              {pickText(
                'All financial contributions are recorded in segregated INR ledgers and receive official verified institutional receipts after verification by the Finance Office.',
                'सभी वित्तीय योगदान अलग-अलग INR खातों में दर्ज किए जाते हैं और वित्त विभाग द्वारा सत्यापन के बाद आधिकारिक रसीद जारी की जाती है।',
                'تمام مالیاتی تعاون علیحدہ INR کھاتوں میں درج کیے جاتے ہیں اور دفترِ مالیات کی تصدیق کے بعد مستند رسید جاری کی جاتی ہے۔'
              )}
            </div>
          </div>
        )}

        {/* Tab 2: Imdad / Zakat Disbursement Application */}
        {activeTab === 'imdad' && (
          <div className="space-y-4">
            <div className="p-3.5 bg-amber-50 rounded-2xl border border-amber-200 text-xs text-amber-950 flex items-start gap-2.5">
              <ShieldCheck className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
              <p className={fontClass}>
                {pickText(
                  policy.imdad_eligibility_rules_en,
                  policy.imdad_eligibility_rules_hi,
                  policy.imdad_eligibility_rules_ur
                )}
              </p>
            </div>

            {imdadSubmitted ? (
              <div className={`py-8 text-center space-y-3 ${fontClass}`}>
                <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto">
                  <CheckCircle className="w-6 h-6" />
                </div>
                <h4 className="text-xl font-bold text-slate-900">
                  {pickText('Application Logged for President Review', 'आवेदन अध्यक्ष समीक्षा हेतु दर्ज हुआ', 'درخواست برائے صدارتی منظوری موصول ہوگئی')}
                </h4>
                <p className="text-xs text-slate-600 max-w-sm mx-auto">
                  {pickText(
                    'Finance Office will verify documentation and forward it to the President for final approval before any disbursement.',
                    'लेखा कार्यालय दस्तावेज़ सत्यापित कर अंतिम स्वीकृति हेतु अध्यक्ष के समक्ष प्रस्तुत करेगा।',
                    'دفترِ مالیات دستاویزات کی جانچ کے بعد حتمی منظوری کے لیے صدرِ جامعہ کو پیش کرے گا۔'
                  )}
                </p>
                <div className="text-xs font-mono font-bold bg-slate-100 p-2 rounded inline-block">
                  {pickText('Ref:', 'संदर्भ:', 'حوالہ نمبر:')} {formatText(imdadSubmitted)}
                </div>
              </div>
            ) : (
              <form onSubmit={handleImdadSubmit} className="space-y-4 text-xs sm:text-sm">
                {imdadError && (
                  <div className="p-3 bg-red-50 text-red-800 rounded-xl border border-red-200 text-xs">{imdadError}</div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className={`block font-semibold text-slate-700 mb-1 ${fontClass}`}>
                      {pickText('Fund Head *', 'कोष मद *', 'فنڈ کی نوعیت *')}
                    </label>
                    <select
                      value={imdadForm.fund_type}
                      onChange={e => setImdadForm({ ...imdadForm, fund_type: e.target.value as 'zakat' | 'imdad' })}
                      className={`w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs ${fontClass}`}
                    >
                      <option value="zakat">{pickText('Zakat Fund (Shariah Mustahiq)', 'ज़कात फंड (शरई पात्र)', 'زکوٰۃ فنڈ (شرعی مستحق)')}</option>
                      <option value="imdad">{pickText('General Imdad / Welfare Fund', 'इमदाद / कल्याण कोष', 'امداد و رفاہی فنڈ')}</option>
                    </select>
                  </div>

                  <div>
                    <label className={`block font-semibold text-slate-700 mb-1 ${fontClass}`}>
                      {pickText('Applicant Name *', 'आवेदक का नाम *', 'درخواست گزار کا نام *')}
                    </label>
                    <input
                      type="text"
                      required
                      value={imdadForm.applicant_name}
                      onChange={e => setImdadForm({ ...imdadForm, applicant_name: e.target.value })}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:ring-2 focus:ring-amber-500"
                    />
                  </div>

                  <div>
                    <label className={`block font-semibold text-slate-700 mb-1 ${fontClass}`}>
                      {pickText('Aadhaar / National ID *', 'आधार / पहचान पत्र *', 'شناختی کارڈ / آدھار نمبر *')}
                    </label>
                    <input
                      type="text"
                      required
                      value={imdadForm.cnic_or_id}
                      onChange={e => setImdadForm({ ...imdadForm, cnic_or_id: e.target.value })}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:ring-2 focus:ring-amber-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                  <div>
                    <label className={`block font-semibold text-slate-700 mb-1 ${fontClass}`}>
                      {pickText('Phone Number *', 'फ़ोन नंबर *', 'رابطہ نمبر *')}
                    </label>
                    <input
                      type="tel"
                      required
                      value={imdadForm.phone}
                      onChange={e => setImdadForm({ ...imdadForm, phone: e.target.value })}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:ring-2 focus:ring-amber-500"
                    />
                  </div>

                  <div>
                    <label className={`block font-semibold text-slate-700 mb-1 ${fontClass}`}>
                      {pickText('Assistance Category *', 'सहायता श्रेणी *', 'امداد کی مد *')}
                    </label>
                    <select
                      value={imdadForm.category}
                      onChange={e => setImdadForm({ ...imdadForm, category: e.target.value as any })}
                      className={`w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs ${fontClass}`}
                    >
                      <option value="student_scholarship">
                        {pickText('Student Scholarship', 'छात्र छात्रवृत्ति', 'طلبہ تعلیمی وظیفہ')}
                      </option>
                      <option value="monthly_ration">
                        {pickText('Monthly Ration', 'मासिक राशन सहायता', 'ماہانہ راشن امداد')}
                      </option>
                      <option value="medical_aid">{pickText('Medical Aid', 'चिकित्सा सहायता', 'علاج معالجہ')}</option>
                      <option value="widow_support">{pickText('Widow Support', 'विधवा सहायता', 'کفالتِ بیوگان')}</option>
                    </select>
                  </div>

                  <div>
                    <label className={`block font-semibold text-slate-700 mb-1 ${fontClass}`}>
                      {pickText('Amount (INR ₹) *', 'राशि (INR ₹) *', 'مطلوبہ رقم (INR ₹) *')}
                    </label>
                    <input
                      type="number"
                      min={100}
                      required
                      value={imdadForm.requested_amount}
                      onChange={e => setImdadForm({ ...imdadForm, requested_amount: parseInt(e.target.value, 10) || 1000 })}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl"
                    />
                  </div>

                  <div>
                    <label className={`block font-semibold text-slate-700 mb-1 ${fontClass}`}>
                      {pickText('Family Members', 'परिवार के सदस्य', 'اہلِ خانہ کی تعداد')}
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={25}
                      value={imdadForm.family_members}
                      onChange={e => setImdadForm({ ...imdadForm, family_members: parseInt(e.target.value, 10) || 1 })}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl"
                    />
                  </div>
                </div>

                <div>
                  <label className={`block font-semibold text-slate-700 mb-1 ${fontClass}`}>
                    <span className="inline-flex items-center gap-1.5">
                      <FileText className="w-3.5 h-3.5 text-slate-500" />
                      <span>{pickText('Supporting Document Reference / Title', 'सहायक दस्तावेज़ संदर्भ', 'توثیقی دستاویز کا عنوان یا حوالہ')}</span>
                    </span>
                  </label>
                  <input
                    type="text"
                    value={imdadForm.supporting_doc_name}
                    onChange={e => setImdadForm({ ...imdadForm, supporting_doc_name: e.target.value })}
                    placeholder={pickText('e.g., Medical Prescription / Enrollment Letter Ref', 'उदा., चिकित्सा पर्चा / मदरसा प्रमाण पत्र', 'مثال: میڈیکل پرچہ یا تصدیق نامہ')}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs"
                  />
                </div>

                <div>
                  <label className={`block font-semibold text-slate-700 mb-1 ${fontClass}`}>
                    {pickText('Description of Need', 'आवश्यकता का विवरण', 'حالاتِ زندگی و وجوہاتِ ضرورت')}
                  </label>
                  <textarea
                    rows={3}
                    value={imdadForm.notes}
                    onChange={e => setImdadForm({ ...imdadForm, notes: e.target.value })}
                    className={`w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs ${fontClass}`}
                    placeholder={pickText(
                      'Briefly describe your situation...',
                      'कृपया अपनी स्थिति संक्षेप में लिखें...',
                      'مختصراً اپنی ضرورت بیان فرمائیں...'
                    )}
                  />
                </div>

                <div className="pt-2 flex justify-end">
                  <button
                    type="submit"
                    disabled={loading}
                    className={`px-6 py-2.5 bg-amber-600 hover:bg-amber-700 text-white font-bold rounded-xl shadow transition-colors flex items-center gap-2 ${fontClass}`}
                  >
                    <Send className="w-4 h-4" />
                    <span>{t('btn_submit')}</span>
                  </button>
                </div>
              </form>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
