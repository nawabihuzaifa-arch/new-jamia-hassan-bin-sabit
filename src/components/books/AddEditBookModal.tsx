import React, { useState, useEffect } from 'react';
import { Book, Course } from '@/types/database';
import { useLanguage } from '@/contexts/LanguageContext';
import { useAuth } from '@/contexts/AuthContext';
import { X, Upload, BookPlus, Save, AlertCircle } from 'lucide-react';

interface AddEditBookModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (bookData: Partial<Book>, pdfFile?: File, coverFile?: File) => Promise<void>;
  courses: Course[];
  initialBook?: Book | null;
}

export const AddEditBookModal: React.FC<AddEditBookModalProps> = ({
  isOpen,
  onClose,
  onSave,
  courses,
  initialBook,
}) => {
  const { t } = useLanguage();
  const { user } = useAuth();

  const [titleUr, setTitleUr] = useState('');
  const [titleEn, setTitleEn] = useState('');
  const [authorUr, setAuthorUr] = useState('');
  const [authorEn, setAuthorEn] = useState('');
  const [publisher, setPublisher] = useState('');
  const [courseId, setCourseId] = useState('');
  const [descriptionUr, setDescriptionUr] = useState('');
  const [descriptionEn, setDescriptionEn] = useState('');
  const [pdfUrl, setPdfUrl] = useState('');
  const [coverUrl, setCoverUrl] = useState('');

  const [pdfFile, setPdfFile] = useState<File | undefined>();
  const [coverFile, setCoverFile] = useState<File | undefined>();

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (initialBook) {
      setTitleUr(initialBook.title_ur);
      setTitleEn(initialBook.title_en);
      setAuthorUr(initialBook.author_ur || '');
      setAuthorEn(initialBook.author_en || '');
      setPublisher(initialBook.publisher || '');
      setCourseId(initialBook.course_id || '');
      setDescriptionUr(initialBook.description_ur || '');
      setDescriptionEn(initialBook.description_en || '');
      setPdfUrl(initialBook.pdf_file_path || '');
      setCoverUrl(initialBook.cover_image_path || '');
    } else {
      setTitleUr('');
      setTitleEn('');
      setAuthorUr('');
      setAuthorEn('');
      setPublisher('');
      setCourseId(courses[0]?.id || '');
      setDescriptionUr('');
      setDescriptionEn('');
      setPdfUrl('');
      setCoverUrl('');
      setPdfFile(undefined);
      setCoverFile(undefined);
    }
    setErrorMsg('');
  }, [initialBook, courses, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!titleUr.trim() || !titleEn.trim()) {
      setErrorMsg(t('عنوان اردو اور انگریزی دونوں میں درج کریں', 'Please enter title in both Urdu and English.'));
      return;
    }

    if (!pdfUrl.trim() && !pdfFile) {
      setErrorMsg(t('کتاب کی پی ڈی ایف کا لنک یا فائل درج کریں', 'Please provide PDF link or upload a file.'));
      return;
    }

    setIsSubmitting(true);
    try {
      await onSave(
        {
          title_ur: titleUr.trim(),
          title_en: titleEn.trim(),
          author_ur: authorUr.trim(),
          author_en: authorEn.trim(),
          publisher: publisher.trim(),
          course_id: courseId || undefined,
          description_ur: descriptionUr.trim(),
          description_en: descriptionEn.trim(),
          pdf_file_path: pdfUrl.trim(),
          cover_image_path: coverUrl.trim(),
          uploaded_by: user?.id || 'admin',
          is_published: true,
        },
        pdfFile,
        coverFile
      );
      onClose();
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to save book');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-fade-in">
      <div className="bg-white w-full max-w-2xl max-h-[90vh] rounded-2xl shadow-2xl flex flex-col overflow-hidden border border-emerald-900/20">
        {/* Header */}
        <div className="bg-gradient-to-r from-emerald-950 via-emerald-900 to-emerald-950 text-white px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-amber-500/20 text-amber-300 rounded-xl">
              <BookPlus className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-urdu text-xl font-bold text-amber-200">
                {initialBook ? t('کتاب کی تفصیلات میں ترمیم', 'Edit Book Details') : t('نئی کتاب کا اندراج (ڈائریکٹ)', 'Add New Book to Repository')}
              </h2>
              <p className="text-xs text-emerald-200">
                {t('نظامتِ کتب و نصاب - جامعہ حسّان بن ثابتؓ', 'Books & Syllabus Directorate - JAMIYA HASSAN BIN SABIT')}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-emerald-200 hover:text-white hover:bg-white/10 rounded-xl transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-4 flex-1">
          {errorMsg && (
            <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-xs rounded-xl flex items-center gap-2">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Titles */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1 font-urdu">
                کتاب کا عنوان (اردو) *
              </label>
              <input
                type="text"
                dir="rtl"
                value={titleUr}
                onChange={e => setTitleUr(e.target.value)}
                placeholder="مثال: نورانی قاعدہ مع تجوید"
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-urdu focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600 transition-all"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Book Title (English) *
              </label>
              <input
                type="text"
                dir="ltr"
                value={titleEn}
                onChange={e => setTitleEn(e.target.value)}
                placeholder="e.g., Noorani Qaida with Tajweed"
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600 transition-all"
                required
              />
            </div>
          </div>

          {/* Authors */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1 font-urdu">
                مصنف / مؤلف (اردو)
              </label>
              <input
                type="text"
                dir="rtl"
                value={authorUr}
                onChange={e => setAuthorUr(e.target.value)}
                placeholder="مثال: مولانا نور محمد حقانیؒ"
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-urdu focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600 transition-all"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Author Name (English)
              </label>
              <input
                type="text"
                dir="ltr"
                value={authorEn}
                onChange={e => setAuthorEn(e.target.value)}
                placeholder="e.g., Noor Muhammad Haqqani"
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600 transition-all"
              />
            </div>
          </div>

          {/* Publisher & Course */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {t('ناشر / ادارہ اشاعت', 'Publisher / Maktaba')}
              </label>
              <input
                type="text"
                value={publisher}
                onChange={e => setPublisher(e.target.value)}
                placeholder={t('مکتبہ حقانیہ', 'Haqqani Press')}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600 transition-all"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {t('متعلقہ تعلیمی شعبہ / کورس *', 'Assigned Academic Course *')}
              </label>
              <select
                value={courseId}
                onChange={e => setCourseId(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600 transition-all"
                required
              >
                <option value="">{t('-- کورس منتخب کریں --', '-- Select Course --')}</option>
                {courses.map(c => (
                  <option key={c.id} value={c.id}>
                    {t(c.title_ur, c.title_en)}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* PDF Link or Upload */}
          <div className="p-4 bg-emerald-50/60 border border-emerald-100 rounded-xl space-y-3">
            <label className="block text-xs font-bold text-emerald-950">
              {t('پی ڈی ایف فائل (لنک یا فائل اپ لوڈ)', 'PDF Book Document (Link or File)')} *
            </label>
            <input
              type="url"
              dir="ltr"
              value={pdfUrl}
              onChange={e => setPdfUrl(e.target.value)}
              placeholder="https://archive.org/download/.../book.pdf"
              className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-emerald-600"
            />
            <div className="flex items-center gap-2">
              <span className="text-xs text-slate-400">{t('یا فائل منتخب کریں:', 'Or upload local PDF:')}</span>
              <input
                type="file"
                accept="application/pdf"
                onChange={e => setPdfFile(e.target.files?.[0])}
                className="text-xs text-slate-600 file:mr-2 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-emerald-800 file:text-white hover:file:bg-emerald-900"
              />
            </div>
          </div>

          {/* Cover Image */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              {t('سرورق کی تصویر (اختیاری لنک یا فائل)', 'Book Cover Image (Optional)')}
            </label>
            <input
              type="url"
              dir="ltr"
              value={coverUrl}
              onChange={e => setCoverUrl(e.target.value)}
              placeholder="https://example.com/cover.jpg"
              className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs mb-2 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600"
            />
            <input
              type="file"
              accept="image/*"
              onChange={e => setCoverFile(e.target.files?.[0])}
              className="text-xs text-slate-600 file:mr-2 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-amber-600 file:text-white hover:file:bg-amber-700"
            />
          </div>

          {/* Descriptions */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1 font-urdu">
                کتاب کا مختصر تعارف (اردو)
              </label>
              <textarea
                dir="rtl"
                rows={2}
                value={descriptionUr}
                onChange={e => setDescriptionUr(e.target.value)}
                placeholder="کتاب کے مندرجات کا مختصر خلاصہ..."
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-urdu focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Book Summary (English)
              </label>
              <textarea
                dir="ltr"
                rows={2}
                value={descriptionEn}
                onChange={e => setDescriptionEn(e.target.value)}
                placeholder="Brief summary of book contents..."
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>
          </div>

          {/* Footer buttons */}
          <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded-xl transition-colors"
            >
              {t('منسوخ کریں', 'Cancel')}
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="bg-emerald-800 hover:bg-emerald-900 disabled:opacity-50 text-white text-xs font-semibold px-5 py-2.5 rounded-xl flex items-center gap-2 transition-colors shadow-md"
            >
              <Save className="w-4 h-4" />
              <span>{isSubmitting ? t('محفوظ ہو رہا ہے...', 'Saving...') : t('کتاب محفوظ کریں', 'Save Book')}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

