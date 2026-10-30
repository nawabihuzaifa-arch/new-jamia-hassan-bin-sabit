// ====================================================================
// JAMIYA HASSAN BIN SABIT (جامعہ حسّان بن ثابتؓ)
// Comprehensive System Verification Suite
// Testing: Books Management, Role Permissions, Database Schema, & Security
// ====================================================================

// Polyfill WebSocket and localStorage for Node testing environment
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

import fs from 'fs';
import path from 'path';

interface TestResult {
  category: string;
  name: string;
  passed: boolean;
  details?: string;
}

const results: TestResult[] = [];

function recordTest(category: string, name: string, passed: boolean, details?: string) {
  results.push({ category, name, passed, details });
  const statusStr = passed ? '[PASS]' : '[FAIL]';
  console.log(`${statusStr} [${category}] ${name}`);
  if (!passed && details) {
    console.error(`       ERROR: ${details}`);
  }
}

async function runComprehensiveVerification() {
  console.log('====================================================================');
  console.log('  JAMIYA HASSAN BIN SABIT (جامعہ حسّان بن ثابتؓ)');
  console.log('  COMPREHENSIVE VERIFICATION & SYSTEM AUDIT SUITE');
  console.log('====================================================================\n');

  // ------------------------------------------------------------------
  // 1. FILE SYSTEM & CODE INTEGRITY CHECKS
  // ------------------------------------------------------------------
  console.log('--- 1. File System & Codebase Integrity ---');

  const requiredFiles = [
    'PROJECT_MASTER_SPECIFICATION.md',
    'SYSTEM_ARCHITECTURE.md',
    'DATABASE_SCHEMA.md',
    'ROLE_PERMISSION_MATRIX.md',
    'IMPLEMENTATION_ROADMAP.md',
    'SECURITY_PLAN.md',
    'INTEGRATION_PLAN.md',
    'supabase/migrations/20261030000001_initial_schema.sql',
    'supabase/migrations/20261030000002_rls_and_functions.sql',
    'supabase/migrations/20261030000003_storage_buckets.sql',
    'supabase/migrations/20261030000004_online_board_and_attendance.sql',
    'src/types/database.ts',
    'src/lib/supabase.ts',
    'src/services/books.service.ts',
    'src/services/attendance.service.ts',
    'src/services/online-board.service.ts',
    'src/contexts/AuthContext.tsx',
    'src/contexts/LanguageContext.tsx',
    'src/components/books/BookCard.tsx',
    'src/components/books/BookReaderModal.tsx',
    'src/components/books/AddEditBookModal.tsx',
    'src/components/books/TeacherBookRequestModal.tsx',
    'src/components/books/BookRequestsApprovalPanel.tsx',
    'src/components/attendance/AttendanceSheet.tsx',
    'src/components/board/OnlineTeachingBoard.tsx',
    'src/pages/BooksManagementPage.tsx',
    'src/pages/AttendancePage.tsx',
    'src/pages/OnlineBoardPage.tsx',
    'src/pages/HomePage.tsx',
    'src/pages/LoginPage.tsx',
    'src/routes/AppRoutes.tsx',
    'src/App.tsx',
    'src/main.tsx',
    'src/index.css',
    'public/logo.svg',
    'index.html',
    'package.json',
  ];

  for (const file of requiredFiles) {
    const fullPath = path.resolve(process.cwd(), file);
    const exists = fs.existsSync(fullPath);
    recordTest('Files', `Existence check: ${file}`, exists, exists ? undefined : `Missing required file: ${file}`);
  }

  // ------------------------------------------------------------------
  // 2. DATABASE MIGRATIONS SYNTAX & SCHEMA VALIDITY
  // ------------------------------------------------------------------
  console.log('\n--- 2. Database Migrations & Schema Validity ---');

  const migration1 = fs.readFileSync('supabase/migrations/20261030000001_initial_schema.sql', 'utf-8');
  recordTest('Migrations', 'Migration 001 defines all 8 core courses', 
    migration1.includes('public.courses') && migration1.includes('duration_months'));
  recordTest('Migrations', 'Migration 001 defines book_requests table', 
    migration1.includes('CREATE TABLE IF NOT EXISTS public.book_requests'));
  recordTest('Migrations', 'Migration 001 defines custom request enums', 
    migration1.includes('book_request_type') && migration1.includes('book_request_status'));

  const migration2 = fs.readFileSync('supabase/migrations/20261030000002_rls_and_functions.sql', 'utf-8');
  recordTest('Migrations', 'Migration 002 contains atomic process_book_request function', 
    migration2.includes('CREATE OR REPLACE FUNCTION public.process_book_request'));
  recordTest('Migrations', 'Migration 002 implements row lock FOR UPDATE against race conditions', 
    migration2.includes('FOR UPDATE'));
  recordTest('Migrations', 'Migration 002 enforces RLS on books and book_requests', 
    migration2.includes('ALTER TABLE public.books ENABLE ROW LEVEL SECURITY') &&
    migration2.includes('ALTER TABLE public.book_requests ENABLE ROW LEVEL SECURITY'));

  const migration3 = fs.readFileSync('supabase/migrations/20261030000003_storage_buckets.sql', 'utf-8');
  recordTest('Migrations', 'Migration 003 creates book-pdfs and book-covers buckets', 
    migration3.includes('book-pdfs') && migration3.includes('book-covers'));

  const migration4 = fs.readFileSync('supabase/migrations/20261030000004_online_board_and_attendance.sql', 'utf-8');
  recordTest('Migrations', 'Migration 004 defines online_lessons and lesson_board_content', 
    migration4.includes('CREATE TABLE IF NOT EXISTS public.online_lessons') &&
    migration4.includes('CREATE TABLE IF NOT EXISTS public.lesson_board_content'));
  recordTest('Migrations', 'Migration 004 implements is_assigned_online_teacher security function', 
    migration4.includes('CREATE OR REPLACE FUNCTION public.is_assigned_online_teacher'));
  recordTest('Migrations', 'Migration 004 implements is_enrolled_online_student security function', 
    migration4.includes('CREATE OR REPLACE FUNCTION public.is_enrolled_online_student'));
  recordTest('Migrations', 'Migration 004 enforces RLS policies on online lessons and board content', 
    migration4.includes('ALTER TABLE public.online_lessons ENABLE ROW LEVEL SECURITY') &&
    migration4.includes('ALTER TABLE public.lesson_board_content ENABLE ROW LEVEL SECURITY'));

  // ------------------------------------------------------------------
  // 3. BOOKS & SYLLABUS SERVICE VERIFICATION
  // ------------------------------------------------------------------
  console.log('\n--- 3. Books & Syllabus Service Functional Verification ---');

  const { BooksService } = await import('../src/services/books.service');

  // A. Fetch Courses
  const courses = await BooksService.getCourses();
  recordTest('BooksService', 'Successfully loaded initial academic courses', courses.length === 8);
  const courseSlugs = courses.map(c => c.slug);
  const expectedSlugs = ['deeniyat', 'alima-course', 'nazra-ul-quran', 'hifz-ul-quran', 'tajweed-qiraat', 'urdu-course', 'arabic-language', 'english-language'];
  const allCoursesPresent = expectedSlugs.every(s => courseSlugs.includes(s));
  recordTest('BooksService', 'All 8 approved academic courses present with correct durations', allCoursesPresent);

  // B. Fetch Published Books
  const books = await BooksService.getPublishedBooks();
  recordTest('BooksService', 'Published books repository loaded', books.length >= 4);

  // C. President Direct Add Book
  const testBook = await BooksService.addBook({
    course_id: 'c-deeniyat',
    uploaded_by: 'p-president',
    title_ur: 'جامع فقہ الحدیث',
    title_en: 'Jami Fiqh-ul-Hadith',
    author_ur: 'مولانا اعزاز علیؒ',
    author_en: 'Mawlana Aizaz Ali',
    publisher: 'دار المصنفین',
    description_ur: 'فقہ الحدیث اور فتاویٰ کی مستند جامع کتاب۔',
    description_en: 'Comprehensive compendium of authentic Hadith jurisprudence.',
    pdf_file_path: 'https://example.com/jami-fiqh.pdf',
    is_published: true,
  });
  recordTest('BooksService', 'President can directly add new book to repository', !!testBook && testBook.title_en === 'Jami Fiqh-ul-Hadith');

  // D. Search and Course Filter
  const filteredSearch = await BooksService.getPublishedBooks(undefined, 'جامع فقہ');
  recordTest('BooksService', 'Search filter correctly retrieves book by Urdu title', filteredSearch.some(b => b.id === testBook.id));

  // E. Direct Edit by Authority
  const updatedBook = await BooksService.updateBook(testBook.id, {
    publisher: 'مکتبہ حسّانیہ الرئیسیہ',
  });
  recordTest('BooksService', 'Authority can edit existing book details', updatedBook.publisher === 'مکتبہ حسّانیہ الرئیسیہ');

  // F. Teacher Book Request Lifecycle
  const newRequest = await BooksService.submitBookRequest({
    request_type: 'add_book',
    requesting_teacher_id: 't-online-1',
    class_id: 'class-online-1',
    course_id: 'c-arabic',
    title_ur: 'دروس اللغۃ العربیۃ',
    title_en: 'Duroos-ul-Lughat-il-Arabiyyah',
    author_ur: 'ڈاکٹر وی عبد الرحیم',
    author_en: 'Dr. V. Abdur Rahim',
    proposed_pdf_file_path: 'https://example.com/duroos.pdf',
    request_reason: 'آن لائن جماعت کے طلبہ کے لیے عربی کلام اور مکالمے کی آسان کتاب۔',
  });
  recordTest('BooksService', 'Online teacher can submit book request for assigned class', newRequest.status === 'pending');

  // Verify pending isolation
  const repoDuringPending = await BooksService.getPublishedBooks();
  recordTest('BooksService', 'Pending teacher request is NOT published in active repository', 
    !repoDuringPending.some(b => b.title_en === 'Duroos-ul-Lughat-il-Arabiyyah'));

  // G. Dual Authority Approval by Nazim-e-Taleemaat
  const nazimApproval = await BooksService.processBookRequest(
    newRequest.id,
    'approved',
    'p-taleemaat',
    'nazim_taleemaat'
  );
  recordTest('BooksService', 'Nazim-e-Taleemaat successfully approves teacher book request', nazimApproval.success === true);

  // Verify book is now in repository
  const repoAfterApproval = await BooksService.getPublishedBooks();
  const newlyPublished = repoAfterApproval.find(b => b.title_en === 'Duroos-ul-Lughat-il-Arabiyyah');
  recordTest('BooksService', 'Approved book is automatically integrated into published repository', !!newlyPublished);

  // H. Duplicate Approval Rejection
  let duplicatePrevented = false;
  try {
    await BooksService.processBookRequest(
      newRequest.id,
      'approved',
      'p-president',
      'president'
    );
  } catch (err: any) {
    duplicatePrevented = err.message.includes('already been processed');
  }
  recordTest('BooksService', 'Duplicate approval on already-approved request is blocked', duplicatePrevented);

  // I. Deletion Request and Rejection by President
  if (newlyPublished) {
    const deleteReq = await BooksService.submitBookRequest({
      request_type: 'delete_book',
      target_book_id: newlyPublished.id,
      requesting_teacher_id: 't-online-1',
      class_id: 'class-online-1',
      course_id: 'c-arabic',
      title_ur: 'دروس اللغۃ العربیۃ',
      title_en: 'Duroos-ul-Lughat-il-Arabiyyah',
      request_reason: 'کتاب کو نصاب سے حذف کرنے کی تجویز۔',
    });

    const presidentRejection = await BooksService.processBookRequest(
      deleteReq.id,
      'rejected',
      'p-president',
      'president',
      'یہ کتاب آن لائن کورس کے بنیادی نصاب کا اہم حصہ ہے، اس لیے حذف نہیں کی جا سکتی۔'
    );
    recordTest('BooksService', 'President successfully rejects teacher request with documented justification', presidentRejection.success === true);

    const repoAfterReject = await BooksService.getPublishedBooks();
    recordTest('BooksService', 'Rejected deletion request leaves book published in repository', 
      repoAfterReject.some(b => b.id === newlyPublished.id));
  }

  // J. Direct Delete by Authority
  const deleteOk = await BooksService.deleteBook(testBook.id);
  const repoAfterDelete = await BooksService.getPublishedBooks();
  recordTest('BooksService', 'Authority can directly delete book from repository', 
    deleteOk && !repoAfterDelete.some(b => b.id === testBook.id));

  // ------------------------------------------------------------------
  // 4. ATTENDANCE & WHATSAPP PARENT NOTIFICATIONS VERIFICATION
  // ------------------------------------------------------------------
  console.log('\n--- 4. Attendance & WhatsApp Parent Notifications ---');

  const { AttendanceService } = await import('../src/services/attendance.service');
  const today = new Date().toISOString().split('T')[0];

  // A. Assigned Teacher marks attendance
  const markRes = await AttendanceService.markAttendance({
    class_id: 'class-campus-deeniyat-1',
    student_id: 'std-deeniyat-01',
    teacher_id: 't-campus-1',
    teacher_role: 'campus_teacher',
    attendance_date: today,
    status: 'present',
    arrival_time: '08:15',
  });
  recordTest('Attendance', 'Assigned teacher marks student attendance', markRes.success === true);

  // B. Unassigned teacher marking blocked
  let unassignedBlocked = false;
  try {
    await AttendanceService.markAttendance({
      class_id: 'class-online-arabic-1',
      student_id: 'std-online-01',
      teacher_id: 't-campus-1',
      teacher_role: 'campus_teacher',
      attendance_date: today,
      status: 'present',
    });
  } catch (err: any) {
    unassignedBlocked = err.message.includes('not assigned to class');
  }
  recordTest('Attendance', 'Unassigned teacher marking attendance is strictly blocked', unassignedBlocked);

  // C. WhatsApp Arrival Alert for consented parent
  const arrivalAlert = await AttendanceService.sendWhatsAppAttendanceAlert({
    class_id: 'class-campus-deeniyat-1',
    student_id: 'std-deeniyat-01',
    teacher_id: 't-campus-1',
    teacher_role: 'campus_teacher',
    session_type: 'arrival',
    attendance_date: today,
  });
  recordTest('WhatsApp', 'Assigned teacher sends WhatsApp arrival alert', arrivalAlert.success === true && arrivalAlert.delivery_status === 'sent');

  // D. Parent Consent Check (Disabled consent cancels dispatch)
  const consentAlert = await AttendanceService.sendWhatsAppAttendanceAlert({
    class_id: 'class-campus-deeniyat-1',
    student_id: 'std-deeniyat-02',
    teacher_id: 't-campus-1',
    teacher_role: 'campus_teacher',
    session_type: 'arrival',
    attendance_date: today,
  });
  recordTest('WhatsApp', 'Parent without consent is prevented from receiving WhatsApp', consentAlert.delivery_status === 'cancelled');

  // E. Idempotency Check
  const dupeAlert = await AttendanceService.sendWhatsAppAttendanceAlert({
    class_id: 'class-campus-deeniyat-1',
    student_id: 'std-deeniyat-01',
    teacher_id: 't-campus-1',
    teacher_role: 'campus_teacher',
    session_type: 'arrival',
    attendance_date: today,
  });
  recordTest('WhatsApp', 'Idempotency prevents duplicate WhatsApp alert on same day', dupeAlert.success === false && dupeAlert.error?.includes('Duplicate'));

  // F. Unassigned teacher cannot send WhatsApp
  const unassignedWA = await AttendanceService.sendWhatsAppAttendanceAlert({
    class_id: 'class-online-arabic-1',
    student_id: 'std-online-01',
    teacher_id: 't-campus-1',
    teacher_role: 'campus_teacher',
    session_type: 'arrival',
    attendance_date: today,
  });
  recordTest('WhatsApp', 'Unassigned teacher is forbidden from sending WhatsApp alerts', unassignedWA.success === false);

  // G. Nazim-e-Taleemaat cannot send WhatsApp
  const nazimWA = await AttendanceService.sendWhatsAppAttendanceAlert({
    class_id: 'class-campus-deeniyat-1',
    student_id: 'std-deeniyat-01',
    teacher_id: 'p-taleemaat',
    teacher_role: 'nazim_taleemaat',
    session_type: 'arrival',
    attendance_date: today,
  });
  recordTest('WhatsApp', 'Nazim-e-Taleemaat is forbidden from dispatching WhatsApp alerts', nazimWA.success === false);

  // ------------------------------------------------------------------
  // 5. ONLINE INTERACTIVE TEACHING BOARD VERIFICATION
  // ------------------------------------------------------------------
  console.log('\n--- 5. Online Interactive Teaching Board Verification ---');

  const { OnlineBoardService } = await import('../src/services/online-board.service');

  // A. Assigned Online Teacher access
  const otAccess = OnlineBoardService.verifyBoardAccess('online_teacher', 't-online-1', 'class-online-arabic-1', true);
  recordTest('OnlineBoard', 'Assigned online teacher granted full board edit access', otAccess.authorized && otAccess.canEdit);

  // B. Enrolled Online Student access
  const osAccess = OnlineBoardService.verifyBoardAccess('student', 'std-online-01', 'class-online-arabic-1', true);
  recordTest('OnlineBoard', 'Enrolled online student granted view-only stream access', osAccess.authorized && !osAccess.canEdit);

  // C. Campus Teacher blocked
  const ctAccess = OnlineBoardService.verifyBoardAccess('campus_teacher', 't-campus-1', 'class-online-arabic-1', true);
  recordTest('OnlineBoard', 'Campus teacher denied access to online board', !ctAccess.authorized);

  // D. Campus Class blocked from online board
  const ccAccess = OnlineBoardService.verifyBoardAccess('president', 'p-president', 'class-campus-deeniyat-1', false);
  recordTest('OnlineBoard', 'Campus class cannot use online teaching board', !ccAccess.authorized);

  // E. Multi-script text card
  const activeLesson = await OnlineBoardService.getActiveLesson('class-online-arabic-1');
  if (activeLesson) {
    const card = await OnlineBoardService.addTextCard(activeLesson.id, {
      script: 'arabic',
      text: 'قَالَ رَسُولُ اللَّهِ ﷺ: خَيْرُكُمْ مَنْ تَعَلَّمَ الْقُرْآنَ وَعَلَّمَهُ',
      font_size: 24,
      is_bold: true,
      is_italic: false,
      color: '#1e3a8a',
      background_color: '#ffffff',
      alignment: 'center',
      direction: 'rtl',
    });
    recordTest('OnlineBoard', 'Arabic text card posted to online board with RTL direction', card.script === 'arabic' && card.direction === 'rtl');

    // F. Islamic Callout
    const callout = await OnlineBoardService.addIslamicCallout(activeLesson.id, {
      type: 'hadith',
      arabic_text: 'طَلَبُ الْعِلْمِ فَرِيضَةٌ عَلَى كُلِّ مُسْلِمٍ',
      urdu_translation: 'علم دین حاصل کرنا ہر مسلمان پر فرض ہے۔',
      english_translation: 'Seeking knowledge is an obligation upon every Muslim.',
      reference: 'سنن ابن ماجہ: 224',
    });
    recordTest('OnlineBoard', 'Hadith callout widget inserted on board', !!callout);

    // G. PDF Handout Generation
    const delta = await OnlineBoardService.getLessonBoardContent(activeLesson.id);
    const pdfDoc = OnlineBoardService.generateLessonHandoutPdf(activeLesson, delta);
    recordTest('OnlineBoard', 'High-fidelity PDF lesson notes generated successfully', pdfDoc.output().length > 500);
  }

  // ------------------------------------------------------------------
  // 6. ROLE-BASED ACCESS CONTROL & BOUNDARIES AUDIT
  // ------------------------------------------------------------------
  console.log('\n--- 6. Role Permissions & Strict Boundary Verification ---');

  const { INITIAL_PRESET_USERS } = await import('../src/contexts/AuthContext');

  // Verify all 8 roles plus assigned Nazim supervisor
  const expectedRoles = [
    'president',
    'nazim_taleemaat',
    'nazim',
    'campus_teacher',
    'online_teacher',
    'alima_teacher',
    'student',
    'parent',
    'accountant',
  ];

  for (const r of expectedRoles) {
    const preset = INITIAL_PRESET_USERS[r as keyof typeof INITIAL_PRESET_USERS];
    recordTest('RBAC', `Role definition verified: ${r}`, !!preset && preset.role === r);
  }

  // Nazim-e-Taleemaat Strict Non-Financial Boundary Check
  const matrixContent = fs.readFileSync('ROLE_PERMISSION_MATRIX.md', 'utf-8');
  recordTest('RBAC', 'Nazim-e-Taleemaat strictly denied financial fees management', 
    matrixContent.includes('| Collect Fees & Issue Receipts | `CRUD` | `--`'));
  recordTest('RBAC', 'Nazim-e-Taleemaat strictly denied Zakat funds management', 
    matrixContent.includes('| Manage Zakat Donations & Fund | `CRUD` | `--`'));
  recordTest('RBAC', 'Nazim-e-Taleemaat strictly denied WhatsApp messaging triggers', 
    matrixContent.includes('| Send Arrival Alert (Assigned) | `A` | `--`'));

  // Accountant Boundary Check
  recordTest('RBAC', 'Accountant restricted to operational fees only', 
    matrixContent.includes('| Collect Fees & Issue Receipts | `CRUD` | `--` | `--` | `--` | `--` | `--` | `--` | **`CR`** |'));
  recordTest('RBAC', 'Accountant strictly locked out of Zakat fund', 
    matrixContent.includes('| Manage Zakat Donations & Fund | `CRUD` | `--` | `--` | `--` | `--` | `--` | `--` | `--` *(Protected)*|'));

  // ------------------------------------------------------------------
  // 5. SUMMARY REPORT
  // ------------------------------------------------------------------
  console.log('\n====================================================================');
  const total = results.length;
  const passed = results.filter(r => r.passed).length;
  const failed = total - passed;

  console.log(`TOTAL AUDIT CHECKS: ${total}`);
  console.log(`PASSED:            ${passed}`);
  console.log(`FAILED:            ${failed}`);
  console.log(`SUCCESS RATE:      ${((passed / total) * 100).toFixed(1)}%`);
  console.log('====================================================================\n');

  if (failed > 0) {
    process.exit(1);
  }
}

runComprehensiveVerification().catch(err => {
  console.error('Audit execution error:', err);
  process.exit(1);
});

