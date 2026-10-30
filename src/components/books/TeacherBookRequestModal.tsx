import React, { useState } from 'react';
import { Book, Course, BookRequest, BookRequestType } from '@/types/database';
import { useLanguage } from '@/contexts/LanguageContext';
import { useAuth } from '@/contexts/AuthContext';
import { X, Send, AlertCircle, FileCheck2, Info } from 'lucide-react';

interface TeacherBookRequestModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (requestData: Partial<BookRequest>, pdfFile?: File, coverFile?: File) => Promise<void>;
  courses: Course[];
  existingBooks: Book[];
  preSelectedBook?: Book | null;
}

export const TeacherBookRequestModal: React.FC<TeacherBookRequestModalProps> = ({
  isOpen,
  onClose,
  onSubmit,
  courses,
  existingBooks,
  preSelectedBook,
}) => {
  const { t } = useLanguage();
  const { user } = useAuth();

  const [requestType, setRequestType] = useState<BookRequestType>(
    preSelectedBook ? 'update_book' : 'add_book'
  );
  const [targetBookId, setTargetBookId] = useState(preSelectedBook?.id || '');
  const [courseId, setCourseId] = useState(preSelectedBook?.course_id || courses[0]?.id || '');
  const [classId, setClassId] = useState('class-assigned-1');

  const [titleUr, setTitleUr] = useState(preSelectedBook?.title_ur || '');
  const [titleEn, setTitleEn] = useState(preSelectedBook?.title_en || '');
  const [authorUr, setAuthorUr] = useState(preSelectedBook?.author_ur || '');
  const [authorEn, setAuthorEn] = useState(preSelectedBook?.author_en || '');
  const [publisher, setPublisher] = useState(preSelectedBook?.publisher || '');
  const [requestReason, setRequestReason] = useState('');
  const [pdfUrl, setPdfUrl] = useState(preSelectedBook?.pdf_file_path || '');
  const [coverUrl, setCoverUrl] = useState(preSelectedBook?.cover_image_path || '');

  const [pdfFile, setPdfFile] = useState<File | undefined>();
  const [coverFile, setCoverFile] = useState<File | undefined>();

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!requestReason.trim()) {
      setErrorMsg(t('درخواست کی تعلیمی وجہ / جواز درج کرنا لازمی ہے', 'Academic reason/justification is required.'));
      return;
    }

    if (requestType !== 'delete_book' && (!titleUr.trim() || !titleEn.trim())) {
      setErrorMsg(t('کتاب کا عنوان اردو اور انگریزی دونوں میں درج کریں', 'Please provide book title in both Urdu and English.'));
      return;
    }

    setIsSubmitting(true);
    try {
      await onSubmit(
        {
          request_type: requestType,
          target_book_id: targetBookId || undefined,
          requesting_teacher_id: user?.id || 't-campus-1',
          class_id: classId,
          course_id: courseId,
          title_ur: titleUr.trim() || (preSelectedBook?.title_ur ?? ''),
          title_en: titleEn.trim() || (preSelectedBook?.title_en ?? ''),
          author_ur: authorUr.trim(),
          author_en: authorEn.trim(),
          publisher: publisher.trim(),
          proposed_pdf_file_path: pdfUrl.trim(),
          proposed_cover_image_path: coverUrl.trim(),
          request_reason: requestReason.trim(),
        },
        pdfFile,
        coverFile
      );
      onClose();
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to submit request');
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
              <FileCheck2 className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-urdu text-xl font-bold text-amber-200">
                {t('کتاب / نصاب کی تبدیلی یا شمولیت کی درخواست', 'Teacher Book Request for Assigned Class')}
              </h2>
              <p className="text-xs text-emerald-200">
                {t('یہ درخواست صدر محترم یا ناظم تعلیمات کی منظوری کے بعد شامل ہوگی', 'Requires review & approval from President or Nazim-e-Taleemaat')}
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

        {/* Notice Info Box */}
        <div className="px-6 py-3 bg-amber-50 border-b border-amber-200/60 flex items-start gap-2.5 text-xs text-amber-900">
          <Info className="w-4 h-4 text-amber-700 flex-shrink-0 mt-0.5" />
          <p>
            {t(
              'مدرسین صرف اپنی متعلقہ جماعت کے لیے کتاب کے اندراج، تصحیح یا اخراج کی درخواست جمع کرا سکتے ہیں۔ منظوری کے بعد ہی کتاب نصاب میں شامل ہوگی۔',
              'Teachers can submit requests strictly for their assigned class sections. Changes take effect upon authorization by the President or Nazim-e-Taleemaat.'
            )}
          </p>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-4 flex-1">
          {errorMsg && (
            <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-xs rounded-xl flex items-center gap-2">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Request Type Selector */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              {t('درخواست کی نوعیت *', 'Request Action Type *')}
            </label>
            <div className="grid grid-cols-3 gap-2">
              {[
                { id: 'add_book', ur: 'نئی کتاب کی شمولیت', en: 'New Book Addition' },
                { id: 'update_book', ur: 'کتاب میں تصحیح/ترمیم', en: 'Book Correction/Update' },
                { id: 'delete_book', ur: 'کتاب کا نصاب سے اخراج', en: 'Book Removal/Deletion' },
              ].map(opt => (
                <button
                  type="button"
                  key={opt.id}
                  onClick={() => setRequestType(opt.id as BookRequestType)}
                  className={`p-2.5 rounded-xl text-xs font-semibold border transition-all text-center ${
                    requestType === opt.id
                      ? 'bg-emerald-800 text-white border-emerald-800 shadow-sm'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  <span className="block font-urdu">{opt.ur}</span>
                  <span className="text-[10px] opacity-75">{opt.en}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Target Book if Update/Delete */}
          {requestType !== 'add_book' && (
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1 font-urdu">
                مطلوبہ کتاب منتخب کریں *
              </label>
              <select
                value={targetBookId}
                onChange={e => {
                  const bId = e.target.value;
                  setTargetBookId(bId);
                  const b = existingBooks.find(item => item.id === bId);
                  if (b) {
                    setTitleUr(b.title_ur);
                    setTitleEn(b.title_en);
                    setAuthorUr(b.author_ur || '');
                    setAuthorEn(b.author_en || '');
                    setCourseId(b.course_id || courses[0]?.id || '');
                    setPdfUrl(b.pdf_file_path || '');
                  }
                }}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-urdu focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600"
                required
              >
                <option value="">-- کتاب منتخب کریں --</option>
                {existingBooks.map(b => (
                  <option key={b.id} value={b.id}>
                    {b.title_ur} ({b.title_en})
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Assigned Class & Course */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {t('متعلقہ کورس *', 'Target Course *')}
              </label>
              <select
                value={courseId}
                onChange={e => setCourseId(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600"
                required
              >
                {courses.map(c => (
                  <option key={c.id} value={c.id}>
                    {t(c.title_ur, c.title_en)}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1 font-urdu">
                آپ کی تفویض کردہ جماعت (Assigned Class)
              </label>
              <input
                type="text"
                value={t('شعبہ اول - کلاس اے (کیمپس)', 'Section 1 - Class A (Campus)')}
                readOnly
                className="w-full px-3.5 py-2.5 bg-slate-100 border border-slate-200 rounded-xl text-sm text-slate-600 font-urdu cursor-not-allowed"
              />
            </div>
          </div>

          {/* Title Inputs (for Add / Update) */}
          {requestType !== 'delete_book' && (
            <>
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
                    placeholder="تجویز کردہ کتاب کا نام"
                    className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-urdu focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600"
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
                    placeholder="Proposed Book Title"
                    className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1 font-urdu">
                    مصنف کا نام
                  </label>
                  <input
                    type="text"
                    value={authorUr}
                    onChange={e => setAuthorUr(e.target.value)}
                    placeholder="مصنف"
                    className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-urdu focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Publisher / Maktaba
                  </label>
                  <input
                    type="text"
                    value={publisher}
                    onChange={e => setPublisher(e.target.value)}
                    placeholder="Publisher Name"
                    className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  />
                </div>
              </div>

              {/* Proposed PDF link */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {t('تجویز کردہ پی ڈی ایف (لنک یا فائل)', 'Proposed PDF File (Link or File)')}
                </label>
                <input
                  type="url"
                  dir="ltr"
                  value={pdfUrl}
                  onChange={e => setPdfUrl(e.target.value)}
                  placeholder="https://..."
                  className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs mb-1.5 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
                <input
                  type="file"
                  accept="application/pdf"
                  onChange={e => setPdfFile(e.target.files?.[0])}
                  className="text-xs text-slate-600 file:mr-2 file:py-1 file:px-2.5 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-emerald-800 file:text-white"
                />
              </div>
            </>
          )}

          {/* Academic Reason / Justification */}
          <div>
            <label className="block text-xs font-bold text-emerald-950 mb-1 font-urdu">
              درخواست کی تعلیمی وجہ / جواز (Reason for Request) *
            </label>
            <textarea
              rows={3}
              value={requestReason}
              onChange={e => setRequestReason(e.target.value)}
              placeholder={t(
                'وضاحت کریں کہ اس جماعت کے طلبہ کے لیے یہ کتاب کیوں ضروری یا تبدیل شدہ ہے...',
                'Explain why this book change or addition is beneficial for your enrolled students...'
              )}
              className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600"
              required
            />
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
              <Send className="w-4 h-4" />
              <span>{isSubmitting ? t('ارسال ہو رہا ہے...', 'Submitting...') : t('درخواست برائے منظوری جمع کریں', 'Submit for Approval')}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

