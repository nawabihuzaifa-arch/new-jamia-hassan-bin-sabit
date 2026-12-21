import React, { useState, useEffect, useMemo } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { useAuth } from '../../context/AuthContext';
import { supabaseDataService } from '../../services/supabaseDataService';
import { getKolkataCurrentDate } from '../../utils/adScheduleUtils';
import { DEFAULT_ZAKAT_IMDAD_POLICIES } from '../../data/madrasaData';
import {
  AccountantPermissionConfig,
  FeeInvoice,
  FinancialLedgerEntry,
  ImdadApplication,
  PaymentAuditLog,
  PaymentCategory,
  PaymentRecord,
  QRPaymentConfig,
  ZakatFund,
  ZakatImdadPolicyConfig,
  ZakatRateConfig
} from '../../types';
import { PresidentPaymentSettingsTab } from './PresidentPaymentSettingsTab';
import {
  Coins,
  CreditCard,
  HeartHandshake,
  Receipt,
  CheckCircle,
  XCircle,
  Clock,
  FileText,
  Printer,
  Download,
  Search,
  Plus,
  ShieldCheck,
  QrCode,
  TrendingUp,
  TrendingDown,
  Wallet,
  Eye,
  Lock,
  BookOpen,
  Gift,
  BarChart3,
  AlertTriangle,
  RotateCcw,
  History,
  FileCheck2
} from 'lucide-react';

type FinanceSubTab =
  | 'overview'
  | 'fees'
  | 'payments'
  | 'funds'
  | 'ledger'
  | 'settings'
  | 'reports'
  | 'audit'
  | 'permissions';

export const FinanceDepartmentView: React.FC = () => {
  const { language, t, pickText, fontClass, direction, formatCurrency, formatNumber, formatDate, formatPercent, formatText } =
    useLanguage();
  const { role, profile } = useAuth();

  const [subTab, setSubTab] = useState<FinanceSubTab>('overview');
  const [notice, setNotice] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [readError, setReadError] = useState<string | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Core finance state
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [feeInvoices, setFeeInvoices] = useState<FeeInvoice[]>([]);
  const [ledgerEntries, setLedgerEntries] = useState<FinancialLedgerEntry[]>([]);
  const [qrConfigs, setQrConfigs] = useState<QRPaymentConfig[]>([]);
  const [imdadApps, setImdadApps] = useState<ImdadApplication[]>([]);
  const [zakatFunds, setZakatFunds] = useState<ZakatFund[]>([]);
  const [accountantPerms, setAccountantPerms] = useState<AccountantPermissionConfig | null>(null);
  const [zakatPolicies, setZakatPolicies] = useState<ZakatImdadPolicyConfig>(DEFAULT_ZAKAT_IMDAD_POLICIES);
  const [auditLogs, setAuditLogs] = useState<PaymentAuditLog[]>([]);
  const [auditSearch, setAuditSearch] = useState('');
  const [zakatRates, setZakatRates] = useState<ZakatRateConfig>({
    gold_rate_per_gram: 9500,
    silver_rate_per_gram: 115,
    nisab_gold_grams: 87.48,
    nisab_silver_grams: 612.36,
    currency: 'INR',
    updated_at: ''
  });
  const [zakatRateForm, setZakatRateForm] = useState({ gold: 9500, silver: 115 });

  // Payment filters & modals
  const [payStatusFilter, setPayStatusFilter] = useState<'all' | 'pending_verification' | 'verified' | 'rejected'>('all');
  const [payCatFilter, setPayCatFilter] = useState<'all' | PaymentCategory>('all');
  const [paySearch, setPaySearch] = useState('');
  const [rejectModalTarget, setRejectModalTarget] = useState<PaymentRecord | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [receiptModalTarget, setReceiptModalTarget] = useState<PaymentRecord | null>(null);
  const [proofModalTarget, setProofModalTarget] = useState<PaymentRecord | null>(null);
  const [proofModalUrl, setProofModalUrl] = useState<string>('');
  const [loadingProof, setLoadingProof] = useState<boolean>(false);

  // Direct Office Receipt Entry (Zakat / Imdad / Donations / Fees)
  const [showDirectReceipt, setShowDirectReceipt] = useState(false);
  const [directReceiptForm, setDirectReceiptForm] = useState({
    payment_type: 'zakat' as PaymentCategory,
    donor_or_student_name: '',
    contact_phone: '',
    amount: 5000,
    transaction_id: '',
    payment_method: 'cash' as 'qr_upi' | 'bank_transfer' | 'cash' | 'upi_manual',
    notes: ''
  });

  // Imdad application registration & disbursement modal
  const [newImdadForm, setNewImdadForm] = useState({
    applicant_name: '',
    cnic_or_id: '',
    phone: '',
    fund_type: 'zakat' as 'zakat' | 'imdad',
    category: 'student_scholarship' as ImdadApplication['category'],
    requested_amount: 12000,
    family_members: 4,
    supporting_doc_name: '',
    notes: ''
  });
  const [disburseModalTarget, setDisburseModalTarget] = useState<ImdadApplication | null>(null);
  const [disburseMode, setDisburseMode] = useState<'bank_transfer' | 'upi_qr' | 'cash' | 'cheque'>('bank_transfer');
  const [disburseRef, setDisburseRef] = useState('');

  // Fee management state
  const [feeSearch, setFeeSearch] = useState('');
  const [showCreateFeeForm, setShowCreateFeeForm] = useState(false);
  const [newFeeForm, setNewFeeForm] = useState({
    student_reg: '',
    student_name: '',
    amount: 2500,
    month_year: 'November 2026',
    due_date: getKolkataCurrentDate()
  });

  // Ledger state (immutable reversal workflow + category filter)
  const [ledgerTypeFilter, setLedgerTypeFilter] = useState<'all' | 'income' | 'expense'>('all');
  const [ledgerCatFilter, setLedgerCatFilter] = useState<string>('all');
  const [reversalModalTarget, setReversalModalTarget] = useState<FinancialLedgerEntry | null>(null);
  const [reversalReason, setReversalReason] = useState('');
  const [newLedgerForm, setNewLedgerForm] = useState({
    entry_type: 'expense' as 'income' | 'expense',
    category: 'utilities' as FinancialLedgerEntry['category'],
    title: '',
    amount: 5000,
    date: getKolkataCurrentDate(),
    payment_mode: 'bank_transfer' as FinancialLedgerEntry['payment_mode'],
    reference_no: '',
    notes: ''
  });

  // Report filters
  const [reportStart, setReportStart] = useState('2026-01-01');
  const [reportEnd, setReportEnd] = useState('2026-12-31');
  const [reportCategory, setReportCategory] = useState<'all' | PaymentCategory>('all');
  const [reportStatus, setReportStatus] = useState<'all' | 'pending_verification' | 'verified' | 'rejected'>('all');
  const [reportQuery, setReportQuery] = useState('');

  const actorName = profile?.full_name || 'President Finance Office';
  const actorRole = role || '';
  const actorContext = {
    actorUserId: profile?.id,
    actorIsActive: profile?.is_active
  };

  const loadAll = async () => {
    setIsRefreshing(true);
    setReadError(null);
    try {
      const readOpts = { throwOnError: true };
      const [p, inv, led, qrs, imd, perms, zRates, zPol, logs, legacy, funds] = await Promise.all([
        supabaseDataService.getPaymentRecords(undefined, readOpts),
        supabaseDataService.getFeeInvoices(readOpts),
        supabaseDataService.getFinancialLedgerEntries(readOpts),
        supabaseDataService.getQRPaymentConfigs(readOpts),
        supabaseDataService.getImdadApplications(undefined, readOpts),
        supabaseDataService.getAccountantPermissions(),
        supabaseDataService.getZakatRateConfig(),
        supabaseDataService.getZakatImdadPolicies(),
        supabaseDataService.getPaymentAuditLogs(readOpts),
        supabaseDataService.getLegacyFeePayments(),
        supabaseDataService.getZakatFunds()
      ]);
      setPayments(supabaseDataService.mergePaymentRecords(p, legacy));
      setZakatFunds(funds);
      setFeeInvoices(inv);
      setLedgerEntries(led);
      setQrConfigs(qrs);
      setImdadApps(imd);
      setAccountantPerms(perms);
      setZakatRates(zRates);
      setZakatPolicies(zPol);
      setAuditLogs(logs);
      setZakatRateForm({ gold: zRates.gold_rate_per_gram, silver: zRates.silver_rate_per_gram });
    } catch (err: any) {
      setReadError(err?.message || 'Finance data load failed.');
    } finally {
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const flashNotice = (msg: string) => {
    setNotice(msg);
    setErrorMsg(null);
    setTimeout(() => setNotice(null), 4500);
  };

  const flashError = (msg: string) => {
    setErrorMsg(msg);
    setNotice(null);
  };

  // Summary calculations
  const totalIncome = useMemo(
    () => ledgerEntries.filter(e => e.entry_type === 'income').reduce((acc, e) => acc + e.amount, 0),
    [ledgerEntries]
  );
  const totalExpense = useMemo(
    () => ledgerEntries.filter(e => e.entry_type === 'expense').reduce((acc, e) => acc + e.amount, 0),
    [ledgerEntries]
  );
  const netBalance = totalIncome - totalExpense;
  const pendingCount = payments.filter(p => p.status === 'pending_verification').length;
  const approvedCount = payments.filter(p => p.status === 'verified').length;
  const rejectedCount = payments.filter(p => p.status === 'rejected').length;

  const categoryTotals = useMemo(() => {
    const sums: Record<PaymentCategory, number> = {
      zakat: 0,
      imdad: 0,
      fees: 0,
      donations: 0,
      educational_support: 0
    };
    payments
      .filter(p => p.status === 'verified')
      .forEach(p => {
        sums[p.payment_type] = (sums[p.payment_type] || 0) + p.amount;
      });
    return sums;
  }, [payments]);

  // Payment actions
  const handleVerifyPayment = async (record: PaymentRecord) => {
    const res = await supabaseDataService.verifyPaymentRecord(
      record.id,
      actorName,
      undefined,
      actorRole,
      pickText('Verified by President Finance Office', 'अध्यक्षीय वित्त कार्यालय द्वारा सत्यापित', 'صدارتی دفترِ مالیات کی جانب سے تصدیق شدہ'),
      actorContext
    );
    if (res.success) {
      flashNotice(
        pickText(
          `Payment verified. Official Receipt ${res.receipt_number} issued and logged into Income Ledger.`,
          `भुगतान सत्यापित। आधिकारिक रसीद ${res.receipt_number} जारी की गई।`,
          `ادائیگی کی تصدیق ہوگئی۔ باضابطہ رسید ${res.receipt_number} جاری کر دی گئی۔`
        )
      );
      await loadAll();
    } else {
      flashError(res.error || t('msg_error'));
    }
  };

  const handleConfirmReject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rejectModalTarget) return;
    const res = await supabaseDataService.rejectPaymentRecord(
      rejectModalTarget.id,
      actorRole,
      actorName,
      rejectReason,
      actorContext
    );
    if (res.success) {
      setRejectModalTarget(null);
      setRejectReason('');
      flashNotice(
        pickText(
          'Payment marked as rejected with mandatory audit reason.',
          'अनिवार्य कारण के साथ भुगतान अस्वीकृत किया गया।',
          'ادائیگی معقول وجہ کے ساتھ مسترد کر دی گئی۔'
        )
      );
      await loadAll();
    } else {
      flashError(res.error || t('msg_error'));
    }
  };

  // Fee actions
  const handleFeeStatusChange = async (invoiceId: string, status: FeeInvoice['status']) => {
    const res = await supabaseDataService.updateFeeInvoiceStatus(
      invoiceId,
      status,
      actorRole,
      actorName,
      actorContext
    );
    if (res.success) {
      const statusLabel =
        status === 'paid'
          ? t('status_paid')
          : status === 'waived'
          ? t('status_waived')
          : status === 'overdue'
          ? t('status_overdue')
          : t('status_unpaid');
      flashNotice(
        pickText(
          `Fee challan ${invoiceId} updated to ${statusLabel}.`,
          `शुल्क चालान ${invoiceId} की स्थिति "${statusLabel}" पर अपडेट की गई।`,
          `فیس چالان ${invoiceId} کی حیثیت "${statusLabel}" کر دی گئی۔`
        )
      );
      await loadAll();
    } else {
      flashError(res.error || t('msg_error'));
    }
  };

  const handleCreateInvoice = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await supabaseDataService.createFeeInvoice(newFeeForm, actorRole, actorContext);
    if (res.success && res.invoice) {
      setShowCreateFeeForm(false);
      setNewFeeForm({
        student_reg: '',
        student_name: '',
        amount: 2500,
        month_year: 'November 2026',
        due_date: getKolkataCurrentDate()
      });
      flashNotice(
        pickText(
          `Fee invoice ${res.invoice.invoice_no} generated.`,
          `शुल्क चालान ${res.invoice.invoice_no} तैयार हो गया।`,
          `فیس چالان ${res.invoice.invoice_no} تیار ہوگیا۔`
        )
      );
      await loadAll();
    } else {
      flashError(res.error || t('msg_error'));
    }
  };

  // Fresh signed URL proof viewer
  const handleOpenProofModal = async (record: PaymentRecord) => {
    setLoadingProof(true);
    setErrorMsg(null);
    const res = await supabaseDataService.getPaymentProofSignedUrl(record, actorRole, actorContext);
    setLoadingProof(false);
    if (res.success && res.url) {
      setProofModalTarget(record);
      setProofModalUrl(res.url);
    } else {
      flashError(
        res.error ||
          pickText(
            'Unable to open payment proof image.',
            'भुगतान प्रमाण छवि खोलने में असमर्थ।',
            'ادائیگی کا ثبوت کھولنے میں ناکامی۔'
          )
      );
    }
  };

  // Zakat Rate Config Save (President only)
  const handleSaveZakatRates = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await supabaseDataService.updateZakatRateConfig(
      { gold_rate_per_gram: zakatRateForm.gold, silver_rate_per_gram: zakatRateForm.silver },
      actorRole,
      actorName,
      actorContext
    );
    if (res.success && res.config) {
      setZakatRates(res.config);
      flashNotice(
        pickText(
          `Zakat metal reference rates updated (Gold: ₹${zakatRateForm.gold}/g, Silver: ₹${zakatRateForm.silver}/g).`,
          `ज़कात धातु दरें अपडेट की गईं (सोना: ₹${zakatRateForm.gold}/ग्राम, चाँदी: ₹${zakatRateForm.silver}/ग्राम)।`,
          `زکوٰۃ سونا و چاندی کے سرکاری نرخ اپ ڈیٹ ہوگئے (سونا: ₹${zakatRateForm.gold}/گرام، چاندی: ₹${zakatRateForm.silver}/گرام)۔`
        )
      );
    } else {
      flashError(res.error || t('msg_error'));
    }
  };

  // Zakat & Imdad Governance Policy Save (President Controlled)
  const handleSaveZakatPolicies = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await supabaseDataService.updateZakatImdadPolicies(
      zakatPolicies,
      actorRole,
      actorName,
      actorContext
    );
    if (res.success && res.policies) {
      setZakatPolicies(res.policies);
      flashNotice(
        pickText(
          'Zakat & Imdad governance policies updated and logged in audit trail.',
          'ज़कात और इमदाद नीतियाँ अपडेट व ऑडिट लॉग में दर्ज की गईं।',
          'زکوٰۃ و امداد کی پالیسیاں اپ ڈیٹ اور آڈٹ لاگ میں محفوظ کر دی گئیں۔'
        )
      );
      await loadAll();
    } else {
      flashError(res.error || t('msg_error'));
    }
  };

  // Register New Zakat/Imdad Application
  const handleRegisterImdad = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await supabaseDataService.registerImdadApplication(
      newImdadForm,
      actorRole,
      actorName,
      actorContext
    );
    if (res.success) {
      setNewImdadForm({
        applicant_name: '',
        cnic_or_id: '',
        phone: '',
        fund_type: 'zakat',
        category: 'student_scholarship',
        requested_amount: 12000,
        family_members: 4,
        supporting_doc_name: '',
        notes: ''
      });
      flashNotice(
        pickText(
          'Application registered safely with supporting document reference.',
          'सहायक दस्तावेज़ के साथ आवेदन दर्ज किया गया।',
          'توثیقی دستاویز کے ساتھ درخواست محفوظ کر لی گئی۔'
        )
      );
      await loadAll();
    } else {
      flashError(res.error || t('msg_error'));
    }
  };

  // Direct Verified Receipt Entry
  const handleDirectReceipt = async (e: React.FormEvent) => {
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
        amount: 5000,
        transaction_id: '',
        payment_method: 'cash',
        notes: ''
      });
      setShowDirectReceipt(false);
      flashNotice(
        pickText(
          `Direct receipt ${res.receipt_number} issued and segregated in ledger.`,
          `प्रत्यक्ष रसीद ${res.receipt_number} जारी और पृथक बही में दर्ज हुई।`,
          `براہِ راست رسید ${res.receipt_number} جاری اور علیحدہ کھاتہ میں درج ہوگئی۔`
        )
      );
      await loadAll();
    } else {
      flashError(res.error || t('msg_error'));
    }
  };

  // Imdad Application Status Review (Verify / President Final Approve / Reject)
  const handleUpdateImdadStatus = async (
    applicationId: string,
    status: 'verified' | 'approved' | 'rejected'
  ) => {
    const res = await supabaseDataService.updateImdadApplicationStatus(
      applicationId,
      status,
      `${status === 'verified' ? 'Verified' : 'President Final Decision (' + status + ')'} by ${actorName}`,
      actorRole,
      actorName,
      actorContext
    );
    if (res.success) {
      flashNotice(
        pickText(
          `Application ${applicationId} updated to ${status.toUpperCase()}.`,
          `आवेदन ${applicationId} की स्थिति "${status}" पर अपडेट हुई।`,
          `درخواست ${applicationId} کی حیثیت "${status}" کر دی گئی۔`
        )
      );
      await loadAll();
    } else {
      flashError(res.error || t('msg_error'));
    }
  };

  // Record Disbursement (Strictly Post-Approval)
  const handleConfirmDisburse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!disburseModalTarget) return;
    const res = await supabaseDataService.disburseImdadApplication(
      {
        applicationId: disburseModalTarget.id,
        paymentMode: disburseMode,
        disbursementReference: disburseRef
      },
      actorRole,
      actorName,
      actorContext
    );
    if (res.success) {
      setDisburseModalTarget(null);
      setDisburseRef('');
      flashNotice(
        pickText(
          `Disbursement recorded cleanly (${res.ledgerEntry?.reference_no}) in segregated ledger.`,
          `वितरण पृथक बही में सुरक्षित रूप से दर्ज किया गया (${res.ledgerEntry?.reference_no})।`,
          `منظور شدہ ادائیگی علیحدہ کھاتہ میں درج کر دی گئی (${res.ledgerEntry?.reference_no})۔`
        )
      );
      await loadAll();
    } else {
      flashError(res.error || t('msg_error'));
    }
  };

  // Ledger actions
  const handleAddLedger = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await supabaseDataService.addFinancialLedgerEntry(
      newLedgerForm,
      actorRole,
      actorName,
      actorContext
    );
    if (res.success) {
      setNewLedgerForm({
        entry_type: 'expense',
        category: 'utilities',
        title: '',
        amount: 5000,
        date: getKolkataCurrentDate(),
        payment_mode: 'bank_transfer',
        reference_no: '',
        notes: ''
      });
      flashNotice(t('msg_success'));
      await loadAll();
    } else {
      flashError(res.error || t('msg_error'));
    }
  };

  // President-Authorized Financial Reversal with Mandatory Audit Reason
  const handleConfirmReversal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reversalModalTarget) return;
    const res = await supabaseDataService.reverseFinancialTransaction(
      { ledgerEntryId: reversalModalTarget.id, reason: reversalReason },
      actorRole,
      actorName,
      actorContext
    );
    if (res.success) {
      setReversalModalTarget(null);
      setReversalReason('');
      flashNotice(
        pickText(
          `Financial transaction reversed via immutable counter-entry ${res.reversalEntry?.reference_no}. Original audit record preserved.`,
          `अपरिवर्तनीय प्रति-प्रविष्टि ${res.reversalEntry?.reference_no} द्वारा लेन-देन उलट दिया गया।`,
          `مالیاتی اندراج بذریعہ جوابی اندراج ${res.reversalEntry?.reference_no} منسوخ کر دیا گیا اور اصل ریکارڈ محفوظ ہے۔`
        )
      );
      await loadAll();
    } else {
      flashError(res.error || t('msg_error'));
    }
  };

  // Permissions toggle
  const handleTogglePerm = async (key: keyof AccountantPermissionConfig, val: boolean) => {
    if (!accountantPerms) return;
    const res = await supabaseDataService.updateAccountantPermissions(
      { [key]: val },
      actorRole,
      actorName,
      actorContext
    );
    if (res.success && res.permissions) {
      setAccountantPerms(res.permissions);
      flashNotice(
        pickText(
          'Accountant RBAC permission updated.',
          'लेखापाल अनुमति सफलतापूर्वक अपडेट हुई।',
          'محاسب کے اختیارات کامیابی سے اپ ڈیٹ کر دیے گئے۔'
        )
      );
      await loadAll();
    } else {
      flashError(res.error || t('msg_error'));
    }
  };

  // Filtered collections
  const filteredPayments = useMemo(() => {
    return payments.filter(p => {
      if (payStatusFilter !== 'all' && p.status !== payStatusFilter) return false;
      if (payCatFilter !== 'all' && p.payment_type !== payCatFilter) return false;
      if (paySearch.trim()) {
        const q = paySearch.toLowerCase();
        return (
          p.donor_or_student_name.toLowerCase().includes(q) ||
          p.reference_number.toLowerCase().includes(q) ||
          p.transaction_id.toLowerCase().includes(q) ||
          (p.receipt_number && p.receipt_number.toLowerCase().includes(q))
        );
      }
      return true;
    });
  }, [payments, payStatusFilter, payCatFilter, paySearch]);

  const filteredFees = useMemo(() => {
    if (!feeSearch.trim()) return feeInvoices;
    const q = feeSearch.toLowerCase();
    return feeInvoices.filter(
      f =>
        (f.student_name || '').toLowerCase().includes(q) ||
        (f.student_reg || '').toLowerCase().includes(q) ||
        f.invoice_no.toLowerCase().includes(q)
    );
  }, [feeInvoices, feeSearch]);

  const filteredLedger = useMemo(() => {
    return ledgerEntries.filter(l => {
      if (ledgerTypeFilter !== 'all' && l.entry_type !== ledgerTypeFilter) return false;
      if (ledgerCatFilter !== 'all' && l.category !== ledgerCatFilter) return false;
      return true;
    });
  }, [ledgerEntries, ledgerTypeFilter, ledgerCatFilter]);

  const filteredAuditLogs = useMemo(() => {
    const q = auditSearch.trim().toLowerCase();
    if (!q) return auditLogs;
    return auditLogs.filter(
      log =>
        log.details.toLowerCase().includes(q) ||
        log.changed_by.toLowerCase().includes(q) ||
        log.action.toLowerCase().includes(q) ||
        log.payment_type.toLowerCase().includes(q)
    );
  }, [auditLogs, auditSearch]);

  const filteredReportPayments = useMemo(() => {
    return payments.filter(p => {
      if (reportStart && p.date < reportStart) return false;
      if (reportEnd && p.date > reportEnd) return false;
      if (reportCategory !== 'all' && p.payment_type !== reportCategory) return false;
      if (reportStatus !== 'all' && p.status !== reportStatus) return false;
      if (reportQuery.trim()) {
        const q = reportQuery.toLowerCase();
        return (
          p.donor_or_student_name.toLowerCase().includes(q) ||
          p.reference_number.toLowerCase().includes(q) ||
          p.transaction_id.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [payments, reportStart, reportEnd, reportCategory, reportStatus, reportQuery]);

  const handleExportCsv = () => {
    const header = [
      'Reference No',
      'Category',
      'Name',
      'Phone',
      'Amount',
      'Transaction ID',
      'Date',
      'Status',
      'Receipt No',
      'Rejection Reason'
    ];
    const rows = filteredReportPayments.map(p => [
      p.reference_number,
      p.payment_type,
      `"${p.donor_or_student_name.replace(/"/g, '""')}"`,
      p.contact_phone,
      String(p.amount),
      p.transaction_id,
      p.date,
      p.status,
      p.receipt_number || '',
      `"${(p.rejection_reason || '').replace(/"/g, '""')}"`
    ]);
    const csv = [header.join(','), ...rows.map(r => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `JHB-Finance-Report-${getKolkataCurrentDate()}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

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

  const imdadCategoryLabel = (cat: string): string => {
    const map: Record<string, string> = {
      ration: t('imdad_cat_ration'),
      monthly_ration: t('imdad_cat_ration'),
      medical: t('imdad_cat_medical'),
      medical_aid: t('imdad_cat_medical'),
      education: t('imdad_cat_education'),
      student_scholarship: t('imdad_cat_education'),
      orphan_support: t('imdad_cat_orphan_support'),
      widow_support: t('imdad_cat_orphan_support'),
      emergency: t('imdad_cat_emergency')
    };
    return map[cat] || cat.replace(/_/g, ' ');
  };

  const imdadStatusLabel = (status: string): string => {
    const map: Record<string, string> = {
      submitted: t('status_submitted'),
      verified: t('status_verified'),
      approved: t('status_approved'),
      disbursed: t('status_disbursed'),
      rejected: t('status_rejected')
    };
    return map[status] || status;
  };

  const statusBadge = (status: PaymentRecord['status']) => {
    if (status === 'verified') {
      return (
        <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-[11px] font-bold bg-emerald-100 text-emerald-900 ${fontClass}`}>
          <CheckCircle className="w-3 h-3" />
          <span>{t('status_verified')}</span>
        </span>
      );
    }
    if (status === 'rejected') {
      return (
        <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-[11px] font-bold bg-rose-100 text-rose-900 ${fontClass}`}>
          <XCircle className="w-3 h-3" />
          <span>{t('status_rejected')}</span>
        </span>
      );
    }
    return (
      <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-[11px] font-bold bg-amber-100 text-amber-900 ${fontClass}`}>
        <Clock className="w-3 h-3" />
        <span>{t('status_pending_verification')}</span>
      </span>
    );
  };

  const navItems: { id: FinanceSubTab; label: string; icon: React.FC<{ className?: string }>; badge?: number }[] = [
    { id: 'overview', label: t('fin_nav_overview'), icon: Wallet },
    { id: 'fees', label: t('fin_nav_fees'), icon: CreditCard },
    { id: 'payments', label: t('fin_nav_payments'), icon: Receipt, badge: pendingCount },
    { id: 'funds', label: t('fin_nav_funds'), icon: Coins },
    { id: 'ledger', label: t('fin_nav_ledger'), icon: FileText },
    { id: 'settings', label: t('fin_nav_settings'), icon: QrCode },
    { id: 'reports', label: t('fin_nav_reports'), icon: BarChart3 },
    { id: 'audit', label: t('fin_nav_audit_log'), icon: History },
    { id: 'permissions', label: t('fin_nav_permissions'), icon: ShieldCheck }
  ];

  return (
    <div dir={direction} className={`space-y-6 animate-in fade-in duration-300 ${fontClass}`}>
      {/* Department Header Banner */}
      <div className="bg-gradient-to-r from-emerald-950 via-slate-900 to-blue-950 text-white p-6 sm:p-8 rounded-3xl border-b-4 border-gold-400 shadow-xl space-y-2">
        <div className={`inline-flex items-center gap-2 text-gold-300 text-xs font-bold ${fontClass}`}>
          <Wallet className="w-4 h-4 text-gold-400" />
          <span>{pickText('PRESIDENTIAL FINANCE DEPARTMENT', 'अध्यक्षीय वित्त विभाग', 'صدارتی شعبۂ مالیات و خزانہ')}</span>
        </div>
        <h2 className={`text-2xl sm:text-3xl font-bold text-white ${fontClass}`}>{t('fin_dept_title')}</h2>
        <p className={`text-xs sm:text-sm text-slate-300 max-w-4xl leading-relaxed ${fontClass}`}>
          {t('fin_dept_subtitle')}
        </p>
        <div className="flex flex-wrap items-center gap-2 pt-1 text-[11px] font-semibold">
          <span className="px-2.5 py-1 rounded-lg bg-emerald-900/80 border border-emerald-700 text-amber-300">
            {t('currency_name_label')}: {t('currency_full_name')}
          </span>
          <span className="px-2.5 py-1 rounded-lg bg-slate-800/80 border border-slate-700 text-slate-200">
            {t('madrasa_name')} • {t('institution_address_value')}
          </span>
        </div>
      </div>

      {/* Notices */}
      {notice && (
        <div className={`p-3.5 bg-emerald-50 border border-emerald-300 text-emerald-950 rounded-2xl text-xs sm:text-sm flex items-center gap-2.5 shadow-xs ${fontClass}`}>
          <CheckCircle className="w-5 h-5 text-emerald-600 shrink-0" />
          <span>{notice}</span>
        </div>
      )}
      {errorMsg && (
        <div className={`p-3.5 bg-rose-50 border border-rose-300 text-rose-950 rounded-2xl text-xs sm:text-sm flex items-center justify-between gap-2 shadow-xs ${fontClass}`}>
          <div className="flex items-center gap-2.5">
            <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0" />
            <span>{errorMsg}</span>
          </div>
          <button type="button" onClick={() => setErrorMsg(null)} className="text-xs font-bold hover:underline">
            {t('btn_close')}
          </button>
        </div>
      )}

      {readError && (
        <div dir={direction} className={`p-3.5 bg-amber-50 border border-amber-300 text-amber-950 rounded-2xl text-xs sm:text-sm flex flex-wrap items-center justify-between gap-3 shadow-xs ${fontClass}`} role="alert">
          <div className="flex items-center gap-2.5">
            <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0" />
            <div>
              <div className="font-bold">{pickText('Finance data load failed', 'वित्त डेटा लोड नहीं हो सका', 'مالیاتی ڈیٹا لوڈ نہیں ہو سکا')}</div>
              <div className="text-[11px] opacity-80 break-words">{readError}</div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => loadAll()}
            disabled={isRefreshing}
            className="px-4 py-2 rounded-xl bg-amber-600 text-white font-bold text-xs hover:bg-amber-700 disabled:opacity-60"
          >
            {isRefreshing ? pickText('Retrying...', 'पुनः प्रयास...', 'دوبارہ کوشش...') : pickText('Retry', 'पुनः प्रयास करें', 'دوبارہ کوشش کریں')}
          </button>
        </div>
      )}

      {/* Sub-module Navigation Bar */}
      <div className="bg-white rounded-2xl border border-slate-200 p-2 shadow-xs flex flex-wrap gap-1.5">
        {navItems.map(item => {
          const Icon = item.icon;
          const active = subTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setSubTab(item.id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-colors ${fontClass} ${
                active
                  ? 'bg-emerald-850 text-white shadow-sm'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{item.label}</span>
              {item.badge !== undefined && item.badge > 0 && (
                <span className="px-1.5 py-0.5 text-[10px] font-mono rounded bg-amber-400 text-slate-950 font-extrabold tabular-nums">
                  {formatNumber(item.badge)}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* ================================================================ */}
      {/* SUB-TAB 1: FINANCE OVERVIEW, 17-MODULE HUB & ZAKAT RESERVE AUDIT */}
      {/* ================================================================ */}
      {subTab === 'overview' && (
        <div className="space-y-6">
          {/* Financial KPI Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-2">
              <div className="flex items-center justify-between">
                <span className={`text-xs font-semibold text-slate-500 ${fontClass}`}>{t('total_income')}</span>
                <TrendingUp className="w-5 h-5 text-emerald-600" />
              </div>
              <div className="text-2xl font-extrabold text-emerald-800 tabular-nums">{formatCurrency(totalIncome)}</div>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-2">
              <div className="flex items-center justify-between">
                <span className={`text-xs font-semibold text-slate-500 ${fontClass}`}>{t('total_expense')}</span>
                <TrendingDown className="w-5 h-5 text-rose-600" />
              </div>
              <div className="text-2xl font-extrabold text-rose-800 tabular-nums">{formatCurrency(totalExpense)}</div>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-2">
              <div className="flex items-center justify-between">
                <span className={`text-xs font-semibold text-slate-500 ${fontClass}`}>{t('net_balance')}</span>
                <Wallet className="w-5 h-5 text-blue-700" />
              </div>
              <div className="text-2xl font-extrabold text-slate-900 tabular-nums">{formatCurrency(netBalance)}</div>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-2">
              <div className="flex items-center justify-between">
                <span className={`text-xs font-semibold text-slate-500 ${fontClass}`}>{t('status_pending_verification')}</span>
                <Clock className="w-5 h-5 text-amber-600" />
              </div>
              <div className="text-2xl font-extrabold text-amber-700 tabular-nums">{formatNumber(pendingCount)}</div>
            </div>
          </div>

          {/* 5 Segregated Category Summary + Quick Access */}
          <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-xs space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
              <div>
                <h3 className={`text-lg font-bold text-slate-900 ${fontClass}`}>
                  {pickText(
                    '17-Module Financial Operations Hub',
                    '17-मॉड्यूल वित्तीय संचालन केंद्र',
                    'شعبۂ مالیات کے ۱۷ بنیادی شعبہ جات'
                  )}
                </h3>
                <p className={`text-xs text-slate-500 mt-1 ${fontClass}`}>
                  {pickText(
                    'Quick overview of verified inflows, active QR/bank channels, and direct navigation across all financial services.',
                    'सत्यापित भुगतानों, सक्रिय QR/बैंक चैनलों और सभी वित्तीय मॉड्यूल का त्वरित विवरण।',
                    'مصدقہ وصولیوں، فعال کیو آر و بینک چینلز اور تمام مالیاتی شعبہ جات کا فوری جائزہ۔'
                  )}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSubTab('settings')}
                className={`px-4 py-2 rounded-xl bg-emerald-850 hover:bg-emerald-900 text-white text-xs font-bold flex items-center gap-2 ${fontClass}`}
              >
                <QrCode className="w-4 h-4 text-gold-300" />
                <span>{t('fin_nav_settings')}</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              {(['zakat', 'imdad', 'fees', 'donations', 'educational_support'] as PaymentCategory[]).map(cat => {
                const cfg = qrConfigs.find(q => q.type === cat);
                const configured = cfg?.is_configured && cfg?.is_active;
                return (
                  <div key={cat} className="p-4 rounded-2xl border border-slate-200 bg-slate-50 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className={`text-xs font-bold text-slate-900 ${fontClass}`}>{categoryLabel(cat)}</span>
                    </div>
                    <div className="text-lg font-extrabold text-emerald-800 tabular-nums">
                      {formatCurrency(categoryTotals[cat])}
                    </div>
                    <div className="flex items-center justify-between text-[11px]">
                      <span className={configured ? 'text-emerald-700 font-bold' : 'text-amber-700 font-semibold'}>
                        {configured
                          ? pickText('Channel Active', 'चैनल सक्रिय', 'چینل فعال')
                          : pickText('Unconfigured', 'असेट', 'غیر ترتیب')}
                      </span>
                      <button
                        type="button"
                        onClick={() => setSubTab('settings')}
                        className="text-blue-700 font-semibold hover:underline"
                      >
                        {t('btn_edit')}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Spacious Financial & Zakat Reserve Audit (UI Fix Applied) */}
          <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-xs space-y-5">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div className="flex items-center gap-2.5">
                <Coins className="w-5 h-5 text-amber-600 shrink-0" />
                <h3 className={`text-lg font-bold text-slate-900 ${fontClass}`}>{t('zakat_reserve_audit')}</h3>
              </div>
              <span className={`text-[11px] font-bold px-2.5 py-1 rounded bg-emerald-50 text-emerald-800 border border-emerald-200 ${fontClass}`}>
                {pickText('100% Shariah Segregated', '100% शरई पृथक खाता', '۱۰۰٪ شرعی علیحدہ اکاؤنٹ')}
              </span>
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
                        <span>
                          {pickText('Target:', 'लक्ष्य:', 'ہدف:')} {formatCurrency(fund.target_amount)}
                        </span>
                      </div>
                      <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
                        <div className="h-2 bg-emerald-600 rounded-full" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
            )}
          </div>
        </div>
      )}

      {/* ================================================================ */}
      {/* SUB-TAB 2: STUDENT FEE MANAGEMENT */}
      {/* ================================================================ */}
      {subTab === 'fees' && (
        <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-xs space-y-6">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-slate-100 pb-4">
            <div>
              <h3 className={`text-lg font-bold text-slate-900 ${fontClass}`}>{t('fin_nav_fees')}</h3>
              <p className={`text-xs text-slate-500 mt-1 ${fontClass}`}>
                {pickText(
                  'Create fee challans, inspect due statuses, and reconcile student tuition fee records.',
                  'छात्र शुल्क चालान बनाएँ, बकाया स्थिति देखें व शुल्क अभिलेख अपडेट करें।',
                  'طلبہ فیس چالان تیار کریں اور ادا شدہ یا واجب الادا ریکارڈ اپ ڈیٹ کریں۔'
                )}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
              <div className="relative flex-1 sm:w-64">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute start-3 top-2.5" />
                <input
                  type="text"
                  value={feeSearch}
                  onChange={e => setFeeSearch(e.target.value)}
                  placeholder={t('btn_search')}
                  className="w-full ps-8 pe-3 py-1.5 bg-slate-50 border border-slate-300 rounded-xl text-xs"
                />
              </div>
              <button
                type="button"
                onClick={() => setShowCreateFeeForm(!showCreateFeeForm)}
                className={`px-3.5 py-2 bg-emerald-850 hover:bg-emerald-900 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 ${fontClass}`}
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{pickText('New Challan', 'नया चालान', 'نیا چالان')}</span>
              </button>
            </div>
          </div>

          {showCreateFeeForm && (
            <form onSubmit={handleCreateInvoice} className="p-4 bg-slate-50 rounded-2xl border border-slate-200 grid grid-cols-1 sm:grid-cols-5 gap-3 text-xs items-end">
              <div>
                <label className={`block font-semibold text-slate-700 mb-1 ${fontClass}`}>
                  {pickText('Reg No *', 'पंजीकरण संख्या *', 'رجسٹریشن نمبر *')}
                </label>
                <input
                  type="text"
                  required
                  value={newFeeForm.student_reg}
                  onChange={e => setNewFeeForm({ ...newFeeForm, student_reg: e.target.value })}
                  placeholder="JHB-2026-106"
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl font-mono"
                />
              </div>
              <div>
                <label className={`block font-semibold text-slate-700 mb-1 ${fontClass}`}>
                  {pickText('Student Name *', 'छात्र का नाम *', 'طالب علم کا نام *')}
                </label>
                <input
                  type="text"
                  required
                  value={newFeeForm.student_name}
                  onChange={e => setNewFeeForm({ ...newFeeForm, student_name: e.target.value })}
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
                  min={100}
                  value={newFeeForm.amount}
                  onChange={e => setNewFeeForm({ ...newFeeForm, amount: parseInt(e.target.value, 10) || 0 })}
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl font-bold"
                />
              </div>
              <div>
                <label className={`block font-semibold text-slate-700 mb-1 ${fontClass}`}>
                  {pickText('Month *', 'माह *', 'ماہ *')}
                </label>
                <input
                  type="text"
                  required
                  value={newFeeForm.month_year}
                  onChange={e => setNewFeeForm({ ...newFeeForm, month_year: e.target.value })}
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl"
                />
              </div>
              <button
                type="submit"
                className={`py-2 px-4 bg-emerald-800 hover:bg-emerald-900 text-white rounded-xl font-bold ${fontClass}`}
              >
                {t('btn_save')}
              </button>
            </form>
          )}

          <div className="overflow-x-auto">
            <table className="w-full text-start text-xs sm:text-sm border-collapse">
              <thead>
                <tr className={`bg-slate-100 border-b border-slate-200 text-slate-700 font-bold ${fontClass}`}>
                  <th className="p-3">{pickText('Invoice No', 'चालान नं', 'چالان نمبر')}</th>
                  <th className="p-3">{pickText('Student', 'छात्र', 'طالب علم')}</th>
                  <th className="p-3">{pickText('Month', 'माह', 'ماہ')}</th>
                  <th className="p-3">{pickText('Amount', 'राशि', 'رقم')}</th>
                  <th className="p-3">{pickText('Due Date', 'अंतिम तिथि', 'آخری تاریخ')}</th>
                  <th className="p-3">{pickText('Status', 'स्थिति', 'حالت')}</th>
                  <th className="p-3 text-center">{pickText('Action', 'कार्रवाई', 'عمل')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredFees.map(inv => (
                  <tr key={inv.id} className="hover:bg-slate-50">
                    <td className="p-3 font-mono font-bold text-blue-900">{formatText(inv.invoice_no)}</td>
                    <td className="p-3">
                      <div className="font-bold text-slate-900">{inv.student_name}</div>
                      <div className="text-[11px] font-mono text-slate-500">{formatText(inv.student_reg)}</div>
                    </td>
                    <td className="p-3 text-slate-700">{inv.month_year}</td>
                    <td className="p-3 font-bold text-slate-900 tabular-nums">{formatCurrency(inv.amount)}</td>
                    <td className="p-3 font-mono text-xs text-slate-500 tabular-nums">{formatDate(inv.due_date)}</td>
                    <td className="p-3">
                      <span
                        className={`px-2.5 py-0.5 rounded-md text-[11px] font-bold ${fontClass} ${
                          inv.status === 'paid'
                            ? 'bg-emerald-100 text-emerald-800'
                            : inv.status === 'waived'
                            ? 'bg-blue-100 text-blue-800'
                            : 'bg-rose-100 text-rose-800'
                        }`}
                      >
                        {inv.status === 'paid'
                          ? t('status_paid')
                          : inv.status === 'waived'
                          ? t('status_waived')
                          : inv.status === 'overdue'
                          ? t('status_overdue')
                          : t('status_unpaid')}
                      </span>
                    </td>
                    <td className="p-3 text-center">
                      <div className="flex items-center justify-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleFeeStatusChange(inv.id, inv.status === 'paid' ? 'unpaid' : 'paid')}
                          className={`px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-[11px] font-semibold ${fontClass}`}
                        >
                          {inv.status === 'paid'
                            ? pickText('Mark Unpaid', 'बकाया करें', 'واجب الادا کریں')
                            : pickText('Mark Paid', 'भुगतान पूर्ण', 'ادا شدہ کریں')}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleFeeStatusChange(inv.id, 'waived')}
                          className={`px-2.5 py-1 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-800 text-[11px] font-semibold ${fontClass}`}
                        >
                          {t('status_waived')}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ================================================================ */}
      {/* SUB-TAB 3: PAYMENT RECORDS, VERIFICATION, PENDING / APPROVED / REJECTED & RECEIPTS */}
      {/* ================================================================ */}
      {subTab === 'payments' && (
        <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-xs space-y-5">
          <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4 border-b border-slate-100 pb-4">
            <div>
              <h3 className={`text-lg font-bold text-slate-900 ${fontClass}`}>{t('fin_nav_payments')}</h3>
              <p className={`text-xs text-slate-500 mt-1 ${fontClass}`}>
                {pickText(
                  'All incoming payments remain Pending Verification until reviewed. Official printable receipts unlock strictly after approval.',
                  'सभी ऑनलाइन भुगतान सत्यापन होने तक लंबित रहते हैं। आधिकारिक रसीद केवल स्वीकृति के बाद खुलती है।',
                  'تمام موصولہ ادائیگیاں تصدیق تک زیرِ جائزہ رہتی ہیں۔ باضابطہ پرنٹ ایبل رسید صرف منظوری کے بعد جاری ہوتی ہے۔'
                )}
              </p>
            </div>

            <div className="relative w-full lg:w-72">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute start-3 top-2.5" />
              <input
                type="text"
                value={paySearch}
                onChange={e => setPaySearch(e.target.value)}
                placeholder={pickText('Search UTR, Ref, Name, Receipt...', 'UTR, संदर्भ, नाम खोजें...', 'حوالہ نمبر، نام یا ٹرانزیکشن تلاش...')}
                className="w-full ps-8 pe-3 py-1.5 bg-slate-50 border border-slate-300 rounded-xl text-xs"
              />
            </div>
          </div>

          {/* Status Filter Strip + Category Filter */}
          <div className="flex flex-col sm:flex-row justify-between gap-3 bg-slate-50 p-3.5 rounded-2xl border border-slate-200">
            <div className="flex flex-wrap gap-1.5 text-xs">
              {(
                [
                  { id: 'all', label: `${pickText('All', 'सभी', 'تمام')} (${formatNumber(payments.length)})` },
                  { id: 'pending_verification', label: `${t('status_pending_verification')} (${formatNumber(pendingCount)})` },
                  { id: 'verified', label: `${t('status_verified')} (${formatNumber(approvedCount)})` },
                  { id: 'rejected', label: `${t('status_rejected')} (${formatNumber(rejectedCount)})` }
                ] as const
              ).map(tab => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setPayStatusFilter(tab.id)}
                  className={`px-3 py-1.5 rounded-xl font-bold transition-colors ${fontClass} ${
                    payStatusFilter === tab.id ? 'bg-emerald-850 text-white shadow-xs' : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <select
              value={payCatFilter}
              onChange={e => setPayCatFilter(e.target.value as any)}
              className={`px-3 py-1.5 bg-white border border-slate-300 rounded-xl text-xs font-semibold w-full sm:w-auto max-w-full min-w-0 ${fontClass}`}
            >
              <option value="all">{pickText('All Categories', 'सभी श्रेणियां', 'تمام شعبہ جات')}</option>
              <option value="zakat">{t('cat_zakat')}</option>
              <option value="imdad">{t('cat_imdad')}</option>
              <option value="fees">{t('cat_fees')}</option>
              <option value="donations">{t('cat_donations')}</option>
              <option value="educational_support">{t('cat_educational_support')}</option>
            </select>
          </div>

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
                  <th className="p-3 text-center">{pickText('Verification & Receipt', 'सत्यापन व रसीद', 'تصدیق و رسید')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredPayments.map(p => (
                  <tr key={p.id} className="hover:bg-slate-50">
                    <td className="p-3">
                      <div className="font-mono font-bold text-slate-900 text-xs">{formatText(p.reference_number)}</div>
                      <div className="font-mono text-[11px] text-slate-500">UTR: {formatText(p.transaction_id)}</div>
                    </td>
                    <td className="p-3">
                      <span className={`px-2 py-0.5 rounded text-[11px] font-bold bg-slate-100 text-slate-800 ${fontClass}`}>
                        {categoryLabel(p.payment_type)}
                      </span>
                    </td>
                    <td className="p-3">
                      <div className="font-bold text-slate-900">{p.donor_or_student_name}</div>
                      <div className="text-[11px] font-mono text-slate-500">{p.contact_phone?.trim() ? formatText(p.contact_phone) : '—'}</div>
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
                              : pickText('View Proof Screenshot', 'रसीद स्क्रीनशॉट देखें', 'ثبوت اسکرین شاٹ دیکھیں')}
                          </span>
                        </button>
                      )}
                    </td>
                    <td className="p-3 font-extrabold text-emerald-800 tabular-nums">{formatCurrency(p.amount)}</td>
                    <td className="p-3 font-mono text-xs text-slate-600 tabular-nums">{formatDate(p.date)}</td>
                    <td className="p-3 space-y-1">
                      {statusBadge(p.status)}
                      {p.status === 'rejected' && p.rejection_reason && (
                        <div className="text-[11px] text-rose-700 max-w-[200px] leading-snug">
                          {p.rejection_reason}
                        </div>
                      )}
                    </td>
                    <td className="p-3 text-center">
                      {p.status === 'pending_verification' ? (
                        <div className="flex flex-wrap items-center justify-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleVerifyPayment(p)}
                            className={`px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-[11px] font-bold flex items-center gap-1 ${fontClass}`}
                          >
                            <CheckCircle className="w-3.5 h-3.5" />
                            <span>{t('issue_receipt')}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setRejectModalTarget(p);
                              setRejectReason('');
                            }}
                            className={`px-2.5 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-800 border border-rose-200 text-[11px] font-bold flex items-center gap-1 ${fontClass}`}
                          >
                            <XCircle className="w-3.5 h-3.5" />
                            <span>{t('reject_payment')}</span>
                          </button>
                        </div>
                      ) : p.status === 'verified' ? (
                        <div className="space-y-1">
                          <div className="font-mono text-[11px] font-bold text-emerald-800">{p.receipt_number}</div>
                          <button
                            type="button"
                            onClick={() => setReceiptModalTarget(p)}
                            className={`px-3 py-1 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-900 border border-blue-200 text-[11px] font-bold inline-flex items-center gap-1 ${fontClass}`}
                          >
                            <Printer className="w-3 h-3" />
                            <span>{t('print_receipt')}</span>
                          </button>
                        </div>
                      ) : (
                        <span className="text-[11px] text-slate-400 font-mono">
                          {pickText('No Receipt Issued', 'रसीद जारी नहीं', 'رسید جاری نہیں')}
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
                {filteredPayments.length === 0 && (
                  <tr>
                    <td colSpan={7} className="p-8 text-center text-xs text-slate-500">
                      {pickText('No payment records match the selected filters.', 'चयनित फ़िल्टर से कोई भुगतान रिकॉर्ड नहीं मिला।', 'منتخب کردہ فلٹر کے مطابق کوئی ریکارڈ نہیں ملا۔')}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ================================================================ */}
      {/* SUB-TAB 4: ZAKAT, IMDAD, DONATIONS & EDUCATIONAL SUPPORT FUNDS */}
      {/* ================================================================ */}
      {subTab === 'funds' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-5 rounded-2xl bg-emerald-50 border border-emerald-200 space-y-1.5">
              <div className="flex items-center gap-2 text-emerald-900 font-bold text-xs">
                <Coins className="w-4 h-4 text-emerald-700" />
                <span className={fontClass}>{t('cat_zakat')}</span>
              </div>
              <div className="text-2xl font-extrabold text-emerald-950 tabular-nums">
                {formatCurrency(categoryTotals.zakat)}
              </div>
              <p className={`text-[11px] text-emerald-800 ${fontClass}`}>
                {pickText('Verified Zakat Receipts (INR Ledger)', 'सत्यापित ज़कात प्राप्तियां (INR)', 'تصدیق شدہ زکوٰۃ وصولیاں (INR)')}
              </p>
            </div>

            <div className="p-5 rounded-2xl bg-amber-50 border border-amber-200 space-y-1.5">
              <div className="flex items-center gap-2 text-amber-950 font-bold text-xs">
                <HeartHandshake className="w-4 h-4 text-amber-700" />
                <span className={fontClass}>{t('cat_imdad')}</span>
              </div>
              <div className="text-2xl font-extrabold text-amber-950 tabular-nums">
                {formatCurrency(categoryTotals.imdad)}
              </div>
              <p className={`text-[11px] text-amber-900 ${fontClass}`}>
                {pickText('Verified Imdad Contributions (INR)', 'सत्यापित इमदाद प्राप्तियां (INR)', 'تصدیق شدہ امدادی رقوم (INR)')}
              </p>
            </div>

            <div className="p-5 rounded-2xl bg-teal-50 border border-teal-200 space-y-1.5">
              <div className="flex items-center gap-2 text-teal-950 font-bold text-xs">
                <Gift className="w-4 h-4 text-teal-700" />
                <span className={fontClass}>{t('cat_donations')}</span>
              </div>
              <div className="text-2xl font-extrabold text-teal-950 tabular-nums">
                {formatCurrency(categoryTotals.donations)}
              </div>
              <p className={`text-[11px] text-teal-900 ${fontClass}`}>
                {pickText('General Sadaqah & institutional upkeep', 'सामान्य सदक़ा व संस्थागत रखरखाव', 'عام عطیات و ادارہ جاتی اخراجات')}
              </p>
            </div>

            <div className="p-5 rounded-2xl bg-purple-50 border border-purple-200 space-y-1.5">
              <div className="flex items-center gap-2 text-purple-950 font-bold text-xs">
                <BookOpen className="w-4 h-4 text-purple-700" />
                <span className={fontClass}>{t('cat_educational_support')}</span>
              </div>
              <div className="text-2xl font-extrabold text-purple-950 tabular-nums">
                {formatCurrency(categoryTotals.educational_support)}
              </div>
              <p className={`text-[11px] text-purple-900 ${fontClass}`}>
                {pickText('Islamic books, library & research grants', 'इस्लामी पुस्तकें व पुस्तकालय अनुदान', 'کتب خانہ، نصابی کتب و علمی معاونت')}
              </p>
            </div>
          </div>

          {/* President Zakat Nisab Reference Rate Settings (INR/g) */}
          <div className="bg-white rounded-3xl border border-emerald-200 p-6 shadow-xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <div>
                <h3 className={`text-base font-bold text-slate-900 ${fontClass}`}>
                  {pickText(
                    'Zakat Nisab Metal Reference Rates (INR per gram)',
                    'ज़कात निसाब धातु संदर्भ दरें (₹ प्रति ग्राम)',
                    'نصابِ زکوٰۃ: سونا و چاندی کے سرکاری نرخ (INR فی گرام)'
                  )}
                </h3>
                <p className="text-xs text-slate-500">
                  {pickText(
                    'Used dynamically by the public Shariah Zakat Calculator.',
                    'सार्वजनिक शरई ज़कात कैलकुलेटर द्वारा स्वतः उपयोग किया जाता है।',
                    'عوامی زکوٰۃ کیلکولیٹر ان سرکاری نرخوں کے مطابق حساب کرتا ہے۔'
                  )}
                </p>
              </div>
              {zakatRates.updated_at && (
                <span className="text-[11px] text-emerald-800 font-mono bg-emerald-50 px-2.5 py-1 rounded border border-emerald-200">
                  {pickText('Updated:', 'अद्यतन:', 'تازہ ترین:')} {formatDate(zakatRates.updated_at)}
                </span>
              )}
            </div>

            <form onSubmit={handleSaveZakatRates} className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  {pickText('Gold Rate (₹ / gram)', 'सोना दर (₹ / ग्राम)', 'سونے کا نرخ (₹ / گرام)')}
                </label>
                <input
                  type="number"
                  min={1}
                  required
                  value={zakatRateForm.gold}
                  onChange={e => setZakatRateForm({ ...zakatRateForm, gold: Number(e.target.value) || 0 })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-mono font-bold"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  {pickText('Silver Rate (₹ / gram)', 'चाँदी दर (₹ / ग्राम)', 'چاندی کا نرخ (₹ / گرام)')}
                </label>
                <input
                  type="number"
                  min={1}
                  required
                  value={zakatRateForm.silver}
                  onChange={e => setZakatRateForm({ ...zakatRateForm, silver: Number(e.target.value) || 0 })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-mono font-bold"
                />
              </div>
              <button
                type="submit"
                disabled={actorRole.toLowerCase() !== 'president'}
                className="py-2 px-4 bg-emerald-800 hover:bg-emerald-900 text-white rounded-xl font-bold disabled:opacity-40"
              >
                {pickText('Save INR Zakat Rates', 'INR ज़कात दरें सहेजें', 'زکوٰۃ نرخ محفوظ کریں')}
              </button>
            </form>
          </div>

          {/* President Zakat & Imdad Governance Policies & Approval Settings */}
          <div className="bg-white rounded-3xl border border-amber-300 p-6 shadow-xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <div>
                <h3 className={`text-base font-bold text-slate-900 flex items-center gap-2 ${fontClass}`}>
                  <ShieldCheck className="w-5 h-5 text-emerald-700" />
                  <span>{pickText('Zakat & Imdad Governance Policies (President Authority)', 'ज़कात और इमदाद नीति एवं अनुमोदन नियम', 'زکوٰۃ و امداد پالیسی و منظوری کے قواعد (صدارتی اختیار)')}</span>
                </h3>
                <p className="text-xs text-slate-500">
                  {pickText(
                    'Configure eligibility rules, supporting document requirements, single-disbursement caps, and post-approval disbursement authority.',
                    'पात्रता नियम, सहायक दस्तावेज़ आवश्यकता, एकल वितरण सीमा और स्वीकृति नियम निर्धारित करें।',
                    'اہلیت کے قواعد، دستاویزی ثبوت، ادائیگی کی حد اور منظوری کے ضوابط متعین کریں۔'
                  )}
                </p>
              </div>
              <span className="text-[11px] font-mono bg-amber-50 text-amber-900 px-2.5 py-1 rounded-lg border border-amber-200">
                President Approval Mandatory: {zakatPolicies.require_president_final_approval ? 'ON' : 'OFF'}
              </span>
            </div>

            <form onSubmit={handleSaveZakatPolicies} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 bg-slate-50 p-4 rounded-2xl border border-slate-200">
                <label className="flex items-center gap-2 font-semibold text-slate-800 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={zakatPolicies.require_president_final_approval}
                    onChange={e => setZakatPolicies({ ...zakatPolicies, require_president_final_approval: e.target.checked })}
                    className="w-4 h-4 text-emerald-700 rounded"
                  />
                  <span>President Final Approval Mandatory</span>
                </label>

                <label className="flex items-center gap-2 font-semibold text-slate-800 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={zakatPolicies.require_supporting_document}
                    onChange={e => setZakatPolicies({ ...zakatPolicies, require_supporting_document: e.target.checked })}
                    className="w-4 h-4 text-emerald-700 rounded"
                  />
                  <span>Require Supporting Document</span>
                </label>

                <label className="flex items-center gap-2 font-semibold text-slate-800 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={zakatPolicies.allow_accountant_disbursement_after_approval}
                    onChange={e => setZakatPolicies({ ...zakatPolicies, allow_accountant_disbursement_after_approval: e.target.checked })}
                    className="w-4 h-4 text-emerald-700 rounded"
                  />
                  <span>Allow Accountant Post-Approval Disbursement</span>
                </label>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Accountant Cap (INR ₹)</label>
                  <input
                    type="number"
                    min={500}
                    value={zakatPolicies.max_single_disbursement_inr}
                    onChange={e => setZakatPolicies({ ...zakatPolicies, max_single_disbursement_inr: Number(e.target.value) || 50000 })}
                    className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-xl font-mono font-bold"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Zakat Eligibility Policy (English)</label>
                  <textarea
                    rows={2}
                    value={zakatPolicies.zakat_eligibility_rules_en}
                    onChange={e => setZakatPolicies({ ...zakatPolicies, zakat_eligibility_rules_en: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">ज़कात पात्रता नियम (हिंदी)</label>
                  <textarea
                    rows={2}
                    value={zakatPolicies.zakat_eligibility_rules_hi}
                    onChange={e => setZakatPolicies({ ...zakatPolicies, zakat_eligibility_rules_hi: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">شرائطِ زکوٰۃ (اردو)</label>
                  <textarea
                    rows={2}
                    dir="rtl"
                    value={zakatPolicies.zakat_eligibility_rules_ur}
                    onChange={e => setZakatPolicies({ ...zakatPolicies, zakat_eligibility_rules_ur: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-urdu"
                  />
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  className="px-5 py-2 bg-emerald-850 hover:bg-emerald-900 text-white rounded-xl font-bold shadow-xs"
                >
                  {pickText('Save Governance Policies', 'नीतियां सहेजें', 'پالیسیاں محفوظ کریں')}
                </button>
              </div>
            </form>
          </div>

          {/* Direct Office Receipt Entry + Imdad Application Intake */}
          <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
              <div>
                <h3 className={`text-base font-bold text-slate-900 ${fontClass}`}>
                  {pickText('Direct Office Intake & Zakat/Imdad Application Registration', 'प्रत्यक्ष रसीद व इमदाद आवेदन पंजीकरण', 'براہِ راست وصولی اور زکوٰۃ / امداد درخواست اندراج')}
                </h3>
                <p className="text-xs text-slate-500">
                  {pickText(
                    'Issue immediate verified INR receipts for Zakat/Imdad/Donations or log new aid requests with supporting documents.',
                    'ज़कात/इमदाद/दान की प्रत्यक्ष रसीद जारी करें या सहायक दस्तावेज़ के साथ नया सहायता आवेदन दर्ज करें।',
                    'زکوٰۃ، امداد اور عطیات کی براہِ راست رسید جاری کریں یا دستاویزی ثبوت کے ساتھ نئی درخواست درج کریں۔'
                  )}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowDirectReceipt(!showDirectReceipt)}
                className="px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold flex items-center gap-1.5"
              >
                <Plus className="w-4 h-4" />
                <span>{pickText('Enter Received Donation / Zakat', 'प्रत्यक्ष ज़कात / दान रसीद दर्ज करें', 'وصول شدہ زکوٰۃ / عطیہ درج کریں')}</span>
              </button>
            </div>

            {showDirectReceipt && (
              <form onSubmit={handleDirectReceipt} className="p-4 bg-emerald-50/70 border border-emerald-200 rounded-2xl grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs items-end">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Fund Head *</label>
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
                  <label className="block font-semibold text-slate-700 mb-1">Donor / Payer Name *</label>
                  <input
                    type="text"
                    required
                    value={directReceiptForm.donor_or_student_name}
                    onChange={e => setDirectReceiptForm({ ...directReceiptForm, donor_or_student_name: e.target.value })}
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Amount (INR ₹) *</label>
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
                  <label className="block font-semibold text-slate-700 mb-1">Voucher / UTR Ref *</label>
                  <input
                    type="text"
                    required
                    value={directReceiptForm.transaction_id}
                    onChange={e => setDirectReceiptForm({ ...directReceiptForm, transaction_id: e.target.value })}
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Phone</label>
                  <input
                    type="tel"
                    value={directReceiptForm.contact_phone}
                    onChange={e => setDirectReceiptForm({ ...directReceiptForm, contact_phone: e.target.value })}
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Method</label>
                  <select
                    value={directReceiptForm.payment_method}
                    onChange={e => setDirectReceiptForm({ ...directReceiptForm, payment_method: e.target.value as any })}
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl"
                  >
                    <option value="cash">Cash Counter</option>
                    <option value="bank_transfer">Bank Transfer</option>
                    <option value="qr_upi">UPI / QR</option>
                  </select>
                </div>
                <div className="sm:col-span-2 flex justify-end gap-2">
                  <button type="button" onClick={() => setShowDirectReceipt(false)} className="px-4 py-2 bg-white border border-slate-300 rounded-xl font-semibold">
                    {t('btn_cancel')}
                  </button>
                  <button type="submit" className="px-5 py-2 bg-emerald-800 text-white rounded-xl font-bold">
                    {pickText('Record & Issue Receipt', 'रसीद जारी करें', 'رسید جاری کریں')}
                  </button>
                </div>
              </form>
            )}

            <form onSubmit={handleRegisterImdad} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs bg-slate-50 p-4 rounded-2xl border border-slate-200 items-end">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Fund Head *</label>
                <select
                  value={newImdadForm.fund_type}
                  onChange={e => setNewImdadForm({ ...newImdadForm, fund_type: e.target.value as 'zakat' | 'imdad' })}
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
                  value={newImdadForm.applicant_name}
                  onChange={e => setNewImdadForm({ ...newImdadForm, applicant_name: e.target.value })}
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Aadhaar / ID *</label>
                <input
                  type="text"
                  required
                  value={newImdadForm.cnic_or_id}
                  onChange={e => setNewImdadForm({ ...newImdadForm, cnic_or_id: e.target.value })}
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Phone *</label>
                <input
                  type="tel"
                  required
                  value={newImdadForm.phone}
                  onChange={e => setNewImdadForm({ ...newImdadForm, phone: e.target.value })}
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Category *</label>
                <select
                  value={newImdadForm.category}
                  onChange={e => setNewImdadForm({ ...newImdadForm, category: e.target.value as any })}
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl"
                >
                  <option value="student_scholarship">Student Scholarship</option>
                  <option value="monthly_ration">Monthly Ration</option>
                  <option value="medical_aid">Medical Aid</option>
                  <option value="widow_support">Widow Support</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Amount (INR ₹) *</label>
                <input
                  type="number"
                  required
                  min={100}
                  value={newImdadForm.requested_amount}
                  onChange={e => setNewImdadForm({ ...newImdadForm, requested_amount: parseInt(e.target.value, 10) || 1000 })}
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl font-bold"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Supporting Document Ref {zakatPolicies.require_supporting_document ? '*' : ''}
                </label>
                <input
                  type="text"
                  required={zakatPolicies.require_supporting_document}
                  placeholder="e.g., Certificate-2026.pdf"
                  value={newImdadForm.supporting_doc_name}
                  onChange={e => setNewImdadForm({ ...newImdadForm, supporting_doc_name: e.target.value })}
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl"
                />
              </div>
              <div>
                <button
                  type="submit"
                  className="w-full py-2 px-4 bg-amber-600 hover:bg-amber-700 text-white rounded-xl font-bold flex items-center justify-center gap-1.5"
                >
                  <Plus className="w-4 h-4" />
                  <span>{pickText('Register Application', 'आवेदन दर्ज करें', 'درخواست درج کریں')}</span>
                </button>
              </div>
            </form>
          </div>

          {/* Imdad Welfare Requests Register with President Final Approval & Post-Approval Disbursement */}
          <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-xs space-y-4">
            <h3 className={`text-lg font-bold text-slate-900 ${fontClass}`}>
              {pickText('Zakat & Imdad Applications Register (President Final Approval Workflow)', 'ज़कात व इमदाद आवेदन रजिस्टर', 'درخواست ہائے زکوٰۃ و امداد (صدارتی منظوری و ادائیگی)')}
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-start text-xs sm:text-sm border-collapse">
                <thead>
                  <tr className={`bg-slate-100 border-b border-slate-200 text-slate-700 font-bold ${fontClass}`}>
                    <th className="p-3">{pickText('Applicant', 'आवेदक', 'درخواست گزار')}</th>
                    <th className="p-3">{pickText('Fund & Document', 'कोष व दस्तावेज़', 'فنڈ و دستاویز')}</th>
                    <th className="p-3">{pickText('Requested Amount', 'अपेक्षित राशि', 'مطلوبہ رقم')}</th>
                    <th className="p-3">{pickText('Family', 'परिवार सदस्य', 'افرادِ خانہ')}</th>
                    <th className="p-3">{pickText('Status & Audit', 'स्थिति व निर्णय', 'کیفیت و فیصلہ')}</th>
                    <th className="p-3 text-center">{pickText('Decision / Disbursement', 'निर्णय व वितरण', 'فیصلہ و ادائیگی')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {imdadApps.map(app => (
                    <tr key={app.id} className="hover:bg-slate-50">
                      <td className="p-3">
                        <div className="font-bold text-slate-900">{app.applicant_name}</div>
                        <div className="text-[11px] font-mono text-slate-500">
                          {app.phone || '—'} • {app.cnic_or_id || '—'}
                        </div>
                      </td>
                      <td className={`p-3 text-xs space-y-1 ${fontClass}`}>
                        <div className="flex items-center gap-1.5">
                          <span className={`px-2 py-0.5 rounded font-bold uppercase text-[10px] ${app.fund_type === 'zakat' ? 'bg-emerald-100 text-emerald-900' : 'bg-amber-100 text-amber-900'}`}>
                            {app.fund_type || 'imdad'}
                          </span>
                          <span className="font-semibold text-slate-700">{imdadCategoryLabel(app.category)}</span>
                        </div>
                        {app.supporting_doc_name && (
                          <div className="flex items-center gap-1 text-[11px] text-emerald-800">
                            <FileCheck2 className="w-3.5 h-3.5 shrink-0" />
                            <span>{app.supporting_doc_name}</span>
                          </div>
                        )}
                      </td>
                      <td className="p-3 font-bold text-emerald-800 tabular-nums">
                        {formatCurrency(app.approved_amount || app.requested_amount)}
                      </td>
                      <td className="p-3 tabular-nums">{formatNumber(app.family_members)}</td>
                      <td className="p-3 space-y-1">
                        <span className={`px-2.5 py-0.5 rounded-md text-[11px] font-bold ${fontClass} ${
                          app.status === 'disbursed' || app.status === 'approved'
                            ? 'bg-emerald-100 text-emerald-800'
                            : app.status === 'rejected'
                            ? 'bg-rose-100 text-rose-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}>
                          {imdadStatusLabel(app.status)}
                        </span>
                        {app.president_decision_by && (
                          <div className="text-[10px] text-slate-600">
                            President: {app.president_decision_by}
                          </div>
                        )}
                        {app.disbursement_reference && (
                          <div className="text-[10px] font-mono text-emerald-800">
                            {app.disbursement_reference}
                          </div>
                        )}
                      </td>
                      <td className="p-3 text-center">
                        <div className="flex flex-wrap items-center justify-center gap-1">
                          {app.status === 'submitted' && (
                            <button
                              type="button"
                              onClick={() => handleUpdateImdadStatus(app.id, 'verified')}
                              className="px-2 py-1 rounded bg-blue-700 hover:bg-blue-800 text-white text-[11px] font-bold"
                            >
                              {pickText('Verify Intake', 'सत्यापित करें', 'توثیق')}
                            </button>
                          )}
                          {(app.status === 'submitted' || app.status === 'verified') && (
                            <button
                              type="button"
                              onClick={() => handleUpdateImdadStatus(app.id, 'approved')}
                              className="px-2 py-1 rounded bg-emerald-700 hover:bg-emerald-800 text-white text-[11px] font-bold"
                            >
                              {pickText('President Approve', 'अध्यक्ष स्वीकृत करें', 'صدارتی منظوری')}
                            </button>
                          )}
                          {app.status === 'approved' && (
                            <button
                              type="button"
                              onClick={() => {
                                setDisburseModalTarget(app);
                                setDisburseRef('');
                              }}
                              className="px-2 py-1 rounded bg-teal-700 hover:bg-teal-800 text-white text-[11px] font-bold"
                            >
                              {pickText('Record Disbursement', 'वितरण दर्ज करें', 'ادائیگی درج کریں')}
                            </button>
                          )}
                          {app.status !== 'disbursed' && app.status !== 'rejected' && (
                            <button
                              type="button"
                              onClick={() => handleUpdateImdadStatus(app.id, 'rejected')}
                              className="px-2 py-1 rounded bg-rose-50 hover:bg-rose-100 text-rose-800 border border-rose-200 text-[11px] font-bold"
                            >
                              {pickText('Reject', 'अस्वीकृत', 'مسترد')}
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ================================================================ */}
      {/* SUB-TAB 5: INCOME & EXPENSE LEDGER */}
      {/* ================================================================ */}
      {subTab === 'ledger' && (
        <div className="space-y-6">
          <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-xs space-y-5">
            <h3 className={`text-lg font-bold text-slate-900 ${fontClass}`}>
              {pickText('Record New Income or Expense Entry', 'नई आय या व्यय प्रविष्टि दर्ज करें', 'آمدن یا اخراجات کا نیا اندراج کریں')}
            </h3>

            <form onSubmit={handleAddLedger} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 text-xs items-end">
              <div>
                <label className={`block font-semibold text-slate-700 mb-1 ${fontClass}`}>
                  {pickText('Entry Type', 'प्रविष्टि प्रकार', 'نوعیت')}
                </label>
                <select
                  value={newLedgerForm.entry_type}
                  onChange={e => setNewLedgerForm({ ...newLedgerForm, entry_type: e.target.value as any })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-bold"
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
                  value={newLedgerForm.category}
                  onChange={e => setNewLedgerForm({ ...newLedgerForm, category: e.target.value as any })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl"
                >
                  <option value="fees">{t('cat_fees')}</option>
                  <option value="zakat">{t('cat_zakat')}</option>
                  <option value="imdad">{t('cat_imdad')}</option>
                  <option value="donations">{t('cat_donations')}</option>
                  <option value="educational_support">{t('cat_educational_support')}</option>
                  <option value="salaries">{pickText('Salaries / Stipends', 'वेतन / वज़ीफ़ा', 'مشاہرے و وظائف')}</option>
                  <option value="utilities">{pickText('Utilities & Campus', 'बिजली, पानी व परिसर', 'بجلی، پانی و کیمپس')}</option>
                  <option value="kitchen_ration">{pickText('Hostel Ration', 'छात्रावास राशन', 'دارالاقامہ راشن')}</option>
                  <option value="scholarships">{pickText('Scholarships', 'छात्रवृत्ति', 'تعلیمی وظائف')}</option>
                  <option value="books_printing">{pickText('Books & Printing', 'पुस्तक व मुद्रण', 'کتب و اشاعت')}</option>
                  <option value="maintenance">{pickText('Maintenance', 'मरम्मत व रखरखाव', 'مرمت و دیکھ بھال')}</option>
                  <option value="other">{pickText('Other', 'अन्य', 'دیگر')}</option>
                </select>
              </div>

              <div className="lg:col-span-2">
                <label className={`block font-semibold text-slate-700 mb-1 ${fontClass}`}>
                  {pickText('Description / Title *', 'विवरण / शीर्षक *', 'تفصیل / عنوان *')}
                </label>
                <input
                  type="text"
                  required
                  value={newLedgerForm.title}
                  onChange={e => setNewLedgerForm({ ...newLedgerForm, title: e.target.value })}
                  placeholder={pickText(
                    'e.g. Monthly Utility Settlement',
                    'उदाहरण: मासिक बिजली व परिसर व्यय',
                    'مثلاً: ماہانہ بجلی و کیمپس اخراجات'
                  )}
                  className={`w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl ${fontClass}`}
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
                  value={newLedgerForm.amount}
                  onChange={e => setNewLedgerForm({ ...newLedgerForm, amount: parseInt(e.target.value, 10) || 0 })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-bold"
                />
              </div>

              <div>
                <button
                  type="submit"
                  className={`w-full py-2 px-4 bg-emerald-800 hover:bg-emerald-900 text-white rounded-xl font-bold flex items-center justify-center gap-1.5 ${fontClass}`}
                >
                  <Plus className="w-4 h-4" />
                  <span>{t('btn_submit')}</span>
                </button>
              </div>
            </form>
          </div>

          {/* Segregated Ledger Table (Verified Entries Immutable — Reverse via Audit Reason) */}
          <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
              <div>
                <h3 className={`text-lg font-bold text-slate-900 ${fontClass}`}>{t('fin_nav_ledger')}</h3>
                <p className="text-[11px] text-slate-500">
                  {pickText(
                    'Verified ledger entries are immutable and cannot be erased. President may issue a counter-entry reversal with mandatory audit reason.',
                    'सत्यापित बही प्रविष्टियाँ स्थायी हैं। केवल अध्यक्ष अनिवार्य ऑडिट कारण के साथ रिवर्सल कर सकते हैं।',
                    'مصدقہ اندراجات حذف نہیں کیے جا سکتے؛ صدرِ جامعہ صرف باضابطہ آڈٹ وجہ کے ساتھ واپسی اندراج کر سکتے ہیں۔'
                  )}
                </p>
              </div>
              <div className="flex flex-wrap gap-1.5 text-xs">
                <select
                  value={ledgerCatFilter}
                  onChange={e => setLedgerCatFilter(e.target.value)}
                  className="px-3 py-1.5 bg-slate-50 border border-slate-300 rounded-xl font-semibold"
                >
                  <option value="all">{pickText('All Segregated Ledgers', 'सभी बही श्रेणियाँ', 'تمام علیحدہ کھاتے')}</option>
                  <option value="zakat">{t('cat_zakat')}</option>
                  <option value="imdad">{t('cat_imdad')}</option>
                  <option value="fees">{t('cat_fees')}</option>
                  <option value="donations">{t('cat_donations')}</option>
                  <option value="educational_support">{t('cat_educational_support')}</option>
                  <option value="salaries">{t('ledger_cat_salaries')}</option>
                  <option value="utilities">{t('ledger_cat_utilities')}</option>
                  <option value="kitchen_ration">{t('ledger_cat_kitchen_ration')}</option>
                </select>
                {(
                  [
                    { id: 'all', label: pickText('All Entries', 'सभी', 'تمام اندراجات') },
                    { id: 'income', label: t('income_records') },
                    { id: 'expense', label: t('expense_records') }
                  ] as const
                ).map(f => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setLedgerTypeFilter(f.id)}
                    className={`px-3 py-1.5 rounded-xl font-bold ${fontClass} ${
                      ledgerTypeFilter === f.id ? 'bg-emerald-850 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-start text-xs sm:text-sm border-collapse">
                <thead>
                  <tr className={`bg-slate-100 border-b border-slate-200 text-slate-700 font-bold ${fontClass}`}>
                    <th className="p-3">{pickText('Type', 'प्रकार', 'نوعیت')}</th>
                    <th className="p-3">{pickText('Category', 'श्रेणी', 'مد')}</th>
                    <th className="p-3">{pickText('Title & Notes', 'शीर्षक व टिप्पणी', 'عنوان و تفصیل')}</th>
                    <th className="p-3">{pickText('Amount', 'राशि', 'رقم')}</th>
                    <th className="p-3">{pickText('Date', 'तिथि', 'تاریخ')}</th>
                    <th className="p-3">{pickText('Recorded By', 'दर्जकर्ता', 'اندراج کنندہ')}</th>
                    <th className="p-3 text-center">{pickText('Reversal / Audit', 'रिवर्सल / ऑडिट', 'واپسی / آڈٹ')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredLedger.map(entry => (
                    <tr key={entry.id} className={entry.is_reversed ? 'bg-slate-50 opacity-75' : 'hover:bg-slate-50'}>
                      <td className="p-3">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${fontClass} ${
                            entry.entry_type === 'income' ? 'bg-emerald-100 text-emerald-900' : 'bg-rose-100 text-rose-900'
                          }`}
                        >
                          {entry.entry_type === 'income'
                            ? pickText('Income', 'आय', 'آمدن')
                            : pickText('Expense', 'व्यय', 'اخراجات')}
                        </span>
                      </td>
                      <td className={`p-3 text-xs font-semibold text-slate-600 ${fontClass}`}>
                        {ledgerCategoryLabel(entry.category)}
                      </td>
                      <td className="p-3">
                        <div className={`font-bold text-slate-900 ${entry.is_reversed ? 'line-through' : ''}`}>{entry.title}</div>
                        {entry.notes && <div className="text-[11px] text-slate-500">{entry.notes}</div>}
                        {entry.is_reversed && (
                          <span className="inline-block mt-1 text-[10px] px-2 py-0.5 rounded bg-amber-100 text-amber-900 font-bold">
                            REVERSED ({entry.reversed_by}): {entry.reversal_reason}
                          </span>
                        )}
                        {entry.reversal_of_entry_id && (
                          <span className="inline-block mt-1 text-[10px] px-2 py-0.5 rounded bg-blue-100 text-blue-900 font-bold">
                            REVERSAL COUNTER-ENTRY
                          </span>
                        )}
                      </td>
                      <td
                        className={`p-3 font-extrabold tabular-nums ${
                          entry.entry_type === 'income' ? 'text-emerald-800' : 'text-rose-800'
                        }`}
                      >
                        {entry.entry_type === 'income' ? '+' : '-'} {formatCurrency(entry.amount)}
                      </td>
                      <td className="p-3 font-mono text-xs text-slate-500 tabular-nums">{formatDate(entry.date)}</td>
                      <td className="p-3 text-xs text-slate-600">{entry.recorded_by}</td>
                      <td className="p-3 text-center">
                        {!entry.is_reversed && !entry.reversal_of_entry_id ? (
                          <button
                            type="button"
                            onClick={() => {
                              setReversalModalTarget(entry);
                              setReversalReason('');
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 text-[11px] font-bold"
                            title={t('fin_reverse_entry')}
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                            <span>{t('fin_reverse_entry')}</span>
                          </button>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[10px] font-mono text-slate-500">
                            <Lock className="w-3 h-3" /> IMMUTABLE
                          </span>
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

      {/* ================================================================ */}
      {/* SUB-TAB 6: QR, UPI & BANK ACCOUNT PAYMENT SETTINGS */}
      {/* ================================================================ */}
      {subTab === 'settings' && (
        <PresidentPaymentSettingsTab canEdit={true} onConfigUpdated={loadAll} />
      )}

      {/* ================================================================ */}
      {/* SUB-TAB 7: FINANCIAL REPORTS + CSV + PRINT */}
      {/* ================================================================ */}
      {subTab === 'reports' && (
        <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-xs space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div>
              <h3 className={`text-lg font-bold text-slate-900 ${fontClass}`}>{t('fin_nav_reports')}</h3>
              <p className={`text-xs text-slate-500 ${fontClass}`}>
                {pickText(
                  'Filter financial payment records by date range, fund category, and status, then export CSV or print.',
                  'तिथि सीमा, कोष श्रेणी व स्थिति के आधार पर फ़िल्टर कर CSV निर्यात या प्रिंट करें।',
                  'تاریخ، مد اور حالت کے لحاظ سے ریکارڈ فلٹر کر کے CSV ڈاؤن لوڈ یا پرنٹ کریں۔'
                )}
              </p>
              <div className={`text-[11px] font-semibold text-emerald-800 mt-1 ${fontClass}`}>
                {t('madrasa_name')} • {t('institution_address_value')} • {t('currency_full_name')}
              </div>
            </div>
            <div className="flex items-center gap-2 no-print">
              <button
                type="button"
                onClick={handleExportCsv}
                className={`px-4 py-2 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white text-xs font-bold flex items-center gap-1.5 shadow-xs ${fontClass}`}
              >
                <Download className="w-4 h-4" />
                <span>{t('export_csv')}</span>
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className={`px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold flex items-center gap-1.5 shadow-xs ${fontClass}`}
              >
                <Printer className="w-4 h-4" />
                <span>{t('print_report')}</span>
              </button>
            </div>
          </div>

          <div className={`grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 bg-slate-50 p-4 rounded-2xl border border-slate-200 text-xs no-print ${fontClass}`}>
            <div>
              <label className="block font-semibold text-slate-600 mb-1">
                {pickText('From Date', 'आरंभ तिथि', 'ابتدائی تاریخ')}
              </label>
              <input
                type="date"
                value={reportStart}
                onChange={e => setReportStart(e.target.value)}
                className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-600 mb-1">
                {pickText('To Date', 'अंतिम तिथि', 'آخری تاریخ')}
              </label>
              <input
                type="date"
                value={reportEnd}
                onChange={e => setReportEnd(e.target.value)}
                className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-600 mb-1">
                {pickText('Category', 'श्रेणी', 'شعبہ')}
              </label>
              <select
                value={reportCategory}
                onChange={e => setReportCategory(e.target.value as any)}
                className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl"
              >
                <option value="all">{pickText('All Categories', 'सभी श्रेणियां', 'تمام شعبہ جات')}</option>
                <option value="zakat">{t('cat_zakat')}</option>
                <option value="imdad">{t('cat_imdad')}</option>
                <option value="fees">{t('cat_fees')}</option>
                <option value="donations">{t('cat_donations')}</option>
                <option value="educational_support">{t('cat_educational_support')}</option>
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-600 mb-1">
                {pickText('Status', 'स्थिति', 'حالت')}
              </label>
              <select
                value={reportStatus}
                onChange={e => setReportStatus(e.target.value as any)}
                className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl"
              >
                <option value="all">{pickText('All', 'सभी', 'تمام')}</option>
                <option value="verified">{t('status_verified')}</option>
                <option value="pending_verification">{t('status_pending_verification')}</option>
                <option value="rejected">{t('status_rejected')}</option>
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-600 mb-1">{t('btn_search')}</label>
              <input
                type="text"
                value={reportQuery}
                onChange={e => setReportQuery(e.target.value)}
                placeholder={pickText('Name / UTR...', 'नाम / UTR...', 'نام یا ٹرانزیکشن...')}
                className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-2xl">
              <span className={`text-xs text-emerald-800 font-semibold ${fontClass}`}>{t('status_verified')}</span>
              <div className="text-xl font-extrabold text-emerald-950 tabular-nums mt-1">
                {formatCurrency(
                  filteredReportPayments.filter(p => p.status === 'verified').reduce((a, b) => a + b.amount, 0)
                )}
              </div>
            </div>
            <div className="p-4 bg-amber-50 border border-amber-200 rounded-2xl">
              <span className={`text-xs text-amber-800 font-semibold ${fontClass}`}>{t('status_pending_verification')}</span>
              <div className="text-xl font-extrabold text-amber-950 tabular-nums mt-1">
                {formatCurrency(
                  filteredReportPayments
                    .filter(p => p.status === 'pending_verification')
                    .reduce((a, b) => a + b.amount, 0)
                )}
              </div>
            </div>
            <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl">
              <span className={`text-xs text-slate-600 font-semibold ${fontClass}`}>
                {pickText('Filtered Records Count', 'कुल चयनित अभिलेख', 'فلٹر شدہ تعداد')}
              </span>
              <div className="text-xl font-extrabold text-slate-900 tabular-nums mt-1">
                {formatNumber(filteredReportPayments.length)}
              </div>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-start text-xs border-collapse">
              <thead>
                <tr className={`bg-slate-100 border-b border-slate-200 text-slate-700 font-bold ${fontClass}`}>
                  <th className="p-3">{pickText('Ref', 'संदर्भ', 'حوالہ')}</th>
                  <th className="p-3">{pickText('Category', 'श्रेणी', 'شعبہ')}</th>
                  <th className="p-3">{pickText('Donor / Student', 'दाता / छात्र', 'معاون / طالب علم')}</th>
                  <th className="p-3">{pickText('Amount', 'राशि', 'رقم')}</th>
                  <th className="p-3">{pickText('UTR', 'UTR', 'ٹرانزیکشن')}</th>
                  <th className="p-3">{pickText('Date', 'तिथि', 'تاریخ')}</th>
                  <th className="p-3">{pickText('Status', 'स्थिति', 'حالت')}</th>
                  <th className="p-3">{pickText('Receipt', 'रसीद', 'رسید')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredReportPayments.map(p => (
                  <tr key={p.id}>
                    <td className="p-3 font-mono font-bold">{p.reference_number}</td>
                    <td className="p-3">{categoryLabel(p.payment_type)}</td>
                    <td className="p-3 font-semibold">{p.donor_or_student_name}</td>
                    <td className="p-3 font-bold tabular-nums">{formatCurrency(p.amount)}</td>
                    <td className="p-3 font-mono">{p.transaction_id}</td>
                    <td className="p-3 font-mono tabular-nums">{formatDate(p.date)}</td>
                    <td className="p-3">{statusBadge(p.status)}</td>
                    <td className="p-3 font-mono font-bold text-emerald-800">{p.receipt_number || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ================================================================ */}
      {/* SUB-TAB 7B: IMMUTABLE FINANCE AUDIT TRAIL */}
      {/* ================================================================ */}
      {subTab === 'audit' && (
        <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-xs space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div>
              <h3 className={`text-lg font-bold text-slate-900 flex items-center gap-2 ${fontClass}`}>
                <History className="w-5 h-5 text-emerald-700" />
                <span>{t('fin_nav_audit_log')}</span>
              </h3>
              <p className="text-xs text-slate-500">
                {pickText(
                  'Append-only timeline of Zakat/Imdad approvals, disbursements, reversals, policy changes, and permission updates.',
                  'ज़कात/इमदाद स्वीकृति, वितरण, रिवर्सल, नीति व अनुमति परिवर्तनों का स्थायी ऑडिट इतिहास।',
                  'زکوٰۃ و امداد کی منظوری، ادائیگیوں، واپسی اندراجات، پالیسی اور اختیارات کا ناقابلِ حذف آڈٹ ریکارڈ۔'
                )}
              </p>
            </div>
            <div className="relative w-full sm:w-64">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute start-3 top-2.5" />
              <input
                type="text"
                value={auditSearch}
                onChange={e => setAuditSearch(e.target.value)}
                placeholder={t('btn_search')}
                className="w-full ps-8 pe-3 py-1.5 bg-slate-50 border border-slate-300 rounded-xl text-xs"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-start text-xs border-collapse">
              <thead>
                <tr className={`bg-slate-100 border-b border-slate-200 text-slate-700 font-bold ${fontClass}`}>
                  <th className="p-3">{pickText('Timestamp', 'समय', 'وقت')}</th>
                  <th className="p-3">{pickText('Module', 'मॉड्यूल', 'شعبہ')}</th>
                  <th className="p-3">{pickText('Action', 'कार्रवाई', 'عمل')}</th>
                  <th className="p-3">{pickText('Actor', 'अधिकारी', 'ذمہ دار')}</th>
                  <th className="p-3">{pickText('Details', 'विवरण', 'تفصیل')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredAuditLogs.map(log => (
                  <tr key={log.id} className="hover:bg-slate-50">
                    <td className="p-3 font-mono text-[11px] text-slate-500 whitespace-nowrap">{formatDate(log.timestamp)}</td>
                    <td className="p-3 font-bold uppercase text-[11px] text-slate-700">{log.payment_type}</td>
                    <td className="p-3">
                      <span className={`px-2 py-0.5 rounded font-bold uppercase text-[10px] ${
                        log.action === 'reversal' || log.action === 'imdad_reject' || log.action === 'reject_payment'
                          ? 'bg-rose-100 text-rose-900'
                          : log.action === 'imdad_approve' || log.action === 'verify_payment' || log.action === 'imdad_disbursement'
                          ? 'bg-emerald-100 text-emerald-900'
                          : 'bg-slate-100 text-slate-800'
                      }`}>
                        {log.action}
                      </span>
                    </td>
                    <td className="p-3 font-semibold text-slate-900">{log.changed_by}</td>
                    <td className="p-3 text-slate-700 leading-relaxed">{log.details}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ================================================================ */}
      {/* SUB-TAB 8: ACCOUNTANT RBAC PERMISSIONS GOVERNANCE */}
      {/* ================================================================ */}
      {subTab === 'permissions' && accountantPerms && (
        <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-xs space-y-6">
          <div className="border-b border-slate-100 pb-4 space-y-2">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-emerald-700" />
              <h3 className={`text-lg font-bold text-slate-900 ${fontClass}`}>{t('perm_title')}</h3>
            </div>
            <p className={`text-xs text-slate-500 ${fontClass}`}>{t('perm_subtitle')}</p>
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-900 flex items-center gap-2">
              <Lock className="w-4 h-4 shrink-0" />
              <span>
                {pickText(
                  'Non-delegable President Authorities: Final Zakat/Imdad application approvals/rejections, financial transaction reversals, and verified ledger immutability remain permanently locked to the President.',
                  'अपरिवर्तनीय अध्यक्षीय अधिकार: अंतिम ज़कात/इमदाद स्वीकृति, लेन-देन रिवर्सल और बही स्थायित्व सदैव अध्यक्ष तक सीमित रहते हैं।',
                  'غیر قابلِ تفویض صدارتی اختیارات: زکوٰۃ و امداد کی حتمی منظوری/استرداد اور مالیاتی اندراجات کی واپسی صرف صدرِ جامعہ کے پاس محفوظ ہے۔'
                )}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {(
              [
                {
                  key: 'can_view_submissions' as const,
                  titleEn: 'View Public Payment Submissions',
                  titleHi: 'सार्वजनिक भुगतान प्रविष्टियाँ देखना',
                  titleUr: 'پبلک ادائیگیوں کا ریکارڈ دیکھنا'
                },
                {
                  key: 'can_verify_payments' as const,
                  titleEn: 'Verify Payments & Issue Receipts',
                  titleHi: 'भुगतान सत्यापित करना व रसीद जारी करना',
                  titleUr: 'ادائیگیوں کی تصدیق و باضابطہ رسید جاری کرنا'
                },
                {
                  key: 'can_reject_payments' as const,
                  titleEn: 'Reject Unverified / Invalid Payments',
                  titleHi: 'असत्यापित / अमान्य भुगतान अस्वीकृत करना',
                  titleUr: 'غلط یا مشکوک ادائیگی مسترد کرنا'
                },
                {
                  key: 'can_manage_fees' as const,
                  titleEn: 'Manage Student Fee Invoices',
                  titleHi: 'छात्र शुल्क चालान प्रबंधित करना',
                  titleUr: 'طلبہ فیس چالان اور کھاتے سنبھالنا'
                },
                {
                  key: 'can_generate_receipts' as const,
                  titleEn: 'Print & Generate Verified Receipts',
                  titleHi: 'सत्यापित रसीदें प्रिंट व जनरेट करना',
                  titleUr: 'مصدقہ رسیدیں پرنٹ کرنا'
                },
                {
                  key: 'can_view_reports' as const,
                  titleEn: 'View Financial Reports & Zakat Audit',
                  titleHi: 'वित्तीय रिपोर्ट व ज़कात ऑडिट देखना',
                  titleUr: 'مالیاتی رپورٹس و زکوٰۃ آڈٹ دیکھنا'
                },
                {
                  key: 'can_view_income_expense' as const,
                  titleEn: 'Record Income & Expense Ledger Entries',
                  titleHi: 'आय व व्यय बही प्रविष्टियाँ दर्ज करना',
                  titleUr: 'آمدن و اخراجات کا اندراج کرنا'
                },
                {
                  key: 'can_register_imdad_applications' as const,
                  titleEn: 'Register Zakat & Imdad Applications (Intake)',
                  titleHi: 'ज़कात व इमदाद आवेदन दर्ज करना',
                  titleUr: 'زکوٰۃ و امداد کی درخواستیں درج کرنا'
                },
                {
                  key: 'can_record_approved_disbursements' as const,
                  titleEn: 'Record Disbursements After President Approval',
                  titleHi: 'अध्यक्ष स्वीकृति के बाद वितरण दर्ज करना',
                  titleUr: 'صدارتی منظوری کے بعد ادائیگی درج کرنا'
                },
                {
                  key: 'can_manage_payment_settings' as const,
                  titleEn: 'SENSITIVE: Edit QR Codes & Bank Accounts',
                  titleHi: 'संवेदनशील: QR कोड व बैंक खाते बदलना',
                  titleUr: 'حساس: کیو آر کوڈ اور بینک اکاؤنٹس تبدیل کرنا'
                },
                {
                  key: 'can_manage_policies' as const,
                  titleEn: 'SENSITIVE: Edit Zakat & Imdad Eligibility Rules',
                  titleHi: 'संवेदनशील: ज़कात व इमदाद नीतियाँ बदलना',
                  titleUr: 'حساس: زکوٰۃ و امداد کی پالیسیوں میں ترمیم'
                }
              ]
            ).map(item => {
              const enabled = Boolean(accountantPerms[item.key]);
              const isSensitive = item.key === 'can_manage_payment_settings' || item.key === 'can_manage_policies';
              return (
                <div
                  key={item.key}
                  className={`p-4 rounded-2xl border flex items-center justify-between gap-4 ${
                    isSensitive ? 'bg-amber-50/70 border-amber-300' : 'bg-slate-50 border-slate-200'
                  }`}
                >
                  <div className="space-y-0.5">
                    <div className={`font-bold text-xs sm:text-sm text-slate-900 flex items-center gap-1.5 ${fontClass}`}>
                      {isSensitive && <Lock className="w-3.5 h-3.5 text-amber-700 shrink-0" />}
                      <span>{pickText(item.titleEn, item.titleHi, item.titleUr)}</span>
                    </div>
                    <div className="text-[10px] font-mono text-slate-500">{item.key}</div>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleTogglePerm(item.key, !enabled)}
                    className={`px-3.5 py-1.5 rounded-xl text-xs font-bold shrink-0 transition-colors ${fontClass} ${
                      enabled
                        ? 'bg-emerald-700 hover:bg-emerald-800 text-white'
                        : 'bg-slate-200 hover:bg-slate-300 text-slate-700'
                    }`}
                  >
                    {enabled ? pickText('GRANTED', 'स्वीकृत', 'فعال') : pickText('LOCKED', 'लॉक', 'بند')}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ================================================================ */}
      {/* MODAL: REJECT PAYMENT WITH MANDATORY REASON */}
      {/* ================================================================ */}
      {rejectModalTarget && (
        <div dir={direction} className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl border border-rose-200">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h4 className={`text-base font-bold text-rose-900 ${fontClass}`}>{t('reject_payment')}</h4>
              <button
                type="button"
                onClick={() => setRejectModalTarget(null)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 font-bold text-slate-600"
              >
                ✕
              </button>
            </div>
            <div className="p-3 bg-slate-50 rounded-xl text-xs space-y-1">
              <div>
                <strong>{rejectModalTarget.donor_or_student_name}</strong> ({formatCurrency(rejectModalTarget.amount)})
              </div>
              <div className="font-mono text-slate-500">UTR: {rejectModalTarget.transaction_id}</div>
            </div>
            <form onSubmit={handleConfirmReject} className="space-y-3 text-xs">
              <div>
                <label className={`block font-semibold text-slate-700 mb-1 ${fontClass}`}>
                  {t('rejection_reason_label')}
                </label>
                <textarea
                  required
                  minLength={3}
                  rows={3}
                  value={rejectReason}
                  onChange={e => setRejectReason(e.target.value)}
                  placeholder={pickText(
                    'e.g. UTR reference not reflected in bank statement',
                    'जैसे: बैंक स्टेटमेंट में UTR संदर्भ नहीं मिला',
                    'مثلاً: بینک اسٹیٹمنٹ میں ٹرانزیکشن آئی ڈی موصول نہیں ہوئی'
                  )}
                  className={`w-full p-3 bg-slate-50 border border-slate-300 rounded-xl ${fontClass}`}
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setRejectModalTarget(null)}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 font-semibold"
                >
                  {t('btn_cancel')}
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-rose-700 hover:bg-rose-800 text-white font-bold"
                >
                  {t('reject_payment')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================================================================ */}
      {/* MODAL: OFFICIAL VERIFIED RECEIPT PRINT VIEW */}
      {/* ================================================================ */}
      {receiptModalTarget && receiptModalTarget.status === 'verified' && (
        <div dir={direction} className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-8 space-y-5 shadow-2xl border-2 border-emerald-400">
            <div className="flex items-start justify-between border-b-2 border-dashed border-emerald-200 pb-4">
              <div className="space-y-1">
                <span className={`text-[10px] font-mono font-bold bg-emerald-100 text-emerald-900 px-2.5 py-0.5 rounded ${fontClass}`}>
                  {pickText('VERIFIED OFFICIAL RECEIPT', 'सत्यापित आधिकारिक रसीद', 'باضابطہ مصدقہ رسید')}
                </span>
                <h3
                  dir={language === 'ur' ? 'rtl' : direction}
                  lang={language}
                  className={`text-xl font-bold text-slate-900 ${language === 'ur' ? 'urdu-brand-name' : fontClass}`}
                >
                  {t('madrasa_name')}
                </h3>
                <p className="text-[11px] font-semibold text-emerald-900 flex flex-wrap items-center gap-1.5">
                  <span dir="ltr" lang="en" className="font-sans">JAMIA HASSAN BIN SABIT</span>
                  <span>•</span>
                  <span dir="rtl" lang="ur" className="urdu-brand-name-inline text-sm font-bold text-emerald-900">
                    جامعہ حسّان بن ثابتؓ
                  </span>
                </p>
                <p className={`text-[11px] text-slate-500 ${fontClass}`}>{t('institution_address_value')}</p>
                <p className="text-xs text-slate-600 font-semibold">
                  {categoryLabel(receiptModalTarget.payment_type)} • {t('currency_full_name')}
                </p>
              </div>
              <div className="text-end">
                <span className={`text-[10px] text-slate-400 block ${fontClass}`}>
                  {pickText('Receipt No:', 'रसीद संख्या:', 'رسید نمبر:')}
                </span>
                <span className="text-sm font-mono font-bold text-emerald-800">{receiptModalTarget.receipt_number}</span>
              </div>
            </div>

            <div className={`grid grid-cols-2 gap-3 text-xs ${fontClass}`}>
              <div className="p-3 bg-slate-50 rounded-xl">
                <span className="text-slate-400 block">{pickText('Name:', 'नाम:', 'نام:')}</span>
                <strong className="text-slate-900">{receiptModalTarget.donor_or_student_name}</strong>
              </div>
              <div className="p-3 bg-slate-50 rounded-xl">
                <span className="text-slate-400 block">{pickText('Amount Verified:', 'सत्यापित राशि:', 'مصدقہ رقم:')}</span>
                <strong className="text-emerald-800 text-sm tabular-nums">{formatCurrency(receiptModalTarget.amount)}</strong>
              </div>
              <div className="p-3 bg-slate-50 rounded-xl">
                <span className="text-slate-400 block">{pickText('UTR / Reference:', 'UTR / संदर्भ:', 'ٹرانزیکشن / حوالہ:')}</span>
                <span className="font-mono font-semibold text-slate-800">{receiptModalTarget.transaction_id}</span>
              </div>
              <div className="p-3 bg-slate-50 rounded-xl">
                <span className="text-slate-400 block">{pickText('Verified Date:', 'सत्यापन तिथि:', 'تاریخِ تصدیق:')}</span>
                <span className="font-mono text-slate-800">{formatDate(receiptModalTarget.verified_at || receiptModalTarget.date)}</span>
              </div>
            </div>

            <div className={`p-3 bg-emerald-50 rounded-xl border border-emerald-200 text-xs text-emerald-950 ${fontClass}`}>
              {pickText('Verified & Authorized by:', 'सत्यापनकर्ता व अधिकृत अधिकारी:', 'تصدیق و اجازت کنندہ:')} <strong>{receiptModalTarget.verified_by || actorName}</strong>
            </div>

            <div className="flex justify-end gap-2 pt-2 no-print">
              <button
                type="button"
                onClick={() => setReceiptModalTarget(null)}
                className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 text-xs font-semibold"
              >
                {t('btn_close')}
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="px-5 py-2 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white text-xs font-bold flex items-center gap-1.5"
              >
                <Printer className="w-4 h-4" />
                <span>{t('print_receipt')}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================================================================ */}
      {/* MODAL: PAYMENT PROOF SCREENSHOT VIEWER (FRESH SIGNED URL) */}
      {/* ================================================================ */}
      {proofModalTarget && proofModalUrl && (
        <div dir={direction} className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h4 className="font-bold text-sm text-slate-900">{proofModalTarget.donor_or_student_name}</h4>
                <p className="text-xs font-mono text-slate-500">UTR: {proofModalTarget.transaction_id}</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setProofModalTarget(null);
                  setProofModalUrl('');
                }}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 font-bold text-slate-600"
              >
                ✕
              </button>
            </div>
            <img
              src={proofModalUrl}
              alt="Payment Proof"
              className="w-full max-h-[60vh] object-contain rounded-2xl border border-slate-200 bg-slate-50"
            />
          </div>
        </div>
      )}

      {/* ================================================================ */}
      {/* MODAL: RECORD APPROVED ZAKAT/IMDAD DISBURSEMENT */}
      {/* ================================================================ */}
      {disburseModalTarget && (
        <div dir={direction} className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl border border-emerald-300">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h4 className="text-base font-bold text-emerald-950">
                {pickText('Record Approved Disbursement', 'स्वीकृत वितरण दर्ज करें', 'منظور شدہ ادائیگی درج کریں')}
              </h4>
              <button
                type="button"
                onClick={() => setDisburseModalTarget(null)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 font-bold text-slate-600"
              >
                ✕
              </button>
            </div>
            <div className="p-3 bg-emerald-50 rounded-xl text-xs space-y-1">
              <div><strong>{disburseModalTarget.applicant_name}</strong> ({formatCurrency(disburseModalTarget.approved_amount || disburseModalTarget.requested_amount)})</div>
              <div className="text-emerald-800">President Approved: {disburseModalTarget.president_decision_by || 'President'}</div>
            </div>
            <form onSubmit={handleConfirmDisburse} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Disbursement Mode *</label>
                <select
                  value={disburseMode}
                  onChange={e => setDisburseMode(e.target.value as any)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl"
                >
                  <option value="bank_transfer">Bank Transfer</option>
                  <option value="upi_qr">UPI / QR</option>
                  <option value="cash">Cash Voucher</option>
                  <option value="cheque">Cheque</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Disbursement Reference / UTR / Cheque No</label>
                <input
                  type="text"
                  placeholder="Optional auto-generated DISB reference if blank"
                  value={disburseRef}
                  onChange={e => setDisburseRef(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-mono"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setDisburseModalTarget(null)}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 font-semibold"
                >
                  {t('btn_cancel')}
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white font-bold"
                >
                  {pickText('Confirm Disbursement', 'वितरण की पुष्टि करें', 'ادائیگی محفوظ کریں')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================================================================ */}
      {/* MODAL: PRESIDENT AUTHORIZED FINANCIAL TRANSACTION REVERSAL */}
      {/* ================================================================ */}
      {reversalModalTarget && (
        <div dir={direction} className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl border border-amber-300">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h4 className={`text-base font-bold text-amber-950 flex items-center gap-1.5 ${fontClass}`}>
                <RotateCcw className="w-4 h-4 text-amber-700" />
                <span>{t('fin_reverse_entry')}</span>
              </h4>
              <button
                type="button"
                onClick={() => setReversalModalTarget(null)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 font-bold text-slate-600"
              >
                ✕
              </button>
            </div>
            <div className="p-3 bg-amber-50 rounded-xl text-xs space-y-1 text-amber-950">
              <div className="font-bold">{reversalModalTarget.title}</div>
              <div>{formatCurrency(reversalModalTarget.amount)} • {reversalModalTarget.category}</div>
              <p className="text-[11px] text-amber-800 pt-1">
                {pickText(
                  'Reversing creates a matching counter-entry while permanently preserving the original verified audit record.',
                  'रिवर्सल मूल सत्यापित रिकॉर्ड को सुरक्षित रखते हुए एक मिलान प्रति-प्रविष्टि बनाता है।',
                  'واپسی کا اندراج اصل مصدقہ ریکارڈ کو محفوظ رکھتے ہوئے جوابی اندراج شامل کرتا ہے۔'
                )}
              </p>
            </div>
            <form onSubmit={handleConfirmReversal} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  {pickText('Mandatory Audit Reversal Reason (min 5 chars) *', 'अनिवार्य ऑडिट रिवर्सल कारण *', 'واپسی کی باضابطہ آڈٹ وجہ (کم از کم ۵ حروف) *')}
                </label>
                <textarea
                  required
                  minLength={5}
                  rows={3}
                  value={reversalReason}
                  onChange={e => setReversalReason(e.target.value)}
                  placeholder="e.g., Duplicate entry posted; reversed per bank reconciliation statement"
                  className="w-full p-3 bg-slate-50 border border-slate-300 rounded-xl"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setReversalModalTarget(null)}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 font-semibold"
                >
                  {t('btn_cancel')}
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-amber-700 hover:bg-amber-800 text-white font-bold"
                >
                  {pickText('Execute Audited Reversal', 'ऑडिटेड रिवर्सल लागू करें', 'آڈٹ شدہ واپسی لاگو کریں')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
