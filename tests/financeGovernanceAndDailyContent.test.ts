// Comprehensive Governance, Role Enforcement, Immutable Reversals & Daily Islamic Content Tests
import assert from 'node:assert';

const memoryLocalStorage = new Map<string, string>();
const memorySessionStorage = new Map<string, string>();

(globalThis as any).localStorage = {
  getItem: (k: string) => memoryLocalStorage.get(k) ?? null,
  setItem: (k: string, v: string) => {
    memoryLocalStorage.set(k, v);
  },
  removeItem: (k: string) => {
    memoryLocalStorage.delete(k);
  },
  clear: () => {
    memoryLocalStorage.clear();
  },
  key: (i: number) => Array.from(memoryLocalStorage.keys())[i] ?? null,
  get length() {
    return memoryLocalStorage.size;
  }
};

(globalThis as any).sessionStorage = {
  getItem: (k: string) => memorySessionStorage.get(k) ?? null,
  setItem: (k: string, v: string) => {
    memorySessionStorage.set(k, v);
  },
  removeItem: (k: string) => {
    memorySessionStorage.delete(k);
  },
  clear: () => {
    memorySessionStorage.clear();
  }
};

(globalThis as any).CustomEvent = class MockCustomEvent {
  type: string;
  constructor(type: string) {
    this.type = type;
  }
};

(globalThis as any).window = {
  localStorage: (globalThis as any).localStorage,
  sessionStorage: (globalThis as any).sessionStorage,
  location: { origin: 'http://localhost:3000', hostname: 'localhost' },
  dispatchEvent: () => true
};

async function runTests() {
  const { supabaseDataService } = await import('../src/services/supabaseDataService');
  const {
    INITIAL_ADVERTISEMENTS,
    INITIAL_DAILY_ISLAMIC_CONTENT,
    INITIAL_TEACHERS,
    OFFICIAL_COURSES
  } = await import('../src/data/madrasaData');
  const { formatCurrency } = await import('../src/utils/numberFormat');
  const { getMissingTranslationKeys } = await import('../src/i18n/translations');

  console.log('--- RUNNING FINANCE GOVERNANCE, REVERSALS & DAILY ISLAMIC CONTENT TESTS ---');

  // ------------------------------------------------------------------
  // 1. Role Matrix & Policy Enforcement for Zakat/Imdad Governance
  // ------------------------------------------------------------------
  console.log('Test 1: Role matrix for Policies, Zakat/Imdad Applications & Approvals');
  memorySessionStorage.clear();

  // Unauthenticated / non-finance roles rejected
  for (const deniedRole of ['', 'student', 'teacher', 'parent', 'nazim_e_taleemaat', 'alima']) {
    const pRes = await supabaseDataService.updateZakatImdadPolicies(
      { max_single_disbursement_inr: 90000 },
      deniedRole,
      'Unauthorized Actor'
    );
    assert.strictEqual(pRes.success, false, `Role "${deniedRole}" must not modify policies`);

    const dRes = await supabaseDataService.recordDirectFinanceReceipt(
      {
        payment_type: 'zakat',
        donor_or_student_name: 'Test',
        contact_phone: '+91-9876543210',
        amount: 5000,
        transaction_id: 'TXN-DENY-1',
        payment_method: 'cash'
      },
      deniedRole,
      'Unauthorized Actor'
    );
    assert.strictEqual(dRes.success, false, `Role "${deniedRole}" must not enter direct receipts`);
  }

  // President configures policy rules & enables Accountant permissions cleanly
  memorySessionStorage.set('jh_preview_role', 'president');
  const permSetup = await supabaseDataService.updateAccountantPermissions(
    {
      can_verify_payments: true,
      can_register_imdad_applications: true,
      can_record_approved_disbursements: true,
      can_manage_policies: false
    },
    'president',
    'Qari Muhammad Huzaifa Nawabi'
  );
  assert.strictEqual(permSetup.success, true);

  const policyUpdate = await supabaseDataService.updateZakatImdadPolicies(
    {
      require_supporting_document: true,
      max_single_disbursement_inr: 25000,
      require_president_final_approval: true,
      allow_accountant_application_registration: true,
      allow_accountant_disbursement_after_approval: true
    },
    'president',
    'Qari Muhammad Huzaifa Nawabi'
  );
  assert.strictEqual(policyUpdate.success, true);
  assert.strictEqual(policyUpdate.policies?.max_single_disbursement_inr, 25000);

  // Accountant cannot mutate financial governance policies unless explicitly permitted
  memorySessionStorage.set('jh_preview_role', 'accountant');
  const acctPolicyDenied = await supabaseDataService.updateZakatImdadPolicies(
    { max_single_disbursement_inr: 999999 },
    'accountant',
    'Office Accountant'
  );
  assert.strictEqual(acctPolicyDenied.success, false, 'Accountant must be blocked from policy changes when locked');

  // ------------------------------------------------------------------
  // 2. Zakat/Imdad Application Lifecycle + Pre-Approval Lock + Privacy Masking
  // ------------------------------------------------------------------
  console.log('Test 2: Zakat/Imdad Registration, Privacy Masking, President-Only Approval & Post-Approval Disbursement');

  // Missing supporting document blocked when policy require_supporting_document = true
  const missingDocReg = await supabaseDataService.registerImdadApplication(
    {
      applicant_name: 'Haji Abdul Karim Family',
      cnic_or_id: 'DL-04-9823412',
      phone: '+91-9811002233',
      fund_type: 'zakat',
      category: 'monthly_ration',
      requested_amount: 12000,
      family_members: 5,
      notes: 'Winter ration request'
    },
    'accountant',
    'Accountant Office'
  );
  assert.strictEqual(missingDocReg.success, false, 'Supporting doc enforcement must reject missing proof');

  // Accountant registers application WITH supporting document -> starts 'submitted'
  const validReg = await supabaseDataService.registerImdadApplication(
    {
      applicant_name: 'Haji Abdul Karim Family',
      cnic_or_id: 'DL-04-9823412',
      phone: '+91-9811002233',
      fund_type: 'zakat',
      category: 'monthly_ration',
      requested_amount: 12000,
      family_members: 5,
      supporting_doc_name: 'Ward Verification Letter #441',
      notes: 'Winter ration request'
    },
    'accountant',
    'Accountant Office'
  );
  assert.strictEqual(validReg.success, true);
  assert.strictEqual(validReg.application?.status, 'submitted');
  const appId = validReg.application!.id;

  // Verify privacy masking: Accountant gets masked ID/phone, President sees unmasked
  const acctList = await supabaseDataService.getImdadApplications('accountant');
  const maskedRow = acctList.find(a => a.id === appId);
  assert.ok(maskedRow);
  assert.ok(maskedRow.cnic_or_id.includes('•'), 'ID must be masked for non-President roles');
  assert.ok(maskedRow.cnic_or_id.endsWith('3412'), 'Last 4 digits visible for audit reference');
  assert.ok(maskedRow.phone.includes('•'), 'Phone must be masked for non-President roles');

  const presList = await supabaseDataService.getImdadApplications('president');
  const fullRow = presList.find(a => a.id === appId);
  assert.strictEqual(fullRow?.cnic_or_id, 'DL-04-9823412', 'President has full governance visibility');

  // Accountant verifies intake docs -> 'verified'
  const verifyIntake = await supabaseDataService.updateImdadApplicationStatus(
    appId,
    'verified',
    'Documents verified in register',
    'accountant',
    'Accountant Office'
  );
  assert.strictEqual(verifyIntake.success, true);
  assert.strictEqual(verifyIntake.application?.status, 'verified');

  // Accountant CANNOT approve or reject final applications
  const acctApproveAttempt = await supabaseDataService.updateImdadApplicationStatus(
    appId,
    'approved',
    'Self-approved',
    'accountant',
    'Accountant Office'
  );
  assert.strictEqual(acctApproveAttempt.success, false, 'Accountant MUST NOT approve Zakat/Imdad applications');

  const acctRejectAttempt = await supabaseDataService.updateImdadApplicationStatus(
    appId,
    'rejected',
    'Self-rejected',
    'accountant',
    'Accountant Office'
  );
  assert.strictEqual(acctRejectAttempt.success, false, 'Accountant MUST NOT reject Zakat/Imdad applications');

  // Accountant CANNOT disburse prior to President approval
  const preApprovalDisb = await supabaseDataService.disburseImdadApplication(
    { applicationId: appId, paymentMode: 'bank_transfer' },
    'accountant',
    'Accountant Office'
  );
  assert.strictEqual(preApprovalDisb.success, false, 'Pre-approval disbursement must be blocked');
  assert.match(preApprovalDisb.error || '', /President approval is mandatory/i);

  // President approves application for ₹12,000
  memorySessionStorage.set('jh_preview_role', 'president');
  const presApprove = await supabaseDataService.updateImdadApplicationStatus(
    appId,
    'approved',
    'Approved from Zakat Mustahiqeen Fund',
    'president',
    'Qari Muhammad Huzaifa Nawabi',
    undefined,
    12000
  );
  assert.strictEqual(presApprove.success, true);
  assert.strictEqual(presApprove.application?.status, 'approved');
  assert.strictEqual(presApprove.application?.approved_amount, 12000);

  // Accountant now records post-approval disbursement -> creates segregated 'zakat' expense ledger entry
  memorySessionStorage.set('jh_preview_role', 'accountant');
  const overCapAttempt = await supabaseDataService.disburseImdadApplication(
    { applicationId: appId, disbursedAmount: 30000, paymentMode: 'bank_transfer' },
    'accountant',
    'Accountant Office'
  );
  assert.strictEqual(overCapAttempt.success, false, 'Amount above ₹25,000 cap must block Accountant disbursement');

  const validDisb = await supabaseDataService.disburseImdadApplication(
    { applicationId: appId, paymentMode: 'bank_transfer', disbursementReference: 'NEFT-ZAKAT-9921' },
    'accountant',
    'Accountant Office'
  );
  assert.strictEqual(validDisb.success, true);
  assert.strictEqual(validDisb.application?.status, 'disbursed');
  assert.strictEqual(validDisb.ledgerEntry?.entry_type, 'expense');
  assert.strictEqual(validDisb.ledgerEntry?.category, 'zakat');
  assert.strictEqual(validDisb.ledgerEntry?.linked_imdad_id, appId);

  // Duplicate disbursement blocked
  const dupDisb = await supabaseDataService.disburseImdadApplication(
    { applicationId: appId, paymentMode: 'cash' },
    'accountant',
    'Accountant Office'
  );
  assert.strictEqual(dupDisb.success, false, 'Already disbursed application must not disburse twice');
  console.log('  ✓ Zakat/Imdad intake, privacy masking, President final authority & segregated disbursement verified');

  // ------------------------------------------------------------------
  // 3. Direct Receipt Entry, Immutable Deletion Block & President Reversal
  // ------------------------------------------------------------------
  console.log('Test 3: Direct Receipt Entry, Deletion Block & President-Authorized Reversal');
  const directReceipt = await supabaseDataService.recordDirectFinanceReceipt(
    {
      payment_type: 'donations',
      donor_or_student_name: 'Haji Muhammad Tariq',
      contact_phone: '+91-9811223344',
      amount: 15000,
      transaction_id: 'CASH-VOUCHER-2026-14',
      payment_method: 'cash',
      notes: 'Madrasa library book donation'
    },
    'accountant',
    'Accountant Office'
  );
  assert.strictEqual(directReceipt.success, true);
  assert.match(directReceipt.receipt_number || '', /^REC-JHB-/);
  assert.strictEqual(directReceipt.ledgerEntry?.category, 'donations');
  assert.strictEqual(directReceipt.ledgerEntry?.is_verified_immutable, true);
  const directLedgerId = directReceipt.ledgerEntry!.id;
  const directPaymentId = directReceipt.paymentRecord!.id;

  // Accountant cannot reverse transactions
  const acctReverse = await supabaseDataService.reverseFinancialTransaction(
    { ledgerEntryId: directLedgerId, reason: 'Duplicate entry entered by mistake' },
    'accountant',
    'Accountant Office'
  );
  assert.strictEqual(acctReverse.success, false, 'Accountant must not authorize reversals');

  // Even President cannot permanently delete a verified/linked transaction
  memorySessionStorage.set('jh_preview_role', 'president');
  const presDeleteVerified = await supabaseDataService.deleteFinancialLedgerEntry(
    directLedgerId,
    'president',
    'Qari Muhammad Huzaifa Nawabi'
  );
  assert.strictEqual(presDeleteVerified.success, false, 'Verified ledger entry must not be deleted even by President');

  // President reversal requires mandatory >=5 char audit reason
  const shortReasonRev = await supabaseDataService.reverseFinancialTransaction(
    { ledgerEntryId: directLedgerId, reason: 'err' },
    'president',
    'Qari Muhammad Huzaifa Nawabi'
  );
  assert.strictEqual(shortReasonRev.success, false, 'Reversal without valid audit reason must be rejected');

  const validReversal = await supabaseDataService.reverseFinancialTransaction(
    { ledgerEntryId: directLedgerId, reason: 'Receipt entered twice in afternoon cash book' },
    'president',
    'Qari Muhammad Huzaifa Nawabi'
  );
  assert.strictEqual(validReversal.success, true);
  assert.strictEqual(validReversal.originalEntry?.is_reversed, true);
  assert.strictEqual(validReversal.reversalEntry?.entry_type, 'expense');
  assert.strictEqual(validReversal.reversalEntry?.category, 'donations');
  assert.strictEqual(validReversal.reversalEntry?.amount, 15000);
  assert.strictEqual(validReversal.reversalEntry?.reversal_of_entry_id, directLedgerId);

  const paymentRecords = await supabaseDataService.getPaymentRecords();
  const linkedPay = paymentRecords.find(p => p.id === directPaymentId);
  assert.strictEqual(linkedPay?.is_reversed, true, 'Linked PaymentRecord must reflect President reversal');

  const auditLogs = await supabaseDataService.getPaymentAuditLogs();
  assert.ok(auditLogs.some(l => l.action === 'reversal' && l.details.includes('Receipt entered twice')));
  console.log('  ✓ Direct receipts, verified immutability block & President counter-entry reversal verified');

  // ------------------------------------------------------------------
  // 4. Hero Banner Stock Removal & Daily Islamic Content Verification + CRUD
  // ------------------------------------------------------------------
  console.log('Test 4: Stock Hero Banner Removal & Daily Islamic Content Citation Enforcement + CRUD');
  const adHero01 = INITIAL_ADVERTISEMENTS.find(a => a.id === 'ad-hero-01');
  assert.ok(adHero01);
  assert.strictEqual(adHero01.status, 'paused', 'ad-hero-01 must be paused so decorative banner is not rendered');
  assert.strictEqual(adHero01.image_url, '', 'Stock Unsplash image URL must be cleared');
  assert.ok(!adHero01.video_url, 'Stock BigBuckBunny video URL must be cleared');

  // Initial content must have valid verified sources
  assert.ok(INITIAL_DAILY_ISLAMIC_CONTENT.length >= 2);
  for (const item of INITIAL_DAILY_ISLAMIC_CONTENT) {
    assert.ok(item.hadith_source.trim().length >= 4, 'Initial Hadith must cite verified collection');
    assert.ok(item.quran_reference.trim().length >= 3, 'Initial Quran verse must cite Surah/Ayah');
  }

  // Non-President cannot add/edit/delete Daily Islamic Content
  memorySessionStorage.set('jh_preview_role', 'accountant');
  const acctContentSave = await supabaseDataService.saveDailyIslamicContent(
    {
      scheduled_date: '2026-11-20',
      status: 'published',
      hadith_arabic: 'طَلَبُ الْعِلْمِ فَرِيضَةٌ',
      hadith_translation_en: 'Seeking knowledge is an obligation.',
      hadith_translation_ur: 'علمِ دین کا حاصل کرنا فرض ہے۔',
      hadith_source: 'Sunan Ibn Majah: 224',
      quran_arabic: 'وَقُل رَّبِّ زِدْنِي عِلْمًا',
      quran_reference: 'Surah Taha 20:114'
    },
    'accountant',
    'Accountant'
  );
  assert.strictEqual(acctContentSave.success, false, 'Accountant must not modify Daily Islamic Content');

  // Publishing without Hadith Source MUST fail (never allow fabricated/unsourced Hadith)
  memorySessionStorage.set('jh_preview_role', 'president');
  const missingSourceSave = await supabaseDataService.saveDailyIslamicContent(
    {
      scheduled_date: '2026-11-20',
      status: 'published',
      hadith_arabic: 'طَلَبُ الْعِلْمِ فَرِيضَةٌ عَلَى كُلِّ مُسْلِمٍ',
      hadith_translation_en: 'Seeking knowledge is an obligation upon every Muslim.',
      hadith_translation_ur: 'علم حاصل کرنا ہر مسلمان پر فرض ہے۔',
      hadith_source: '',
      quran_arabic: 'اقْرَأْ بِاسْمِ رَبِّكَ الَّذِي خَلَقَ',
      quran_reference: 'Surah Al-Alaq 96:1'
    },
    'president',
    'Qari Muhammad Huzaifa Nawabi'
  );
  assert.strictEqual(missingSourceSave.success, false, 'Publishing Hadith without source citation must fail');

  // President schedules valid verified Islamic reminder for 2026-11-20 IST
  const validContentSave = await supabaseDataService.saveDailyIslamicContent(
    {
      scheduled_date: '2026-11-20',
      status: 'scheduled',
      is_active: true,
      hadith_arabic: 'طَلَبُ الْعِلْمِ فَرِيضَةٌ عَلَى كُلِّ مُسْلِمٍ',
      hadith_translation_en: 'Seeking knowledge is an obligation upon every Muslim.',
      hadith_translation_hi: 'इल्म हासिल करना हर मुसलमान पर फ़र्ज़ है।',
      hadith_translation_ur: 'علمِ دین حاصل کرنا ہر مسلمان پر فرض ہے۔',
      hadith_source: 'Sunan Ibn Majah: 224',
      reminder_title_en: 'Daily Dedication to Sacred Knowledge',
      reminder_title_hi: 'इल्म-ए-दीन के लिए रोज़ाना की लगन',
      reminder_title_ur: 'حصولِ علمِ دین میں روزانہ کی محنت',
      reminder_body_en: 'Revise your memorization and lessons calmly after Fajr.',
      reminder_body_hi: 'फ़ज्र के बाद शांत मन से अपने सबक़ और हिफ़्ज़ की दोहराई करें।',
      reminder_body_ur: 'فجر کے بعد اطمینان سے اپنے سبق اور حفظ کی منزل کا اعادہ کریں۔',
      quran_arabic: 'اقْرَأْ بِاسْمِ رَبِّكَ الَّذِي خَلَقَ',
      quran_translation_en: 'Recite in the name of your Lord who created.',
      quran_translation_hi: 'पढ़ो अपने रब के नाम से जिसने पैदा किया।',
      quran_translation_ur: 'پڑھیے اپنے رب کے نام سے جس نے پیدا فرمایا۔',
      quran_reference: 'Surah Al-Alaq 96:1',
      dua_arabic: 'اللَّهُمَّ انْفَعْنِي بِمَا عَلَّمْتَنِي',
      dua_translation_en: 'O Allah, benefit me with what You have taught me.',
      dua_translation_hi: 'ऐ अल्लाह! जो कुछ तूने मुझे सिखाया है उससे मुझे नफ़ा पहुँचा।',
      dua_translation_ur: 'اے اللہ! جو علم تو نے مجھے سکھایا ہے اسے میرے لیے نافع بنا۔',
      dua_reference: 'Jami at-Tirmidhi: 3599'
    },
    'president',
    'Qari Muhammad Huzaifa Nawabi'
  );
  assert.strictEqual(validContentSave.success, true);
  const newContentId = validContentSave.content!.id;

  // IST Date selection returns exact scheduled entry for 2026-11-20
  const activeNov20 = await supabaseDataService.getActiveDailyIslamicContent('2026-11-20');
  assert.strictEqual(activeNov20.id, newContentId);

  // Deactivate & delete cleanly
  const deactRes = await supabaseDataService.toggleDailyIslamicContentActive(
    newContentId,
    false,
    'president',
    'Qari Muhammad Huzaifa Nawabi'
  );
  assert.strictEqual(deactRes.success, true);
  assert.strictEqual(deactRes.content?.is_active, false);

  const afterDeact = await supabaseDataService.getActiveDailyIslamicContent('2026-11-20');
  assert.notStrictEqual(afterDeact.id, newContentId, 'Deactivated entry must not be selected for public display');

  const delRes = await supabaseDataService.deleteDailyIslamicContent(
    newContentId,
    'president',
    'Qari Muhammad Huzaifa Nawabi'
  );
  assert.strictEqual(delRes.success, true);
  console.log('  ✓ Stock hero banner removal & Daily Islamic Content verified');

  // ------------------------------------------------------------------
  // 5. Institutional Invariants Check (Courses, tch-005, INR, EN/HI/UR Parity)
  // ------------------------------------------------------------------
  console.log('Test 5: Institutional Invariants (INR ₹, 8 Courses, tch-005 & EN/HI/UR parity)');
  assert.strictEqual(formatCurrency(125000, 'en'), '₹1,25,000');
  assert.strictEqual(OFFICIAL_COURSES.length, 8);
  assert.strictEqual(INITIAL_TEACHERS.find(t => t.id === 'tch-005')?.name, 'Mufti Muhammad Arshad');
  assert.deepStrictEqual(getMissingTranslationKeys(), { en: [], hi: [], ur: [] });
  console.log('  ✓ Institutional invariants intact');

  console.log('\nALL FINANCE GOVERNANCE & DAILY ISLAMIC CONTENT TESTS PASSED!');
}

runTests().catch(err => {
  console.error('Governance & Daily Content test suite failed:', err);
  process.exit(1);
});
