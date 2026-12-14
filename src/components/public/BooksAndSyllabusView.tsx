import React, { useState, useEffect } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { useAuth } from '../../context/AuthContext';
import { OFFICIAL_COURSES } from '../../data/madrasaData';
import { supabaseDataService } from '../../services/supabaseDataService';
import { Course, CourseLevel, CourseSubject, BookItem } from '../../types';
import { 
  BookOpen, 
  Search, 
  Filter, 
  Download, 
  Eye, 
  Printer, 
  Sparkles, 
  GraduationCap, 
  FileText, 
  CheckCircle, 
  ShieldCheck, 
  Plus, 
  X, 
  Clock, 
  ExternalLink,
  ChevronRight,
  BookMarked
} from 'lucide-react';

export const BooksAndSyllabusView: React.FC = () => {
  const { language, direction, fontClass, pickText, formatNumber } = useLanguage();
  const { role, profile } = useAuth();

  // State
  const [courses] = useState<Course[]>(OFFICIAL_COURSES);
  const [selectedCourseId, setSelectedCourseId] = useState<string>('diniyat');
  const [selectedLevelId, setSelectedLevelId] = useState<string>('din-lvl-1');
  const [subjects, setSubjects] = useState<CourseSubject[]>([]);
  const [books, setBooks] = useState<BookItem[]>([]);
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [languageFilter, setLanguageFilter] = useState<string>('all');
  const [loading, setLoading] = useState<boolean>(true);

  // Modals
  const [previewBook, setPreviewBook] = useState<BookItem | null>(null);
  const [showPrintSyllabusModal, setShowPrintSyllabusModal] = useState<boolean>(false);
  const [showAddBookModal, setShowAddBookModal] = useState<boolean>(false);

  // Add Book Form State (for President / Nazim)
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
    edition: '1st Edition (Mu\'tamad)',
    description: '',
    description_hi: '',
    description_ur: '',
    is_published: true
  });
  const [selectedPdfFile, setSelectedPdfFile] = useState<File | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const selectedCourse = courses.find(c => c.id === selectedCourseId) || courses[0];
  const courseLevels: CourseLevel[] = selectedCourse.levels || [];

  // Reset selected level when course changes
  useEffect(() => {
    if (courseLevels.length > 0) {
      setSelectedLevelId(courseLevels[0].id);
    } else {
      setSelectedLevelId('all');
    }
  }, [selectedCourseId]);

  // Load subjects and books
  const loadData = async () => {
    setLoading(true);
    const subjs = await supabaseDataService.getCourseSubjects(selectedCourseId, selectedLevelId);
    setSubjects(subjs);
    const bks = await supabaseDataService.getBooks({
      course_id: selectedCourseId,
      level_id: selectedLevelId !== 'all' ? selectedLevelId : undefined,
      published_only: !['president', 'nazim_e_taleemaat'].includes(role || '')
    });
    setBooks(bks);
    setLoading(false);
  };

  useEffect(() => {
    loadData();
  }, [selectedCourseId, selectedLevelId]);

  // Handle Add Book
  const handleAddBookSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!newBookForm.title.trim() || !newBookForm.title_ur.trim()) {
      setFormError(
        pickText(
          'Please provide book title in both English and Urdu.',
          'कृपया पुस्तक का नाम अंग्रेज़ी और उर्दू दोनों में दर्ज करें।',
          'کتاب کا اردو اور انگریزی نام درج فرمائیں۔'
        )
      );
      return;
    }

    let fileUrl: string | undefined = undefined;
    let storagePath: string | undefined = undefined;
    let fileName: string | undefined = undefined;
    let fileSizeBytes: number | undefined = undefined;
    let storageType: 'cloud' | 'local_preview' = 'local_preview';

    if (selectedPdfFile) {
      const uploadRes = await supabaseDataService.validateAndUploadBookPDF(selectedPdfFile);
      if (!uploadRes.success) {
        setFormError(uploadRes.error || pickText('PDF validation failed.', 'PDF सत्यापन विफल रहा।', 'پی ڈی ایف کی توثیق ناکام رہی۔'));
        return;
      }
      fileUrl = uploadRes.file_url;
      storagePath = uploadRes.storage_path;
      fileName = uploadRes.file_name;
      fileSizeBytes = uploadRes.file_size_bytes;
      storageType = uploadRes.storage_type;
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
    }, profile?.role || role || '', profile?.full_name);

    if (res.success) {
      setShowAddBookModal(false);
      setNewBookForm({
        title: '',
        title_hi: '',
        title_ur: '',
        author: '',
        author_hi: '',
        author_ur: '',
        subject_id: '',
        language: 'Arabic',
        publisher: '',
        edition: '1st Edition (Mu\'tamad)',
        description: '',
        description_hi: '',
        description_ur: '',
        is_published: true
      });
      setSelectedPdfFile(null);
      await loadData();
    } else {
      setFormError(res.error || pickText('Failed to add book.', 'पुस्तक जोड़ने में विफल।', 'کتاب شامل کرنے میں ناکامی ہوئی۔'));
    }
  };

  // Filtered books
  const filteredBooks = books.filter(b => {
    const q = searchTerm.toLowerCase();
    const matchesSearch =
      b.title.toLowerCase().includes(q) ||
      (b.title_hi && b.title_hi.toLowerCase().includes(q)) ||
      b.title_ur.includes(searchTerm) ||
      (b.author && b.author.toLowerCase().includes(q)) ||
      (b.author_hi && b.author_hi.toLowerCase().includes(q)) ||
      (b.author_ur && b.author_ur.includes(searchTerm)) ||
      (b.publisher && b.publisher.toLowerCase().includes(q));

    const matchesLang = languageFilter === 'all' || b.language === languageFilter;
    return matchesSearch && matchesLang;
  });

  const canManageCurriculum = ['president', 'nazim_e_taleemaat'].includes(role || '');

  const getLangFilterLabel = (lang: string) => {
    if (lang === 'all') return pickText('All', 'सभी भाषाएँ', 'تمام زبانیں');
    if (lang === 'Arabic') return pickText('Arabic', 'अरबी', 'عربی');
    if (lang === 'Urdu') return pickText('Urdu', 'उर्दू', 'اردو');
    if (lang === 'English') return pickText('English', 'अंग्रेज़ी', 'انگریزی');
    return pickText('Bilingual', 'द्विभाषी', 'دو لسانی');
  };

  return (
    <div dir={direction} className={`max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10 animate-in fade-in duration-300 ${fontClass}`}>
      {/* Top Hero Banner */}
      <div className="bg-gradient-to-r from-teal-950 via-emerald-950 to-slate-900 text-white rounded-3xl p-8 sm:p-12 shadow-2xl border-b-4 border-amber-400 relative overflow-hidden">
        <div className="max-w-3xl space-y-4 relative z-10">
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-emerald-500/20 text-emerald-200 text-xs font-semibold border border-emerald-500/40">
            <BookOpen className="w-3.5 h-3.5 text-amber-400" />
            <span>
              {pickText(
                'Academic Curriculum, Syllabus & Classical Texts',
                'शैक्षणिक पाठ्यक्रम, सिलेबस एवं प्रामाणिक पुस्तकें',
                'شعبۂ نصاب، کتب و تدریسی مراجع'
              )}
            </span>
          </div>
          <h1 className={`text-3xl sm:text-5xl font-bold leading-tight text-white ${fontClass}`}>
            {pickText(
              'Books Library & Official Syllabus',
              'पुस्तक पुस्तकालय एवं आधिकारिक पाठ्यक्रम',
              'کتب و باضابطہ نصاب نامہ'
            )}
          </h1>
          <p className={`text-sm sm:text-base text-slate-300 leading-relaxed ${fontClass}`}>
            {pickText(
              'Complete academic syllabus, annual Darja breakdowns, prescribed classical texts, and dynamic PDF library across all 8 accredited programs of JAMIA HASSAN BIN SABIT.',
              'जामिया हस्सान बिन साबित के सभी ८ मान्यता प्राप्त पाठ्यक्रमों के वार्षिक दर्जे, विषय, निर्धारित पाठ्यपुस्तकें और डिजिटल PDF पुस्तकालय।',
              'جامعہ حسّان بن ثابتؓ کے تمام آٹھوں منظور شدہ تعلیمی شعبہ جات کے سالانہ درجات، مضامین، معتمد درسی کتب اور ڈیجیٹل پی ڈی ایف (PDF) کتب خانہ۔'
            )}
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              onClick={() => setShowPrintSyllabusModal(true)}
              className="px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs sm:text-sm flex items-center gap-2 shadow-lg transition-transform active:scale-95"
            >
              <Printer className="w-4 h-4" />
              <span>
                {pickText('Print Official Syllabus', 'आधिकारिक पाठ्यक्रम प्रिंट करें', 'باضابطہ نصاب نامہ پرنٹ کریں')}
              </span>
            </button>

            {canManageCurriculum && (
              <button
                onClick={() => {
                  setNewBookForm(prev => ({ ...prev, subject_id: subjects[0]?.id || '' }));
                  setShowAddBookModal(true);
                }}
                className="px-5 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white font-bold text-xs sm:text-sm flex items-center gap-2 border border-emerald-500/50 shadow"
              >
                <Plus className="w-4 h-4" />
                <span>
                  {pickText('Add Book to Syllabus', 'पाठ्यक्रम में पुस्तक जोड़ें', 'نصاب میں کتاب شامل کریں')}
                </span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Course Selection Horizontal Pills */}
      <div className="space-y-3">
        <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider">
          {pickText(
            'Select Program (All 8 Accredited Courses)',
            'पाठ्यक्रम चुनें (सभी ८ मान्यता प्राप्त विभाग)',
            'تعلیمی کورس منتخب فرمائیں (کل ۸ شعبہ جات)'
          )}
        </label>
        <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-thin">
          {courses.map(course => (
            <button
              key={course.id}
              onClick={() => setSelectedCourseId(course.id)}
              className={`px-4 py-3 rounded-2xl text-xs sm:text-sm font-bold flex items-center gap-2 whitespace-nowrap transition-all shadow-sm ${
                selectedCourseId === course.id
                  ? 'bg-emerald-800 text-white shadow-md scale-102 ring-2 ring-emerald-600'
                  : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
              }`}
            >
              <GraduationCap className="w-4 h-4 text-amber-500 shrink-0" />
              <span className={fontClass}>{pickText(course.name, course.name_hi, course.name_ur)}</span>
              <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-slate-900/10 text-inherit">
                {pickText(course.duration, course.duration_hi, course.duration)}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Darja / Year / Level Selector (if multi-year course) */}
      {courseLevels.length > 0 && (
        <div className="bg-emerald-50/60 rounded-3xl p-5 border border-emerald-200 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-emerald-900 flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-emerald-700" />
              {pickText(
                'Academic Levels & Progression (Darja / Year):',
                'वार्षिक दर्जे एवं शैक्षणिक स्तर:',
                'سالانہ درجات و مراحل (Darja / Year):'
              )}
            </span>
            <span className={`text-xs text-emerald-800 font-medium ${fontClass}`}>
              {formatNumber(selectedCourse.total_levels || 0)} {pickText('Years Track', 'वर्षीय क्रमिक पाठ्यक्रम', 'سالہ مرحلہ وار نصاب')}
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
            {courseLevels.map(lvl => (
              <button
                key={lvl.id}
                onClick={() => setSelectedLevelId(lvl.id)}
                className={`p-3 rounded-xl text-xs font-bold transition-all text-center flex flex-col items-center justify-center gap-1 ${
                  selectedLevelId === lvl.id
                    ? 'bg-emerald-800 text-white shadow-md ring-2 ring-emerald-500'
                    : 'bg-white text-slate-800 hover:bg-emerald-100/50 border border-emerald-200/70'
                }`}
              >
                <span className="font-mono text-[10px] opacity-80">
                  {pickText('Year', 'वर्ष', 'سال')} {formatNumber(lvl.level_number)}
                </span>
                <span className={`${fontClass} text-sm`}>
                  {pickText(lvl.level_name, lvl.level_name_hi, lvl.level_name_ur)}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Selected Level / Course Academic Overview */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs text-emerald-800 font-semibold mb-1">
              <BookMarked className="w-4 h-4 text-emerald-600" />
              <span>
                {selectedCourse.category.toUpperCase()} {pickText('CURRICULUM', 'पाठ्यक्रम', 'نصاب')}
              </span>
            </div>
            <h2 className={`text-2xl font-bold text-slate-900 ${fontClass}`}>
              {pickText(selectedCourse.name, selectedCourse.name_hi, selectedCourse.name_ur)}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {pickText(selectedCourse.description, selectedCourse.description_hi, selectedCourse.description_ur)}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <span className="px-3 py-1 rounded-full bg-slate-100 text-slate-700 text-xs font-semibold">
              {formatNumber(subjects.length)} {pickText('Subjects', 'विषय', 'مضامین')}
            </span>
            <span className="px-3 py-1 rounded-full bg-amber-100 text-amber-900 text-xs font-semibold">
              {formatNumber(books.length)} {pickText('Books', 'पुस्तकें', 'کتب')}
            </span>
          </div>
        </div>

        {/* Subjects List for this Darja */}
        {subjects.length > 0 && (
          <div className="space-y-2">
            <span className="text-xs font-bold text-slate-600 block uppercase tracking-wider">
              {pickText('Prescribed Subjects in Darja:', 'दर्जे के निर्धारित विषय:', 'مقررہ نصابی مضامین:')}
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
              {subjects.map(s => (
                <div key={s.id} className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex items-center justify-between">
                  <div>
                    <span className={`text-xs font-bold text-slate-800 block ${fontClass}`}>
                      {pickText(s.name, s.name_hi, s.name_ur)}
                    </span>
                    <span className="text-[11px] text-slate-500 block">
                      {pickText(s.name_ur, s.name_ur, s.name)}
                    </span>
                  </div>
                  {s.code && (
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-white border border-slate-200 text-slate-600">
                      {s.code}
                    </span>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Books Search & Filters */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-slate-50 p-4 rounded-2xl border border-slate-200">
        <div className="relative w-full sm:w-96">
          <Search className="w-4 h-4 text-slate-400 absolute start-3 top-3" />
          <input
            type="text"
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            placeholder={pickText(
              'Search by book title or author...',
              'पुस्तक या लेखक के नाम से खोजें...',
              'کتاب یا مصنف کے نام سے تلاش کریں...'
            )}
            className="w-full ps-9 pe-4 py-2 bg-white border border-slate-300 rounded-xl text-xs sm:text-sm focus:ring-2 focus:ring-emerald-600 focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto overflow-x-auto">
          <span className="text-xs text-slate-500 font-semibold shrink-0">
            {pickText('Language:', 'भाषा:', 'زبان:')}
          </span>
          {['all', 'Arabic', 'Urdu', 'English', 'Bilingual'].map(lang => (
            <button
              key={lang}
              onClick={() => setLanguageFilter(lang)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                languageFilter === lang
                  ? 'bg-emerald-800 text-white'
                  : 'bg-white text-slate-700 hover:bg-slate-200 border border-slate-200'
              }`}
            >
              {getLangFilterLabel(lang)}
            </button>
          ))}
        </div>
      </div>

      {/* Books Grid or Graceful Empty State */}
      {loading ? (
        <div className="text-center py-16">
          <div className="w-10 h-10 border-4 border-emerald-600 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
          <p className="text-sm text-slate-500">
            {pickText('Loading syllabus catalogue...', 'पाठ्यक्रम सूची लोड हो रही है...', 'نصابی کتب لوڈ ہو رہی ہیں...')}
          </p>
        </div>
      ) : filteredBooks.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredBooks.map(book => (
            <div
              key={book.id}
              className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm hover:shadow-md transition-all flex flex-col justify-between space-y-4 group"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">
                    {book.language}
                  </span>
                  <span className="text-[11px] font-mono text-slate-400">
                    {book.edition || pickText('Official Edition', 'आधिकारिक संस्करण', 'معتمد ایڈیشن')}
                  </span>
                </div>

                <div>
                  <h3 className={`text-xl font-bold text-slate-900 group-hover:text-emerald-800 transition-colors ${fontClass}`}>
                    {pickText(book.title, book.title_hi, book.title_ur)}
                  </h3>
                  <p className="text-xs text-slate-600 font-medium font-urdu">
                    {pickText(book.title_ur, book.title_ur, book.title)}
                  </p>
                </div>

                {(book.author_ur || book.author) && (
                  <div className="p-2.5 bg-slate-50 rounded-xl text-xs space-y-0.5">
                    <span className={`text-[10px] text-slate-400 uppercase font-semibold block ${fontClass}`}>
                      {pickText('Author:', 'लेखक:', 'مصنف:')}
                    </span>
                    <span className={`font-bold text-slate-800 block ${fontClass}`}>
                      {pickText(
                        book.author || book.author_ur || '',
                        book.author_hi || book.author || book.author_ur || '',
                        book.author_ur || book.author || ''
                      )}
                    </span>
                    {book.author && book.author_ur && (
                      <span className="text-[11px] text-slate-500 block">
                        {pickText(book.author_ur, book.author_ur, book.author)}
                      </span>
                    )}
                  </div>
                )}

                {(book.description_ur || book.description) && (
                  <p className={`text-xs text-slate-600 leading-relaxed line-clamp-2 ${fontClass}`}>
                    {pickText(
                      book.description || book.description_ur || '',
                      book.description_hi || book.description || book.description_ur || '',
                      book.description_ur || book.description || ''
                    )}
                  </p>
                )}
              </div>

              {/* Actions */}
              <div className="pt-3 border-t border-slate-100 flex items-center gap-2">
                <button
                  onClick={() => setPreviewBook(book)}
                  className="flex-1 py-2 px-3 bg-emerald-800 hover:bg-emerald-900 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 shadow transition-colors"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>{pickText('Read / View PDF', 'पढ़ें / PDF देखें', 'مطالعہ / معائنہ')}</span>
                </button>

                {book.file_url && (
                  <a
                    href={book.file_url}
                    download={book.file_name || `${book.title}.pdf`}
                    className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors"
                    title={pickText('Download Book PDF', 'PDF डाउनलोड करें', 'پی ڈی ایف ڈاؤنلوڈ کریں')}
                  >
                    <Download className="w-4 h-4" />
                  </a>
                )}
              </div>
            </div>
          ))}
        </div>
      ) : (
        /* GRACEFUL ZERO-BOOKS STATE */
        <div className="bg-white rounded-3xl p-10 sm:p-14 border-2 border-dashed border-slate-300 text-center space-y-5 max-w-2xl mx-auto shadow-sm">
          <div className="w-16 h-16 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
            <BookOpen className="w-8 h-8 text-emerald-700" />
          </div>
          <div className="space-y-2">
            <span className="px-3 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-semibold">
              {pickText('Curriculum Structure Established', 'पाठ्यक्रम संरचना तैयार है', 'نصابی خاکہ تیار ہے')}
            </span>
            <h3 className={`text-2xl font-bold text-slate-900 ${fontClass}`}>
              {pickText(
                'No books uploaded yet for this Darja.',
                'इस दर्जे के लिए अभी कोई पुस्तक अपलोड नहीं की गई है।',
                'اس مرحلے میں تاحال کتب شامل نہیں کی گئیں۔'
              )}
            </h3>
            <p className={`text-xs sm:text-sm text-slate-500 leading-relaxed max-w-lg mx-auto ${fontClass}`}>
              {pickText(
                'The curriculum objectives for this Darja are fully defined. The institution library is ready for dynamic book assignments. Authorized faculty may add prescribed texts dynamically.',
                'इस दर्जे के शैक्षणिक उद्देश्य निर्धारित हैं। अधिकृत शिक्षक एवं अध्यक्ष डिजिटल पुस्तकालय में निर्धारित पुस्तकें जोड़ सकते हैं।',
                'جامعہ کی تعلیمی و تدریسی کمیٹی اس درجے کے مضامین کا نصابی خاکہ طے کر چکی ہے۔ بااختیار اساتذہ و صدرِ محترم ڈیجیٹل لائبریری میں معتمد درسی کتب شامل فرما سکتے ہیں۔'
              )}
            </p>
          </div>

          {canManageCurriculum ? (
            <button
              onClick={() => {
                setNewBookForm(prev => ({ ...prev, subject_id: subjects[0]?.id || '' }));
                setShowAddBookModal(true);
              }}
              className="px-5 py-2.5 bg-emerald-800 hover:bg-emerald-900 text-white rounded-xl text-xs font-bold inline-flex items-center gap-2 shadow"
            >
              <Plus className="w-4 h-4" />
              <span>{pickText('Add Book to this Darja', 'इस दर्जे में पुस्तक जोड़ें', 'ابھی کتاب شامل فرمائیں')}</span>
            </button>
          ) : (
            <button
              onClick={() => setShowPrintSyllabusModal(true)}
              className="px-5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold inline-flex items-center gap-2"
            >
              <Printer className="w-4 h-4" />
              <span>{pickText('View Course Curriculum Sheet', 'पाठ्यक्रम शीट देखें', 'مقررہ نصابی اہداف ملاحظہ کریں')}</span>
            </button>
          )}
        </div>
      )}

      {/* ==================================================================== */}
      {/* MODAL 1: DYNAMIC PDF VIEWER & READER */}
      {/* ==================================================================== */}
      {previewBook && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl w-full max-w-4xl max-h-[90vh] shadow-2xl flex flex-col overflow-hidden animate-in zoom-in-95">
            {/* Viewer Header */}
            <div className="p-4 sm:p-6 bg-slate-900 text-white flex items-center justify-between border-b border-slate-800">
              <div>
                <span className="text-[10px] font-mono text-emerald-400 block uppercase">
                  JAMIA HASSAN BIN SABIT CLASSICAL LIBRARY
                </span>
                <h3 className={`text-xl font-bold text-white mt-0.5 ${fontClass}`}>
                  {pickText(previewBook.title, previewBook.title_hi, previewBook.title_ur)}
                </h3>
                <p className="text-xs text-slate-400">
                  {previewBook.title_ur} •{' '}
                  {pickText(
                    previewBook.author || previewBook.author_ur || 'Classical Author',
                    previewBook.author_hi || previewBook.author || previewBook.author_ur || 'क्लासिकल लेखक',
                    previewBook.author_ur || previewBook.author || 'اکابرِ مصنفین'
                  )}
                </p>
              </div>

              <div className="flex items-center gap-2">
                {previewBook.file_url && (
                  <>
                    <a
                      href={previewBook.file_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-2 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white text-xs flex items-center gap-1.5 transition-colors"
                    >
                      <ExternalLink className="w-4 h-4" />
                      <span className="hidden sm:inline">{pickText('Open PDF', 'PDF खोलें', 'PDF کھولیں')}</span>
                    </a>
                    <a
                      href={previewBook.file_url}
                      download={previewBook.file_name || `${previewBook.title}.pdf`}
                      className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs flex items-center gap-1.5 transition-colors"
                    >
                      <Download className="w-4 h-4" />
                      <span className="hidden sm:inline">{pickText('Download', 'डाउनलोड', 'ڈاؤنلوڈ')}</span>
                    </a>
                  </>
                )}
                <button
                  onClick={() => setPreviewBook(null)}
                  className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Storage Notice */}
            <div className={`px-6 py-2.5 bg-amber-50 border-b border-amber-200 text-xs text-amber-900 flex items-center justify-between ${fontClass}`}>
              <span className="flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-amber-600" />
                {previewBook.storage_type === 'cloud'
                  ? pickText('Verified cloud library edition.', 'सत्यापित क्लाउड पुस्तकालय संस्करण।', 'یہ کتاب کلاؤڈ اسٹوریج پر محفوظ شدہ باضابطہ نسخہ ہے۔')
                  : pickText('Session Preview Mode: Verified reading copy.', 'पूर्वावलोकन मोड: पठन प्रति।', 'معائنہ موڈ (Session Preview): مطالعہ و تصدیق کے لیے پیش کردہ نسخہ۔')}
              </span>
              <span className="text-[11px] font-mono text-amber-800">
                {pickText('Language:', 'भाषा:', 'زبان:')} {previewBook.language}
              </span>
            </div>

            {/* PDF Viewer or Bibliographic Reader Display */}
            <div className="flex-1 p-4 sm:p-6 bg-slate-100 overflow-y-auto flex flex-col items-center justify-center gap-4">
              {previewBook.file_url ? (
                <div className="w-full h-[520px] rounded-2xl overflow-hidden border border-slate-300 bg-white shadow-lg">
                  <iframe
                    src={previewBook.file_url}
                    title={previewBook.title}
                    className="w-full h-full border-0"
                  />
                </div>
              ) : (
                <div className="bg-white w-full max-w-2xl min-h-[420px] shadow-lg rounded-2xl p-8 border border-slate-300 space-y-6 text-center flex flex-col justify-between relative overflow-hidden">
                  <div className="space-y-4">
                    <div className="inline-block p-3 rounded-2xl bg-emerald-50 text-emerald-800 border border-emerald-200">
                      <BookOpen className="w-10 h-10 text-emerald-700 mx-auto" />
                    </div>
                    <h2 className="text-3xl font-bold font-urdu text-emerald-950">
                      {previewBook.title_ur}
                    </h2>
                    <p className="text-sm font-semibold text-slate-700">
                      {pickText(previewBook.title, previewBook.title_hi || previewBook.title, previewBook.title_ur)}
                    </p>

                    <div className="p-4 bg-slate-50 rounded-xl max-w-md mx-auto text-xs space-y-1 text-slate-600">
                      <p>
                        <strong>{pickText('Author:', 'लेखक:', 'تالیف و تصنیف:')}</strong>{' '}
                        {pickText(
                          previewBook.author || previewBook.author_ur || 'Classical Scholars',
                          previewBook.author_hi || previewBook.author || previewBook.author_ur || 'प्राचीन विद्वान',
                          previewBook.author_ur || previewBook.author || 'معتمد اکابر'
                        )}
                      </p>
                      <p><strong>{pickText('Publisher:', 'प्रकाशक:', 'اشاعت و طباعت:')}</strong> {previewBook.publisher || 'Maktaba-tul-Huda'}</p>
                      <p><strong>{pickText('Edition:', 'संस्करण:', 'ایڈیشن:')}</strong> {previewBook.edition || pickText('1st Edition', 'प्रथम संस्करण', 'طبعِ اوّل')}</p>
                    </div>

                    {(previewBook.description_ur || previewBook.description_hi || previewBook.description) && (
                      <div className={`p-4 bg-emerald-50/50 rounded-xl text-xs text-emerald-950 text-start leading-relaxed max-w-lg mx-auto ${fontClass}`}>
                        {pickText(
                          previewBook.description || previewBook.description_ur || '',
                          previewBook.description_hi || previewBook.description || previewBook.description_ur || '',
                          previewBook.description_ur || previewBook.description || ''
                        )}
                      </div>
                    )}

                    <p className="text-[11px] text-amber-700 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2 max-w-md mx-auto">
                      {pickText(
                        'Digital PDF manuscript has not been uploaded for this entry yet.',
                        'इस प्रविष्टि के लिए डिजिटल PDF अभी अपलोड नहीं किया गया है।',
                        'اس کتاب کی پی ڈی ایف فائل فی الحال اپ لوڈ نہیں کی گئی ہے۔'
                      )}
                    </p>
                  </div>

                  <div className="pt-6 border-t border-slate-200 text-xs text-slate-400 space-y-1">
                    <p className={fontClass}>
                      {pickText(
                        'JAMIA HASSAN BIN SABIT — Publications & Classical Books Library',
                        'जामिया हस्सान बिन साबित — प्रकाशन व पाठ्यपुस्तक विभाग',
                        'جامعہ حسّان بن ثابتؓ — شعبۂ نشر و اشاعت و درسی کتب خانہ'
                      )}
                    </p>
                    <p className="font-mono text-[10px]">Academic Year 1447-1448 AH • Certified Curriculum Text</p>
                  </div>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="p-4 bg-white border-t border-slate-200 flex items-center justify-between text-xs text-slate-600">
              <span className={fontClass}>
                {pickText(
                  'Available free of charge for students and teachers of Jamia Hassan Bin Sabit',
                  'जामिया हस्सान बिन साबित के छात्रों व शिक्षकों के लिए निःशुल्क उपलब्ध',
                  'جامعہ حسّان بن ثابتؓ کے طلبہ و اساتذہ کے لیے بلا معاوضہ دستیاب'
                )}
              </span>
              <button
                onClick={() => setPreviewBook(null)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl font-semibold"
              >
                {pickText('Close Reader', 'रीडर बंद करें', 'بند کریں')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* MODAL 2: PRINTABLE OFFICIAL SYLLABUS DOCUMENT */}
      {/* ==================================================================== */}
      {showPrintSyllabusModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl w-full max-w-4xl max-h-[92vh] shadow-2xl flex flex-col overflow-hidden animate-in zoom-in-95">
            {/* Modal Controls */}
            <div className="p-4 bg-slate-900 text-white flex items-center justify-between print:hidden">
              <div className="flex items-center gap-2">
                <Printer className="w-5 h-5 text-amber-400" />
                <span className="font-bold text-sm">
                  {pickText('Printable Official Syllabus Document', 'प्रिंट करने योग्य आधिकारिक पाठ्यक्रम', 'قابلِ پرنٹ سرکاری نصاب نامہ')}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => window.print()}
                  className="px-4 py-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-xl text-xs flex items-center gap-1.5 shadow"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>{pickText('Print Document', 'दस्तावेज़ प्रिंट करें', 'پرنٹ کریں')}</span>
                </button>
                <button
                  onClick={() => setShowPrintSyllabusModal(false)}
                  className="p-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Printable Sheet */}
            <div className={`flex-1 p-8 sm:p-12 overflow-y-auto space-y-6 ${fontClass} print:p-0`} dir={direction}>
              {/* Institutional Header */}
              <div className="border-b-4 border-double border-emerald-900 pb-6 text-center space-y-2">
                <div className="text-sm font-semibold tracking-widest text-emerald-900 font-urdu">
                  بسم الله الرحمن الرحيم
                </div>
                <h1
                  dir={language === 'ur' ? 'rtl' : direction}
                  lang={language}
                  className={`text-3xl sm:text-4xl font-bold text-emerald-950 ${
                    language === 'ur' ? 'urdu-brand-name' : fontClass
                  }`}
                >
                  {pickText('JAMIA HASSAN BIN SABIT', 'जामिया हस्सान बिन साबित', 'جامعہ حسّان بن ثابتؓ')}
                </h1>
                <p className="text-xs sm:text-sm font-mono tracking-wider text-slate-700 font-semibold">
                  JAMIA HASSAN BIN SABIT • KNOWLEDGE • CHARACTER • SERVICE
                </p>
                <p className={`text-xs text-slate-600 ${fontClass}`}>
                  {pickText(
                    'B-20/21/1, Okhla Vihar, Shaheen Bagh, New Delhi, India',
                    'B-20/21/1, ओखला विहार, शाहीन बाग़, नई दिल्ली, भारत',
                    'بی-۲۰/۲۱/۱، اوکھلا وہار، شاہین باغ، نئی دہلی، بھارت'
                  )}
                </p>
                <div className={`inline-block px-4 py-1 bg-amber-100 border border-amber-300 rounded-full text-xs font-bold text-amber-950 mt-1 ${fontClass}`}>
                  {pickText(
                    'Official Academic Syllabus — Academic Year 1447-1448 AH (2026-2027)',
                    'आधिकारिक शैक्षणिक पाठ्यक्रम — शैक्षणिक वर्ष १४४७-१४४८ हिजरी (2026-2027)',
                    'سرکاری تعلیمی نصاب نامہ برائے تعلیمی سال ۱۴۴۷ - ۱۴۴۸ھ (2026-2027)'
                  )}
                </div>
              </div>

              {/* Course Particulars */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs bg-slate-50 p-4 rounded-2xl border border-slate-200">
                <div>
                  <span className="text-slate-500 block">
                    {pickText('Department / Course Name:', 'विभाग / पाठ्यक्रम का नाम:', 'شعبہ / کورس کا نام:')}
                  </span>
                  <strong className={`text-sm text-slate-900 ${fontClass}`}>
                    {pickText(selectedCourse.name, selectedCourse.name_hi, selectedCourse.name_ur)}
                  </strong>
                </div>
                <div>
                  <span className="text-slate-500 block">
                    {pickText('Duration & Level Category:', 'अवधि व श्रेणी:', 'دورانیہ و درجہ بندی:')}
                  </span>
                  <strong className={`text-sm text-slate-900 ${fontClass}`}>
                    {selectedCourse.duration} • {selectedCourse.category.toUpperCase()}
                  </strong>
                </div>
                {selectedLevelId !== 'all' && (
                  <div className="sm:col-span-2">
                    <span className="text-slate-500 block">
                      {pickText('Selected Darja / Stage:', 'चयनित दर्जा / स्तर:', 'موجودہ درجہ / تعلیمی مرحلہ:')}
                    </span>
                    <strong className={`text-sm text-emerald-900 ${fontClass}`}>
                      {(() => {
                        const lvl = courseLevels.find(l => l.id === selectedLevelId);
                        return lvl
                          ? pickText(lvl.level_name, lvl.level_name_hi, lvl.level_name_ur)
                          : pickText('All Levels', 'सभी स्तर', 'تمام درجات');
                      })()}
                    </strong>
                  </div>
                )}
              </div>

              {/* Subjects and Prescribed Books Table */}
              <div className="space-y-2">
                <h3 className={`text-lg font-bold text-slate-900 border-s-4 border-emerald-700 ps-2.5 ${fontClass}`}>
                  {pickText(
                    'Prescribed Subjects & Classical Texts:',
                    'निर्धारित विषय व प्रमाणित पाठ्यपुस्तकें:',
                    'تفصیلِ مضامین و معتمد درسی کتب:'
                  )}
                </h3>

                <div className="border border-slate-300 rounded-xl overflow-hidden">
                  <table className="w-full text-xs text-start">
                    <thead className="bg-emerald-900 text-white font-bold">
                      <tr>
                        <th className="p-2.5 text-center">{pickText('No.', 'क्र.', 'شمار')}</th>
                        <th className="p-2.5">{pickText('Subject / Title', 'विषय / शीर्षक', 'مضمون / عنوان')}</th>
                        <th className="p-2.5">{pickText('Prescribed Textbook', 'निर्धारित पुस्तक', 'نامِ کتاب (کلاسیکی درسی متن)')}</th>
                        <th className="p-2.5">{pickText('Author / Scholar', 'लेखक / विद्वान', 'مصنف / مؤلف')}</th>
                        <th className="p-2.5 text-center">{pickText('Language', 'भाषा', 'زبان')}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {subjects.map((s, idx) => {
                        const assignedBook = books.find(b => b.subject_id === s.id);
                        return (
                          <tr key={s.id} className="hover:bg-slate-50">
                            <td className="p-2.5 text-center font-mono tabular-nums">{formatNumber(idx + 1)}</td>
                            <td className={`p-2.5 font-bold text-slate-900 ${fontClass}`}>
                              {pickText(s.name, s.name_hi, s.name_ur)}
                              <span className="block text-[10px] text-slate-500 font-sans">
                                {pickText(s.name_ur, s.name_ur, s.name)}
                              </span>
                            </td>
                            <td className={`p-2.5 text-emerald-950 font-bold ${fontClass}`}>
                              {assignedBook
                                ? pickText(assignedBook.title, assignedBook.title_hi, assignedBook.title_ur)
                                : pickText(
                                    'Objectives Defined / Text Pending',
                                    'पाठ्यक्रम लक्ष्य निर्धारित / पुस्तक विचाराधीन',
                                    'نصابی اہداف مقرر / زیرِ تعیین کتاب'
                                  )}
                            </td>
                            <td className={`p-2.5 text-slate-700 ${fontClass}`}>
                              {assignedBook
                                ? pickText(
                                    assignedBook.author || assignedBook.author_ur || 'Classical Scholars',
                                    assignedBook.author_hi || assignedBook.author || 'प्राचीन विद्वान',
                                    assignedBook.author_ur || 'اکابرینِ فن'
                                  )
                                : pickText('Classical Scholars', 'प्राचीन विद्वान', 'اکابرینِ فن')}
                            </td>
                            <td className="p-2.5 text-slate-600 font-sans text-center">
                              {assignedBook?.language || pickText('Arabic / Urdu', 'अरबी / उर्दू', 'عربی / اردو')}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Institutional Signatures & Seal */}
              <div className="grid grid-cols-2 gap-8 pt-8 border-t-2 border-slate-200 text-xs text-center">
                <div className="space-y-10">
                  <span className="text-slate-500 block">
                    {pickText('Academic Dean Signature (Nazim-e-Taleemaat)', 'नाज़िम-ए-तालीमात के हस्ताक्षर', 'دستخط ناظمِ تعلیمات')}
                  </span>
                  <div className="border-t border-slate-400 w-48 mx-auto pt-1 font-bold text-slate-700">
                    {pickText('Maulana Muhammad Bilal Hasani', 'मौलाना मुहम्मद बिलाल हसनी', 'مولانا محمد بلال حسنی')}
                  </div>
                </div>

                <div className="space-y-10">
                  <span className="text-slate-500 block">
                    {pickText('President Signature & Official Seal', 'अध्यक्ष के हस्ताक्षर व आधिकारिक मुहर', 'دستخط و مہرِ صدرِ محترم')}
                  </span>
                  <div className="border-t border-slate-400 w-48 mx-auto pt-1 font-bold text-slate-700">
                    {pickText('Qari Muhammad Huzaifa Nawabi', 'क़ारी मुहम्मद हुज़ैफ़ा नवाबी', 'قاری محمد حذیفہ نوابی')}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* MODAL 3: ADD BOOK (President & Nazim-e-Taleemaat) */}
      {/* ==================================================================== */}
      {showAddBookModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className={`bg-white rounded-3xl w-full max-w-xl p-6 sm:p-8 shadow-2xl space-y-5 animate-in zoom-in-95 ${fontClass}`}>
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className={`text-xl font-bold text-slate-900 ${fontClass}`}>
                  {pickText('Add New Book to Syllabus', 'पाठ्यक्रम में नई पुस्तक जोड़ें', 'نصاب میں نئی کتاب شامل کریں')}
                </h3>
                <p className="text-xs text-slate-500">
                  {pickText(selectedCourse.name, selectedCourse.name_hi, selectedCourse.name_ur)} •{' '}
                  {pickText(
                    courseLevels.find(l => l.id === selectedLevelId)?.level_name || 'General Level',
                    courseLevels.find(l => l.id === selectedLevelId)?.level_name_hi || 'सामान्य स्तर',
                    courseLevels.find(l => l.id === selectedLevelId)?.level_name_ur || 'عمومی درجہ'
                  )}
                </p>
              </div>
              <button
                onClick={() => setShowAddBookModal(false)}
                className="p-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {formError && (
              <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800 font-semibold">
                {formError}
              </div>
            )}

            <form onSubmit={handleAddBookSubmit} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    {pickText('Book Title (Arabic/Urdu) *', 'पुस्तक का नाम (अरबी/उर्दू) *', 'کتاب کا نام (اردو/عربی) *')}
                  </label>
                  <input
                    type="text"
                    required
                    dir="rtl"
                    value={newBookForm.title_ur}
                    onChange={e => setNewBookForm({ ...newBookForm, title_ur: e.target.value })}
                    placeholder="مثال: نور الانوار فی شرح المنار"
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl font-urdu text-sm"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    {pickText('Book Title (English) *', 'पुस्तक का नाम (अंग्रेज़ी) *', 'کتاب کا نام (انگریزی) *')}
                  </label>
                  <input
                    type="text"
                    required
                    value={newBookForm.title}
                    onChange={e => setNewBookForm({ ...newBookForm, title: e.target.value })}
                    placeholder="e.g. Noor-ul-Anwar"
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    {pickText('Book Title (Hindi)', 'पुस्तक का नाम (हिन्दी)', 'کتاب کا نام (ہندی)')}
                  </label>
                  <input
                    type="text"
                    value={newBookForm.title_hi}
                    onChange={e => setNewBookForm({ ...newBookForm, title_hi: e.target.value })}
                    placeholder="उदा. नूर-उल-अनवार"
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl font-hindi"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    {pickText('Author (Urdu)', 'लेखक (उर्दू)', 'مصنف کا نام (اردو)')}
                  </label>
                  <input
                    type="text"
                    dir="rtl"
                    value={newBookForm.author_ur}
                    onChange={e => setNewBookForm({ ...newBookForm, author_ur: e.target.value })}
                    placeholder="علامہ احمد جیونؒ"
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl font-urdu"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    {pickText('Author (English)', 'लेखक (अंग्रेज़ी)', 'مصنف کا نام (انگریزی)')}
                  </label>
                  <input
                    type="text"
                    value={newBookForm.author}
                    onChange={e => setNewBookForm({ ...newBookForm, author: e.target.value })}
                    placeholder="Allama Ahmad Jiwan"
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    {pickText('Author (Hindi)', 'लेखक (हिन्दी)', 'مصنف کا نام (ہندی)')}
                  </label>
                  <input
                    type="text"
                    value={newBookForm.author_hi}
                    onChange={e => setNewBookForm({ ...newBookForm, author_hi: e.target.value })}
                    placeholder="अल्लामा अहमद जीवन"
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl font-hindi"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  {pickText('Language', 'भाषा', 'زبان (Language)')}
                </label>
                <select
                  value={newBookForm.language}
                  onChange={e => setNewBookForm({ ...newBookForm, language: e.target.value as any })}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl font-semibold"
                >
                  <option value="Arabic">{pickText('Arabic (عربی)', 'अरबी (Arabic)', 'عربی (Arabic)')}</option>
                  <option value="Urdu">{pickText('Urdu (اردو)', 'उर्दू (Urdu)', 'اردو (Urdu)')}</option>
                  <option value="English">{pickText('English (انگریزی)', 'अंग्रेज़ी (English)', 'انگریزی (English)')}</option>
                  <option value="Bilingual">{pickText('Bilingual', 'द्विभाषी', 'عربی مع اردو شرح')}</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  {pickText('Assigned Subject', 'संबद्ध विषय', 'مضمون سے وابستگی')}
                </label>
                <select
                  value={newBookForm.subject_id}
                  onChange={e => setNewBookForm({ ...newBookForm, subject_id: e.target.value })}
                  className={`w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl ${fontClass}`}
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
                  {pickText('Upload PDF Document (Max 25 MB)', 'PDF दस्तावेज़ अपलोड करें (अधिकतम २५ MB)', 'پی ڈی ایف فائل اپلوڈ (زیادہ سے زیادہ ۲۵ MB)')}
                </label>
                <input
                  type="file"
                  accept="application/pdf"
                  onChange={e => setSelectedPdfFile(e.target.files ? e.target.files[0] : null)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs"
                />
                <span className="text-[10px] text-slate-500 mt-1 block">
                  {pickText(
                    'File format must be .pdf. Files preview directly in viewer without third-party dependencies.',
                    'फ़ाइल फ़ॉर्मेट .pdf होना चाहिए। फ़ाइलें सीधे व्यूअर में खुलती हैं।',
                    'صرف پی ڈی ایف (.pdf) فائل منسلک کریں۔'
                  )}
                </span>
              </div>

              <div className="flex items-center gap-2 pt-2">
                <input
                  type="checkbox"
                  id="pub-check"
                  checked={newBookForm.is_published}
                  onChange={e => setNewBookForm({ ...newBookForm, is_published: e.target.checked })}
                  className="w-4 h-4 text-emerald-600 rounded"
                />
                <label htmlFor="pub-check" className="font-semibold text-slate-800">
                  {pickText(
                    'Publish book immediately to public catalogue',
                    'इस पुस्तक को तुरंत सार्वजनिक सूची में प्रकाशित करें',
                    'اس کتاب کو فوری طور پر طلبہ و عوام کے لیے شائع فرمائیں'
                  )}
                </label>
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowAddBookModal(false)}
                  className="px-4 py-2 rounded-xl text-slate-600 hover:bg-slate-100"
                >
                  {pickText('Cancel', 'रद्द करें', 'منسوخ')}
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-emerald-800 hover:bg-emerald-900 text-white font-bold rounded-xl shadow"
                >
                  {pickText('Save Book', 'पुस्तक सहेजें', 'کتاب شامل فرمائیں')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
