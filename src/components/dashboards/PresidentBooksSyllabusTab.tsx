import React, { useState, useEffect } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { useAuth } from '../../context/AuthContext';
import { OFFICIAL_COURSES } from '../../data/madrasaData';
import { supabaseDataService } from '../../services/supabaseDataService';
import { Course, CourseLevel, CourseSubject, BookItem } from '../../types';
import { 
  BookOpen, 
  Plus, 
  Trash2, 
  Edit3, 
  Eye, 
  Printer, 
  Download, 
  CheckCircle, 
  AlertTriangle, 
  ShieldCheck, 
  Upload, 
  X,
  Sparkles
} from 'lucide-react';

export const PresidentBooksSyllabusTab: React.FC = () => {
  const { language, direction, fontClass, pickText, formatNumber } = useLanguage();
  const { role, profile } = useAuth();

  const [courses] = useState<Course[]>(OFFICIAL_COURSES);
  const [selectedCourseId, setSelectedCourseId] = useState<string>('diniyat');
  const [selectedLevelId, setSelectedLevelId] = useState<string>('din-lvl-1');
  const [subjects, setSubjects] = useState<CourseSubject[]>([]);
  const [books, setBooks] = useState<BookItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [notice, setNotice] = useState<string | null>(null);
  const [confirmDeleteBookId, setConfirmDeleteBookId] = useState<string | null>(null);

  // Modals
  const [showAddBookModal, setShowAddBookModal] = useState<boolean>(false);
  const [editingBookId, setEditingBookId] = useState<string | null>(null);
  const [previewBook, setPreviewBook] = useState<BookItem | null>(null);

  // Form State
  const [newBookForm, setNewBookForm] = useState({
    title: '',
    title_hi: '',
    title_ur: '',
    author: '',
    author_hi: '',
    author_ur: '',
    subject_id: '',
    language: 'Arabic' as 'Arabic' | 'Urdu' | 'English' | 'Bilingual',
    publisher: '',
    edition: "1st Edition (Mu'tamad)",
    description: '',
    description_hi: '',
    description_ur: '',
    file_url: '' as string | undefined,
    storage_path: '' as string | undefined,
    file_name: '' as string | undefined,
    file_size_bytes: undefined as number | undefined,
    storage_type: 'local_preview' as 'cloud' | 'local_preview' | 'external_link',
    is_published: true
  });
  const [selectedPdfFile, setSelectedPdfFile] = useState<File | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const selectedCourse = courses.find(c => c.id === selectedCourseId) || courses[0];
  const courseLevels: CourseLevel[] = selectedCourse.levels || [];

  useEffect(() => {
    if (courseLevels.length > 0) {
      setSelectedLevelId(courseLevels[0].id);
    } else {
      setSelectedLevelId('all');
    }
  }, [selectedCourseId]);

  const loadData = async () => {
    setLoading(true);
    const subjs = await supabaseDataService.getCourseSubjects(selectedCourseId, selectedLevelId);
    setSubjects(subjs);
    const bks = await supabaseDataService.getBooks({
      course_id: selectedCourseId,
      level_id: selectedLevelId !== 'all' ? selectedLevelId : undefined
    });
    setBooks(bks);
    setLoading(false);
  };

  useEffect(() => {
    loadData();
  }, [selectedCourseId, selectedLevelId]);

  const resetBookForm = () => {
    setEditingBookId(null);
    setNewBookForm({
      title: '',
      title_hi: '',
      title_ur: '',
      author: '',
      author_hi: '',
      author_ur: '',
      subject_id: subjects[0]?.id || '',
      language: 'Arabic',
      publisher: '',
      edition: "1st Edition (Mu'tamad)",
      description: '',
      description_hi: '',
      description_ur: '',
      file_url: '',
      storage_path: '',
      file_name: '',
      file_size_bytes: undefined,
      storage_type: 'local_preview',
      is_published: true
    });
    setSelectedPdfFile(null);
    setFormError(null);
  };

  const handleOpenEditBook = (bk: BookItem) => {
    setEditingBookId(bk.id);
    setNewBookForm({
      title: bk.title || '',
      title_hi: bk.title_hi || '',
      title_ur: bk.title_ur || '',
      author: bk.author || '',
      author_hi: bk.author_hi || '',
      author_ur: bk.author_ur || '',
      subject_id: bk.subject_id || (subjects[0]?.id || ''),
      language: bk.language || 'Arabic',
      publisher: bk.publisher || '',
      edition: bk.edition || "1st Edition (Mu'tamad)",
      description: bk.description || '',
      description_hi: bk.description_hi || '',
      description_ur: bk.description_ur || '',
      file_url: bk.file_url || '',
      storage_path: bk.storage_path || '',
      file_name: bk.file_name || '',
      file_size_bytes: bk.file_size_bytes,
      storage_type: bk.storage_type || 'local_preview',
      is_published: bk.is_published
    });
    setSelectedPdfFile(null);
    setFormError(null);
    setShowAddBookModal(true);
  };

  const handleAddBookSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const effectiveRole = profile?.role || role || '';

    if (!newBookForm.title.trim() || !newBookForm.title_ur.trim()) {
      setFormError(
        pickText(
          'Please provide book title in both English and Urdu.',
          'कृपया पुस्तक का शीर्षक अंग्रेज़ी और उर्दू दोनों में दर्ज करें।',
          'براہ کرم کتاب کا عنوان انگریزی اور اردو دونوں میں درج فرمائیں۔'
        )
      );
      return;
    }

    let fileUrl: string | undefined = newBookForm.file_url || undefined;
    let storagePath: string | undefined = newBookForm.storage_path || undefined;
    let fileName: string | undefined = newBookForm.file_name || undefined;
    let fileSizeBytes: number | undefined = newBookForm.file_size_bytes;
    let storageType: 'cloud' | 'local_preview' | 'external_link' = newBookForm.storage_type || 'local_preview';

    if (selectedPdfFile) {
      const uploadRes = await supabaseDataService.validateAndUploadBookPDF(selectedPdfFile);
      if (!uploadRes.success) {
        setFormError(uploadRes.error || pickText('PDF validation failed.', 'PDF सत्यापन विफल रहा।', 'PDF کی تصدیق ناکام رہی۔'));
        return;
      }
      fileUrl = uploadRes.file_url;
      storagePath = uploadRes.storage_path;
      fileName = uploadRes.file_name;
      fileSizeBytes = uploadRes.file_size_bytes;
      storageType = uploadRes.storage_type;
    }

    if (editingBookId) {
      const res = await supabaseDataService.updateBook(
        editingBookId,
        {
          title: newBookForm.title,
          title_hi: newBookForm.title_hi || undefined,
          title_ur: newBookForm.title_ur,
          author: newBookForm.author || undefined,
          author_hi: newBookForm.author_hi || undefined,
          author_ur: newBookForm.author_ur || undefined,
          subject_id: newBookForm.subject_id || (subjects[0]?.id || 'subj-gen'),
          language: newBookForm.language,
          publisher: newBookForm.publisher || undefined,
          edition: newBookForm.edition || undefined,
          description: newBookForm.description || undefined,
          description_hi: newBookForm.description_hi || undefined,
          description_ur: newBookForm.description_ur || undefined,
          file_name: fileName,
          file_size_bytes: fileSizeBytes,
          file_url: fileUrl,
          storage_path: storagePath,
          storage_type: storageType,
          is_published: newBookForm.is_published
        },
        effectiveRole
      );

      if (res.success) {
        setShowAddBookModal(false);
        resetBookForm();
        setNotice(
          pickText(
            'Book details updated in syllabus catalogue.',
            'पाठ्यक्रम सूची में पुस्तक विवरण सफलतापूर्वक अपडेट किया गया।',
            'کتاب کی تفصیلات کامیابی سے اپ ڈیٹ کر دی گئیں۔'
          )
        );
        await loadData();
        setTimeout(() => setNotice(null), 4000);
      } else {
        setFormError(res.error || pickText('Failed to update book.', 'पुस्तक अपडेट करने में विफल।', 'کتاب اپ ڈیٹ کرنے میں ناکامی۔'));
      }
      return;
    }

    const res = await supabaseDataService.addBook({
      title: newBookForm.title,
      title_hi: newBookForm.title_hi || undefined,
      title_ur: newBookForm.title_ur,
      author: newBookForm.author || undefined,
      author_hi: newBookForm.author_hi || undefined,
      author_ur: newBookForm.author_ur || undefined,
      course_id: selectedCourseId,
      level_id: selectedLevelId !== 'all' ? selectedLevelId : undefined,
      subject_id: newBookForm.subject_id || (subjects[0]?.id || 'subj-gen'),
      language: newBookForm.language,
      publisher: newBookForm.publisher || undefined,
      edition: newBookForm.edition || undefined,
      description: newBookForm.description || undefined,
      description_hi: newBookForm.description_hi || undefined,
      description_ur: newBookForm.description_ur || undefined,
      file_name: fileName,
      file_size_bytes: fileSizeBytes,
      file_url: fileUrl,
      storage_path: storagePath,
      storage_type: storageType,
      is_published: newBookForm.is_published,
      order_index: books.length + 1
    }, effectiveRole, profile?.full_name);

    if (res.success) {
      setShowAddBookModal(false);
      resetBookForm();
      setNotice(
        pickText(
          'New book successfully assigned to syllabus catalogue.',
          'नई पुस्तक पाठ्यक्रम सूची में सफलतापूर्वक शामिल की गई।',
          'نئی کتاب کامیابی سے نصاب میں شامل کر دی گئی۔'
        )
      );
      await loadData();
      setTimeout(() => setNotice(null), 4000);
    } else {
      setFormError(res.error || pickText('Failed to add book.', 'पुस्तक जोड़ने में विफल।', 'کتاب شامل کرنے میں ناکامی۔'));
    }
  };

  const handleDeleteBook = async (id: string) => {
    const res = await supabaseDataService.deleteBook(id, profile?.role || role || '');
    setConfirmDeleteBookId(null);
    if (res.success) {
      setNotice(
        pickText(
          'Book removed from catalogue.',
          'पुस्तक पाठ्यक्रम सूची से हटा दी गई।',
          'کتاب نصاب کی فہرست سے حذف کر دی گئی۔'
        )
      );
      await loadData();
      setTimeout(() => setNotice(null), 4000);
    } else if (res.error) {
      setNotice(res.error);
      setTimeout(() => setNotice(null), 5000);
    }
  };

  const handleTogglePublish = async (book: BookItem) => {
    const res = await supabaseDataService.updateBook(book.id, { is_published: !book.is_published }, profile?.role || role || '');
    if (res.success) {
      await loadData();
    } else if (res.error) {
      setNotice(res.error);
      setTimeout(() => setNotice(null), 5000);
    }
  };

  return (
    <div dir={direction} className={`space-y-6 animate-in fade-in duration-300 ${fontClass}`}>
      {/* Top Banner */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs text-emerald-800 font-semibold mb-1">
            <BookOpen className="w-4 h-4 text-emerald-600" />
            <span>{pickText('DYNAMIC SYLLABUS & CLASSICAL BOOKS GOVERNANCE', 'डायनामिक पाठ्यक्रम एवं शास्त्रीय पुस्तक संचालन', 'نصاب و درسی کتب کا صدارتی نظام')}</span>
          </div>
          <h2 className={`text-2xl font-bold text-slate-900 ${fontClass}`}>
            {pickText(
              'President Syllabus & Dynamic Books Catalogue',
              'अध्यक्षीय पाठ्यक्रम एवं पुस्तक सूची पैनल',
              'کتب و باضابطہ نصاب کا صدارتی پینل'
            )}
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            {pickText(
              'Prescribe classical textbooks, validate PDF manuscripts, and oversee academic syllabus progression across all 8 courses.',
              'सभी 8 पाठ्यक्रमों के लिए शास्त्रीय पाठ्यपुस्तकें निर्धारित करें, PDF पांडुलिपियां सत्यापित करें और शैक्षणिक प्रगति की निगरानी करें।',
              'تمام ۸ کورسز کے لیے درسی کتب مقرر کریں، پی ڈی ایف کتب کی تصدیق کریں اور تعلیمی نصاب کی نگرانی فرمائیں۔'
            )}
          </p>
        </div>

        <button
          onClick={() => {
            resetBookForm();
            setShowAddBookModal(true);
          }}
          className="px-5 py-2.5 bg-emerald-800 hover:bg-emerald-900 text-white rounded-xl text-xs font-bold flex items-center gap-2 shadow"
        >
          <Plus className="w-4 h-4 text-gold-300" />
          <span>{pickText('Add Book to Syllabus', 'पाठ्यक्रम में पुस्तक जोड़ें', 'نصاب میں کتاب شامل فرمائیں')}</span>
        </button>
      </div>

      {notice && (
        <div className={`p-4 bg-emerald-50 border border-emerald-300 rounded-2xl text-xs sm:text-sm text-emerald-900 flex items-center gap-2 shadow-sm animate-in fade-in ${fontClass}`}>
          <CheckCircle className="w-5 h-5 text-emerald-600 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {/* Course Pills */}
      <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-thin">
        {courses.map(course => (
          <button
            key={course.id}
            onClick={() => setSelectedCourseId(course.id)}
            className={`px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-colors ${
              selectedCourseId === course.id
                ? 'bg-emerald-850 text-white shadow'
                : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
            }`}
          >
            <span className={fontClass}>{pickText(course.name, course.name_hi, course.name_ur)}</span>
          </button>
        ))}
      </div>

      {/* Levels if multi-year */}
      {courseLevels.length > 0 && (
        <div className="flex gap-2 overflow-x-auto pb-2">
          {courseLevels.map(lvl => (
            <button
              key={lvl.id}
              onClick={() => setSelectedLevelId(lvl.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-colors ${
                selectedLevelId === lvl.id
                  ? 'bg-amber-600 text-white shadow'
                  : 'bg-amber-50 text-amber-900 border border-amber-200'
              }`}
            >
              <span className={fontClass}>{pickText(lvl.level_name, lvl.level_name_hi, lvl.level_name_ur)}</span>
            </button>
          ))}
        </div>
      )}

      {/* Books Table or Zero State */}
      <div className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-sm">
        <div className="p-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
          <span>
            {pickText('Total Books in this Level:', 'इस स्तर में कुल पुस्तकें:', 'اس درجے میں کل کتب:')}{' '}
            <strong className="tabular-nums">{formatNumber(books.length)}</strong>
          </span>
          <span>
            {pickText(
              'Zero-book support active: system operates gracefully even without books',
              'शून्य-पुस्तक समर्थन सक्रिय: पुस्तकों के बिना भी प्रणाली सुचारू रूप से कार्य करती है',
              'صفر کتاب سپورٹ فعال: بغیر کتابوں کے بھی نظام معمول کے مطابق چلتا ہے'
            )}
          </span>
        </div>

        {loading ? (
          <div className="p-8 text-center text-xs text-slate-500">
            {pickText('Loading catalogue...', 'सूची लोड हो रही है...', 'فہرست لوڈ ہو رہی ہے...')}
          </div>
        ) : books.length === 0 ? (
          <div className={`p-12 text-center space-y-3 ${fontClass}`}>
            <BookOpen className="w-10 h-10 text-slate-400 mx-auto" />
            <h4 className="text-xl font-bold text-slate-800">
              {pickText(
                'No books assigned to this level yet.',
                'इस स्तर में अभी कोई पुस्तक निर्धारित नहीं है।',
                'اس درجے میں فی الحال کوئی کتاب تفویض نہیں ہے۔'
              )}
            </h4>
            <p className="text-xs text-slate-500">
              {pickText(
                'The syllabus framework is ready. Use the "Add Book to Syllabus" button above to assign a textbook.',
                'पाठ्यक्रम ढाँचा तैयार है। नई पुस्तक जोड़ने के लिए ऊपर "पाठ्यक्रम में पुस्तक जोड़ें" बटन का उपयोग करें।',
                'نصابی خاکہ تیار ہے۔ آپ اوپر موجود بٹن "نصاب میں کتاب شامل فرمائیں" سے نئی کتاب شامل کر سکتے ہیں۔'
              )}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-start text-xs sm:text-sm">
              <thead className="bg-slate-100 border-b border-slate-200 text-slate-700 font-bold">
                <tr>
                  <th className="py-3 px-4 text-start">{pickText('Book Title', 'पुस्तक का नाम', 'کتاب کا نام')}</th>
                  <th className="py-3 px-4 text-start">{pickText('Author', 'लेखक', 'مصنف')}</th>
                  <th className="py-3 px-4 text-start">{pickText('Subject', 'विषय', 'مضمون')}</th>
                  <th className="py-3 px-4 text-start">{pickText('Language', 'भाषा', 'زبان')}</th>
                  <th className="py-3 px-4 text-start">{pickText('Status', 'स्थिति', 'حالت')}</th>
                  <th className="py-3 px-4 text-center">{pickText('Actions', 'कार्रवाई', 'عمل')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {books.map(bk => {
                  const matchedSubj = subjects.find(s => s.id === bk.subject_id);
                  return (
                  <tr key={bk.id} className="hover:bg-slate-50">
                    <td className={`py-3 px-4 font-bold text-slate-900 ${fontClass}`}>
                      {pickText(bk.title, bk.title_hi || bk.title, bk.title_ur)}
                    </td>
                    <td className={`py-3 px-4 text-slate-700 ${fontClass}`}>
                      {pickText(
                        bk.author || bk.author_ur || '—',
                        bk.author_hi || bk.author || bk.author_ur || '—',
                        bk.author_ur || bk.author || '—'
                      )}
                    </td>
                    <td className={`py-3 px-4 text-slate-600 text-xs ${fontClass}`}>
                      {matchedSubj
                        ? pickText(matchedSubj.name, matchedSubj.name_hi || matchedSubj.name, matchedSubj.name_ur)
                        : bk.subject_id}
                    </td>
                    <td className="py-3 px-4 text-slate-700">{bk.language}</td>
                    <td className="py-3 px-4">
                      <button
                        onClick={() => handleTogglePublish(bk)}
                        className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          bk.is_published ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {bk.is_published ? pickText('Published', 'प्रकाशित', 'شائع شدہ') : pickText('Draft', 'ड्राफ्ट', 'مسودہ')}
                      </button>
                    </td>
                    <td className="py-3 px-4 text-center">
                      <div className="flex items-center justify-center gap-1.5">
                        <button
                          onClick={() => setPreviewBook(bk)}
                          className="p-1.5 rounded-lg bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
                          title={pickText('View Book', 'पुस्तक देखें', 'کتاب دیکھیں')}
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleOpenEditBook(bk)}
                          className="p-1.5 rounded-lg bg-amber-50 text-amber-800 hover:bg-amber-100"
                          title={pickText('Edit Book', 'पुस्तक संपादित करें', 'کتاب میں ترمیم')}
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        {confirmDeleteBookId === bk.id ? (
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => handleDeleteBook(bk.id)}
                              className="px-2 py-0.5 bg-rose-700 text-white rounded text-[10px] font-bold"
                            >
                              {pickText('Confirm', 'पुष्टि', 'حذف')}
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteBookId(null)}
                              className="px-2 py-0.5 bg-slate-200 text-slate-700 rounded text-[10px]"
                            >
                              {pickText('Cancel', 'रद्द', 'نہیں')}
                            </button>
                          </div>
                        ) : (
                          <button
                            onClick={() => setConfirmDeleteBookId(bk.id)}
                            className="p-1.5 rounded-lg bg-rose-50 text-rose-800 hover:bg-rose-100"
                            title={pickText('Delete Book', 'पुस्तक हटाएँ', 'کتاب حذف کریں')}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* MODAL 1: ADD / EDIT BOOK */}
      {showAddBookModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div dir={direction} className={`bg-white rounded-3xl w-full max-w-2xl p-6 sm:p-8 shadow-2xl space-y-5 animate-in zoom-in-95 my-8 ${fontClass}`}>
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className={`text-xl font-bold text-slate-900 ${fontClass}`}>
                  {editingBookId
                    ? pickText('Edit Syllabus Book', 'पाठ्यक्रम पुस्तक संपादित करें', 'نصابی کتاب میں ترمیم کریں')
                    : pickText('Add New Book to Syllabus', 'पाठ्यक्रम में नई पुस्तक जोड़ें', 'نصاب میں نئی کتاب شامل کریں')}
                </h3>
                <p className="text-xs text-slate-500">{pickText(selectedCourse.name, selectedCourse.name_hi, selectedCourse.name_ur)}</p>
              </div>
              <button
                onClick={() => {
                  setShowAddBookModal(false);
                  resetBookForm();
                }}
                className="p-1 rounded-xl bg-slate-100 hover:bg-slate-200"
              >
                <X className="w-4 h-4 text-slate-600" />
              </button>
            </div>

            {formError && (
              <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800 font-semibold">
                {formError}
              </div>
            )}

            <form onSubmit={handleAddBookSubmit} className="space-y-4 text-xs max-h-[72vh] overflow-y-auto pe-1">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    {pickText('Title (Arabic/Urdu) *', 'शीर्षक (अरबी/उर्दू) *', 'عنوان (عربی/اردو) *')}
                  </label>
                  <input
                    type="text"
                    required
                    dir="rtl"
                    value={newBookForm.title_ur}
                    onChange={e => setNewBookForm({ ...newBookForm, title_ur: e.target.value })}
                    placeholder="مثال: ریاض الصالحین"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-urdu"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    {pickText('Title (English) *', 'शीर्षक (अंग्रेज़ी) *', 'عنوان (انگریزی) *')}
                  </label>
                  <input
                    type="text"
                    required
                    value={newBookForm.title}
                    onChange={e => setNewBookForm({ ...newBookForm, title: e.target.value })}
                    placeholder="e.g. Riyad-us-Saliheen"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    {pickText('Title (Hindi)', 'शीर्षक (हिन्दी)', 'عنوان (ہندی)')}
                  </label>
                  <input
                    type="text"
                    value={newBookForm.title_hi}
                    onChange={e => setNewBookForm({ ...newBookForm, title_hi: e.target.value })}
                    placeholder="उदा. रियाज़-उस-सालिहीन"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-hindi"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    {pickText('Author (Urdu)', 'लेखक (उर्दू)', 'مصنف (اردو)')}
                  </label>
                  <input
                    type="text"
                    dir="rtl"
                    value={newBookForm.author_ur}
                    onChange={e => setNewBookForm({ ...newBookForm, author_ur: e.target.value })}
                    placeholder="امام نوویؒ"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-urdu"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    {pickText('Author (English)', 'लेखक (अंग्रेज़ी)', 'مصنف (انگریزی)')}
                  </label>
                  <input
                    type="text"
                    value={newBookForm.author}
                    onChange={e => setNewBookForm({ ...newBookForm, author: e.target.value })}
                    placeholder="Imam Nawawi"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    {pickText('Author (Hindi)', 'लेखक (हिन्दी)', 'مصنف (ہندی)')}
                  </label>
                  <input
                    type="text"
                    value={newBookForm.author_hi}
                    onChange={e => setNewBookForm({ ...newBookForm, author_hi: e.target.value })}
                    placeholder="इमाम नववी"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-hindi"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    {pickText('Subject', 'विषय', 'مضمون')}
                  </label>
                  <select
                    value={newBookForm.subject_id}
                    onChange={e => setNewBookForm({ ...newBookForm, subject_id: e.target.value })}
                    className={`w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl ${fontClass}`}
                  >
                    {subjects.map(s => (
                      <option key={s.id} value={s.id}>
                        {pickText(`${s.name} (${s.name_ur})`, `${s.name_hi || s.name} (${s.name_ur})`, `${s.name_ur} (${s.name})`)}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    {pickText('Language', 'भाषा', 'زبان')}
                  </label>
                  <select
                    value={newBookForm.language}
                    onChange={e => setNewBookForm({ ...newBookForm, language: e.target.value as any })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl"
                  >
                    <option value="Arabic">{pickText('Arabic (عربی)', 'अरबी (عربی)', 'عربی (Arabic)')}</option>
                    <option value="Urdu">{pickText('Urdu (اردو)', 'उर्दू (اردو)', 'اردو (Urdu)')}</option>
                    <option value="English">{pickText('English', 'अंग्रेज़ी', 'انگریزی (English)')}</option>
                    <option value="Bilingual">{pickText('Bilingual (Arabic + Urdu)', 'द्विभाषी (अरबी व उर्दू)', 'دو لسانی (عربی مع اردو شرح)')}</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    {pickText('Description (English)', 'विवरण (अंग्रेज़ी)', 'تفصیل (انگریزی)')}
                  </label>
                  <textarea
                    rows={2}
                    value={newBookForm.description}
                    onChange={e => setNewBookForm({ ...newBookForm, description: e.target.value })}
                    className="w-full p-2 bg-slate-50 border border-slate-300 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    {pickText('Description (Hindi)', 'विवरण (हिन्दी)', 'تفصیل (ہندی)')}
                  </label>
                  <textarea
                    rows={2}
                    value={newBookForm.description_hi}
                    onChange={e => setNewBookForm({ ...newBookForm, description_hi: e.target.value })}
                    className="w-full p-2 bg-slate-50 border border-slate-300 rounded-xl font-hindi"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    {pickText('Description (Urdu)', 'विवरण (उर्दू)', 'تفصیل (اردو)')}
                  </label>
                  <textarea
                    rows={2}
                    dir="rtl"
                    value={newBookForm.description_ur}
                    onChange={e => setNewBookForm({ ...newBookForm, description_ur: e.target.value })}
                    className="w-full p-2 bg-slate-50 border border-slate-300 rounded-xl font-urdu"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  {pickText('PDF File (Max 25 MB)', 'PDF फ़ाइल (अधिकतम 25 MB)', 'PDF فائل (زیادہ سے زیادہ 25 MB)')}
                </label>
                <input
                  type="file"
                  accept="application/pdf"
                  onChange={e => setSelectedPdfFile(e.target.files ? e.target.files[0] : null)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl"
                />
                {newBookForm.file_name && !selectedPdfFile && (
                  <p className="text-[11px] text-emerald-700 mt-1">
                    {pickText('Current PDF:', 'वर्तमान PDF:', 'موجودہ PDF:')} {newBookForm.file_name}
                  </p>
                )}
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setShowAddBookModal(false);
                    resetBookForm();
                  }}
                  className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-xl"
                >
                  {pickText('Cancel', 'रद्द करें', 'منسوخ')}
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-emerald-850 hover:bg-emerald-900 text-white rounded-xl font-bold shadow"
                >
                  {editingBookId
                    ? pickText('Save Book Changes', 'परिवर्तन सहेजें', 'تبدیلیاں محفوظ کریں')
                    : pickText('Add Book', 'पुस्तक जोड़ें', 'کتاب شامل کریں')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: PREVIEW BOOK */}
      {previewBook && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div dir={direction} className={`bg-white rounded-3xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden p-6 sm:p-8 shadow-2xl space-y-5 animate-in zoom-in-95 ${fontClass}`}>
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className={`text-xl font-bold text-slate-900 ${fontClass}`}>
                  {pickText(previewBook.title, previewBook.title_hi || previewBook.title, previewBook.title_ur)}
                </h3>
                <p className={`text-xs text-slate-500 ${fontClass}`}>
                  {previewBook.title_ur} •{' '}
                  {pickText(
                    previewBook.author || previewBook.author_ur || '',
                    previewBook.author_hi || previewBook.author || previewBook.author_ur || '',
                    previewBook.author_ur || previewBook.author || ''
                  )}
                </p>
              </div>
              <button
                onClick={() => setPreviewBook(null)}
                className="p-1 rounded-xl bg-slate-100 hover:bg-slate-200"
              >
                <X className="w-4 h-4 text-slate-600" />
              </button>
            </div>

            <div className="p-4 bg-slate-50 rounded-2xl text-xs space-y-2">
              <p><strong>{pickText('Language:', 'भाषा:', 'زبان:')}</strong> {previewBook.language}</p>
              <p><strong>{pickText('Storage:', 'भंडारण:', 'اسٹوریج:')}</strong> {previewBook.storage_type} ({pickText('Verified', 'सत्यापित', 'مصدقہ')})</p>
              {(previewBook.description_ur || previewBook.description_hi || previewBook.description) && (
                <p className={`${fontClass} leading-relaxed`}>
                  {pickText(
                    previewBook.description || '',
                    previewBook.description_hi || previewBook.description || '',
                    previewBook.description_ur || previewBook.description || ''
                  )}
                </p>
              )}
            </div>

            {previewBook.file_url && (
              <div className="flex-1 min-h-[380px] rounded-2xl overflow-hidden border border-slate-200 bg-slate-100">
                <iframe
                  src={previewBook.file_url}
                  title={previewBook.title}
                  className="w-full h-[420px] border-0"
                />
              </div>
            )}

            <div className="flex items-center justify-end gap-2">
              {previewBook.file_url && (
                <a
                  href={previewBook.file_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-4 py-2 bg-emerald-800 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>{pickText('Open PDF', 'PDF खोलें', 'PDF کھولیں')}</span>
                </a>
              )}
              <button
                onClick={() => setPreviewBook(null)}
                className="px-4 py-2 bg-slate-100 rounded-xl text-xs font-semibold"
              >
                {pickText('Close', 'बंद करें', 'بند کریں')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
