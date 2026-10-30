import React from 'react';
import { Book } from '@/types/database';
import { useLanguage } from '@/contexts/LanguageContext';
import { X, Download, ExternalLink, BookOpen } from 'lucide-react';

interface BookReaderModalProps {
  book: Book | null;
  onClose: () => void;
}

export const BookReaderModal: React.FC<BookReaderModalProps> = ({ book, onClose }) => {
  const { t } = useLanguage();

  if (!book) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-fade-in">
      <div className="bg-white w-full max-w-4xl h-[85vh] rounded-2xl shadow-2xl flex flex-col overflow-hidden border border-emerald-900/20">
        {/* Header */}
        <div className="bg-gradient-to-r from-emerald-950 via-emerald-900 to-emerald-950 text-white px-6 py-4 flex items-center justify-between shadow-md">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-amber-500/20 text-amber-300 rounded-xl">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-urdu text-xl font-bold text-amber-200">
                {book.title_ur}
              </h2>
              <p className="text-xs text-emerald-200 font-sans">
                {book.title_en} {book.author_ur ? `• ${book.author_ur}` : ''}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {book.pdf_file_path && (
              <a
                href={book.pdf_file_path}
                target="_blank"
                rel="noopener noreferrer"
                className="bg-amber-600 hover:bg-amber-700 text-white text-xs px-3 py-2 rounded-xl flex items-center gap-1.5 transition-colors shadow-sm"
              >
                <Download className="w-4 h-4" />
                <span>{t('ڈاؤن لوڈ', 'Download')}</span>
              </a>
            )}
            <button
              onClick={onClose}
              className="p-2 text-emerald-200 hover:text-white hover:bg-white/10 rounded-xl transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Reader Frame */}
        <div className="flex-1 bg-slate-100 relative">
          {book.pdf_file_path ? (
            <iframe
              src={`${book.pdf_file_path}#toolbar=0`}
              title={book.title_en}
              className="w-full h-full border-none"
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center text-slate-500">
              <BookOpen className="w-16 h-16 text-slate-300 mb-4" />
              <p className="text-base font-urdu font-medium mb-2">اس کتاب کی پی ڈی ایف فائل اپ لوڈ ہونا باقی ہے۔</p>
              <p className="text-sm">The digital PDF reader is being processed for this book.</p>
            </div>
          )}
        </div>

        {/* Footer info bar */}
        <div className="bg-slate-50 border-t border-slate-200 px-6 py-2.5 flex items-center justify-between text-xs text-slate-600">
          <span className="font-urdu">
            {book.course ? t(book.course.title_ur, book.course.title_en) : 'جامعہ حسّان بن ثابتؓ'}
          </span>
          {book.pdf_file_path && (
            <a
              href={book.pdf_file_path}
              target="_blank"
              rel="noopener noreferrer"
              className="text-emerald-700 hover:underline flex items-center gap-1"
            >
              <span>{t('نئی ونڈو میں کھولیں', 'Open in New Window')}</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          )}
        </div>
      </div>
    </div>
  );
};

