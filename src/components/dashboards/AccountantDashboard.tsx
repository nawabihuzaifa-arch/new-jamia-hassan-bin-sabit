import React, { useState, useEffect, useMemo } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { useAuth } from '../../context/AuthContext';
import { DEFAULT_ZAKAT_IMDAD_POLICIES } from '../../data/madrasaData';
import { supabaseDataService } from '../../services/supabaseDataService';
import { getKolkataCurrentDate } from '../../utils/adScheduleUtils';
import {
  AccountantPermissionConfig,
  FeeInvoice,
  FinancialLedgerEntry,
  ImdadApplication,
  PaymentCategory,
  PaymentRecord,
  QRPaymentConfig,
  ZakatFund,
  ZakatImdadPolicyConfig
} from '../../types';
import { QRCodeCard } from '../common/QRCodeCard';
import { PresidentPaymentSettingsTab } from './PresidentPaymentSettingsTab';
import {
  CreditCard,
  Coins,
  FileText,
  CheckCircle,
  XCircle,
  Search,
  Receipt,
  ShieldCheck,
  Printer,
  QrCode,
  Share2,
  Check,
  Clock,
  Smartphone,
  Copy,
  Lock,
  Eye,
  Plus,
  AlertTriangle,
  HeartHandshake,
  FileCheck2
} from 'lucide-react';

export const AccountantDashboard: React.FC = () => {
  const { language, t, pickText, fontClass, direction, formatNumber, formatCurrency, formatDate, formatPercent, formatText } =
    useLanguage();
  const { role, profile } = useAuth();

  const [activeTab, setActiveTab] = useState<
    'verification' | 'fees' | 'ledger' | 'qr_config' | 'sharing' | 'zakat'
  >('verification');
  const [searchTerm, setSearchTerm] = useState('');

  const [perms, setPerms] = useState<AccountantPermissionConfig | null>(null);
  const [policy, setPolicy] = useState<ZakatImdadPolicyConfig>(DEFAULT_ZAKAT_IMDAD_POLICIES);
  const [feeRecords, setFeeRecords] = useState<FeeInvoice[]>([]);
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [ledgerEntries, setLedgerEntries] = useState<FinancialLedgerEntry[]>([]);
  const [qrConfigs, setQrConfigs] = useState<QRPaymentConfig[]>([]);
  const [imdadApps, setImdadApps] = useState<ImdadApplication[]>([]);
  const [zakatFunds, setZakatFunds] = useState<ZakatFund[]>([]);

  const [paymentFilter, setPaymentFilter] = useState<'all' | PaymentCategory>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending_verification' | 'verified' | 'rejected'>('all');
  const [ledgerCatFilter, setLedgerCatFilter] = useState<string>('all');
  const [receiptNotice, setReceiptNotice] = useState<string | null>(null);
  const [errorNotice, setErrorNotice] = useState<string | null>(null);

  const [rejectTarget, setRejectTarget] = useState<PaymentRecord | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [receiptTarget, setReceiptTarget] = useState<PaymentRecord | null>(null);
  const [proofTarget, setProofTarget] = useState<PaymentRecord | null>(null);
  const [proofModalUrl, setProofModalUrl] = useState<string>('');
  const [loadingProof, setLoadingProof] = useState<boolean>(false);

  // Direct Office Receipt Entry (Zakat / Imdad / Donations / Fees)
  const [showDirectReceiptForm, setShowDirectReceiptForm] = useState(false);
  const [directReceiptForm, setDirectReceiptForm] = useState({
    payment_type: 'zakat' as PaymentCategory,
    donor_or_student_name: '',
    contact_phone: '',
    amount: 2500,
    transaction_id: '',
    payment_method: 'cash' as 'qr_upi' | 'bank_transfer' | 'cash' | 'upi_manual',
    notes: ''
  });

  // Register Imdad / Zakat Application Intake Form
  const [imdadIntakeForm, setImdadIntakeForm] = useState({
    applicant_name: '',
    cnic_or_id: '',
    phone: '',
    fund_type: 'zakat' as 'zakat' | 'imdad',
    category: 'student_scholarship' as ImdadApplication['category'],
    requested_amount: 10000,
    family_members: 4,
    supporting_doc_name: '',
    notes: ''
  });

  // Add ledger form
  const [ledgerForm, setLedgerForm] = useState({
    entry_type: 'expense' as 'income' | 'expense',
    category: 'utilities' as FinancialLedgerEntry['category'],
    title: '',
    amount: 2500,
    date: getKolkataCurrentDate(),
    payment_mode: 'bank_transfer' as FinancialLedgerEntry['payment_mode'],
    reference_no: '',
    notes: ''
  });

  // Social Sharing
  const [shareType, setShareType] = useState<PaymentCategory>('zakat');
  const [copiedShare, setCopiedShare] = useState<boolean>(false);

  const actorName = profile?.full_name || 'Bursar & Accountant Office';
  const actorRole = role || '';
  const actorContext = {
    actorUserId: profile?.id,
    actorIsActive: profile?.is_active
  };

  const [readError, setReadError] = useState<string | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const loadData = async () => {
    setIsRefreshing(true);
    setReadError(null);
    try {
      const readOpts = { throwOnError: true };
      const [p, q, inv, led, perm, imd, pol, legacy, funds] = await Promise.all([
        supabaseDataService.getPaymentRecords(undefined, readOpts),
        supabaseDataService.getQRPaymentConfigs(readOpts),
        supabaseDataService.getFeeInvoices(readOpts),
        supabaseDataService.getFinancialLedgerEntries(readOpts),
        supabaseDataService.getAccountantPermissions(),
        supabaseDataService.getImdadApplications('accountant', readOpts),
        supabaseDataService.getZakatImdadPolicies(),
        supabaseDataService.getLegacyFeePayments(),
        supabaseDataService.getZakatFunds()
      ]);
      setPayments(supabaseDataService.mergePaymentRecords(p, legacy));
      setQrConfigs(q);
      setFeeRecords(inv);
      setLedgerEntries(led);
      setPerms(perm);
      setImdadApps(imd);
      setPolicy(pol);
      setZakatFunds(funds);
    } catch (err: any) {
      setReadError(err?.message || 'Finance data load failed.');
    } finally {
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const flashNotice = (msg: string) => {
    setReceiptNotice(msg);
    setErrorNotice(null);
    setTimeout(() => setReceiptNotice(null), 4000);
  };

  const flashError = (msg: string) => {
    setErrorNotice(msg);
    setReceiptNotice(null);
  };

  const toggleFeeStatus = async (inv: FeeInvoice) => {
    if (!perms?.can_manage_fees) {
      flashError(
        pickText(
          'Access Denied: President has locked fee management permission for Accountants.',
          'पहुँच अस्वीकृत: अध्यक्ष द्वारा शुल्क प्रबंधन अनुमति लॉक है।',
          'رسائی مسترد: صدرِ محترم نے فیس ریکارڈ ترمیم کا اختیار بند رکھا ہے۔'
        )
      );
      return;
    }
    const nextStatus = inv.status === 'paid' ? 'unpaid' : 'paid';
    const res = await supabaseDataService.updateFeeInvoiceStatus(
      inv.id,
      nextStatus,
      actorRole,
      actorName,
      actorContext
    );
    if (res.success) {
      const statusLabel = nextStatus === 'paid' ? t('status_paid') : t('status_unpaid');
      flashNotice(
        pickText(
          `Record ${inv.invoice_no} updated to ${statusLabel}.`,
          `रिकॉर्ड ${inv.invoice_no} की स्थिति "${statusLabel}" पर अपडेट की गई।`,
          `ریکارڈ ${inv.invoice_no} کی حیثیت "${statusLabel}" کر دی گئی۔`
        )
      );
      await loadData();
    } else {
      flashError(res.error || t('msg_error'));
    }
  };

  const handleVerifyPayment = async (recordId: string) => {
    const res = await supabaseDataService.verifyPaymentRecord(
      recordId,
      actorName,
      undefined,
      actorRole,
      pickText('Verified by Accountant Office', 'लेखापाल कार्यालय द्वारा सत्यापित', 'دفترِ محاسب کی جانب سے تصدیق شدہ'),
      actorContext
    );
    if (res.success) {
      flashNotice(
        pickText(
          `Payment verified! Official Receipt issued: ${res.receipt_number}`,
          `भुगतान सत्यापित! आधिकारिक रसीद जारी: ${res.receipt_number}`,
          `ادائیگی کی تصدیق ہوگئی! باضابطہ رسید: ${res.receipt_number}`
        )
      );
      await loadData();
    } else {
      flashError(res.error || t('msg_error'));
    }
  };

  const handleRejectPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rejectTarget) return;
    const res = await supabaseDataService.rejectPaymentRecord(
      rejectTarget.id,
      actorRole,
      actorName,
      rejectReason,
      actorContext
    );
    if (res.success) {
      setRejectTarget(null);
      setRejectReason('');
      flashNotice(
        pickText(
          'Payment rejected and audit trail recorded.',
          'भुगतान अस्वीकृत किया गया और ऑडिट लॉग दर्ज हुआ।',
          'ادائیگی مسترد کر دی گئی اور آڈٹ ریکارڈ محفوظ ہوگیا۔'
        )
      );
      await loadData();
    } else {
      flashError(res.error || t('msg_error'));
    }
  };

  const handleOpenProofModal = async (record: PaymentRecord) => {
    setLoadingProof(true);
    setErrorNotice(null);
    const res = await supabaseDataService.getPaymentProofSignedUrl(record, actorRole, actorContext);
    setLoadingProof(false);
    if (res.success && res.url) {
      setProofTarget(record);
      setProofModalUrl(res.url);
    } else {
      flashError(
        res.error ||
          pickText(
            'Unable to load payment proof screenshot.',
            'भुगतान प्रमाण छवि लोड करने में असमर्थ।',
            'ادائیگی کا ثبوت لوڈ کرنے میں ناکامی۔'
          )
      );
    }
  };

  const handleAddLedgerEntry = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await supabaseDataService.addFinancialLedgerEntry(
      ledgerForm,
      actorRole,
      actorName,
      actorContext
    );
    if (res.success) {
      setLedgerForm({
        entry_type: 'expense',
        category: 'utilities',
        title: '',
        amount: 2500,
        date: getKolkataCurrentDate(),
        payment_mode: 'bank_transfer',
        reference_no: '',
        notes: ''
      });
      flashNotice(t('msg_success'));
      await loadData();
    } else {
      flashError(res.error || t('msg_error'));
    }
  };

  const handleRecordDirectReceipt = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await supabaseDataService.recordDirectFinanceReceipt(
      directReceiptForm,
      actorRole,
      actorName,
      actorContext
    );
    if (res.success) {
      setDirectReceiptForm({
        payment_type: 'zakat',
        donor_or_student_name: '',
        contact_phone: '',
        amount: 2500,
        transaction_id: '',
        payment_method: 'cash',
        notes: ''
      });
      setShowDirectReceiptForm(false);
      flashNotice(
        pickText(
          `Direct verified receipt issued: ${res.receipt_number} and posted to segregated ledger.`,
          `प्रत्यक्ष रसीद ${res.receipt_number} जारी और बही में दर्ज की गई।`,
          `براہِ راست مصدقہ رسید ${res.receipt_number} جاری کر دی گئی۔`
        )
      );
      await loadData();
    } else {
      flashError(res.error || t('msg_error'));
    }
  };

  const handleRegisterImdad = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await supabaseDataService.registerImdadApplication(
      imdadIntakeForm,
      actorRole,
      actorName,
      actorContext
    );
    if (res.success) {
      setImdadIntakeForm({
        applicant_name: '',
        cnic_or_id: '',
        phone: '',
        fund_type: 'zakat',
        category: 'student_scholarship',
        requested_amount: 10000,
        family_members: 4,
        supporting_doc_name: '',
        notes: ''
      });
      flashNotice(
        pickText(
          'Application registered for intake verification and queued for President Final Approval.',
          'आवेदन दर्ज किया गया और अध्यक्ष की अंतिम स्वीकृति हेतु भेजा गया।',
          'درخواست درج کر لی گئی اور صدرِ جامعہ کی حتمی منظوری کے لیے پیش کر دی گئی۔'
        )
      );
      await loadData();
    } else {
      flashError(res.error || t('msg_error'));
    }
  };

  const handleVerifyImdadIntake = async (applicationId: string) => {
    const res = await supabaseDataService.updateImdadApplicationStatus(
      applicationId,
      'verified',
      `Documents verified by ${actorName}`,
      actorRole,
      actorName,
      actorContext
    );
    if (res.success) {
      flashNotice(
        pickText(
          'Application documentation verified. Awaiting President Final Approval.',
          'आवेदन दस्तावेज़ सत्यापित। अध्यक्ष की अंतिम स्वीकृति प्रतीक्षित है।',
          'دستاویزات کی تصدیق مکمل؛ صدرِ جامعہ کی حتمی منظوری کا انتظار ہے۔'
        )
      );
      await loadData();
    } else {
      flashError(res.error || t('msg_error'));
    }
  };

  const handleRecordApprovedDisbursement = async (app: ImdadApplication) => {
    const res = await supabaseDataService.disburseImdadApplication(
      { applicationId: app.id, paymentMode: 'bank_transfer' },
      actorRole,
      actorName,
      actorContext
    );
    if (res.success) {
      flashNotice(
        pickText(
          `Approved ${app.fund_type?.toUpperCase() || 'IMDAD'} disbursement recorded (${res.ledgerEntry?.reference_no}).`,
          `स्वीकृत वितरण बही में दर्ज किया गया (${res.ledgerEntry?.reference_no})।`,
          `منظور شدہ ادائیگی کھاتہ میں درج کر دی گئی (${res.ledgerEntry?.reference_no})۔`
        )
      );
      await loadData();
    } else {
      flashError(res.error || t('msg_error'));
    }
  };

  const filteredPayments = useMemo(() => {
    return payments.filter(p => {
      if (paymentFilter !== 'all' && p.payment_type !== paymentFilter) return false;
      if (statusFilter !== 'all' && p.status !== statusFilter) return false;
      return true;
    });
  }, [payments, paymentFilter, statusFilter]);

  const filteredFees = useMemo(() => {
    const q = searchTerm.toLowerCase();
    return feeRecords.filter(
      f =>
        (f.student_name || '').toLowerCase().includes(q) ||
        (f.student_reg || '').toLowerCase().includes(q) ||
        f.invoice_no.toLowerCase().includes(q)
    );
  }, [feeRecords, searchTerm]);

  const selectedQr = qrConfigs.find(c => c.type === shareType) || qrConfigs[0];
  const shareText = selectedQr
    ? `${pickText('JAMIA HASSAN BIN SABIT', 'जामिया हस्सान बिन साबित', 'جامعہ حسّان بن ثابتؓ')} — ${pickText(
        selectedQr.title,
        selectedQr.title_hi,
        selectedQr.title_ur
      )}\n${t('bank_name_label')}: ${selectedQr.bank_name || 'N/A'}\n${t('bank_account_holder')}: ${
        selectedQr.account_title || 'N/A'
      }\n${t('bank_account_no')}: ${selectedQr.account_number || 'N/A'}\n${t('bank_ifsc_label')}: ${
        selectedQr.ifsc_or_iban || 'N/A'
      }\n${t('upi_id_label')}: ${selectedQr.upi_id || 'N/A'}`
    : '';

  const handleCopyShareText = () => {
    navigator.clipboard.writeText(shareText);
    setCopiedShare(true);
    setTimeout(() => setCopiedShare(false), 2500);
  };

  const totalFeesPaid = payments
    .filter(p => p.payment_type === 'fees' && p.status === 'verified')
    .reduce((acc, p) => acc + p.amount, 0);
  const totalZakatVerified = payments
    .filter(p => p.payment_type === 'zakat' && p.status === 'verified')
    .reduce((acc, p) => acc + p.amount, 0);
  const totalImdadVerified = payments
    .filter(p => p.payment_type === 'imdad' && p.status === 'verified')
    .reduce((acc, p) => acc + p.amount, 0);
  const pendingCount = payments.filter(p => p.status === 'pending_verification').length;

  const categoryLabel = (cat: PaymentCategory): string => {
    const map: Record<PaymentCategory, string> = {
      zakat: t('cat_zakat'),
      imdad: t('cat_imdad'),
      fees: t('cat_fees'),
      donations: t('cat_donations'),
      educational_support: t('cat_educational_support')
    };
    return map[cat] || cat;
  };

  const ledgerCategoryLabel = (cat: FinancialLedgerEntry['category']): string => {
    const map: Record<string, string> = {
      fees: t('cat_fees'),
      zakat: t('cat_zakat'),
      imdad: t('cat_imdad'),
      donations: t('cat_donations'),
      educational_support: t('cat_educational_support'),
      salaries: t('ledger_cat_salaries'),
      utilities: t('ledger_cat_utilities'),
      kitchen_ration: t('ledger_cat_kitchen_ration'),
      scholarships: t('ledger_cat_scholarships'),
      books_printing: t('ledger_cat_books_printing'),
      maintenance: t('ledger_cat_maintenance'),
      other: t('ledger_cat_other')
    };
    return map[cat] || cat;
  };

  return (
    <div dir={direction} className={`space-y-8 animate-in fade-in duration-300 ${fontClass}`}>
      {/* Banner */}
      <div className="bg-gradient-to-r from-blue-950 via-slate-900 to-emerald-950 text-white p-6 sm:p-8 rounded-3xl shadow-xl border-b-4 border-amber-400 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div className="space-y-1.5">
          <div className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-blue-800/80 text-blue-200 text-xs font-bold border border-blue-600/40 ${fontClass}`}>
            <Receipt className="w-3.5 h-3.5 text-amber-400 shrink-0" />
            <span>{t('fin_dept_title')}</span>
          </div>
          <h2 className={`text-2xl sm:text-3xl font-bold text-white ${fontClass}`}>{t('role_accountant')}</h2>
          <p className="text-xs sm:text-sm text-slate-300">
            {profile?.full_name} | {profile?.email}
          </p>
        </div>

        <div className="flex flex-col sm:items-end gap-2">
          <div className={`bg-blue-900/80 px-4 py-2.5 rounded-xl text-xs font-bold border border-blue-700 flex items-center gap-2 ${fontClass}`}>
            <ShieldCheck className="w-4 h-4 text-amber-400 shrink-0" />
            <span>
              {perms?.can_manage_payment_settings
                ? pickText('Role Access: Full Finance', 'अधिकार स्तर: पूर्ण वित्त', 'اختیارات: مکمل شعبۂ مالیات')
                : pickText('Role Access: Standard Bursar', 'अधिकार स्तर: मानक लेखापाल', 'اختیارات: معیاری محاسب')}
            </span>
          </div>
          <span className={`text-[11px] font-semibold text-amber-300 bg-emerald-900/70 px-3 py-1 rounded-lg border border-emerald-700 ${fontClass}`}>
            {t('currency_name_label')}: {t('currency_full_name')}
          </span>
        </div>
      </div>

      {receiptNotice && (
        <div className={`p-3.5 bg-emerald-50 text-emerald-900 rounded-xl border border-emerald-200 text-xs flex items-center gap-2 ${fontClass}`}>
          <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{receiptNotice}</span>
        </div>
      )}

      {errorNotice && (
        <div className={`p-3.5 bg-rose-50 text-rose-900 rounded-xl border border-rose-200 text-xs flex items-center justify-between gap-2 ${fontClass}`}>
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{errorNotice}</span>
          </div>
          <button type="button" onClick={() => setErrorNotice(null)} className="font-bold hover:underline">
            {t('btn_close')}
          </button>
        </div>
      )}

      {readError && (
        <div dir={direction} className={`p-3.5 bg-amber-50 text-amber-950 rounded-xl border border-amber-300 text-xs flex flex-wrap items-center justify-between gap-3 ${fontClass}`} role="alert">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
            <div>
              <div className="font-bold">{pickText('Finance data load failed', 'वित्त डेटा लोड नहीं हो सका', 'مالیاتی ڈیٹا لوڈ نہیں ہو سکا')}</div>
              <div className="text-[11px] opacity-80 break-words">{readError}</div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => loadData()}
            disabled={isRefreshing}
            className="px-4 py-2 rounded-lg bg-amber-600 text-white font-bold text-xs hover:bg-amber-700 disabled:opacity-60"
          >
            {isRefreshing ? pickText('Retrying...', 'पुनः प्रयास...', 'دوبارہ کوشش...') : pickText('Retry', 'पुनः प्रयास करें', 'دوبارہ کوشش کریں')}
          </button>
        </div>
      )}

      {/* Financial Quick Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center shrink-0">
            <CreditCard className="w-6 h-6" />
          </div>
          <div>
            <span className={`text-xs text-slate-500 ${fontClass}`}>{t('cat_fees')}</span>
            <div className="text-xl font-bold text-slate-900 tabular-nums">{formatCurrency(totalFeesPaid)}</div>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center shrink-0">
            <Coins className="w-6 h-6" />
          </div>
          <div>
            <span className={`text-xs text-slate-500 ${fontClass}`}>{t('cat_zakat')}</span>
            <div className="text-xl font-bold text-slate-900 tabular-nums">{formatCurrency(totalZakatVerified)}</div>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-teal-100 text-teal-800 flex items-center justify-center shrink-0">
            <Receipt className="w-6 h-6" />
          </div>
          <div>
            <span className={`text-xs text-slate-500 ${fontClass}`}>{t('cat_imdad')}</span>
            <div className="text-xl font-bold text-slate-900 tabular-nums">{formatCurrency(totalImdadVerified)}</div>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-blue-100 text-blue-800 flex items-center justify-center shrink-0">
            <Clock className="w-6 h-6" />
          </div>
          <div>
            <span className={`text-xs text-slate-500 ${fontClass}`}>{t('status_pending_verification')}</span>
            <div className="text-xl font-bold text-amber-600 tabular-nums">{formatNumber(pendingCount)}</div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className={`flex border-b border-slate-200 text-xs sm:text-sm font-semibold gap-2 overflow-x-auto pb-1 ${fontClass}`}>
        <button
          type="button"
          onClick={() => setActiveTab('verification')}
          className={`pb-3 px-4 border-b-2 transition-colors flex items-center gap-1.5 whitespace-nowrap ${
            activeTab === 'verification' ? 'border-blue-700 text-blue-900 font-bold' : 'border-transparent text-slate-500 hover:text-slate-900'
          }`}
        >
          <Receipt className="w-4 h-4 text-blue-700" />
          <span>{t('fin_nav_payments')}</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('fees')}
          className={`pb-3 px-4 border-b-2 transition-colors flex items-center gap-1.5 whitespace-nowrap ${
            activeTab === 'fees' ? 'border-blue-700 text-blue-900 font-bold' : 'border-transparent text-slate-500 hover:text-slate-900'
          }`}
        >
          <CreditCard className="w-4 h-4 text-blue-700" />
          <span>{t('fin_nav_fees')}</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('ledger')}
          className={`pb-3 px-4 border-b-2 transition-colors flex items-center gap-1.5 whitespace-nowrap ${
            activeTab === 'ledger' ? 'border-blue-700 text-blue-900 font-bold' : 'border-transparent text-slate-500 hover:text-slate-900'
          }`}
        >
          <FileText className="w-4 h-4 text-blue-700" />
          <span>{t('fin_nav_ledger')}</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('qr_config')}
          className={`pb-3 px-4 border-b-2 transition-colors flex items-center gap-1.5 whitespace-nowrap ${
            activeTab === 'qr_config' ? 'border-blue-700 text-blue-900 font-bold' : 'border-transparent text-slate-500 hover:text-slate-900'
          }`}
        >
          {perms?.can_manage_payment_settings ? (
            <QrCode className="w-4 h-4 text-blue-700" />
          ) : (
            <Lock className="w-4 h-4 text-amber-600" />
          )}
          <span>{t('fin_nav_settings')}</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('sharing')}
          className={`pb-3 px-4 border-b-2 transition-colors flex items-center gap-1.5 whitespace-nowrap ${
            activeTab === 'sharing' ? 'border-blue-700 text-blue-900 font-bold' : 'border-transparent text-slate-500 hover:text-slate-900'
          }`}
        >
          <Share2 className="w-4 h-4 text-blue-700" />
          <span>{pickText('Public QR Share Cards', 'QR शेयर कार्ड्स', 'پبلک کیو آر شیئرنگ کارڈز')}</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('zakat')}
          className={`pb-3 px-4 border-b-2 transition-colors flex items-center gap-1.5 whitespace-nowrap ${
            activeTab === 'zakat' ? 'border-blue-700 text-blue-900 font-bold' : 'border-transparent text-slate-500 hover:text-slate-900'
          }`}
        >
          <Coins className="w-4 h-4 text-amber-600" />
          <span>{t('zakat_reserve_audit')}</span>
        </button>
      </div>

      {/* TAB: PAYMENT VERIFICATION QUEUE */}
      {activeTab === 'verification' && (
        <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-4">
          {perms && !perms.can_view_submissions ? (
            <div className={`p-8 bg-amber-50 border border-amber-200 rounded-2xl text-center text-amber-950 space-y-2 ${fontClass}`}>
              <Lock className="w-8 h-8 text-amber-700 mx-auto" />
              <p className="font-bold">
                {pickText(
                  'Viewing public payment submissions is currently locked by the President.',
                  'सार्वजनिक भुगतान प्रविष्टियाँ देखना वर्तमान में अध्यक्ष द्वारा लॉक है।',
                  'صدرِ محترم کی جانب سے ادائیگیوں کا ریکارڈ دیکھنے کی اجازت بند ہے۔'
                )}
              </p>
            </div>
          ) : (
            <>
              <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-3 border-b border-slate-100 pb-4">
                <div>
                  <h3 className={`font-bold text-slate-900 text-base ${fontClass}`}>{t('fin_nav_payments')}</h3>
                  <p className={`text-xs text-slate-500 ${fontClass}`}>
                    {pickText(
                      'Verify bank/UPI references before generating official printable receipts.',
                      'आधिकारिक रसीद जारी करने से पहले बैंक / UPI संदर्भ की जांच करें।',
                      'باضابطہ رسید جاری کرنے سے قبل بینک یا یو پی آئی ٹرانزیکشن کی تصدیق فرمائیں۔'
                    )}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 text-xs">
                  {perms?.can_verify_payments && (
                    <button
                      type="button"
                      onClick={() => setShowDirectReceiptForm(!showDirectReceiptForm)}
                      className={`px-3 py-1.5 rounded-xl font-bold bg-emerald-700 hover:bg-emerald-800 text-white flex items-center gap-1 ${fontClass}`}
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>{pickText('Record Office Receipt', 'कार्यालय रसीद दर्ज करें', 'دفتری رسید درج کریں')}</span>
                    </button>
                  )}

                  {(['all', 'pending_verification', 'verified', 'rejected'] as const).map(st => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setStatusFilter(st)}
                      className={`px-3 py-1.5 rounded-xl font-bold ${fontClass} ${
                        statusFilter === st ? 'bg-blue-900 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                      }`}
                    >
                      {st === 'all'
                        ? pickText('All', 'सभी', 'تمام')
                        : st === 'pending_verification'
                        ? t('status_pending_verification')
                        : st === 'verified'
                        ? t('status_verified')
                        : t('status_rejected')}
                    </button>
                  ))}

                  <select
                    value={paymentFilter}
                    onChange={e => setPaymentFilter(e.target.value as any)}
                    className={`px-3 py-1.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold ${fontClass}`}
                  >
                    <option value="all">{pickText('All Categories', 'सभी श्रेणियां', 'تمام شعبہ جات')}</option>
                    <option value="zakat">{t('cat_zakat')}</option>
                    <option value="imdad">{t('cat_imdad')}</option>
                    <option value="fees">{t('cat_fees')}</option>
                    <option value="donations">{t('cat_donations')}</option>
                    <option value="educational_support">{t('cat_educational_support')}</option>
                  </select>
                </div>
              </div>

              {showDirectReceiptForm && (
                <form
                  onSubmit={handleRecordDirectReceipt}
                  className="p-4 bg-emerald-50/70 border border-emerald-200 rounded-2xl grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs items-end"
                >
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      {pickText('Ledger Category *', 'श्रेणी *', 'شعبہ *')}
                    </label>
                    <select
                      value={directReceiptForm.payment_type}
                      onChange={e => setDirectReceiptForm({ ...directReceiptForm, payment_type: e.target.value as PaymentCategory })}
                      className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl font-semibold"
                    >
                      <option value="zakat">{t('cat_zakat')}</option>
                      <option value="imdad">{t('cat_imdad')}</option>
                      <option value="donations">{t('cat_donations')}</option>
                      <option value="fees">{t('cat_fees')}</option>
                      <option value="educational_support">{t('cat_educational_support')}</option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      {pickText('Donor / Student Name *', 'दाता / छात्र का नाम *', 'معاون / طالب علم کا نام *')}
                    </label>
                    <input
                      type="text"
                      required
                      value={directReceiptForm.donor_or_student_name}
                      onChange={e => setDirectReceiptForm({ ...directReceiptForm, donor_or_student_name: e.target.value })}
                      className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      {pickText('Amount (INR ₹) *', 'राशि (₹) *', 'رقم (INR ₹) *')}
                    </label>
                    <input
                      type="number"
                      required
                      min={1}
                      value={directReceiptForm.amount}
                      onChange={e => setDirectReceiptForm({ ...directReceiptForm, amount: parseInt(e.target.value, 10) || 0 })}
                      className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl font-bold"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      {pickText('Cash Voucher / UTR Ref *', 'रसीद / UTR संदर्भ *', 'واؤچر / ٹرانزیکشن حوالہ *')}
                    </label>
                    <input
                      type="text"
                      required
                      value={directReceiptForm.transaction_id}
                      onChange={e => setDirectReceiptForm({ ...directReceiptForm, transaction_id: e.target.value })}
                      className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl font-mono"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      {pickText('Phone', 'फ़ोन', 'فون')}
                    </label>
                    <input
                      type="tel"
                      value={directReceiptForm.contact_phone}
                      onChange={e => setDirectReceiptForm({ ...directReceiptForm, contact_phone: e.target.value })}
                      className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      {pickText('Method', 'माध्यम', 'طریقہ')}
                    </label>
                    <select
                      value={directReceiptForm.payment_method}
                      onChange={e => setDirectReceiptForm({ ...directReceiptForm, payment_method: e.target.value as any })}
                      className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl"
                    >
                      <option value="cash">{pickText('Cash Counter', 'नकद काउंटर', 'نقد کیش')}</option>
                      <option value="bank_transfer">{pickText('Bank Transfer', 'बैंक ट्रांसफ़र', 'بینک ٹرانسفر')}</option>
                      <option value="qr_upi">{pickText('UPI / QR', 'UPI / QR', 'یو پی آئی / کیو آر')}</option>
                    </select>
                  </div>
                  <div className="sm:col-span-2 flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setShowDirectReceiptForm(false)}
                      className="px-4 py-2 rounded-xl border border-slate-300 bg-white text-slate-700 font-semibold"
                    >
                      {t('btn_cancel')}
                    </button>
                    <button
                      type="submit"
                      className="px-5 py-2 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white font-bold"
                    >
                      {pickText('Issue Official Receipt', 'आधिकारिक रसीद जारी करें', 'باضابطہ رسید جاری کریں')}
                    </button>
                  </div>
                </form>
              )}

              <div className="overflow-x-auto">
                <table className="w-full text-start text-xs sm:text-sm border-collapse">
                  <thead>
                    <tr className={`bg-slate-100 border-b border-slate-200 text-slate-700 font-bold ${fontClass}`}>
                      <th className="p-3">{pickText('Ref & UTR', 'संदर्भ व UTR', 'حوالہ و ٹرانزیکشن')}</th>
                      <th className="p-3">{pickText('Category', 'श्रेणी', 'شعبہ')}</th>
                      <th className="p-3">{pickText('Payer / Student', 'दाता / छात्र', 'معاون / طالب علم')}</th>
                      <th className="p-3">{pickText('Amount', 'राशि', 'رقم')}</th>
                      <th className="p-3">{pickText('Date', 'तिथि', 'تاریخ')}</th>
                      <th className="p-3">{pickText('Status', 'स्थिति', 'حالت')}</th>
                      <th className="p-3 text-center">{pickText('Action', 'कार्रवाई', 'عمل')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredPayments.map(p => (
                      <tr key={p.id} className="hover:bg-slate-50 transition-colors">
                        <td className="p-3 font-mono text-xs">
                          <div className="font-bold text-slate-900">{formatText(p.reference_number)}</div>
                          <div className="text-slate-500">UTR: {formatText(p.transaction_id)}</div>
                        </td>
                        <td className="p-3 text-xs font-semibold text-slate-800">{categoryLabel(p.payment_type)}</td>
                        <td className="p-3">
                          <div className="font-bold text-slate-900 text-xs">{p.donor_or_student_name}</div>
                          <div className="text-[11px] text-slate-500 font-mono">{p.contact_phone?.trim() ? formatText(p.contact_phone) : '—'}</div>
                          {(p.proof_image_url || p.proof_storage_path) && (
                            <button
                              type="button"
                              disabled={loadingProof}
                              onClick={() => handleOpenProofModal(p)}
                              className="mt-1 inline-flex items-center gap-1 text-[11px] text-blue-700 font-semibold hover:underline disabled:opacity-50"
                            >
                              <Eye className="w-3 h-3" />
                              <span>
                                {loadingProof
                                  ? pickText('Loading...', 'लोड हो रहा है...', 'لوڈ ہو رہا ہے...')
                                  : pickText('View Proof', 'प्रमाण देखें', 'ثبوت دیکھیں')}
                              </span>
                            </button>
                          )}
                        </td>
                        <td className="p-3 font-bold text-emerald-800 text-xs tabular-nums">{formatCurrency(p.amount)}</td>
                        <td className="p-3 text-xs text-slate-500 font-mono tabular-nums">{formatDate(p.date)}</td>
                        <td className="p-3">
                          <span
                            className={`px-2.5 py-0.5 rounded-md text-[11px] font-bold ${fontClass} ${
                              p.status === 'verified'
                                ? 'bg-emerald-100 text-emerald-800'
                                : p.status === 'rejected'
                                ? 'bg-rose-100 text-rose-800'
                                : 'bg-amber-100 text-amber-800'
                            }`}
                          >
                            {p.status === 'verified'
                              ? t('status_verified')
                              : p.status === 'rejected'
                              ? t('status_rejected')
                              : t('status_pending_verification')}
                          </span>
                          {p.rejection_reason && (
                            <div className="text-[11px] text-rose-700 mt-1">{p.rejection_reason}</div>
                          )}
                        </td>
                        <td className="p-3 text-center">
                          {p.status === 'pending_verification' ? (
                            <div className="flex flex-wrap items-center justify-center gap-1.5">
                              {perms?.can_verify_payments && (
                                <button
                                  type="button"
                                  onClick={() => handleVerifyPayment(p.id)}
                                  className={`px-3 py-1 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-[11px] font-bold ${fontClass}`}
                                >
                                  {t('issue_receipt')}
                                </button>
                              )}
                              {perms?.can_reject_payments && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setRejectTarget(p);
                                    setRejectReason('');
                                  }}
                                  className={`px-2.5 py-1 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-800 border border-rose-200 text-[11px] font-bold ${fontClass}`}
                                >
                                  {t('reject_payment')}
                                </button>
                              )}
                            </div>
                          ) : p.status === 'verified' ? (
                            <div className="space-y-1">
                              <span className="text-[11px] font-mono text-emerald-700 font-bold block">
                                {p.receipt_number}
                              </span>
                              {perms?.can_generate_receipts && (
                                <button
                                  type="button"
                                  onClick={() => setReceiptTarget(p)}
                                  className={`px-2.5 py-1 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-900 border border-blue-200 text-[11px] font-bold inline-flex items-center gap-1 ${fontClass}`}
                                >
                                  <Printer className="w-3 h-3" />
                                  <span>{t('print_receipt')}</span>
                                </button>
                              )}
                            </div>
                          ) : (
                            <span className="text-[11px] text-slate-400 font-mono">—</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      )}

      {/* TAB: FEES LEDGER */}
      {activeTab === 'fees' && (
        <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 border-b border-slate-100 pb-4">
            <div>
              <h3 className={`font-bold text-slate-900 text-base ${fontClass}`}>{t('fin_nav_fees')}</h3>
              <p className={`text-xs text-slate-500 ${fontClass}`}>
                {pickText(
                  'Search student fee challans and reconcile paid/unpaid statuses.',
                  'छात्र शुल्क चालान खोजें व भुगतान स्थिति अपडेट करें।',
                  'طلبہ فیس چالان تلاش کریں اور ادا شدہ یا واجب الادا ریکارڈ اپ ڈیٹ کریں۔'
                )}
              </p>
            </div>
            <div className="relative w-full sm:w-64">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute start-3 top-2.5" />
              <input
                type="text"
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                placeholder={t('btn_search')}
                className="w-full ps-8 pe-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-start text-xs sm:text-sm border-collapse">
              <thead>
                <tr className={`bg-slate-100 border-b border-slate-200 text-slate-700 font-bold ${fontClass}`}>
                  <th className="p-3">{pickText('Invoice No', 'चालान नं', 'چالان نمبر')}</th>
                  <th className="p-3">{pickText('Student', 'छात्र', 'طالب علم')}</th>
                  <th className="p-3">{pickText('Amount', 'राशि', 'رقم')}</th>
                  <th className="p-3">{pickText('Month', 'माह', 'ماہ')}</th>
                  <th className="p-3">{pickText('Due Date', 'अंतिम तिथि', 'تاریخ')}</th>
                  <th className="p-3">{pickText('Status', 'स्थिति', 'حالت')}</th>
                  <th className="p-3 text-center">{pickText('Action', 'कार्रवाई', 'عمل')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredFees.map(fee => (
                  <tr key={fee.id} className="hover:bg-slate-50">
                    <td className="p-3 font-mono font-bold text-blue-900">{formatText(fee.invoice_no)}</td>
                    <td className="p-3">
                      <div className="font-bold text-slate-900">{fee.student_name}</div>
                      <div className="text-[11px] text-slate-500 font-mono">{formatText(fee.student_reg)}</div>
                    </td>
                    <td className="p-3 font-bold text-slate-900 tabular-nums">{formatCurrency(fee.amount)}</td>
                    <td className="p-3 text-slate-600">{formatText(fee.month_year)}</td>
                    <td className="p-3 text-slate-500 font-mono text-xs tabular-nums">{formatDate(fee.due_date)}</td>
                    <td className="p-3">
                      <span
                        className={`px-2.5 py-0.5 rounded-md text-[11px] font-bold uppercase ${
                          fee.status === 'paid'
                            ? 'bg-emerald-100 text-emerald-800'
                            : fee.status === 'waived'
                            ? 'bg-blue-100 text-blue-800'
                            : 'bg-rose-100 text-rose-800'
                        }`}
                      >
                        {fee.status === 'paid'
                          ? t('status_paid')
                          : fee.status === 'waived'
                          ? t('status_waived')
                          : t('status_unpaid')}
                      </span>
                    </td>
                    <td className="p-3 text-center">
                      {perms?.can_manage_fees ? (
                        <button
                          type="button"
                          onClick={() => toggleFeeStatus(fee)}
                          className={`px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold ${fontClass}`}
                        >
                          {t('btn_toggle_status')}
                        </button>
                      ) : (
                        <span className={`text-[11px] text-slate-400 inline-flex items-center gap-1 ${fontClass}`}>
                          <Lock className="w-3 h-3" /> {t('btn_readonly')}
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB: INCOME & EXPENSE LEDGER */}
      {activeTab === 'ledger' && (
        <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-6">
          {perms && !perms.can_view_income_expense ? (
            <div className={`p-8 bg-amber-50 border border-amber-200 rounded-2xl text-center text-amber-950 space-y-2 ${fontClass}`}>
              <Lock className="w-8 h-8 text-amber-700 mx-auto" />
              <p className="font-bold">
                {pickText(
                  'Income & Expense ledger access is restricted by Presidential permission settings.',
                  'आय व व्यय बही तक पहुँच अध्यक्षीय अनुमति द्वारा प्रतिबंधित है।',
                  'آمدن و اخراجات کا ریکارڈ صدارتی اجازت نامے کے تحت محدود ہے۔'
                )}
              </p>
            </div>
          ) : (
            <>
              <div className="border-b border-slate-100 pb-3 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className={`text-lg font-bold text-slate-900 ${fontClass}`}>{t('fin_nav_ledger')}</h3>
                  <p className="text-[11px] text-slate-500">
                    {pickText(
                      'Segregated ledgers with immutable verified records. Only the President may authorize counter-entry reversals.',
                      'पृथक बही खाते। सत्यापित प्रविष्टियाँ अपरिवर्तनीय हैं; केवल अध्यक्ष ही रिवर्सल अधिकृत कर सकते हैं।',
                      'مختلف فنڈز کے علیحدہ کھاتے۔ مصدقہ اندراجات حذف نہیں کیے جا سکتے؛ واپسی صرف صدارتی منظوری سے ممکن ہے۔'
                    )}
                  </p>
                </div>
                <select
                  value={ledgerCatFilter}
                  onChange={e => setLedgerCatFilter(e.target.value)}
                  className="px-3 py-1.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold"
                >
                  <option value="all">{pickText('All Segregated Ledgers', 'सभी बही श्रेणियाँ', 'تمام علیحدہ کھاتے')}</option>
                  <option value="zakat">{t('cat_zakat')}</option>
                  <option value="imdad">{t('cat_imdad')}</option>
                  <option value="fees">{t('cat_fees')}</option>
                  <option value="donations">{t('cat_donations')}</option>
                  <option value="utilities">{t('ledger_cat_utilities')}</option>
                  <option value="salaries">{t('ledger_cat_salaries')}</option>
                </select>
              </div>

              <form onSubmit={handleAddLedgerEntry} className="p-4 bg-slate-50 rounded-2xl border border-slate-200 grid grid-cols-1 sm:grid-cols-6 gap-3 text-xs items-end">
                <div>
                  <label className={`block font-semibold text-slate-700 mb-1 ${fontClass}`}>
                    {pickText('Type', 'प्रकार', 'نوعیت')}
                  </label>
                  <select
                    value={ledgerForm.entry_type}
                    onChange={e => setLedgerForm({ ...ledgerForm, entry_type: e.target.value as any })}
                    className={`w-full px-3 py-2 bg-white border border-slate-300 rounded-xl font-bold ${fontClass}`}
                  >
                    <option value="income">{t('income_records')}</option>
                    <option value="expense">{t('expense_records')}</option>
                  </select>
                </div>
                <div>
                  <label className={`block font-semibold text-slate-700 mb-1 ${fontClass}`}>
                    {pickText('Category', 'श्रेणी', 'مد')}
                  </label>
                  <select
                    value={ledgerForm.category}
                    onChange={e => setLedgerForm({ ...ledgerForm, category: e.target.value as any })}
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl"
                  >
                    <option value="fees">{t('cat_fees')}</option>
                    <option value="zakat">{t('cat_zakat')}</option>
                    <option value="imdad">{t('cat_imdad')}</option>
                    <option value="donations">{t('cat_donations')}</option>
                    <option value="utilities">{t('ledger_cat_utilities')}</option>
                    <option value="kitchen_ration">{t('ledger_cat_kitchen_ration')}</option>
                    <option value="maintenance">{t('ledger_cat_maintenance')}</option>
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className={`block font-semibold text-slate-700 mb-1 ${fontClass}`}>
                    {pickText('Description *', 'विवरण *', 'تفصیل *')}
                  </label>
                  <input
                    type="text"
                    required
                    value={ledgerForm.title}
                    onChange={e => setLedgerForm({ ...ledgerForm, title: e.target.value })}
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl"
                  />
                </div>
                <div>
                  <label className={`block font-semibold text-slate-700 mb-1 ${fontClass}`}>
                    {pickText('Amount *', 'राशि *', 'رقم *')}
                  </label>
                  <input
                    type="number"
                    required
                    min={1}
                    value={ledgerForm.amount}
                    onChange={e => setLedgerForm({ ...ledgerForm, amount: parseInt(e.target.value, 10) || 0 })}
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl font-bold"
                  />
                </div>
                <button
                  type="submit"
                  className={`py-2 px-4 bg-blue-800 hover:bg-blue-900 text-white rounded-xl font-bold flex items-center justify-center gap-1 ${fontClass}`}
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{t('btn_submit')}</span>
                </button>
              </form>

              <div className="overflow-x-auto">
                <table className="w-full text-start text-xs border-collapse">
                  <thead>
                    <tr className={`bg-slate-100 border-b border-slate-200 text-slate-700 font-bold ${fontClass}`}>
                      <th className="p-3">{pickText('Type', 'प्रकार', 'نوعیت')}</th>
                      <th className="p-3">{pickText('Title', 'शीर्षक', 'عنوان')}</th>
                      <th className="p-3">{pickText('Category', 'श्रेणी', 'مد')}</th>
                      <th className="p-3">{pickText('Amount', 'राशि', 'رقم')}</th>
                      <th className="p-3">{pickText('Date', 'तिथि', 'تاریخ')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {ledgerEntries
                      .filter(e => ledgerCatFilter === 'all' || e.category === ledgerCatFilter)
                      .map(e => (
                      <tr key={e.id} className={e.is_reversed ? 'bg-slate-50 opacity-75' : ''}>
                        <td className="p-3">
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${fontClass} ${
                              e.entry_type === 'income' ? 'bg-emerald-100 text-emerald-900' : 'bg-rose-100 text-rose-900'
                            }`}
                          >
                            {e.entry_type === 'income'
                              ? pickText('Income', 'आय', 'آمدن')
                              : pickText('Expense', 'व्यय', 'اخراجات')}
                          </span>
                        </td>
                        <td className="p-3">
                          <div className={`font-semibold text-slate-900 ${e.is_reversed ? 'line-through' : ''}`}>{e.title}</div>
                          {e.is_reversed && (
                            <span className="inline-block mt-0.5 text-[10px] px-1.5 py-0.5 rounded bg-amber-100 text-amber-900 font-bold">
                              REVERSED BY PRESIDENT: {e.reversal_reason}
                            </span>
                          )}
                          {e.reversal_of_entry_id && (
                            <span className="inline-block mt-0.5 text-[10px] px-1.5 py-0.5 rounded bg-blue-100 text-blue-900 font-bold">
                              IMMUTABLE REVERSAL COUNTER-ENTRY
                            </span>
                          )}
                        </td>
                        <td className={`p-3 font-semibold text-slate-600 ${fontClass}`}>
                          {ledgerCategoryLabel(e.category)}
                        </td>
                        <td className="p-3 font-bold tabular-nums">{formatCurrency(e.amount)}</td>
                        <td className="p-3 font-mono tabular-nums text-slate-500">{formatDate(e.date)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      )}

      {/* TAB: QR & BANK SETTINGS (RBAC LOCKED UNLESS PRESIDENT GRANTS) */}
      {activeTab === 'qr_config' && (
        <PresidentPaymentSettingsTab
          canEdit={Boolean(perms?.can_manage_payment_settings)}
          readOnlyReason={
            !perms?.can_manage_payment_settings
              ? pickText(
                  'Locked by Presidential RBAC: Payment QR & Bank Account changes require explicit President permission (`can_manage_payment_settings`).',
                  'अध्यक्षीय RBAC द्वारा लॉक: QR कोड व बैंक खाते बदलने हेतु अध्यक्ष की स्पष्ट अनुमति आवश्यक है।',
                  'صدارتی سیکیورٹی پالیسی: کیو آر کوڈ اور بینک اکاؤنٹس تبدیل کرنے کا اختیار صرف صدرِ محترم کی خصوصی منظوری سے مشروط ہے۔'
                )
              : undefined
          }
          onConfigUpdated={loadData}
        />
      )}

      {/* TAB: PUBLIC SHARING */}
      {activeTab === 'sharing' && selectedQr && (
        <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-sm space-y-6">
          <div className="border-b border-slate-100 pb-3 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
            <div>
              <h3 className={`text-xl font-bold text-slate-900 ${fontClass}`}>
                {pickText('Public QR & Banking Share Cards', 'सार्वजनिक QR व बैंक शेयर कार्ड्स', 'پبلک شیئرنگ و واٹس ایپ کارڈز')}
              </h3>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {(['zakat', 'imdad', 'fees', 'donations', 'educational_support'] as PaymentCategory[]).map(type => (
                <button
                  key={type}
                  type="button"
                  onClick={() => setShareType(type)}
                  className={`px-3 py-1.5 rounded-xl font-bold text-xs transition-colors ${fontClass} ${
                    shareType === type ? 'bg-blue-900 text-white shadow' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {categoryLabel(type)}
                </button>
              ))}
            </div>
          </div>

          {selectedQr.is_configured && selectedQr.is_active ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-start">
              <div className="flex justify-center w-full">
                <QRCodeCard
                  value={
                    selectedQr.upi_id
                      ? `upi://pay?pa=${encodeURIComponent(selectedQr.upi_id)}&pn=${encodeURIComponent(
                          selectedQr.account_title || 'JAMIA HASSAN BIN SABIT Trust'
                        )}&cu=INR`
                      : ''
                  }
                  qrImageUrl={selectedQr.qr_image_url}
                  title={selectedQr.title}
                  titleHi={selectedQr.title_hi}
                  titleUr={selectedQr.title_ur}
                  upiId={selectedQr.upi_id}
                  accountTitle={selectedQr.account_title}
                  accountNo={selectedQr.account_number}
                  bankName={selectedQr.bank_name}
                  ifscCode={selectedQr.ifsc_or_iban}
                  branchName={selectedQr.branch}
                  accountType={selectedQr.account_type}
                  badgeText={categoryLabel(selectedQr.type)}
                  badgeColor={selectedQr.type === 'zakat' ? 'emerald' : selectedQr.type === 'imdad' ? 'amber' : 'blue'}
                />
              </div>

              <div className="space-y-4">
                <pre className={`whitespace-pre-wrap text-slate-800 bg-slate-50 p-4 rounded-2xl border border-slate-200 text-xs font-medium ${fontClass}`}>
                  {shareText}
                </pre>

                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={handleCopyShareText}
                    className={`flex-1 py-2.5 px-4 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs flex items-center justify-center gap-2 shadow ${fontClass}`}
                  >
                    {copiedShare ? <Check className="w-4 h-4 text-amber-300" /> : <Copy className="w-4 h-4" />}
                    <span>{copiedShare ? t('copy_success') : pickText('Copy Message', 'संदेश कॉपी करें', 'پیغام کاپی کریں')}</span>
                  </button>

                  <a
                    href={`https://wa.me/?text=${encodeURIComponent(shareText)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center gap-2 shadow ${fontClass}`}
                  >
                    <Smartphone className="w-4 h-4" />
                    <span>WhatsApp</span>
                  </a>
                </div>
              </div>
            </div>
          ) : (
            <div className={`p-8 bg-amber-50 rounded-2xl border border-amber-200 text-center space-y-2 ${fontClass}`}>
              <Clock className="w-8 h-8 text-amber-700 mx-auto" />
              <p className="font-bold text-slate-900">{t('unconfigured_title')}</p>
              <p className="text-xs text-amber-900">{t('unconfigured_desc')}</p>
            </div>
          )}
        </div>
      )}

      {/* TAB: ZAKAT, IMDAD APPLICATIONS & POST-APPROVAL DISBURSEMENT */}
      {activeTab === 'zakat' && (
        <div className="space-y-6">
          <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-sm space-y-5">
            <div className="p-4 bg-amber-50 rounded-2xl border border-amber-200 text-xs text-amber-950 flex items-start gap-3">
              <ShieldCheck className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
              <div className={`space-y-1.5 leading-relaxed ${fontClass}`}>
                <span className="font-bold">{t('footer_shariah_notice')}</span>
                <p>
                  {pickText(policy.zakat_eligibility_rules_en, policy.zakat_eligibility_rules_hi, policy.zakat_eligibility_rules_ur)}
                </p>
                <div className="inline-flex items-center gap-1.5 font-bold text-rose-800 bg-white/80 px-2.5 py-1 rounded-lg border border-amber-300">
                  <Lock className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    {pickText(
                      'President-Exclusive Authority: Final approval/rejection of Zakat/Imdad requests and ledger reversals remain locked to the President. Accountant disbursement ceiling: ' + formatCurrency(policy.max_single_disbursement_inr),
                      'अध्यक्ष-विशिष्ट अधिकार: अंतिम स्वीकृति/अस्वीकृति केवल अध्यक्ष के पास सुरक्षित है। एकल वितरण सीमा: ' + formatCurrency(policy.max_single_disbursement_inr),
                      'صدارتی اختیار: زکوٰۃ و امداد کی حتمی منظوری یا استرداد صرف صدرِ جامعہ کے پاس ہے۔ ادائیگی کی حد: ' + formatCurrency(policy.max_single_disbursement_inr)
                    )}
                  </span>
                </div>
              </div>
            </div>

            {zakatFunds.length === 0 ? (
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-xs text-slate-600">
                {pickText(
                  'No live fund records are configured yet. Fund balances will appear here after they are added to the database.',
                  'अभी कोई लाइव फंड रिकॉर्ड कॉन्फ़िगर नहीं है। डेटाबेस में जोड़े जाने पर शेष राशि यहाँ दिखेगी।',
                  'ابھی کوئی لائیو فنڈ ریکارڈ موجود نہیں ہے۔ ڈیٹابیس میں شامل ہونے پر بقایا رقم یہاں ظاہر ہوگی۔'
                )}
              </div>
            ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {zakatFunds.map(fund => {
                const pct = fund.target_amount > 0 ? Math.min(100, Math.round((fund.balance / fund.target_amount) * 100)) : 0;
                return (
                  <div
                    key={fund.id}
                    className="p-6 rounded-2xl border border-slate-200 bg-slate-50/80 flex flex-col justify-between space-y-4"
                  >
                    <div className="space-y-2.5">
                      <h5 className={`font-bold text-sm sm:text-base text-slate-900 ${fontClass} leading-relaxed`}>
                        {pickText(fund.title, fund.title_hi, fund.title_ur)}
                      </h5>
                      <div className="text-xl font-extrabold text-emerald-800 tabular-nums">
                        {formatCurrency(fund.balance)}
                      </div>
                      <p className={`text-xs text-slate-600 ${fontClass} leading-relaxed`}>
                        {pickText(fund.description, fund.description_hi, fund.description_ur)}
                      </p>
                    </div>
                    <div className="space-y-1.5 pt-2 border-t border-slate-200">
                      <div className="flex justify-between text-[11px] text-slate-500 font-semibold tabular-nums">
                        <span>{formatPercent(pct, 0)}</span>
                        <span>{formatCurrency(fund.target_amount)}</span>
                      </div>
                      <div className="w-full h-1.5 bg-slate-200 rounded-full overflow-hidden">
                        <div className="h-1.5 bg-emerald-600 rounded-full" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
            )}
          </div>

          {/* Register Zakat / Imdad Application with Supporting Doc (Intake Workflow) */}
          <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-sm space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                  <HeartHandshake className="w-5 h-5 text-amber-600" />
                  <span>{pickText('Register Zakat / Imdad Application (For President Approval)', 'ज़कात / इमदाद आवेदन दर्ज करें', 'زکوٰۃ / امداد درخواست اندراج (برائے صدارتی منظوری)')}</span>
                </h3>
                <p className="text-xs text-slate-500">
                  {pickText(
                    'Applicant identity & phone numbers are privacy-masked in Bursar views.',
                    'लेखापाल दृश्य में आवेदक का पहचान पत्र व फ़ोन नंबर गोपनीय रखे जाते हैं।',
                    'دفترِ محاسب میں درخواست گزار کا شناختی کارڈ اور فون نمبر رازداری کے تحت مخفی رکھا جاتا ہے۔'
                  )}
                </p>
              </div>
            </div>

            {perms?.can_register_imdad_applications !== false && policy.allow_accountant_application_registration ? (
              <form onSubmit={handleRegisterImdad} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs bg-slate-50 p-4 rounded-2xl border border-slate-200 items-end">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Fund Head *</label>
                  <select
                    value={imdadIntakeForm.fund_type}
                    onChange={e => setImdadIntakeForm({ ...imdadIntakeForm, fund_type: e.target.value as 'zakat' | 'imdad' })}
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl font-semibold"
                  >
                    <option value="zakat">{t('cat_zakat')}</option>
                    <option value="imdad">{t('cat_imdad')}</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Applicant Name *</label>
                  <input
                    type="text"
                    required
                    value={imdadIntakeForm.applicant_name}
                    onChange={e => setImdadIntakeForm({ ...imdadIntakeForm, applicant_name: e.target.value })}
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Aadhaar / ID *</label>
                  <input
                    type="text"
                    required
                    value={imdadIntakeForm.cnic_or_id}
                    onChange={e => setImdadIntakeForm({ ...imdadIntakeForm, cnic_or_id: e.target.value })}
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Phone *</label>
                  <input
                    type="tel"
                    required
                    value={imdadIntakeForm.phone}
                    onChange={e => setImdadIntakeForm({ ...imdadIntakeForm, phone: e.target.value })}
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Category *</label>
                  <select
                    value={imdadIntakeForm.category}
                    onChange={e => setImdadIntakeForm({ ...imdadIntakeForm, category: e.target.value as any })}
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl"
                  >
                    <option value="student_scholarship">Student Scholarship</option>
                    <option value="monthly_ration">Monthly Ration</option>
                    <option value="medical_aid">Medical Aid</option>
                    <option value="widow_support">Widow Support</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Requested Amount (INR ₹) *</label>
                  <input
                    type="number"
                    required
                    min={100}
                    value={imdadIntakeForm.requested_amount}
                    onChange={e => setImdadIntakeForm({ ...imdadIntakeForm, requested_amount: parseInt(e.target.value, 10) || 1000 })}
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl font-bold"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Supporting Document Ref {policy.require_supporting_document ? '*' : ''}
                  </label>
                  <input
                    type="text"
                    required={policy.require_supporting_document}
                    placeholder="e.g., Medical-Slip-Ref-01.pdf"
                    value={imdadIntakeForm.supporting_doc_name}
                    onChange={e => setImdadIntakeForm({ ...imdadIntakeForm, supporting_doc_name: e.target.value })}
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl"
                  />
                </div>
                <div>
                  <button
                    type="submit"
                    className="w-full py-2 px-4 bg-blue-800 hover:bg-blue-900 text-white rounded-xl font-bold flex items-center justify-center gap-1.5"
                  >
                    <Plus className="w-4 h-4" />
                    <span>{pickText('Log for President Review', 'अध्यक्ष समीक्षा हेतु दर्ज करें', 'صدارتی جائزے کے لیے درج کریں')}</span>
                  </button>
                </div>
              </form>
            ) : (
              <div className="p-4 bg-amber-50 border border-amber-200 rounded-2xl text-xs text-amber-950 flex items-center gap-2">
                <Lock className="w-4 h-4 shrink-0" />
                <span>Accountant application registration is locked by President policy.</span>
              </div>
            )}

            {/* Zakat & Imdad Queue — Privacy Masked, Post-Approval Disbursement Only */}
            <div className="overflow-x-auto">
              <table className="w-full text-start text-xs border-collapse">
                <thead>
                  <tr className={`bg-slate-100 border-b border-slate-200 text-slate-700 font-bold ${fontClass}`}>
                    <th className="p-3">{pickText('Applicant (Privacy Masked)', 'आवेदक (गोपनीय)', 'درخواست گزار (محفوظ)')}</th>
                    <th className="p-3">{pickText('Fund & Doc', 'कोष व दस्तावेज़', 'فنڈ و دستاویز')}</th>
                    <th className="p-3">{pickText('Amount', 'राशि', 'رقم')}</th>
                    <th className="p-3">{pickText('Status', 'स्थिति', 'کیفیت')}</th>
                    <th className="p-3 text-center">{pickText('Authorized Action', 'अधिकृत कार्रवाई', 'مجاز عمل')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {imdadApps.map(app => (
                    <tr key={app.id} className="hover:bg-slate-50">
                      <td className="p-3">
                        <div className="font-bold text-slate-900">{app.applicant_name}</div>
                        <div className="text-[11px] font-mono text-slate-500">
                          ID: {app.cnic_or_id || '••••'} • {app.phone || '••••'}
                        </div>
                      </td>
                      <td className="p-3 space-y-1">
                        <span className={`px-2 py-0.5 rounded font-bold uppercase text-[10px] ${app.fund_type === 'zakat' ? 'bg-emerald-100 text-emerald-900' : 'bg-amber-100 text-amber-900'}`}>
                          {app.fund_type || 'imdad'}
                        </span>
                        {app.supporting_doc_name && (
                          <div className="flex items-center gap-1 text-[11px] text-slate-600">
                            <FileCheck2 className="w-3 h-3 text-emerald-700 shrink-0" />
                            <span>{app.supporting_doc_name}</span>
                          </div>
                        )}
                      </td>
                      <td className="p-3 font-bold text-emerald-800 tabular-nums">
                        {formatCurrency(app.approved_amount || app.requested_amount)}
                      </td>
                      <td className="p-3">
                        <span
                          className={`px-2.5 py-0.5 rounded-md text-[11px] font-bold uppercase ${
                            app.status === 'disbursed' || app.status === 'approved'
                              ? 'bg-emerald-100 text-emerald-800'
                              : app.status === 'rejected'
                              ? 'bg-rose-100 text-rose-800'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {app.status}
                        </span>
                        {app.president_decision_by && (
                          <div className="text-[10px] text-slate-500 mt-0.5">
                            President: {app.president_decision_by}
                          </div>
                        )}
                      </td>
                      <td className="p-3 text-center">
                        {app.status === 'submitted' && perms?.can_verify_payments && (
                          <div className="flex flex-col items-center gap-1">
                            <button
                              type="button"
                              onClick={() => handleVerifyImdadIntake(app.id)}
                              className="px-2.5 py-1 rounded bg-blue-700 hover:bg-blue-800 text-white text-[11px] font-bold"
                            >
                              {pickText('Verify Intake Docs', 'दस्तावेज़ सत्यापित करें', 'دستاویزات کی تصدیق')}
                            </button>
                            <span className="text-[10px] text-amber-800 font-semibold flex items-center gap-1">
                              <Lock className="w-3 h-3" /> President approval locked
                            </span>
                          </div>
                        )}
                        {app.status === 'verified' && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-50 border border-amber-200 text-amber-900 text-[11px] font-bold">
                            <Lock className="w-3 h-3 shrink-0" />
                            <span>{pickText('Awaiting President Approval', 'अध्यक्ष स्वीकृति प्रतीक्षित', 'صدارتی منظوری کا انتظار')}</span>
                          </span>
                        )}
                        {app.status === 'approved' && (
                          perms?.can_record_approved_disbursements !== false && policy.allow_accountant_disbursement_after_approval ? (
                            <button
                              type="button"
                              onClick={() => handleRecordApprovedDisbursement(app)}
                              className="px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-[11px] font-bold"
                            >
                              {pickText('Record Disbursement', 'वितरण दर्ज करें', 'ادائیگی درج کریں')}
                            </button>
                          ) : (
                            <span className="text-[11px] text-slate-500 inline-flex items-center gap-1">
                              <Lock className="w-3 h-3" /> Disbursement locked
                            </span>
                          )
                        )}
                        {app.status === 'disbursed' && (
                          <span className="text-[11px] font-mono text-emerald-800 font-bold">
                            {app.disbursement_reference || 'DISBURSED'}
                          </span>
                        )}
                        {app.status === 'rejected' && (
                          <span className="text-[11px] text-rose-700 font-semibold">Closed</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Reject Payment */}
      {rejectTarget && (
        <div dir={direction} className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className={`bg-white rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl border border-rose-200 ${fontClass}`}>
            <h4 className={`font-bold text-base text-rose-900 ${fontClass}`}>{t('reject_payment')}</h4>
            <form onSubmit={handleRejectPayment} className="space-y-3 text-xs">
              <textarea
                required
                minLength={3}
                rows={3}
                value={rejectReason}
                onChange={e => setRejectReason(e.target.value)}
                placeholder={t('rejection_reason_label')}
                className={`w-full p-3 bg-slate-50 border border-slate-300 rounded-xl ${fontClass}`}
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setRejectTarget(null)}
                  className={`px-4 py-2 border border-slate-300 rounded-xl font-semibold ${fontClass}`}
                >
                  {t('btn_cancel')}
                </button>
                <button type="submit" className={`px-4 py-2 bg-rose-700 text-white rounded-xl font-bold ${fontClass}`}>
                  {t('reject_payment')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Verified Receipt */}
      {receiptTarget && receiptTarget.status === 'verified' && (
        <div dir={direction} className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className={`bg-white rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl border-2 border-emerald-400 ${fontClass}`}>
            <div className="flex justify-between border-b pb-3">
              <div>
                <span className={`text-[10px] font-mono font-bold bg-emerald-100 text-emerald-900 px-2 py-0.5 rounded ${fontClass}`}>
                  {pickText('VERIFIED RECEIPT', 'सत्यापित रसीद', 'مصدقہ رسید')}
                </span>
                <h4
                  dir={language === 'ur' ? 'rtl' : direction}
                  lang={language}
                  className={`font-bold text-lg mt-1 ${language === 'ur' ? 'urdu-brand-name' : fontClass}`}
                >
                  {t('madrasa_name')}
                </h4>
                <p className="text-[11px] font-semibold text-emerald-900 flex flex-wrap items-center gap-1.5">
                  <span dir="ltr" lang="en" className="font-sans">JAMIA HASSAN BIN SABIT</span>
                  <span>•</span>
                  <span dir="rtl" lang="ur" className="urdu-brand-name-inline text-sm font-bold text-emerald-900">
                    جامعہ حسّان بن ثابتؓ
                  </span>
                </p>
                <p className={`text-[11px] text-slate-500 ${fontClass}`}>{t('institution_address_value')}</p>
                <p className={`text-[11px] text-slate-600 font-semibold ${fontClass}`}>{t('currency_full_name')}</p>
              </div>
              <span className="font-mono font-bold text-emerald-800 text-xs">{receiptTarget.receipt_number}</span>
            </div>
            <div className={`text-xs space-y-1.5 ${fontClass}`}>
              <div><strong>{pickText('Name:', 'नाम:', 'نام:')}</strong> {receiptTarget.donor_or_student_name}</div>
              <div><strong>{pickText('Amount:', 'राशि:', 'رقم:')}</strong> {formatCurrency(receiptTarget.amount)}</div>
              <div><strong>{pickText('UTR:', 'UTR:', 'ٹرانزیکشن نمبر:')}</strong> <span className="font-mono">{receiptTarget.transaction_id}</span></div>
              <div><strong>{pickText('Verified By:', 'सत्यापनकर्ता:', 'تصدیق کنندہ:')}</strong> {receiptTarget.verified_by}</div>
            </div>
            <div className="flex justify-end gap-2 pt-2 no-print">
              <button
                type="button"
                onClick={() => setReceiptTarget(null)}
                className={`px-4 py-2 border border-slate-300 rounded-xl text-xs font-semibold ${fontClass}`}
              >
                {t('btn_close')}
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className={`px-4 py-2 bg-emerald-800 text-white rounded-xl text-xs font-bold flex items-center gap-1 ${fontClass}`}
              >
                <Printer className="w-4 h-4" />
                <span>{t('print_receipt')}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Proof Screenshot (Fresh Signed URL) */}
      {proofTarget && proofModalUrl && (
        <div dir={direction} className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 space-y-4 shadow-2xl">
            <div className="flex justify-between items-center">
              <span className="font-bold text-sm">{proofTarget.donor_or_student_name} — {proofTarget.transaction_id}</span>
              <button
                type="button"
                onClick={() => {
                  setProofTarget(null);
                  setProofModalUrl('');
                }}
                className="w-8 h-8 rounded-full bg-slate-100 font-bold"
              >
                ✕
              </button>
            </div>
            <img
              src={proofModalUrl}
              alt="Payment proof"
              className="w-full max-h-[60vh] object-contain rounded-xl border border-slate-200"
            />
          </div>
        </div>
      )}
    </div>
  );
};
