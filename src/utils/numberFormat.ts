/**
 * Number & Digit Formatting Utilities for Jamia Hassan Bin Sabit
 * Supports dynamic switching between English (Western digits 0-9) and Urdu (Eastern Arabic/Urdu digits ۰-۹).
 * Preserves raw numeric types in business logic and database models; converts purely at presentation time.
 */

import { getKolkataCurrentDate } from './adScheduleUtils';

export type SupportedLanguage = 'ur' | 'en' | 'hi';

// Western (0-9) to Eastern Arabic/Urdu (۰-۹) mapping (U+06F0 - U+06F9)
const EN_TO_UR_DIGITS: Record<string, string> = {
  '0': '۰',
  '1': '۱',
  '2': '۲',
  '3': '۳',
  '4': '۴',
  '5': '۵',
  '6': '۶',
  '7': '۷',
  '8': '۸',
  '9': '۹',
};

// Urdu (۰-۹, U+06F0-U+06F9) and Arabic-Indic (٠-٩, U+0660-U+0669) to Western digits
const UR_AND_AR_TO_EN_DIGITS: Record<string, string> = {
  '۰': '0',
  '۱': '1',
  '۲': '2',
  '۳': '3',
  '۴': '4',
  '۵': '5',
  '۶': '6',
  '۷': '7',
  '۸': '8',
  '۹': '9',
  '٠': '0',
  '١': '1',
  '٢': '2',
  '٣': '3',
  '٤': '4',
  '٥': '5',
  '٦': '6',
  '٧': '7',
  '٨': '8',
  '٩': '9',
};

/**
 * Converts any ASCII digits in the string or number into Eastern Arabic/Urdu digits.
 * Also converts '%' to Arabic percent sign '٪' (U+066A).
 */
export function toUrduDigits(input: string | number | null | undefined): string {
  if (input === null || input === undefined) return '';
  const str = String(input);
  return str
    .replace(/[0-9]/g, char => EN_TO_UR_DIGITS[char] || char)
    .replace(/%/g, '٪');
}

/**
 * Converts any Urdu or Arabic digits into Western ASCII digits (0-9).
 * Also converts Arabic percent sign '٪' to '%'.
 */
export function toEnglishDigits(input: string | number | null | undefined): string {
  if (input === null || input === undefined) return '';
  const str = String(input);
  return str
    .replace(/[\u06F0-\u06F9\u0660-\u0669]/g, char => UR_AND_AR_TO_EN_DIGITS[char] || char)
    .replace(/٪/g, '%');
}

/**
 * Replaces digits and punctuation in text according to the selected language.
 */
export function formatText(
  text: string | number | null | undefined,
  lang: SupportedLanguage = 'en'
): string {
  if (text === null || text === undefined) return '';
  return lang === 'ur' ? toUrduDigits(text) : toEnglishDigits(text);
}

export interface FormatNumberOptions {
  useGrouping?: boolean;
  minimumFractionDigits?: number;
  maximumFractionDigits?: number;
}

/**
 * Formats a numeric value or numeric string with language-appropriate digits and grouping.
 */
export function formatNumber(
  value: number | string | null | undefined,
  lang: SupportedLanguage = 'en',
  options: FormatNumberOptions = { useGrouping: true }
): string {
  if (value === null || value === undefined || value === '') return '';

  const num = typeof value === 'number' ? value : parseFloat(toEnglishDigits(value));
  if (isNaN(num)) {
    return formatText(value, lang);
  }

  const formattedStd = num.toLocaleString('en-IN', {
    useGrouping: options.useGrouping ?? true,
    minimumFractionDigits: options.minimumFractionDigits,
    maximumFractionDigits: options.maximumFractionDigits,
  });

  if (lang === 'ur') {
    const withUrduSeparators = formattedStd.replace(/,/g, '،');
    return toUrduDigits(withUrduSeparators);
  }

  return formattedStd;
}

/**
 * Formats a percentage value.
 */
export function formatPercent(
  value: number | string | null | undefined,
  lang: SupportedLanguage = 'en',
  decimals: number = 1
): string {
  if (value === null || value === undefined || value === '') return '';

  const num = typeof value === 'number' ? value : parseFloat(toEnglishDigits(value));
  if (isNaN(num)) {
    return formatText(value, lang) + (lang === 'ur' ? '٪' : '%');
  }

  const hasFractions = num % 1 !== 0;
  const formattedNum = hasFractions ? num.toFixed(decimals) : num.toString();

  if (lang === 'ur') {
    return `${toUrduDigits(formattedNum)}٪`;
  }
  return `${formattedNum}%`;
}

export const OFFICIAL_CURRENCY_LABELS: Record<SupportedLanguage, string> = {
  en: 'Indian Rupee (INR)',
  hi: 'भारतीय रुपया (INR)',
  ur: 'بھارتی روپیہ (INR)',
};

/**
 * Formats currency values cleanly in Indian Rupee (INR / ₹) with Indian number grouping across English, Hindi, and Urdu.
 */
export function formatCurrency(
  amount: number | string | null | undefined,
  lang: SupportedLanguage = 'en',
  currency: string = 'INR'
): string {
  if (amount === null || amount === undefined || amount === '') return '';

  const formattedAmount = formatNumber(amount, lang, { useGrouping: true });
  const normalizedCurrency = (currency || 'INR').trim().toUpperCase();
  const sym = normalizedCurrency === 'INR' || normalizedCurrency === '₹' ? '₹' : currency;

  if (sym === '₹' || sym === '$') {
    return `${sym}${formattedAmount}`;
  }

  return `${sym} ${formattedAmount}`;
}

/**
 * Formats a date string or Date object with digits matching the selected language.
 */
export function formatDate(
  dateInput: string | Date | null | undefined,
  lang: SupportedLanguage = 'en'
): string {
  if (!dateInput) return '';
  let str = '';
  if (dateInput instanceof Date) {
    str = getKolkataCurrentDate(dateInput);
  } else {
    str = String(dateInput);
  }
  return formatText(str, lang);
}
