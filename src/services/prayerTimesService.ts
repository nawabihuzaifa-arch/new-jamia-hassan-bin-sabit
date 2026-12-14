import {
  Coordinates,
  CalculationMethod,
  CalculationParameters,
  Madhab,
  HighLatitudeRule,
  PrayerTimes,
  Prayer
} from 'adhan';
import {
  PrayerLocation,
  PrayerCalculationSettings,
  PrayerDayTimings,
  PrayerCalculationMethodKey,
  VerifiedPrayerTimetableEntry
} from '../types';
import { getDaysInMonth, getKolkataDateParts, getKolkataWeekday, INSTITUTION_TIMEZONE } from '../utils/adScheduleUtils';

export interface CalculationMethodDoc {
  key: PrayerCalculationMethodKey;
  name_en: string;
  name_hi: string;
  name_ur: string;
  fajrAngle: string;
  ishaAngleOrInterval: string;
  isAstronomicalEstimateForDeoband?: boolean;
  note_en: string;
  note_hi: string;
  note_ur: string;
}

/**
 * Honest scholarly & technical documentation regarding Darul Uloom Deoband prayer methodology:
 * Official portal (darululoom-deoband.com) publishes Hanafi Fiqh rulings (Mithlain Asr shadow ratio,
 * Subh Sadiq & Shafaq al-Abyad definitions) rather than a machine-readable official solar angle specification.
 * Therefore, any astronomical output MUST be clearly distinguished as an Estimated Calculation unless
 * superseded by a President-verified local / printed calendar entry.
 */
export const DEOBAND_METHODOLOGY_RESEARCH_STATUS = {
  methodLabel: 'Darul Uloom Deoband — India Prayer Time Method',
  officialWebsiteChecked: 'darululoom-deoband.com (Institutional portal & Darul Ifta fatwas)',
  verifiedOfficialAspects: [
    'Hanafi Asr shadow length (Mithlain / 2x object height plus noon shadow)',
    'True dawn (Subh Sadiq) for Fajr / end of Sehri',
    'Complete disappearance of twilight (Shafaq) for Isha',
    'Local solar meridian (Zawal) for Dhuhr and true sunset for Maghrib / Iftar',
    'Separation between Shariah prayer start times (Awqat-e-Shuru) and Mosque Jama’at (Iqamah) timings'
  ],
  unverifiedOfficialAspects: [
    'Exact official numerical solar depression angle (e.g., whether 18°/18° or another horizon rule is strictly enforced across every season in the printed Deoband Naqsha-e-Awqat)',
    'Official seasonal precaution minute offsets (Ihtiyat) published in printed Darul Uloom Deoband Awqat charts'
  ],
  astronomicalEstimateBaseline: '18° Fajr / 18° Isha South Asian astronomical twilight model + Hanafi Asr (2x)'
};

export const PRAYER_CALCULATION_METHOD_DOCS: Record<PrayerCalculationMethodKey, CalculationMethodDoc> = {
  DarulUloomDeobandIndia: {
    key: 'DarulUloomDeobandIndia',
    name_en: 'Darul Uloom Deoband — India Prayer Time Method',
    name_hi: 'दारुल उलूम देवबंद — भारतीय नमाज़ समय पद्धति',
    name_ur: 'دارالعلوم دیوبند — بھارتی نظامِ اوقاتِ نماز',
    fajrAngle: 'Estimate baseline: 18° (Unverified vs official printed Deoband Jantari)',
    ishaAngleOrInterval: 'Estimate baseline: 18° (Unverified vs official printed Deoband Jantari)',
    isAstronomicalEstimateForDeoband: true,
    note_en:
      'Follows Indian Hanafi jurisprudence (Mithlain Asr). Official darululoom-deoband.com does not publish machine-readable twilight angles; therefore unverified solar outputs are strictly marked as Estimated (Astronomical) until replaced by a President-verified calendar entry.',
    note_hi:
      'भारतीय हनफ़ी फ़िक़्ह (मिस्लैन अस्र) पर आधारित। आधिकारिक देवबंद पोर्टल पर डिजिटल सौर कोण मानक प्रकाशित न होने के कारण खगोलीय परिणाम केवल "अनुमानित" के रूप में दिखाए जाते हैं जब तक अध्यक्ष द्वारा सत्यापित कैलेंडर प्रविष्टि प्रकाशित न हो।',
    note_ur:
      'بھارتی فقہِ حنفی (مثلینِ عصر) کے مطابق۔ دارالعلوم دیوبند کی سرکاری ویب سائٹ پر مطبوعہ تقویم کے عددی فلکیاتی زوایا شائع نہ ہونے کے باعث خودکار اوقات محض تخمینی (Estimated) شمار ہوتے ہیں جب تک صدرِ جامعہ مصدقہ تقویم شامل نہ فرمائیں۔'
  },
  MuslimWorldLeague: {
    key: 'MuslimWorldLeague',
    name_en: 'Muslim World League (MWL)',
    name_hi: 'मुस्लिम वर्ल्ड लीग (MWL)',
    name_ur: 'رابطہ عالمِ اسلامی (MWL)',
    fajrAngle: '18°',
    ishaAngleOrInterval: '17°',
    note_en: 'Global standard twilight angles used internationally.',
    note_hi: 'अंतर्राष्ट्रीय समय-सारिणी और विश्वव्यापी इस्लामी केंद्रों का मानक।',
    note_ur: 'عالمی سطح پر رابطہ عالمِ اسلامی کا مقررہ حسابِ اوقات۔'
  },
  MoonsightingCommittee: {
    key: 'MoonsightingCommittee',
    name_en: 'Moonsighting Committee Worldwide',
    name_hi: 'मूनसाइटिंग कमेटी (Moonsighting)',
    name_ur: 'مون سائٹنگ کمیٹی ورلڈ وائیڈ',
    fajrAngle: '18° (seasonal Shafaq curve)',
    ishaAngleOrInterval: '18°',
    note_en: 'Applies latitude-aware seasonal twilight curve adjustments.',
    note_hi: 'अक्षांश के अनुसार मौसमी संध्या व भोर समायोजन।',
    note_ur: 'موسم اور عرض البلد کے لحاظ سے شفقِ ابیض/احمر کی ترتیب۔'
  },
  UmmAlQura: {
    key: 'UmmAlQura',
    name_en: 'Umm al-Qura University, Makkah',
    name_hi: 'उम्म अल-क़ुरा विश्वविद्यालय, मक्का',
    name_ur: 'جامعہ ام القریٰ، مکہ مکرمہ',
    fajrAngle: '18.5°',
    ishaAngleOrInterval: '90 min after Maghrib',
    note_en: 'Saudi Arabian calendar convention (90 min post-Maghrib for Isha).',
    note_hi: 'सऊदी अरब कैलेंडर मानक (मग़रिब के 90 मिनट बाद ईशा)।',
    note_ur: 'سعودی عرب و ام القریٰ کا تقویمی معیار (مغرب کے ۹۰ منٹ بعد عشاء)۔'
  },
  Egyptian: {
    key: 'Egyptian',
    name_en: 'Egyptian General Authority of Survey',
    name_hi: 'मिस्र सामान्य सर्वेक्षण प्राधिकरण',
    name_ur: 'مصری جنرل اتھارٹی آف سروے',
    fajrAngle: '19.5°',
    ishaAngleOrInterval: '17.5°',
    note_en: 'Conservative dawn/dusk depression angles used in Egypt & North Africa.',
    note_hi: 'मिस्र और उत्तरी अफ़्रीक़ा में प्रयुक्त मानक कोण।',
    note_ur: 'مصر اور افریقی ممالک میں مستعمل معیار۔'
  },
  NorthAmerica: {
    key: 'NorthAmerica',
    name_en: 'ISNA (Islamic Society of North America)',
    name_hi: 'ISNA मानक',
    name_ur: 'اسلامک سوسائٹی آف نارتھ امریکہ (ISNA)',
    fajrAngle: '15°',
    ishaAngleOrInterval: '15°',
    note_en: '15° depression angle convention for higher latitudes.',
    note_hi: 'उच्च अक्षांश क्षेत्रों के लिए 15° कोण मानक।',
    note_ur: 'بلند عرض البلد علاقوں کے لیے ۱۵ ڈگری کا معیار۔'
  }
};

export function normalizeCalculationMethodKey(rawMethod?: string | null): PrayerCalculationMethodKey {
  const m = (rawMethod || '').trim();
  if (
    m === 'DarulUloomDeobandIndia' ||
    m === 'MuslimWorldLeague' ||
    m === 'MoonsightingCommittee' ||
    m === 'UmmAlQura' ||
    m === 'Egyptian' ||
    m === 'NorthAmerica'
  ) {
    return m;
  }
  // Automatically migrate any legacy saved method selection (e.g. 'Karachi') to Darul Uloom Deoband — India
  return 'DarulUloomDeobandIndia';
}

export function buildCalculationParams(settings: PrayerCalculationSettings): CalculationParameters {
  const method = normalizeCalculationMethodKey(settings.calculation_method);
  let params: CalculationParameters;

  switch (method) {
    case 'MuslimWorldLeague':
      params = CalculationMethod.MuslimWorldLeague();
      break;
    case 'MoonsightingCommittee':
      params = CalculationMethod.MoonsightingCommittee();
      break;
    case 'UmmAlQura':
      params = CalculationMethod.UmmAlQura();
      break;
    case 'Egyptian':
      params = CalculationMethod.Egyptian();
      break;
    case 'NorthAmerica':
      params = CalculationMethod.NorthAmerica();
      break;
    case 'DarulUloomDeobandIndia':
    default:
      // Neutral astronomical solver baseline (18° Fajr / 18° Isha) explicitly framed as an Estimate
      // for India Hanafi schedules when no verified printed Deoband calendar entry exists.
      params = CalculationMethod.Other();
      params.fajrAngle = 18;
      params.ishaAngle = 18;
      break;
  }

  // Enforce Hanafi Asr by default; only allow Shafi override if President explicitly authorized it
  const allowOverride = settings.allow_asr_juristic_override === true;
  params.madhab = allowOverride && settings.asr_method === 'Shafi' ? Madhab.Shafi : Madhab.Hanafi;

  if (settings.high_latitude_rule === 'SeventhOfTheNight') {
    params.highLatitudeRule = HighLatitudeRule.SeventhOfTheNight;
  } else if (settings.high_latitude_rule === 'TwilightAngle') {
    params.highLatitudeRule = HighLatitudeRule.TwilightAngle;
  } else {
    params.highLatitudeRule = HighLatitudeRule.MiddleOfTheNight;
  }

  params.adjustments = {
    fajr: Number(settings.adjustments?.fajr || 0),
    sunrise: Number(settings.adjustments?.sunrise || 0),
    dhuhr: Number(settings.adjustments?.dhuhr || 0),
    asr: Number(settings.adjustments?.asr || 0),
    maghrib: Number(settings.adjustments?.maghrib || 0),
    isha: Number(settings.adjustments?.isha || 0)
  };

  return params;
}

export function validateLocationCoordinates(location?: PrayerLocation | null): { valid: boolean; error?: string } {
  if (!location) {
    return { valid: false, error: 'Selected prayer location record is missing.' };
  }
  if (
    typeof location.latitude !== 'number' ||
    typeof location.longitude !== 'number' ||
    !Number.isFinite(location.latitude) ||
    !Number.isFinite(location.longitude)
  ) {
    return { valid: false, error: `Invalid coordinates for location "${location.city}".` };
  }
  if (location.latitude < -90 || location.latitude > 90 || location.longitude < -180 || location.longitude > 180) {
    return {
      valid: false,
      error: `Geographical coordinates out of range (${location.latitude}, ${location.longitude}) for "${location.city}".`
    };
  }
  return { valid: true };
}

export function formatPrayerClockTime(date: Date, timezone: string = INSTITUTION_TIMEZONE): string {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) {
    return '—';
  }
  try {
    return new Intl.DateTimeFormat('en-IN', {
      timeZone: timezone || INSTITUTION_TIMEZONE,
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    }).format(date);
  } catch {
    return '—';
  }
}

function buildCalendarDateAnchor(year: number, month: number, day: number): Date {
  return new Date(Date.UTC(year, month - 1, day, 6, 30, 0));
}

export function calculateDayPrayerTimes(
  location: PrayerLocation | null | undefined,
  settings: PrayerCalculationSettings,
  dateOrParts?: Date | { year: number; month: number; day: number }
): { ok: true; timings: PrayerDayTimings } | { ok: false; error: string } {
  const coordCheck = validateLocationCoordinates(location);
  if (!coordCheck.valid || !location) {
    return { ok: false, error: coordCheck.error || 'Unavailable prayer location.' };
  }

  try {
    const parts =
      dateOrParts && 'year' in dateOrParts
        ? dateOrParts
        : getKolkataDateParts(dateOrParts instanceof Date ? dateOrParts : new Date());

    const pad = (n: number) => (n < 10 ? `0${n}` : `${n}`);
    const dateIso = `${parts.year}-${pad(parts.month)}-${pad(parts.day)}`;
    const anchorDate = buildCalendarDateAnchor(parts.year, parts.month, parts.day);

    const coords = new Coordinates(location.latitude, location.longitude);
    const params = buildCalculationParams(settings);
    const pt = new PrayerTimes(coords, anchorDate, params);

    const sehriOffsetMins = Math.max(0, Number(settings.sehri_imsak_offset_minutes ?? 10));
    const iftarOffsetMins = Math.max(0, Number(settings.iftar_offset_minutes ?? 0));

    const sehriImsak = new Date(pt.fajr.getTime() - sehriOffsetMins * 60 * 1000);
    const sehriEndsFajr = pt.fajr;
    const iftar = new Date(pt.maghrib.getTime() + iftarOffsetMins * 60 * 1000);

    const tz = location.timezone || INSTITUTION_TIMEZONE;
    const weekday = getKolkataWeekday(dateIso);

    return {
      ok: true,
      timings: {
        date_iso: dateIso,
        weekday,
        is_friday: weekday === 'Friday',
        fajr: pt.fajr,
        sunrise: pt.sunrise,
        dhuhr: pt.dhuhr,
        asr: pt.asr,
        maghrib: pt.maghrib,
        isha: pt.isha,
        sehri_imsak: sehriImsak,
        sehri_ends_fajr: sehriEndsFajr,
        iftar,
        formatted: {
          fajr: formatPrayerClockTime(pt.fajr, tz),
          sunrise: formatPrayerClockTime(pt.sunrise, tz),
          dhuhr: formatPrayerClockTime(pt.dhuhr, tz),
          asr: formatPrayerClockTime(pt.asr, tz),
          maghrib: formatPrayerClockTime(pt.maghrib, tz),
          isha: formatPrayerClockTime(pt.isha, tz),
          sehri_imsak: formatPrayerClockTime(sehriImsak, tz),
          sehri_ends_fajr: formatPrayerClockTime(sehriEndsFajr, tz),
          iftar: formatPrayerClockTime(iftar, tz)
        }
      }
    };
  } catch (err: any) {
    return {
      ok: false,
      error: `Prayer time calculation unavailable: ${err?.message || 'astronomical solver error'}.`
    };
  }
}

export type ResolvedDaySourceKind = 'verified_calendar' | 'astronomical_estimate';

export type ResolvedDayPrayerResult =
  | {
      ok: true;
      sourceKind: ResolvedDaySourceKind;
      date_iso: string;
      weekday: string;
      is_friday: boolean;
      formatted: PrayerDayTimings['formatted'];
      verifiedEntry?: VerifiedPrayerTimetableEntry;
      calculatedTimings?: PrayerDayTimings;
    }
  | {
      ok: false;
      missingVerifiedCalendarOnly?: boolean;
      error: string;
    };

/**
 * Resolves daily prayer START times cleanly separating:
 * - 'verified_calendar': President-imported/entered official calendar entry for that exact city + date
 * - 'astronomical_estimate': Calculated estimate via astronomical ephemeris (never mislabeled as verified)
 */
export function resolveDayPrayerPresentation(
  location: PrayerLocation | null | undefined,
  settings: PrayerCalculationSettings,
  dateOrParts?: Date | { year: number; month: number; day: number },
  verifiedEntries: VerifiedPrayerTimetableEntry[] = []
): ResolvedDayPrayerResult {
  const coordCheck = validateLocationCoordinates(location);
  if (!coordCheck.valid || !location) {
    return { ok: false, error: coordCheck.error || 'Selected location coordinates unavailable.' };
  }

  const parts =
    dateOrParts && 'year' in dateOrParts
      ? dateOrParts
      : getKolkataDateParts(dateOrParts instanceof Date ? dateOrParts : new Date());
  const pad = (n: number) => (n < 10 ? `0${n}` : `${n}`);
  const dateIso = `${parts.year}-${pad(parts.month)}-${pad(parts.day)}`;
  const weekday = getKolkataWeekday(dateIso);
  const isFriday = weekday === 'Friday';

  const mode = settings.timetable_mode || 'hybrid_verified_first';
  const matchedVerified =
    mode !== 'calculated_estimate_only'
      ? verifiedEntries.find(
          e =>
            e.is_active &&
            e.status === 'published' &&
            e.location_id === location.id &&
            e.date_iso === dateIso
        )
      : undefined;

  if (matchedVerified) {
    return {
      ok: true,
      sourceKind: 'verified_calendar',
      date_iso: dateIso,
      weekday,
      is_friday: isFriday,
      verifiedEntry: matchedVerified,
      formatted: {
        fajr: matchedVerified.fajr,
        sunrise: matchedVerified.sunrise,
        dhuhr: matchedVerified.dhuhr,
        asr: matchedVerified.asr,
        maghrib: matchedVerified.maghrib,
        isha: matchedVerified.isha,
        sehri_imsak: matchedVerified.sehri_ends || matchedVerified.fajr,
        sehri_ends_fajr: matchedVerified.sehri_ends || matchedVerified.fajr,
        iftar: matchedVerified.iftar || matchedVerified.maghrib
      }
    };
  }

  if (mode === 'verified_calendar_only') {
    return {
      ok: false,
      missingVerifiedCalendarOnly: true,
      error: `Verified Calendar Only mode is enabled, and no President-verified timetable entry is published for ${location.city} on ${dateIso}.`
    };
  }

  const calc = calculateDayPrayerTimes(location, settings, parts);
  if (!calc.ok) {
    return { ok: false, error: 'error' in calc ? calc.error : 'Prayer timing calculation failed.' };
  }

  return {
    ok: true,
    sourceKind: 'astronomical_estimate',
    date_iso: calc.timings.date_iso,
    weekday: calc.timings.weekday,
    is_friday: calc.timings.is_friday,
    formatted: calc.timings.formatted,
    calculatedTimings: calc.timings
  };
}

export function calculateMonthlyPrayerTimetable(
  location: PrayerLocation | null | undefined,
  settings: PrayerCalculationSettings,
  year: number,
  month: number,
  verifiedEntries: VerifiedPrayerTimetableEntry[] = []
):
  | {
      ok: true;
      days: Array<
        PrayerDayTimings & {
          sourceKind: ResolvedDaySourceKind;
          verifiedEntry?: VerifiedPrayerTimetableEntry;
        }
      >;
    }
  | { ok: false; error: string } {
  const coordCheck = validateLocationCoordinates(location);
  if (!coordCheck.valid || !location) {
    return { ok: false, error: coordCheck.error || 'Selected location coordinates unavailable.' };
  }
  if (month < 1 || month > 12 || year < 1900 || year > 2200) {
    return { ok: false, error: 'Invalid month or year for monthly timetable.' };
  }

  const totalDays = getDaysInMonth(year, month);
  const days: Array<
    PrayerDayTimings & {
      sourceKind: ResolvedDaySourceKind;
      verifiedEntry?: VerifiedPrayerTimetableEntry;
    }
  > = [];

  for (let d = 1; d <= totalDays; d += 1) {
    const calc = calculateDayPrayerTimes(location, settings, { year, month, day: d });
    if (!calc.ok) {
      return { ok: false, error: 'error' in calc ? calc.error : 'Prayer timing calculation error.' };
    }
    const resolved = resolveDayPrayerPresentation(location, settings, { year, month, day: d }, verifiedEntries);
    if (resolved.ok) {
      days.push({
        ...calc.timings,
        formatted: resolved.formatted,
        sourceKind: resolved.sourceKind,
        verifiedEntry: resolved.verifiedEntry
      });
    } else if ('missingVerifiedCalendarOnly' in resolved && resolved.missingVerifiedCalendarOnly) {
      days.push({
        ...calc.timings,
        formatted: {
          fajr: '—',
          sunrise: '—',
          dhuhr: '—',
          asr: '—',
          maghrib: '—',
          isha: '—',
          sehri_imsak: '—',
          sehri_ends_fajr: '—',
          iftar: '—'
        },
        sourceKind: 'verified_calendar'
      });
    } else {
      return { ok: false, error: 'error' in resolved ? resolved.error : 'Prayer timing resolution error.' };
    }
  }

  return { ok: true, days };
}

const PRAYER_TIME_PATTERN = /^(?:(?:0?[1-9]|1[0-2]):[0-5]\d\s?(?:AM|PM)|(?:[01]?\d|2[0-3]):[0-5]\d)$/i;

export function isValidPrayerTimeString(value?: string | null): boolean {
  if (!value || typeof value !== 'string') return false;
  return PRAYER_TIME_PATTERN.test(value.trim());
}

/**
 * Parses CSV or JSON verified timetable rows for President bulk import.
 * CSV expected columns (with header): date_iso,fajr,sunrise,dhuhr,asr,maghrib,isha[,sehri_ends,iftar,source_name,source_reference,verification_notes,status]
 */
export function parseVerifiedTimetableImport(
  rawText: string,
  targetLocation: PrayerLocation,
  defaultSourceName: string,
  defaultSourceRef: string,
  verifiedBy: string
): { success: true; entries: Omit<VerifiedPrayerTimetableEntry, 'id' | 'verified_at'>[] } | { success: false; error: string } {
  const trimmed = (rawText || '').trim();
  if (!trimmed) {
    return { success: false, error: 'Import payload cannot be empty.' };
  }
  if (!targetLocation?.id?.trim() || !targetLocation?.city?.trim()) {
    return { success: false, error: 'A valid target city/location record is required.' };
  }
  if (!defaultSourceName || defaultSourceName.trim().length < 3) {
    return { success: false, error: 'Authoritative source name (min 3 chars) is required for verified calendar import.' };
  }
  if (!verifiedBy || verifiedBy.trim().length < 3) {
    return { success: false, error: 'Verified-by President identity is required for verified calendar import.' };
  }

  try {
    if (trimmed.startsWith('[') || trimmed.startsWith('{')) {
      const parsed = JSON.parse(trimmed);
      const list = Array.isArray(parsed) ? parsed : [parsed];
      if (list.length === 0) {
        return { success: false, error: 'JSON import array cannot be empty.' };
      }
      const out: Omit<VerifiedPrayerTimetableEntry, 'id' | 'verified_at'>[] = [];
      for (let i = 0; i < list.length; i += 1) {
        const item = list[i];
        const dateIso = String(item?.date_iso || '').trim();
        if (!/^\d{4}-\d{2}-\d{2}$/.test(dateIso)) {
          return { success: false, error: `Row ${i + 1}: Valid YYYY-MM-DD date_iso is required.` };
        }
        const slots = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'] as const;
        for (const s of slots) {
          if (!isValidPrayerTimeString(item?.[s] ? String(item[s]) : '')) {
            return {
              success: false,
              error: `Row ${i + 1} (${dateIso}): Invalid or missing ${s} time (expected e.g. "05:12 AM" or "17:27").`
            };
          }
        }
        if (item?.sehri_ends && !isValidPrayerTimeString(String(item.sehri_ends))) {
          return { success: false, error: `Row ${i + 1} (${dateIso}): Invalid sehri_ends time format.` };
        }
        if (item?.iftar && !isValidPrayerTimeString(String(item.iftar))) {
          return { success: false, error: `Row ${i + 1} (${dateIso}): Invalid iftar time format.` };
        }

        const status: 'draft' | 'published' = item?.status === 'draft' ? 'draft' : 'published';
        const rowSourceName = String(item?.source_name || defaultSourceName).trim();
        const rowSourceRef = String(item?.source_reference || defaultSourceRef || '').trim();
        const rowVerifier = String(item?.verified_by || verifiedBy).trim();

        if (status === 'published') {
          if (rowSourceName.length < 3) {
            return { success: false, error: `Row ${i + 1} (${dateIso}): Published entry requires source_name.` };
          }
          if (rowSourceRef.length < 3) {
            return {
              success: false,
              error: `Row ${i + 1} (${dateIso}): Published verified entry requires source_reference (edition/page/stamp reference).`
            };
          }
          if (rowVerifier.length < 3) {
            return { success: false, error: `Row ${i + 1} (${dateIso}): Published entry requires verified_by identity.` };
          }
        }

        out.push({
          location_id: item?.location_id ? String(item.location_id).trim() : targetLocation.id,
          city: item?.city ? String(item.city).trim() : targetLocation.city,
          date_iso: dateIso,
          fajr: String(item.fajr).trim(),
          sunrise: String(item.sunrise).trim(),
          dhuhr: String(item.dhuhr).trim(),
          asr: String(item.asr).trim(),
          maghrib: String(item.maghrib).trim(),
          isha: String(item.isha).trim(),
          sehri_ends: item.sehri_ends ? String(item.sehri_ends).trim() : String(item.fajr).trim(),
          iftar: item.iftar ? String(item.iftar).trim() : String(item.maghrib).trim(),
          source_name: rowSourceName,
          source_reference: rowSourceRef,
          verification_notes: String(item?.verification_notes || '').trim(),
          verified_by: rowVerifier,
          status,
          is_active: item?.is_active !== false
        });
      }
      return { success: true, entries: out };
    }

    // CSV mode
    const lines = trimmed
      .split(/\r?\n/)
      .map(l => l.trim())
      .filter(Boolean);
    if (lines.length < 2) {
      return {
        success: false,
        error: 'CSV import requires a header row and at least one data row (date_iso,fajr,sunrise,dhuhr,asr,maghrib,isha).'
      };
    }

    const headers = lines[0].split(',').map(h => h.trim().toLowerCase());
    const idx = (col: string) => headers.indexOf(col);
    const reqCols = ['date_iso', 'fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'];
    for (const c of reqCols) {
      if (idx(c) === -1) {
        return { success: false, error: `CSV missing required header column "${c}".` };
      }
    }

    const entries: Omit<VerifiedPrayerTimetableEntry, 'id' | 'verified_at'>[] = [];
    for (let r = 1; r < lines.length; r += 1) {
      const cols = lines[r].split(',').map(c => c.trim());
      const dateIso = cols[idx('date_iso')] || '';
      if (!/^\d{4}-\d{2}-\d{2}$/.test(dateIso)) {
        return { success: false, error: `CSV line ${r + 1}: Invalid date_iso "${dateIso}". Expected YYYY-MM-DD.` };
      }
      const fajr = cols[idx('fajr')] || '';
      const sunrise = cols[idx('sunrise')] || '';
      const dhuhr = cols[idx('dhuhr')] || '';
      const asr = cols[idx('asr')] || '';
      const maghrib = cols[idx('maghrib')] || '';
      const isha = cols[idx('isha')] || '';
      const slotMap = { fajr, sunrise, dhuhr, asr, maghrib, isha };
      for (const [slotName, slotVal] of Object.entries(slotMap)) {
        if (!isValidPrayerTimeString(slotVal)) {
          return {
            success: false,
            error: `CSV line ${r + 1} (${dateIso}): Invalid or missing ${slotName} time "${slotVal}".`
          };
        }
      }

      const rawStatus = idx('status') >= 0 ? (cols[idx('status')] || '').toLowerCase() : 'published';
      const status: 'draft' | 'published' = rawStatus === 'draft' ? 'draft' : 'published';
      const rowSourceName = (idx('source_name') >= 0 && cols[idx('source_name')]) || defaultSourceName.trim();
      const rowSourceRef = (idx('source_reference') >= 0 && cols[idx('source_reference')]) || defaultSourceRef.trim();
      const rowVerifier = (idx('verified_by') >= 0 && cols[idx('verified_by')]) || verifiedBy.trim();

      if (status === 'published') {
        if (rowSourceName.length < 3) {
          return { success: false, error: `CSV line ${r + 1} (${dateIso}): Published entry requires source_name.` };
        }
        if (rowSourceRef.length < 3) {
          return {
            success: false,
            error: `CSV line ${r + 1} (${dateIso}): Published verified entry requires source_reference.`
          };
        }
        if (rowVerifier.length < 3) {
          return { success: false, error: `CSV line ${r + 1} (${dateIso}): Published entry requires verified_by identity.` };
        }
      }

      const sehriEnds = idx('sehri_ends') >= 0 && cols[idx('sehri_ends')] ? cols[idx('sehri_ends')] : fajr;
      const iftar = idx('iftar') >= 0 && cols[idx('iftar')] ? cols[idx('iftar')] : maghrib;
      if (!isValidPrayerTimeString(sehriEnds) || !isValidPrayerTimeString(iftar)) {
        return { success: false, error: `CSV line ${r + 1} (${dateIso}): Invalid sehri_ends or iftar time format.` };
      }

      entries.push({
        location_id: (idx('location_id') >= 0 && cols[idx('location_id')]) || targetLocation.id,
        city: (idx('city') >= 0 && cols[idx('city')]) || targetLocation.city,
        date_iso: dateIso,
        fajr,
        sunrise,
        dhuhr,
        asr,
        maghrib,
        isha,
        sehri_ends: sehriEnds,
        iftar,
        source_name: rowSourceName,
        source_reference: rowSourceRef,
        verification_notes: (idx('verification_notes') >= 0 && cols[idx('verification_notes')]) || '',
        verified_by: rowVerifier,
        status,
        is_active: true
      });
    }
    return { success: true, entries };
  } catch (err: any) {
    return { success: false, error: `Unable to parse import data: ${err?.message || 'malformed input'}` };
  }
}

export type PrayerSlotKey = 'fajr' | 'sunrise' | 'dhuhr' | 'asr' | 'maghrib' | 'isha';

export interface NextPrayerCountdownResult {
  ok: true;
  currentPrayer: PrayerSlotKey | 'none';
  nextPrayer: PrayerSlotKey;
  nextPrayerTime: Date;
  nextPrayerFormatted: string;
  remainingMs: number;
  countdownHHMMSS: string;
  isTomorrowFajr: boolean;
}

export function getNextPrayerCountdown(
  location: PrayerLocation | null | undefined,
  settings: PrayerCalculationSettings,
  now: Date = new Date()
): NextPrayerCountdownResult | { ok: false; error: string } {
  const coordCheck = validateLocationCoordinates(location);
  if (!coordCheck.valid || !location) {
    return { ok: false, error: coordCheck.error || 'Location unavailable.' };
  }

  try {
    const parts = getKolkataDateParts(now);
    const todayAnchor = buildCalendarDateAnchor(parts.year, parts.month, parts.day);
    const coords = new Coordinates(location.latitude, location.longitude);
    const params = buildCalculationParams(settings);
    const todayPT = new PrayerTimes(coords, todayAnchor, params);

    const order: { key: PrayerSlotKey; prayerEnum: (typeof Prayer)[keyof typeof Prayer]; date: Date }[] = [
      { key: 'fajr', prayerEnum: Prayer.Fajr, date: todayPT.fajr },
      { key: 'sunrise', prayerEnum: Prayer.Sunrise, date: todayPT.sunrise },
      { key: 'dhuhr', prayerEnum: Prayer.Dhuhr, date: todayPT.dhuhr },
      { key: 'asr', prayerEnum: Prayer.Asr, date: todayPT.asr },
      { key: 'maghrib', prayerEnum: Prayer.Maghrib, date: todayPT.maghrib },
      { key: 'isha', prayerEnum: Prayer.Isha, date: todayPT.isha }
    ];

    const tz = location.timezone || INSTITUTION_TIMEZONE;
    const upcomingToday = order.find(slot => slot.date.getTime() > now.getTime());

    let currentPrayer: PrayerSlotKey | 'none' = 'none';
    for (let i = order.length - 1; i >= 0; i -= 1) {
      if (order[i].date.getTime() <= now.getTime()) {
        currentPrayer = order[i].key;
        break;
      }
    }

    let nextPrayerKey: PrayerSlotKey;
    let nextPrayerTime: Date;
    let isTomorrowFajr = false;

    if (upcomingToday) {
      nextPrayerKey = upcomingToday.key;
      nextPrayerTime = upcomingToday.date;
    } else {
      const tomorrowUtc = new Date(todayAnchor.getTime() + 24 * 60 * 60 * 1000);
      const tParts = getKolkataDateParts(tomorrowUtc);
      const tomorrowPT = new PrayerTimes(
        coords,
        buildCalendarDateAnchor(tParts.year, tParts.month, tParts.day),
        params
      );
      nextPrayerKey = 'fajr';
      nextPrayerTime = tomorrowPT.fajr;
      isTomorrowFajr = true;
    }

    const remainingMs = Math.max(0, nextPrayerTime.getTime() - now.getTime());
    const totalSeconds = Math.floor(remainingMs / 1000);
    const hrs = Math.floor(totalSeconds / 3600);
    const mins = Math.floor((totalSeconds % 3600) / 60);
    const secs = totalSeconds % 60;
    const pad = (n: number) => (n < 10 ? `0${n}` : `${n}`);

    return {
      ok: true,
      currentPrayer,
      nextPrayer: nextPrayerKey,
      nextPrayerTime,
      nextPrayerFormatted: formatPrayerClockTime(nextPrayerTime, tz),
      remainingMs,
      countdownHHMMSS: `${pad(hrs)}:${pad(mins)}:${pad(secs)}`,
      isTomorrowFajr
    };
  } catch (err: any) {
    return {
      ok: false,
      error: `Unable to determine next prayer countdown: ${err?.message || 'calculation error'}.`
    };
  }
}

export function getGregorianDateDisplay(dateObj: Date = new Date(), language: 'en' | 'hi' | 'ur' = 'en'): string {
  const locale = language === 'ur' ? 'ur-IN' : language === 'hi' ? 'hi-IN' : 'en-IN';
  try {
    return new Intl.DateTimeFormat(locale, {
      timeZone: INSTITUTION_TIMEZONE,
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    }).format(dateObj);
  } catch {
    return dateObj.toISOString().slice(0, 10);
  }
}

export function getIslamicHijriDateDisplay(
  dateObj: Date = new Date(),
  language: 'en' | 'hi' | 'ur' = 'en'
): { available: boolean; formatted: string; notice?: string } {
  const baseLocale = language === 'ur' ? 'ur-IN' : language === 'hi' ? 'hi-IN' : 'en-TN';
  const calendarsToTry = [`${baseLocale}-u-ca-islamic-umalqura`, `${baseLocale}-u-ca-islamic-civil`];

  for (const loc of calendarsToTry) {
    try {
      const fmt = new Intl.DateTimeFormat(loc, {
        timeZone: INSTITUTION_TIMEZONE,
        day: 'numeric',
        month: 'long',
        year: 'numeric'
      });
      const resolved = fmt.resolvedOptions().calendar || '';
      if (resolved.includes('islamic')) {
        const text = fmt.format(dateObj);
        if (text && text.trim()) {
          return { available: true, formatted: text };
        }
      }
    } catch {
      // Try next calendar identifier
    }
  }

  return {
    available: false,
    formatted: '',
    notice:
      language === 'ur'
        ? 'اس براؤزر میں ہجری تقویم کی خودکار سہولت دستیاب نہیں ہے۔'
        : language === 'hi'
          ? 'इस ब्राउज़र में हिजरी तिथि रूपांतरण उपलब्ध नहीं है।'
          : 'Hijri calendar conversion unavailable in current runtime environment.'
  };
}
