import React from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { useAuth } from '../../context/AuthContext';
import { INITIAL_CLASSES, OFFICIAL_COURSES } from '../../data/madrasaData';
import { 
  ShieldAlert, 
  Lock, 
  FileCheck2, 
  AlertTriangle, 
  Clock, 
  BookOpen, 
  UserCheck, 
  Info 
} from 'lucide-react';

export const LegacyNazimNotice: React.FC<{ legacyRole?: 'admin' }> = ({ legacyRole = 'admin' }) => {
  const { direction, fontClass, pickText } = useLanguage();
  const { profile } = useAuth();
  const isAdmin = legacyRole === 'admin' || profile?.role === 'admin';

  return (
    <div dir={direction} className={`space-y-8 animate-in fade-in duration-300 ${fontClass}`}>
      {/* Informational Banner */}
      <div className="bg-gradient-to-r from-amber-950 via-slate-900 to-amber-900 text-white p-6 sm:p-8 rounded-3xl shadow-xl border-b-4 border-amber-500 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/20 text-amber-300 text-xs font-bold border border-amber-400/30">
            <ShieldAlert className="w-4 h-4 text-amber-400" />
            <span>
              {pickText(
                'Legacy Admin Role (Retired)',
                'पूर्व व्यवस्थापक भूमिका (सेवानिवृत्त)',
                'سابقہ انتظامیہ (غیر فعال رول)'
              )}
            </span>
          </div>
          <h2 className={`text-2xl sm:text-3xl font-bold ${fontClass} text-white`}>
            {pickText(
              'Account Status: Retired Admin Account',
              'खाता स्थिति: पूर्व व्यवस्थापक खाता (सीमित पहुँच)',
              'حساب کی حیثیت: سابقہ انتظامیہ (مکمل صدارتی کنٹرول)'
            )}
          </h2>
          <p className="text-xs sm:text-sm text-amber-200">
            {profile?.full_name} ({profile?.email})
          </p>
        </div>

        <div className="bg-amber-900/80 border border-amber-700 p-3 rounded-2xl text-center sm:text-end">
          <span className="text-[11px] text-amber-300">
            {pickText('Institutional Rank:', 'संस्थागत पद:', 'ادارہ جاتی درجہ:')}
          </span>
          <div className="text-xs font-bold text-amber-300 font-mono">
            RETIRED LEGACY ADMIN
          </div>
        </div>
      </div>

      {/* Safety Boundary Notice Card */}
      <div className="bg-amber-50 border-2 border-amber-300 rounded-3xl p-6 sm:p-8 shadow-sm space-y-4">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 rounded-2xl bg-amber-200 text-amber-900 flex items-center justify-center shrink-0">
            <Lock className="w-6 h-6 text-amber-800" />
          </div>
          <div className="space-y-2">
            <h3 className={`text-lg font-bold text-amber-950 ${fontClass}`}>
              {pickText(
                'Security Policy: Automatic Promotion Prohibited',
                'सुरक्षा नीति: स्वतः पदोन्नति निषिद्ध है',
                'پالیسی ضابطہ: خودکار ترقی کی ممانعت و صدارتی اجازت نامہ'
              )}
            </h3>
            <p className={`text-sm text-amber-900 leading-relaxed ${fontClass}`}>
              {pickText(
                'Under institutional governance rules, legacy unverified accounts are not automatically promoted to Nazim-e-Taleemaat (Academic Dean). This account does not possess permissions to approve admissions, review confidential faculty logs, modify curricula, or bypass meeting-link restrictions.',
                'संस्थागत शासन नियमों के तहत, पुराने असत्यापित खातों को स्वतः नाज़िम-ए-तालीमात (शैक्षणिक डीन) के रूप में पदोन्नत नहीं किया जाता है। इस खाते को प्रवेश स्वीकृत करने, गोपनीय शिक्षक लॉग देखने, पाठ्यक्रम बदलने या मीटिंग-लिंक प्रतिबंधों को बायपास करने की अनुमति नहीं है।',
                'جامعہ حسّان بن ثابتؓ کے سیکیورٹی ضابطے کے تحت، کسی بھی سابقہ اکاؤنٹ کو خودکار طور پر "ناظمِ تعلیمات" کے تدریسی یا انتظامی اختیارات تفویض نہیں کیے جاتے۔ اس اکاؤنٹ کے پاس داخلوں کی منظوری، اساتذہ کے لاگز میں ترمیم، یا براہِ راست میٹنگ لنکس حاصل کرنے کے اختیارات نہیں ہیں۔'
              )}
            </p>
            <div className="bg-white/80 p-4 rounded-xl border border-amber-200 text-xs text-amber-800 space-y-1">
              <div className="font-bold flex items-center gap-1.5">
                <Info className="w-4 h-4 text-amber-600" />
                <span>
                  {pickText(
                    'Procedure for Academic Dean Authorization:',
                    'शैक्षणिक डीन अधिकार प्राप्ति की प्रक्रिया:',
                    'تعلیمی اختیارات کے حصول کا طریقہ کار:'
                  )}
                </span>
              </div>
              <p>
                {pickText(
                  'Elevation to Nazim-e-Taleemaat requires verification against the President-authorized allowlist with institutional audit logging.',
                  'नाज़िम-ए-तालीमात के पद पर नियुक्ति के लिए अध्यक्ष द्वारा अनुमोदित अनुमति-सूची (Allowlist) में ऑडिट लॉगिंग के साथ सत्यापन आवश्यक है।',
                  'ترقی کے لیے حضرت صدرِ محترم کے دستخط شدہ تصدیقی اجازت نامہ (President-approved Allowlist) میں اس اکاؤنٹ کی توثیق لازمی ہے۔'
                )}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Read-Only Institutional Catalog Overview */}
      <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-sm space-y-6">
        <div className="flex items-center justify-between border-b border-slate-100 pb-4">
          <div>
            <h3 className={`font-bold text-slate-900 text-base ${fontClass} flex items-center gap-2`}>
              <BookOpen className="w-5 h-5 text-slate-700" />
              <span>
                {pickText(
                  'Institutional 8 Approved Courses (Read-Only)',
                  'संस्थान के ८ स्वीकृत पाठ्यक्रम (केवल पठनीय)',
                  'جامعہ کے باضابطہ ۸ تعلیمی کورسز (صرف مطالعہ)'
                )}
              </span>
            </h3>
            <p className={`text-xs text-slate-500 ${fontClass}`}>
              {pickText(
                'Curriculum catalog available for public reference',
                'सार्वजनिक संदर्भ हेतु उपलब्ध पाठ्यक्रम सूची',
                'عام نصابی تفصیلات برائے معلومات'
              )}
            </p>
          </div>
          <span className="text-xs bg-slate-100 px-3 py-1 rounded-lg text-slate-600 font-mono">
            READ_ONLY_ACCESS
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
          {OFFICIAL_COURSES.map(course => (
            <div key={course.id} className="p-4 rounded-2xl border border-slate-200 bg-slate-50/50 space-y-2">
              <div className="text-xs font-mono font-bold text-slate-500">{course.code}</div>
              <h4 className={`font-bold text-slate-900 ${fontClass} text-sm`}>
                {pickText(course.name, course.name_hi, course.name_ur)}
              </h4>
              <div className={`text-xs text-slate-600 ${fontClass}`}>
                {pickText('Duration:', 'अवधि:', 'مدت:')}{' '}
                {pickText(course.duration, course.duration_hi, course.duration_ur)}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
