import React, { useEffect, useMemo, useState } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { useAuth } from '../../context/AuthContext';
import { supabaseDataService } from '../../services/supabaseDataService';
import {
  MosqueJamaatSchedule,
  PrayerAnnouncement,
  PrayerCalculationSettings,
  PrayerLocation,
  VerifiedPrayerTimetableEntry
} from '../../types';
import {
  DEFAULT_PRAYER_CALCULATION_SETTINGS,
  INSTITUTION_DEFAULT_LOCATION_ID
} from '../../data/indianLocationsData';
import {
  calculateMonthlyPrayerTimetable,
  DEOBAND_METHODOLOGY_RESEARCH_STATUS,
  getGregorianDateDisplay,
  getIslamicHijriDateDisplay,
  getNextPrayerCountdown,
  normalizeCalculationMethodKey,
  PRAYER_CALCULATION_METHOD_DOCS,
  PrayerSlotKey,
  resolveDayPrayerPresentation
} from '../../services/prayerTimesService';
import { getKolkataDateParts, INSTITUTION_TIMEZONE } from '../../utils/adScheduleUtils';
import {
  Clock,
  Compass,
  Calendar,
  MapPin,
  Sun,
  Sunrise,
  Sunset,
  Moon,
  Sparkles,
  RotateCcw,
  Megaphone,
  Info,
  AlertTriangle,
  ShieldCheck,
  Search,
  BadgeCheck,
  Building2
} from 'lucide-react';

const SELECTED_PRAYER_LOCATION_KEY = 'jh_prayer_selected_location_v1';

interface PrayerTimesViewProps {
  onNavigate?: (tab: string) => void;
}

export const PrayerTimesView: React.FC<PrayerTimesViewProps> = ({ onNavigate }) => {
  const { language, direction, fontClass, t, pickText, formatNumber } = useLanguage();
  const { role } = useAuth();

  const [locations, setLocations] = useState<PrayerLocation[]>([]);
  const [settings, setSettings] = useState<PrayerCalculationSettings>(DEFAULT_PRAYER_CALCULATION_SETTINGS);
  const [announcements, setAnnouncements] = useState<PrayerAnnouncement[]>([]);
  const [verifiedEntries, setVerifiedEntries] = useState<VerifiedPrayerTimetableEntry[]>([]);
  const [jamaatSchedules, setJamaatSchedules] = useState<MosqueJamaatSchedule[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [selectedLocationId, setSelectedLocationId] = useState<string>(() => {
    try {
      const saved =
        typeof window !== 'undefined' ? window.localStorage.getItem(SELECTED_PRAYER_LOCATION_KEY) : null;
      return saved || INSTITUTION_DEFAULT_LOCATION_ID;
    } catch {
      return INSTITUTION_DEFAULT_LOCATION_ID;
    }
  });

  const [citySearch, setCitySearch] = useState('');
  const [viewMode, setViewMode] = useState<'daily' | 'monthly'>('daily');

  const initialParts = getKolkataDateParts(new Date());
  const [selectedMonth, setSelectedMonth] = useState<number>(initialParts.month);
  const [selectedYear, setSelectedYear] = useState<number>(initialParts.year);
  const [nowTick, setNowTick] = useState<Date>(() => new Date());

  // 1-second live countdown ticker
  useEffect(() => {
    const timer = window.setInterval(() => {
      setNowTick(new Date());
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  // Load verified India locations, settings, verified calendars, mosque Jama'at schedules & announcements
  useEffect(() => {
    let active = true;
    async function loadPrayerPortalData() {
      setLoading(true);
      setLoadError(null);
      try {
        const [locs, cfg, anns, verified, jamaat] = await Promise.all([
          supabaseDataService.getPrayerLocations(false),
          supabaseDataService.getPrayerSettings(),
          supabaseDataService.getPrayerAnnouncements(false, role || 'guest'),
          supabaseDataService.getVerifiedPrayerCalendars(undefined, false, role || 'guest'),
          supabaseDataService.getMosqueJamaatSchedules(undefined, false, role || 'guest')
        ]);
        if (!active) return;
        if (!locs || locs.length === 0) {
          setLoadError(
            pickText(
              'No active prayer locations are currently configured.',
              'वर्तमान में कोई सक्रिय नमाज़ स्थान कॉन्फ़िगर नहीं है।',
              'اس وقت کوئی فعال نماز مقام دستیاب نہیں ہے۔'
            )
          );
          setLocations([]);
        } else {
          setLocations(locs);
          setSelectedLocationId(prev => {
            if (locs.some(l => l.id === prev)) return prev;
            const campus = locs.find(l => l.id === INSTITUTION_DEFAULT_LOCATION_ID || l.is_institution_default);
            return campus ? campus.id : locs[0].id;
          });
        }
        setSettings(cfg);
        setAnnouncements(anns);
        setVerifiedEntries(verified);
        setJamaatSchedules(jamaat);
      } catch (err: any) {
        if (!active) return;
        setLoadError(
          err?.message ||
            pickText(
              'Unable to load prayer timetable configuration.',
              'नमाज़ समय-सारिणी विन्यास लोड करने में असमर्थ।',
              'نماز کے اوقات کی ترتیب لوڈ کرنے میں دشواری پیش آئی۔'
            )
        );
      } finally {
        if (active) setLoading(false);
      }
    }
    loadPrayerPortalData();
    return () => {
      active = false;
    };
  }, [role, pickText]);

  // Persist user's chosen location safely
  useEffect(() => {
    if (!selectedLocationId) return;
    try {
      if (typeof window !== 'undefined') {
        window.localStorage.setItem(SELECTED_PRAYER_LOCATION_KEY, selectedLocationId);
      }
    } catch {
      // Ignore storage write error
    }
  }, [selectedLocationId]);

  const selectedLocation = useMemo(() => {
    if (locations.length === 0) return null;
    return (
      locations.find(l => l.id === selectedLocationId) ||
      locations.find(l => l.is_institution_default) ||
      locations[0]
    );
  }, [locations, selectedLocationId]);

  const statesAndUTs = useMemo(() => {
    const map = new Map<
      string,
      { key: string; hi: string; ur: string; region_type: 'state' | 'union_territory' }
    >();
    locations.forEach(loc => {
      if (!map.has(loc.state_ut)) {
        map.set(loc.state_ut, {
          key: loc.state_ut,
          hi: loc.state_ut_hi || loc.state_ut,
          ur: loc.state_ut_ur || loc.state_ut,
          region_type: loc.region_type
        });
      }
    });
    return Array.from(map.values()).sort((a, b) => {
      if (a.key === 'Delhi (NCT)') return -1;
      if (b.key === 'Delhi (NCT)') return 1;
      return a.key.localeCompare(b.key);
    });
  }, [locations]);

  const activeStateUt = selectedLocation?.state_ut || statesAndUTs[0]?.key || 'Delhi (NCT)';

  const districtsInState = useMemo(() => {
    const map = new Map<string, { key: string; hi: string; ur: string }>();
    locations
      .filter(l => l.state_ut === activeStateUt)
      .forEach(loc => {
        if (!map.has(loc.district)) {
          map.set(loc.district, {
            key: loc.district,
            hi: loc.district_hi || loc.district,
            ur: loc.district_ur || loc.district
          });
        }
      });
    return Array.from(map.values());
  }, [locations, activeStateUt]);

  const activeDistrict = selectedLocation?.district || districtsInState[0]?.key || '';

  const citiesInDistrict = useMemo(() => {
    return locations.filter(l => l.state_ut === activeStateUt && l.district === activeDistrict);
  }, [locations, activeStateUt, activeDistrict]);

  const quickSearchMatches = useMemo(() => {
    const q = citySearch.trim().toLowerCase();
    if (!q) return [];
    return locations
      .filter(
        l =>
          l.city.toLowerCase().includes(q) ||
          l.district.toLowerCase().includes(q) ||
          l.state_ut.toLowerCase().includes(q) ||
          (l.city_hi && l.city_hi.toLowerCase().includes(q)) ||
          (l.city_ur && l.city_ur.includes(citySearch.trim()))
      )
      .slice(0, 8);
  }, [locations, citySearch]);

  const handleStateChange = (newStateUt: string) => {
    const match =
      locations.find(l => l.state_ut === newStateUt && l.is_institution_default) ||
      locations.find(l => l.state_ut === newStateUt);
    if (match) setSelectedLocationId(match.id);
  };

  const handleDistrictChange = (newDistrict: string) => {
    const match = locations.find(l => l.state_ut === activeStateUt && l.district === newDistrict);
    if (match) setSelectedLocationId(match.id);
  };

  const handleResetToCampus = () => {
    const campus =
      locations.find(l => l.id === INSTITUTION_DEFAULT_LOCATION_ID) ||
      locations.find(l => l.is_institution_default);
    if (campus) {
      setSelectedLocationId(campus.id);
      setCitySearch('');
    }
  };

  const todayKolkataParts = getKolkataDateParts(nowTick);

  // Daily start-time presentation (verified calendar entry takes priority over estimated solar calculation)
  const resolvedDaily = useMemo(
    () => resolveDayPrayerPresentation(selectedLocation, settings, nowTick, verifiedEntries),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [selectedLocation, settings, verifiedEntries, todayKolkataParts.day, todayKolkataParts.month, todayKolkataParts.year]
  );

  const countdownResult = useMemo(
    () => getNextPrayerCountdown(selectedLocation, settings, nowTick),
    [selectedLocation, settings, nowTick]
  );

  const monthlyResult = useMemo(() => {
    if (viewMode !== 'monthly') return null;
    return calculateMonthlyPrayerTimetable(selectedLocation, settings, selectedYear, selectedMonth, verifiedEntries);
  }, [viewMode, selectedLocation, settings, selectedYear, selectedMonth, verifiedEntries]);

  const gregorianDisplay = useMemo(
    () => getGregorianDateDisplay(nowTick, language),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [language, todayKolkataParts.day]
  );

  const hijriDisplay = useMemo(
    () => getIslamicHijriDateDisplay(nowTick, language),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [language, todayKolkataParts.day]
  );

  const activeMethodKey = normalizeCalculationMethodKey(settings.calculation_method);
  const methodDoc = PRAYER_CALCULATION_METHOD_DOCS[activeMethodKey];
  const effectiveAsrMethod =
    settings.allow_asr_juristic_override === true && settings.asr_method === 'Shafi' ? 'Shafi' : 'Hanafi';

  // Separate Mosque Jama'at schedule for selected location (or campus default schedule if campus selected)
  const activeJamaatSchedule = useMemo(() => {
    if (!selectedLocation) return null;
    return jamaatSchedules.find(j => j.location_id === selectedLocation.id && j.is_active) || null;
  }, [jamaatSchedules, selectedLocation]);

  const getPrayerLabel = (slot: PrayerSlotKey) => {
    switch (slot) {
      case 'fajr':
        return t('prayer_fajr');
      case 'sunrise':
        return t('prayer_sunrise');
      case 'dhuhr':
        return t('prayer_dhuhr');
      case 'asr':
        return t('prayer_asr');
      case 'maghrib':
        return t('prayer_maghrib');
      case 'isha':
        return t('prayer_isha');
    }
  };

  const getPrayerArabic = (slot: PrayerSlotKey) => {
    switch (slot) {
      case 'fajr':
        return 'فجر';
      case 'sunrise':
        return 'طلوعِ آفتاب';
      case 'dhuhr':
        return 'ظہر';
      case 'asr':
        return 'عصر';
      case 'maghrib':
        return 'مغرب';
      case 'isha':
        return 'عشاء';
    }
  };

  const visibleAnnouncements = useMemo(() => {
    return announcements.filter(
      ann => !ann.location_id || (selectedLocation && ann.location_id === selectedLocation.id)
    );
  }, [announcements, selectedLocation]);

  const monthNames = useMemo(() => {
    const loc = language === 'ur' ? 'ur-IN' : language === 'hi' ? 'hi-IN' : 'en-IN';
    return Array.from({ length: 12 }, (_, idx) => {
      const d = new Date(Date.UTC(2026, idx, 15));
      try {
        return new Intl.DateTimeFormat(loc, { month: 'long', timeZone: INSTITUTION_TIMEZONE }).format(d);
      } catch {
        return `${idx + 1}`;
      }
    });
  }, [language]);

  const todayIso = useMemo(() => {
    const p = getKolkataDateParts(nowTick);
    const pad = (n: number) => (n < 10 ? `0${n}` : `${n}`);
    return `${p.year}-${pad(p.month)}-${pad(p.day)}`;
  }, [nowTick]);

  const totalStatesCount = statesAndUTs.filter(s => s.region_type === 'state').length;
  const totalUtsCount = statesAndUTs.filter(s => s.region_type === 'union_territory').length;

  return (
    <div dir={direction} className={`py-6 sm:py-8 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6 ${fontClass}`}>
      {/* Institutional Hero Header */}
      <section className="bg-gradient-to-br from-emerald-950 via-emerald-900 to-teal-950 text-white rounded-3xl p-6 sm:p-8 shadow-xl border-b-4 border-amber-400">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-400/15 border border-amber-300/35 text-amber-200 text-xs font-bold">
                <Compass className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                <span>
                  {pickText(
                    `All India: ${formatNumber(totalStatesCount)} States + ${formatNumber(totalUtsCount)} UTs`,
                    `अखिल भारतीय: ${formatNumber(totalStatesCount)} राज्य + ${formatNumber(totalUtsCount)} केंद्र शासित प्रदेश`,
                    `بھارت بھر کے اوقات: ${formatNumber(totalStatesCount)} ریاستیں + ${formatNumber(totalUtsCount)} مرکزی علاقے`
                  )}
                </span>
              </span>
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-800/80 border border-emerald-600/50 text-emerald-100 text-[11px] font-bold">
                {pickText(methodDoc.name_en, methodDoc.name_hi, methodDoc.name_ur)}
              </span>
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-900/60 border border-emerald-700/60 text-emerald-100 text-[11px] font-mono">
                Asia/Kolkata (IST)
              </span>
            </div>

            <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold text-white leading-snug">
              {t('prayer_times_bilingual_title')}
            </h1>

            <p className="text-xs sm:text-sm text-emerald-100/90 leading-relaxed flex items-start gap-2">
              <MapPin className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
              <span>
                {pickText(
                  'Institutional Campus (Default): B-20/21/1, Okhla Vihar, Shaheen Bagh, New Delhi — Includes Deoband, Saharanpur (UP) & all Indian States/UTs computed from each city’s exact coordinates.',
                  'संस्थान परिसर (डिफ़ॉल्ट): B-20/21/1, ओखला विहार, शाहीन बाग़, नई दिल्ली — देवबंद, सहारनपुर (उ.प्र.) सहित सभी भारतीय शहरों के वास्तविक निर्देशांक पर आधारित।',
                  'مرکزی کیمپس: B-20/21/1، اوکھلا وہار، شاہین باغ، نئی دہلی — دیوبند، سہارنپور (یوپی) سمیت تمام بھارتی شہروں کے حقیقی عرض و طول کے مطابق حساب۔'
                )}
              </span>
            </p>
          </div>

          {/* Next Prayer Live Countdown Card */}
          <div className="bg-emerald-950/75 border border-amber-400/35 rounded-2xl p-4 sm:p-5 lg:min-w-[320px] shadow-inner space-y-2.5">
            <div className="flex items-center justify-between gap-2 text-xs text-amber-200 font-semibold">
              <span className="flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-amber-300 shrink-0" />
                <span>{t('prayer_next_label')}</span>
              </span>
              {countdownResult.ok && (
                <span className="px-2 py-0.5 rounded bg-amber-400 text-slate-950 font-bold text-[11px] tabular-nums">
                  {countdownResult.nextPrayerFormatted}
                </span>
              )}
            </div>

            {countdownResult.ok ? (
              <div className="flex items-baseline justify-between gap-3">
                <div>
                  <div className="text-lg sm:text-xl font-bold text-white">
                    {getPrayerLabel(countdownResult.nextPrayer)}
                  </div>
                  <div className="text-xs text-emerald-200/90">
                    {countdownResult.isTomorrowFajr
                      ? pickText("Tomorrow's Fajr", 'कल की फ़ज्र', 'کل کی نمازِ فجر')
                      : pickText('Upcoming Start Time', 'आगामी आरंभ समय', 'آئندہ آغازِ وقت')}
                  </div>
                </div>
                <div className="text-2xl sm:text-3xl font-extrabold font-mono text-amber-300 tabular-nums tracking-tight">
                  {countdownResult.countdownHHMMSS}
                </div>
              </div>
            ) : (
              <div className="text-xs text-amber-200">
                {'error' in countdownResult ? countdownResult.error : ''}
              </div>
            )}

            <div className="pt-2 border-t border-emerald-800/80 text-[11px] text-emerald-200 space-y-1">
              <div className="font-semibold text-white">{gregorianDisplay}</div>
              {hijriDisplay.available ? (
                <div className="text-amber-300 font-semibold">{hijriDisplay.formatted}</div>
              ) : (
                <div className="text-amber-200/80 text-[11px]">{hijriDisplay.notice}</div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Location Selector (State / UT -> District -> City + Instant Search) */}
      <section className="bg-white rounded-3xl border border-slate-200 p-5 sm:p-6 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-slate-900 flex items-center gap-2">
              <MapPin className="w-5 h-5 text-emerald-700 shrink-0" />
              <span>
                {pickText(
                  'Select State / Union Territory, District & City',
                  'राज्य / केंद्र शासित प्रदेश, ज़िला और शहर चुनें',
                  'ریاست / مرکزی علاقہ، ضلع اور شہر منتخب کریں'
                )}
              </span>
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {pickText(
                'Quick access: New Delhi (Default), Deoband, Saharanpur, Lucknow, Mumbai, Hyderabad, Kolkata, Srinagar & every Indian State/UT.',
                'त्वरित चयन: नई दिल्ली (डिफ़ॉल्ट), देवबंद, सहारनपुर, लखनऊ, मुंबई, हैदराबाद, कोलकाता व सभी राज्य।',
                'نئی دہلی (ڈیفالٹ)، دیوبند، سہارنپور، لکھنؤ، ممبئی، حیدرآباد، کولکاتا اور تمام بھارتی ریاستیں دستیاب ہیں۔'
              )}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {role === 'president' && onNavigate && (
              <button
                type="button"
                onClick={() => onNavigate('dashboard')}
                className="px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-900 text-xs font-bold flex items-center gap-1.5"
              >
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-700" />
                <span>
                  {pickText('Prayer Governance (President)', 'नमाज़ प्रबंधन (अध्यक्ष)', 'انتظامِ اوقات (صدرِ محترم)')}
                </span>
              </button>
            )}
            <button
              type="button"
              onClick={handleResetToCampus}
              className="px-3 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-900 text-xs font-bold flex items-center gap-1.5 transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5 text-amber-700 shrink-0" />
              <span>
                {pickText('Jamia Campus (New Delhi)', 'जामिया परिसर (नई दिल्ली)', 'جامعہ کیمپس (نئی دہلی)')}
              </span>
            </button>
          </div>
        </div>

        {/* Quick presets for key cities + Instant search */}
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="text-slate-500 font-semibold">
            {pickText('Key Centers:', 'प्रमुख केंद्र:', 'اہم مراکز:')}
          </span>
          {[
            { id: 'loc-dl-shaheen-bagh', label: pickText('New Delhi (Campus)', 'नई दिल्ली (जामिया)', 'نئی دہلی (جامعہ)') },
            { id: 'loc-up-deoband', label: pickText('Deoband (UP)', 'देवबंद (उ.प्र.)', 'دیوبند (یوپی)') },
            { id: 'loc-up-saharanpur', label: pickText('Saharanpur (UP)', 'सहारनपुर (उ.प्र.)', 'سہارنپور (یوپی)') },
            { id: 'loc-up-lucknow', label: pickText('Lucknow (UP)', 'लखनऊ', 'لکھنؤ') },
            { id: 'loc-mh-mumbai', label: pickText('Mumbai (MH)', 'मुंबई', 'ممبئی') }
          ]
            .filter(p => locations.some(l => l.id === p.id))
            .map(preset => (
              <button
                key={preset.id}
                type="button"
                onClick={() => setSelectedLocationId(preset.id)}
                className={`px-2.5 py-1 rounded-lg font-bold border transition-colors ${
                  selectedLocation?.id === preset.id
                    ? 'bg-emerald-900 text-white border-emerald-900'
                    : 'bg-slate-50 hover:bg-emerald-50 text-slate-700 border-slate-200'
                }`}
              >
                {preset.label}
              </button>
            ))}
        </div>

        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute start-3 top-3" />
          <input
            type="text"
            value={citySearch}
            onChange={e => setCitySearch(e.target.value)}
            placeholder={pickText(
              'Quick search any Indian city, district, state or UT (e.g. Deoband, Saharanpur, Mumbai, Lucknow, Srinagar, Hyderabad)...',
              'किसी भी भारतीय शहर, ज़िले या राज्य को खोजें (जैसे: देवबंद, सहारनपुर, मुंबई, लखनऊ, श्रीनगर)...',
              'بھارت کا کوئی بھی شہر، ضلع یا ریاست تلاش کریں (مثلاً: دیوبند، سہارنپور، ممبئی، لکھنؤ، حیدرآباد)...'
            )}
            className="w-full ps-9 pe-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm focus:ring-2 focus:ring-emerald-600 focus:bg-white focus:outline-none"
          />
          {quickSearchMatches.length > 0 && (
            <div className="mt-1.5 bg-white border border-slate-200 rounded-xl shadow-lg divide-y divide-slate-100 max-h-60 overflow-y-auto">
              {quickSearchMatches.map(loc => (
                <button
                  key={loc.id}
                  type="button"
                  onClick={() => {
                    setSelectedLocationId(loc.id);
                    setCitySearch('');
                  }}
                  className="w-full text-start px-3.5 py-2 hover:bg-emerald-50 flex items-center justify-between gap-3 text-xs"
                >
                  <div>
                    <span className="font-bold text-slate-900 block">
                      {pickText(loc.city, loc.city_hi || loc.city, loc.city_ur || loc.city)}
                    </span>
                    <span className="text-[11px] text-slate-500">
                      {pickText(loc.district, loc.district_hi || loc.district, loc.district_ur || loc.district)} —{' '}
                      {pickText(loc.state_ut, loc.state_ut_hi || loc.state_ut, loc.state_ut_ur || loc.state_ut)}
                    </span>
                  </div>
                  <span className="text-[10px] font-mono text-emerald-700 tabular-nums shrink-0">
                    {loc.latitude.toFixed(2)}°N, {loc.longitude.toFixed(2)}°E
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Cascading Dropdowns */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              {pickText('1. State / Union Territory', '1. राज्य / केंद्र शासित प्रदेश', '۱۔ ریاست / مرکزی علاقہ')}
            </label>
            <select
              value={activeStateUt}
              onChange={e => handleStateChange(e.target.value)}
              className="w-full px-3 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs sm:text-sm font-medium focus:ring-2 focus:ring-emerald-600 focus:outline-none"
            >
              {statesAndUTs.map(st => (
                <option key={st.key} value={st.key}>
                  {pickText(st.key, st.hi, st.ur)} (
                  {st.region_type === 'union_territory'
                    ? pickText('UT', 'केंद्र शासित', 'UT')
                    : pickText('State', 'राज्य', 'ریاست')}
                  )
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              {pickText('2. District', '2. ज़िला', '۲۔ ضلع')}
            </label>
            <select
              value={activeDistrict}
              onChange={e => handleDistrictChange(e.target.value)}
              className="w-full px-3 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs sm:text-sm font-medium focus:ring-2 focus:ring-emerald-600 focus:outline-none"
            >
              {districtsInState.map(dist => (
                <option key={dist.key} value={dist.key}>
                  {pickText(dist.key, dist.hi, dist.ur)}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              {pickText('3. City / Locality', '3. शहर / क्षेत्र', '۳۔ شہر / مقام')}
            </label>
            <select
              value={selectedLocation?.id || ''}
              onChange={e => setSelectedLocationId(e.target.value)}
              className="w-full px-3 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs sm:text-sm font-medium focus:ring-2 focus:ring-emerald-600 focus:outline-none"
            >
              {citiesInDistrict.map(c => (
                <option key={c.id} value={c.id}>
                  {pickText(c.city, c.city_hi || c.city, c.city_ur || c.city)}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Active Coordinates Disclosure Strip */}
        {selectedLocation && (
          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-3.5 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex flex-wrap items-center gap-2 text-slate-800">
              <span className="font-bold text-emerald-900">
                {pickText(selectedLocation.city, selectedLocation.city_hi || selectedLocation.city, selectedLocation.city_ur || selectedLocation.city)}
              </span>
              <span className="text-slate-400">•</span>
              <span>
                {pickText(
                  selectedLocation.district,
                  selectedLocation.district_hi || selectedLocation.district,
                  selectedLocation.district_ur || selectedLocation.district
                )},{' '}
                {pickText(
                  selectedLocation.state_ut,
                  selectedLocation.state_ut_hi || selectedLocation.state_ut,
                  selectedLocation.state_ut_ur || selectedLocation.state_ut
                )}
              </span>
              {selectedLocation.is_institution_default && (
                <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-900 font-bold text-[10px] border border-emerald-300">
                  {pickText('Jamia Primary Campus', 'जामिया मुख्य परिसर', 'جامعہ مرکزی کیمپس')}
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-3 font-mono text-[11px] text-slate-600 tabular-nums">
              <span>
                {pickText('Coords:', 'निर्देशांक:', 'مقام:')} {selectedLocation.latitude.toFixed(4)}° N,{' '}
                {selectedLocation.longitude.toFixed(4)}° E
              </span>
              <span className="px-2 py-0.5 rounded bg-white border border-slate-200 text-slate-700 font-semibold">
                {selectedLocation.timezone || INSTITUTION_TIMEZONE}
              </span>
            </div>
          </div>
        )}
      </section>

      {/* Explicit Error Notice (Never fabricate fallback timings) */}
      {(loadError || !resolvedDaily.ok) && !loading && (
        <div className="bg-amber-50 border border-amber-300 rounded-2xl p-4 text-xs sm:text-sm text-amber-950 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
          <div>
            <strong className="font-bold block">
              {pickText('Verified / Calculated Prayer Timings Notice', 'सत्यापित / गणना समय सूचना', 'اوقاتِ نماز کی دستیابی کی اطلاع')}
            </strong>
            <span>{loadError || ('error' in resolvedDaily ? resolvedDaily.error : '')}</span>
          </div>
        </div>
      )}

      {/* Daily vs Monthly Switcher + Source Distinction Banner */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex bg-slate-100 p-1 rounded-xl border border-slate-200">
          <button
            type="button"
            onClick={() => setViewMode('daily')}
            className={`px-4 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors whitespace-nowrap ${
              viewMode === 'daily' ? 'bg-emerald-900 text-white shadow-sm' : 'text-slate-700 hover:text-slate-950'
            }`}
          >
            <Clock className="w-4 h-4 shrink-0" />
            <span>{t('prayer_daily_view')}</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode('monthly')}
            className={`px-4 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors whitespace-nowrap ${
              viewMode === 'monthly' ? 'bg-emerald-900 text-white shadow-sm' : 'text-slate-700 hover:text-slate-950'
            }`}
          >
            <Calendar className="w-4 h-4 shrink-0" />
            <span>{t('prayer_monthly_view')}</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="px-2.5 py-1 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-900 font-bold">
            {pickText(methodDoc.name_en, methodDoc.name_hi, methodDoc.name_ur)} ({effectiveAsrMethod} Asr)
          </span>
          {resolvedDaily.ok && (
            <span
              className={`px-2.5 py-1 rounded-lg font-bold inline-flex items-center gap-1 border ${
                resolvedDaily.sourceKind === 'verified_calendar'
                  ? 'bg-emerald-100 text-emerald-950 border-emerald-300'
                  : 'bg-amber-50 text-amber-900 border-amber-300'
              }`}
            >
              {resolvedDaily.sourceKind === 'verified_calendar' ? (
                <>
                  <BadgeCheck className="w-3.5 h-3.5 text-emerald-700" />
                  <span>{t('prayer_source_verified')}</span>
                </>
              ) : (
                <>
                  <Compass className="w-3.5 h-3.5 text-amber-700" />
                  <span>{t('prayer_source_estimated')}</span>
                </>
              )}
            </span>
          )}
        </div>
      </div>

      {/* DAILY TIMETABLE VIEW */}
      {viewMode === 'daily' && resolvedDaily.ok && (
        <div className="space-y-6">
          {/* SECTION A: SHARIAH PRAYER START TIMES (Strictly separate from Mosque Jama'at) */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3 text-xs">
              <div>
                <h3 className="font-bold text-slate-900 text-sm">
                  {t('prayer_start_times_heading')}
                </h3>
                <p className="text-slate-600 mt-0.5">
                  {resolvedDaily.sourceKind === 'verified_calendar' && resolvedDaily.verifiedEntry
                    ? pickText(
                        `Officially Verified Entry — Source: ${resolvedDaily.verifiedEntry.source_name}${resolvedDaily.verifiedEntry.source_reference ? ` (${resolvedDaily.verifiedEntry.source_reference})` : ''} • Verified by ${resolvedDaily.verifiedEntry.verified_by}`,
                        `सत्यापित आधिकारिक प्रविष्टि — स्रोत: ${resolvedDaily.verifiedEntry.source_name} • सत्यापक: ${resolvedDaily.verifiedEntry.verified_by}`,
                        `مصدقہ تقویم — ماخذ: ${resolvedDaily.verifiedEntry.source_name} • تصدیق کنندہ: ${resolvedDaily.verifiedEntry.verified_by}`
                      )
                    : pickText(
                        'Calculated Estimate (Astronomical) — These are Shariah prayer start times calculated from city coordinates (NOT mosque Jama’at times, and NOT claimed to exactly reproduce printed Deoband calendars unless a Verified Calendar Entry is published).',
                        'अनुमानित खगोलीय गणना — ये शरई नमाज़ आरंभ समय हैं (मस्जिद जमाअत समय से पृथक)। बिना सत्यापित मुद्रित कैलेंडर प्रविष्टि के इन्हें देवबंद मुद्रित जंतरी की हूबहू नक़ल नहीं माना जाता।',
                        'تخمینی فلکیاتی حساب — یہ شرعی آغازِ وقت (شروعِ نماز) کے اوقات ہیں، مسجد کی جماعت کے اوقات ان سے علیحدہ ہیں۔ جب تک مصدقہ تقویم شائع نہ ہو، انہیں مطبوعہ دیوبند نقشے کا حتمی متبادل قرار نہیں دیا جاتا۔'
                      )}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
              {(
                [
                  { key: 'fajr' as PrayerSlotKey, icon: Moon, time: resolvedDaily.formatted.fajr, adj: settings.adjustments.fajr },
                  { key: 'sunrise' as PrayerSlotKey, icon: Sunrise, time: resolvedDaily.formatted.sunrise, adj: settings.adjustments.sunrise },
                  { key: 'dhuhr' as PrayerSlotKey, icon: Sun, time: resolvedDaily.formatted.dhuhr, adj: settings.adjustments.dhuhr },
                  { key: 'asr' as PrayerSlotKey, icon: Sun, time: resolvedDaily.formatted.asr, adj: settings.adjustments.asr },
                  { key: 'maghrib' as PrayerSlotKey, icon: Sunset, time: resolvedDaily.formatted.maghrib, adj: settings.adjustments.maghrib },
                  { key: 'isha' as PrayerSlotKey, icon: Moon, time: resolvedDaily.formatted.isha, adj: settings.adjustments.isha }
                ]
              ).map(slot => {
                const Icon = slot.icon;
                const isNext = countdownResult.ok && countdownResult.nextPrayer === slot.key && !countdownResult.isTomorrowFajr;
                return (
                  <div
                    key={slot.key}
                    className={`rounded-2xl p-4 border transition-all flex flex-col justify-between space-y-3 ${
                      isNext
                        ? 'bg-emerald-900 text-white border-amber-400 shadow-lg ring-2 ring-amber-400/35'
                        : 'bg-white text-slate-900 border-slate-200 shadow-sm'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className={`text-xs font-bold ${isNext ? 'text-amber-300' : 'text-emerald-800'}`}>
                        {getPrayerArabic(slot.key)}
                      </span>
                      <Icon className={`w-4 h-4 shrink-0 ${isNext ? 'text-amber-300' : 'text-emerald-700'}`} />
                    </div>

                    <div>
                      <div className={`text-xs font-semibold ${isNext ? 'text-emerald-100' : 'text-slate-600'}`}>
                        {getPrayerLabel(slot.key)}
                      </div>
                      <div className="text-xl font-extrabold font-mono tabular-nums mt-1 tracking-tight">
                        {slot.time}
                      </div>
                    </div>

                    <div className="flex items-center justify-between text-[10px]">
                      {isNext ? (
                        <span className="px-2 py-0.5 rounded bg-amber-400 text-slate-950 font-bold uppercase">
                          {pickText('Next Start', 'अगला समय', 'اگلا وقت')}
                        </span>
                      ) : (
                        <span className={isNext ? 'text-emerald-200' : 'text-slate-400'}>
                          {resolvedDaily.sourceKind === 'verified_calendar'
                            ? pickText('Verified', 'सत्यापित', 'مصدقہ')
                            : pickText('Est. IST', 'अनुमान IST', 'تخمینی IST')}
                        </span>
                      )}
                      {resolvedDaily.sourceKind === 'astronomical_estimate' && slot.adj !== 0 && (
                        <span className="font-mono opacity-80">
                          {slot.adj > 0 ? `+${slot.adj}m` : `${slot.adj}m`}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* SECTION B: SEPARATE MOSQUE JAMA'AT (CONGREGATION / IQAMAH) SCHEDULE */}
          <section className="bg-white rounded-3xl border-2 border-emerald-200 p-5 sm:p-6 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2.5">
                <Building2 className="w-5 h-5 text-emerald-800 shrink-0" />
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    {t('prayer_jamaat_times_heading')}
                  </h3>
                  <p className="text-xs text-slate-500">
                    {pickText(
                      'Strictly separated from Shariah start times above. Controlled solely by the President.',
                      'ऊपर दिए गए शरई आरंभ समय से पूर्णतः पृथक। केवल अध्यक्ष द्वारा प्रबंधित।',
                      'اوپر دیے گئے شرعی اوقاتِ شروعِ نماز سے مکمل طور پر علیحدہ — صرف صدرِ جامعہ کے اختیار میں۔'
                    )}
                  </p>
                </div>
              </div>
              {activeJamaatSchedule && (
                <span className="px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-900 text-[11px] font-bold">
                  {pickText('Effective:', 'प्रभावी:', 'نفاذ از:')} {activeJamaatSchedule.effective_from}
                </span>
              )}
            </div>

            {activeJamaatSchedule ? (
              <div className="space-y-4">
                <div className="text-xs font-bold text-emerald-950">
                  {pickText(
                    activeJamaatSchedule.masjid_name_en,
                    activeJamaatSchedule.masjid_name_hi || activeJamaatSchedule.masjid_name_en,
                    activeJamaatSchedule.masjid_name_ur || activeJamaatSchedule.masjid_name_en
                  )}
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 text-xs">
                  {[
                    { label: pickText('Fajr Jama’at', 'फ़ज्र जमाअत', 'جماعتِ فجر'), val: activeJamaatSchedule.fajr_jamaat },
                    { label: pickText('Dhuhr Jama’at', 'ज़ुहर जमाअत', 'جماعتِ ظہر'), val: activeJamaatSchedule.dhuhr_jamaat },
                    { label: pickText('Asr Jama’at', 'अस्र जमाअत', 'جماعتِ عصر'), val: activeJamaatSchedule.asr_jamaat },
                    { label: pickText('Maghrib Jama’at', 'मग़रिब जमाअत', 'جماعتِ مغرب'), val: activeJamaatSchedule.maghrib_jamaat },
                    { label: pickText('Isha Jama’at', 'ईशा जमाअत', 'جماعتِ عشاء'), val: activeJamaatSchedule.isha_jamaat },
                    { label: pickText('Jumu’ah Jama’at', 'जुमुआ जमाअत', 'جماعتِ جمعہ'), val: activeJamaatSchedule.jumuah_jamaat_time }
                  ].map((item, idx) => (
                    <div key={idx} className="p-3 rounded-xl bg-emerald-50/60 border border-emerald-100 text-center space-y-1">
                      <div className="text-[11px] font-semibold text-emerald-900">{item.label}</div>
                      <div className="font-mono font-bold text-slate-900 text-sm">
                        {item.val || pickText('See Masjid Board', 'मस्जिद बोर्ड देखें', 'مسجد اعلان کے مطابق')}
                      </div>
                    </div>
                  ))}
                </div>

                {(activeJamaatSchedule.notes_en || activeJamaatSchedule.notes_ur) && (
                  <p className="text-xs text-slate-600 bg-slate-50 rounded-xl p-3 border border-slate-200">
                    {pickText(
                      activeJamaatSchedule.notes_en || '',
                      activeJamaatSchedule.notes_hi || activeJamaatSchedule.notes_en || '',
                      activeJamaatSchedule.notes_ur || activeJamaatSchedule.notes_en || ''
                    )}
                  </p>
                )}
              </div>
            ) : (
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-xs text-slate-700">
                {pickText(
                  `No mosque-specific daily Jama’at schedule is published in this portal for ${selectedLocation?.city}. Prayer Start Times above indicate the valid Shariah window for starting Salah; check your local masjid noticeboard for Jama’at iqamah times.`,
                  `${selectedLocation?.city} के लिए मस्जिद जमाअत समय पोर्टल में अलग से प्रकाशित नहीं है। ऊपर केवल शरई नमाज़ आरंभ समय दिखाया गया है।`,
                  `${selectedLocation?.city} کے لیے مقامی مسجد کے اوقاتِ جماعت یہاں علیحدہ درج نہیں ہیں۔ اوپر صرف شرعی آغازِ نماز کے اوقات درج ہیں؛ جماعت کے لیے مقامی مسجد کے شیڈول سے رجوع فرمائیں۔`
                )}
              </div>
            )}
          </section>

          {/* Ramadan Sehri & Iftar + Friday Jumu'ah Cards */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Ramadan Sehri & Iftar */}
            <div className="bg-white rounded-3xl border border-slate-200 p-5 sm:p-6 shadow-sm space-y-4">
              <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-amber-600 shrink-0" />
                  <h3 className="text-base font-bold text-slate-900">
                    {pickText(
                      'Ramadan Sehri & Iftar Timings',
                      'रमज़ान सहरी व इफ़्तार का समय',
                      'رمضان المبارک: سحری و افطار کے اوقات'
                    )}
                  </h3>
                </div>
                <span className="text-[11px] font-mono bg-amber-50 text-amber-900 border border-amber-200 px-2.5 py-0.5 rounded-full font-bold">
                  {selectedLocation?.city.split('(')[0].trim()}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 text-center space-y-1">
                  <div className="text-[11px] font-semibold text-slate-600">{t('prayer_sehri_imsak')}</div>
                  <div className="text-base sm:text-lg font-extrabold font-mono text-slate-900 tabular-nums">
                    {resolvedDaily.formatted.sehri_imsak}
                  </div>
                  <div className="text-[10px] text-slate-500">
                    -{formatNumber(settings.sehri_imsak_offset_minutes)}{' '}
                    {pickText('min', 'मिनट', 'منٹ')}
                  </div>
                </div>

                <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-center space-y-1">
                  <div className="text-[11px] font-semibold text-emerald-900">{t('prayer_sehri_ends')}</div>
                  <div className="text-base sm:text-lg font-extrabold font-mono text-emerald-950 tabular-nums">
                    {resolvedDaily.formatted.sehri_ends_fajr}
                  </div>
                  <div className="text-[10px] text-emerald-700 font-semibold">
                    {pickText('Subah Sadiq (Fajr)', 'सुबह सादिक़ (फ़ज्र)', 'صبح صادق (فجر)')}
                  </div>
                </div>

                <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-center space-y-1">
                  <div className="text-[11px] font-semibold text-amber-900">{t('prayer_iftar')}</div>
                  <div className="text-base sm:text-lg font-extrabold font-mono text-amber-950 tabular-nums">
                    {resolvedDaily.formatted.iftar}
                  </div>
                  <div className="text-[10px] text-amber-800 font-semibold">
                    {pickText('Sunset / Maghrib', 'सूर्यास्त / मग़रिब', 'غروبِ آفتاب / مغرب')}
                  </div>
                </div>
              </div>

              <p className="text-xs text-slate-600 leading-relaxed">
                {pickText(
                  `Imsak precaution is calculated ${settings.sehri_imsak_offset_minutes} minutes before true dawn (Fajr). Fast ends cleanly at Maghrib sunset.`,
                  `एहतियाती इमसाक फ़ज्र से ${settings.sehri_imsak_offset_minutes} मिनट पूर्व और इफ़्तार सूर्यास्त (मग़रिब) के समय निर्धारित है।`,
                  `سحری کا احتیاطی وقت (امساک) فجر سے ${settings.sehri_imsak_offset_minutes} منٹ قبل ہے، جبکہ افطار غروبِ آفتاب (مغرب) پر ہوتا ہے۔`
                )}
              </p>
            </div>

            {/* Friday / Jumu'ah Prayer Schedule */}
            <div className="bg-white rounded-3xl border border-slate-200 p-5 sm:p-6 shadow-sm space-y-4">
              <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2">
                  <Calendar className="w-5 h-5 text-emerald-700 shrink-0" />
                  <h3 className="text-base font-bold text-slate-900">{t('prayer_jumuah_title')}</h3>
                </div>
                {resolvedDaily.is_friday && (
                  <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-900 text-xs font-bold border border-emerald-300">
                    {pickText("Today is Jumu'ah", 'आज जुमुआ है', 'آج جمعۃ المبارک ہے')}
                  </span>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="p-4 rounded-2xl bg-emerald-950 text-white space-y-1">
                  <div className="text-xs text-emerald-200">
                    {pickText("Jumu'ah Bayan & Khutbah", 'जुमुआ बयान व ख़ुतबा', 'بیان و خطبۂ جمعہ')}
                  </div>
                  <div className="text-xl font-extrabold font-mono text-amber-300 tabular-nums">
                    {activeJamaatSchedule?.jumuah_khutbah_time || settings.jumuah_khutbah_time}
                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-emerald-800 text-white space-y-1">
                  <div className="text-xs text-emerald-100">
                    {pickText("Jumu'ah Jama'at (Iqamah)", 'जुमुआ जमाअत (इक़ामत)', 'اقامتِ نمازِ جمعہ')}
                  </div>
                  <div className="text-xl font-extrabold font-mono text-white tabular-nums">
                    {activeJamaatSchedule?.jumuah_jamaat_time || settings.jumuah_iqamah_time}
                  </div>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700 leading-relaxed">
                <strong className="text-slate-900 block mb-0.5">
                  {pickText('Campus Masjid / Congregation Hall:', 'परिसर मस्जिद / सभागार:', 'مقامِ جمعہ و مسجد کیمپس:')}
                </strong>
                {pickText(
                  settings.jumuah_location_note_en || 'Main Masjid Hall, B-20/21/1 Okhla Vihar, Shaheen Bagh, New Delhi',
                  settings.jumuah_location_note_hi || settings.jumuah_location_note_en || '',
                  settings.jumuah_location_note_ur || settings.jumuah_location_note_en || ''
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MONTHLY PRAYER TIMETABLE VIEW */}
      {viewMode === 'monthly' && (
        <section className="bg-white rounded-3xl border border-slate-200 p-5 sm:p-6 shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div>
              <h3 className="text-base sm:text-lg font-bold text-slate-900">
                {t('prayer_monthly_view')} —{' '}
                {selectedLocation
                  ? pickText(
                      selectedLocation.city,
                      selectedLocation.city_hi || selectedLocation.city,
                      selectedLocation.city_ur || selectedLocation.city
                    )
                  : ''}
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                {pickText(
                  'Shows Shariah start times per IST date. Each row explicitly states whether the timings come from an Officially Verified Calendar or an Astronomical Estimate.',
                  'प्रत्येक तिथि के लिए सत्यापित कैलेंडर या खगोलीय अनुमान का स्पष्ट संकेत दिया गया है।',
                  'ہر تاریخ کے سامنے واضح طور پر درج ہے کہ وقت مصدقہ تقویم سے ہے یا تخمینی فلکیاتی حساب سے۔'
                )}
              </p>
            </div>

            <div className="flex items-center gap-2">
              <select
                value={selectedMonth}
                onChange={e => setSelectedMonth(Number(e.target.value))}
                className="px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold"
              >
                {monthNames.map((name, idx) => (
                  <option key={idx + 1} value={idx + 1}>
                    {name}
                  </option>
                ))}
              </select>
              <select
                value={selectedYear}
                onChange={e => setSelectedYear(Number(e.target.value))}
                className="px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold font-mono"
              >
                {[initialParts.year - 1, initialParts.year, initialParts.year + 1].map(yr => (
                  <option key={yr} value={yr}>
                    {yr}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {monthlyResult && !monthlyResult.ok ? (
            <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-xs text-red-900">
              {'error' in monthlyResult ? monthlyResult.error : ''}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-start text-xs border-collapse">
                <thead>
                  <tr className="bg-emerald-950 text-white font-bold">
                    <th className="p-2.5 text-start whitespace-nowrap">{pickText('Date', 'तिथि', 'تاریخ')}</th>
                    <th className="p-2.5 text-start whitespace-nowrap">{pickText('Day', 'दिन', 'دن')}</th>
                    <th className="p-2.5 text-start whitespace-nowrap">{pickText('Source', 'स्रोत', 'نوعیت')}</th>
                    <th className="p-2.5 text-start whitespace-nowrap">{t('prayer_sehri_ends')}</th>
                    <th className="p-2.5 text-start whitespace-nowrap">{t('prayer_sunrise')}</th>
                    <th className="p-2.5 text-start whitespace-nowrap">{t('prayer_dhuhr')}</th>
                    <th className="p-2.5 text-start whitespace-nowrap">{t('prayer_asr')}</th>
                    <th className="p-2.5 text-start whitespace-nowrap">{t('prayer_maghrib')} / {t('prayer_iftar')}</th>
                    <th className="p-2.5 text-start whitespace-nowrap">{t('prayer_isha')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {monthlyResult?.ok &&
                    monthlyResult.days.map(day => {
                      const isToday = day.date_iso === todayIso;
                      const isVerified = day.sourceKind === 'verified_calendar' && !!day.verifiedEntry;
                      return (
                        <tr
                          key={day.date_iso}
                          className={`${
                            isToday
                              ? 'bg-amber-50/90 font-bold text-slate-950'
                              : day.is_friday
                                ? 'bg-emerald-50/70'
                                : 'hover:bg-slate-50'
                          }`}
                        >
                          <td className="p-2.5 font-mono tabular-nums whitespace-nowrap">
                            {day.date_iso}
                            {isToday && (
                              <span className="ms-1.5 px-1.5 py-0.5 rounded bg-amber-400 text-slate-950 text-[9px] font-bold uppercase">
                                {pickText('Today', 'आज', 'آج')}
                              </span>
                            )}
                          </td>
                          <td className="p-2.5 whitespace-nowrap">
                            <span className={day.is_friday ? 'font-bold text-emerald-900' : 'text-slate-600'}>
                              {day.weekday}
                            </span>
                          </td>
                          <td className="p-2.5 whitespace-nowrap">
                            <span
                              className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                                isVerified
                                  ? 'bg-emerald-100 text-emerald-900 border border-emerald-300'
                                  : 'bg-amber-50 text-amber-800 border border-amber-200'
                              }`}
                            >
                              {isVerified
                                ? pickText('Verified', 'सत्यापित', 'مصدقہ')
                                : pickText('Estimate', 'अनुमान', 'تخمینی')}
                            </span>
                          </td>
                          <td className="p-2.5 font-mono tabular-nums whitespace-nowrap">{day.formatted.fajr}</td>
                          <td className="p-2.5 font-mono tabular-nums whitespace-nowrap text-slate-600">{day.formatted.sunrise}</td>
                          <td className="p-2.5 font-mono tabular-nums whitespace-nowrap">{day.formatted.dhuhr}</td>
                          <td className="p-2.5 font-mono tabular-nums whitespace-nowrap">{day.formatted.asr}</td>
                          <td className="p-2.5 font-mono tabular-nums whitespace-nowrap font-semibold text-amber-900">{day.formatted.maghrib}</td>
                          <td className="p-2.5 font-mono tabular-nums whitespace-nowrap">{day.formatted.isha}</td>
                        </tr>
                      );
                    })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {/* Published Prayer Announcements & Jumu'ah Bulletins */}
      {visibleAnnouncements.length > 0 && (
        <section className="bg-white rounded-3xl border border-slate-200 p-5 sm:p-6 shadow-sm space-y-4">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
            <Megaphone className="w-5 h-5 text-emerald-700 shrink-0" />
            <h3 className="text-base font-bold text-slate-900">
              {pickText(
                'Prayer Announcements & Congregational Schedules',
                'नमाज़ घोषणाएँ और जमाअत सूचनाएँ',
                'نماز کے اعلانات و جماعت کے اوقات کی ہدایات'
              )}
            </h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {visibleAnnouncements.map(ann => (
              <div key={ann.id} className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-900 font-bold uppercase">
                    {ann.category}
                  </span>
                  <span className="font-mono text-slate-500 tabular-nums">{ann.scheduled_date}</span>
                </div>
                <h4 className="font-bold text-sm text-slate-900">
                  {pickText(ann.title_en, ann.title_hi, ann.title_ur)}
                </h4>
                <p className="text-xs text-slate-600 leading-relaxed">
                  {pickText(ann.body_en, ann.body_hi, ann.body_ur)}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Honest Methodology Research, Verification Disclosure & Documentation */}
      <section className="bg-slate-900 text-slate-200 rounded-3xl p-5 sm:p-6 border border-slate-800 space-y-4 text-xs">
        <div className="flex items-center gap-2 text-amber-300 font-bold text-sm">
          <Info className="w-4 h-4 shrink-0" />
          <span>
            {pickText(
              'Prayer Methodology Documentation & Authenticity Disclosure',
              'नमाज़ गणना पद्धति, शोध स्थिति व प्रामाणिकता विवरण',
              'طریقۂ حسابِ اوقات، تحقیقی وضاحت اور مستند تقویم کی تفصیلات'
            )}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="p-3.5 rounded-2xl bg-slate-800/80 border border-slate-700 space-y-1.5">
            <div className="text-slate-400 text-[11px]">
              {pickText('Institutional Method Label', 'संस्थागत गणना पद्धति', 'ادارہ جاتی نظامِ اوقات')}
            </div>
            <div className="font-bold text-white">
              {pickText(methodDoc.name_en, methodDoc.name_hi, methodDoc.name_ur)}
            </div>
            <div className="text-[11px] text-amber-300 font-mono">
              Fajr: {methodDoc.fajrAngle}
            </div>
            <p className="text-[11px] text-slate-300 leading-relaxed">
              {pickText(methodDoc.note_en, methodDoc.note_hi, methodDoc.note_ur)}
            </p>
          </div>

          <div className="p-3.5 rounded-2xl bg-slate-800/80 border border-slate-700 space-y-1.5">
            <div className="text-slate-400 text-[11px]">
              {pickText('Hanafi Jurisprudence & Verified Calendar Policy', 'हनफ़ी फ़िक़्ह एवं सत्यापित कैलेंडर नीति', 'فقہِ حنفی اور مصدقہ تقویم پالیسی')}
            </div>
            <div className="font-bold text-white">
              {effectiveAsrMethod === 'Hanafi'
                ? pickText('Hanafi Default (2x Shadow / Mithlain)', 'हनफ़ी डिफ़ॉल्ट (2x छाया / मिस्लैन)', 'فقہِ حنفی ڈیفالٹ (مثلینِ سایہ)')
                : pickText("Shafi'i / Jamhur (President Override Active)", 'शाफ़ई (अध्यक्ष अनुमति सक्रिय)', 'شافعی / جمہور (صدارتی اجازت سے)')}
            </div>
            <p className="text-[11px] text-slate-300 leading-relaxed">
              {pickText(
                `Checked official portal: ${DEOBAND_METHODOLOGY_RESEARCH_STATUS.officialWebsiteChecked}. Because printed Darul Uloom Deoband chart twilight angles/precautions are not machine-published, astronomical calculations are strictly labeled "Estimated" and never claimed as an exact Deoband print replica unless President imports Verified entries.`,
                'आधिकारिक देवबंद पोर्टल पर डिजिटल सौर कोण प्रकाशित न होने के कारण स्वचालित गणना केवल अनुमानित है जब तक अध्यक्ष द्वारा सत्यापित कैलेंडर आयात न हो।',
                'دارالعلوم دیوبند کی سرکاری ویب سائٹ پر مطبوعہ نقشے کے عددی زوایا شائع نہ ہونے کے سبب فلکیاتی اوقات کو تخمینی رکھا جاتا ہے جب تک صدرِ جامعہ مصدقہ تقویم درج نہ فرمائیں۔'
              )}
            </p>
          </div>

          <div className="p-3.5 rounded-2xl bg-slate-800/80 border border-slate-700 space-y-1.5">
            <div className="text-slate-400 text-[11px]">
              {pickText('Configured Institutional Offsets (IST)', 'संस्थागत मिनट समायोजन', 'صدارتی احتیاطی منٹ ترمیم')}
            </div>
            <div className="font-mono text-[11px] text-emerald-300 tabular-nums space-y-0.5">
              <div>
                Fajr: {settings.adjustments.fajr >= 0 ? `+${settings.adjustments.fajr}` : settings.adjustments.fajr}m •
                Dhuhr: {settings.adjustments.dhuhr >= 0 ? `+${settings.adjustments.dhuhr}` : settings.adjustments.dhuhr}m •
                Asr: {settings.adjustments.asr >= 0 ? `+${settings.adjustments.asr}` : settings.adjustments.asr}m
              </div>
              <div>
                Maghrib: {settings.adjustments.maghrib >= 0 ? `+${settings.adjustments.maghrib}` : settings.adjustments.maghrib}m •
                Isha: {settings.adjustments.isha >= 0 ? `+${settings.adjustments.isha}` : settings.adjustments.isha}m
              </div>
              <div>
                Imsak: -{settings.sehri_imsak_offset_minutes}m • Iftar: +{settings.iftar_offset_minutes}m
              </div>
            </div>
            {settings.updated_by && (
              <div className="text-[10px] text-slate-400 pt-1">
                {pickText('Controlled by President:', 'अध्यक्ष नियंत्रण:', 'صدارتی نگرانی:')} {settings.updated_by}
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
};
