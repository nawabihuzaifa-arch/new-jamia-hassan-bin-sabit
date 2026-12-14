import React from 'react';
import { useLanguage } from '../context/LanguageContext';
import { MADRASA_INFO, OFFICIAL_COURSES } from '../data/madrasaData';
import { BookOpen, ShieldAlert, HeartHandshake, MapPin, UserCheck } from 'lucide-react';

export const Footer: React.FC = () => {
  const { language, t, pickText, fontClass, direction, formatNumber } = useLanguage();
  const tr = (en: string, hi: string, ur: string) =>
    language === 'ur' ? ur : language === 'hi' ? hi : en;

  const yearStr = formatNumber(new Date().getFullYear());

  return (
    <footer dir={direction} className={`bg-emerald-950 text-slate-300 border-t-4 border-gold-500 pt-12 pb-8 ${fontClass}`}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-10">
          {/* Madrasa Brand Column */}
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-emerald-800 flex items-center justify-center text-gold-400 border border-gold-500/40 shrink-0">
                <BookOpen className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <span
                  dir={language === 'ur' ? 'rtl' : direction}
                  lang={language}
                  className={`text-xl font-bold text-white block ${
                    language === 'ur' ? 'urdu-brand-name' : fontClass
                  }`}
                >
                  {t('madrasa_name')}
                </span>
                {language === 'en' ? (
                  <span
                    dir="rtl"
                    lang="ur"
                    className="urdu-brand-name text-base sm:text-lg text-gold-300 font-bold block mt-0.5"
                  >
                    {MADRASA_INFO.name}
                  </span>
                ) : (
                  <span dir="ltr" lang="en" className="text-[11px] text-gold-300 font-semibold font-sans block">
                    {MADRASA_INFO.name_en}
                  </span>
                )}
              </div>
            </div>
            <p className={`text-xs text-emerald-200/80 leading-relaxed ${fontClass}`}>
              {pickText(MADRASA_INFO.tagline, MADRASA_INFO.tagline_hi, MADRASA_INFO.tagline_ur)}
            </p>
            <div className="flex items-start gap-2 text-xs text-emerald-100/90">
              <MapPin className="w-4 h-4 text-gold-400 shrink-0 mt-0.5" />
              <span>{t('institution_address_value')}</span>
            </div>
          </div>

          {/* Official 8 Courses Catalog */}
          <div>
            <h3 className="text-sm font-semibold text-white uppercase tracking-wider mb-3 border-b border-emerald-800 pb-2">
              {tr('Official Academic Programs', 'आधिकारिक शैक्षणिक पाठ्यक्रम', '۸ باضابطہ تدریسی شعبہ جات')}
            </h3>
            <ul className={`grid grid-cols-2 gap-x-2 gap-y-1.5 text-xs text-slate-300 ${fontClass}`}>
              {OFFICIAL_COURSES.map(c => (
                <li key={c.id} className="hover:text-gold-300 transition-colors">
                  • {pickText(c.name, c.name_hi, c.name_ur)}
                </li>
              ))}
            </ul>
          </div>

          {/* Institutional Integrity & Inquiries */}
          <div>
            <h3 className="text-sm font-semibold text-white uppercase tracking-wider mb-3 border-b border-emerald-800 pb-2">
              {tr('Institutional Information', 'संस्थागत जानकारी', 'شعبۂ رابطہ و شفافیت')}
            </h3>
            <div className="bg-emerald-900/60 p-3.5 rounded-xl border border-emerald-800 text-xs space-y-2">
              <div className="flex items-center gap-2 text-amber-200 font-semibold">
                <UserCheck className="w-4 h-4 text-gold-400 shrink-0" />
                <span>
                  {t('president_label')}: {t('president_official_name')}
                </span>
              </div>
              <p className={`${fontClass} text-slate-200 leading-relaxed`}>
                {pickText(MADRASA_INFO.contact_note_en, MADRASA_INFO.contact_note_hi, MADRASA_INFO.contact_note_ur)}
              </p>
              <div className="text-[11px] text-emerald-200">
                {t('currency_name_label')}: <strong className="text-white">{t('currency_full_name')}</strong>
              </div>
              <div className="flex items-center gap-2 text-gold-400 pt-1 border-t border-emerald-800/80">
                <HeartHandshake className="w-4 h-4 text-gold-400 shrink-0" />
                <span>
                  {tr(
                    'Shariah Fund Segregation Enforced',
                    'शरई निधि पृथक्करण (ज़कात व इमदाद) पूर्णतः लागू है',
                    'زکوٰۃ و امداد کی شرعی تملیک و تفریق کے اصول نافذ ہیں'
                  )}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Legal & Copyright */}
        <div className="pt-6 border-t border-emerald-900 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-400 gap-4">
          <p>
            © {yearStr}{' '}
            <span dir="rtl" lang="ur" className="urdu-brand-name-inline text-sm text-slate-200 font-semibold mx-1">
              {MADRASA_INFO.name}
            </span>{' '}
            (<span dir="ltr" lang="en" className="font-sans">{MADRASA_INFO.name_en}</span>).{' '}
            {tr('All Rights Reserved.', 'सर्वाधिकार सुरक्षित।', 'جملہ حقوق محفوظ ہیں۔')}
          </p>
          <div className="flex items-center gap-2 text-gold-400/80 text-[11px]">
            <ShieldAlert className="w-3.5 h-3.5" />
            <span>
              {tr(
                'Privacy & Security Protocols Enforced',
                'गोपनीयता एवं सुरक्षा प्रोटोकॉल लागू हैं',
                'سیکیورٹی و امانت داری کے ضوابط نافذ ہیں'
              )}
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
};
