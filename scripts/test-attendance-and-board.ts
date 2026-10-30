// ====================================================================
// JAMIYA HASSAN BIN SABIT (جامعہ حسّان بن ثابتؓ)
// Test Suite: WhatsApp Attendance Notification & Online Teaching Board
// Verification of Teacher Class-Assignment Gating, Parent Consent,
// Department Segregation, and Enrolled Student Access
// ====================================================================

// Polyfill WebSocket and localStorage for Node.js test environment
if (typeof (globalThis as any).WebSocket === 'undefined') {
  (globalThis as any).WebSocket = class MockWebSocket {
    constructor() {}
    send() {}
    close() {}
  };
}

const storage: Record<string, string> = {};
(globalThis as any).localStorage = {
  getItem: (key: string) => storage[key] || null,
  setItem: (key: string, val: string) => { storage[key] = val; },
  removeItem: (key: string) => { delete storage[key]; },
};

interface TestResult {
  suite: string;
  testName: string;
  passed: boolean;
  details?: string;
}

const testResults: TestResult[] = [];

function assertTest(suite: string, testName: string, passed: boolean, details?: string) {
  testResults.push({ suite, testName, passed, details });
  const statusStr = passed ? '[PASS]' : '[FAIL]';
  console.log(`${statusStr} [${suite}] ${testName}`);
  if (!passed && details) {
    console.error(`       ERROR: ${details}`);
  }
}

async function runAttendanceAndBoardVerification() {
  console.log('====================================================================');
  console.log('  JAMIYA HASSAN BIN SABIT (جامعہ حسّان بن ثابتؓ)');
  console.log('  VERIFICATION SUITE: WHATSAPP ATTENDANCE & ONLINE TEACHING BOARD');
  console.log('====================================================================\n');

  // Dynamic Imports
  const { AttendanceService } = await import('../src/services/attendance.service');
  const { OnlineBoardService } = await import('../src/services/online-board.service');

  const today = new Date().toISOString().split('T')[0];

  // ------------------------------------------------------------------
  // SUITE 1: TEACHER CLASS-ASSIGNMENT & ATTENDANCE MARKING
  // ------------------------------------------------------------------
  console.log('--- Suite 1: Teacher Class Assignment & Attendance Marking ---');

  // 1.1 Assigned Campus Teacher marks attendance for assigned Campus class
  const campusMarkResult = await AttendanceService.markAttendance({
    class_id: 'class-campus-deeniyat-1',
    student_id: 'std-deeniyat-01',
    teacher_id: 't-campus-1',
    teacher_role: 'campus_teacher',
    attendance_date: today,
    status: 'present',
    arrival_time: '08:15',
  });
  assertTest('Attendance', 'Assigned Campus Teacher successfully marks attendance for assigned class', 
    campusMarkResult.success === true && campusMarkResult.record?.status === 'present');

  // 1.2 Unassigned teacher attempting to mark attendance is strictly BLOCKED
  let unassignedMarkBlocked = false;
  try {
    await AttendanceService.markAttendance({
      class_id: 'class-online-arabic-1', // Online class
      student_id: 'std-online-01',
      teacher_id: 't-campus-1', // Campus teacher (not assigned to online class)
      teacher_role: 'campus_teacher',
      attendance_date: today,
      status: 'present',
    });
  } catch (err: any) {
    unassignedMarkBlocked = err.message.includes('not assigned to class');
  }
  assertTest('Attendance', 'Unassigned teacher attempting to mark attendance is strictly blocked', unassignedMarkBlocked);

  // 1.3 Nazim-e-Taleemaat attempting to mark attendance is strictly BLOCKED (Inspection only)
  let nazimMarkBlocked = false;
  try {
    await AttendanceService.markAttendance({
      class_id: 'class-campus-deeniyat-1',
      student_id: 'std-deeniyat-01',
      teacher_id: 'p-taleemaat',
      teacher_role: 'nazim_taleemaat',
      attendance_date: today,
      status: 'present',
    });
  } catch (err: any) {
    nazimMarkBlocked = err.message.includes('not assigned to class');
  }
  assertTest('Attendance', 'Nazim-e-Taleemaat attempting to mark attendance is strictly blocked', nazimMarkBlocked);

  // ------------------------------------------------------------------
  // SUITE 2: WHATSAPP NOTIFICATION DISPATCH & STRICT GATING
  // ------------------------------------------------------------------
  console.log('\n--- Suite 2: WhatsApp Parent Notification & Strict Authorization ---');

  // 2.1 Assigned Campus Teacher sends Arrival Notification for student with active consent
  const arrivalAlert = await AttendanceService.sendWhatsAppAttendanceAlert({
    class_id: 'class-campus-deeniyat-1',
    student_id: 'std-deeniyat-01',
    teacher_id: 't-campus-1',
    teacher_role: 'campus_teacher',
    session_type: 'arrival',
    attendance_date: today,
  });
  assertTest('WhatsApp', 'Assigned teacher successfully triggers WhatsApp arrival alert for consented parent', 
    arrivalAlert.success === true && arrivalAlert.delivery_status === 'sent');

  // 2.2 Parent Consent Gating: Student whose parent opted out (whatsapp_notifications_enabled = false)
  const consentDeniedAlert = await AttendanceService.sendWhatsAppAttendanceAlert({
    class_id: 'class-campus-deeniyat-1',
    student_id: 'std-deeniyat-02', // Parent Imran Khan has opted out
    teacher_id: 't-campus-1',
    teacher_role: 'campus_teacher',
    session_type: 'arrival',
    attendance_date: today,
  });
  assertTest('WhatsApp', 'WhatsApp dispatch is blocked and marked cancelled when parent consent is disabled', 
    consentDeniedAlert.success === false && consentDeniedAlert.delivery_status === 'cancelled');

  // 2.3 Idempotency Protection: Preventing duplicate trigger on same day and session
  const duplicateAlert = await AttendanceService.sendWhatsAppAttendanceAlert({
    class_id: 'class-campus-deeniyat-1',
    student_id: 'std-deeniyat-01',
    teacher_id: 't-campus-1',
    teacher_role: 'campus_teacher',
    session_type: 'arrival', // Duplicate arrival for std-deeniyat-01
    attendance_date: today,
  });
  assertTest('WhatsApp', 'Idempotency key prevents duplicate notification trigger for same student on same date', 
    duplicateAlert.success === false && duplicateAlert.error?.includes('Duplicate Notification Prevented'));

  // 2.4 Departure Notification: Different session type successfully dispatches
  const departureAlert = await AttendanceService.sendWhatsAppAttendanceAlert({
    class_id: 'class-campus-deeniyat-1',
    student_id: 'std-deeniyat-01',
    teacher_id: 't-campus-1',
    teacher_role: 'campus_teacher',
    session_type: 'departure',
    attendance_date: today,
  });
  assertTest('WhatsApp', 'Assigned teacher successfully triggers WhatsApp departure alert for consented parent', 
    departureAlert.success === true && departureAlert.delivery_status === 'sent');

  // 2.5 Security Gating: Unassigned Teacher attempting to send WhatsApp is STRICTLY BLOCKED
  const unassignedAlert = await AttendanceService.sendWhatsAppAttendanceAlert({
    class_id: 'class-online-arabic-1', // Online Class
    student_id: 'std-online-01',
    teacher_id: 't-campus-1', // Campus teacher NOT assigned to Online Class
    teacher_role: 'campus_teacher',
    session_type: 'arrival',
    attendance_date: today,
  });
  assertTest('WhatsApp', 'Teacher is strictly forbidden from sending WhatsApp notifications for unassigned class', 
    unassignedAlert.success === false && unassignedAlert.error?.includes('FORBIDDEN'));

  // 2.6 Security Gating: Nazim-e-Taleemaat attempting to send WhatsApp is STRICTLY BLOCKED
  const nazimWhatsAppAlert = await AttendanceService.sendWhatsAppAttendanceAlert({
    class_id: 'class-campus-deeniyat-1',
    student_id: 'std-deeniyat-01',
    teacher_id: 'p-taleemaat',
    teacher_role: 'nazim_taleemaat',
    session_type: 'arrival',
    attendance_date: today,
  });
  assertTest('WhatsApp', 'Nazim-e-Taleemaat is strictly blocked from dispatching WhatsApp notifications', 
    nazimWhatsAppAlert.success === false && nazimWhatsAppAlert.error?.includes('FORBIDDEN'));

  // 2.7 Security Gating: Accountant attempting to send WhatsApp is STRICTLY BLOCKED
  const accountantAlert = await AttendanceService.sendWhatsAppAttendanceAlert({
    class_id: 'class-campus-deeniyat-1',
    student_id: 'std-deeniyat-01',
    teacher_id: 'p-accountant',
    teacher_role: 'accountant',
    session_type: 'arrival',
    attendance_date: today,
  });
  assertTest('WhatsApp', 'Accountant is strictly blocked from dispatching WhatsApp notifications', 
    accountantAlert.success === false && accountantAlert.error?.includes('FORBIDDEN'));

  // ------------------------------------------------------------------
  // SUITE 3: ONLINE INTERACTIVE TEACHING BOARD ACCESS & SECURITY
  // ------------------------------------------------------------------
  console.log('\n--- Suite 3: Online Teaching Board Access & Department Segregation ---');

  // 3.1 Assigned Online Teacher access verification (Full Edit / Broadcast Mode)
  const onlineTeacherAccess = OnlineBoardService.verifyBoardAccess(
    'online_teacher',
    't-online-1',
    'class-online-arabic-1',
    true // isOnline
  );
  assertTest('OnlineBoard', 'Assigned Online Teacher receives full interactive edit & broadcast access', 
    onlineTeacherAccess.authorized === true && onlineTeacherAccess.canEdit === true);

  // 3.2 Enrolled Online Student access verification (View-only Live Stream Mode)
  const onlineStudentAccess = OnlineBoardService.verifyBoardAccess(
    'student',
    'std-online-01',
    'class-online-arabic-1',
    true // isOnline
  );
  assertTest('OnlineBoard', 'Enrolled Online Student receives view-only live stream access (canEdit = false)', 
    onlineStudentAccess.authorized === true && onlineStudentAccess.canEdit === false);

  // 3.3 Campus Class Restriction: Board CANNOT be used in a Campus Class
  const campusClassAccess = OnlineBoardService.verifyBoardAccess(
    'president',
    'p-president',
    'class-campus-deeniyat-1',
    false // Campus class (isOnline = false)
  );
  assertTest('OnlineBoard', 'Teaching Board is strictly restricted from Campus classrooms (isOnline = false)', 
    campusClassAccess.authorized === false && campusClassAccess.error?.includes('strictly restricted to the Online Department'));

  // 3.4 Campus Faculty Access Blocked: Campus Teacher attempting to access Online Board
  const campusTeacherAccess = OnlineBoardService.verifyBoardAccess(
    'campus_teacher',
    't-campus-1',
    'class-online-arabic-1',
    true
  );
  assertTest('OnlineBoard', 'Campus Teacher is strictly denied access to the Online Teaching Board', 
    campusTeacherAccess.authorized === false && campusTeacherAccess.error?.includes('Access Denied'));

  // 3.5 Alima Faculty Access Blocked: Alima Teacher attempting to access Online Board
  const alimaTeacherAccess = OnlineBoardService.verifyBoardAccess(
    'alima_teacher',
    't-alima-1',
    'class-online-arabic-1',
    true
  );
  assertTest('OnlineBoard', 'Alima Teacher is strictly denied access to the Online Teaching Board', 
    alimaTeacherAccess.authorized === false && alimaTeacherAccess.error?.includes('Access Denied'));

  // 3.6 Unassigned Online Teacher Access Blocked
  const unassignedOnlineTeacherAccess = OnlineBoardService.verifyBoardAccess(
    'online_teacher',
    't-online-2',
    'class-unassigned-online',
    true
  );
  assertTest('OnlineBoard', 'Online Teacher not assigned to cohort is strictly denied access', 
    unassignedOnlineTeacherAccess.authorized === false && unassignedOnlineTeacherAccess.error?.includes('not assigned as an instructor'));

  // 3.7 Unenrolled Student Access Blocked
  const unenrolledStudentAccess = OnlineBoardService.verifyBoardAccess(
    'student',
    'std-campus-01',
    'class-unassigned-online',
    true
  );
  assertTest('OnlineBoard', 'Student not enrolled in online cohort is strictly denied board access', 
    unenrolledStudentAccess.authorized === false && unenrolledStudentAccess.error?.includes('not enrolled'));

  // 3.8 Nazim-e-Taleemaat & Accountant strictly blocked from live teaching board
  const nazimBoardAccess = OnlineBoardService.verifyBoardAccess(
    'nazim_taleemaat',
    'p-taleemaat',
    'class-online-arabic-1',
    true
  );
  assertTest('OnlineBoard', 'Nazim-e-Taleemaat is strictly locked out of the live teaching board', 
    nazimBoardAccess.authorized === false && nazimBoardAccess.error?.includes('Administrative role'));

  const accountantBoardAccess = OnlineBoardService.verifyBoardAccess(
    'accountant',
    'p-accountant',
    'class-online-arabic-1',
    true
  );
  assertTest('OnlineBoard', 'Accountant is strictly locked out of the live teaching board', 
    accountantBoardAccess.authorized === false && accountantBoardAccess.error?.includes('Administrative role'));

  // ------------------------------------------------------------------
  // SUITE 4: MULTI-SCRIPT TYPING & ISLAMIC WIDGETS
  // ------------------------------------------------------------------
  console.log('\n--- Suite 4: Multi-Script Typing Engine & Islamic Widgets ---');

  // 4.1 Script Direction Validation
  assertTest('MultiScript', 'Urdu Nastaliq script maps to RTL text direction', 
    OnlineBoardService.getScriptDirection('urdu') === 'rtl');
  assertTest('MultiScript', 'Arabic Naskh script maps to RTL text direction', 
    OnlineBoardService.getScriptDirection('arabic') === 'rtl');
  assertTest('MultiScript', 'English Inter script maps to LTR text direction', 
    OnlineBoardService.getScriptDirection('english') === 'ltr');
  assertTest('MultiScript', 'Hindi Devanagari script maps to LTR text direction', 
    OnlineBoardService.getScriptDirection('hindi') === 'ltr');

  // 4.2 Adding Multi-Script Text Cards
  const activeLesson = await OnlineBoardService.getActiveLesson('class-online-arabic-1');
  assertTest('MultiScript', 'Active online lesson retrieved successfully', !!activeLesson);

  if (activeLesson) {
    const urduCard = await OnlineBoardService.addTextCard(activeLesson.id, {
      script: 'urdu',
      text: 'علاماتِ اسم: الف لام کا داخل ہونا، تنوین کا ہونا، یا حرفِ جر کا آنا۔',
      font_size: 20,
      is_bold: true,
      is_italic: false,
      color: '#064e3b',
      background_color: '#f0fdf4',
      alignment: 'right',
      direction: 'rtl',
    });
    assertTest('MultiScript', 'Successfully created Urdu Nastaliq text card on board', 
      urduCard.script === 'urdu' && urduCard.direction === 'rtl');

    // 4.3 Adding Islamic Ayah Callout
    const ayahCallout = await OnlineBoardService.addIslamicCallout(activeLesson.id, {
      type: 'ayah',
      arabic_text: 'إِنَّمَا يَخْشَى اللَّهَ مِنْ عِبَادِهِ الْعُلَمَاءُ',
      urdu_translation: 'اللہ کے بندوں میں سے تو بس اہل علم ہی اس سے ڈرتے ہیں۔',
      english_translation: 'Only those fear Allah, from among His servants, who have knowledge.',
      reference: 'سورة فاطر: آیت 28',
    });
    assertTest('IslamicWidgets', 'Successfully inserted Quranic Ayah Callout widget', 
      ayahCallout.reference.includes('سورة فاطر'));

    // 4.4 Adding Arabic Grammar Sarf Matrix
    const grammarWidget = await OnlineBoardService.addGrammarWidget(activeLesson.id, {
      root_word: 'ن - ص - ر (Nasara)',
      root_meaning: 'مدد کرنا (To Help)',
      past_tense: 'نَصَرَ (He helped)',
      present_tense: 'يَنْصُرُ (He helps)',
      verbal_noun: 'نَصْرٌ (Help)',
      active_participle: 'نَاصِرٌ (Helper)',
    });
    assertTest('IslamicWidgets', 'Successfully inserted Arabic Morphology (Sarf) chart', 
      grammarWidget.root_word.includes('Nasara'));

    // 4.5 Handout PDF Generation
    const boardDelta = await OnlineBoardService.getLessonBoardContent(activeLesson.id);
    const pdfDoc = OnlineBoardService.generateLessonHandoutPdf(activeLesson, boardDelta);
    const pdfOutput = pdfDoc.output();
    assertTest('PDFHandout', 'Successfully generated high-fidelity vector lesson notes PDF handout', 
      pdfOutput.length > 500 && pdfOutput.startsWith('%PDF'));
  }

  // ------------------------------------------------------------------
  // SUMMARY REPORT
  // ------------------------------------------------------------------
  console.log('\n====================================================================');
  const total = testResults.length;
  const passed = testResults.filter(t => t.passed).length;
  const failed = total - passed;

  console.log(`TOTAL TESTS RUN:   ${total}`);
  console.log(`PASSED:            ${passed}`);
  console.log(`FAILED:            ${failed}`);
  console.log(`SUCCESS RATE:      ${((passed / total) * 100).toFixed(1)}%`);
  console.log('====================================================================\n');

  if (failed > 0) {
    process.exit(1);
  }
}

runAttendanceAndBoardVerification().catch(err => {
  console.error('Test execution error:', err);
  process.exit(1);
});

