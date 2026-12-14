// Comprehensive P0/P1 Security, RBAC, Schema Compatibility, Workflow, Zakat INR & IST Timezone Tests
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
  location: { hostname: 'localhost' },
  dispatchEvent: () => true
};

async function runTests() {
  console.log('--- RUNNING P0/P1 SECURITY, SCHEMA COMPATIBILITY & FEATURE TESTS ---');

  process.env.VITE_APP_ENV = 'development';
  process.env.VITE_SUPABASE_URL = 'https://mock-unit-test.supabase.co';
  process.env.VITE_SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_mock_unit_test_key';

  const { authService } = await import('../src/services/authService');
  const { isDemoPreviewEnabled } = await import('../src/context/AuthContext');
  const { supabaseDataService } = await import('../src/services/supabaseDataService');
  const { supabase } = await import('../src/services/supabaseClient');
  const { getKolkataCurrentDate, getKolkataWeekday } = await import('../src/utils/adScheduleUtils');
  const { INITIAL_TEACHERS } = await import('../src/data/madrasaData');

  const originalAuth = supabase ? (supabase as any).auth : null;
  const originalFrom = supabase ? (supabase as any).from : null;
  const originalStorage = supabase ? (supabase as any).storage : null;
  const originalHostname = (globalThis as any).window.location.hostname;

  try {
    // ------------------------------------------------------------------
    // 1. public.profiles Schema Compatibility (No non-existent email column)
    //    & Self-Signup Privilege Escalation Prevention
    // ------------------------------------------------------------------
    console.log('Test 1: authService omits non-existent profiles.email & blocks privileged self-signup roles');
    let selectedProfileCols = '';
    let insertedProfilePayload: any = null;
    let signUpMetadataRole = '';

    if (supabase) {
      (supabase as any).from = (table: string) => {
        assert.strictEqual(table, 'profiles');
        return {
          select: (cols: string) => {
            selectedProfileCols = cols;
            return {
              eq: () => ({
                single: async () => ({
                  data: {
                    id: 'usr-101',
                    full_name: 'Verified Instructor',
                    role: 'teacher',
                    phone: '',
                    is_active: true,
                    created_at: '2026-11-12T10:00:00Z'
                  },
                  error: null
                })
              })
            };
          },
          insert: async (rows: any[]) => {
            insertedProfilePayload = rows[0];
            return { data: rows, error: null };
          }
        };
      };

      const prof = await authService.getUserProfile('usr-101', 'instructor@example.invalid');
      assert.ok(prof, 'Profile must hydrate cleanly');
      assert.ok(!selectedProfileCols.split(',').map(s => s.trim()).includes('email'), 'Select list must NOT query profiles.email');
      assert.strictEqual(prof?.email, 'instructor@example.invalid', 'Email must hydrate from auth session email');

      (supabase as any).auth = {
        signUp: async (opts: any) => {
          signUpMetadataRole = opts?.options?.data?.role;
          return {
            data: { user: { id: 'usr-new-1', email: opts.email } },
            error: null
          };
        }
      };

      // Attempt self-signup with privileged 'president' or 'admin' role
      const escalated = await authService.signUpWithEmail('attacker@example.invalid', 'Pass@1234', 'Attacker', 'president');
      assert.strictEqual(escalated.error, null);
      assert.strictEqual(signUpMetadataRole, 'student', 'Privileged role in self-signup must downgrade to student');
      assert.strictEqual(insertedProfilePayload?.role, 'student');
      assert.ok(!('email' in (insertedProfilePayload || {})), 'Profile insert must omit non-existent email column');
    }
    console.log('  ✓ authService profiles schema compatibility & self-signup whitelist verified');

    // ------------------------------------------------------------------
    // 2. Demo Preview Guard (Isolated localhost/dev only)
    // ------------------------------------------------------------------
    console.log('Test 2: Demo preview switching helper & location guard');
    (globalThis as any).window.location.hostname = 'localhost';
    assert.strictEqual(isDemoPreviewEnabled(), true);
    (globalThis as any).window.location.hostname = 'jamiahassanbinsabit.org';
    const metaEnv = (typeof import.meta !== 'undefined' && (import.meta as any).env) || {};
    if (metaEnv.PROD === true && metaEnv.VITE_ENABLE_DEMO_PREVIEW !== 'true') {
      assert.strictEqual(isDemoPreviewEnabled(), false);
    }
    (globalThis as any).window.location.hostname = originalHostname;
    console.log('  ✓ Demo preview isolation guard verified');

    // ------------------------------------------------------------------
    // 3. Academic & Admin RBAC Rejects 'admin', Empty, and Unauthorized Roles
    // ------------------------------------------------------------------
    console.log('Test 3: Academic mutations reject missing, admin, and unauthorized roles');
    memorySessionStorage.clear();
    if (supabase) {
      (supabase as any).auth = {
        getSession: async () => ({ data: { session: null }, error: null })
      };
    }

    const booksBefore = await supabaseDataService.getBooks();
    const targetBookId = booksBefore[0]?.id || 'bk-001';

    for (const badRole of [undefined, '', 'admin', 'nazim', 'student', 'parent']) {
      const cRes = await supabaseDataService.createClass(
        {
          name: 'Unauthorized Test Class',
          name_ur: 'غیر مجاز کلاس',
          class_type: 'online',
          teacher_id: 'tch-001',
          teacher_name: 'Teacher',
          schedule_days: ['Monday'],
          start_time: '09:00 AM',
          end_time: '10:00 AM',
          is_active: true
        },
        { role: badRole as any, fullName: 'Unauthorized' }
      );
      const bRes = await supabaseDataService.updateBook(targetBookId, { title: 'Tampered' }, badRole as any);
      const sRes = await supabaseDataService.updateStudentStatus('std-001', 'suspended', badRole as any);
      const tRes = await supabaseDataService.updateFreeTrialConfig({ is_enabled: false }, badRole as any);

      assert.strictEqual(cRes.success, false, `createClass must deny role ${String(badRole)}`);
      assert.strictEqual(bRes.success, false, `updateBook must deny role ${String(badRole)}`);
      assert.strictEqual(sRes.success, false, `updateStudentStatus must deny role ${String(badRole)}`);
      assert.strictEqual(tRes.success, false, `updateFreeTrialConfig must deny role ${String(badRole)}`);
    }

    // Authorized President in isolated preview can add & update Book and Free Trial config
    memorySessionStorage.set('jh_preview_role', 'president');
    const addedBook = await supabaseDataService.addBook(
      {
        title: 'Nurul Idah',
        title_hi: 'नूरुल ईज़ाह',
        title_ur: 'نور الایضاح',
        course_id: 'diniyat-5yr',
        subject_id: 'subj-fiqh',
        author: 'Imam Shurunbulali',
        description: 'Classical Hanafi Fiqh text',
        order_index: 1,
        is_published: true
      },
      'president',
      'Qari Muhammad Huzaifa Nawabi'
    );
    assert.strictEqual(addedBook.success, true);
    assert.ok(addedBook.book?.id);
    const authBookUpdate = await supabaseDataService.updateBook(addedBook.book!.id, { title_hi: 'अपडेटेड पुस्तक' }, 'president');
    assert.strictEqual(authBookUpdate.success, true);
    console.log('  ✓ Academic RBAC guards verified (unauthorized & admin denied; president allowed)');

    // ------------------------------------------------------------------
    // 4. Fresh Signed URL Generation for Payment Proofs + RBAC
    // ------------------------------------------------------------------
    console.log('Test 4: Fresh signed URL generation for payment proofs enforces RBAC and avoids stale cached URLs');
    memorySessionStorage.clear();
    if (supabase) {
      (supabase as any).auth = {
        getSession: async () => ({ data: { session: { user: { id: 'usr-acct-signed' } } }, error: null })
      };
      (supabase as any).from = (table: string) => {
        if (table === 'profiles') {
          return {
            select: () => ({
              eq: () => ({
                maybeSingle: async () => ({
                  data: { id: 'usr-acct-signed', role: 'accountant', is_active: true, full_name: 'Accountant' },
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
                  data: { can_view_submissions: true },
                  error: null
                })
              })
            })
          };
        }
        return { select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: null, error: null }) }) }) };
      };
      let signedCalls = 0;
      let capturedPath = '';
      (supabase as any).storage = {
        from: (bucket: string) => {
          assert.strictEqual(bucket, 'payment-proofs');
          return {
            createSignedUrl: async (path: string, ttl: number) => {
              signedCalls++;
              capturedPath = path;
              assert.strictEqual(ttl, 3600);
              return { data: { signedUrl: `https://storage.example.invalid/signed/${path}?sig=${signedCalls}` }, error: null };
            }
          };
        }
      };

      const signed1 = await supabaseDataService.getPaymentProofSignedUrl(
        { id: 'pay-proof-1', proof_storage_path: 'proofs/2026/receipt-1.jpg', proof_image_url: 'https://expired.example.invalid/old' },
        'accountant',
        { actorUserId: 'usr-acct-signed', actorIsActive: true }
      );
      const signed2 = await supabaseDataService.getPaymentProofSignedUrl(
        { id: 'pay-proof-1', proof_storage_path: 'proofs/2026/receipt-1.jpg', proof_image_url: 'https://expired.example.invalid/old' },
        'accountant',
        { actorUserId: 'usr-acct-signed', actorIsActive: true }
      );

      assert.strictEqual(signed1.success, true);
      assert.strictEqual(signed1.isSigned, true);
      assert.strictEqual(capturedPath, 'proofs/2026/receipt-1.jpg');
      assert.notStrictEqual(signed1.url, signed2.url, 'Must generate a fresh signed URL on each access');

      const studentBlockedProof = await supabaseDataService.getPaymentProofSignedUrl(
        { id: 'pay-proof-1', proof_storage_path: 'proofs/2026/receipt-1.jpg' },
        'student'
      );
      assert.strictEqual(studentBlockedProof.success, false);
    }
    console.log('  ✓ Payment proof signed URL generation & RBAC verified');

    // ------------------------------------------------------------------
    // 5. Public Fee Lookup PII Masking & Guardian Last-4 Verification
    // ------------------------------------------------------------------
    console.log('Test 5: Fee account lookup masks PII by default and reveals after staff/owner/phone-last4 verification');
    const maskedFee = supabaseDataService.getStudentFeeAccount('JHB-2026-103');
    assert.strictEqual(maskedFee.found, true);
    assert.strictEqual(maskedFee.pii_masked, true);
    assert.strictEqual(maskedFee.requires_verification, true);
    assert.ok(maskedFee.student_name?.includes('*'), `Name "${maskedFee.student_name}" should be masked`);
    assert.strictEqual(maskedFee.upi_payment_uri, undefined, 'UPI deep link hidden until verified');

    const staffUnmaskedFee = supabaseDataService.getStudentFeeAccount('JHB-2026-103', { actorRole: 'accountant' });
    assert.strictEqual(staffUnmaskedFee.found, true);
    assert.strictEqual(staffUnmaskedFee.pii_masked, false);
    assert.strictEqual(staffUnmaskedFee.student_name, 'Bilal Ahmad');

    const studentsList = await supabaseDataService.getStudents();
    const bilal = studentsList.find(s => s.student_registration_no === 'JHB-2026-103');
    if (bilal?.guardian_phone && bilal.guardian_phone.replace(/\D/g, '').length >= 4) {
      const digits = bilal.guardian_phone.replace(/\D/g, '');
      const last4 = digits.slice(-4);
      const phoneUnmaskedFee = supabaseDataService.getStudentFeeAccount('JHB-2026-103', { verificationPhoneLast4: last4 });
      assert.strictEqual(phoneUnmaskedFee.pii_masked, false);
      assert.strictEqual(phoneUnmaskedFee.student_name, 'Bilal Ahmad');
    }
    console.log('  ✓ Fee account PII masking & phone-last-4 verification verified');

    // ------------------------------------------------------------------
    // 6. Teacher Class Logs: Prod Schema Notes Packing & Teacher Filter
    // ------------------------------------------------------------------
    console.log('Test 6: Teacher class logs pack metadata safely for Prod schema & filter by teacherId');
    let insertedLogRow: any = null;
    memorySessionStorage.clear();
    if (supabase) {
      (supabase as any).auth = {
        getSession: async () => ({ data: { session: { user: { id: 'usr-tch-001' } } }, error: null })
      };
      (supabase as any).from = (table: string) => {
        assert.strictEqual(table, 'teacher_class_logs');
        return {
          insert: async (rows: any[]) => {
            insertedLogRow = rows[0];
            return { data: rows, error: null };
          }
        };
      };

      const logRes = await supabaseDataService.recordTeacherLog({
        class_id: 'cls-diniyat-online',
        class_name: '5-Year Diniyat (Online)',
        teacher_id: 'tch-001',
        teacher_name: 'Sheikh Saeed',
        date: '2026-11-12',
        topic_covered: 'Kitab al-Taharah Lesson 4',
        duration_minutes: 60,
        attendance_count: 24,
        notes: 'Completed Wudu rulings'
      });

      assert.strictEqual(logRes.success, true);
      assert.ok(insertedLogRow, 'Should insert into teacher_class_logs');
      assert.ok(insertedLogRow.notes.startsWith('[JHBS_LOG]'), 'Metadata should pack into notes column');
      assert.strictEqual('topic_covered' in insertedLogRow, false, 'Must not send non-existent Prod column topic_covered');
    }

    memorySessionStorage.set('jh_preview_role', 'teacher');
    const teacherFilteredLogs = await supabaseDataService.getTeacherLogs('tch-001');
    assert.ok(teacherFilteredLogs.length >= 1);
    assert.ok(teacherFilteredLogs.every(l => l.teacher_id === 'tch-001'));
    console.log('  ✓ Teacher log Prod schema compatibility & teacher filtering verified');

    // ------------------------------------------------------------------
    // 7. Imdad Application Status Persistence & RBAC + Configurable INR Zakat Rates
    // ------------------------------------------------------------------
    console.log('Test 7: Imdad status workflow RBAC & configurable INR Zakat Nisab rates');
    memorySessionStorage.clear();
    if (supabase) {
      (supabase as any).auth = {
        getSession: async () => ({ data: { session: null }, error: null })
      };
      (supabase as any).from = () => ({
        insert: () => ({
          select: () => ({
            single: async () => ({
              data: null,
              error: { code: 'PGRST205', message: "Could not find the table 'public.imdad_applications'" }
            })
          })
        })
      });
    }

    const imdadDenied = await supabaseDataService.updateImdadApplicationStatus(
      'imp-001',
      'approved',
      'Denied test',
      'student',
      'Student'
    );
    assert.strictEqual(imdadDenied.success, false);

    const submitImdad = await supabaseDataService.submitImdadApplication({
      applicant_name: 'Test Applicant',
      cnic_or_id: 'APP-2026-88',
      phone: '',
      category: 'orphan_support',
      requested_amount: 5000,
      family_members: 4,
      notes: 'Test welfare case'
    });
    assert.strictEqual(submitImdad.success, true);

    memorySessionStorage.set('jh_preview_role', 'president');
    const imdadApproved = await supabaseDataService.updateImdadApplicationStatus(
      submitImdad.id,
      'approved',
      'Approved by President after inquiry',
      'president',
      'Qari Muhammad Huzaifa Nawabi'
    );
    assert.strictEqual(imdadApproved.success, true);
    assert.strictEqual(imdadApproved.application?.status, 'approved');

    const badZakatRate = await supabaseDataService.updateZakatRateConfig(
      { gold_rate_per_gram: -50 },
      'president',
      'President'
    );
    assert.strictEqual(badZakatRate.success, false);

    const goodZakatRate = await supabaseDataService.updateZakatRateConfig(
      { gold_rate_per_gram: 8250, silver_rate_per_gram: 98 },
      'president',
      'Qari Muhammad Huzaifa Nawabi'
    );
    assert.strictEqual(goodZakatRate.success, true);
    assert.strictEqual(goodZakatRate.config?.currency, 'INR');
    assert.strictEqual(goodZakatRate.config?.gold_rate_per_gram, 8250);
    const fetchedRates = await supabaseDataService.getZakatRateConfig();
    assert.strictEqual(fetchedRates.silver_rate_per_gram, 98);
    console.log('  ✓ Imdad approval RBAC & INR Zakat Nisab rate configuration verified');

    // ------------------------------------------------------------------
    // 8. IST Timezone Helpers & Uncertain Faculty Record tch-005 Preserved
    // ------------------------------------------------------------------
    console.log('Test 8: IST timezone weekday/date calculation & tch-005 untouched');
    assert.match(getKolkataCurrentDate(), /^\d{4}-\d{2}-\d{2}$/);
    assert.strictEqual(getKolkataWeekday('2026-11-13'), 'Friday');
    assert.strictEqual(getKolkataWeekday('2026-11-14'), 'Saturday');
    const tch005 = INITIAL_TEACHERS.find(t => t.id === 'tch-005');
    assert.ok(tch005, 'tch-005 record must be preserved');
    assert.strictEqual(tch005?.name, 'Mufti Muhammad Arshad');
    console.log('  ✓ IST helpers & preserved faculty record tch-005 verified');

    console.log('\nALL P0/P1 SECURITY, SCHEMA COMPATIBILITY & FEATURE TESTS PASSED!');
  } finally {
    (globalThis as any).window.location.hostname = originalHostname;
    if (supabase) {
      (supabase as any).auth = originalAuth;
      (supabase as any).from = originalFrom;
      (supabase as any).storage = originalStorage;
    }
  }
}

runTests().catch(err => {
  console.error('P0/P1 test suite failed:', err);
  process.exit(1);
});
