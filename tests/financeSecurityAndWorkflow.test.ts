// Comprehensive Security, Authorization, Workflow & Backup/Migration Tests for Finance Department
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
  dispatchEvent: () => true
};

(globalThis as any).FileReader = class MockFileReader {
  result: string | null = null;
  onload: (() => void) | null = null;
  onerror: (() => void) | null = null;

  async readAsDataURL(file: File) {
    try {
      const buf = Buffer.from(await file.arrayBuffer());
      const mime = file.type || 'image/png';
      this.result = `data:${mime};base64,${buf.toString('base64')}`;
      this.onload?.();
    } catch {
      this.onerror?.();
    }
  }
};

async function runTests() {
  process.env.VITE_APP_ENV = 'development';
  process.env.VITE_SUPABASE_URL = 'https://mock-unit-test.supabase.co';
  process.env.VITE_SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_mock_unit_test_key';

  const { supabaseDataService, normalizeAccountType } = await import('../src/services/supabaseDataService');
  const { supabase } = await import('../src/services/supabaseClient');

  console.log('--- RUNNING FINANCE SECURITY, WORKFLOW & MIGRATION TESTS ---');

  const originalAuth = supabase ? (supabase as any).auth : null;
  const originalFrom = supabase ? (supabase as any).from : null;
  const originalRpc = supabase ? (supabase as any).rpc : null;
  const originalStorage = supabase ? (supabase as any).storage : null;

  try {
    // ------------------------------------------------------------------
    // 1. Account Type Normalization (Legacy -> Canonical)
    // ------------------------------------------------------------------
    console.log('Test 1: Canonical QR account type normalization preserves legacy configs');
    assert.strictEqual(normalizeAccountType('zakat_current'), 'zakat_dedicated');
    assert.strictEqual(normalizeAccountType('zakat_dedicated'), 'zakat_dedicated');
    assert.strictEqual(normalizeAccountType('trust_savings'), 'savings');
    assert.strictEqual(normalizeAccountType('savings'), 'savings');
    assert.strictEqual(normalizeAccountType('trust_current'), 'current');
    assert.strictEqual(normalizeAccountType('current'), 'current');
    assert.strictEqual(normalizeAccountType('waqf'), 'waqf');
    assert.strictEqual(normalizeAccountType('trust'), 'trust');
    assert.strictEqual(normalizeAccountType(undefined), 'trust');
    console.log('  ✓ normalizeAccountType passed');

    // ------------------------------------------------------------------
    // 2. Payment Security: Reject missing/undefined/empty/unauthorized roles
    // ------------------------------------------------------------------
    console.log('Test 2: Finance actions reject missing, empty, unauthorized, inactive, or unauthenticated callers');
    memorySessionStorage.clear();
    if (supabase) {
      (supabase as any).auth = {
        getSession: async () => ({ data: { session: null }, error: null })
      };
    }

    const samplePng = new File([new Uint8Array([137, 80, 78, 71])], 'qr.png', { type: 'image/png' });

    for (const badRole of [undefined, '', 'student', 'teacher', 'parent', 'nazim']) {
      const r1 = await supabaseDataService.verifyPaymentRecord('pay-001', 'Attacker', undefined, badRole as any);
      const r2 = await supabaseDataService.rejectPaymentRecord('pay-001', badRole as any, 'Attacker', 'Invalid UTR');
      const r3 = await supabaseDataService.updateFeeInvoiceStatus('inv-103', 'paid', badRole as any, 'Attacker');
      const r4 = await supabaseDataService.createFeeInvoice(
        { student_reg: 'JHB-2026-999', student_name: 'Test', amount: 1000, month_year: 'Dec', due_date: '2026-12-31' },
        badRole as any
      );
      const r5 = await supabaseDataService.addFinancialLedgerEntry(
        { entry_type: 'expense', category: 'utilities', title: 'Test', amount: 500, date: '2026-11-01', payment_mode: 'cash' },
        badRole as any,
        'Attacker'
      );
      const r6 = await supabaseDataService.deleteFinancialLedgerEntry('led-1', badRole as any, 'Attacker');
      const r7 = await supabaseDataService.updateAccountantPermissions({ can_verify_payments: true }, badRole as any, 'Attacker');
      const r8 = await supabaseDataService.updatePresidentPaymentConfig('zakat', { upi_id: 'fake@upi' }, badRole as any, 'Attacker');
      const r9 = await supabaseDataService.uploadPaymentQRImage('zakat', samplePng, badRole as any);

      for (const res of [r1, r2, r3, r4, r5, r6, r7, r8, r9]) {
        assert.strictEqual(res.success, false, `Role "${String(badRole)}" must be denied`);
      }
    }

    // Even claiming 'president' WITHOUT an active Supabase session or matching preview role MUST fail!
    const spoofNoSession = await supabaseDataService.verifyPaymentRecord(
      'pay-001',
      'Spoofed Client President',
      undefined,
      'president',
      'Fake Approval',
      { actorUserId: 'fake-id', actorIsActive: true }
    );
    assert.strictEqual(spoofNoSession.success, false, 'Unauthenticated client claiming president must be denied');

    // Preview role mismatch MUST fail!
    memorySessionStorage.set('jh_preview_role', 'accountant');
    const previewMismatch = await supabaseDataService.verifyPaymentRecord(
      'pay-001',
      'Accountant',
      undefined,
      'president'
    );
    assert.strictEqual(previewMismatch.success, false, 'Session role mismatch must be denied');

    // Deactivated profile MUST fail even when session matches!
    memorySessionStorage.set('jh_preview_role', 'president');
    const inactiveRes = await supabaseDataService.verifyPaymentRecord(
      'pay-001',
      'Inactive President',
      undefined,
      'president',
      undefined,
      { actorUserId: 'prf-pres', actorIsActive: false }
    );
    assert.strictEqual(inactiveRes.success, false, 'Inactive user must be denied');
    console.log('  ✓ Missing, unauthorized, spoofed, mismatched, and inactive actors rejected');

    // ------------------------------------------------------------------
    // 3. Live Supabase Mode: Server-Side Profile + RBAC + No Swallowed DB Errors
    // ------------------------------------------------------------------
    console.log('Test 3: Live Supabase mode validates public.profiles, accountant_permissions, and propagates DB errors');
    memorySessionStorage.clear();

    if (supabase) {
      // Case 3a: Session belongs to a student in public.profiles -> MUST fail even if client says 'president'
      (supabase as any).auth = {
        getSession: async () => ({ data: { session: { user: { id: 'usr-student-1' } } }, error: null })
      };
      (supabase as any).from = (table: string) => {
        if (table === 'profiles') {
          return {
            select: () => ({
              eq: () => ({
                maybeSingle: async () => ({
                  data: { id: 'usr-student-1', role: 'student', is_active: true, full_name: 'Student' },
                  error: null
                })
              })
            })
          };
        }
        throw new Error(`Unexpected query to ${table}`);
      };
      const forgedRoleLive = await supabaseDataService.verifyPaymentRecord(
        'pay-001',
        'Student Forging President',
        undefined,
        'president'
      );
      assert.strictEqual(forgedRoleLive.success, false);
      assert.match(forgedRoleLive.error || '', /Access Denied/i);

      // Case 3b: Session belongs to Accountant with can_verify_payments = false -> MUST fail
      (supabase as any).auth = {
        getSession: async () => ({ data: { session: { user: { id: 'usr-acct-1' } } }, error: null })
      };
      (supabase as any).from = (table: string) => {
        if (table === 'profiles') {
          return {
            select: () => ({
              eq: () => ({
                maybeSingle: async () => ({
                  data: { id: 'usr-acct-1', role: 'accountant', is_active: true, full_name: 'Accountant' },
                  error: null
                })
              })
            })
          };
        }
        if (table === 'accountant_permissions') {
          return {
            select: () => ({
              limit: () => ({
                maybeSingle: async () => ({
                  data: {
                    can_verify_payments: false,
                    can_reject_payments: false,
                    can_manage_fees: false,
                    can_manage_payment_settings: false
                  },
                  error: null
                })
              })
            })
          };
        }
        throw new Error(`Unexpected query to ${table}`);
      };
      const acctBlocked = await supabaseDataService.verifyPaymentRecord(
        'pay-001',
        'Accountant',
        undefined,
        'accountant',
        undefined,
        { actorUserId: 'usr-acct-1', actorIsActive: true }
      );
      assert.strictEqual(acctBlocked.success, false);
      assert.match(acctBlocked.error || '', /can_verify_payments/i);

      // Case 3c: Live DB failure in verify_payment_record RPC MUST fail honestly (no silent fallback)
      (supabase as any).auth = {
        getSession: async () => ({ data: { session: { user: { id: 'usr-pres-1' } } }, error: null })
      };
      (supabase as any).from = (table: string) => {
        if (table === 'profiles') {
          return {
            select: () => ({
              eq: () => ({
                maybeSingle: async () => ({
                  data: { id: 'usr-pres-1', role: 'president', is_active: true, full_name: 'President' },
                  error: null
                })
              })
            })
          };
        }
        return {
          select: () => ({
            eq: () => ({
              maybeSingle: async () => ({ data: null, error: { message: 'RLS denied', code: '42501' } })
            })
          })
        };
      };
      (supabase as any).rpc = async () => ({
        data: null,
        error: { message: 'new row violates check constraint', code: '23514' }
      });

      const liveRpcFailure = await supabaseDataService.verifyPaymentRecord(
        'pay-001',
        'President',
        undefined,
        'president',
        undefined,
        { actorUserId: 'usr-pres-1', actorIsActive: true }
      );
      assert.strictEqual(liveRpcFailure.success, false, 'Live DB failure must NOT fall back silently');
      assert.match(liveRpcFailure.error || '', /constraint|failed/i);
    }
    console.log('  ✓ Live Supabase RBAC, profile checks, and honest error propagation verified');

    // ------------------------------------------------------------------
    // 4. End-to-End Preview Workflow: Submit -> Duplicate Block -> Reject -> Resubmit -> Verify -> Receipt + Fee Paid + Idempotent Ledger
    // ------------------------------------------------------------------
    console.log('Test 4: Payment workflow lifecycle, RBAC delegation, unique receipts, and idempotent ledger');
    memorySessionStorage.set('jh_preview_role', 'president');

    // Public fee payment submission starts pending_verification
    const feeSubmit = await supabaseDataService.submitPaymentTransaction({
      payment_type: 'fees',
      donor_or_student_name: 'Student Test (Guardian)',
      contact_phone: '9876543210',
      amount: 2500,
      transaction_id: 'UTR-UNIQUE-771122',
      payment_method: 'qr_upi',
      fee_invoice_id: 'RCP-103',
      student_reg_no: 'JHB-2026-103',
      notes: 'Term Fee'
    });
    assert.strictEqual(feeSubmit.success, true);
    assert.strictEqual(feeSubmit.record?.status, 'pending_verification');
    assert.strictEqual(feeSubmit.record?.receipt_number, undefined);
    const firstPaymentId = feeSubmit.record!.id;

    // Duplicate active UTR blocked
    const dupSubmit = await supabaseDataService.submitPaymentTransaction({
      payment_type: 'zakat',
      donor_or_student_name: 'Duplicate Test',
      contact_phone: '9876543210',
      amount: 1000,
      transaction_id: 'utr-unique-771122',
      payment_method: 'qr_upi'
    });
    assert.strictEqual(dupSubmit.success, false, 'Duplicate active UTR must be rejected');

    // Reject requires >= 3 chars reason
    const shortReject = await supabaseDataService.rejectPaymentRecord(
      firstPaymentId,
      'president',
      'President',
      'no'
    );
    assert.strictEqual(shortReject.success, false);

    const goodReject = await supabaseDataService.rejectPaymentRecord(
      firstPaymentId,
      'president',
      'President',
      'Bank statement mismatch'
    );
    assert.strictEqual(goodReject.success, true);

    // Resubmission with corrected payment using same UTR is allowed after rejection
    const resubmit = await supabaseDataService.submitPaymentTransaction({
      payment_type: 'fees',
      donor_or_student_name: 'Student Test (Guardian)',
      contact_phone: '9876543210',
      amount: 2500,
      transaction_id: 'UTR-UNIQUE-771122',
      payment_method: 'qr_upi',
      fee_invoice_id: 'RCP-103',
      student_reg_no: 'JHB-2026-103'
    });
    assert.strictEqual(resubmit.success, true);
    const secondPaymentId = resubmit.record!.id;

    // Grant Accountant verify permission and verify as Accountant
    const permGrant = await supabaseDataService.updateAccountantPermissions(
      { can_verify_payments: true },
      'president',
      'President'
    );
    assert.strictEqual(permGrant.success, true);

    memorySessionStorage.set('jh_preview_role', 'accountant');
    // Accountant cannot call President-only operations even with preview session
    const acctUpdatePerms = await supabaseDataService.updateAccountantPermissions(
      { can_manage_payment_settings: true },
      'accountant',
      'Accountant'
    );
    assert.strictEqual(acctUpdatePerms.success, false);

    const ledgerBefore = await supabaseDataService.getFinancialLedgerEntries();
    const verifyRes = await supabaseDataService.verifyPaymentRecord(
      secondPaymentId,
      'Accountant',
      undefined,
      'accountant',
      'Matched in statement'
    );
    assert.strictEqual(verifyRes.success, true);
    assert.match(verifyRes.receipt_number || '', /^REC-JHB-/);

    // Double verification blocked and does not duplicate ledger entry
    const doubleVerify = await supabaseDataService.verifyPaymentRecord(
      secondPaymentId,
      'Accountant',
      undefined,
      'accountant'
    );
    assert.strictEqual(doubleVerify.success, false, 'Already-verified payment must not verify twice');

    const ledgerAfter = await supabaseDataService.getFinancialLedgerEntries();
    const linkedEntries = ledgerAfter.filter(e => e.linked_payment_id === secondPaymentId);
    assert.strictEqual(linkedEntries.length, 1, 'Exactly one income ledger entry must be created per verified payment');
    assert.strictEqual(ledgerAfter.length, ledgerBefore.length + 1);

    // Linked invoice RCP-103 marked paid automatically
    const invoices = await supabaseDataService.getFeeInvoices();
    const linkedInv = invoices.find(i => i.invoice_no === 'RCP-103');
    assert.strictEqual(linkedInv?.status, 'paid');

    // QR upload validation rejects invalid types (.svg)
    memorySessionStorage.set('jh_preview_role', 'president');
    const badQr = await supabaseDataService.uploadPaymentQRImage(
      'zakat',
      new File([new Uint8Array([1, 2, 3])], 'evil.svg', { type: 'image/svg+xml' }),
      'president'
    );
    assert.strictEqual(badQr.success, false);

    const goodQr = await supabaseDataService.uploadPaymentQRImage(
      'zakat',
      samplePng,
      'president'
    );
    assert.strictEqual(goodQr.success, true);
    assert.strictEqual(goodQr.storage_type, 'local_preview');
    console.log('  ✓ Payment lifecycle, RBAC delegation, unique receipts, invoice sync & QR validation passed');

    // ------------------------------------------------------------------
    // 5. Local Backup Export & Deduplicated Cloud Migration (Non-Destructive)
    // ------------------------------------------------------------------
    console.log('Test 5: Local backup export & non-destructive cloud migration with deduplication');
    memorySessionStorage.set('jh_preview_role', 'president');
    const backup = supabaseDataService.exportLocalFinanceBackup();
    assert.ok(backup.exported_at);
    assert.ok(backup.counts.qr_configs >= 5);
    assert.ok(backup.counts.payment_records >= 2);
    assert.ok(backup.counts.fee_invoices >= 1);
    assert.ok(backup.counts.ledger_entries >= 1);

    // Verify backup metadata reflects official INR currency and institution profile
    assert.strictEqual(backup.currency, 'INR');
    assert.strictEqual(backup.institution, 'JAMIA HASSAN BIN SABIT');
    assert.strictEqual(backup.president, 'Qari Muhammad Huzaifa Nawabi');
    assert.strictEqual(backup.address, 'B-20/21/1, Okhla Vihar, Shaheen Bagh, New Delhi, India');

    // Verify migrateLocalFinanceToSupabase deduplicates cleanly in Live President mode without deleting localStorage
    memorySessionStorage.clear();
    const insertedTables: string[] = [];
    if (supabase) {
      (supabase as any).auth = {
        getSession: async () => ({ data: { session: { user: { id: 'usr-pres-live' } } }, error: null })
      };
      (supabase as any).from = (table: string) => {
        if (table === 'profiles') {
          return {
            select: () => ({
              eq: () => ({
                maybeSingle: async () => ({
                  data: { id: 'usr-pres-live', role: 'president', is_active: true, full_name: 'President' },
                  error: null
                })
              })
            })
          };
        }
        return {
          select: async () => {
            if (table === 'payment_records') {
              // Pretend pay-001 or UTR-UNIQUE-771122 already exists in cloud to verify deduplication
              return {
                data: [{ id: secondPaymentId, reference_number: resubmit.record!.reference_number, transaction_id: 'UTR-UNIQUE-771122', status: 'verified' }],
                error: null
              };
            }
            if (table === 'accountant_permissions') {
              return { data: [{ id: 'perm-default' }], error: null };
            }
            return { data: [], error: null };
          },
          insert: async (_rows: any[]) => {
            insertedTables.push(table);
            return { error: null };
          }
        };
      };
    }

    const migrationRes = await supabaseDataService.migrateLocalFinanceToSupabase(
      'president',
      { actorUserId: 'usr-pres-live', actorIsActive: true }
    );
    assert.strictEqual(migrationRes.success, true);
    assert.ok(migrationRes.migrated.qr_configs >= 5);
    assert.ok(migrationRes.skipped_duplicates >= 2, 'Existing cloud payment + permissions must be skipped, not overwritten');
    assert.ok(insertedTables.includes('qr_payment_configs'));
    // Confirm localStorage was never wiped
    assert.ok(memoryLocalStorage.get('jh_payment_records_v2'));
    console.log('  ✓ Export backup & idempotent cloud migration verified (localStorage preserved)');

    // ------------------------------------------------------------------
    // 6. Official INR Currency Formatting, Institution Details & i18n Parity
    // ------------------------------------------------------------------
    console.log('Test 6: Official INR currency grouping, institutional details & EN/HI/UR parity');
    const { formatCurrency, OFFICIAL_CURRENCY_LABELS } = await import('../src/utils/numberFormat');
    const { MADRASA_INFO } = await import('../src/data/madrasaData');
    const { getMissingTranslationKeys } = await import('../src/i18n/translations');

    assert.strictEqual(formatCurrency(125000, 'en'), '₹1,25,000');
    assert.strictEqual(formatCurrency(125000, 'hi'), '₹1,25,000');
    assert.strictEqual(formatCurrency(125000, 'ur'), '₹۱،۲۵،۰۰۰');
    assert.strictEqual(OFFICIAL_CURRENCY_LABELS.en, 'Indian Rupee (INR)');
    assert.strictEqual(OFFICIAL_CURRENCY_LABELS.hi, 'भारतीय रुपया (INR)');
    assert.strictEqual(OFFICIAL_CURRENCY_LABELS.ur, 'بھارتی روپیہ (INR)');

    assert.strictEqual(MADRASA_INFO.name_en, 'JAMIA HASSAN BIN SABIT');
    assert.strictEqual(MADRASA_INFO.name, 'جامعہ حسّان بن ثابتؓ');
    assert.strictEqual(MADRASA_INFO.name_hi, 'जामिया हस्सान बिन साबित');
    assert.strictEqual(MADRASA_INFO.president_en, 'Qari Muhammad Huzaifa Nawabi');
    assert.strictEqual(MADRASA_INFO.president_hi, 'क़ारी मुहम्मद हुज़ैफ़ा नवाबी');
    assert.strictEqual(MADRASA_INFO.president_ur, 'قاری محمد حذیفہ نوابی');
    assert.strictEqual(MADRASA_INFO.address_en, 'B-20/21/1, Okhla Vihar, Shaheen Bagh, New Delhi, India');
    assert.strictEqual(MADRASA_INFO.currency_code, 'INR');

    const missingKeys = getMissingTranslationKeys();
    assert.deepStrictEqual(missingKeys, { en: [], hi: [], ur: [] });

    // Verify demo cleanup: online classes use IST (not PKT), synthetic +92/.edu.pk removed, historical amounts preserved
    const {
      INITIAL_CLASSES,
      INITIAL_TEACHERS,
      INITIAL_GUARDIANS,
      INITIAL_PAYMENT_RECORDS,
      ZAKAT_FUNDS
    } = await import('../src/data/madrasaData');
    const onlineSchedules = INITIAL_CLASSES.filter(c => c.class_type === 'online').map(c => c.schedule_time);
    assert.ok(onlineSchedules.every(s => s.includes('IST') && !s.includes('PKT')), 'Online classes must use IST');
    assert.ok(INITIAL_TEACHERS.every(t => !t.phone.includes('+92') && !t.email.includes('.edu.pk')));
    assert.ok(INITIAL_GUARDIANS.every(g => !g.guardian_phone.includes('+92') && !(g.guardian_email || '').includes('example.com')));
    assert.deepStrictEqual(
      INITIAL_PAYMENT_RECORDS.map(p => ({ id: p.id, amount: p.amount })),
      [
        { id: 'pay-001', amount: 50000 },
        { id: 'pay-002', amount: 100000 },
        { id: 'pay-003', amount: 2500 },
        { id: 'pay-004', amount: 3000 }
      ],
      'Historical payment record amounts must remain strictly untouched'
    );
    assert.ok(ZAKAT_FUNDS.length >= 3);
    console.log('  ✓ INR Indian grouping, official details, demo cleanup & preserved amounts, and 0 missing EN/HI/UR keys verified');

    console.log('\nALL FINANCE SECURITY, WORKFLOW & MIGRATION TESTS PASSED!');
  } finally {
    if (supabase) {
      (supabase as any).auth = originalAuth;
      (supabase as any).from = originalFrom;
      (supabase as any).rpc = originalRpc;
      (supabase as any).storage = originalStorage;
    }
  }
}

runTests().catch(err => {
  console.error('Finance test suite failed:', err);
  process.exit(1);
});
