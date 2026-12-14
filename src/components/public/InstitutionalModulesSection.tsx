import React, { useState } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { NOTICES_AND_EVENTS, DAILY_DUA, ISLAMIC_CALENDAR_INFO, OFFICIAL_COURSES, MADRASA_INFO } from '../../data/madrasaData';
import { 
  Bell, 
  Calendar as CalendarIcon, 
  BookOpen, 
  Heart, 
  Sparkles, 
  CheckCircle2, 
  ChevronRight, 
  Repeat,
  Layers,
  HeartHandshake,
  MapPin,
  UserCheck
} from 'lucide-react';

export const InstitutionalModulesSection: React.FC<{ onOpenAdmission: () => void; onOpenZakat: () => void }> = ({
  onOpenAdmission,
  onOpenZakat
}) => {
  const { language, direction, fontClass, pickText, formatNumber, t } = useLanguage();
  const [tasbihCount, setTasbihCount] = useState<number>(0);
  const [selectedZikr, setSelectedZikr] = useState<string>('سُبْحَانَ اللَّهِ وَبِحَمْدِهِ');

  const zikrOptions = [
    { ar: 'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ', target: 33 },
    { ar: 'الْحَمْدُ لِلَّهِ', target: 33 },
    { ar: 'اللَّهُ أَكْبَرُ', target: 34 },
    { ar: 'لَا إِلَهَ إِلَّا اللَّهُ', target: 100 },
    { ar: 'أَسْتَغْفِرُ اللَّهَ', target: 100 }
  ];

  return (
    <section dir={direction} className={`py-16 bg-slate-100/70 border-b border-slate-200 ${fontClass}`}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
        {/* Section Heading */}
        <div className="text-center max-w-3xl mx-auto space-y-2">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold">
            <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
            <span>
              {pickText(
                'Institutional Services & Daily Tools',
                'संस्थागत सेवाएँ एवं दैनिक उपकरण',
                'شعبہ جات و روزمرہ علمی و دینی خدمات'
              )}
            </span>
          </div>
          <h2 className={`text-2xl sm:text-3xl font-bold text-emerald-950 ${fontClass}`}>
            {pickText(
              'Notices, Islamic Calendar, Duas & Resources',
              'सूचनाएँ, इस्लामी कैलेंडर, दुआएँ एवं संसाधन',
              'اعلانات، اسلامی تقویم، کتب و اذکار'
            )}
          </h2>
        </div>

        {/* 3-Column Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Column 1: Institutional Notices & Announcements */}
          <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <Bell className="w-4 h-4 text-amber-600" />
                <h3 className={`font-bold text-slate-900 text-sm ${fontClass}`}>
                  {pickText('Madrasa Notices', 'मदरसा सूचनाएँ', 'تازہ ترین اعلاناتِ جامعہ')}
                </h3>
              </div>
              <span className="text-[10px] bg-amber-100 text-amber-800 px-2 py-0.5 rounded-full font-bold">
                {pickText('LIVE', 'लाइव', 'لائیو')}
              </span>
            </div>

            <div className="space-y-3">
              {NOTICES_AND_EVENTS.map(notice => (
                <div key={notice.id} className="p-3 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-1">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-bold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded">
                      {notice.category}
                    </span>
                    <span className="text-slate-400 font-mono">{notice.date}</span>
                  </div>
                  <h4 className={`font-bold text-xs text-slate-900 leading-snug pt-1 ${fontClass}`}>
                    {pickText(notice.title, notice.title_hi, notice.title_ur)}
                  </h4>
                </div>
              ))}
            </div>

            <div className="pt-2 text-center">
              <button
                onClick={onOpenAdmission}
                className={`text-xs font-bold text-emerald-800 hover:text-emerald-950 inline-flex items-center gap-1 ${fontClass}`}
              >
                <span>
                  {pickText(
                    'View Admission Guidelines →',
                    'प्रवेश दिशानिर्देश देखें →',
                    'داخلہ کارروائی کے لیے فارم دیکھیں ←'
                  )}
                </span>
              </button>
            </div>
          </div>

          {/* Column 2: Hijri Calendar & Daily Duas */}
          <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <CalendarIcon className="w-4 h-4 text-emerald-700" />
                <h3 className={`font-bold text-slate-900 text-sm ${fontClass}`}>
                  {pickText('Hijri Calendar & Daily Dua', 'हिजरी कैलेंडर व दैनिक दुआ', 'اسلامی تقویم و دعائے روزمرہ')}
                </h3>
              </div>
              <span className="text-[11px] font-mono text-emerald-700 font-bold bg-emerald-50 px-2 py-0.5 rounded">
                {formatNumber(1448, { useGrouping: false })} {pickText('AH', 'हिजरी', 'ھ')}
              </span>
            </div>

            {/* Calendar card */}
            <div className="bg-emerald-950 text-white p-4 rounded-2xl space-y-1 text-center">
              <div className={`text-xs text-amber-400 font-bold ${fontClass}`}>
                {pickText(
                  ISLAMIC_CALENDAR_INFO.hijri_date_en,
                  ISLAMIC_CALENDAR_INFO.hijri_date_hi,
                  ISLAMIC_CALENDAR_INFO.hijri_date
                )}
              </div>
              <div className="text-[11px] text-slate-300">
                {ISLAMIC_CALENDAR_INFO.gregorian_date}
              </div>
              <div className={`text-[11px] text-emerald-200/90 pt-1 border-t border-emerald-900 ${fontClass}`}>
                {pickText('Upcoming: ', 'आगामी कार्यक्रम: ', 'آئندہ اہم تاریخ: ')}
                {pickText(
                  ISLAMIC_CALENDAR_INFO.upcoming_event_en,
                  ISLAMIC_CALENDAR_INFO.upcoming_event_hi,
                  ISLAMIC_CALENDAR_INFO.upcoming_event
                )}
              </div>
            </div>

            {/* Daily Dua Card */}
            <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-1.5">
              <span className="text-[10px] uppercase font-bold text-slate-400">
                {pickText('Daily Dua', 'दैनिक दुआ', 'مسنون دعا')}
              </span>
              <div className="font-arabic text-sm text-slate-900 font-bold">
                {DAILY_DUA.arabic}
              </div>
              <p className={`text-xs text-slate-600 ${fontClass}`}>
                {pickText(DAILY_DUA.translation_en, DAILY_DUA.translation_hi, DAILY_DUA.translation_ur)}
              </p>
            </div>
          </div>

          {/* Column 3: Interactive Digital Tasbihat Counter */}
          <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-4 flex flex-col justify-between">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <Repeat className="w-4 h-4 text-purple-600" />
                <h3 className={`font-bold text-slate-900 text-sm ${fontClass}`}>
                  {pickText('Digital Tasbih Counter', 'डिजिटल तस्बीह काउंटर', 'ڈیجیٹل تسبیح و اذکار')}
                </h3>
              </div>
              <button
                onClick={() => setTasbihCount(0)}
                className="text-[10px] text-slate-400 hover:text-red-600 font-bold"
              >
                {pickText('Reset', 'रीसेट', 'ری سیٹ')}
              </button>
            </div>

            {/* Zikr select */}
            <select
              value={selectedZikr}
              onChange={e => { setSelectedZikr(e.target.value); setTasbihCount(0); }}
              className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-arabic font-bold text-slate-800"
            >
              {zikrOptions.map((z, idx) => (
                <option key={idx} value={z.ar}>{z.ar} ({formatNumber(z.target)})</option>
              ))}
            </select>

            {/* Tap button */}
            <div className="text-center py-2 space-y-3">
              <div className="text-4xl font-bold font-mono text-emerald-950">
                {formatNumber(tasbihCount)}
              </div>
              <button
                onClick={() => setTasbihCount(c => c + 1)}
                className="w-full py-4 bg-gradient-to-r from-emerald-800 to-emerald-900 hover:from-emerald-700 hover:to-emerald-800 active:scale-95 text-white font-bold rounded-2xl shadow-md transition-all flex items-center justify-center gap-2"
              >
                <Sparkles className="w-4 h-4 text-amber-400" />
                <span className={`${fontClass} text-sm`}>
                  {pickText('Count Tasbih', 'तस्बीह गिनें', 'شمار کریں')}
                </span>
              </button>
            </div>

            <div className={`text-[11px] text-slate-400 text-center ${fontClass}`}>
              {pickText(
                'Remembrance of Allah brings peace and tranquility to hearts.',
                'अल्लाह के ज़िक्र और दुरूद शरीफ़ से दिलों को सुकून प्राप्त होता है।',
                'اذکارِ مسنونہ و درود شریف کے اہتمام سے دلوں کو سکون حاصل ہوتا ہے۔'
              )}
            </div>
          </div>
        </div>

        {/* Official Institutional Overview & Campus Address */}
        <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-sm grid grid-cols-1 md:grid-cols-3 gap-6 items-center">
          <div className="space-y-1">
            <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">
              {t('footer_info_title')}
            </span>
            <h3
              dir={language === 'ur' ? 'rtl' : direction}
              lang={language}
              className={`text-lg font-bold text-emerald-950 ${language === 'ur' ? 'urdu-brand-name' : fontClass}`}
            >
              {t('madrasa_name')}
            </h3>
            <p className="text-xs text-slate-600 font-semibold flex flex-wrap items-center gap-1.5">
              <span dir="ltr" lang="en" className="font-sans">{MADRASA_INFO.name_en}</span>
              <span>•</span>
              <span dir="rtl" lang="ur" className="urdu-brand-name-inline text-sm font-bold text-emerald-900">
                {MADRASA_INFO.name}
              </span>
            </p>
          </div>
          <div className="flex items-start gap-2.5 text-xs text-slate-700">
            <UserCheck className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
            <div>
              <span className="text-slate-500 block">{t('president_label')}</span>
              <strong className="text-slate-900 text-sm">{t('president_official_name')}</strong>
            </div>
          </div>
          <div className="flex items-start gap-2.5 text-xs text-slate-700">
            <MapPin className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <span className="text-slate-500 block">{t('institution_address_label')}</span>
              <strong className="text-slate-900">{t('institution_address_value')}</strong>
            </div>
          </div>
        </div>

        {/* Sponsorship & Welfare Strip */}
        <div className="bg-gradient-to-r from-amber-950 via-slate-900 to-emerald-950 text-white rounded-3xl p-6 sm:p-8 flex flex-col sm:flex-row items-center justify-between gap-6 shadow-lg border border-amber-500/30">
          <div className="space-y-1 text-center sm:text-start">
            <div className="flex items-center justify-center sm:justify-start gap-2 text-amber-400 text-xs font-bold">
              <HeartHandshake className="w-4 h-4" />
              <span>
                {pickText(
                  'Student Sponsorship (Kafalat) Program',
                  'छात्र कफ़ालत एवं वक़्फ़ पुस्तक निधि',
                  'کفالتِ طالبِ علم و وقف کتب فنڈ'
                )}
              </span>
            </div>
            <h3 className={`text-xl font-bold ${fontClass}`}>
              {pickText(
                'Sponsor Deserving Quran & Alima Students',
                'ज़रूरतमंद हुफ़्फ़ाज़ और आलिमा छात्राओं की वार्षिक सहायता करें',
                'مستحق و نادار حفاظ اور طالبات کی مکمل سالانہ کفالت'
              )}
            </h3>
            <p className={`text-xs text-slate-300 max-w-xl ${fontClass}`}>
              {pickText(
                'Directly support living expenses, course books, and tuition for deserving Huffaz and female scholars.',
                'जामिया के किसी भी ज़रूरतमंद छात्र या छात्रा के भोजन, पुस्तकों और शिक्षा का मासिक खर्च वहन करें।',
                'جامعہ کے کسی بھی مستحق طالب علم یا طالبہ کی ماہانہ خوراک، کتب اور تعلیم کو اپنے مرحومین کے ایصالِ ثواب کے لیے کفالت میں لیں۔'
              )}
            </p>
          </div>

          <button
            onClick={onOpenZakat}
            className="px-6 py-3 bg-amber-500 hover:bg-amber-400 text-emerald-950 font-bold text-xs rounded-xl shadow-lg transition-transform hover:-translate-y-0.5 whitespace-nowrap"
          >
            {pickText(
              'Sponsorship & Zakat Portal',
              'कफ़ालत व ज़कात पोर्टल',
              'کفالت و زکوٰۃ فنڈ تفصیلات'
            )}
          </button>
        </div>
      </div>
    </section>
  );
};
