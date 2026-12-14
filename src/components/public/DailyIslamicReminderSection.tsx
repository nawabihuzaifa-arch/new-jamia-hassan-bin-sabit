import React, { useEffect, useState } from 'react';
import { BookOpenCheck, Sparkles, BookHeart, Heart, Calendar } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { DailyIslamicContent } from '../../types';
import { INITIAL_DAILY_ISLAMIC_CONTENT } from '../../data/madrasaData';
import { supabaseDataService } from '../../services/supabaseDataService';

export const DailyIslamicReminderSection: React.FC = () => {
  const { language, direction, fontClass, pickText, t, formatText } = useLanguage();
  const [content, setContent] = useState<DailyIslamicContent>(INITIAL_DAILY_ISLAMIC_CONTENT[0]);

  useEffect(() => {
    let mounted = true;
    const loadActiveContent = async () => {
      try {
        const active = await supabaseDataService.getActiveDailyIslamicContent();
        if (mounted && active) {
          setContent(active);
        }
      } catch {
        // Fallback already populated cleanly
      }
    };

    loadActiveContent();
    const handleRefresh = () => {
      loadActiveContent();
    };
    window.addEventListener('jh_daily_content_updated', handleRefresh);
    return () => {
      mounted = false;
      window.removeEventListener('jh_daily_content_updated', handleRefresh);
    };
  }, []);

  const hadithTranslation = pickText(
    content.hadith_translation_en,
    content.hadith_translation_hi || content.hadith_translation_en,
    content.hadith_translation_ur
  );

  const reminderTitle = pickText(
    content.reminder_title_en,
    content.reminder_title_hi || content.reminder_title_en,
    content.reminder_title_ur
  );

  const reminderBody = pickText(
    content.reminder_body_en,
    content.reminder_body_hi || content.reminder_body_en,
    content.reminder_body_ur
  );

  const quranTranslation = pickText(
    content.quran_translation_en,
    content.quran_translation_hi || content.quran_translation_en,
    content.quran_translation_ur
  );

  const duaTranslation = pickText(
    content.dua_translation_en,
    content.dua_translation_hi || content.dua_translation_en,
    content.dua_translation_ur
  );

  return (
    <section
      dir={direction}
      aria-labelledby="daily-islamic-reminder-heading"
      className="mt-10 max-w-5xl mx-auto text-start"
    >
      <div className="bg-emerald-950/75 backdrop-blur-md border border-amber-500/35 rounded-3xl p-5 sm:p-7 shadow-2xl space-y-5">
        {/* Section Heading */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-emerald-800/80 pb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-amber-500/20 border border-amber-400/40 flex items-center justify-center text-amber-300 shrink-0">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h2
                id="daily-islamic-reminder-heading"
                className={`text-base sm:text-lg font-bold text-amber-200 ${fontClass}`}
              >
                {t('daily_reminder_heading')}
              </h2>
              <p className="text-[11px] font-urdu text-emerald-200/90" dir="rtl">
                روزانہ کی دینی رہنمائی — مستند حدیث، قرآنی آیت، نصیحت و مسنون دعا
              </p>
            </div>
          </div>

          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-900/90 border border-emerald-700/70 text-[11px] text-emerald-200 tabular-nums self-start sm:self-auto">
            <Calendar className="w-3.5 h-3.5 text-amber-400 shrink-0" />
            <span>{formatText(content.scheduled_date)} IST</span>
          </div>
        </div>

        {/* 2x2 Grid of Authentic Daily Content */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* 1. Authentic Hadith */}
          <article className="bg-emerald-900/65 border border-emerald-700/70 rounded-2xl p-4 sm:p-5 space-y-2.5 flex flex-col justify-between">
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className={`inline-flex items-center gap-1.5 text-xs font-bold text-amber-300 uppercase tracking-wider ${fontClass}`}>
                  <BookOpenCheck className="w-4 h-4 shrink-0" />
                  <span>{t('daily_reminder_hadith_label')}</span>
                </span>
              </div>

              <div
                dir="rtl"
                className="font-arabic text-lg sm:text-xl text-white font-bold leading-loose pt-1"
              >
                {content.hadith_arabic}
              </div>

              <p className={`text-xs sm:text-sm text-emerald-100 leading-relaxed ${fontClass}`}>
                {hadithTranslation}
              </p>

              {language !== 'ur' && content.hadith_translation_ur && (
                <p dir="rtl" className="font-urdu text-xs text-amber-200/90 leading-loose border-t border-emerald-800/70 pt-2">
                  {content.hadith_translation_ur}
                </p>
              )}
            </div>

            <div className="pt-2 border-t border-emerald-800/70 text-[11px] text-amber-300/90 font-medium">
              {pickText('Source:', 'संदर्भ:', 'حوالہ:')} {content.hadith_source}
            </div>
          </article>

          {/* 2. Daily Moral Lesson / Reminder */}
          <article className="bg-emerald-900/65 border border-emerald-700/70 rounded-2xl p-4 sm:p-5 space-y-2.5 flex flex-col justify-between">
            <div className="space-y-2">
              <span className={`inline-flex items-center gap-1.5 text-xs font-bold text-amber-300 uppercase tracking-wider ${fontClass}`}>
                <Sparkles className="w-4 h-4 shrink-0" />
                <span>{t('daily_reminder_lesson_label')}</span>
              </span>

              <h3 className={`text-sm sm:text-base font-bold text-white leading-snug ${fontClass}`}>
                {reminderTitle}
              </h3>

              <p className={`text-xs sm:text-sm text-emerald-100 leading-relaxed ${fontClass}`}>
                {reminderBody}
              </p>

              {language !== 'ur' && content.reminder_body_ur && (
                <p dir="rtl" className="font-urdu text-xs text-emerald-200/90 leading-loose border-t border-emerald-800/70 pt-2">
                  {content.reminder_body_ur}
                </p>
              )}
            </div>

            <div className="pt-2 border-t border-emerald-800/70 text-[11px] text-emerald-300/90">
              {pickText('Approved by Jamia Presidency', 'जामिया सदारत द्वारा अनुमोदित', 'زیرِ نگرانی صدارت جامعہ حسّان بن ثابتؓ')}
            </div>
          </article>

          {/* 3. Quranic Verse */}
          <article className="bg-emerald-900/65 border border-emerald-700/70 rounded-2xl p-4 sm:p-5 space-y-2.5 flex flex-col justify-between">
            <div className="space-y-2">
              <span className={`inline-flex items-center gap-1.5 text-xs font-bold text-amber-300 uppercase tracking-wider ${fontClass}`}>
                <BookHeart className="w-4 h-4 shrink-0" />
                <span>{t('daily_reminder_quran_label')}</span>
              </span>

              <div
                dir="rtl"
                className="font-arabic text-lg sm:text-xl text-white font-bold leading-loose pt-1"
              >
                {content.quran_arabic}
              </div>

              <p className={`text-xs sm:text-sm text-emerald-100 leading-relaxed ${fontClass}`}>
                {quranTranslation}
              </p>
            </div>

            <div className="pt-2 border-t border-emerald-800/70 text-[11px] text-amber-300/90 font-medium">
              {pickText('Surah / Ayah:', 'सूरह / आयत:', 'سورت و آیت:')} {content.quran_reference}
            </div>
          </article>

          {/* 4. Masnoon Dua / Dhikr */}
          <article className="bg-emerald-900/65 border border-emerald-700/70 rounded-2xl p-4 sm:p-5 space-y-2.5 flex flex-col justify-between">
            <div className="space-y-2">
              <span className={`inline-flex items-center gap-1.5 text-xs font-bold text-amber-300 uppercase tracking-wider ${fontClass}`}>
                <Heart className="w-4 h-4 shrink-0" />
                <span>{t('daily_reminder_dua_label')}</span>
              </span>

              <div
                dir="rtl"
                className="font-arabic text-lg sm:text-xl text-white font-bold leading-loose pt-1"
              >
                {content.dua_arabic}
              </div>

              <p className={`text-xs sm:text-sm text-emerald-100 leading-relaxed ${fontClass}`}>
                {duaTranslation}
              </p>
            </div>

            {content.dua_reference && (
              <div className="pt-2 border-t border-emerald-800/70 text-[11px] text-amber-300/90 font-medium">
                {pickText('Reference:', 'संदर्भ:', 'حوالہ:')} {content.dua_reference}
              </div>
            )}
          </article>
        </div>
      </div>
    </section>
  );
};
