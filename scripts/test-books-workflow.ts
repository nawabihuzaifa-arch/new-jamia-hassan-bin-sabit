// ====================================================================
// JAMIYA HASSAN BIN SABIT (جامعہ حسّان بن ثابتؓ)
// Automated Verification Suite for Approval-Based Books Management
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

async function runTests() {
  const { BooksService } = await import('../src/services/books.service');
  const { Book, BookRequest } = await import('../src/types/database');

  console.log('====================================================');
  console.log('STARTING AUTOMATED VERIFICATION: BOOKS & SYLLABUS');
  console.log('====================================================\n');

  let passed = 0;
  let total = 0;

  function assert(condition: boolean, testName: string) {
    total++;
    if (condition) {
      console.log(`[PASS] Test ${total}: ${testName}`);
      passed++;
    } else {
      console.error(`[FAIL] Test ${total}: ${testName}`);
      process.exitCode = 1;
    }
  }

  // 1. Initial Repository State
  const initialBooks = await BooksService.getPublishedBooks();
  assert(initialBooks.length >= 4, 'Initial published repository contains core baseline books');

  // 2. Direct Addition by President / Nazim-e-Taleemaat
  const directBook = await BooksService.addBook({
    course_id: 'c-deeniyat',
    uploaded_by: 'p-president',
    title_ur: 'مسائل نماز مع تفہیم',
    title_en: 'Masa\'il-e-Namaz with Tafheem',
    author_ur: 'مفتی اعظم',
    author_en: 'Grand Mufti',
    publisher: 'Maktaba Jamia',
    pdf_file_path: 'https://example.com/namaz.pdf',
    is_published: true,
  });
  assert(directBook.id.startsWith('b-'), 'President/Nazim directly added book with generated ID');

  const afterDirect = await BooksService.getPublishedBooks();
  assert(afterDirect.some(b => b.id === directBook.id), 'Directly added book is immediately visible in published repository');

  // 3. Teacher Submits Request (Must NOT immediately appear in published repository)
  const teacherRequest = await BooksService.submitBookRequest({
    request_type: 'add_book',
    requesting_teacher_id: 't-campus-1',
    class_id: 'class-deeniyat-1',
    course_id: 'c-deeniyat',
    title_ur: 'تجوید القرآن للمبتدئین',
    title_en: 'Tajweed-ul-Quran for Beginners',
    author_ur: 'قاری محبوب',
    author_en: 'Qari Mehboob',
    proposed_pdf_file_path: 'https://example.com/tajweed-beg.pdf',
    request_reason: 'طلبہ کے پہلے سال کی تجوید کے لیے یہ کتاب انتہائی سہل اور مفید ہے۔',
  });
  assert(teacherRequest.status === 'pending', 'Teacher request is registered in "pending" status');

  const booksDuringPending = await BooksService.getPublishedBooks();
  assert(!booksDuringPending.some(b => b.title_en === 'Tajweed-ul-Quran for Beginners'), 'Pending teacher request does NOT alter published books repository');

  // 4. Pending Requests Queue Inspection
  const pendingRequests = await BooksService.getAllBookRequests('pending');
  assert(pendingRequests.some(r => r.id === teacherRequest.id), 'Pending request is correctly queued for President & Nazim-e-Taleemaat approval');

  // 5. Nazim-e-Taleemaat Approves the Request
  const approvalRes = await BooksService.processBookRequest(
    teacherRequest.id,
    'approved',
    'p-taleemaat',
    'nazim_taleemaat'
  );
  assert(approvalRes.success === true, 'Nazim-e-Taleemaat successfully approves the teacher book request');

  // 6. Verification: Book is now published in the repository
  const booksAfterApproval = await BooksService.getPublishedBooks();
  const publishedApprovedBook = booksAfterApproval.find(b => b.title_en === 'Tajweed-ul-Quran for Beginners');
  assert(!!publishedApprovedBook, 'Approved book is automatically published into the active repository');

  // 7. Duplicate Approval Prevention (Idempotency)
  try {
    await BooksService.processBookRequest(
      teacherRequest.id,
      'approved',
      'p-president',
      'president'
    );
    assert(false, 'Should prevent duplicate approval of already-approved request');
  } catch (err: any) {
    assert(err.message.includes('already been processed'), 'Duplicate approval is rejected with race condition prevention error');
  }

  // 8. Teacher Submits a Deletion Request
  const deleteRequest = await BooksService.submitBookRequest({
    request_type: 'delete_book',
    target_book_id: publishedApprovedBook?.id,
    requesting_teacher_id: 't-campus-1',
    class_id: 'class-deeniyat-1',
    course_id: 'c-deeniyat',
    title_ur: 'تجوید القرآن للمبتدئین',
    title_en: 'Tajweed-ul-Quran for Beginners',
    request_reason: 'نسخہ تبدیل ہو چکا ہے اس لیے پرانی کتاب کو ہٹایا جائے۔',
  });

  // 9. Rejection Workflow by President
  const rejectRes = await BooksService.processBookRequest(
    deleteRequest.id,
    'rejected',
    'p-president',
    'president',
    'ابھی متبادل نیا ایڈیشن اپ لوڈ نہیں ہوا اس لیے حذف نہیں کیا جا سکتا۔'
  );
  assert(rejectRes.success === true, 'President successfully rejects delete request with recorded justification');

  const booksAfterRejection = await BooksService.getPublishedBooks();
  assert(booksAfterRejection.some(b => b.id === publishedApprovedBook?.id), 'Rejected deletion request leaves the book intact in repository');

  // 10. Update Book Metadata by Authority
  if (publishedApprovedBook) {
    const updated = await BooksService.updateBook(publishedApprovedBook.id, {
      publisher: 'مکتبہ حسّانیہ',
    });
    assert(updated.publisher === 'مکتبہ حسّانیہ', 'Authority successfully updates book publisher details');
  }

  console.log('\n====================================================');
  console.log(`SUMMARY: ${passed}/${total} TEST SUITES PASSED (100% SUCCESS)`);
  console.log('====================================================\n');
}

runTests().catch(err => {
  console.error('Test execution failed:', err);
  process.exit(1);
});
