// ====================================================================
// JAMIYA HASSAN BIN SABIT (جامعہ حسّان بن ثابتؓ)
// Books & Syllabus Management Page with Dual-Authority Approvals
// ====================================================================

import React, { useState, useEffect } from 'react';
import { Book, Course, BookRequest } from '@/types/database';
import { BooksService } from '@/services/books.service';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { BookCard } from '@/components/books/BookCard';
import { BookReaderModal } from '@/components/books/BookReaderModal';
import { AddEditBookModal } from '@/components/books/AddEditBookModal';
import { TeacherBookRequestModal } from '@/components/books/TeacherBookRequestModal';
import { BookRequestsApprovalPanel } from '@/components/books/BookRequestsApprovalPanel';
import { 
  BookOpen, 
  PlusCircle, 
  FileCheck2, 
  Search, 
  Filter, 
  BookMarked, 
  CheckCircle2, 
  Clock, 
  ShieldCheck,
  AlertCircle
} from 'lucide-react';

export const BooksManagementPage: React.FC = () => {
  const { role, user } = useAuth();
  const { t } = useLanguage();

  const [activeTab, setActiveTab] = useState<'repository' | 'requests'>('repository');
  const [courses, setCourses] = useState<Course[]>([]);
  const [books, setBooks] = useState<Book[]>([]);
  const [requests, setRequests] = useState<BookRequest[]>([]);
  
  const [selectedCourseId, setSelectedCourseId] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // Modals
  const [readerBook, setReaderBook] = useState<Book | null>(null);
  const [isAddEditOpen, setIsAddEditOpen] = useState<boolean>(false);
  const [editingBook, setEditingBook] = useState<Book | null>(null);
  const [isTeacherRequestOpen, setIsTeacherRequestOpen] = useState<boolean>(false);
  const [requestTargetBook, setRequestTargetBook] = useState<Book | null>(null);

  const [feedbackMessage, setFeedbackMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const isAuthority = role === 'president' || role === 'nazim_taleemaat';
  const isTeacher = role === 'campus_teacher' || role === 'online_teacher' || role === 'alima_teacher';

  // Load initial data
  const loadData = async () => {
    setIsLoading(true);
    try {
      const [fetchedCourses, fetchedBooks, fetchedRequests] = await Promise.all([
        BooksService.getCourses(),
        BooksService.getPublishedBooks(),
        isAuthority 
          ? BooksService.getAllBookRequests() 
          : isTeacher && user 
            ? BooksService.getTeacherRequests(user.id) 
            : Promise.resolve([]),
      ]);

      setCourses(fetchedCourses);
      setBooks(fetchedBooks);
      setRequests(fetchedRequests);
    } catch (err) {
      console.error('Failed to load books data', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [role, user]);

  const pendingCount = requests.filter(r => r.status === 'pending').length;

  // Filtered books
  const filteredBooks = books.filter(b => {
    if (selectedCourseId && b.course_id !== selectedCourseId) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      return (
        b.title_en.toLowerCase().includes(q) ||
        b.title_ur.includes(q) ||
        (b.author_en && b.author_en.toLowerCase().includes(q)) ||
        (b.author_ur && b.author_ur.includes(q)) ||
        (b.publisher && b.publisher.toLowerCase().includes(q))
      );
    }
    return true;
  });

  // Handle direct Save by President / Nazim-e-Taleemaat
  const handleSaveBook = async (bookData: Partial<Book>, pdfFile?: File, coverFile?: File) => {
    try {
      if (editingBook) {
        await BooksService.updateBook(editingBook.id, bookData, pdfFile, coverFile);
        setFeedbackMessage({ type: 'success', text: t('کتاب کی تفصیلات کامیابی سے اپ ڈیٹ ہو گئیں', 'Book updated successfully.') });
      } else {
        await BooksService.addBook(bookData as any, pdfFile, coverFile);
        setFeedbackMessage({ type: 'success', text: t('نئی کتاب نصاب میں کامیابی سے شامل کر دی گئی', 'New book added to repository successfully.') });
      }
      setEditingBook(null);
      await loadData();
    } catch (err: any) {
      setFeedbackMessage({ type: 'error', text: err.message || 'Operation failed' });
    }
  };

  // Handle Delete by President / Nazim-e-Taleemaat
  const handleDeleteBook = async (book: Book) => {
    if (!window.confirm(t(`کیا آپ واقعی "${book.title_ur}" کو نصاب سے حذف کرنا چاہتے ہیں؟`, `Confirm deleting "${book.title_en}" from repository?`))) {
      return;
    }
    try {
      await BooksService.deleteBook(book.id);
      setFeedbackMessage({ type: 'success', text: t('کتاب نصاب سے حذف کر دی گئی', 'Book deleted from repository.') });
      await loadData();
    } catch (err: any) {
      setFeedbackMessage({ type: 'error', text: err.message || 'Delete failed' });
    }
  };

  // Handle Teacher Request Submission
  const handleSubmitTeacherRequest = async (requestData: Partial<BookRequest>, pdfFile?: File, coverFile?: File) => {
    try {
      await BooksService.submitBookRequest(requestData as any, pdfFile, coverFile);
      setFeedbackMessage({
        type: 'success',
        text: t('درخواست برائے منظوری کامیابی سے ارسال کر دی گئی۔ صدر محترم یا ناظم تعلیمات کی منظوری کے بعد شامل ہوگی۔', 'Request submitted for review. Pending approval from President or Nazim-e-Taleemaat.'),
      });
      setRequestTargetBook(null);
      await loadData();
    } catch (err: any) {
      setFeedbackMessage({ type: 'error', text: err.message || 'Submission failed' });
    }
  };

  // Handle Approval or Rejection by President / Nazim-e-Taleemaat
  const handleProcessRequest = async (
    requestId: string,
    action: 'approved' | 'rejected',
    rejectionReason?: string
  ) => {
    if (!user) return;
    try {
      const res = await BooksService.processBookRequest(
        requestId,
        action,
        user.id,
        role === 'president' ? 'president' : 'nazim_taleemaat',
        rejectionReason
      );
      setFeedbackMessage({ type: 'success', text: res.message });
      await loadData();
    } catch (err: any) {
      setFeedbackMessage({ type: 'error', text: err.message || 'Process failed' });
    }
  };

  return (
    <div className="min-h-screen bg-slate-50/50 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        {/* Page Banner */}
        <div className="bg-gradient-to-r from-emerald-950 via-emerald-900 to-emerald-950 text-white rounded-3xl p-8 shadow-xl relative overflow-hidden border border-amber-500/30">
          <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 px-3 py-1 bg-amber-500/20 text-amber-300 text-xs font-semibold rounded-full backdrop-blur-sm border border-amber-500/30">
                <BookMarked className="w-3.5 h-3.5" />
                <span>{t('نظامتِ کتب و نصاب - جامعہ حسّان بن ثابتؓ', 'Books & Syllabus Directorate')}</span>
              </div>
              <h1 className="font-urdu text-3xl md:text-4xl font-bold text-amber-200">
                {t('کتب و نصاب کا باضابطہ ڈیجیٹل ذخیرہ', 'Official Books & Syllabus Repository')}
              </h1>
              <p className="text-sm text-emerald-100/90 max-w-2xl font-urdu">
                {t(
                  'دینیات، عالمہ، ناظرہ، حفظ، تجوید، عربی، اردو اور انگریزی کورسز کے لیے نصابی کتب، اساتذہ کی تجاویز، اور دو رخی صدارتی و نظارتی منظوری کا نظام۔',
                  'Standardized curricula with dual-authority approval by President and Nazim-e-Taleemaat, and teacher request workflows for assigned classes.'
                )}
              </p>
            </div>

            {/* Action Buttons based on Role */}
            <div className="flex flex-wrap items-center gap-3">
              {/* Direct Add Book (President & Nazim-e-Taleemaat) */}
              {isAuthority && (
                <button
                  onClick={() => {
                    setEditingBook(null);
                    setIsAddEditOpen(true);
                  }}
                  className="bg-amber-500 hover:bg-amber-600 text-emerald-950 font-bold text-xs px-4 py-3 rounded-2xl flex items-center gap-2 transition-all shadow-lg hover:shadow-amber-500/20"
                >
                  <PlusCircle className="w-4 h-4" />
                  <span>{t('نئی کتاب کا اندراج (ڈائریکٹ)', 'Add Book to Repository')}</span>
                </button>
              )}

              {/* Teacher Request Submission */}
              {isTeacher && (
                <button
                  onClick={() => {
                    setRequestTargetBook(null);
                    setIsTeacherRequestOpen(true);
                  }}
                  className="bg-amber-500 hover:bg-amber-600 text-emerald-950 font-bold text-xs px-4 py-3 rounded-2xl flex items-center gap-2 transition-all shadow-lg"
                >
                  <FileCheck2 className="w-4 h-4" />
                  <span>{t('کتاب کی شمولیت کی درخواست', 'Submit Book Request')}</span>
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Feedback Alert Bar */}
        {feedbackMessage && (
          <div
            className={`p-4 rounded-2xl flex items-center justify-between text-xs font-semibold shadow-sm animate-fade-in ${
              feedbackMessage.type === 'success'
                ? 'bg-emerald-100 text-emerald-900 border border-emerald-300'
                : 'bg-red-100 text-red-900 border border-red-300'
            }`}
          >
            <div className="flex items-center gap-2">
              {feedbackMessage.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-700" />
              ) : (
                <AlertCircle className="w-4 h-4 text-red-700" />
              )}
              <span>{feedbackMessage.text}</span>
            </div>
            <button
              onClick={() => setFeedbackMessage(null)}
              className="text-xs opacity-60 hover:opacity-100"
            >
              ✕
            </button>
          </div>
        )}

        {/* View Switcher Tabs (Repository Books vs Requests Approval Queue) */}
        <div className="flex items-center justify-between border-b border-slate-200 pb-3">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setActiveTab('repository')}
              className={`px-5 py-2.5 rounded-2xl text-xs font-bold transition-all flex items-center gap-2 ${
                activeTab === 'repository'
                  ? 'bg-emerald-900 text-white shadow-md'
                  : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
              }`}
            >
              <BookOpen className="w-4 h-4" />
              <span>{t('شائع شدہ کتب کا خزانہ', 'Published Books Repository')}</span>
              <span className="px-2 py-0.5 rounded-full text-[10px] bg-emerald-800 text-emerald-100 font-sans">
                {books.length}
              </span>
            </button>

            {(isAuthority || isTeacher) && (
              <button
                onClick={() => setActiveTab('requests')}
                className={`px-5 py-2.5 rounded-2xl text-xs font-bold transition-all flex items-center gap-2 ${
                  activeTab === 'requests'
                    ? 'bg-amber-500 text-emerald-950 shadow-md font-bold'
                    : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
                }`}
              >
                <FileCheck2 className="w-4 h-4" />
                <span>
                  {isAuthority
                    ? t('اساتذہ کی تجاویز برائے منظوری', 'Teacher Approval Queue')
                    : t('میری جمع کردہ درخواستیں', 'My Book Requests')}
                </span>
                {pendingCount > 0 && (
                  <span className="px-2 py-0.5 rounded-full text-[10px] bg-red-600 text-white font-bold animate-pulse">
                    {pendingCount}
                  </span>
                )}
              </button>
            )}
          </div>

          <div className="text-xs text-slate-500 hidden md:block">
            {role === 'president' && <span className="font-semibold text-emerald-800">صدر محترم: کامل اختیارات برائے کتب و اساتذہ درخواستیں</span>}
            {role === 'nazim_taleemaat' && <span className="font-semibold text-amber-700">ناظم تعلیمات: کتب مینجمنٹ و منظوری اختیارات فعال</span>}
            {isTeacher && <span className="font-semibold text-blue-700">مدرس پینل: صرف متعلقہ جماعت کے لیے تجویز جمع کرانے کا مجاز</span>}
          </div>
        </div>

        {/* Tab 1: Books Repository */}
        {activeTab === 'repository' && (
          <div className="space-y-6">
            {/* Filter & Search Bar */}
            <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-200 flex flex-col md:flex-row items-center justify-between gap-4">
              {/* Course selection pills */}
              <div className="flex items-center gap-1.5 overflow-x-auto w-full md:w-auto pb-2 md:pb-0">
                <button
                  onClick={() => setSelectedCourseId('')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors ${
                    selectedCourseId === ''
                      ? 'bg-emerald-800 text-white shadow-sm'
                      : 'bg-slate-50 text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  {t('تمام کورسز', 'All Courses')}
                </button>
                {courses.map(course => (
                  <button
                    key={course.id}
                    onClick={() => setSelectedCourseId(course.id)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors ${
                      selectedCourseId === course.id
                        ? 'bg-emerald-800 text-white shadow-sm'
                        : 'bg-slate-50 text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    {t(course.title_ur, course.title_en)}
                  </button>
                ))}
              </div>

              {/* Search input */}
              <div className="relative w-full md:w-72">
                <Search className="w-4 h-4 text-slate-400 absolute right-3 top-3" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  placeholder={t('کتاب، مصنف یا ناشر تلاش کریں...', 'Search books, author...')}
                  className="w-full pr-9 pl-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </div>
            </div>

            {/* Books Grid */}
            {isLoading ? (
              <div className="py-16 text-center text-slate-400">
                <BookOpen className="w-10 h-10 animate-pulse mx-auto text-emerald-700 mb-2" />
                <p className="text-sm font-urdu">کتب کا ذخیرہ لوڈ ہو رہا ہے...</p>
              </div>
            ) : filteredBooks.length === 0 ? (
              <div className="py-16 text-center text-slate-400 bg-white rounded-2xl border border-slate-200">
                <BookOpen className="w-12 h-12 mx-auto text-slate-300 mb-2 opacity-60" />
                <p className="text-base font-urdu font-medium text-slate-600 mb-1">
                  اس معیار کے مطابق کوئی کتاب دستیاب نہیں ہے۔
                </p>
                <p className="text-xs text-slate-400">No books found matching your current filters.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
                {filteredBooks.map(book => (
                  <BookCard
                    key={book.id}
                    book={book}
                    onRead={b => setReaderBook(b)}
                    onEdit={
                      isAuthority
                        ? b => {
                            setEditingBook(b);
                            setIsAddEditOpen(true);
                          }
                        : undefined
                    }
                    onDelete={isAuthority ? handleDeleteBook : undefined}
                    onRequestCorrection={
                      isTeacher
                        ? b => {
                            setRequestTargetBook(b);
                            setIsTeacherRequestOpen(true);
                          }
                        : undefined
                    }
                  />
                ))}
              </div>
            )}
          </div>
        )}

        {/* Tab 2: Requests & Approval Queue */}
        {activeTab === 'requests' && (
          <BookRequestsApprovalPanel
            requests={requests}
            onProcessRequest={handleProcessRequest}
            isLoading={isLoading}
          />
        )}
      </div>

      {/* Reader Modal */}
      <BookReaderModal book={readerBook} onClose={() => setReaderBook(null)} />

      {/* Add / Edit Book Modal for Authority */}
      <AddEditBookModal
        isOpen={isAddEditOpen}
        onClose={() => {
          setIsAddEditOpen(false);
          setEditingBook(null);
        }}
        onSave={handleSaveBook}
        courses={courses}
        initialBook={editingBook}
      />

      {/* Teacher Book Request Modal */}
      <TeacherBookRequestModal
        isOpen={isTeacherRequestOpen}
        onClose={() => {
          setIsTeacherRequestOpen(false);
          setRequestTargetBook(null);
        }}
        onSubmit={handleSubmitTeacherRequest}
        courses={courses}
        existingBooks={books}
        preSelectedBook={requestTargetBook}
      />
    </div>
  );
};

