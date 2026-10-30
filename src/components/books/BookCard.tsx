import React from 'react';
import { Book } from '@/types/database';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { BookOpen, Download, Edit3, Trash2, FileCheck2, User, Building } from 'lucide-react';

interface BookCardProps {
  book: Book;
  onRead: (book: Book) => void;
  onEdit?: (book: Book) => void;
  onDelete?: (book: Book) => void;
  onRequestCorrection?: (book: Book) => void;
}

export const BookCard: React.FC<BookCardProps> = ({
  book,
  onRead,
  onEdit,
  onDelete,
  onRequestCorrection,
}) => {
  const { role } = useAuth();
  const { t } = useLanguage();

  const isAuthority = role === 'president' || role === 'nazim_taleemaat';
  const isTeacher = role === 'campus_teacher' || role === 'online_teacher' || role === 'alima_teacher';

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-emerald-100 hover:shadow-md transition-all duration-300 flex flex-col overflow-hidden group">
      {/* Cover / Header */}
      <div className="relative h-48 bg-gradient-to-br from-emerald-950 via-emerald-900 to-emerald-800 flex items-center justify-center p-4 overflow-hidden">
        {book.cover_image_path ? (
          <img
            src={book.cover_image_path}
            alt={book.title_en}
            className="w-full h-full object-cover opacity-80 group-hover:scale-105 transition-transform duration-500"
          />
        ) : (
          <div className="text-center text-amber-200">
            <BookOpen className="w-16 h-16 mx-auto mb-2 opacity-60" />
            <span className="font-arabic text-lg block">کتاب و نصاب</span>
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />
        
        {/* Course Badge */}
        {book.course && (
          <span className="absolute top-3 right-3 bg-amber-500/90 text-white text-xs font-semibold px-2.5 py-1 rounded-full shadow-sm backdrop-blur-sm">
            {t(book.course.title_ur, book.course.title_en)}
          </span>
        )}
      </div>

      {/* Content */}
      <div className="p-5 flex-1 flex flex-col justify-between">
        <div>
          <h3 className="font-urdu text-xl font-bold text-emerald-950 line-clamp-1 mb-1">
            {book.title_ur}
          </h3>
          <p className="text-sm font-semibold text-slate-700 line-clamp-1 mb-3">
            {book.title_en}
          </p>

          <div className="space-y-1.5 text-xs text-slate-600 mb-4">
            {(book.author_ur || book.author_en) && (
              <div className="flex items-center gap-1.5">
                <User className="w-3.5 h-3.5 text-emerald-700 flex-shrink-0" />
                <span className="font-urdu">{book.author_ur}</span>
                {book.author_en && <span className="text-slate-400">({book.author_en})</span>}
              </div>
            )}
            {book.publisher && (
              <div className="flex items-center gap-1.5">
                <Building className="w-3.5 h-3.5 text-amber-600 flex-shrink-0" />
                <span>{book.publisher}</span>
              </div>
            )}
          </div>

          {(book.description_ur || book.description_en) && (
            <p className="text-xs text-slate-500 line-clamp-2 mb-4 bg-slate-50 p-2 rounded-lg">
              {t(book.description_ur || '', book.description_en || '')}
            </p>
          )}
        </div>

        {/* Action Buttons */}
        <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
          <button
            onClick={() => onRead(book)}
            className="flex-1 bg-emerald-800 hover:bg-emerald-900 text-white text-xs font-medium py-2 px-3 rounded-xl flex items-center justify-center gap-1.5 transition-colors shadow-sm"
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>{t('مطالعہ کریں', 'Read Book')}</span>
          </button>

          {book.pdf_file_path && (
            <a
              href={book.pdf_file_path}
              target="_blank"
              rel="noopener noreferrer"
              className="p-2 text-slate-600 hover:text-emerald-700 hover:bg-emerald-50 rounded-xl transition-colors"
              title={t('ڈاؤن لوڈ کریں', 'Download PDF')}
            >
              <Download className="w-4 h-4" />
            </a>
          )}

          {/* Teacher Request Correction */}
          {isTeacher && onRequestCorrection && (
            <button
              onClick={() => onRequestCorrection(book)}
              className="p-2 text-amber-600 hover:text-amber-800 hover:bg-amber-50 rounded-xl transition-colors"
              title={t('تصحیح یا تبدیلی کی درخواست', 'Request Correction')}
            >
              <FileCheck2 className="w-4 h-4" />
            </button>
          )}

          {/* Authority Direct Edit/Delete */}
          {isAuthority && onEdit && (
            <button
              onClick={() => onEdit(book)}
              className="p-2 text-blue-600 hover:text-blue-800 hover:bg-blue-50 rounded-xl transition-colors"
              title={t('ترمیم کریں', 'Edit Book')}
            >
              <Edit3 className="w-4 h-4" />
            </button>
          )}

          {isAuthority && onDelete && (
            <button
              onClick={() => onDelete(book)}
              className="p-2 text-red-500 hover:text-red-700 hover:bg-red-50 rounded-xl transition-colors"
              title={t('حذف کریں', 'Delete Book')}
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

