import React from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { MADRASA_INFO, ISLAMIC_CALENDAR_INFO } from '../../data/madrasaData';
import { 
  GraduationCap, 
  Radio, 
  BookOpen, 
  Users, 
  Award,
  MapPin
} from 'lucide-react';
import { DailyIslamicReminderSection } from './DailyIslamicReminderSection';

interface HeroProps {
  onOpenAdmission: () => void;
  onExploreCourses: () => void;
  onGoToLiveHalaqah: () => void;
  onNavigate?: (tab: string) => void;
}

export const Hero: React.FC<HeroProps> = ({
  onOpenAdmission,
  onExploreCourses,
  onGoToLiveHalaqah,
  onNavigate
}) => {
  const { language, direction, fontClass, t, pickText, formatText } = useLanguage();

  return (
    <div
      dir={direction}
      className={`relative overflow-hidden bg-gradient-to-b from-emerald-950 via-emerald-900 to-emerald-850 text-white pt-12 pb-20 border-b-4 border-amber-500 ${fontClass}`}
    >
      {/* Decorative Islamic Geometric Pattern Overlay */}
      <div className="absolute inset-0 opacity-10 pointer-events-none bg-[radial-gradient(#fbbf24_1px,transparent_1px)] [background-size:24px_24px]"></div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        {/* Top Hijri Date & Quranic Ayah Ribbon */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 mb-8 bg-emerald-900/60 backdrop-blur-md px-4 py-2 rounded-2xl border border-emerald-700/60 text-xs text-emerald-200">
          <div className="flex items-center gap-2">
            <span className="font-arabic text-amber-400 font-bold text-sm">{MADRASA_INFO.arabic_quote_1}</span>
            <span className="hidden md:inline text-slate-400">—</span>
            <span className="hidden md:inline text-emerald-300 italic text-[11px]">{MADRASA_INFO.arabic_quote_1_meaning}</span>
          </div>

          <div className="flex items-center gap-3 font-medium">
            <span className="bg-amber-500/20 text-amber-300 px-2.5 py-0.5 rounded-full border border-amber-500/30">
              {pickText(
                ISLAMIC_CALENDAR_INFO.hijri_date_en,
                ISLAMIC_CALENDAR_INFO.hijri_date_hi,
                ISLAMIC_CALENDAR_INFO.hijri_date
              )}
            </span>
          </div>
        </div>

        {/* Main Hero Header */}
        <div className="text-center max-w-4xl mx-auto flex flex-col items-center">
          {/* Institutional Badge */}
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-emerald-800/90 border border-amber-400/40 text-amber-300 text-xs sm:text-sm font-semibold shadow-inner mb-6 sm:mb-8">
            <span className="bg-amber-400 text-emerald-950 px-1.5 py-0.5 rounded font-black text-xs">JHB</span>
            <span>
              {pickText(MADRASA_INFO.tagline, MADRASA_INFO.tagline_hi, MADRASA_INFO.tagline_ur)}
            </span>
          </div>

          {/* Madrasa Title & Classical Calligraphy */}
          <div className="flex flex-col items-center justify-center w-full mb-6 sm:mb-8">
            <h1
              dir={language === 'ur' ? 'rtl' : direction}
              lang={language}
              className={`text-3xl sm:text-5xl md:text-6xl font-bold text-white pt-2 pb-4 sm:pb-6 drop-shadow-sm select-text ${
                language === 'ur'
                  ? 'urdu-brand-name leading-[1.6] sm:leading-[1.65] md:leading-[1.7] text-center px-2'
                  : `${fontClass} leading-tight`
              }`}
            >
              {pickText(MADRASA_INFO.name_en, MADRASA_INFO.name_hi, MADRASA_INFO.name)}
            </h1>
            {language === 'en' ? (
              <p
                dir="rtl"
                lang="ur"
                className="urdu-brand-name -mt-3 sm:-mt-5 mb-2 text-[1.375rem] sm:text-[1.85rem] md:text-[2.125rem] font-bold text-amber-300 text-center drop-shadow-[0_1px_4px_rgba(0,0,0,0.35)] px-2"
              >
                {MADRASA_INFO.name}
              </p>
            ) : (
              <p
                dir="ltr"
                lang="en"
                className="mt-2 sm:mt-4 text-sm sm:text-base md:text-lg font-bold font-sans tracking-wider sm:tracking-widest text-amber-300 uppercase"
              >
                {MADRASA_INFO.name_en}
              </p>
            )}
            <div className="mt-2 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-950/60 border border-emerald-700/60 text-xs text-emerald-200">
              <MapPin className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              <span>{t('institution_address_value')}</span>
            </div>
          </div>

          {/* Subtitle */}
          <p
            dir={direction}
            className={`text-sm sm:text-lg text-emerald-100/90 max-w-2xl mx-auto font-normal ${
              language === 'ur'
                ? 'font-urdu leading-[2.4] sm:leading-[2.6] my-6 sm:my-8 px-2'
                : `${fontClass} leading-relaxed mb-6 sm:mb-8`
            }`}
          >
            {pickText(
              'Empowering communities through authentic Islamic scholarship: Diniyat, Nazra, Hifz, Tajweed, the 5-Year Alima curriculum, and classical language proficiencies.',
              'जामिया हस्सान बिन साबित में दीनीयात, नाज़िरा, हिफ़्ज़, तजवीद व क़िरात, ५ वर्षीय आलिमा पाठ्यक्रम और उर्दू, अरबी व अंग्रेज़ी भाषाओं की प्रामाणिक शिक्षा।',
              'جامعہ حسّان بن ثابتؓ میں روایتی دینیات، ناظرہ، حفظ القرآن، تجوید و قراءت، ۵ سالہ باضابطہ عالمہ کورس، اردو، عربی اور انگریزی زبانوں کی معیاری و مستند تعلیم۔'
            )}
          </p>

          {/* Institutional Four Pillars */}
          <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-4 mb-6 sm:mb-8">
            {(language === 'ur'
              ? MADRASA_INFO.pillars_ur
              : language === 'hi'
              ? MADRASA_INFO.pillars_hi
              : MADRASA_INFO.pillars
            ).map((pillar, idx) => (
              <span
                key={idx}
                className={`px-3.5 py-1 rounded-xl bg-white/10 border border-white/20 text-xs font-bold text-amber-200 tracking-wider shadow-sm ${fontClass}`}
              >
                ✦ {pillar}
              </span>
            ))}
          </div>

          {/* Primary CTA Buttons */}
          <div className="flex flex-wrap items-center justify-center gap-4">
            <button
              onClick={onOpenAdmission}
              className="px-6 py-3.5 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-emerald-950 font-bold rounded-xl shadow-lg transition-transform hover:-translate-y-0.5 flex items-center gap-2"
            >
              <GraduationCap className="w-5 h-5" />
              <span>{t('hero_cta_admissions')}</span>
            </button>

            <button
              onClick={onGoToLiveHalaqah}
              className="px-6 py-3.5 bg-rose-700 hover:bg-rose-600 text-white font-bold rounded-xl shadow-lg transition-transform hover:-translate-y-0.5 flex items-center gap-2 border border-rose-500"
            >
              <Radio className="w-5 h-5 text-rose-200 animate-pulse" />
              <span>{t('hero_cta_halaqah')}</span>
            </button>

            <button
              onClick={onExploreCourses}
              className="px-6 py-3.5 bg-emerald-900/90 hover:bg-emerald-800 text-emerald-100 font-semibold rounded-xl border border-emerald-700 transition-colors flex items-center gap-2"
            >
              <BookOpen className="w-5 h-5 text-amber-400" />
              <span>{t('hero_cta_courses')}</span>
            </button>

            {onNavigate && (
              <button
                type="button"
                onClick={() => onNavigate('prayer_times')}
                className="px-5 py-3.5 bg-emerald-950/80 hover:bg-emerald-900 text-amber-200 font-semibold rounded-xl border border-amber-400/40 transition-colors flex items-center gap-2"
              >
                <span>{t('nav_prayer_times')}</span>
              </button>
            )}
          </div>
        </div>

        {/* Dedicated Daily Islamic Content Module (Replaces decorative stock banner cleanly) */}
        <DailyIslamicReminderSection />


        {/* Madrasa Highlights & Stats Bar */}
        <div className="mt-8 grid grid-cols-2 md:grid-cols-4 gap-4 max-w-5xl mx-auto">
          <div className="bg-emerald-900/60 backdrop-blur border border-emerald-700/60 p-4 rounded-xl text-center shadow-md">
            <Users className="w-6 h-6 text-amber-400 mx-auto mb-2" />
            <div className={`text-2xl font-bold text-white ${fontClass}`}>
              {formatText('1,200+')}
            </div>
            <div className="text-xs text-emerald-200">{t('hero_stat_students')}</div>
          </div>

          <div className="bg-emerald-900/60 backdrop-blur border border-emerald-700/60 p-4 rounded-xl text-center shadow-md">
            <GraduationCap className="w-6 h-6 text-amber-400 mx-auto mb-2" />
            <div className={`text-2xl font-bold text-white ${fontClass}`}>
              {formatText('45+')}
            </div>
            <div className="text-xs text-emerald-200">{t('hero_stat_teachers')}</div>
          </div>

          <div className="bg-emerald-900/60 backdrop-blur border border-emerald-700/60 p-4 rounded-xl text-center shadow-md">
            <BookOpen className="w-6 h-6 text-amber-400 mx-auto mb-2" />
            <div className={`text-2xl font-bold text-white ${fontClass}`}>
              {formatText('8')}
            </div>
            <div className="text-xs text-emerald-200">{t('hero_stat_courses')}</div>
          </div>

          <div className="bg-emerald-900/60 backdrop-blur border border-emerald-700/60 p-4 rounded-xl text-center shadow-md">
            <Award className="w-6 h-6 text-amber-400 mx-auto mb-2" />
            <div className={`text-2xl font-bold text-white ${fontClass}`}>
              {formatText('3,500+')}
            </div>
            <div className="text-xs text-emerald-200">{t('hero_stat_graduates')}</div>
          </div>
        </div>
      </div>
    </div>
  );
};
