import React, { useState, useEffect, useRef } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { useAuth } from '../../context/AuthContext';
import { supabaseDataService } from '../../services/supabaseDataService';
import { PaymentCategory, PaymentRecord, QRPaymentConfig, ZakatRateConfig } from '../../types';
import { QRCodeCard } from '../common/QRCodeCard';
import {
  HeartHandshake,
  Coins,
  CreditCard,
  Search,
  Receipt,
  Calculator,
  ShieldCheck,
  Printer,
  Clock,
  AlertTriangle,
  BookOpen,
  Gift,
  Upload,
  XCircle,
  CheckCircle
} from 'lucide-react';

const UnconfiguredPaymentNotice: React.FC<{
  categoryName: string;
}> = ({ categoryName }) => {
  const { t, pickText, fontClass } = useLanguage();
  return (
    <div className="bg-white rounded-3xl p-8 sm:p-12 border-2 border-amber-300 shadow-md text-center max-w-2xl mx-auto space-y-6">
      <div className="w-16 h-16 rounded-full bg-amber-100 text-amber-800 flex items-center justify-center mx-auto shadow-inner">
        <Clock className="w-8 h-8" />
      </div>
      <div className={`space-y-3 ${fontClass}`}>
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-amber-50 text-amber-900 border border-amber-200 text-xs font-semibold">
          <ShieldCheck className="w-3.5 h-3.5 text-amber-600" />
          <span>{pickText('Awaiting President Setup', 'अध्यक्षीय व्यवस्था प्रतीक्षारत', 'صدارتی توثیق زیرِ انتظار')}</span>
        </div>
        <h3 className="text-2xl sm:text-3xl font-bold text-slate-900 leading-relaxed">{t('unconfigured_title')}</h3>
        <p className="text-sm text-slate-600 max-w-lg mx-auto leading-relaxed">
          {t('unconfigured_desc')} ({categoryName})
        </p>
      </div>
    </div>
  );
};

const PendingVerificationSlip: React.FC<{
  record: PaymentRecord;
  categoryLabel: string;
  onReset: () => void;
}> = ({ record, categoryLabel, onReset }) => {
  const { t, pickText, fontClass, formatCurrency, formatDate, formatText } = useLanguage();
  return (
    <div className="bg-white rounded-3xl p-6 sm:p-8 border-2 border-amber-300 shadow-xl space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b-2 border-dashed border-amber-200 pb-4">
        <div className="space-y-1">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-amber-950 px-3 py-1 rounded-md bg-amber-100">
            <Clock className="w-3.5 h-3.5" />
            <span>{t('status_pending_verification')}</span>
          </span>
          <h3 className={`text-xl font-bold text-slate-900 mt-1 ${fontClass}`}>{t('awaiting_verification_title')}</h3>
          <p className={`text-xs text-slate-500 ${fontClass}`}>{categoryLabel}</p>
        </div>
        <div className="text-end">
          <span className={`text-xs text-slate-400 block ${fontClass}`}>{pickText('Reference No:', 'संदर्भ संख्या:', 'حوالہ نمبر:')}</span>
          <span className="text-sm font-mono font-bold text-amber-900">{formatText(record.reference_number)}</span>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
        <div className="p-3 bg-slate-50 rounded-xl">
          <span className="text-slate-400 block">{pickText('Name', 'नाम', 'نام')}:</span>
          <strong className="text-sm text-slate-900">{record.donor_or_student_name}</strong>
        </div>
        <div className="p-3 bg-slate-50 rounded-xl">
          <span className="text-slate-400 block">{pickText('Amount', 'राशि', 'رقم')}:</span>
          <strong className="text-sm text-emerald-800 tabular-nums">{formatCurrency(record.amount)}</strong>
        </div>
        <div className="p-3 bg-slate-50 rounded-xl">
          <span className={`text-slate-400 block ${fontClass}`}>{pickText('UTR / Transaction ID:', 'UTR / ट्रांज़ैक्शन आईडी:', 'ٹرانزیکشن آئی ڈی / UTR:')}</span>
          <span className="font-mono font-bold text-slate-800">{formatText(record.transaction_id)}</span>
        </div>
        <div className="p-3 bg-slate-50 rounded-xl">
          <span className="text-slate-400 block">{pickText('Submitted Date', 'जमा तिथि', 'تاریخِ اندراج')}:</span>
          <span className="font-mono font-semibold text-slate-800 tabular-nums">{formatDate(record.date)}</span>
        </div>
      </div>

      <div className={`p-4 bg-amber-50 rounded-2xl border border-amber-200 text-xs text-amber-950 flex items-start gap-3 leading-relaxed ${fontClass}`}>
        <ShieldCheck className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
        <p>{t('awaiting_verification_desc')}</p>
      </div>

      <div className="flex justify-end">
        <button
          type="button"
          onClick={onReset}
          className={`px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold ${fontClass}`}
        >
          {pickText('Submit Another Reference', 'नया भुगतान दर्ज करें', 'نئی ادائیگی درج کریں')}
        </button>
      </div>
    </div>
  );
};

export const FeesAndDonationsPortalView: React.FC = () => {
  const { t, pickText, fontClass, direction, formatCurrency, formatDate, formatText } = useLanguage();
  const { profile } = useAuth();
  const [activeTab, setActiveTab] = useState<PaymentCategory>('zakat');
  const [qrConfigs, setQrConfigs] = useState<QRPaymentConfig[]>([]);
  const [zakatRates, setZakatRates] = useState<ZakatRateConfig>({
    gold_rate_per_gram: 9500,
    silver_rate_per_gram: 115,
    nisab_gold_grams: 87.48,
    nisab_silver_grams: 612.36,
    currency: 'INR',
    updated_at: ''
  });
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submittedRecord, setSubmittedRecord] = useState<PaymentRecord | null>(null);

  // Proof image upload
  const proofInputRef = useRef<HTMLInputElement | null>(null);
  const [proofUpload, setProofUpload] = useState<{
    url?: string;
    path?: string;
    name?: string;
    uploading: boolean;
  }>({ uploading: false });

  // General payment form for Zakat / Imdad / Donations / Educational Support
  const [paymentForm, setPaymentForm] = useState({
    name: '',
    phone: '',
    email: '',
    amount: 5000,
    transaction_id: '',
    payment_method: 'qr_upi' as 'qr_upi' | 'bank_transfer',
    notes: ''
  });

  // Zakat Calculator
  const [showZakatCalc, setShowZakatCalc] = useState<boolean>(false);
  const [goldGrams, setGoldGrams] = useState<number>(0);
  const [silverGrams, setSilverGrams] = useState<number>(0);
  const [cashOnHand, setCashOnHand] = useState<number>(0);
  const [businessStock, setBusinessStock] = useState<number>(0);
  const [debtsOwed, setDebtsOwed] = useState<number>(0);

  // Student Fees state (No automatic unauthenticated PII loading)
  const [searchRegNo, setSearchRegNo] = useState<string>('');
  const [phoneLast4, setPhoneLast4] = useState<string>('');
  const [feeAccount, setFeeAccount] = useState<ReturnType<typeof supabaseDataService.getStudentFeeAccount> | null>(null);
  const [feeForm, setFeeForm] = useState({
    guardian_name: '',
    phone: '',
    transaction_id: '',
    notes: ''
  });

  // Verified Receipt Lookup
  const [receiptLookupQuery, setReceiptLookupQuery] = useState('');
  const [receiptLookupResult, setReceiptLookupResult] = useState<PaymentRecord | null>(null);
  const [receiptLookupSearched, setReceiptLookupSearched] = useState(false);

  useEffect(() => {
    Promise.all([
      supabaseDataService.getQRPaymentConfigs(),
      supabaseDataService.getZakatRateConfig()
    ]).then(([configs, rates]) => {
      setQrConfigs(configs);
      setZakatRates(rates);
    });
  }, []);

  const categoryMeta: Record<
    PaymentCategory,
    { label: string; badge: 'emerald' | 'amber' | 'blue' | 'teal' | 'purple'; icon: React.FC<{ className?: string }> }
  > = {
    zakat: { label: t('cat_zakat'), badge: 'emerald', icon: Coins },
    imdad: { label: t('cat_imdad'), badge: 'amber', icon: HeartHandshake },
    fees: { label: t('cat_fees'), badge: 'blue', icon: CreditCard },
    donations: { label: t('cat_donations'), badge: 'teal', icon: Gift },
    educational_support: { label: t('cat_educational_support'), badge: 'purple', icon: BookOpen }
  };

  const activeConfig = qrConfigs.find(c => c.type === activeTab);
  const isConfigured = Boolean(
    activeConfig &&
      activeConfig.is_configured &&
      activeConfig.is_active &&
      (activeConfig.upi_id?.trim() || activeConfig.account_number?.trim() || activeConfig.qr_image_url?.trim())
  );

  const goldRatePerGram = zakatRates.gold_rate_per_gram;
  const silverRatePerGram = zakatRates.silver_rate_per_gram;
  const totalWealth = goldGrams * goldRatePerGram + silverGrams * silverRatePerGram + cashOnHand + businessStock - debtsOwed;
  const calculatedZakat = totalWealth > 0 ? Math.round(totalWealth * 0.025) : 0;

  const handleSelectTab = (cat: PaymentCategory) => {
    setActiveTab(cat);
    setSubmittedRecord(null);
    setSubmitError(null);
    setProofUpload({ uploading: false });
  };

  const handleProofFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setSubmitError(null);
    setProofUpload({ uploading: true });
    const res = await supabaseDataService.uploadPaymentProofImage(file);
    if (proofInputRef.current) proofInputRef.current.value = '';
    if (!res.success || !res.file_url) {
      setProofUpload({ uploading: false });
      setSubmitError(
        res.error ||
          pickText(
            'Failed to upload proof image.',
            'प्रमाण छवि अपलोड करने में विफल।',
            'ادائیگی کا ثبوت اپلوڈ کرنے میں ناکامی۔'
          )
      );
      return;
    }
    setProofUpload({
      uploading: false,
      url: res.file_url,
      path: res.storage_path,
      name: res.file_name
    });
  };

  const handleGenericSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    const res = await supabaseDataService.submitPaymentTransaction({
      payment_type: activeTab,
      donor_or_student_name:
        paymentForm.name.trim() ||
        (activeTab === 'zakat'
          ? pickText('Anonymous (Fi Sabilillah)', 'गुमनाम दानकर्ता (फ़ी सबीलिल्लाह)', 'گمنام معاون (فی سبیل اللہ)')
          : pickText('Generous Donor', 'उदार दानकर्ता', 'مخلص معاون')),
      contact_phone: paymentForm.phone,
      email: paymentForm.email,
      amount: paymentForm.amount,
      transaction_id: paymentForm.transaction_id,
      payment_method: paymentForm.payment_method,
      proof_image_url: proofUpload.url,
      proof_storage_path: proofUpload.path,
      proof_file_name: proofUpload.name,
      notes: paymentForm.notes
    });

    if (res.success && res.record) {
      setSubmittedRecord(res.record);
      setPaymentForm({
        name: '',
        phone: '',
        email: '',
        amount: 5000,
        transaction_id: '',
        payment_method: 'qr_upi',
        notes: ''
      });
      setProofUpload({ uploading: false });
    } else {
      setSubmitError(res.error || t('msg_error'));
    }
  };

  const handleFeeSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchRegNo.trim()) {
      setFeeAccount(null);
      return;
    }
    setFeeAccount(
      supabaseDataService.getStudentFeeAccount(searchRegNo, {
        verificationPhoneLast4: phoneLast4,
        actorRole: profile?.role,
        actorStudentId: profile?.id
      })
    );
  };

  const handleFeeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    if (!feeAccount || !feeAccount.found) return;

    const res = await supabaseDataService.submitPaymentTransaction({
      payment_type: 'fees',
      donor_or_student_name: `${feeAccount.student_name} (${feeForm.guardian_name.trim() || pickText('Guardian', 'अभिभावक', 'سرپرست')})`,
      contact_phone: feeForm.phone,
      amount: feeAccount.amount_due,
      transaction_id: feeForm.transaction_id,
      payment_method: 'qr_upi',
      proof_image_url: proofUpload.url,
      proof_storage_path: proofUpload.path,
      proof_file_name: proofUpload.name,
      fee_invoice_id: feeAccount.invoice_no,
      student_reg_no: feeAccount.student_reg,
      course_name: feeAccount.course_name,
      notes: feeForm.notes || `Tuition Fee: ${feeAccount.month}`
    });

    if (res.success && res.record) {
      setSubmittedRecord(res.record);
      setProofUpload({ uploading: false });
    } else {
      setSubmitError(res.error || t('msg_error'));
    }
  };

  const handleReceiptLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    setReceiptLookupSearched(true);
    const match = await supabaseDataService.getPaymentRecordByReference(receiptLookupQuery);
    setReceiptLookupResult(match);
  };

  return (
    <div dir={direction} className={`max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10 animate-in fade-in duration-300 ${fontClass}`}>
      {/* Top Banner */}
      <div className="bg-gradient-to-r from-emerald-950 via-slate-900 to-amber-950 text-white rounded-3xl p-8 sm:p-10 shadow-2xl border-b-4 border-amber-400 space-y-5">
        <div className="max-w-4xl space-y-3">
          <div className={`inline-flex items-center gap-2 px-3.5 py-1 rounded-lg bg-amber-500/20 text-gold-300 text-xs font-semibold border border-amber-500/40 ${fontClass}`}>
            <HeartHandshake className="w-3.5 h-3.5" />
            <span>{t('fin_dept_title')}</span>
          </div>
          <h2 className={`text-3xl sm:text-4xl font-bold leading-relaxed text-white ${fontClass}`}>
            {pickText(
              'Fees, Zakat, Imdad & Educational Donations Portal',
              'फ़ीस, ज़कात, इमदाद और शैक्षिक दान पोर्टल',
              'فیس، زکوٰۃ، امداد اور تعلیمی عطیات پورٹل'
            )}
          </h2>
          <p className={`text-sm text-slate-300 leading-relaxed ${fontClass}`}>
            {pickText(
              'Official QR & bank transfer channels configured by the President. Every submitted payment undergoes formal finance verification prior to official receipt issuance.',
              'अध्यक्ष द्वारा व्यवस्थित आधिकारिक QR और बैंक खाते। प्रत्येक भुगतान का लेखापाल व अध्यक्ष द्वारा सत्यापन होने के बाद ही आधिकारिक रसीद जारी की जाती है।',
              'صدرِ محترم کے منظور شدہ سرکاری کیو آر و بینک اکاؤنٹس۔ ہر ادائیگی دفترِ مالیات کی باضابطہ تصدیق کے بعد مستند رسید کی اہل ہوتی ہے۔'
            )}
          </p>
          <div className={`flex flex-wrap items-center gap-2 text-[11px] font-semibold ${fontClass}`}>
            <span className="px-2.5 py-1 rounded-lg bg-emerald-900/70 border border-emerald-700 text-amber-300">
              {t('currency_name_label')}: {t('currency_full_name')}
            </span>
            <span className="px-2.5 py-1 rounded-lg bg-slate-800/70 border border-slate-700 text-slate-200">
              {t('madrasa_name')} • {t('institution_address_value')}
            </span>
          </div>
        </div>

        {/* All 5 Categories Switcher */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5 pt-2">
          {(['zakat', 'imdad', 'fees', 'donations', 'educational_support'] as PaymentCategory[]).map(cat => {
            const Icon = categoryMeta[cat].icon;
            const active = activeTab === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => handleSelectTab(cat)}
                className={`p-3 rounded-2xl font-bold text-xs flex items-center justify-center gap-2 transition-all shadow ${fontClass} ${
                  active
                    ? 'bg-amber-400 text-slate-950 shadow-lg'
                    : 'bg-emerald-900/60 hover:bg-emerald-800 text-emerald-100'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{categoryMeta[cat].label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Zakat Shariah Calculator Toggle when Zakat tab active */}
      {activeTab === 'zakat' && (
        <div className="space-y-4">
          <div className="p-6 bg-emerald-50 rounded-3xl border border-emerald-300 text-xs sm:text-sm text-emerald-950 space-y-3">
            <div className={`flex items-center gap-2 font-bold text-emerald-900 text-base ${fontClass}`}>
              <ShieldCheck className="w-5 h-5 text-emerald-700 shrink-0" />
              <span>{t('footer_shariah_notice')}</span>
            </div>
            <p className={`leading-relaxed ${fontClass}`}>
              {pickText(
                '100% of Zakat contributions are maintained in segregated Mustahiq accounts and disbursed with individual Tamleek verification.',
                'ज़कात की 100% राशि अलग बैंक खाते में सुरक्षित रहती है और केवल पात्र छात्रों पर खर्च होती है।',
                'زکوٰۃ کی رقم ۱۰۰ فیصد علیحدہ بینک اکاؤنٹ میں محفوظ رہتی ہے اور صرف شرعی مستحقین پر تملیک کے ساتھ خرچ ہوتی ہے۔'
              )}
            </p>
            <button
              type="button"
              onClick={() => setShowZakatCalc(!showZakatCalc)}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs shadow transition-colors ${fontClass}`}
            >
              <Calculator className="w-4 h-4 text-amber-300" />
              <span>
                {showZakatCalc
                  ? pickText('Close Zakat Calculator', 'ज़कात कैलकुलेटर बंद करें', 'زکوٰۃ کیلکولیٹر بند کریں')
                  : pickText('Open Shariah Zakat Calculator (2.5%)', 'ज़कात कैलकुलेटर खोलें (2.5%)', 'آن لائن زکوٰۃ کیلکولیٹر کھولیں')}
              </span>
            </button>
          </div>

          {showZakatCalc && (
            <div className="bg-white rounded-3xl p-6 border-2 border-emerald-400 shadow-lg space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <div>
                  <h3 className={`text-lg font-bold text-slate-900 ${fontClass}`}>
                    {pickText('Shariah Zakat Calculator (2.5%)', 'शरई ज़कात कैलकुलेटर (2.5%)', 'نصابِ زکوٰۃ کیلکولیٹر')}
                  </h3>
                  <span className={`text-[11px] font-semibold text-emerald-700 block ${fontClass}`}>
                    {t('currency_name_label')}: {t('currency_full_name')}
                  </span>
                  <span className="text-[11px] text-slate-500 font-mono">
                    {pickText('Rates:', 'दरें:', 'نرخ:')} {formatCurrency(goldRatePerGram)}/{pickText('g Gold', 'ग्राम सोना', 'گرام سونا')} •{' '}
                    {formatCurrency(silverRatePerGram)}/{pickText('g Silver', 'ग्राम चाँदी', 'گرام چاندی')}
                  </span>
                </div>
                <div className="text-end">
                  <span className={`text-xs text-slate-500 block ${fontClass}`}>
                    {pickText('2.5% Payable:', 'देय ज़कात (२.५%):', 'واجب الادا زکوٰۃ (۲.۵٪):')}
                  </span>
                  <span className="text-xl font-extrabold text-emerald-800 tabular-nums">
                    {formatCurrency(calculatedZakat)}
                  </span>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-6 gap-3 text-xs items-end">
                <div>
                  <label className={`block font-semibold text-slate-700 mb-1 ${fontClass}`}>
                    {pickText('Gold (g)', 'सोना (ग्राम)', 'سونا (گرام)')}
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={goldGrams || ''}
                    onChange={e => setGoldGrams(parseFloat(e.target.value) || 0)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl"
                  />
                </div>
                <div>
                  <label className={`block font-semibold text-slate-700 mb-1 ${fontClass}`}>
                    {pickText('Silver (g)', 'चाँदी (ग्राम)', 'چاندی (گرام)')}
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={silverGrams || ''}
                    onChange={e => setSilverGrams(parseFloat(e.target.value) || 0)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl"
                  />
                </div>
                <div>
                  <label className={`block font-semibold text-slate-700 mb-1 ${fontClass}`}>
                    {pickText('Cash & Bank', 'नक़द व बैंक शेष', 'نقدی و بینک بیلنس')}
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={cashOnHand || ''}
                    onChange={e => setCashOnHand(parseFloat(e.target.value) || 0)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl"
                  />
                </div>
                <div>
                  <label className={`block font-semibold text-slate-700 mb-1 ${fontClass}`}>
                    {pickText('Business Stock', 'व्यापारिक माल', 'تجارتی مال')}
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={businessStock || ''}
                    onChange={e => setBusinessStock(parseFloat(e.target.value) || 0)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl"
                  />
                </div>
                <div>
                  <label className={`block font-semibold text-rose-800 mb-1 ${fontClass}`}>
                    {pickText('Less Debts', 'घटाएँ: देय ऋण', 'منہا: واجب الادا قرض')}
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={debtsOwed || ''}
                    onChange={e => setDebtsOwed(parseFloat(e.target.value) || 0)}
                    className="w-full px-3 py-2 bg-rose-50 border border-rose-300 rounded-xl"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setPaymentForm(prev => ({ ...prev, amount: calculatedZakat }));
                    setShowZakatCalc(false);
                  }}
                  className="py-2 px-4 bg-emerald-800 text-white font-bold rounded-xl"
                >
                  {pickText('Apply', 'लागू करें', 'درج کریں')}
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* STUDENT FEES LOOKUP BAR */}
      {activeTab === 'fees' && (
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-4">
          <div>
            <h3 className={`text-xl font-bold text-slate-900 ${fontClass}`}>
              {pickText('Student Fee Challan Lookup', 'छात्र शुल्क चालान खोज', 'طالب علم فیس چالان تلاش')}
            </h3>
            <p className="text-xs text-slate-500">
              {pickText(
                'Enter your student registration number along with the last 4 digits of your registered guardian phone (or sign in) to inspect unmasked fee particulars.',
                'पूरी शुल्क जानकारी देखने के लिए छात्र पंजीकरण संख्या और अभिभावक फ़ोन के अंतिम 4 अंक दर्ज करें (या लॉगिन करें)।',
                'مکمل فیس تفصیلات دیکھنے کے لیے طالب علم کا رجسٹریشن نمبر اور سرپرست کے فون کے آخری ۴ ہندسے درج کریں (یا لاگ ان کریں)۔'
              )}
            </p>
          </div>

          <form onSubmit={handleFeeSearch} className="flex flex-wrap gap-2 max-w-2xl">
            <input
              type="text"
              value={searchRegNo}
              onChange={e => setSearchRegNo(e.target.value.toUpperCase())}
              placeholder={pickText('Registration No (e.g. JHB-2026-101)', 'पंजीकरण संख्या', 'رجسٹریشن نمبر')}
              className="flex-1 min-w-[200px] px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs sm:text-sm font-mono font-bold"
            />
            <input
              type="text"
              maxLength={4}
              value={phoneLast4}
              onChange={e => setPhoneLast4(e.target.value.replace(/\D/g, '').slice(0, 4))}
              placeholder={pickText('Guardian Phone Last 4 Digits', 'फ़ोन के अंतिम 4 अंक', 'فون کے آخری ۴ ہندسے')}
              className="w-52 px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs sm:text-sm font-mono"
            />
            <button
              type="submit"
              className={`px-5 py-2.5 bg-blue-700 hover:bg-blue-800 text-white font-bold rounded-xl text-xs flex items-center gap-1.5 shadow ${fontClass}`}
            >
              <Search className="w-4 h-4" />
              <span>{t('btn_search')}</span>
            </button>
          </form>
        </div>
      )}

      {/* MAIN PAYMENT AREA: CONFIGURED CHANNEL + SUBMISSION FORM */}
      {isConfigured && activeConfig ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left: Official Configured QR & Bank Card */}
          <div className="lg:col-span-5 space-y-4">
            <QRCodeCard
              value={
                activeConfig.upi_enabled !== false && activeConfig.upi_id?.trim()
                  ? `upi://pay?pa=${encodeURIComponent(activeConfig.upi_id)}&pn=${encodeURIComponent(
                      activeConfig.account_title || 'JAMIA HASSAN BIN SABIT Trust'
                    )}&am=${activeTab === 'fees' && feeAccount?.amount_due ? feeAccount.amount_due : ''}&cu=INR`
                  : ''
              }
              qrImageUrl={activeConfig.upi_enabled !== false ? activeConfig.qr_image_url : undefined}
              title={activeConfig.title}
              titleHi={activeConfig.title_hi}
              titleUr={activeConfig.title_ur}
              subtitle={pickText(
                activeConfig.instructions,
                activeConfig.instructions_hi,
                activeConfig.instructions_ur
              )}
              upiId={activeConfig.upi_enabled !== false ? activeConfig.upi_id : undefined}
              accountTitle={activeConfig.bank_enabled !== false ? activeConfig.account_title : undefined}
              accountNo={activeConfig.bank_enabled !== false ? activeConfig.account_number : undefined}
              bankName={activeConfig.bank_enabled !== false ? activeConfig.bank_name : undefined}
              ifscCode={activeConfig.bank_enabled !== false ? activeConfig.ifsc_or_iban : undefined}
              branchName={activeConfig.bank_enabled !== false ? activeConfig.branch : undefined}
              accountType={activeConfig.bank_enabled !== false ? activeConfig.account_type : undefined}
              amount={activeTab === 'fees' && feeAccount?.amount_due ? feeAccount.amount_due : undefined}
              badgeText={categoryMeta[activeTab].label}
              badgeColor={categoryMeta[activeTab].badge}
            />
          </div>

          {/* Right: Submission Form or Strict Pending Verification Slip */}
          <div className="lg:col-span-7">
            {submittedRecord ? (
              <PendingVerificationSlip
                record={submittedRecord}
                categoryLabel={categoryMeta[activeTab].label}
                onReset={() => setSubmittedRecord(null)}
              />
            ) : activeTab === 'fees' ? (
              feeAccount?.found ? (
                <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                    <div>
                      <h4 className="text-lg font-bold text-slate-900">{feeAccount.student_name}</h4>
                      <p className="text-xs text-slate-500 font-mono">
                        {feeAccount.student_reg} • {feeAccount.course_name} • {feeAccount.month}
                      </p>
                    </div>
                    <span
                      className={`text-xs font-bold px-3 py-1 rounded-md uppercase ${
                        feeAccount.status === 'paid'
                          ? 'bg-emerald-100 text-emerald-800'
                          : feeAccount.status === 'waived'
                          ? 'bg-blue-100 text-blue-800'
                          : 'bg-rose-100 text-rose-800'
                      }`}
                    >
                      {feeAccount.status === 'paid'
                        ? pickText('Paid', 'भुगतान पूर्ण', 'ادائیگی مکمل')
                        : feeAccount.status === 'waived'
                        ? pickText('Waived', 'माफ़', 'معاف شدہ')
                        : feeAccount.status === 'overdue'
                        ? pickText('Overdue', 'अतिदेय', 'واجب الادا (تاخیر)')
                        : pickText('Unpaid', 'अवैतनिक', 'غیر ادا شدہ')}
                    </span>
                  </div>

                  {feeAccount.pii_masked && (
                    <div className="p-3.5 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-950 flex items-start gap-2.5">
                      <ShieldCheck className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                      <span>
                        {pickText(
                          'Privacy Protection Active: Student name and course details are masked. Enter the 4-digit guardian phone suffix above or sign in to view full particulars and proceed with payment.',
                          'गोपनीयता सुरक्षा सक्रिय: छात्र का नाम व विवरण आंशिक रूप से छिपाया गया है। पूर्ण विवरण देखने और शुल्क जमा करने के लिए ऊपर अभिभावक फ़ोन के अंतिम 4 अंक दर्ज करें या लॉगिन करें।',
                          'پرائیویسی تحفظ فعال: طالب علم کا نام اور کورس کی تفصیلات پوشیدہ ہیں۔ مکمل تفصیلات اور ادائیگی کے لیے سرپرست کے فون کے آخری ۴ ہندسے درج کریں یا لاگ ان کریں۔'
                        )}
                      </span>
                    </div>
                  )}

                  {submitError && (
                    <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-900 flex items-center gap-2">
                      <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                      <span>{submitError}</span>
                    </div>
                  )}

                  {feeAccount.requires_verification ? null : feeAccount.status === 'unpaid' || feeAccount.status === 'overdue' ? (
                    <form onSubmit={handleFeeSubmit} className="space-y-4 text-xs sm:text-sm">
                      <div className="p-3.5 bg-blue-50 rounded-xl border border-blue-200 flex justify-between items-center font-bold">
                        <span className={`text-blue-950 ${fontClass}`}>{pickText('Total Fee Due:', 'देय शुल्क:', 'واجب الادا فیس:')}</span>
                        <span className="text-blue-900 text-base tabular-nums">{formatCurrency(feeAccount.amount_due)}</span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className={`block font-semibold text-slate-700 mb-1 ${fontClass}`}>
                            {pickText('Guardian Name *', 'अभिभावक का नाम *', 'سرپرست کا نام *')}
                          </label>
                          <input
                            type="text"
                            required
                            value={feeForm.guardian_name}
                            onChange={e => setFeeForm({ ...feeForm, guardian_name: e.target.value })}
                            className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl"
                          />
                        </div>
                        <div>
                          <label className={`block font-semibold text-slate-700 mb-1 ${fontClass}`}>
                            {pickText('Phone Number *', 'फ़ोन नंबर *', 'رابطہ نمبر *')}
                          </label>
                          <input
                            type="tel"
                            required
                            value={feeForm.phone}
                            onChange={e => setFeeForm({ ...feeForm, phone: e.target.value })}
                            className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl"
                          />
                        </div>
                      </div>

                      <div>
                        <label className={`block font-semibold text-slate-700 mb-1 ${fontClass}`}>
                          {pickText('Transaction ID / UTR Reference *', 'ट्रांज़ैक्शन आईडी / UTR *', 'ٹرانزیکشن آئی ڈی *')}
                        </label>
                        <input
                          type="text"
                          required
                          value={feeForm.transaction_id}
                          onChange={e => setFeeForm({ ...feeForm, transaction_id: e.target.value })}
                          placeholder={pickText('e.g. UTR-FEE-904812', 'उदाहरण: UTR-FEE-904812', 'مثلاً: UTR-FEE-904812')}
                          className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl font-mono"
                        />
                      </div>

                      {/* Optional Proof Screenshot */}
                      <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
                        <label className={`block font-semibold text-slate-700 ${fontClass}`}>
                          {t('upload_proof_label')}
                        </label>
                        <input
                          ref={proofInputRef}
                          type="file"
                          accept=".png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp"
                          onChange={handleProofFileChange}
                          className="hidden"
                        />
                        <div className="flex items-center gap-3">
                          <button
                            type="button"
                            onClick={() => proofInputRef.current?.click()}
                            className="px-3 py-1.5 bg-white border border-slate-300 rounded-lg text-xs font-semibold flex items-center gap-1.5 hover:bg-slate-100"
                          >
                            <Upload className="w-3.5 h-3.5" />
                            <span>
                              {proofUpload.uploading
                                ? pickText('Uploading...', 'अपलोड हो रहा है...', 'اپلوڈ ہو رہا ہے...')
                                : proofUpload.name || pickText('Choose Screenshot', 'स्क्रीनशॉट चुनें', 'اسکرین شاٹ منتخب کریں')}
                            </span>
                          </button>
                          {proofUpload.url && (
                            <span className="text-[11px] text-emerald-700 font-bold">
                              {pickText('Attached', 'संलग्न', 'منسلک')}
                            </span>
                          )}
                        </div>
                      </div>

                      <button
                        type="submit"
                        className={`w-full py-3 bg-blue-700 hover:bg-blue-800 text-white font-bold rounded-xl shadow flex items-center justify-center gap-2 ${fontClass}`}
                      >
                        <Receipt className="w-4 h-4" />
                        <span>
                          {pickText(
                            'Submit Payment for Verification',
                            'सत्यापन हेतु भुगतान जमा करें',
                            'تصدیق کے لیے ادائیگی جمع کروائیں'
                          )}
                        </span>
                      </button>
                    </form>
                  ) : (
                    <div className={`p-4 bg-emerald-50 rounded-2xl border border-emerald-200 text-xs text-emerald-900 ${fontClass}`}>
                      {(() => {
                        const localizedStatus =
                          feeAccount.status === 'paid'
                            ? t('status_paid')
                            : feeAccount.status === 'waived'
                            ? t('status_waived')
                            : feeAccount.status === 'overdue'
                            ? t('status_overdue')
                            : t('status_unpaid');
                        return pickText(
                          `This student's ${feeAccount.month} challan is already ${localizedStatus}.`,
                          `इस छात्र का ${feeAccount.month} का चालान पहले ही "${localizedStatus}" है।`,
                          `اس طالب علم کا ماہ ${feeAccount.month} کا چالان پہلے سے "${localizedStatus}" ہے۔`
                        );
                      })()}
                    </div>
                  )}
                </div>
              ) : (
                <div className={`p-8 bg-slate-100 rounded-3xl text-center text-slate-600 text-xs ${fontClass}`}>
                  {pickText(
                    'Enter a valid registration number and click Search.',
                    'वैध पंजीकरण संख्या दर्ज करें और खोजें पर क्लिक करें।',
                    'طالب علم کا رجسٹریشن نمبر درج کر کے تلاش پر کلک فرمائیں۔'
                  )}
                </div>
              )
            ) : (
              /* Generic Form for Zakat, Imdad, Donations, Educational Support */
              <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-5">
                <div>
                  <h3 className={`text-lg font-bold text-slate-900 ${fontClass}`}>
                    {pickText(
                      `Submit ${categoryMeta[activeTab].label} Reference`,
                      `${categoryMeta[activeTab].label} भुगतान विवरण जमा करें`,
                      `${categoryMeta[activeTab].label} ادائیگی کا اندراج`
                    )}
                  </h3>
                  <p className={`text-xs text-slate-500 ${fontClass}`}>
                    {pickText(
                      'After scanning QR or transferring to the bank account, submit your UTR/Transaction ID for verification.',
                      'QR स्कैन या बैंक ट्रांसफर करने के बाद सत्यापन हेतु अपना UTR / ट्रांज़ैक्शन संदर्भ दर्ज करें।',
                      'کیو آر اسکین یا بینک ٹرانسفر کے بعد تصدیق کے لیے ٹرانزیکشن آئی ڈی درج فرمائیں۔'
                    )}
                  </p>
                </div>

                {submitError && (
                  <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-900 flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                    <span>{submitError}</span>
                  </div>
                )}

                <form onSubmit={handleGenericSubmit} className="space-y-4 text-xs sm:text-sm">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className={`block font-semibold text-slate-700 mb-1 ${fontClass}`}>
                        {pickText('Donor Name', 'दाता का नाम', 'معاون کا نام')}
                      </label>
                      <input
                        type="text"
                        required={activeTab !== 'zakat'}
                        value={paymentForm.name}
                        onChange={e => setPaymentForm({ ...paymentForm, name: e.target.value })}
                        placeholder={
                          activeTab === 'zakat'
                            ? pickText('Optional / Fi Sabilillah', 'वैकल्पिक / फ़ी सबीलिल्लाह', 'اختیاری / فی سبیل اللہ')
                            : pickText('Full Name', 'पूरा नाम', 'پورا نام')
                        }
                        className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl"
                      />
                    </div>

                    <div>
                      <label className={`block font-semibold text-slate-700 mb-1 ${fontClass}`}>
                        {pickText('Phone Number *', 'फ़ोन नंबर *', 'رابطہ نمبر *')}
                      </label>
                      <input
                        type="tel"
                        required
                        value={paymentForm.phone}
                        onChange={e => setPaymentForm({ ...paymentForm, phone: e.target.value })}
                        className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label className={`block font-semibold text-slate-700 mb-1 ${fontClass}`}>
                        {pickText('Amount (₹ / INR) *', 'राशि (₹ / INR) *', 'رقم (₹ / INR) *')}
                      </label>
                      <input
                        type="number"
                        required
                        min={100}
                        value={paymentForm.amount}
                        onChange={e => setPaymentForm({ ...paymentForm, amount: parseInt(e.target.value, 10) || 0 })}
                        className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl font-bold"
                      />
                    </div>

                    <div>
                      <label className={`block font-semibold text-slate-700 mb-1 ${fontClass}`}>
                        {pickText('Method', 'माध्यम', 'طریقہ کار')}
                      </label>
                      <select
                        value={paymentForm.payment_method}
                        onChange={e => setPaymentForm({ ...paymentForm, payment_method: e.target.value as any })}
                        className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl"
                      >
                        <option value="qr_upi">{pickText('QR / UPI', 'QR / UPI', 'کیو آر / یو پی آئی')}</option>
                        <option value="bank_transfer">
                          {pickText('Bank Transfer (NEFT / IBFT)', 'बैंक ट्रांसफर (NEFT / IBFT)', 'بینک ٹرانسفر (NEFT / IBFT)')}
                        </option>
                      </select>
                    </div>

                    <div>
                      <label className={`block font-semibold text-slate-700 mb-1 ${fontClass}`}>
                        {pickText('Transaction ID / UTR *', 'ट्रांज़ैक्शन आईडी / UTR *', 'ٹرانزیکشن آئی ڈی *')}
                      </label>
                      <input
                        type="text"
                        required
                        value={paymentForm.transaction_id}
                        onChange={e => setPaymentForm({ ...paymentForm, transaction_id: e.target.value })}
                        placeholder={pickText('e.g. UTR8923410', 'उदाहरण: UTR8923410', 'مثلاً: UTR8923410')}
                        className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl font-mono"
                      />
                    </div>
                  </div>

                  {/* Proof Screenshot Upload */}
                  <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
                    <label className={`block font-semibold text-slate-700 ${fontClass}`}>
                      {t('upload_proof_label')}
                    </label>
                    <input
                      ref={proofInputRef}
                      type="file"
                      accept=".png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp"
                      onChange={handleProofFileChange}
                      className="hidden"
                    />
                    <div className="flex flex-wrap items-center gap-3">
                      <button
                        type="button"
                        onClick={() => proofInputRef.current?.click()}
                        className="px-3.5 py-2 bg-white border border-slate-300 rounded-xl text-xs font-semibold flex items-center gap-1.5 hover:bg-slate-100"
                      >
                        <Upload className="w-3.5 h-3.5" />
                        <span>
                          {proofUpload.uploading
                            ? pickText('Uploading...', 'अपलोड हो रहा है...', 'اپلوڈ ہو رہا ہے...')
                            : proofUpload.name || pickText('Choose Screenshot', 'स्क्रीनशॉट चुनें', 'اسکرین شاٹ منتخب کریں')}
                        </span>
                      </button>
                      {proofUpload.url && (
                        <img
                          src={proofUpload.url}
                          alt="Proof preview"
                          className="h-12 w-12 object-cover rounded-lg border border-slate-300"
                        />
                      )}
                    </div>
                  </div>

                  <div>
                    <label className={`block font-semibold text-slate-700 mb-1 ${fontClass}`}>
                      {pickText('Allocation Notes (Optional)', 'टिप्पणी (वैकल्पिक)', 'مخصوص مصرف یا دعائیہ کلمات')}
                    </label>
                    <input
                      type="text"
                      value={paymentForm.notes}
                      onChange={e => setPaymentForm({ ...paymentForm, notes: e.target.value })}
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs"
                    />
                  </div>

                  <button
                    type="submit"
                    className={`w-full py-3 bg-emerald-800 hover:bg-emerald-900 text-white font-bold rounded-xl shadow-md transition-colors flex items-center justify-center gap-2 ${fontClass}`}
                  >
                    <Receipt className="w-4 h-4" />
                    <span>
                      {pickText(
                        'Submit Payment for Verification',
                        'सत्यापन हेतु भुगतान जमा करें',
                        'تصدیق کے لیے ادائیگی جمع کروائیں'
                      )}
                    </span>
                  </button>
                </form>
              </div>
            )}
          </div>
        </div>
      ) : (
        <UnconfiguredPaymentNotice categoryName={categoryMeta[activeTab].label} />
      )}

      {/* VERIFIED RECEIPT LOOKUP & STATUS CHECKER */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-5">
        <div className="border-b border-slate-100 pb-3">
          <h3 className={`text-lg font-bold text-slate-900 ${fontClass}`}>
            {pickText(
              'Check Payment Status & Download Verified Official Receipt',
              'भुगतान स्थिति जांचें व सत्यापित आधिकारिक रसीद प्रिंट करें',
              'ادائیگی کی حالت دیکھیں اور مصدقہ باضابطہ رسید حاصل کریں'
            )}
          </h3>
          <p className={`text-xs text-slate-500 ${fontClass}`}>
            {pickText(
              'Enter your Reference No (e.g. REF-ZKT-8821) or UTR/Transaction ID. Official receipts unlock only once verified.',
              'अपना संदर्भ नंबर (जैसे REF-ZKT-8821) या UTR दर्ज करें। आधिकारिक रसीद केवल सत्यापन के बाद प्रिंट होगी।',
              'اپنا حوالہ نمبر یا ٹرانزیکشن آئی ڈی درج کریں۔ باضابطہ رسید صرف تصدیق کے بعد پرنٹ کی جا سکے گی۔'
            )}
          </p>
        </div>

        <form onSubmit={handleReceiptLookup} className="flex flex-wrap gap-2 max-w-lg no-print">
          <input
            type="text"
            value={receiptLookupQuery}
            onChange={e => setReceiptLookupQuery(e.target.value)}
            placeholder="REF-ZKT-8821 / UTR / JHB-2026-101"
            className="flex-1 px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl font-mono text-xs sm:text-sm"
          />
          <button
            type="submit"
            className={`px-5 py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-xl text-xs flex items-center gap-1.5 ${fontClass}`}
          >
            <Search className="w-4 h-4" />
            <span>{t('btn_search')}</span>
          </button>
        </form>

        {receiptLookupSearched && !receiptLookupResult && (
          <div className={`p-4 bg-slate-50 rounded-2xl border border-slate-200 text-xs text-slate-600 ${fontClass}`}>
            {pickText('No matching payment record found.', 'कोई मिलान रिकॉर्ड नहीं मिला।', 'اس حوالے سے کوئی ادائیگی کا ریکارڈ نہیں ملا۔')}
          </div>
        )}

        {receiptLookupResult && (
          <div className="p-6 rounded-2xl border-2 border-slate-200 bg-slate-50/70 space-y-4">
            <div className="border-b border-slate-200 pb-2 text-xs">
              <strong className={`text-emerald-950 block ${fontClass}`}>{t('madrasa_name')}</strong>
              <span className={`text-[11px] text-slate-500 ${fontClass}`}>
                {t('institution_address_value')} • {t('currency_full_name')}
              </span>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
              <div>
                <h4 className="font-bold text-slate-900">{receiptLookupResult.donor_or_student_name}</h4>
                <div className="text-xs font-mono text-slate-500">
                  {receiptLookupResult.reference_number} • UTR: {receiptLookupResult.transaction_id}
                </div>
              </div>
              {receiptLookupResult.status === 'verified' ? (
                <span className="inline-flex items-center gap-1 px-3 py-1 rounded-md bg-emerald-100 text-emerald-900 text-xs font-bold">
                  <CheckCircle className="w-3.5 h-3.5" />
                  <span>{t('status_verified')}</span>
                </span>
              ) : receiptLookupResult.status === 'rejected' ? (
                <span className="inline-flex items-center gap-1 px-3 py-1 rounded-md bg-rose-100 text-rose-900 text-xs font-bold">
                  <XCircle className="w-3.5 h-3.5" />
                  <span>{t('status_rejected')}</span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 px-3 py-1 rounded-md bg-amber-100 text-amber-900 text-xs font-bold">
                  <Clock className="w-3.5 h-3.5" />
                  <span>{t('status_pending_verification')}</span>
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div>
                <span className={`text-slate-500 block ${fontClass}`}>{pickText('Amount:', 'राशि:', 'رقم:')}</span>
                <strong className="text-emerald-800 text-sm tabular-nums">{formatCurrency(receiptLookupResult.amount)}</strong>
              </div>
              <div>
                <span className={`text-slate-500 block ${fontClass}`}>{pickText('Date:', 'तिथि:', 'تاریخ:')}</span>
                <span className="font-mono">{formatDate(receiptLookupResult.date)}</span>
              </div>
              <div>
                <span className={`text-slate-500 block ${fontClass}`}>{pickText('Receipt No:', 'रसीद संख्या:', 'رسید نمبر:')}</span>
                <span className="font-mono font-bold text-emerald-800">{receiptLookupResult.receipt_number || '—'}</span>
              </div>
            </div>

            {receiptLookupResult.status === 'rejected' && receiptLookupResult.rejection_reason && (
              <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-900">
                <strong>{t('rejection_reason_label')}:</strong> {receiptLookupResult.rejection_reason}
              </div>
            )}

            {receiptLookupResult.status === 'verified' && (
              <div className="flex justify-end no-print">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className={`px-4 py-2 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white text-xs font-bold flex items-center gap-1.5 ${fontClass}`}
                >
                  <Printer className="w-4 h-4" />
                  <span>{t('print_receipt')}</span>
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
