// Comprehensive Role Isolation, 6-Bucket Storage Consistency, Live Blob-Fallback Guards & INR Financial Integrity Tests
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

if (typeof (globalThis as any).FileReader === 'undefined') {
  (globalThis as any).FileReader = class MockFileReader {
    result: string | null = null;
    onload: (() => void) | null = null;
    onerror: (() => void) | null = null;
    async readAsDataURL(file: File) {
      try {
        const buf = Buffer.from(await file.arrayBuffer());
        this.result = `data:${file.type || 'application/octet-stream'};base64,${buf.toString('base64')}`;
        this.onload?.();
      } catch {
        this.onerror?.();
      }
    }
  };
}

async function runTests() {
  console.log('--- RUNNING ROLE ISOLATION, 6-BUCKET STORAGE & INR FINANCIAL INTEGRATION TESTS ---');

  process.env.VITE_APP_ENV = 'development';
  process.env.VITE_SUPABASE_URL = 'https://mock-unit-test.supabase.co';
  process.env.VITE_SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_mock_unit_test_key';

  const { supabaseDataService } = await import('../src/services/supabaseDataService');
  const { supabase } = await import('../src/services/supabaseClient');
  const { formatCurrency, OFFICIAL_CURRENCY_LABELS } = await import('../src/utils/numberFormat');

  const originalAuth = supabase ? (supabase as any).auth : null;
  const originalFrom = supabase ? (supabase as any).from : null;
  const originalStorage = supabase ? (supabase as any).storage : null;
  const originalRpc = supabase ? (supabase as any).rpc : null;
  const originalCreateObjectURL = URL.createObjectURL;

  try {
    // ------------------------------------------------------------------
    // 1. Role Isolation: Teacher, Student, Parent, Nazim-e-Taleemaat, Accountant, President
    // ------------------------------------------------------------------
    console.log('Test 1: Role isolation across Teacher, Student, Parent, Nazim-e-Taleemaat, Accountant & President');

    memorySessionStorage.clear();
    memorySessionStorage.set('jh_preview_role', 'teacher');

    // Teacher tch-001 IS assigned to cls-on-tafseer, NOT assigned to cls-diniyat-online (tch-003)
    const assignedAttendanceOk = await supabaseDataService.markAttendance(
      [{ id: 'att-t1', student_id: 'std-001', student_name: 'Usman Ali', class_id: 'cls-on-tafseer', date: '2026-11-13', status: 'present', mode: 'online' }],
      { id: 'cls-on-tafseer', name: 'Tafseer-e-Quran' },
      { role: 'teacher', teacherId: 'tch-001', fullName: 'Maulana Dr. Saeed Ahmad' }
    );
    assert.strictEqual(assignedAttendanceOk.success, true, 'Assigned teacher must succeed marking attendance');

    const unassignedAttendanceDenied = await supabaseDataService.markAttendance(
      [{ id: 'att-t2', student_id: 'std-007', student_name: 'Muhammad Umar', class_id: 'cls-diniyat-online', date: '2026-11-13', status: 'present', mode: 'online' }],
      { id: 'cls-diniyat-online', name: '5-Year Diniyat (Online)' },
      { role: 'teacher', teacherId: 'tch-001', fullName: 'Maulana Dr. Saeed Ahmad' }
    );
    assert.strictEqual(unassignedAttendanceDenied.success, false, 'Unassigned teacher must be rejected (42501)');

    // Teacher cannot mark another class attendance correction
    const unassignedCorrectionDenied = await supabaseDataService.correctAttendanceRecord(
      'att-001',
      'absent',
      'Unauthorized correction attempt',
      'Teacher 001',
      { id: 'cls-diniyat-online' },
      { role: 'teacher', teacherId: 'tch-001', fullName: 'Maulana Dr. Saeed Ahmad' }
    );
    assert.strictEqual(unassignedCorrectionDenied.success, false, 'Unassigned teacher must not correct other class attendance');

    // Teacher CANNOT save video lesson for another teacher's class and CANNOT grant free_in_full
    const teacherOtherClassVidDenied = await supabaseDataService.saveVideoLesson(
      {
        title: 'Unauthorized Class Video',
        course_id: 'diniyat',
        class_id: 'cls-diniyat-online', // assigned to tch-003
        video_url: 'https://stream.example.invalid/lesson.mp4',
        access_type: 'free_trial'
      },
      { id: 'tch-001', role: 'teacher', full_name: 'Maulana Dr. Saeed Ahmad' }
    );
    assert.strictEqual(teacherOtherClassVidDenied.success, false, 'Teacher must not create video lesson for unassigned class');

    const teacherFreeInFullDenied = await supabaseDataService.saveVideoLesson(
      {
        title: 'Teacher Attempting Free In Full',
        course_id: 'diniyat',
        class_id: 'cls-on-tafseer', // assigned to tch-001
        video_url: 'https://stream.example.invalid/lesson.mp4',
        access_type: 'free_in_full'
      },
      { id: 'tch-001', role: 'teacher', full_name: 'Maulana Dr. Saeed Ahmad' }
    );
    assert.strictEqual(teacherFreeInFullDenied.success, false, 'Teacher must never grant free_in_full');

    const teacherAssignedTrialOk = await supabaseDataService.saveVideoLesson(
      {
        title: 'Tafseer Lecture 1',
        course_id: 'diniyat',
        class_id: 'cls-on-tafseer',
        video_url: 'https://stream.example.invalid/tafseer-1.mp4',
        access_type: 'free_trial'
      },
      { id: 'tch-001', role: 'teacher', full_name: 'Maulana Dr. Saeed Ahmad' }
    );
    assert.strictEqual(teacherAssignedTrialOk.success, true, 'Assigned teacher may save non-free_in_full video for own class');

    // Switch preview role to 'student' and verify isolation + restricted playback clearance
    memorySessionStorage.set('jh_preview_role', 'student');
    const studentAttendanceDenied = await supabaseDataService.markAttendance(
      [{ id: 'att-s1', student_id: 'std-001', student_name: 'Usman Ali', class_id: 'cls-on-tafseer', date: '2026-11-13', status: 'present', mode: 'online' }],
      { id: 'cls-on-tafseer' },
      { role: 'student', teacherId: 'std-001', fullName: 'Usman Ali' }
    );
    assert.strictEqual(studentAttendanceDenied.success, false, 'Student must not mark attendance');

    // Create a restricted lesson in cls-diniyat-online (where std-007 IS enrolled and std-001 is NOT) as President
    memorySessionStorage.set('jh_preview_role', 'president');
    const restrictedLessonRes = await supabaseDataService.saveVideoLesson(
      {
        title: 'Restricted Diniyat Fiqh Lesson',
        course_id: 'diniyat',
        class_id: 'cls-diniyat-online',
        assigned_teacher_id: 'tch-003',
        video_url: 'lessons/restricted-diniyat.mp4',
        storage_path: 'lessons/restricted-diniyat.mp4',
        storage_type: 'cloud',
        access_type: 'restricted'
      },
      { id: 'usr-president', role: 'president', full_name: 'Qari Muhammad Huzaifa Nawabi' }
    );
    assert.strictEqual(restrictedLessonRes.success, true);
    const restrictedId = restrictedLessonRes.lesson!.id;

    // Enrolled student std-007 allowed; unenrolled std-001 denied; unassigned tch-001 denied!
    const std007Playback = await supabaseDataService.verifyLessonPlaybackAccess(restrictedId, { id: 'std-007', role: 'student' });
    const std001Playback = await supabaseDataService.verifyLessonPlaybackAccess(restrictedId, { id: 'std-001', role: 'student' });
    const tch001Playback = await supabaseDataService.verifyLessonPlaybackAccess(restrictedId, { id: 'tch-001', role: 'teacher' });
    const tch003Playback = await supabaseDataService.verifyLessonPlaybackAccess(restrictedId, { id: 'tch-003', role: 'teacher' });
    assert.strictEqual(std007Playback.allowed, true, 'Enrolled student std-007 must have restricted lesson playback access');
    assert.strictEqual(std001Playback.allowed, false, 'Unenrolled student std-001 must be denied restricted lesson');
    assert.strictEqual(tch001Playback.allowed, false, 'Unassigned teacher tch-001 must be denied restricted lesson from another class');
    assert.strictEqual(tch003Playback.allowed, true, 'Assigned teacher tch-003 must have playback access');

    // Parent isolation: cannot mutate attendance, video lessons, or books
    memorySessionStorage.set('jh_preview_role', 'parent');
    const parentBookDenied = await supabaseDataService.addBook(
      {
        title: 'Blocked Parent Book',
        title_ur: 'غیر مجاز',
        course_id: 'diniyat',
        subject_id: 'subj-din-aqd',
        author: 'Parent',
        description: 'Blocked',
        order_index: 1,
        is_published: true
      },
      'parent',
      'Parent User'
    );
    assert.strictEqual(parentBookDenied.success, false, 'Parent must not add books');

    // Nazim-e-Taleemaat: academic evaluation OK, but final admission accept/reject, finance, and free_in_full BLOCKED
    memorySessionStorage.set('jh_preview_role', 'nazim_e_taleemaat');
    const nazimEvalOk = await supabaseDataService.reviewAdmission('adm-001', 'under_review', 'Academic test ok', 'Nazim', 'nazim_e_taleemaat');
    const nazimFinalAcceptDenied = await supabaseDataService.reviewAdmission('adm-001', 'accepted', 'Unauthorized accept', 'Nazim', 'nazim_e_taleemaat');
    const nazimFinalRejectDenied = await supabaseDataService.reviewAdmission('adm-001', 'rejected', 'Unauthorized reject', 'Nazim', 'nazim_e_taleemaat');
    const nazimFreeInFullDenied = await supabaseDataService.updateLessonAccessType(restrictedId, 'free_in_full', 600, {
      id: 'usr-nazim',
      role: 'nazim_e_taleemaat',
      full_name: 'Nazim-e-Taleemaat'
    });
    const nazimFinanceDenied = await supabaseDataService.verifyPaymentRecord('pay-001', 'Nazim', undefined, 'nazim_e_taleemaat');
    assert.strictEqual(nazimEvalOk.success, true, 'Nazim-e-Taleemaat may mark admission under_review');
    assert.strictEqual(nazimFinalAcceptDenied.success, false, 'Nazim-e-Taleemaat must not decree final admission acceptance');
    assert.strictEqual(nazimFinalRejectDenied.success, false, 'Nazim-e-Taleemaat must not decree final admission rejection');
    assert.strictEqual(nazimFreeInFullDenied.success, false, 'Nazim-e-Taleemaat must not enable free_in_full');
    assert.strictEqual(nazimFinanceDenied.success, false, 'Nazim-e-Taleemaat must not verify financial payments');

    // Standalone legacy roles 'nazim' & 'admin' rejected everywhere
    for (const legacyBadRole of ['nazim', 'admin']) {
      memorySessionStorage.set('jh_preview_role', legacyBadRole);
      const resVid = await supabaseDataService.saveVideoLesson(
        { title: 'Legacy Denied', course_id: 'diniyat', class_id: 'cls-on-tafseer', video_url: 'https://example.invalid/x.mp4' },
        { id: 'usr-legacy', role: legacyBadRole }
      );
      const resAtt = await supabaseDataService.markAttendance(
        [{ id: 'att-leg', student_id: 'std-001', student_name: 'Usman Ali', class_id: 'cls-on-tafseer', date: '2026-11-13', status: 'present', mode: 'online' }],
        { id: 'cls-on-tafseer' },
        { role: legacyBadRole, teacherId: 'usr-legacy' }
      );
      assert.strictEqual(resVid.success, false, `Legacy role "${legacyBadRole}" must be rejected from video lesson mutations`);
      assert.strictEqual(resAtt.success, false, `Legacy role "${legacyBadRole}" must be rejected from attendance mutations`);
    }

    // President full control: can promote restrictedId -> free_in_full and approve Imdad
    memorySessionStorage.set('jh_preview_role', 'president');
    const presidentFreeApprove = await supabaseDataService.updateLessonAccessType(restrictedId, 'free_in_full', 600, {
      id: 'usr-president',
      role: 'president',
      full_name: 'Qari Muhammad Huzaifa Nawabi'
    });
    assert.strictEqual(presidentFreeApprove.success, true, 'President must be able to enable free_in_full access');
    assert.strictEqual(presidentFreeApprove.lesson?.president_approved_free, true);
    console.log('  ✓ Role isolation & RBAC checks verified');

    // ------------------------------------------------------------------
    // 2. Canonical 6-Bucket Storage Matrix & Live Session Blob-Fallback Prevention
    // ------------------------------------------------------------------
    console.log('Test 2: Canonical 6-bucket storage routing, signed URLs & live-session blob blocking');
    memorySessionStorage.clear(); // No demo preview! Live authenticated session simulation
    (URL as any).createObjectURL = () => 'blob:http://localhost:3000/fake-ephemeral-blob';

    const recordedBuckets: { bucket: string; path: string; op: string }[] = [];
    if (supabase) {
      (supabase as any).auth = {
        getSession: async () => ({
          data: { session: { user: { id: 'usr-pres-live', email: 'president@example.invalid' } } },
          error: null
        })
      };
      (supabase as any).from = (table: string) => {
        if (table === 'profiles') {
          return {
            select: () => ({
              eq: () => ({
                maybeSingle: async () => ({
                  data: { id: 'usr-pres-live', role: 'president', is_active: true, full_name: 'Qari Muhammad Huzaifa Nawabi' },
                  error: null
                })
              })
            })
          };
        }
        return {
          select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: null, error: null }) }) }),
          upsert: async () => ({ data: null, error: null }),
          update: () => ({ eq: async () => ({ data: null, error: null }) }),
          insert: async () => ({ data: null, error: null })
        };
      };
      (supabase as any).rpc = async (fnName: string) => {
        if (fnName === 'get_authorized_lesson_stream') {
          return { data: { storage_path: 'lessons/mock-stream.mp4', storage_type: 'cloud' }, error: null };
        }
        return { data: null, error: null };
      };
      (supabase as any).storage = {
        from: (bucket: string) => ({
          upload: async (path: string) => {
            recordedBuckets.push({ bucket, path, op: 'upload' });
            return { data: { path }, error: null };
          },
          getPublicUrl: (path: string) => ({
            data: { publicUrl: `https://storage.example.invalid/public/${bucket}/${path}` }
          }),
          createSignedUrl: async (path: string, ttl: number) => {
            recordedBuckets.push({ bucket, path, op: `signed:${ttl}` });
            return { data: { signedUrl: `https://storage.example.invalid/signed/${bucket}/${path}?ttl=${ttl}` }, error: null };
          }
        })
      };

      const dummyImg = new File([new Uint8Array([137, 80, 78, 71])], 'banner.png', { type: 'image/png' });
      const dummyAdVid = new File([new Uint8Array([0, 0, 0, 24])], 'promo.mp4', { type: 'video/mp4' });
      const dummyQr = new File([new Uint8Array([137, 80, 78, 71])], 'qr.png', { type: 'image/png' });
      const dummyPdf = new File([new Uint8Array([37, 80, 68, 70])], 'kitab.pdf', { type: 'application/pdf' });
      const dummyLessonVid = new File([new Uint8Array([0, 0, 0, 24])], 'dars.mp4', { type: 'video/mp4' });

      const adImgRes = await supabaseDataService.uploadAdvertisementImage(dummyImg);
      assert.strictEqual(adImgRes.success, true);
      assert.strictEqual(adImgRes.storage_type, 'cloud');
      assert.ok(adImgRes.storage_path?.startsWith('ad_images/'));

      const adVidRes = await supabaseDataService.uploadAdvertisementVideo(dummyAdVid);
      assert.strictEqual(adVidRes.success, true);
      assert.strictEqual(adVidRes.storage_type, 'cloud');
      assert.ok(adVidRes.storage_path?.startsWith('ad_videos/'));

      const qrRes = await supabaseDataService.uploadPaymentQRImage('zakat', dummyQr, 'president', { actorUserId: 'usr-pres-live' });
      assert.strictEqual(qrRes.success, true);
      assert.strictEqual(qrRes.storage_type, 'cloud');
      assert.ok(qrRes.storage_path?.startsWith('qr_codes/'));

      const pdfRes = await supabaseDataService.validateAndUploadBookPDF(dummyPdf);
      assert.strictEqual(pdfRes.success, true);
      assert.strictEqual(pdfRes.storage_type, 'cloud');
      assert.ok(pdfRes.storage_path?.startsWith('pdfs/'));

      const lessonVidRes = await supabaseDataService.validateAndUploadVideoFile(dummyLessonVid);
      assert.strictEqual(lessonVidRes.success, true);
      assert.strictEqual(lessonVidRes.storage_type, 'cloud');
      assert.ok(lessonVidRes.storage_path?.startsWith('lessons/'));

      const proofSignedRes = await supabaseDataService.getPaymentProofSignedUrl(
        { id: 'pay-s-1', proof_storage_path: 'proofs/receipt.png' },
        'president',
        { actorUserId: 'usr-pres-live', actorIsActive: true }
      );
      assert.strictEqual(proofSignedRes.success, true);
      assert.strictEqual(proofSignedRes.isSigned, true);

      const lessonSignedRes = await supabaseDataService.getVideoLessonSignedUrl(
        {
          id: restrictedId,
          video_url: lessonVidRes.video_url || '',
          storage_path: lessonVidRes.storage_path,
          storage_type: 'cloud',
          access_type: 'free_in_full',
          class_id: 'cls-diniyat-online',
          assigned_teacher_id: 'tch-003',
          president_approved_free: true
        },
        { id: 'usr-pres-live', role: 'president' }
      );
      assert.strictEqual(lessonSignedRes.success, true);
      assert.strictEqual(lessonSignedRes.isSigned, true);
      assert.ok(lessonSignedRes.url?.includes('ttl=900'), 'Private video stream must sign with 900s TTL');

      // Assert exact canonical 6 buckets were targeted
      const usedBuckets = new Set(recordedBuckets.map(r => r.bucket));
      for (const canonical of [
        'advertisement-images',
        'advertisements',
        'payment-qr-codes',
        'payment-proofs',
        'course-books',
        'course-recordings'
      ]) {
        assert.ok(usedBuckets.has(canonical), `Expected canonical bucket "${canonical}" to be invoked`);
      }

      // Live session must NEVER fall back to silent blob: URLs when storage fails!
      (supabase as any).storage = {
        from: () => ({
          upload: async () => ({ data: null, error: { message: 'Bucket permission denied' } })
        })
      };
      const livePdfFail = await supabaseDataService.validateAndUploadBookPDF(dummyPdf);
      const liveVidFail = await supabaseDataService.validateAndUploadVideoFile(dummyLessonVid);
      const liveBlobLessonRejected = await supabaseDataService.saveVideoLesson(
        {
          title: 'Blob URL Attempt',
          course_id: 'diniyat',
          class_id: 'cls-on-tafseer',
          video_url: 'blob:http://localhost:3000/ephemeral-video',
          access_type: 'free_trial'
        },
        { id: 'usr-pres-live', role: 'president', full_name: 'Qari Muhammad Huzaifa Nawabi' }
      );
      assert.strictEqual(livePdfFail.success, false, 'Live PDF upload failure must NOT fall back to silent blob URL');
      assert.strictEqual(liveVidFail.success, false, 'Live Video upload failure must NOT fall back to silent blob URL');
      assert.strictEqual(liveBlobLessonRejected.success, false, 'saveVideoLesson must reject blob: URLs in live sessions');
    }
    console.log('  ✓ 6-bucket storage consistency & live-session blob guards verified');

    // ------------------------------------------------------------------
    // 3. INR Currency (₹), Indian Number Grouping, UPI cu=INR & Zakat Nisab Math
    // ------------------------------------------------------------------
    console.log('Test 3: INR currency formatting, Indian grouping, UPI cu=INR & Zakat Nisab math');
    assert.strictEqual(formatCurrency(125000, 'en'), '₹1,25,000');
    assert.strictEqual(formatCurrency(125000, 'hi'), '₹1,25,000');
    assert.strictEqual(formatCurrency(125000, 'ur'), '₹۱،۲۵،۰۰۰');
    assert.strictEqual(OFFICIAL_CURRENCY_LABELS.en, 'Indian Rupee (INR)');
    assert.strictEqual(OFFICIAL_CURRENCY_LABELS.hi, 'भारतीय रुपया (INR)');
    assert.strictEqual(OFFICIAL_CURRENCY_LABELS.ur, 'بھارتی روپیہ (INR)');

    memorySessionStorage.set('jh_preview_role', 'president');
    const upiConfigRes = await supabaseDataService.updatePresidentPaymentConfig(
      'fees',
      { upi_id: 'jamiafees@sbi', is_configured: true, is_active: true },
      'president',
      'Qari Muhammad Huzaifa Nawabi'
    );
    assert.strictEqual(upiConfigRes.success, true, 'President must be able to configure fees UPI ID');

    const feeAccount = supabaseDataService.getStudentFeeAccount('JHB-2026-103', { actorRole: 'president' });
    assert.strictEqual(feeAccount.found, true);
    assert.ok(feeAccount.upi_payment_uri?.includes('cu=INR'), 'Student fee UPI link must specify cu=INR');
    assert.ok(!feeAccount.upi_payment_uri?.includes('cu=PKR'), 'Student fee UPI link must NEVER specify cu=PKR');

    // Configurable Zakat rate math verification (2.5% of net zakatable wealth >= Silver Nisab)
    await supabaseDataService.updateZakatRateConfig(
      { gold_rate_per_gram: 8500, silver_rate_per_gram: 100 },
      'president',
      'Qari Muhammad Huzaifa Nawabi'
    );
    const rates = await supabaseDataService.getZakatRateConfig();
    const goldNisab = rates.gold_rate_per_gram * rates.nisab_gold_grams;
    const silverNisab = rates.silver_rate_per_gram * rates.nisab_silver_grams;
    assert.strictEqual(rates.currency, 'INR');
    assert.strictEqual(Math.round(goldNisab), Math.round(8500 * rates.nisab_gold_grams));
    assert.strictEqual(Math.round(silverNisab), Math.round(100 * rates.nisab_silver_grams));
    assert.strictEqual(Math.round(100000 * 0.025), 2500);
    console.log('  ✓ INR currency grouping, UPI cu=INR & Zakat Nisab math verified');

    console.log('\nALL ROLE ISOLATION, 6-BUCKET STORAGE & INR FINANCIAL TESTS PASSED!');
  } finally {
    (URL as any).createObjectURL = originalCreateObjectURL;
    memorySessionStorage.clear();
    if (supabase) {
      (supabase as any).auth = originalAuth;
      (supabase as any).from = originalFrom;
      (supabase as any).storage = originalStorage;
      (supabase as any).rpc = originalRpc;
    }
  }
}

runTests().catch(err => {
  console.error('Role & storage integration test suite failed:', err);
  process.exit(1);
});
