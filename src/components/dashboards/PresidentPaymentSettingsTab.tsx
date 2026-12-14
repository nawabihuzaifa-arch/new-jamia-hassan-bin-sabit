import React, { useState, useEffect, useRef } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { useAuth } from '../../context/AuthContext';
import { supabaseDataService, normalizeAccountType } from '../../services/supabaseDataService';
import { QRPaymentConfig, PaymentAuditLog, PaymentCategory } from '../../types';
import { QRCodeCard } from '../common/QRCodeCard';
import { getKolkataCurrentDate } from '../../utils/adScheduleUtils';
import {
  CreditCard,
  Coins,
  HeartHandshake,
  Save,
  RotateCcw,
  ShieldCheck,
  CheckCircle,
  AlertTriangle,
  History,
  Upload,
  Eye,
  Clock,
  Trash2,
  BookOpen,
  Gift,
  Lock,
  Download,
  CloudUpload
} from 'lucide-react';

interface PresidentPaymentSettingsTabProps {
  canEdit?: boolean;
  readOnlyReason?: string;
  onConfigUpdated?: () => void;
}

const CATEGORIES: {
  id: PaymentCategory;
  labelEn: string;
  labelHi: string;
  labelUr: string;
  accent: string;
  ring: string;
  badge: 'amber' | 'emerald' | 'blue' | 'teal' | 'purple';
  icon: React.FC<{ className?: string }>;
}[] = [
  {
    id: 'zakat',
    labelEn: 'Zakat Fund',
    labelHi: 'ज़कात कोष',
    labelUr: 'مخصوص شرعی زکوٰۃ',
    accent: 'bg-emerald-50 border-emerald-400',
    ring: 'ring-emerald-400/50',
    badge: 'emerald',
    icon: Coins
  },
  {
    id: 'imdad',
    labelEn: 'Imdad / Assistance',
    labelHi: 'इमदाद / सहायता',
    labelUr: 'امداد و فلاحی فنڈ',
    accent: 'bg-amber-50 border-amber-400',
    ring: 'ring-amber-400/50',
    badge: 'amber',
    icon: HeartHandshake
  },
  {
    id: 'fees',
    labelEn: 'Student Fees',
    labelHi: 'छात्र शुल्क (फ़ीस)',
    labelUr: 'طلبہ تعلیمی فیس',
    accent: 'bg-blue-50 border-blue-400',
    ring: 'ring-blue-400/50',
    badge: 'blue',
    icon: CreditCard
  },
  {
    id: 'donations',
    labelEn: 'General Donations',
    labelHi: 'सामान्य दान',
    labelUr: 'عام عطیات فنڈ',
    accent: 'bg-teal-50 border-teal-400',
    ring: 'ring-teal-400/50',
    badge: 'teal',
    icon: Gift
  },
  {
    id: 'educational_support',
    labelEn: 'Educational Support',
    labelHi: 'शैक्षिक सहायता',
    labelUr: 'تعلیمی معاونت فنڈ',
    accent: 'bg-purple-50 border-purple-400',
    ring: 'ring-purple-400/50',
    badge: 'purple',
    icon: BookOpen
  }
];

export const PresidentPaymentSettingsTab: React.FC<PresidentPaymentSettingsTabProps> = ({
  canEdit,
  readOnlyReason,
  onConfigUpdated
}) => {
  const { t, pickText, fontClass, direction, formatDate } = useLanguage();
  const { role, profile } = useAuth();

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [configs, setConfigs] = useState<QRPaymentConfig[]>([]);
  const [selectedType, setSelectedType] = useState<PaymentCategory>('zakat');
  const [auditLogs, setAuditLogs] = useState<PaymentAuditLog[]>([]);
  const [saveNotice, setSaveNotice] = useState<string | null>(null);
  const [errorNotice, setErrorNotice] = useState<string | null>(null);
  const [uploadingQr, setUploadingQr] = useState<boolean>(false);
  const [confirmRemoveQr, setConfirmRemoveQr] = useState<boolean>(false);
  const [confirmResetCategory, setConfirmResetCategory] = useState<boolean>(false);
  const [confirmCloudSync, setConfirmCloudSync] = useState<boolean>(false);
  const [syncingCloud, setSyncingCloud] = useState<boolean>(false);

  const [formData, setFormData] = useState<Partial<QRPaymentConfig>>({
    title: '',
    title_hi: '',
    title_ur: '',
    upi_id: '',
    account_title: '',
    account_number: '',
    bank_name: '',
    branch: '',
    ifsc_or_iban: '',
    account_type: 'trust',
    qr_image_url: '',
    instructions: '',
    instructions_hi: '',
    instructions_ur: '',
    is_active: true,
    bank_enabled: true,
    upi_enabled: true,
    is_configured: false,
    provider_status: 'Awaiting President Setup'
  });

  const effectiveCanEdit = canEdit !== undefined ? canEdit : role === 'president';
  const actorContext = {
    actorUserId: profile?.id,
    actorIsActive: profile?.is_active
  };

  const loadData = async (typeToSelect = selectedType) => {
    const data = await supabaseDataService.getQRPaymentConfigs();
    setConfigs(data);
    const logs = await supabaseDataService.getPaymentAuditLogs();
    setAuditLogs(logs);

    const current = data.find(c => c.type === typeToSelect);
    if (current) {
      setFormData({ ...current, account_type: normalizeAccountType(current.account_type) });
    }
  };

  useEffect(() => {
    loadData(selectedType);
  }, [selectedType]);

  const handleTypeChange = (type: PaymentCategory) => {
    setSelectedType(type);
    setConfirmRemoveQr(false);
    setConfirmResetCategory(false);
    setSaveNotice(null);
    setErrorNotice(null);
    const match = configs.find(c => c.type === type);
    if (match) {
      setFormData({ ...match, account_type: normalizeAccountType(match.account_type) });
    }
  };

  const handleQrFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorNotice(null);
    setSaveNotice(null);

    if (!effectiveCanEdit) {
      setErrorNotice(
        readOnlyReason ||
          pickText(
            'Access Denied: Only authorized President/permitted Accountant may upload QR images.',
            'पहुँच अस्वीकृत: केवल अधिकृत अध्यक्ष या अनुमत लेखापाल ही QR छवि अपलोड कर सकते हैं।',
            'رسائی مسترد: صرف مجاز صدرِ محترم یا اجازت یافتہ محاسب ہی کیو آر تصویر اپ لوڈ کر سکتے ہیں۔'
          )
      );
      return;
    }

    setUploadingQr(true);
    const res = await supabaseDataService.uploadPaymentQRImage(
      selectedType,
      file,
      role || '',
      actorContext
    );
    setUploadingQr(false);
    if (fileInputRef.current) fileInputRef.current.value = '';

    if (!res.success || !res.file_url) {
      setErrorNotice(res.error || pickText('QR upload failed.', 'QR अपलोड विफल रहा।', 'کیو آر اپ لوڈ ناکام رہا۔'));
      return;
    }

    setFormData(prev => ({
      ...prev,
      qr_image_url: res.file_url,
      qr_storage_path: res.storage_path,
      qr_storage_type: res.storage_type === 'cloud' ? 'cloud' : 'local_preview'
    }));
    setSaveNotice(
      res.storage_type === 'cloud'
        ? pickText(
            `QR image "${res.file_name}" uploaded to cloud storage. Click Save & Publish to activate.`,
            `QR छवि "${res.file_name}" क्लाउड स्टोरेज में अपलोड हुई। सक्रिय करने के लिए सहेजें।`,
            `کیو آر تصویر "${res.file_name}" کلاؤڈ اسٹوریج میں اپ لوڈ ہوگئی۔ فعال کرنے کے لیے محفوظ کریں۔`
          )
        : pickText(
            `QR image "${res.file_name}" ready (browser preview). Click Save & Publish to apply.`,
            `QR छवि "${res.file_name}" तैयार है (प्रीव्यू)। लागू करने के लिए सहेजें।`,
            `کیو آر تصویر "${res.file_name}" تیار ہے۔ لاگو کرنے کے لیے محفوظ کریں۔`
          )
    );
  };

  const handleConfirmRemoveQr = () => {
    setFormData(prev => ({
      ...prev,
      qr_image_url: '',
      qr_storage_path: undefined,
      qr_storage_type: prev.upi_id?.trim() ? 'auto_upi' : undefined
    }));
    setConfirmRemoveQr(false);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaveNotice(null);
    setErrorNotice(null);

    if (!effectiveCanEdit) {
      setErrorNotice(
        readOnlyReason ||
          pickText(
            'Access Denied: Only the President or a President-permitted Accountant may modify payment settings.',
            'पहुँच अस्वीकृत: केवल अध्यक्ष या अध्यक्ष-द्वारा-अनुमत लेखापाल भुगतान सेटिंग्स बदल सकते हैं।',
            'رسائی مسترد: صرف صدرِ محترم یا صدر کے مجاز محاسب ادائیگی کی ترتیبات تبدیل کر سکتے ہیں۔'
          )
      );
      return;
    }

    const hasChannel = Boolean(
      formData.upi_id?.trim() || formData.account_number?.trim() || formData.qr_image_url?.trim()
    );
    if (!hasChannel) {
      setErrorNotice(
        pickText(
          'Please provide at least one verified channel: Custom QR image, UPI ID, or Bank Account Number.',
          'कृपया कम से कम एक माध्यम दर्ज करें: कस्टम QR छवि, UPI आईडी, या बैंक खाता संख्या।',
          'براہ کرم کم از کم ایک مصدقہ ذریعہ درج کریں: کسٹم کیو آر، یو پی آئی آئی ڈی، یا بینک اکاؤنٹ نمبر۔'
        )
      );
      return;
    }

    const activeCat = CATEGORIES.find(c => c.id === selectedType) || CATEGORIES[0];
    const activeCatLabel = pickText(activeCat.labelEn, activeCat.labelHi, activeCat.labelUr);

    const res = await supabaseDataService.updatePresidentPaymentConfig(
      selectedType,
      {
        ...formData,
        account_type: normalizeAccountType(formData.account_type),
        is_configured: true,
        is_active: formData.is_active ?? true,
        provider_status: 'Verified by Presidential Office'
      },
      role || '',
      profile?.full_name || 'President',
      actorContext
    );

    if (res.success) {
      setSaveNotice(
        pickText(
          `Official payment details for "${activeCatLabel}" saved and published.`,
          `"${activeCatLabel}" के आधिकारिक भुगतान विवरण सफलतापूर्वक सहेजे व प्रकाशित किए गए।`,
          `شعبۂ "${activeCatLabel}" کے سرکاری کوائف و کیو آر کامیابی سے محفوظ و شائع کر دیے گئے۔`
        )
      );
      await loadData(selectedType);
      onConfigUpdated?.();
      setTimeout(() => setSaveNotice(null), 5000);
    } else {
      setErrorNotice(res.error || t('msg_error'));
    }
  };

  const handleResetToUnconfigured = async () => {
    setErrorNotice(null);
    setSaveNotice(null);
    const res = await supabaseDataService.updatePresidentPaymentConfig(
      selectedType,
      {
        is_configured: false,
        is_active: false,
        upi_id: '',
        account_number: '',
        account_title: '',
        bank_name: '',
        branch: '',
        ifsc_or_iban: '',
        qr_image_url: '',
        qr_storage_path: undefined,
        qr_storage_type: undefined,
        provider_status: 'Awaiting President Setup',
        instructions: 'Payment details will be configured by the President.',
        instructions_hi: 'भुगतान विवरण अध्यक्ष महोदय द्वारा व्यवस्थित किए जाएंगे।',
        instructions_ur: 'ادائیگی کی تفصیلات صدرِ محترم کی جانب سے ترتیب دی جائیں گی۔'
      },
      role || '',
      profile?.full_name || 'President',
      actorContext
    );

    setConfirmResetCategory(false);
    if (res.success) {
      setSaveNotice(
        pickText(
          'Fund payment channel reset to unconfigured state.',
          'भुगतान माध्यम को पुनः अन-कॉन्फ़िगर स्थिति में रीसेट किया गया।',
          'اس فنڈ کی حالت کامیابی سے غیر فعال پر سیٹ کر دی گئی۔'
        )
      );
      await loadData(selectedType);
      onConfigUpdated?.();
      setTimeout(() => setSaveNotice(null), 5000);
    } else {
      setErrorNotice(res.error || t('msg_error'));
    }
  };

  const handleExportBackup = () => {
    try {
      const backup = supabaseDataService.exportLocalFinanceBackup();
      const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `jhb-finance-backup-${getKolkataCurrentDate()}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      setSaveNotice(
        pickText(
          'Local finance backup JSON downloaded. No existing records were altered.',
          'स्थानीय वित्त बैकअप JSON डाउनलोड हो गया। कोई रिकॉर्ड बदला नहीं गया।',
          'مقامی مالیاتی بیک اپ JSON ڈاؤن لوڈ ہوگیا۔ کوئی موجودہ ریکارڈ تبدیل نہیں کیا گیا۔'
        )
      );
    } catch (err: any) {
      setErrorNotice(err?.message || t('msg_error'));
    }
  };

  const handleConfirmCloudSync = async () => {
    setConfirmCloudSync(false);
    setErrorNotice(null);
    setSaveNotice(null);
    setSyncingCloud(true);
    const res = await supabaseDataService.migrateLocalFinanceToSupabase(role || '', actorContext);
    setSyncingCloud(false);

    if (res.success) {
      const insertedCount = Object.values(res.migrated).reduce((acc, n) => acc + n, 0);
      setSaveNotice(
        pickText(
          `Cloud migration completed: ${insertedCount} records synced, ${res.skipped_duplicates} existing records preserved.`,
          `क्लाउड सिंक पूर्ण: ${insertedCount} रिकॉर्ड सिंक हुए, ${res.skipped_duplicates} मौजूदा रिकॉर्ड सुरक्षित रहे।`,
          `کلاؤڈ ہم آہنگی مکمل: ${insertedCount} نئے ریکارڈز منتقل ہوئے، ${res.skipped_duplicates} موجودہ ریکارڈز محفوظ رہے۔`
        )
      );
      await loadData(selectedType);
      onConfigUpdated?.();
    } else {
      setErrorNotice(res.error || t('msg_error'));
    }
  };

  const activeCategoryMeta = CATEGORIES.find(c => c.id === selectedType) || CATEGORIES[0];
  const isCurrentConfigured = Boolean(
    formData.is_configured &&
      formData.is_active &&
      (formData.upi_id?.trim() || formData.account_number?.trim() || formData.qr_image_url?.trim())
  );

  return (
    <div dir={direction} className="space-y-6 animate-in fade-in duration-300">
      {/* Header Card */}
      <div className="p-6 bg-gradient-to-r from-emerald-950 via-slate-900 to-amber-950 text-white rounded-3xl border-b-4 border-amber-400 shadow-lg space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-2">
            <div className={`flex items-center gap-2 text-amber-300 text-xs font-semibold ${fontClass}`}>
              <ShieldCheck className="w-4 h-4 text-amber-400 shrink-0" />
              <span>{t('pay_settings_title')}</span>
            </div>
            <h2 className={`text-xl sm:text-2xl font-bold text-white ${fontClass}`}>
              {t('pay_settings_title')}
            </h2>
            <p className={`text-xs sm:text-sm text-slate-300 leading-relaxed max-w-3xl ${fontClass}`}>
              {t('pay_settings_subtitle')}
            </p>
            <div className={`inline-flex flex-wrap items-center gap-2 px-3 py-1 rounded-lg bg-emerald-900/70 border border-emerald-700/70 text-[11px] font-semibold text-emerald-100 ${fontClass}`}>
              <span>{t('currency_name_label')}:</span>
              <strong className="text-amber-300">{t('currency_full_name')}</strong>
              <span className="text-slate-400">•</span>
              <span>UPI: cu=INR (₹)</span>
            </div>
          </div>

          {role === 'president' && (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleExportBackup}
                className={`px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors ${fontClass}`}
              >
                <Download className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                <span>{pickText('Export Backup (JSON)', 'बैकअप डाउनलोड (JSON)', 'بیک اپ ڈاؤن لوڈ (JSON)')}</span>
              </button>
              <button
                type="button"
                disabled={syncingCloud}
                onClick={() => setConfirmCloudSync(true)}
                className={`px-3.5 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-bold flex items-center gap-1.5 transition-colors disabled:opacity-60 ${fontClass}`}
              >
                <CloudUpload className="w-3.5 h-3.5 shrink-0" />
                <span>
                  {syncingCloud
                    ? pickText('Syncing...', 'सिंक हो रहा है...', 'منتقل ہو رہا ہے...')
                    : pickText('Sync Local to Cloud', 'स्थानीय डेटा क्लाउड पर सिंक करें', 'مقامی ریکارڈ کلاؤڈ پر محفوظ کریں')}
                </span>
              </button>
            </div>
          )}
        </div>

        {confirmCloudSync && (
          <div className={`p-3.5 bg-slate-900/90 border border-amber-400/50 rounded-2xl flex flex-wrap items-center justify-between gap-3 text-xs text-slate-100 ${fontClass}`}>
            <span>
              {pickText(
                'Safely copy local finance, QR, invoice, and payment records to Supabase without overwriting existing cloud data or deleting browser records?',
                'क्या मौजूदा क्लाउड डेटा या ब्राउज़र रिकॉर्ड को हटाए बिना स्थानीय वित्त, QR, चालान और भुगतान रिकॉर्ड Supabase में कॉपी करें?',
                'کیا آپ موجودہ کلاؤڈ یا براؤزر ریکارڈ کو حذف کیے بغیر مقامی مالیاتی، کیو آر، فیس اور ادائیگی کے ریکارڈ Supabase میں محفوظ کرنا چاہتے ہیں؟'
              )}
            </span>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setConfirmCloudSync(false)}
                className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold"
              >
                {t('btn_cancel')}
              </button>
              <button
                type="button"
                onClick={handleConfirmCloudSync}
                className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold"
              >
                {t('btn_confirm')}
              </button>
            </div>
          </div>
        )}
      </div>

      {!effectiveCanEdit && (
        <div className={`p-4 bg-amber-50 border border-amber-300 rounded-2xl text-xs sm:text-sm text-amber-950 flex items-center gap-3 ${fontClass}`}>
          <Lock className="w-5 h-5 text-amber-700 shrink-0" />
          <span>
            {readOnlyReason ||
              pickText(
                'Read-only view: Only the President or an Accountant explicitly granted permission by the President can modify payment settings.',
                'केवल पठनीय दृश्य: भुगतान सेटिंग्स में बदलाव केवल अध्यक्ष या अध्यक्ष द्वारा अनुमत लेखापाल ही कर सकते हैं।',
                'صرف مطالعہ: ادائیگی کی ترتیبات میں تبدیلی صرف صدرِ محترم یا صدر کی جانب سے مجاز محاسب ہی کر سکتے ہیں۔'
              )}
          </span>
        </div>
      )}

      {/* 5 Category Tabs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        {CATEGORIES.map(cat => {
          const Icon = cat.icon;
          const match = configs.find(c => c.type === cat.id);
          const isActive = match?.is_configured && match?.is_active;
          const isSelected = selectedType === cat.id;

          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => handleTypeChange(cat.id)}
              className={`p-3.5 rounded-2xl border text-start flex flex-col justify-between gap-2 transition-all ${
                isSelected
                  ? `${cat.accent} shadow-md ring-2 ${cat.ring}`
                  : 'bg-white border-slate-200 hover:bg-slate-50'
              }`}
            >
              <div className="flex items-center justify-between gap-2 w-full">
                <Icon className="w-4 h-4 text-slate-700 shrink-0" />
                <span
                  className={`text-[10px] px-2 py-0.5 rounded font-bold uppercase ${
                    isActive ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                  }`}
                >
                  {isActive
                    ? pickText('Active', 'सक्रिय', 'فعال')
                    : pickText('Unconfigured', 'असेट', 'غیر ترتیب')}
                </span>
              </div>
              <div className={`font-bold text-xs text-slate-900 ${fontClass} leading-snug`}>
                {pickText(cat.labelEn, cat.labelHi, cat.labelUr)}
              </div>
            </button>
          );
        })}
      </div>

      {/* Notices */}
      {saveNotice && (
        <div className={`p-4 bg-emerald-50 border border-emerald-300 rounded-2xl text-xs sm:text-sm text-emerald-900 flex items-center gap-2.5 shadow-sm ${fontClass}`}>
          <CheckCircle className="w-5 h-5 text-emerald-600 shrink-0" />
          <span>{saveNotice}</span>
        </div>
      )}
      {errorNotice && (
        <div className={`p-4 bg-rose-50 border border-rose-300 rounded-2xl text-xs sm:text-sm text-rose-900 flex items-center gap-2.5 shadow-sm ${fontClass}`}>
          <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0" />
          <span>{errorNotice}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Configuration Form */}
        <div className="lg:col-span-7 bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div className="space-y-1">
              <h3 className={`text-lg font-bold text-slate-900 ${fontClass}`}>
                {pickText(activeCategoryMeta.labelEn, activeCategoryMeta.labelHi, activeCategoryMeta.labelUr)}
              </h3>
              <p className={`text-xs text-slate-500 ${fontClass}`}>
                <span>{pickText(activeCategoryMeta.labelEn, activeCategoryMeta.labelHi, activeCategoryMeta.labelUr)}</span> •{' '}
                <span className={formData.is_configured ? 'text-emerald-700 font-bold' : 'text-amber-700 font-bold'}>
                  {formData.is_configured
                    ? pickText('CONFIGURED', 'कॉन्फ़िगर किया गया', 'مکمل ترتیب شدہ')
                    : pickText('UNCONFIGURED', 'कॉन्फ़िगर नहीं', 'غیر ترتیب شدہ')}
                </span>
              </p>
            </div>

            <label className={`text-xs font-semibold text-slate-700 flex items-center gap-2 cursor-pointer bg-slate-50 px-3 py-1.5 rounded-xl border border-slate-200 ${fontClass}`}>
              <input
                type="checkbox"
                disabled={!effectiveCanEdit}
                checked={formData.is_active ?? true}
                onChange={e => setFormData({ ...formData, is_active: e.target.checked })}
                className="w-4 h-4 text-emerald-600 rounded"
              />
              <span>{t('enable_category_toggle')}</span>
            </label>
          </div>

          <form onSubmit={handleSave} className="space-y-4 text-xs">
            {/* Trilingual Titles */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className={`block font-semibold text-slate-700 mb-1 ${fontClass}`}>
                  {pickText('Display Title (English) *', 'शीर्षक (English) *', 'عنوان (انگریزی) *')}
                </label>
                <input
                  type="text"
                  required
                  disabled={!effectiveCanEdit}
                  value={formData.title || ''}
                  onChange={e => setFormData({ ...formData, title: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl disabled:opacity-60"
                />
              </div>
              <div>
                <label className={`block font-semibold text-slate-700 mb-1 ${fontClass}`}>
                  {pickText('Display Title (Hindi)', 'शीर्षक (हिंदी)', 'عنوان (ہندی)')}
                </label>
                <input
                  type="text"
                  disabled={!effectiveCanEdit}
                  value={formData.title_hi || ''}
                  onChange={e => setFormData({ ...formData, title_hi: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-hindi disabled:opacity-60"
                />
              </div>
              <div>
                <label className={`block font-semibold text-slate-700 mb-1 ${fontClass}`}>
                  {pickText('Display Title (Urdu) *', 'शीर्षक (उर्दू) *', 'عنوان (اردو) *')}
                </label>
                <input
                  type="text"
                  required
                  disabled={!effectiveCanEdit}
                  value={formData.title_ur || ''}
                  onChange={e => setFormData({ ...formData, title_ur: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-urdu disabled:opacity-60"
                />
              </div>
            </div>

            {/* Custom QR Image Upload */}
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className={`font-bold text-slate-800 block ${fontClass}`}>
                    {t('qr_upload_btn')}
                  </span>
                  <span className={`text-[11px] text-slate-500 ${fontClass}`}>
                    {pickText(
                      'Optional custom bank/UPI QR image (PNG, JPG, WEBP up to 5 MB). Stored in payment-qr-codes bucket.',
                      'वैकल्पिक कस्टम QR छवि (PNG, JPG, WEBP अधिकतम 5 MB)।',
                      'اختیاری کسٹم کیو آر تصویر (PNG, JPG, WEBP زیادہ سے زیادہ 5 MB)۔'
                    )}
                  </span>
                </div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp"
                  onChange={handleQrFileSelected}
                  className="hidden"
                />
                {effectiveCanEdit && (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={uploadingQr}
                      onClick={() => fileInputRef.current?.click()}
                      className={`px-3.5 py-2 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white font-bold text-xs flex items-center gap-1.5 shadow-sm transition-colors disabled:opacity-60 ${fontClass}`}
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>
                        {uploadingQr
                          ? pickText('Uploading...', 'अपलोड हो रहा है...', 'اپ لوڈ ہو رہا ہے...')
                          : formData.qr_image_url
                          ? t('qr_replace_btn')
                          : t('qr_upload_btn')}
                      </span>
                    </button>

                    {formData.qr_image_url && !confirmRemoveQr && (
                      <button
                        type="button"
                        onClick={() => setConfirmRemoveQr(true)}
                        className={`px-3 py-2 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-800 font-semibold text-xs flex items-center gap-1 ${fontClass}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>{t('qr_remove_btn')}</span>
                      </button>
                    )}
                  </div>
                )}
              </div>

              {confirmRemoveQr && (
                <div className={`p-3 bg-rose-50 border border-rose-200 rounded-xl flex flex-wrap items-center justify-between gap-2 text-xs text-rose-900 ${fontClass}`}>
                  <span>
                    {pickText(
                      'Remove the uploaded custom QR image from this category?',
                      'क्या इस श्रेणी से अपलोड की गई QR छवि हटाएँ?',
                      'کیا آپ اس شعبے سے اپ لوڈ شدہ کیو آر تصویر ہٹانا چاہتے ہیں؟'
                    )}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setConfirmRemoveQr(false)}
                      className="px-3 py-1 bg-white border border-slate-300 rounded-lg font-semibold text-slate-700"
                    >
                      {t('btn_cancel')}
                    </button>
                    <button
                      type="button"
                      onClick={handleConfirmRemoveQr}
                      className="px-3 py-1 bg-rose-700 hover:bg-rose-800 text-white rounded-lg font-bold"
                    >
                      {t('btn_confirm')}
                    </button>
                  </div>
                </div>
              )}

              <div>
                <label className={`block font-semibold text-slate-600 mb-1 ${fontClass}`}>
                  {pickText('Or Direct QR Image URL', 'या सीधा QR छवि URL', 'یا براہِ راست کیو آر تصویر لنک')}
                </label>
                <input
                  type="text"
                  disabled={!effectiveCanEdit}
                  value={formData.qr_image_url || ''}
                  onChange={e => setFormData({ ...formData, qr_image_url: e.target.value })}
                  placeholder={pickText(
                    'https://... (leave empty for auto-generated UPI QR)',
                    'https://... (स्वचालित UPI QR के लिए खाली छोड़ें)',
                    'https://... (خودکار کیو آر کے لیے خالی چھوڑ دیں)'
                  )}
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl font-mono text-xs disabled:opacity-60"
                />
              </div>
            </div>

            {/* UPI & Channel Toggles */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className={`block font-semibold text-slate-700 mb-1 ${fontClass}`}>
                  {t('upi_id_label')}
                </label>
                <input
                  type="text"
                  disabled={!effectiveCanEdit}
                  value={formData.upi_id || ''}
                  onChange={e => setFormData({ ...formData, upi_id: e.target.value })}
                  placeholder="jamia.trust@bank"
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl font-mono disabled:opacity-60"
                />
              </div>

              <div className="flex items-end gap-4 pb-2">
                <label className={`flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer ${fontClass}`}>
                  <input
                    type="checkbox"
                    disabled={!effectiveCanEdit}
                    checked={formData.upi_enabled ?? true}
                    onChange={e => setFormData({ ...formData, upi_enabled: e.target.checked })}
                    className="rounded text-emerald-700"
                  />
                  <span>{pickText('Show UPI / QR', 'UPI / QR दिखाएँ', 'UPI / QR دکھائیں')}</span>
                </label>
                <label className={`flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer ${fontClass}`}>
                  <input
                    type="checkbox"
                    disabled={!effectiveCanEdit}
                    checked={formData.bank_enabled ?? true}
                    onChange={e => setFormData({ ...formData, bank_enabled: e.target.checked })}
                    className="rounded text-emerald-700"
                  />
                  <span>{pickText('Show Bank Details', 'बैंक विवरण दिखाएँ', 'بینک تفصیلات دکھائیں')}</span>
                </label>
              </div>
            </div>

            {/* Bank Details */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className={`block font-semibold text-slate-700 mb-1 ${fontClass}`}>
                  {t('bank_account_holder')}
                </label>
                <input
                  type="text"
                  disabled={!effectiveCanEdit}
                  value={formData.account_title || ''}
                  onChange={e => setFormData({ ...formData, account_title: e.target.value })}
                  placeholder="JAMIA HASSAN BIN SABIT TRUST"
                  className="w-full px-3.5 py-2 bg-slate-50 border border-slate-300 rounded-xl font-semibold disabled:opacity-60"
                />
              </div>
              <div>
                <label className={`block font-semibold text-slate-700 mb-1 ${fontClass}`}>
                  {t('bank_name_label')}
                </label>
                <input
                  type="text"
                  disabled={!effectiveCanEdit}
                  value={formData.bank_name || ''}
                  onChange={e => setFormData({ ...formData, bank_name: e.target.value })}
                  className="w-full px-3.5 py-2 bg-slate-50 border border-slate-300 rounded-xl disabled:opacity-60"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className={`block font-semibold text-slate-700 mb-1 ${fontClass}`}>
                  {t('bank_account_no')}
                </label>
                <input
                  type="text"
                  disabled={!effectiveCanEdit}
                  value={formData.account_number || ''}
                  onChange={e => setFormData({ ...formData, account_number: e.target.value })}
                  className="w-full px-3.5 py-2 bg-slate-50 border border-slate-300 rounded-xl font-mono disabled:opacity-60"
                />
              </div>
              <div>
                <label className={`block font-semibold text-slate-700 mb-1 ${fontClass}`}>
                  {t('bank_ifsc_label')}
                </label>
                <input
                  type="text"
                  disabled={!effectiveCanEdit}
                  value={formData.ifsc_or_iban || ''}
                  onChange={e => setFormData({ ...formData, ifsc_or_iban: e.target.value })}
                  className="w-full px-3.5 py-2 bg-slate-50 border border-slate-300 rounded-xl font-mono disabled:opacity-60"
                />
              </div>
              <div>
                <label className={`block font-semibold text-slate-700 mb-1 ${fontClass}`}>
                  {t('bank_branch_label')}
                </label>
                <input
                  type="text"
                  disabled={!effectiveCanEdit}
                  value={formData.branch || ''}
                  onChange={e => setFormData({ ...formData, branch: e.target.value })}
                  className="w-full px-3.5 py-2 bg-slate-50 border border-slate-300 rounded-xl disabled:opacity-60"
                />
              </div>
            </div>

            <div>
              <label className={`block font-semibold text-slate-700 mb-1 ${fontClass}`}>
                {t('bank_account_type')}
              </label>
              <select
                disabled={!effectiveCanEdit}
                value={normalizeAccountType(formData.account_type)}
                onChange={e => setFormData({ ...formData, account_type: normalizeAccountType(e.target.value) })}
                className={`w-full sm:w-64 px-3.5 py-2 bg-slate-50 border border-slate-300 rounded-xl disabled:opacity-60 ${fontClass}`}
              >
                <option value="trust">{t('acct_type_trust')}</option>
                <option value="zakat_dedicated">{t('acct_type_zakat_dedicated')}</option>
                <option value="current">{t('acct_type_current')}</option>
                <option value="savings">{t('acct_type_savings')}</option>
                <option value="waqf">{t('acct_type_waqf')}</option>
              </select>
            </div>

            {/* Trilingual Instructions */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className={`block font-semibold text-slate-700 mb-1 ${fontClass}`}>
                  {pickText('Instructions (English)', 'निर्देश (English)', 'ہدایات (انگریزی)')}
                </label>
                <textarea
                  rows={2}
                  disabled={!effectiveCanEdit}
                  value={formData.instructions || ''}
                  onChange={e => setFormData({ ...formData, instructions: e.target.value })}
                  className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs disabled:opacity-60"
                />
              </div>
              <div>
                <label className={`block font-semibold text-slate-700 mb-1 ${fontClass}`}>
                  {pickText('Instructions (Hindi)', 'निर्देश (हिंदी)', 'ہدایات (ہندی)')}
                </label>
                <textarea
                  rows={2}
                  disabled={!effectiveCanEdit}
                  value={formData.instructions_hi || ''}
                  onChange={e => setFormData({ ...formData, instructions_hi: e.target.value })}
                  className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl font-hindi text-xs disabled:opacity-60"
                />
              </div>
              <div>
                <label className={`block font-semibold text-slate-700 mb-1 ${fontClass}`}>
                  {pickText('Instructions (Urdu)', 'निर्देश (उर्दू)', 'ہدایات (اردو)')}
                </label>
                <textarea
                  rows={2}
                  disabled={!effectiveCanEdit}
                  value={formData.instructions_ur || ''}
                  onChange={e => setFormData({ ...formData, instructions_ur: e.target.value })}
                  className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl font-urdu text-xs disabled:opacity-60"
                />
              </div>
            </div>

            {/* Reset Inline Confirm + Save */}
            {effectiveCanEdit && (
              <div className="pt-4 border-t border-slate-100 space-y-3">
                {confirmResetCategory && (
                  <div className={`p-3.5 bg-rose-50 border border-rose-200 rounded-xl flex flex-wrap items-center justify-between gap-2 text-xs text-rose-950 ${fontClass}`}>
                    <span>
                      {pickText(
                        'Reset this fund to unconfigured state? Visitors will see the awaiting-setup notice.',
                        'क्या इस कोष को पुनः अन-कॉन्फ़िगर स्थिति पर रीसेट करें? आगंतुकों को प्रतीक्षा संदेश दिखेगा।',
                        'کیا آپ واقعی اس فنڈ کے کوائف کو غیر فعال حالت میں لانا چاہتے ہیں؟'
                      )}
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setConfirmResetCategory(false)}
                        className="px-3 py-1.5 bg-white border border-slate-300 rounded-lg font-semibold text-slate-700"
                      >
                        {t('btn_cancel')}
                      </button>
                      <button
                        type="button"
                        onClick={handleResetToUnconfigured}
                        className="px-3.5 py-1.5 bg-rose-700 hover:bg-rose-800 text-white rounded-lg font-bold"
                      >
                        {t('btn_confirm')}
                      </button>
                    </div>
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => setConfirmResetCategory(true)}
                    className={`px-4 py-2.5 rounded-xl border border-rose-200 text-rose-700 hover:bg-rose-50 text-xs font-semibold flex items-center gap-1.5 transition-colors ${fontClass}`}
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>{pickText('Reset to Unconfigured', 'अन-कॉन्फ़िगर पर रीसेट करें', 'کوائف غیر فعال کریں')}</span>
                  </button>

                  <button
                    type="submit"
                    className={`px-6 py-2.5 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white text-xs font-bold flex items-center gap-2 shadow-lg transition-transform active:scale-95 ${fontClass}`}
                  >
                    <Save className="w-4 h-4 text-gold-300" />
                    <span>{pickText('Save & Publish Settings', 'सेटिंग्स सहेजें व प्रकाशित करें', 'کوائف محفوظ و شائع فرمائیں')}</span>
                  </button>
                </div>
              </div>
            )}
          </form>
        </div>

        {/* Right Column: Live Preview & Audit Trail */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className={`flex items-center gap-2 text-xs font-bold text-slate-800 ${fontClass}`}>
                <Eye className="w-4 h-4 text-emerald-700" />
                <span>{pickText('Public Live Preview', 'सार्वजनिक लाइव प्रीव्यू', 'پبلک لائیو معائنہ')}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-50 text-emerald-900 border border-emerald-200">
                  {t('currency_full_name')}
                </span>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-bold">
                  {isCurrentConfigured
                    ? pickText('Published', 'प्रकाशित', 'شائع شدہ')
                    : pickText('Empty State', 'खाली स्थिति', 'خالی حالت')}
                </span>
              </div>
            </div>

            {isCurrentConfigured ? (
              <QRCodeCard
                value={
                  formData.upi_enabled !== false && formData.upi_id?.trim()
                    ? `upi://pay?pa=${encodeURIComponent(formData.upi_id)}&pn=${encodeURIComponent(formData.account_title || 'JAMIA HASSAN BIN SABIT Trust')}&cu=INR`
                    : ''
                }
                qrImageUrl={formData.upi_enabled !== false ? formData.qr_image_url : undefined}
                title={formData.title || 'Official Account'}
                titleHi={formData.title_hi}
                titleUr={formData.title_ur || 'سرکاری کھاتہ'}
                subtitle={pickText('President Verified Destination', 'अध्यक्ष द्वारा सत्यापित खाता', 'صدرِ محترم کا تصدیق شدہ کھاتہ')}
                upiId={formData.upi_enabled !== false ? formData.upi_id : undefined}
                accountTitle={formData.bank_enabled !== false ? formData.account_title : undefined}
                accountNo={formData.bank_enabled !== false ? formData.account_number : undefined}
                bankName={formData.bank_enabled !== false ? formData.bank_name : undefined}
                ifscCode={formData.bank_enabled !== false ? formData.ifsc_or_iban : undefined}
                branchName={formData.bank_enabled !== false ? formData.branch : undefined}
                accountType={formData.bank_enabled !== false ? formData.account_type : undefined}
                badgeText={pickText('VERIFIED CHANNEL', 'सत्यापित माध्यम', 'مصدقہ چینل')}
                badgeColor={activeCategoryMeta.badge}
              />
            ) : (
              <div className={`p-8 bg-amber-50 rounded-2xl border border-amber-200 text-center space-y-3 ${fontClass}`}>
                <Clock className="w-8 h-8 text-amber-600 mx-auto" />
                <strong className="block text-slate-900">{t('unconfigured_title')}</strong>
                <p className="text-xs text-amber-900 leading-relaxed">{t('unconfigured_desc')}</p>
              </div>
            )}
          </div>

          {/* Change History & Audit Trail */}
          <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className={`flex items-center gap-2 text-xs font-bold text-slate-800 ${fontClass}`}>
                <History className="w-4 h-4 text-slate-600" />
                <span>{pickText('Audit Change Log', 'परिवर्तन ऑडिट लॉग', 'مالیاتی آڈٹ ریکارڈ')}</span>
              </div>
              <span className="text-[10px] text-slate-500 font-mono tabular-nums">{auditLogs.length}</span>
            </div>

            <div className="space-y-2.5 max-h-72 overflow-y-auto pe-1 text-xs">
              {auditLogs.map(log => {
                const catMeta = CATEGORIES.find(c => c.id === log.payment_type);
                const catLabel = catMeta
                  ? pickText(catMeta.labelEn, catMeta.labelHi, catMeta.labelUr)
                  : log.payment_type;
                return (
                  <div key={log.id} className="p-3 bg-slate-50 rounded-xl border border-slate-100 space-y-1">
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <span className={`font-bold text-slate-800 ${fontClass}`}>
                        [{catLabel}] {log.action}
                      </span>
                      <span className="text-slate-500 font-mono text-[10px] tabular-nums">
                        {formatDate(log.timestamp)}
                      </span>
                    </div>
                    <p className="text-slate-600 text-[11px] leading-relaxed">{log.details}</p>
                    <span className="text-[10px] text-emerald-800 font-semibold block">{log.changed_by}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
