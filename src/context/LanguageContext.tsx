import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import {
  formatNumber as formatNumUtil,
  formatPercent as formatPctUtil,
  formatCurrency as formatCurrUtil,
  formatDate as formatDateUtil,
  formatText as formatTxtUtil,
  FormatNumberOptions
} from '../utils/numberFormat';
import { translations, TranslationKey, getMissingTranslationKeys } from '../i18n/translations';

export type Language = 'ur' | 'en' | 'hi';
export type Direction = 'rtl' | 'ltr';

const missingKeysLogged = new Set<string>();

export interface LanguageContextType {
  language: Language;
  direction: Direction;
  fontClass: string;
  toggleLanguage: () => void;
  setLanguage: (lang: Language) => void;
  t: (key: TranslationKey | string) => string;
  pickText: (en?: string | null, hi?: string | null, ur?: string | null) => string;
  // Reusable formatting helpers respecting active language setting
  formatNumber: (value: number | string | null | undefined, options?: FormatNumberOptions) => string;
  formatPercent: (value: number | string | null | undefined, decimals?: number) => string;
  formatCurrency: (amount: number | string | null | undefined, currency?: string) => string;
  formatDate: (dateInput: string | Date | null | undefined) => string;
  formatText: (text: string | number | null | undefined) => string;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [language, setLanguageState] = useState<Language>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('madrasa_lang') as Language | null;
      if (saved === 'ur' || saved === 'en' || saved === 'hi') {
        return saved;
      }
    }
    return 'ur'; // Preserve authentic default while supporting immediate switching
  });

  useEffect(() => {
    if (import.meta.env?.DEV) {
      const parity = getMissingTranslationKeys();
      if (parity.hi.length || parity.ur.length || parity.en.length) {
        console.warn('[i18n] Missing translation keys detected:', parity);
      }
    }
  }, []);

  const direction: Direction = language === 'ur' ? 'rtl' : 'ltr';
  const fontClass = language === 'ur' ? 'font-urdu' : language === 'hi' ? 'font-hindi' : 'font-sans';

  useEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dir = direction;
    document.body.classList.remove('font-urdu', 'font-hindi', 'font-sans');
    document.body.classList.add(fontClass);
  }, [language, direction, fontClass]);

  const toggleLanguage = useCallback(() => {
    setLanguageState(prev => {
      const next: Language = prev === 'ur' ? 'en' : prev === 'en' ? 'hi' : 'ur';
      localStorage.setItem('madrasa_lang', next);
      return next;
    });
  }, []);

  const setLanguage = useCallback((lang: Language) => {
    setLanguageState(lang);
    localStorage.setItem('madrasa_lang', lang);
  }, []);

  const t = useCallback(
    (key: TranslationKey | string): string => {
      const langDict = translations[language] as Record<string, string>;
      const enDict = translations.en as Record<string, string>;
      const raw = langDict[key] ?? enDict[key];

      if (!raw) {
        if (import.meta.env?.DEV && !missingKeysLogged.has(`${language}:${key}`)) {
          missingKeysLogged.add(`${language}:${key}`);
          console.warn(`[i18n] Missing translation key "${key}" for language "${language}"`);
        }
        return key;
      }
      return formatTxtUtil(raw, language);
    },
    [language]
  );

  const pickText = useCallback(
    (en?: string | null, hi?: string | null, ur?: string | null): string => {
      if (language === 'ur') return ur || en || hi || '';
      if (language === 'hi') return hi || en || ur || '';
      return en || hi || ur || '';
    },
    [language]
  );

  const formatNumber = useCallback(
    (value: number | string | null | undefined, options?: FormatNumberOptions): string => {
      return formatNumUtil(value, language, options);
    },
    [language]
  );

  const formatPercent = useCallback(
    (value: number | string | null | undefined, decimals?: number): string => {
      return formatPctUtil(value, language, decimals);
    },
    [language]
  );

  const formatCurrency = useCallback(
    (amount: number | string | null | undefined, currency?: string): string => {
      return formatCurrUtil(amount, language, currency);
    },
    [language]
  );

  const formatDate = useCallback(
    (dateInput: string | Date | null | undefined): string => {
      return formatDateUtil(dateInput, language);
    },
    [language]
  );

  const formatText = useCallback(
    (text: string | number | null | undefined): string => {
      return formatTxtUtil(text, language);
    },
    [language]
  );

  return (
    <LanguageContext.Provider
      value={{
        language,
        direction,
        fontClass,
        toggleLanguage,
        setLanguage,
        t,
        pickText,
        formatNumber,
        formatPercent,
        formatCurrency,
        formatDate,
        formatText
      }}
    >
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = (): LanguageContextType => {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
};
