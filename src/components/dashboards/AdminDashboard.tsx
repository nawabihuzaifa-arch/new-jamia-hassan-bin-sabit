import React, { useState, useEffect } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { useAuth } from '../../context/AuthContext';
import { supabaseDataService } from '../../services/supabaseDataService';
import { AdmissionApplication } from '../../types';
import { 
  Building, 
  Users, 
  CreditCard, 
  CheckCircle, 
  XCircle, 
  Search, 
  GraduationCap,
  Clock,
  AlertCircle
} from 'lucide-react';

export const AdminDashboard: React.FC = () => {
  const { direction, fontClass, pickText, formatText } = useLanguage();
  const { profile } = useAuth();
  const [admissions, setAdmissions] = useState<AdmissionApplication[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [readError, setReadError] = useState<string | null>(null);
  const [readLoading, setReadLoading] = useState(false);

  const loadAdmissions = async () => {
    setReadLoading(true);
    setReadError(null);
    try {
      const data = await supabaseDataService.getAdmissions({ throwOnError: true });
      setAdmissions(data);
    } catch (err: any) {
      setReadError(err?.message || 'Admissions load failed.');
    } finally {
      setReadLoading(false);
    }
  };

  useEffect(() => {
    loadAdmissions();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleDecision = async (id: string, status: 'accepted' | 'rejected') => {
    const res = await supabaseDataService.reviewAdmission(id, status, 'Decision recorded by Administrative Office', profile?.full_name, profile?.role);
    if (res.success) {
      setAdmissions(prev => prev.map(a => a.id === id ? { ...a, status } : a));
      setStatusMsg(
        pickText(
          `Application ${id} status set to ${status}.`,
          `आवेदन ${id} की स्थिति ${status} पर सेट की गई।`,
          `درخواست ${id} کی حیثیت ${status} مقرر کر دی گئی۔`
        )
      );
    } else {
      setStatusMsg(
        res.error ||
          pickText(
            'Only the President is authorized to finalize admission acceptance or rejection.',
            'प्रवेश स्वीकृति या अस्वीकृति को अंतिम रूप देने का अधिकार केवल अध्यक्ष को है।',
            'داخلے کی حتمی منظوری یا مسترد کرنے کا اختیار صرف صدرِ محترم کو حاصل ہے۔'
          )
      );
    }
    setTimeout(() => setStatusMsg(null), 4000);
  };

  const filtered = admissions.filter(a => 
    a.applicant_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    a.father_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    a.email.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div dir={direction} className={`space-y-8 animate-in fade-in duration-300 ${fontClass}`}>
      {/* Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-emerald-950 text-white p-6 sm:p-8 rounded-3xl shadow-xl border-b-4 border-emerald-500 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <span className={`text-xs font-bold text-emerald-400 ${fontClass}`}>
            {pickText(
              'Administrative & Office Records Division',
              'प्रशासन एवं कार्यालय अभिलेख विभाग',
              'شعبہ نظم و نسق و دفتری ریکارڈز'
            )}
          </span>
          <h2 className={`text-2xl sm:text-3xl font-bold ${fontClass} text-white mt-1`}>
            {pickText(
              'Madrasa Administrative Office',
              'मदरसा प्रशासनिक कार्यालय',
              'دفترِ انتظامیہ (Administration Portal)'
            )}
          </h2>
          <p className="text-xs sm:text-sm text-slate-300">
            {profile?.full_name} | {profile?.email}
          </p>
        </div>

        <div className="bg-slate-800/80 px-4 py-2 rounded-xl text-xs font-mono font-bold border border-slate-700">
          {pickText('ADMIN CLEARANCE: OPERATIONAL', 'प्रशासनिक अनुमति: सक्रिय', 'انتظامی کلیئرنس: فعال')}
        </div>
      </div>

      {readError && (
        <div className={`p-3.5 bg-amber-50 text-amber-950 rounded-xl border border-amber-300 text-xs flex flex-wrap items-center justify-between gap-2 ${fontClass}`} role="alert">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
            <div>
              <div className="font-bold">{pickText('Admissions could not be loaded', 'प्रवेश सूची लोड नहीं हो सकी', 'داخلہ درخواستیں لوڈ نہیں ہو سکیں')}</div>
              <div className="text-[11px] opacity-80 break-words">{readError}</div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => loadAdmissions()}
            disabled={readLoading}
            className="px-3 py-1.5 rounded-lg bg-amber-600 text-white font-bold text-xs hover:bg-amber-700 disabled:opacity-60"
          >
            {readLoading ? pickText('Retrying...', 'पुनः प्रयास...', 'دوبارہ کوشش...') : pickText('Retry', 'पुनः प्रयास करें', 'دوبارہ کوشش کریں')}
          </button>
        </div>
      )}

      {statusMsg && (
        <div className="p-3 bg-emerald-50 text-emerald-900 rounded-xl border border-emerald-200 text-xs flex items-center gap-2">
          <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{statusMsg}</span>
        </div>
      )}

      {/* Admissions Management Card */}
      <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 border-b border-slate-100 pb-4">
          <div>
            <h3 className={`font-bold text-slate-900 text-base ${fontClass} flex items-center gap-2`}>
              <GraduationCap className="w-5 h-5 text-emerald-700" />
              <span>{pickText('Admission Queue & Verification', 'प्रवेश सूची व सत्यापन', 'داخلہ درخواستوں کی جانچ پڑتال')}</span>
            </h3>
            <p className={`text-xs text-slate-500 ${fontClass}`}>
              {pickText(
                'Verify applicant documents and record acceptance status.',
                'आवेदक के दस्तावेज़ सत्यापित करें और प्रवेश स्थिति दर्ज करें।',
                'امیدواروں کے کوائف کی تصدیق اور داخلہ فیصلہ'
              )}
            </p>
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute start-3 top-2.5" />
            <input
              type="text"
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              placeholder={pickText('Search applicants...', 'आवेदक खोजें...', 'امیدوار تلاش کریں...')}
              className="w-full ps-8 pe-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-emerald-600"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-start text-xs sm:text-sm border-collapse">
            <thead>
              <tr className="bg-slate-100 border-b border-slate-200 text-slate-700 font-bold">
                <th className="p-3">{pickText('Applicant Name', 'आवेदक का नाम', 'امیدوار کا نام')}</th>
                <th className="p-3">{pickText('Father & Contact', 'पिता व संपर्क', 'ولدیت و رابطہ')}</th>
                <th className="p-3">{pickText('Desired Course', 'इच्छित पाठ्यक्रम', 'مطلوبہ کورس')}</th>
                <th className="p-3">{pickText('Status', 'स्थिति', 'حالت')}</th>
                <th className="p-3 text-center">{pickText('Decision', 'प्रशासनिक निर्णय', 'انتظامی فیصلہ')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map(adm => (
                <tr key={adm.id} className="hover:bg-slate-50">
                  <td className="p-3">
                    <div className={`font-bold text-slate-900 ${fontClass}`}>{adm.applicant_name}</div>
                    <div className="text-[11px] text-slate-500 font-mono">ID: {formatText(adm.id)}</div>
                  </td>
                  <td className="p-3">
                    <div className={`text-slate-800 ${fontClass}`}>{adm.father_name}</div>
                    <div className="text-[11px] text-slate-500">{formatText(adm.phone)}</div>
                  </td>
                  <td className="p-3">
                    <div className={`font-medium text-emerald-950 ${fontClass}`}>{adm.course_name}</div>
                    <div className="text-[11px] text-slate-500">{adm.requested_level || pickText('General', 'सामान्य', 'عمومی')}</div>
                  </td>
                  <td className="p-3">
                    <span className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                      adm.status === 'accepted' ? 'bg-emerald-100 text-emerald-800' :
                      adm.status === 'rejected' ? 'bg-red-100 text-red-800' : 'bg-amber-100 text-amber-800'
                    }`}>
                      {adm.status === 'accepted'
                        ? pickText('Accepted', 'स्वीकृत', 'منظور شدہ')
                        : adm.status === 'rejected'
                        ? pickText('Rejected', 'अस्वीकृत', 'مسترد')
                        : adm.status === 'under_review'
                        ? pickText('Under Review', 'समीक्षाधीन', 'زیرِ جائزہ')
                        : pickText('Pending', 'लंबित', 'منتظر')}
                    </span>
                  </td>
                  <td className="p-3 text-center">
                    {adm.status === 'pending' || adm.status === 'under_review' ? (
                      <div className="flex items-center justify-center gap-2">
                        <button
                          onClick={() => handleDecision(adm.id, 'accepted')}
                          className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-bold"
                        >
                          {pickText('Approve', 'स्वीकृत करें', 'منظور کریں')}
                        </button>
                        <button
                          onClick={() => handleDecision(adm.id, 'rejected')}
                          className="px-2.5 py-1 bg-red-600 hover:bg-red-500 text-white rounded-lg text-xs font-bold"
                        >
                          {pickText('Reject', 'अस्वीकृत करें', 'مسترد')}
                        </button>
                      </div>
                    ) : (
                      <span className="text-xs text-slate-400">
                        {pickText('Completed', 'पूर्ण', 'مکمل شدہ')}
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
