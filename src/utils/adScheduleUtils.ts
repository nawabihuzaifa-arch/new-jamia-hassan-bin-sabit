import { Advertisement, AdPlacement, AdConflict } from '../types';

export const INSTITUTION_TIMEZONE = 'Asia/Kolkata';

/**
 * Returns the current date in YYYY-MM-DD format based on the institution's timezone (Asia/Kolkata)
 */
export function getKolkataCurrentDate(dateObj: Date = new Date()): string {
  try {
    const formatter = new Intl.DateTimeFormat('en-CA', {
      timeZone: INSTITUTION_TIMEZONE,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    });
    return formatter.format(dateObj); // Returns YYYY-MM-DD
  } catch {
    // Fallback without UTC shift
    const y = dateObj.getFullYear();
    const m = String(dateObj.getMonth() + 1).padStart(2, '0');
    const d = String(dateObj.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }
}

/**
 * Returns the weekday name (e.g. 'Monday', 'Friday') in Asia/Kolkata (IST)
 */
export function getKolkataWeekday(dateInput?: Date | string): string {
  try {
    const dateObj =
      typeof dateInput === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(dateInput)
        ? new Date(`${dateInput}T12:00:00+05:30`)
        : dateInput instanceof Date
          ? dateInput
          : new Date();
    return new Intl.DateTimeFormat('en-US', {
      timeZone: INSTITUTION_TIMEZONE,
      weekday: 'long'
    }).format(dateObj);
  } catch {
    const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    return days[(dateInput instanceof Date ? dateInput : new Date()).getDay()];
  }
}

/**
 * Returns current year, month (1-12), and day (1-31) in Asia/Kolkata
 */
export function getKolkataDateParts(dateObj: Date = new Date()): { year: number; month: number; day: number } {
  const dateStr = getKolkataCurrentDate(dateObj);
  const [yearStr, monthStr, dayStr] = dateStr.split('-');
  return {
    year: parseInt(yearStr, 10),
    month: parseInt(monthStr, 10),
    day: parseInt(dayStr, 10)
  };
}

/**
 * Accurately determines if a year is a leap year
 */
export function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || (year % 400 === 0);
}

/**
 * Returns the exact number of days in any given month and year (handling leap years)
 * @param year e.g. 2026, 2028
 * @param month 1-12
 */
export function getDaysInMonth(year: number, month: number): number {
  if (month < 1 || month > 12) {
    throw new Error(`Invalid month: ${month}. Must be between 1 and 12.`);
  }
  // Month is 1-indexed; new Date(year, month, 0) gives the last day of month
  return new Date(year, month, 0).getDate();
}

export interface MonthlyRotationPeriods {
  year: number;
  month: number;
  daysInMonth: number;
  slot1: {
    slotNumber: 1;
    labelEn: string;
    labelUr: string;
    startDay: number;
    endDay: number;
    startDate: string; // YYYY-MM-DD
    endDate: string;   // YYYY-MM-DD
  };
  slot2: {
    slotNumber: 2;
    labelEn: string;
    labelUr: string;
    startDay: number;
    endDay: number;
    startDate: string;
    endDate: string;
  };
  slot3: {
    slotNumber: 3;
    labelEn: string;
    labelUr: string;
    startDay: number;
    endDay: number;
    startDate: string;
    endDate: string;
  };
}

/**
 * Generates the 3 standard monthly rotation periods for any month:
 * Slot 1: 1st through 10th
 * Slot 2: 11th through 20th
 * Slot 3: 21st through actual last calendar day (28, 29, 30, or 31)
 */
export function getMonthlyRotationPeriods(year: number, month: number): MonthlyRotationPeriods {
  const daysInMonth = getDaysInMonth(year, month);
  const pad = (n: number) => (n < 10 ? `0${n}` : `${n}`);
  const mStr = pad(month);

  return {
    year,
    month,
    daysInMonth,
    slot1: {
      slotNumber: 1,
      labelEn: `1st to 10th ${getMonthName(month)} (10 Days)`,
      labelUr: `۱ تا ۱۰ ${getMonthNameUr(month)} (۱۰ دن)`,
      startDay: 1,
      endDay: 10,
      startDate: `${year}-${mStr}-01`,
      endDate: `${year}-${mStr}-10`
    },
    slot2: {
      slotNumber: 2,
      labelEn: `11th to 20th ${getMonthName(month)} (10 Days)`,
      labelUr: `۱۱ تا ۲۰ ${getMonthNameUr(month)} (۱۰ دن)`,
      startDay: 11,
      endDay: 20,
      startDate: `${year}-${mStr}-11`,
      endDate: `${year}-${mStr}-20`
    },
    slot3: {
      slotNumber: 3,
      labelEn: `21st to ${daysInMonth}th ${getMonthName(month)} (${daysInMonth - 20} Days)`,
      labelUr: `۲۱ تا ${daysInMonth} ${getMonthNameUr(month)} (${daysInMonth - 20} دن)`,
      startDay: 21,
      endDay: daysInMonth,
      startDate: `${year}-${mStr}-21`,
      endDate: `${year}-${mStr}-${pad(daysInMonth)}`
    }
  };
}

export function getMonthName(month: number): string {
  const names = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];
  return names[month - 1] || `Month ${month}`;
}

export function getMonthNameUr(month: number): string {
  const names = [
    'جنوری', 'فروری', 'مارچ', 'اپریل', 'مئی', 'جون',
    'جولائی', 'اگست', 'ستمبر', 'اکتوبر', 'نومبر', 'دسمبر'
  ];
  return names[month - 1] || `ماہ ${month}`;
}

/**
 * Computes an advertisement's real-time dynamic status based on the current date in Asia/Kolkata
 */
export function getComputedAdStatus(
  ad: Advertisement,
  currentDateStr: string = getKolkataCurrentDate()
): 'active' | 'upcoming' | 'expired' | 'paused' {
  if (ad.status === 'paused') {
    return 'paused';
  }

  if (currentDateStr < ad.start_date) {
    return 'upcoming';
  }

  if (currentDateStr > ad.end_date) {
    return 'expired';
  }

  return 'active';
}

/**
 * Detects overlapping date ranges for advertisements scheduled in the same placement.
 * Returns array of conflicts for the President to review.
 */
export function detectAdConflicts(ads: Advertisement[]): AdConflict[] {
  const conflicts: AdConflict[] = [];
  const activeOrUpcoming = ads.filter(a => a.status !== 'paused' && a.status !== 'expired');

  for (let i = 0; i < activeOrUpcoming.length; i++) {
    for (let j = i + 1; j < activeOrUpcoming.length; j++) {
      const a1 = activeOrUpcoming[i];
      const a2 = activeOrUpcoming[j];

      // Check placement overlap
      const samePlacement = 
        a1.placement === 'all' || 
        a2.placement === 'all' || 
        a1.placement === a2.placement;

      if (!samePlacement) continue;

      // Check date range overlap: start1 <= end2 && start2 <= end1
      if (a1.start_date <= a2.end_date && a2.start_date <= a1.end_date) {
        const overlapStart = a1.start_date > a2.start_date ? a1.start_date : a2.start_date;
        const overlapEnd = a1.end_date < a2.end_date ? a1.end_date : a2.end_date;

        conflicts.push({
          ad1Id: a1.id,
          ad1Title: a1.title,
          ad2Id: a2.id,
          ad2Title: a2.title,
          placement: a1.placement === 'all' ? a2.placement : a1.placement,
          overlapStart,
          overlapEnd
        });
      }
    }
  }

  return conflicts;
}

/**
 * Calculates active days duration of an advertisement
 */
export function calculateAdDurationDays(startDate: string, endDate: string): number {
  try {
    const s = new Date(startDate).getTime();
    const e = new Date(endDate).getTime();
    if (isNaN(s) || isNaN(e) || e < s) return 1;
    return Math.max(1, Math.round((e - s) / (1000 * 3600 * 24)) + 1);
  } catch (err) {
    return 1;
  }
}

/**
 * Calculates Click-Through Rate (CTR) percentage
 */
export function calculateCTR(clicks: number = 0, impressions: number = 0): number {
  if (!impressions || impressions <= 0) return 0;
  return Number(((clicks / impressions) * 100).toFixed(1));
}
