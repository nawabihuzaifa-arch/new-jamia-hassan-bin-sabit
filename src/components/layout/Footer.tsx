import React from 'react';
import { useLanguage } from '@/contexts/LanguageContext';
import { BookOpen, Shield, HeartHandshake, Award } from 'lucide-react';

export const Footer: React.FC = () => {
  const { t } = useLanguage();

  return (
    <footer className="bg-emerald-950 text-white border-t border-amber-500/20 pt-12 pb-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-8">
          {/* Brand Col */}
          <div className="space-y-3 md:col-span-1">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-400 to-amber-600 p-0.5 flex items-center justify-center">
                <img src="/logo.svg" alt="Logo" className="w-full h-full" />
              </div>
              <div>
                <h3 className="font-urdu text-xl font-bold text-amber-300">جامعہ حسّان بن ثابتؓ</h3>
                <p className="text-[10px] text-emerald-300 font-semibold uppercase">JAMIYA HASSAN BIN SABIT</p>
              </div>
            </div>
            <p className="text-xs text-emerald-200/80 leading-relaxed font-urdu">
              علم، کردار، اخلاق اور خدمتِ خلق کا عظیم الشان اسلامی تعلیمی و تربیتی ادارہ۔
            </p>
            <div className="text-xs text-amber-300 font-arabic pt-1">
              العِلْمُ نُورٌ يَقْذِفُهُ اللهُ فِي قَلْبِ مَنْ يَشَاءُ
            </div>
          </div>

          {/* Core Values */}
          <div>
            <h4 className="font-urdu text-base font-bold text-amber-200 mb-3 flex items-center gap-2">
              <Award className="w-4 h-4 text-amber-400" />
              <span>{t('بنیادی اقدار (Core Values)', 'Core Values')}</span>
            </h4>
            <ul className="space-y-2 text-xs text-emerald-100">
              <li className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
                <span className="font-urdu font-bold">علم (ILM):</span> قرآن و سنت کی مستند تعلیم
              </li>
              <li className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
                <span className="font-urdu font-bold">تربیت (TARBIYA):</span> کردار سازی و تزکیۂ نفس
              </li>
              <li className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
                <span className="font-urdu font-bold">اخلاق (AKHLAQ):</span> حسنِ معاشرت و اخلاقِ نبوی
              </li>
              <li className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
                <span className="font-urdu font-bold">خدمت (KHIDMAT):</span> انسانیت و امت کی بے لوث خدمت
              </li>
            </ul>
          </div>

          {/* Academic Courses */}
          <div>
            <h4 className="font-urdu text-base font-bold text-amber-200 mb-3 flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-amber-400" />
              <span>{t('تعلیمی شعبہ جات', 'Academic Programs')}</span>
            </h4>
            <ul className="space-y-1.5 text-xs text-emerald-200/90 font-urdu">
              <li>• دینیات کورس (۵ سالہ)</li>
              <li>• عالمہ کورس شعبہ طالبات (۵ سالہ)</li>
              <li>• حفظ القرآن الکریم و تجوید (۳ سالہ)</li>
              <li>• ناظرہ قرآن کریم مع قراءت (۱ سالہ)</li>
              <li>• عربی، اردو اور انگریزی زبان کے خصوصی شعبے</li>
            </ul>
          </div>

          {/* Institutional Governance */}
          <div>
            <h4 className="font-urdu text-base font-bold text-amber-200 mb-3 flex items-center gap-2">
              <Shield className="w-4 h-4 text-amber-400" />
              <span>{t('انتظامی نظامت', 'Institutional Governance')}</span>
            </h4>
            <p className="text-xs text-emerald-200/80 mb-3 leading-relaxed">
              {t(
                'کلاؤڈ بیسڈ سپابیس بیک اینڈ، آر ایل ایس سیکیورٹی، واٹس ایپ اطلاعات، اور علیحدہ فنڈز مینجمنٹ۔',
                'Cloud-persisted PostgreSQL backend with Supabase RLS security, official WhatsApp parent notifications, and independent treasury ledgers.'
              )}
            </p>
            <div className="bg-emerald-900/60 p-2.5 rounded-xl border border-emerald-800 text-[11px] text-amber-200">
              <p className="font-semibold">{t('صدارتی نگرانی و توثیق', 'Presidential Supervision')}</p>
              <p className="text-emerald-300 text-[10px]">JAMIYA HASSAN BIN SABIT MANAGEMENT</p>
            </div>
          </div>
        </div>

        <div className="pt-6 border-t border-emerald-900/80 text-center text-xs text-emerald-400 flex flex-col md:flex-row items-center justify-between gap-2">
          <p>© {new Date().getFullYear()} JAMIYA HASSAN BIN SABIT (جامعہ حسّان بن ثابتؓ). All Rights Reserved.</p>
          <p className="text-[11px] text-amber-300/80">Knowledge • Character • Service</p>
        </div>
      </div>
    </footer>
  );
};

