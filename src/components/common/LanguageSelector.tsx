import React from 'react';
import { Globe } from 'lucide-react';
import { useLanguage, Language } from '../../context/LanguageContext';

interface LanguageSelectorProps {
  variant?: 'dark' | 'light' | 'compact';
  className?: string;
}

const OPTIONS: { code: Language; label: string; shortLabel: string; fontClass: string }[] = [
  { code: 'en', label: 'English', shortLabel: 'EN', fontClass: 'font-sans' },
  { code: 'hi', label: 'हिंदी', shortLabel: 'हिं', fontClass: 'font-hindi' },
  { code: 'ur', label: 'اردو', shortLabel: 'ار', fontClass: 'font-urdu' },
];

export const LanguageSelector: React.FC<LanguageSelectorProps> = ({
  variant = 'dark',
  className = '',
}) => {
  const { language, setLanguage } = useLanguage();

  const containerStyle =
    variant === 'dark'
      ? 'bg-emerald-900/90 border border-emerald-700/80 text-emerald-100'
      : 'bg-slate-100 border border-slate-300 text-slate-700';

  const getOptionClass = (isActive: boolean) => {
    if (isActive) {
      return variant === 'dark'
        ? 'bg-amber-400 text-emerald-950 font-bold shadow-sm'
        : 'bg-emerald-850 text-white font-bold shadow-sm';
    }
    return variant === 'dark'
      ? 'text-emerald-100 hover:bg-emerald-800/80'
      : 'text-slate-700 hover:bg-slate-200/80';
  };

  return (
    <div
      role="group"
      aria-label="Language selector"
      className={`inline-flex items-center gap-1 p-0.5 rounded-xl shrink-0 ${containerStyle} ${className}`}
    >
      <Globe
        className={`w-3.5 h-3.5 mx-1 shrink-0 ${
          variant === 'dark' ? 'text-gold-400' : 'text-emerald-700'
        }`}
      />
      {OPTIONS.map((opt) => (
        <button
          key={opt.code}
          type="button"
          onClick={() => setLanguage(opt.code)}
          aria-pressed={language === opt.code}
          className={`px-2 sm:px-2.5 py-0.5 rounded-lg text-[11px] sm:text-xs transition-all whitespace-nowrap leading-normal ${opt.fontClass} ${getOptionClass(
            language === opt.code
          )}`}
        >
          {variant === 'compact' ? opt.shortLabel : opt.label}
        </button>
      ))}
    </div>
  );
};
