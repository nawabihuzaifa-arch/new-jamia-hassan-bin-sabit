import React, { useState } from 'react';
import { BookRequest, BookRequestStatus } from '@/types/database';
import { useLanguage } from '@/contexts/LanguageContext';
import { useAuth } from '@/contexts/AuthContext';
import { CheckCircle2, XCircle, Clock, AlertTriangle, ExternalLink, User, Calendar, BookOpen } from 'lucide-react';

interface BookRequestsApprovalPanelProps {
  requests: BookRequest[];
  onProcessRequest: (
    requestId: string,
    action: 'approved' | 'rejected',
    rejectionReason?: string
  ) => Promise<void>;
  isLoading: boolean;
}

export const BookRequestsApprovalPanel: React.FC<BookRequestsApprovalPanelProps> = ({
  requests,
  onProcessRequest,
  isLoading,
}) => {
  const { t } = useLanguage();
  const { role } = useAuth();

  const [activeTab, setActiveTab] = useState<BookRequestStatus | 'all'>('pending');
  const [rejectingRequestId, setRejectingRequestId] = useState<string | null>(null);
  const [rejectionReason, setRejectionReason] = useState('');
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);

  const filteredRequests = requests.filter(r => (activeTab === 'all' ? true : r.status === activeTab));

  const handleApprove = async (requestId: string) => {
    if (!window.confirm(t('کیا آپ اس درخواست کو منظور کر کے نصاب میں لاگو کرنا چاہتے ہیں؟', 'Confirm approving this book request?'))) {
      return;
    }
    setActionLoadingId(requestId);
    try {
      await onProcessRequest(requestId, 'approved');
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleConfirmReject = async () => {
    if (!rejectingRequestId) return;
    if (!rejectionReason.trim()) {
      alert(t('رد کرنے کی وجہ درج کرنا لازمی ہے', 'Please specify a rejection reason.'));
      return;
    }
    setActionLoadingId(rejectingRequestId);
    try {
      await onProcessRequest(rejectingRequestId, 'rejected', rejectionReason.trim());
      setRejectingRequestId(null);
      setRejectionReason('');
    } finally {
      setActionLoadingId(null);
    }
  };

  const getRequestBadge = (type: string) => {
    switch (type) {
      case 'add_book':
        return <span className="bg-emerald-100 text-emerald-800 text-[11px] font-semibold px-2.5 py-0.5 rounded-full">{t('نئی کتاب کی شمولیت', 'New Book Addition')}</span>;
      case 'update_book':
        return <span className="bg-blue-100 text-blue-800 text-[11px] font-semibold px-2.5 py-0.5 rounded-full">{t('کتاب میں ترمیم/تصحیح', 'Book Correction')}</span>;
      case 'delete_book':
        return <span className="bg-red-100 text-red-800 text-[11px] font-semibold px-2.5 py-0.5 rounded-full">{t('نصاب سے اخراج', 'Book Removal')}</span>;
      default:
        return null;
    }
  };

  const getStatusBadge = (status: BookRequestStatus) => {
    switch (status) {
      case 'pending':
        return (
          <span className="bg-amber-100 text-amber-800 text-xs font-semibold px-2.5 py-1 rounded-full flex items-center gap-1">
            <Clock className="w-3.5 h-3.5" />
            <span>{t('زیرِ غور', 'Pending Review')}</span>
          </span>
        );
      case 'approved':
        return (
          <span className="bg-emerald-100 text-emerald-800 text-xs font-semibold px-2.5 py-1 rounded-full flex items-center gap-1">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>{t('منظور شدہ', 'Approved')}</span>
          </span>
        );
      case 'rejected':
        return (
          <span className="bg-red-100 text-red-800 text-xs font-semibold px-2.5 py-1 rounded-full flex items-center gap-1">
            <XCircle className="w-3.5 h-3.5" />
            <span>{t('مسترد شدہ', 'Rejected')}</span>
          </span>
        );
    }
  };

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-emerald-100 overflow-hidden">
      {/* Panel Header */}
      <div className="p-6 bg-gradient-to-r from-emerald-950 to-emerald-900 text-white flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="font-urdu text-2xl font-bold text-amber-200">
            {t('اساتذہ کی کتاب / نصاب منظوری پینل', 'Teacher Book Requests Approval Panel')}
          </h2>
          <p className="text-xs text-emerald-200">
            {t(
              'اختیار: صدر محترم یا ناظم تعلیمات کی طرف سے یکساں منظوری یا رد کرنے کا اختیار',
              'Authority: Dual approval authority by President or Nazim-e-Taleemaat'
            )}
          </p>
        </div>

        {/* Tab Filters */}
        <div className="flex items-center gap-1 bg-emerald-900/60 p-1 rounded-xl border border-emerald-700/50">
          {(['pending', 'approved', 'rejected', 'all'] as const).map(tab => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                activeTab === tab
                  ? 'bg-amber-500 text-white shadow-sm'
                  : 'text-emerald-200 hover:text-white hover:bg-white/10'
              }`}
            >
              {tab === 'pending' && t('زیرِ التواء', 'Pending')}
              {tab === 'approved' && t('منظور شدہ', 'Approved')}
              {tab === 'rejected' && t('مسترد شدہ', 'Rejected')}
              {tab === 'all' && t('تمام درخواستیں', 'All Requests')}
              {tab === 'pending' && requests.filter(r => r.status === 'pending').length > 0 && (
                <span className="ml-1.5 px-1.5 py-0.2 bg-red-500 text-white text-[10px] rounded-full font-sans">
                  {requests.filter(r => r.status === 'pending').length}
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Requests Table / Cards */}
      <div className="p-6">
        {isLoading ? (
          <div className="py-12 text-center text-slate-500">
            <Clock className="w-8 h-8 animate-spin mx-auto text-emerald-700 mb-2" />
            <p className="text-sm font-urdu">درخواستیں لوڈ کی جا رہی ہیں...</p>
          </div>
        ) : filteredRequests.length === 0 ? (
          <div className="py-12 text-center text-slate-400">
            <BookOpen className="w-12 h-12 mx-auto text-slate-300 mb-2 opacity-60" />
            <p className="text-sm font-urdu font-medium">اس زمرے میں کوئی درخواست موجود نہیں ہے۔</p>
            <p className="text-xs text-slate-400">No book requests found in this view.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredRequests.map(req => (
              <div
                key={req.id}
                className="border border-slate-200 hover:border-emerald-300 rounded-xl p-5 bg-slate-50/50 hover:bg-white transition-all shadow-sm"
              >
                <div className="flex flex-col md:flex-row md:items-start justify-between gap-3 mb-3">
                  <div>
                    <div className="flex items-center gap-2 mb-1.5">
                      {getRequestBadge(req.request_type)}
                      <span className="text-xs text-slate-400 flex items-center gap-1">
                        <Calendar className="w-3 h-3" />
                        {new Date(req.created_at).toLocaleDateString()}
                      </span>
                    </div>
                    <h3 className="font-urdu text-lg font-bold text-emerald-950 mb-0.5">
                      {req.title_ur}
                    </h3>
                    <p className="text-xs font-semibold text-slate-700 font-sans">
                      {req.title_en} {req.author_ur ? `• ${req.author_ur}` : ''}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 self-start">
                    {getStatusBadge(req.status)}
                  </div>
                </div>

                {/* Details grid */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs text-slate-600 bg-white p-3 rounded-lg border border-slate-100 mb-3">
                  <div className="flex items-center gap-1.5">
                    <User className="w-3.5 h-3.5 text-emerald-700 flex-shrink-0" />
                    <span>
                      {t('درخواست گزار مدرس:', 'Teacher:')}{' '}
                      <strong className="text-slate-800">
                        {req.teacher?.profile.full_name_ur || 'استاذ (کیمپس)'}
                      </strong>
                    </span>
                  </div>
                  <div>
                    <span>
                      {t('شعبہ / کورس:', 'Course:')}{' '}
                      <strong className="text-slate-800">
                        {req.course ? t(req.course.title_ur, req.course.title_en) : 'کورس'}
                      </strong>
                    </span>
                  </div>
                  {req.proposed_pdf_file_path && (
                    <a
                      href={req.proposed_pdf_file_path}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-emerald-700 hover:underline flex items-center gap-1 font-semibold"
                    >
                      <span>{t('تجویز کردہ پی ڈی ایف دیکھیں', 'Preview Proposed PDF')}</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>

                {/* Reason */}
                <div className="text-xs bg-amber-50/70 p-3 rounded-lg border border-amber-200/50 mb-4">
                  <span className="font-bold text-amber-950 font-urdu block mb-0.5">
                    تعلیمی جواز / استدلال (Justification):
                  </span>
                  <p className="text-slate-700">{req.request_reason}</p>
                </div>

                {/* Rejection notice if rejected */}
                {req.status === 'rejected' && req.rejection_reason && (
                  <div className="text-xs bg-red-50 p-2.5 rounded-lg border border-red-200 text-red-800 mb-4 flex items-start gap-2">
                    <AlertTriangle className="w-4 h-4 text-red-600 flex-shrink-0 mt-0.5" />
                    <div>
                      <strong className="font-urdu block">رد کرنے کی وجہ:</strong>
                      <span>{req.rejection_reason}</span>
                    </div>
                  </div>
                )}

                {/* Reviewer signature if completed */}
                {req.status !== 'pending' && req.reviewed_at && (
                  <div className="text-[11px] text-slate-400 flex items-center justify-between pt-2 border-t border-slate-100">
                    <span>
                      {t('برائے جائزہ و کارروائی:', 'Reviewed on:')}{' '}
                      {new Date(req.reviewed_at).toLocaleString()}
                    </span>
                    <span className="font-urdu text-emerald-800 font-semibold">
                      جامعہ حسّان بن ثابتؓ - منظور شدہ نظامت
                    </span>
                  </div>
                )}

                {/* Action buttons (only if pending) */}
                {req.status === 'pending' && (
                  <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2.5">
                    <button
                      onClick={() => setRejectingRequestId(req.id)}
                      disabled={actionLoadingId === req.id}
                      className="px-3.5 py-1.5 border border-red-200 hover:bg-red-50 text-red-700 text-xs font-semibold rounded-xl flex items-center gap-1.5 transition-colors"
                    >
                      <XCircle className="w-4 h-4" />
                      <span>{t('مسترد کریں', 'Reject')}</span>
                    </button>

                    <button
                      onClick={() => handleApprove(req.id)}
                      disabled={actionLoadingId === req.id}
                      className="bg-emerald-800 hover:bg-emerald-900 disabled:opacity-50 text-white text-xs font-semibold px-4 py-1.5 rounded-xl flex items-center gap-1.5 transition-colors shadow-sm"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>
                        {actionLoadingId === req.id
                          ? t('لاگو ہو رہا ہے...', 'Applying...')
                          : t('منظور کریں اور نصاب میں شامل کریں', 'Approve & Apply to Repository')}
                      </span>
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Rejection Reason Modal */}
      {rejectingRequestId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
          <div className="bg-white w-full max-w-md rounded-2xl shadow-xl p-6 border border-red-100">
            <h3 className="font-urdu text-lg font-bold text-red-950 mb-1">
              درخواست مسترد کرنے کی وجہ
            </h3>
            <p className="text-xs text-slate-500 mb-3">
              مدرس کو اس فیصلے کی باضابطہ اطلاع فراہم کرنے کے لیے وجہ درج فرمائیں۔
            </p>

            <textarea
              rows={3}
              value={rejectionReason}
              onChange={e => setRejectionReason(e.target.value)}
              placeholder="مثال: موجودہ نصاب اس جماعت کے معیار کے مطابق مکمل ہے..."
              className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-urdu focus:bg-white focus:outline-none focus:ring-2 focus:ring-red-600 mb-4"
              required
            />

            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setRejectingRequestId(null);
                  setRejectionReason('');
                }}
                className="px-3.5 py-1.5 text-xs text-slate-600 hover:bg-slate-100 rounded-xl"
              >
                {t('منسوخ', 'Cancel')}
              </button>
              <button
                type="button"
                onClick={handleConfirmReject}
                disabled={!rejectionReason.trim()}
                className="bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white text-xs font-semibold px-4 py-2 rounded-xl transition-colors shadow-sm"
              >
                {t('رد کی تصدیق کریں', 'Confirm Rejection')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

