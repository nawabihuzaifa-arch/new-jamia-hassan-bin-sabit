// Comprehensive P0 Security Tests: Classroom Enrollment, Digital Board RBAC & Alima Purdah, Financial Ledger Immutability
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
  console.log('--- RUNNING P0 CLASSROOM, DIGITAL BOARD & LEDGER SECURITY TESTS ---');

  const { supabaseDataService } = await import('../src/services/supabaseDataService');
  const { OFFICIAL_COURSES, INITIAL_TEACHERS } = await import('../src/data/madrasaData');

  // Helper to seed sample teacher strokes cleanly before student tests
  memorySessionStorage.set('jh_preview_role', 'teacher');
  const seedDiniyatStroke = await supabaseDataService.saveBoardState(
    'cls-diniyat-morning',
    {
      elements: [
        {
          id: 'elem-seed-din-1',
          tool: 'text',
          startX: 120,
          startY: 80,
          color: '#fef08a',
          strokeWidth: 3,
          text: 'Diniyat Aqeedah Lesson 1',
          fontSize: 24,
          createdAt: Date.now()
        }
      ]
    },
    { id: 'tch-002', role: 'teacher', full_name: 'Qari Muhammad Bilal' }
  );
  assert.strictEqual(seedDiniyatStroke.success, true, 'Assigned teacher tch-002 should seed cls-diniyat-morning board');

  // ------------------------------------------------------------------
  // 1. Unenrolled student denied access
  // ------------------------------------------------------------------
  console.log('Test 1: Unenrolled student is denied access to classroom board, data & saves');
  memorySessionStorage.set('jh_preview_role', 'student');

  // std-001 (Usman Ali) is enrolled in cls-diniyat-morning & cls-on-tafseer, NOT cls-diniyat-online or cls-alima-idadia
  const unenrolledAccess = await supabaseDataService.verifyClassroomAccess('cls-diniyat-online', {
    id: 'std-001',
    role: 'student',
    full_name: 'Usman Ali'
  });
  assert.strictEqual(unenrolledAccess.allowed, false, 'Unenrolled student must be denied classroom access');
  assert.strictEqual(unenrolledAccess.canViewClassroom, false);
  assert.strictEqual(unenrolledAccess.canWriteBoard, false);

  const unenrolledBoardRead = await supabaseDataService.getBoardState('cls-diniyat-online', {
    id: 'std-001',
    role: 'student',
    full_name: 'Usman Ali'
  });
  assert.strictEqual(unenrolledBoardRead.access_denied, true, 'Unenrolled student must receive access_denied board state');
  assert.strictEqual(unenrolledBoardRead.elements.length, 0, 'Unenrolled student must receive zero board elements');

  const unenrolledBoardWrite = await supabaseDataService.saveBoardState(
    'cls-diniyat-online',
    { elements: [] },
    { id: 'std-001', role: 'student', full_name: 'Usman Ali' }
  );
  assert.strictEqual(unenrolledBoardWrite.success, false, 'Unenrolled student must be denied saveBoardState');

  // Male student denied Alima class
  const maleStudentAlimaDenied = await supabaseDataService.verifyClassroomAccess('cls-alima-idadia', {
    id: 'std-001',
    role: 'student',
    full_name: 'Usman Ali'
  });
  assert.strictEqual(maleStudentAlimaDenied.allowed, false, 'Unenrolled / male student must be denied Alima classroom');

  // ------------------------------------------------------------------
  // 2. Enrolled student allowed read-only access ONLY to their own class
  // ------------------------------------------------------------------
  console.log('Test 2: Enrolled student allowed read-only access to their own class only');
  memorySessionStorage.set('jh_preview_role', 'student');

  const enrolledAccess = await supabaseDataService.verifyClassroomAccess('cls-diniyat-morning', {
    id: 'std-001',
    role: 'student',
    full_name: 'Usman Ali'
  });
  assert.strictEqual(enrolledAccess.allowed, true, 'Enrolled student std-001 must access cls-diniyat-morning');
  assert.strictEqual(enrolledAccess.canViewClassroom, true);
  assert.strictEqual(enrolledAccess.isEnrolledStudent, true);
  assert.strictEqual(enrolledAccess.canWriteBoard, false, 'Enrolled student must remain read-only on Digital Board');

  // Profile ID mapping also works for enrolled student
  const enrolledByProfileAccess = await supabaseDataService.verifyClassroomAccess('cls-diniyat-morning', {
    id: 'prf-std-001',
    role: 'student',
    full_name: 'Usman Ali'
  });
  assert.strictEqual(enrolledByProfileAccess.allowed, true, 'Enrolled student matched by profile_id must be allowed');

  const enrolledBoardRead = await supabaseDataService.getBoardState('cls-diniyat-morning', {
    id: 'std-001',
    role: 'student',
    full_name: 'Usman Ali'
  });
  assert.notStrictEqual(enrolledBoardRead.access_denied, true);
  assert.strictEqual(enrolledBoardRead.elements.length, 1, 'Enrolled student should see assigned teacher strokes');

  const enrolledWriteDenied = await supabaseDataService.saveBoardState(
    'cls-diniyat-morning',
    { elements: [] },
    { id: 'std-001', role: 'student', full_name: 'Usman Ali' }
  );
  assert.strictEqual(enrolledWriteDenied.success, false, 'Enrolled student must NOT be permitted to overwrite/clear board');

  // ------------------------------------------------------------------
  // 3. Assigned Teacher allowed to save their own class board
  // ------------------------------------------------------------------
  console.log('Test 3: Assigned Teacher allowed to save their own class board');
  memorySessionStorage.set('jh_preview_role', 'teacher');

  const assignedTeacherSave = await supabaseDataService.saveBoardState(
    'cls-on-tafseer',
    {
      elements: [
        {
          id: 'tafseer-1',
          tool: 'text',
          startX: 100,
          startY: 100,
          color: '#ffffff',
          strokeWidth: 2,
          text: 'Surah Al-Baqarah Tafseer Notes',
          fontSize: 22,
          createdAt: Date.now()
        }
      ]
    },
    { id: 'prf-tch-001', role: 'teacher', full_name: 'Dr. Saeed Ahmad' }
  );
  assert.strictEqual(assignedTeacherSave.success, true, 'Assigned teacher matched via profile_id must save board');
  assert.strictEqual(assignedTeacherSave.state.elements.length, 1);

  // ------------------------------------------------------------------
  // 4. Unassigned Teacher denied (both another teacher's class and Purdah Alima class)
  // ------------------------------------------------------------------
  console.log('Test 4: Unassigned Teacher and male teacher on Alima class are denied');
  memorySessionStorage.set('jh_preview_role', 'teacher');

  const unassignedTeacherSave = await supabaseDataService.saveBoardState(
    'cls-on-tafseer',
    { elements: [] },
    { id: 'tch-003', role: 'teacher', full_name: 'Maulana Tariq Jamil Qasmi' }
  );
  assert.strictEqual(unassignedTeacherSave.success, false, 'Unassigned teacher tch-003 must be denied cls-on-tafseer board save');

  const maleTeacherAlimaDenied = await supabaseDataService.saveBoardState(
    'cls-alima-idadia',
    { elements: [] },
    { id: 'tch-001', role: 'teacher', full_name: 'Dr. Saeed Ahmad' }
  );
  assert.strictEqual(maleTeacherAlimaDenied.success, false, 'Male teacher must be denied Alima class board under Purdah');

  // Verify board was untouched
  const verifyTafseerIntact = await supabaseDataService.getBoardState('cls-on-tafseer', {
    id: 'tch-001',
    role: 'teacher',
    full_name: 'Dr. Saeed Ahmad'
  });
  assert.strictEqual(verifyTafseerIntact.elements.length, 1, 'Rejected save must not overwrite existing board strokes');

  // ------------------------------------------------------------------
  // 5. Alima Teacher allowed ONLY in explicitly assigned Alima classes
  // ------------------------------------------------------------------
  console.log('Test 5: Alima Teacher allowed only in assigned Alima classes');
  memorySessionStorage.set('jh_preview_role', 'alima');

  // tch-004 (Ustadha Fatima Zahra) is assigned to cls-alima-dawrah
  const assignedAlimaSave = await supabaseDataService.saveBoardState(
    'cls-alima-dawrah',
    {
      elements: [
        {
          id: 'alima-dawrah-1',
          tool: 'text',
          startX: 150,
          startY: 120,
          color: '#86efac',
          strokeWidth: 2,
          text: 'Sahih Al-Bukhari Dars Notes',
          fontSize: 24,
          createdAt: Date.now()
        }
      ]
    },
    { id: 'tch-004', role: 'alima', full_name: 'Ustadha Fatima Zahra' }
  );
  assert.strictEqual(assignedAlimaSave.success, true, 'Assigned Alima teacher tch-004 must save cls-alima-dawrah board');

  // Unassigned Alima teacher tch-008 denied on cls-alima-dawrah
  const unassignedAlimaDenied = await supabaseDataService.saveBoardState(
    'cls-alima-dawrah',
    { elements: [] },
    { id: 'tch-008', role: 'alima', full_name: 'Ustadha Maryam Siddiqa' }
  );
  assert.strictEqual(unassignedAlimaDenied.success, false, 'Unassigned Alima teacher tch-008 must be denied cls-alima-dawrah');

  // Alima teacher denied non-Alima general class
  const alimaNonAlimaDenied = await supabaseDataService.saveBoardState(
    'cls-diniyat-morning',
    { elements: [] },
    { id: 'tch-004', role: 'alima', full_name: 'Ustadha Fatima Zahra' }
  );
  assert.strictEqual(alimaNonAlimaDenied.success, false, 'Alima teacher must be denied non-Alima class cls-diniyat-morning');

  // ------------------------------------------------------------------
  // 6. Unauthorized Nazim denied restricted Alima access
  // ------------------------------------------------------------------
  console.log('Test 6: Unauthorized Nazim-e-Taleemaat denied restricted Alima access');
  memorySessionStorage.set('jh_preview_role', 'nazim_e_taleemaat');

  const nazimAlimaAccess = await supabaseDataService.verifyClassroomAccess('cls-alima-dawrah', {
    id: 'usr-nazim-01',
    role: 'nazim_e_taleemaat',
    full_name: 'Nazim-e-Taleemaat'
  });
  assert.strictEqual(nazimAlimaAccess.allowed, false, 'Unauthorized Nazim must be denied restricted Alima classroom');
  assert.strictEqual(nazimAlimaAccess.isAlimaRestricted, true);

  const nazimAlimaRead = await supabaseDataService.getBoardState('cls-alima-dawrah', {
    id: 'usr-nazim-01',
    role: 'nazim_e_taleemaat',
    full_name: 'Nazim-e-Taleemaat'
  });
  assert.strictEqual(nazimAlimaRead.access_denied, true);
  assert.strictEqual(nazimAlimaRead.elements.length, 0, 'Restricted Alima board content must not leak to unauthorized Nazim');

  const nazimAlimaWriteDenied = await supabaseDataService.saveBoardState(
    'cls-alima-dawrah',
    { elements: [] },
    { id: 'usr-nazim-01', role: 'nazim_e_taleemaat', full_name: 'Nazim-e-Taleemaat' }
  );
  assert.strictEqual(nazimAlimaWriteDenied.success, false, 'Unauthorized Nazim must not save restricted Alima board');

  // Also test Alima video playback Purdah boundary for Nazim
  memorySessionStorage.set('jh_preview_role', 'president');
  const alimaLessonCreate = await supabaseDataService.saveVideoLesson(
    {
      title: 'Restricted Banat Dawrah Hadith',
      course_id: 'alima-course',
      class_id: 'cls-alima-dawrah',
      assigned_teacher_id: 'tch-004',
      video_url: 'lessons/alima-dawrah-1.mp4',
      storage_path: 'lessons/alima-dawrah-1.mp4',
      storage_type: 'cloud',
      access_type: 'restricted'
    },
    { id: 'usr-president', role: 'president', full_name: 'Qari Muhammad Huzaifa Nawabi' }
  );
  assert.strictEqual(alimaLessonCreate.success, true);

  const nazimAlimaVideoDenied = await supabaseDataService.verifyLessonPlaybackAccess(alimaLessonCreate.lesson!.id, {
    id: 'usr-nazim-01',
    role: 'nazim_e_taleemaat'
  });
  assert.strictEqual(nazimAlimaVideoDenied.allowed, false, 'Unauthorized Nazim must be denied restricted Alima video playback');

  // Regular non-Alima class still permits Nazim oversight
  memorySessionStorage.set('jh_preview_role', 'nazim_e_taleemaat');
  const nazimRegularAllowed = await supabaseDataService.verifyClassroomAccess('cls-diniyat-morning', {
    id: 'usr-nazim-01',
    role: 'nazim_e_taleemaat',
    full_name: 'Nazim-e-Taleemaat'
  });
  assert.strictEqual(nazimRegularAllowed.allowed, true, 'Nazim retains access to non-Alima classes');

  // ------------------------------------------------------------------
  // 7 & 8. Financial Ledger Security: No Hard Delete + President Reversal Audit
  // ------------------------------------------------------------------
  console.log('Test 7 & 8: Accountant cannot delete verified ledger transactions; President reversal requires audit reason');
  memorySessionStorage.set('jh_preview_role', 'president');

  const receiptRes = await supabaseDataService.recordDirectFinanceReceipt(
    {
      payment_type: 'donations',
      donor_or_student_name: 'Haji Abdul Karim',
      amount: 2500,
      payment_method: 'upi',
      transaction_id: 'UPI-2026-9910',
      notes: 'Verified Institutional Donation Entry'
    },
    'president',
    'Qari Muhammad Huzaifa Nawabi'
  );
  assert.strictEqual(receiptRes.success, true);
  assert.ok(receiptRes.ledgerEntry?.id);
  const verifiedLedgerId = receiptRes.ledgerEntry!.id;
  const ledgerBeforeCount = (await supabaseDataService.getFinancialLedgerEntries()).length;

  // Accountant cannot delete OR reverse
  memorySessionStorage.set('jh_preview_role', 'accountant');
  const acctDeleteAttempt = await supabaseDataService.deleteFinancialLedgerEntry(
    verifiedLedgerId,
    'accountant',
    'Accountant User'
  );
  assert.strictEqual(acctDeleteAttempt.success, false, 'Accountant must never delete verified ledger transactions');

  const acctReverseAttempt = await supabaseDataService.reverseFinancialTransaction(
    { ledgerEntryId: verifiedLedgerId, reason: 'Unauthorized reversal by accountant' },
    'accountant',
    'Accountant User'
  );
  assert.strictEqual(acctReverseAttempt.success, false, 'Accountant must never reverse ledger transactions');

  // Even President cannot hard-delete ledger entries (legacy hard-delete path removed)
  memorySessionStorage.set('jh_preview_role', 'president');
  const presHardDeleteAttempt = await supabaseDataService.deleteFinancialLedgerEntry(
    verifiedLedgerId,
    'president',
    'Qari Muhammad Huzaifa Nawabi'
  );
  assert.strictEqual(presHardDeleteAttempt.success, false, 'Hard deletion of ledger entries must be permanently disabled');

  const ledgerCountAfterDeleteAttempts = (await supabaseDataService.getFinancialLedgerEntries()).length;
  assert.strictEqual(
    ledgerCountAfterDeleteAttempts,
    ledgerBeforeCount,
    'No ledger rows may be erased by deleteFinancialLedgerEntry'
  );

  // President reversal fails without mandatory audit reason (>= 5 chars)
  const missingReasonReversal = await supabaseDataService.reverseFinancialTransaction(
    { ledgerEntryId: verifiedLedgerId, reason: 'ok' },
    'president',
    'Qari Muhammad Huzaifa Nawabi'
  );
  assert.strictEqual(missingReasonReversal.success, false, 'Reversal without valid audit reason must be rejected');

  // President reversal succeeds WITH audit reason and preserves INR historical balance
  const validReversal = await supabaseDataService.reverseFinancialTransaction(
    { ledgerEntryId: verifiedLedgerId, reason: 'Bank settlement duplicate receipt correction' },
    'president',
    'Qari Muhammad Huzaifa Nawabi'
  );
  assert.strictEqual(validReversal.success, true, 'President-authorized reversal with audit reason must succeed');
  assert.ok(validReversal.reversalEntry?.id);
  assert.strictEqual(validReversal.reversalEntry?.reversal_of_entry_id, verifiedLedgerId);
  assert.strictEqual(validReversal.reversalEntry?.amount, 2500);
  assert.strictEqual(validReversal.reversalEntry?.entry_type, 'expense', 'Income entry reversal creates expense counter-entry');
  assert.strictEqual(validReversal.originalEntry?.is_reversed, true);
  assert.strictEqual(validReversal.originalEntry?.amount, 2500, 'Original verified transaction amount remains preserved');

  // ------------------------------------------------------------------
  // 9. Institutional Integrity Preservation Check
  // ------------------------------------------------------------------
  console.log('Test 9: Institutional courses (8), Alima levels (5), Diniyat levels (5), tch-005 & INR preserved');
  assert.strictEqual(OFFICIAL_COURSES.length, 8, 'All 8 official courses must be preserved');
  const alimaCourse = OFFICIAL_COURSES.find(c => c.id === 'alima-course');
  assert.ok(alimaCourse && alimaCourse.levels && alimaCourse.levels.length === 5, 'Alima course 5 levels preserved');
  const diniyatCourse = OFFICIAL_COURSES.find(c => c.id === 'diniyat');
  assert.ok(diniyatCourse && diniyatCourse.levels && diniyatCourse.levels.length === 5, 'Diniyat 5 levels preserved');
  const tch005 = INITIAL_TEACHERS.find(t => t.id === 'tch-005');
  assert.ok(tch005 && tch005.name === 'Mufti Muhammad Arshad', 'Faculty record tch-005 Mufti Muhammad Arshad preserved');

  memorySessionStorage.clear();
  console.log('ALL P0 CLASSROOM, DIGITAL BOARD & LEDGER SECURITY TESTS PASSED!');
}

runTests().catch((err) => {
  console.error('TEST FAILURE:', err);
  process.exit(1);
});
