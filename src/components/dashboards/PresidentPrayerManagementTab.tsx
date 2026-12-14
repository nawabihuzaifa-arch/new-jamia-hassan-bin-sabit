import React, { useEffect, useState } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { useAuth } from '../../context/AuthContext';
import { supabaseDataService } from '../../services/supabaseDataService';
import {
  AsrJuristicMethod,
  MosqueJamaatSchedule,
  PrayerAnnouncement,
  PrayerCalculationMethodKey,
  PrayerCalculationSettings,
  PrayerLocation,
  PrayerTimetableSourceMode,
  VerifiedPrayerTimetableEntry
} from '../../types';
import {
  DEFAULT_PRAYER_CALCULATION_SETTINGS,
  INSTITUTION_DEFAULT_LOCATION_ID
} from '../../data/indianLocationsData';
import {
  parseVerifiedTimetableImport,
  PRAYER_CALCULATION_METHOD_DOCS,
  validateLocationCoordinates
} from '../../services/prayerTimesService';
import { getKolkataCurrentDate, INSTITUTION_TIMEZONE } from '../../utils/adScheduleUtils';
import {
  Compass,
  MapPin,
  Sliders,
  Megaphone,
  Plus,
  Trash2,
  Edit3,
  CheckCircle2,
  AlertTriangle,
  Power,
  BadgeCheck,
  Building2,
  Upload
} from 'lucide-react';

/**
 * President-only Prayer Governance Console:
 * 1. Method, Timetable Mode & Hanafi Asr Override Controls
 * 2. Verified Calendar Manual Entry & Bulk Import (CSV / JSON)
 * 3. Separate Mosque Jama'at / Congregation Schedules
 * 4. Indian Locations CRUD (Delhi, Deoband, Saharanpur & 28 States / 8 UTs)
 * 5. Prayer Announcements
 */
export const PresidentPrayerManagementTab: React.FC = () => {
  const { direction, fontClass, pickText, t, formatNumber } = useLanguage();
  const { profile } = useAuth();

  const [subTab, setSubTab] = useState<'settings' | 'verified' | 'jamaat' | 'locations' | 'announcements'>('settings');
  const [locations, setLocations] = useState<PrayerLocation[]>([]);
  const [settings, setSettings] = useState<PrayerCalculationSettings>(DEFAULT_PRAYER_CALCULATION_SETTINGS);
  const [announcements, setAnnouncements] = useState<PrayerAnnouncement[]>([]);
  const [verifiedEntries, setVerifiedEntries] = useState<VerifiedPrayerTimetableEntry[]>([]);
  const [jamaatSchedules, setJamaatSchedules] = useState<MosqueJamaatSchedule[]>([]);
  const [notice, setNotice] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Verified Calendar Manual Entry State
  const [verifiedForm, setVerifiedForm] = useState({
    location_id: 'loc-up-deoband',
    date_iso: getKolkataCurrentDate(),
    fajr: '',
    sunrise: '',
    dhuhr: '',
    asr: '',
    maghrib: '',
    isha: '',
    source_name: '',
    source_reference: '',
    verification_notes: '',
    status: 'published' as 'draft' | 'published'
  });

  // Bulk Import State
  const [bulkLocationId, setBulkLocationId] = useState('loc-up-deoband');
  const [bulkSourceName, setBulkSourceName] = useState('');
  const [bulkSourceRef, setBulkSourceRef] = useState('');
  const [bulkRawPayload, setBulkRawPayload] = useState('');

  // Mosque Jama'at State
  const [editingJamaatId, setEditingJamaatId] = useState<string | null>('jamaat-jamia-campus');
  const [jamaatForm, setJamaatForm] = useState({
    location_id: INSTITUTION_DEFAULT_LOCATION_ID,
    masjid_name_en: 'JAMIA HASSAN BIN SABIT Central Masjid (Shaheen Bagh Campus)',
    masjid_name_hi: 'जामिया हस्सान बिन साबित केंद्रीय मस्जिद (शाहीन बाग़ परिसर)',
    masjid_name_ur: 'مرکزی مسجد جامعہ حسّان بن ثابتؓ (شاہین باغ کیمپس)',
    fajr_jamaat: '',
    dhuhr_jamaat: '',
    asr_jamaat: '',
    maghrib_jamaat: '',
    isha_jamaat: '',
    jumuah_bayan_time: '01:00 PM',
    jumuah_khutbah_time: '01:15 PM',
    jumuah_jamaat_time: '01:45 PM',
    effective_from: getKolkataCurrentDate(),
    notes_en: '',
    notes_hi: '',
    notes_ur: ''
  });

  // Location Editor State
  const [editingLocId, setEditingLocId] = useState<string | null>(null);
  const [locForm, setLocForm] = useState({
    state_ut: 'Uttar Pradesh',
    state_ut_hi: '',
    state_ut_ur: '',
    region_type: 'state' as 'state' | 'union_territory',
    district: '',
    district_hi: '',
    district_ur: '',
    city: '',
    city_hi: '',
    city_ur: '',
    latitude: '28.5494',
    longitude: '77.2995'
  });
  const [locFilter, setLocFilter] = useState('');

  // Announcement Form
  const [editingAnnId, setEditingAnnId] = useState<string | null>(null);
  const [annForm, setAnnForm] = useState({
    title_en: '',
    title_hi: '',
    title_ur: '',
    body_en: '',
    body_hi: '',
    body_ur: '',
    category: 'jumuah' as PrayerAnnouncement['category'],
    scheduled_date: getKolkataCurrentDate(),
    status: 'published' as PrayerAnnouncement['status']
  });

  const actorRole = profile?.role || 'guest';
  const actorName = profile?.full_name || 'President';

  const loadAll = async () => {
    const [locs, cfg, anns, verified, jamaats] = await Promise.all([
      supabaseDataService.getPrayerLocations(true, actorRole),
      supabaseDataService.getPrayerSettings(),
      supabaseDataService.getPrayerAnnouncements(true, actorRole),
      supabaseDataService.getVerifiedPrayerCalendars(undefined, true, actorRole),
      supabaseDataService.getMosqueJamaatSchedules(undefined, true, actorRole)
    ]);
    setLocations(locs);
    setSettings(cfg);
    setAnnouncements(anns);
    setVerifiedEntries(verified);
    setJamaatSchedules(jamaats);
  };

  useEffect(() => {
    loadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [actorRole]);

  const flashSuccess = (msg: string) => {
    setErrorMsg(null);
    setNotice(msg);
    setTimeout(() => setNotice(null), 4000);
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    const res = await supabaseDataService.updatePrayerSettings(settings, actorRole, actorName, {
      actorUserId: profile?.id
    });
    if (res.success && res.settings) {
      setSettings(res.settings);
      flashSuccess(
        pickText(
          'Prayer calculation rules, source mode, and Hanafi/Asr settings updated by President.',
          'नमाज़ गणना नियम, स्रोत मोड और हनफ़ी/अस्र सेटिंग्स अध्यक्ष द्वारा अपडेट की गईं।',
          'اوقاتِ نماز کے حسابی قواعد، تصدیقی نظام اور فقہی ترتیبات صدرِ محترم کی منظوری سے محفوظ ہو گئیں۔'
        )
      );
    } else {
      setErrorMsg(res.error || 'Failed to save prayer settings.');
    }
  };

  const handleSaveVerifiedEntry = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    const loc = locations.find(l => l.id === verifiedForm.location_id);
    const res = await supabaseDataService.saveVerifiedPrayerEntry(
      {
        ...verifiedForm,
        city: loc?.city || verifiedForm.location_id
      },
      actorRole,
      actorName,
      { actorUserId: profile?.id }
    );
    if (res.success) {
      await loadAll();
      setVerifiedForm(prev => ({
        ...prev,
        fajr: '',
        sunrise: '',
        dhuhr: '',
        asr: '',
        maghrib: '',
        isha: '',
        verification_notes: ''
      }));
      flashSuccess(
        pickText(
          'Verified official prayer calendar entry saved & logged.',
          'सत्यापित आधिकारिक नमाज़ कैलेंडर प्रविष्टि सहेजी गई।',
          'مصدقہ تقویمِ نماز کی اندراج محفوظ ہو گئی۔'
        )
      );
    } else {
      setErrorMsg(res.error || 'Failed to save verified calendar entry.');
    }
  };

  const handleBulkImportVerified = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    const targetLoc = locations.find(l => l.id === bulkLocationId);
    if (!targetLoc) {
      setErrorMsg('Please select a valid target city for import.');
      return;
    }
    const parsed = parseVerifiedTimetableImport(
      bulkRawPayload,
      targetLoc,
      bulkSourceName,
      bulkSourceRef,
      actorName
    );
    if (!parsed.success) {
      setErrorMsg('error' in parsed ? parsed.error : 'Invalid import payload.');
      return;
    }
    const importRes = await supabaseDataService.importVerifiedPrayerEntries(
      parsed.entries,
      actorRole,
      actorName,
      { actorUserId: profile?.id }
    );
    if (importRes.success) {
      await loadAll();
      setBulkRawPayload('');
      flashSuccess(
        pickText(
          `Imported ${importRes.importedCount} verified prayer calendar entries for ${targetLoc.city}.`,
          `${targetLoc.city} के लिए ${importRes.importedCount} सत्यापित प्रविष्टियाँ आयात की गईं।`,
          `${targetLoc.city} کے لیے ${importRes.importedCount} مصدقہ اوقات کامیابی سے درآمد ہو گئے۔`
        )
      );
    } else {
      setErrorMsg(importRes.error || 'Bulk import failed.');
    }
  };

  const handlePublishVerifiedDraft = async (id: string) => {
    setErrorMsg(null);
    const res = await supabaseDataService.publishVerifiedPrayerEntry(id, actorRole, actorName, {
      actorUserId: profile?.id
    });
    if (res.success) {
      await loadAll();
      flashSuccess(
        pickText(
          'Draft approved and published to Verified Prayer Calendar.',
          'ड्राफ़्ट स्वीकृत कर सत्यापित कैलेंडर में प्रकाशित किया गया।',
          'مسودہ منظور ہو کر مصدقہ تقویم میں شائع ہو گیا۔'
        )
      );
    } else {
      setErrorMsg(res.error || 'Unable to publish draft verified entry.');
    }
  };

  const handleDeleteVerifiedEntry = async (id: string) => {
    setErrorMsg(null);
    const res = await supabaseDataService.deleteVerifiedPrayerEntry(id, actorRole, actorName, {
      actorUserId: profile?.id
    });
    if (res.success) {
      await loadAll();
      flashSuccess(pickText('Verified calendar entry removed.', 'प्रविष्टि हटाई गई।', 'مصدقہ اندراج حذف ہو گئی۔'));
    } else {
      setErrorMsg(res.error || 'Unable to delete verified entry.');
    }
  };

  const handleSaveJamaatSchedule = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    const res = await supabaseDataService.saveMosqueJamaatSchedule(
      { ...jamaatForm, id: editingJamaatId || undefined, is_active: true },
      actorRole,
      actorName,
      { actorUserId: profile?.id }
    );
    if (res.success) {
      await loadAll();
      flashSuccess(
        pickText(
          'Separate Mosque Jama’at schedule saved.',
          'पृथक मस्जिद जमाअत समय-सारिणी सहेजी गई।',
          'مسجد کے اوقاتِ جماعت کا علیحدہ شیڈول محفوظ ہو گیا۔'
        )
      );
    } else {
      setErrorMsg(res.error || 'Failed to save Mosque Jama’at schedule.');
    }
  };

  const handleDeleteJamaatSchedule = async (id: string) => {
    setErrorMsg(null);
    const res = await supabaseDataService.deleteMosqueJamaatSchedule(id, actorRole, actorName, {
      actorUserId: profile?.id
    });
    if (res.success) {
      await loadAll();
      flashSuccess(pickText('Jama’at schedule removed.', 'जमाअत अनुसूची हटाई गई।', 'جماعت شیڈول حذف ہو گیا۔'));
    } else {
      setErrorMsg(res.error || 'Unable to remove Jama’at schedule.');
    }
  };

  const handleSaveLocation = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    const lat = Number(locForm.latitude);
    const lng = Number(locForm.longitude);
    const candidate: PrayerLocation = {
      id: editingLocId || `loc-custom-${Date.now().toString().slice(-6)}`,
      state_ut: locForm.state_ut.trim(),
      state_ut_hi: locForm.state_ut_hi.trim() || locForm.state_ut.trim(),
      state_ut_ur: locForm.state_ut_ur.trim() || locForm.state_ut.trim(),
      region_type: locForm.region_type,
      district: locForm.district.trim(),
      district_hi: locForm.district_hi.trim() || locForm.district.trim(),
      district_ur: locForm.district_ur.trim() || locForm.district.trim(),
      city: locForm.city.trim(),
      city_hi: locForm.city_hi.trim() || locForm.city.trim(),
      city_ur: locForm.city_ur.trim() || locForm.city.trim(),
      latitude: lat,
      longitude: lng,
      timezone: INSTITUTION_TIMEZONE,
      is_active: true
    };

    const coordValidation = validateLocationCoordinates(candidate);
    if (!coordValidation.valid) {
      setErrorMsg(coordValidation.error || 'Invalid latitude/longitude.');
      return;
    }

    const res = await supabaseDataService.savePrayerLocation(candidate, actorRole, actorName, {
      actorUserId: profile?.id
    });
    if (res.success) {
      await loadAll();
      setEditingLocId(null);
      setLocForm({
        state_ut: 'Uttar Pradesh',
        state_ut_hi: '',
        state_ut_ur: '',
        region_type: 'state',
        district: '',
        district_hi: '',
        district_ur: '',
        city: '',
        city_hi: '',
        city_ur: '',
        latitude: '28.5494',
        longitude: '77.2995'
      });
      flashSuccess(
        pickText('Indian prayer location saved.', 'भारतीय स्थान सुरक्षित किया गया।', 'ہندوستانی مقام محفوظ ہو گیا۔')
      );
    } else {
      setErrorMsg(res.error || 'Failed to save location.');
    }
  };

  const handleToggleLocation = async (loc: PrayerLocation) => {
    setErrorMsg(null);
    const res = await supabaseDataService.togglePrayerLocationActive(loc.id, !loc.is_active, actorRole, actorName, {
      actorUserId: profile?.id
    });
    if (res.success) {
      await loadAll();
      flashSuccess(pickText('Location status toggled.', 'स्थान स्थिति बदली गई।', 'مقام کی فعالیت تبدیل ہو گئی۔'));
    } else {
      setErrorMsg(res.error || 'Unable to toggle location.');
    }
  };

  const handleDeleteLocation = async (locId: string) => {
    setErrorMsg(null);
    const res = await supabaseDataService.deletePrayerLocation(locId, actorRole, actorName, {
      actorUserId: profile?.id
    });
    if (res.success) {
      await loadAll();
      flashSuccess(pickText('Location removed.', 'स्थान हटाया गया।', 'مقام حذف کر دیا گیا۔'));
    } else {
      setErrorMsg(res.error || 'Unable to delete location.');
    }
  };

  const handleSaveAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    const res = await supabaseDataService.savePrayerAnnouncement(
      { ...annForm, id: editingAnnId || undefined },
      actorRole,
      actorName,
      { actorUserId: profile?.id }
    );
    if (res.success) {
      await loadAll();
      setEditingAnnId(null);
      setAnnForm({
        title_en: '',
        title_hi: '',
        title_ur: '',
        body_en: '',
        body_hi: '',
        body_ur: '',
        category: 'jumuah',
        scheduled_date: getKolkataCurrentDate(),
        status: 'published'
      });
      flashSuccess(
        pickText(
          'Prayer announcement saved & published.',
          'नमाज़ घोषणा सुरक्षित व प्रकाशित हुई।',
          'نماز کا اعلان محفوظ و شائع ہو گیا۔'
        )
      );
    } else {
      setErrorMsg(res.error || 'Failed to save announcement.');
    }
  };

  const handleDeleteAnnouncement = async (id: string) => {
    setErrorMsg(null);
    const res = await supabaseDataService.deletePrayerAnnouncement(id, actorRole, actorName, {
      actorUserId: profile?.id
    });
    if (res.success) {
      await loadAll();
      flashSuccess(pickText('Announcement removed.', 'घोषणा हटाई गई।', 'اعلان حذف کر دیا گیا۔'));
    } else {
      setErrorMsg(res.error || 'Failed to delete announcement.');
    }
  };

  const filteredLocations = locations.filter(l => {
    const q = locFilter.trim().toLowerCase();
    if (!q) return true;
    return (
      l.city.toLowerCase().includes(q) ||
      l.district.toLowerCase().includes(q) ||
      l.state_ut.toLowerCase().includes(q)
    );
  });

  return (
    <div dir={direction} className={`space-y-6 ${fontClass}`}>
      {/* Header Banner */}
      <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full">
            <Compass className="w-3.5 h-3.5 text-emerald-700" />
            <span>{pickText('President Authority Only', 'केवल अध्यक्ष का अधिकार', 'صرف صدارتی دائرۂ اختیار')}</span>
          </div>
          <h3 className="text-lg sm:text-xl font-bold text-slate-900">
            {t('tab_prayer_management')}
          </h3>
          <p className="text-xs text-slate-500">
            {pickText(
              'President controls Darul Uloom Deoband — India settings, verified official timetable imports, separate Mosque Jama’at schedules, and Indian city coordinates.',
              'अध्यक्ष गणना नियम, सत्यापित कैलेंडर आयात, पृथक मस्जिद जमाअत समय, भारतीय स्थान व घोषणाएँ प्रबंधित करते हैं।',
              'صدرِ جامعہ دارالعلوم دیوبند انڈیا معیار، مصدقہ تقویم درآمد، مسجد اوقاتِ جماعت، مقامات اور اعلاناتِ نماز منظم فرماتے ہیں۔'
            )}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setSubTab('settings')}
            className={`px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 ${
              subTab === 'settings' ? 'bg-emerald-900 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <Sliders className="w-3.5 h-3.5" />
            <span>{pickText('Method & Rules', 'गणना व नियम', 'اصول و قواعد')}</span>
          </button>
          <button
            type="button"
            onClick={() => setSubTab('verified')}
            className={`px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 ${
              subTab === 'verified' ? 'bg-emerald-900 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <BadgeCheck className="w-3.5 h-3.5" />
            <span>
              {pickText('Verified Calendars', 'सत्यापित कैलेंडर', 'مصدقہ تقویم')} ({formatNumber(verifiedEntries.length)})
            </span>
          </button>
          <button
            type="button"
            onClick={() => setSubTab('jamaat')}
            className={`px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 ${
              subTab === 'jamaat' ? 'bg-emerald-900 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <Building2 className="w-3.5 h-3.5" />
            <span>
              {pickText("Mosque Jama'at", 'मस्जिद जमाअत', 'مسجد جماعت')} ({formatNumber(jamaatSchedules.length)})
            </span>
          </button>
          <button
            type="button"
            onClick={() => setSubTab('locations')}
            className={`px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 ${
              subTab === 'locations' ? 'bg-emerald-900 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <MapPin className="w-3.5 h-3.5" />
            <span>
              {pickText('Locations', 'स्थान', 'مقامات')} ({formatNumber(locations.length)})
            </span>
          </button>
          <button
            type="button"
            onClick={() => setSubTab('announcements')}
            className={`px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 ${
              subTab === 'announcements' ? 'bg-emerald-900 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <Megaphone className="w-3.5 h-3.5" />
            <span>
              {pickText('Announcements', 'घोषणाएँ', 'اعلانات')} ({formatNumber(announcements.length)})
            </span>
          </button>
        </div>
      </div>

      {notice && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {errorMsg && (
        <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-900 text-xs flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* SUB-TAB 1: CALCULATION SETTINGS, TIMETABLE MODE & HANAFI OVERRIDE GUARD */}
      {subTab === 'settings' && (
        <form onSubmit={handleSaveSettings} className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-6 text-xs sm:text-sm">
          <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-950 text-xs space-y-1">
            <strong className="block">
              {pickText(
                'Authenticity & Non-Invention Guardrail (Darul Uloom Deoband — India Prayer Time Method)',
                'प्रामाणिकता और पारदर्शिता नियम (दारुल उलूम देवबंद — भारतीय नमाज़ समय पद्धति)',
                'شرعی و فنی صداقت کا اصول (دارالعلوم دیوبند — بھارتی نظامِ اوقاتِ نماز)'
              )}
            </strong>
            <p className="leading-relaxed">
              {pickText(
                'Astronomical times use city coordinates with Hanafi Asr and are displayed explicitly as Estimated unless President publishes a Verified Calendar entry for that city and date.',
                'बिना सत्यापित मुद्रित कैलेंडर प्रविष्टि के खगोलीय समय केवल अनुमानित रूप से दिखाए जाते हैं।',
                'جب تک صدرِ جامعہ کسی شہر اور تاریخ کی مصدقہ تقویم شائع نہ فرمائیں، خودکار حسابی اوقات کو واضح طور پر تخمینی (Estimated) ظاہر کیا جاتا ہے۔'
              )}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block font-bold text-slate-700 mb-1.5">
                {pickText('Calculation Method Label', 'गणना मानक पद्धति', 'اوقاتِ نماز کا حسابی معیار')}
              </label>
              <select
                value={settings.calculation_method}
                onChange={e =>
                  setSettings({ ...settings, calculation_method: e.target.value as PrayerCalculationMethodKey })
                }
                className="w-full px-3 py-2.5 bg-slate-50 border border-slate-300 rounded-xl font-medium"
              >
                {Object.values(PRAYER_CALCULATION_METHOD_DOCS).map(doc => (
                  <option key={doc.key} value={doc.key}>
                    {pickText(doc.name_en, doc.name_hi, doc.name_ur)}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1.5">
                {pickText('Public Timetable Publication Mode', 'समय-सारिणी प्रकाशन मोड', 'جدولِ اوقات کی اشاعتی کیفیت')}
              </label>
              <select
                value={settings.timetable_mode || 'hybrid_verified_first'}
                onChange={e =>
                  setSettings({ ...settings, timetable_mode: e.target.value as PrayerTimetableSourceMode })
                }
                className="w-full px-3 py-2.5 bg-slate-50 border border-slate-300 rounded-xl font-medium"
              >
                <option value="hybrid_verified_first">
                  {pickText(
                    'Verified Calendar Priority + Astronomical Estimate Fallback (Recommended)',
                    'सत्यापित कैलेंडर प्राथमिकता + खगोलीय अनुमान (अनुशंसित)',
                    'مصدقہ تقویم کو ترجیح + عدمِ دستیابی پر تخمینی حساب'
                  )}
                </option>
                <option value="verified_calendar_only">
                  {pickText(
                    'Verified Official Calendars Only (Hide unverified estimates)',
                    'केवल सत्यापित आधिकारिक कैलेंडर (अनुमान छिपाएँ)',
                    'صرف مصدقہ تقویم (تخمینی حساب نہ دکھائیں)'
                  )}
                </option>
                <option value="calculated_estimate_only">
                  {pickText(
                    'Astronomical Estimate Only (Always label as Estimated)',
                    'केवल खगोलीय अनुमान (सदैव अनुमानित चिह्नित)',
                    'صرف فلکیاتی تخمینی حساب'
                  )}
                </option>
              </select>
            </div>
          </div>

          {/* Hanafi Default + Explicit President Authorization to Override */}
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
            <label className="flex items-start gap-2.5 cursor-pointer text-xs font-semibold text-slate-800">
              <input
                type="checkbox"
                checked={!!settings.allow_asr_juristic_override}
                onChange={e => {
                  const allowed = e.target.checked;
                  setSettings({
                    ...settings,
                    allow_asr_juristic_override: allowed,
                    asr_method: allowed ? settings.asr_method : 'Hanafi'
                  });
                }}
                className="mt-0.5 rounded border-slate-300 text-emerald-700 focus:ring-emerald-600"
              />
              <span>
                {pickText(
                  'President Explicit Authorization: Allow changing Asr Juristic Method away from Hanafi default',
                  'अध्यक्ष की विशेष अनुमति: हनफ़ी डिफ़ॉल्ट से अस्र न्यायिक विधि बदलने की अनुमति दें',
                  'صدارتی اجازت: فقہِ حنفی (مثلین) کے بنیادی اصول میں تبدیلی کی اجازت فعال کریں'
                )}
              </span>
            </label>

            <div>
              <label className="block font-bold text-slate-700 mb-1.5 text-xs">
                {pickText('Asr Juristic Method (Madhhab)', 'अस्र न्यायिक विधि', 'عصر کا فقہی مسلک')}
              </label>
              <select
                disabled={!settings.allow_asr_juristic_override}
                value={settings.allow_asr_juristic_override ? settings.asr_method : 'Hanafi'}
                onChange={e => setSettings({ ...settings, asr_method: e.target.value as AsrJuristicMethod })}
                className="w-full px-3 py-2.5 bg-white border border-slate-300 rounded-xl font-medium disabled:bg-slate-100 disabled:text-slate-500"
              >
                <option value="Hanafi">
                  {pickText('Hanafi (2x shadow ratio — Institutional Default)', 'हनफ़ी (2x छाया — संस्थान डिफ़ॉल्ट)', 'حنفی (مثلین — ادارہ جاتی بنیادی مسلک)')}
                </option>
                <option value="Shafi">
                  {pickText("Shafi'i / Jamhur (1x shadow ratio — President Override)", 'शाफ़ई मानक (1x छाया अनुपात)', 'شافعی / جمہور (مثلِ اول)')}
                </option>
              </select>
            </div>
          </div>

          {/* Per-prayer minute adjustments */}
          <div className="space-y-2">
            <label className="block font-bold text-slate-800 text-xs">
              {pickText(
                'Astronomical Estimate Minute Adjustments (Not applied to Verified Calendar entries)',
                'खगोलीय अनुमान मिनट समायोजन (सत्यापित कैलेंडर पर लागू नहीं)',
                'تخمینی حساب میں منٹوں کی ترمیم (مصدقہ تقویم پر لاگو نہیں ہوگی)'
              )}
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
              {(['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'] as const).map(slot => (
                <div key={slot} className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <label className="block text-[11px] font-bold uppercase text-slate-600 mb-1">
                    {slot}
                  </label>
                  <input
                    type="number"
                    min={-30}
                    max={30}
                    value={settings.adjustments[slot]}
                    onChange={e =>
                      setSettings({
                        ...settings,
                        adjustments: { ...settings.adjustments, [slot]: Number(e.target.value || 0) }
                      })
                    }
                    className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg font-mono text-xs tabular-nums"
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Sehri / Iftar & Default Jumu'ah Settings */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="block font-bold text-slate-700 mb-1 text-xs">
                {pickText('Sehri Imsak Offset (min before Fajr)', 'सहरी इमसाक अंतर (मिनट)', 'سحری امساک فرق (فجر سے پہلے منٹ)')}
              </label>
              <input
                type="number"
                min={0}
                max={30}
                value={settings.sehri_imsak_offset_minutes}
                onChange={e => setSettings({ ...settings, sehri_imsak_offset_minutes: Number(e.target.value || 0) })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-mono text-xs"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1 text-xs">
                {pickText('Iftar Offset (min after Maghrib)', 'इफ़्तार अंतर (मिनट)', 'افطار احتیاطی فرق (مغرب کے بعد منٹ)')}
              </label>
              <input
                type="number"
                min={0}
                max={15}
                value={settings.iftar_offset_minutes}
                onChange={e => setSettings({ ...settings, iftar_offset_minutes: Number(e.target.value || 0) })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-mono text-xs"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1 text-xs">
                {pickText("Default Jumu'ah Khutbah Time", 'जुमुआ ख़ुतबा समय', 'خطبۂ جمعہ کا وقت')}
              </label>
              <input
                type="text"
                value={settings.jumuah_khutbah_time}
                onChange={e => setSettings({ ...settings, jumuah_khutbah_time: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-mono text-xs"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1 text-xs">
                {pickText("Default Jumu'ah Jama'at Time", 'जुमुआ जमाअत समय', 'اقامتِ جمعہ کا وقت')}
              </label>
              <input
                type="text"
                value={settings.jumuah_iqamah_time}
                onChange={e => setSettings({ ...settings, jumuah_iqamah_time: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-mono text-xs"
              />
            </div>
          </div>

          <div className="flex justify-end pt-2 border-t border-slate-100">
            <button
              type="submit"
              className="px-5 py-2.5 bg-emerald-900 hover:bg-emerald-800 text-white rounded-xl text-xs font-bold shadow"
            >
              {pickText('Save Calculation & Governance Settings', 'गणना व सेटिंग्स सहेजें', 'ترتیباتِ نماز محفوظ کریں')}
            </button>
          </div>
        </form>
      )}

      {/* SUB-TAB 2: VERIFIED CALENDAR MANUAL ENTRY & BULK IMPORT (CSV / JSON) */}
      {subTab === 'verified' && (
        <div className="space-y-6 text-xs">
          {/* Manual Verified Calendar Entry */}
          <form onSubmit={handleSaveVerifiedEntry} className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-4">
            <div className="border-b border-slate-100 pb-3">
              <h4 className="font-bold text-sm text-slate-900 flex items-center gap-2">
                <BadgeCheck className="w-4 h-4 text-emerald-700" />
                <span>
                  {pickText(
                    'Enter Officially Verified Local / Deoband Calendar Entry (Single Date)',
                    'सत्यापित आधिकारिक / देवबंद कैलेंडर प्रविष्टि दर्ज करें',
                    'مصدقہ مقامی / دارالعلوم دیوبند تقویم اندراج'
                  )}
                </span>
              </h4>
              <p className="text-slate-500 mt-0.5">
                {pickText(
                  'Overrides astronomical estimates for the chosen city & date and displays full source & verifier attribution publicly.',
                  'चयनित शहर व तिथि के लिए अनुमानित समय के स्थान पर आधिकारिक स्रोत व सत्यापक विवरण के साथ प्रदर्शित होगा।',
                  'منتخب شہر اور تاریخ کے لیے تخمینی حساب کے بجائے مکمل ماخذ اور تصدیق کنندہ کے نام کے ساتھ شائع ہوگا۔'
                )}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">City / Location *</label>
                <select
                  value={verifiedForm.location_id}
                  onChange={e => setVerifiedForm({ ...verifiedForm, location_id: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl"
                >
                  {locations.map(l => (
                    <option key={l.id} value={l.id}>
                      {l.city} ({l.state_ut})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Date (IST) *</label>
                <input
                  type="date"
                  required
                  value={verifiedForm.date_iso}
                  onChange={e => setVerifiedForm({ ...verifiedForm, date_iso: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-mono"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Status</label>
                <select
                  value={verifiedForm.status}
                  onChange={e => setVerifiedForm({ ...verifiedForm, status: e.target.value as 'draft' | 'published' })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl"
                >
                  <option value="published">Published</option>
                  <option value="draft">Draft</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
              {[
                { key: 'fajr', label: 'Fajr Start *', ph: '05:12 AM' },
                { key: 'sunrise', label: 'Sunrise *', ph: '06:40 AM' },
                { key: 'dhuhr', label: 'Dhuhr *', ph: '12:08 PM' },
                { key: 'asr', label: 'Asr (Hanafi) *', ph: '03:18 PM' },
                { key: 'maghrib', label: 'Maghrib *', ph: '05:27 PM' },
                { key: 'isha', label: 'Isha *', ph: '06:54 PM' }
              ].map(slot => (
                <div key={slot.key}>
                  <label className="block font-semibold text-slate-700 mb-1">{slot.label}</label>
                  <input
                    type="text"
                    required
                    placeholder={slot.ph}
                    value={(verifiedForm as any)[slot.key]}
                    onChange={e => setVerifiedForm({ ...verifiedForm, [slot.key]: e.target.value })}
                    className="w-full px-2.5 py-2 bg-slate-50 border border-slate-300 rounded-xl font-mono"
                  />
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Authoritative Source Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Darul Uloom Deoband Printed Awqat Chart"
                  value={verifiedForm.source_name}
                  onChange={e => setVerifiedForm({ ...verifiedForm, source_name: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Source Reference / Edition {verifiedForm.status === 'published' ? '*' : ''}
                </label>
                <input
                  type="text"
                  required={verifiedForm.status === 'published'}
                  placeholder="e.g. Printed Edition 1448 AH / Page 4"
                  value={verifiedForm.source_reference}
                  onChange={e => setVerifiedForm({ ...verifiedForm, source_reference: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Verification Notes</label>
                <input
                  type="text"
                  placeholder="Verified against stamped institutional copy"
                  value={verifiedForm.verification_notes}
                  onChange={e => setVerifiedForm({ ...verifiedForm, verification_notes: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl"
                />
              </div>
            </div>

            <div className="flex justify-end">
              <button type="submit" className="px-4 py-2 bg-emerald-900 hover:bg-emerald-800 text-white font-bold rounded-xl">
                {pickText('Save & Publish Verified Entry', 'सत्यापित प्रविष्टि सहेजें', 'مصدقہ اندراج محفوظ کریں')}
              </button>
            </div>
          </form>

          {/* Bulk Import (CSV / JSON) */}
          <form onSubmit={handleBulkImportVerified} className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-4">
            <h4 className="font-bold text-sm text-slate-900 flex items-center gap-2 border-b border-slate-100 pb-3">
              <Upload className="w-4 h-4 text-emerald-700" />
              <span>
                {pickText('Bulk Import Verified Calendar (CSV or JSON)', 'बल्क सत्यापित कैलेंडर आयात (CSV / JSON)', 'مصدقہ تقویم بلک درآمد (CSV / JSON)')}
              </span>
            </h4>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Target City *</label>
                <select
                  value={bulkLocationId}
                  onChange={e => setBulkLocationId(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl"
                >
                  {locations.map(l => (
                    <option key={l.id} value={l.id}>
                      {l.city} ({l.state_ut})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Official Source Title *</label>
                <input
                  type="text"
                  required
                  placeholder="Printed Jantari / Official Calendar Name"
                  value={bulkSourceName}
                  onChange={e => setBulkSourceName(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Edition / Reference *</label>
                <input
                  type="text"
                  required
                  placeholder="Edition / Stamp / Year"
                  value={bulkSourceRef}
                  onChange={e => setBulkSourceRef(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl"
                />
              </div>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                CSV or JSON Rows (CSV Header: <code>date_iso,fajr,sunrise,dhuhr,asr,maghrib,isha</code>)
              </label>
              <textarea
                rows={4}
                required
                placeholder={'date_iso,fajr,sunrise,dhuhr,asr,maghrib,isha\n2026-11-15,05:14 AM,06:44 AM,12:08 PM,03:17 PM,05:26 PM,06:55 PM'}
                value={bulkRawPayload}
                onChange={e => setBulkRawPayload(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-mono"
              />
            </div>

            <div className="flex justify-end">
              <button type="submit" className="px-4 py-2 bg-emerald-900 hover:bg-emerald-800 text-white font-bold rounded-xl">
                {pickText('Validate & Import Verified Rows', 'सत्यापित पंक्तियाँ आयात करें', 'تصدیق کے بعد درآمد کریں')}
              </button>
            </div>
          </form>

          {/* Existing Verified Entries */}
          <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-3">
            <h4 className="font-bold text-sm text-slate-900">
              {pickText('Published / Draft Verified Entries', 'प्रकाशित / ड्राफ़्ट सत्यापित प्रविष्टियाँ', 'موجودہ مصدقہ تقویمی اندراجات')}
            </h4>
            {verifiedEntries.length === 0 ? (
              <p className="text-slate-500">
                {pickText(
                  'No verified calendar entries imported yet. All cities currently display astronomical estimates with an explicit "Estimated" label.',
                  'अभी तक कोई सत्यापित कैलेंडर प्रविष्टि आयात नहीं की गई है। सभी शहर अभी अनुमानित समय दिखा रहे हैं।',
                  'ابھی تک کوئی مصدقہ تقویم شامل نہیں کی گئی ہے۔ فی الحال تمام شہروں کے اوقات واضح تخمینی (Estimated) نشان کے ساتھ دکھائے جا رہے ہیں۔'
                )}
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-start border-collapse">
                  <thead>
                    <tr className="bg-slate-100 text-slate-700 font-bold border-b border-slate-200">
                      <th className="p-2 text-start">City</th>
                      <th className="p-2 text-start">Date</th>
                      <th className="p-2 text-start">Fajr / Sunrise / Dhuhr / Asr / Maghrib / Isha</th>
                      <th className="p-2 text-start">Source &amp; Reference</th>
                      <th className="p-2 text-start">Verified By / Status</th>
                      <th className="p-2 text-end">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {verifiedEntries.map(v => (
                      <tr key={v.id}>
                        <td className="p-2 font-bold text-slate-900">{v.city}</td>
                        <td className="p-2 font-mono">{v.date_iso}</td>
                        <td className="p-2 font-mono text-[11px]">
                          {v.fajr} | {v.sunrise} | {v.dhuhr} | {v.asr} | {v.maghrib} | {v.isha}
                        </td>
                        <td className="p-2 text-slate-600">
                          <div className="font-semibold text-slate-800">{v.source_name}</div>
                          {v.source_reference && <div className="text-[11px] text-slate-500">{v.source_reference}</div>}
                        </td>
                        <td className="p-2">
                          <div className="text-[11px] text-slate-700">{v.verified_by}</div>
                          <span
                            className={`inline-block mt-0.5 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                              v.status === 'published'
                                ? 'bg-emerald-100 text-emerald-900'
                                : 'bg-amber-100 text-amber-900'
                            }`}
                          >
                            {v.status}
                          </span>
                        </td>
                        <td className="p-2 text-end space-x-1 whitespace-nowrap">
                          {v.status === 'draft' && (
                            <button
                              type="button"
                              onClick={() => handlePublishVerifiedDraft(v.id)}
                              className="px-2 py-1 rounded-lg bg-emerald-100 hover:bg-emerald-200 text-emerald-900 font-bold text-[10px]"
                              title="Approve & Publish"
                            >
                              {pickText('Publish', 'प्रकाशित करें', 'شائع کریں')}
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleDeleteVerifiedEntry(v.id)}
                            className="p-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-700"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* SUB-TAB 3: SEPARATE MOSQUE JAMA'AT SCHEDULES */}
      {subTab === 'jamaat' && (
        <div className="space-y-6 text-xs">
          <form onSubmit={handleSaveJamaatSchedule} className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h4 className="font-bold text-sm text-slate-900 flex items-center gap-2">
                <Building2 className="w-4 h-4 text-emerald-700" />
                <span>
                  {pickText(
                    "Mosque Jama'at / Congregation Timings (Strictly Separate from Prayer Start Times)",
                    'मस्जिद जमाअत समय (नमाज़ आरंभ समय से पूर्णतः पृथक)',
                    'مسجد کے اوقاتِ جماعت (شرعی اوقاتِ آغازِ نماز سے علیحدہ)'
                  )}
                </span>
              </h4>
              {editingJamaatId && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingJamaatId(null);
                    setJamaatForm({
                      location_id: 'loc-up-deoband',
                      masjid_name_en: '',
                      masjid_name_hi: '',
                      masjid_name_ur: '',
                      fajr_jamaat: '',
                      dhuhr_jamaat: '',
                      asr_jamaat: '',
                      maghrib_jamaat: '',
                      isha_jamaat: '',
                      jumuah_bayan_time: '01:00 PM',
                      jumuah_khutbah_time: '01:15 PM',
                      jumuah_jamaat_time: '01:45 PM',
                      effective_from: getKolkataCurrentDate(),
                      notes_en: '',
                      notes_hi: '',
                      notes_ur: ''
                    });
                  }}
                  className="text-emerald-800 font-bold hover:underline"
                >
                  + {pickText('Add Another Masjid Schedule', 'नई मस्जिद अनुसूची जोड़ें', 'نئی مسجد کا شیڈول شامل کریں')}
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">City / Location *</label>
                <select
                  value={jamaatForm.location_id}
                  onChange={e => setJamaatForm({ ...jamaatForm, location_id: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl"
                >
                  {locations.map(l => (
                    <option key={l.id} value={l.id}>
                      {l.city} ({l.state_ut})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Masjid Name (English) *</label>
                <input
                  type="text"
                  required
                  value={jamaatForm.masjid_name_en}
                  onChange={e => setJamaatForm({ ...jamaatForm, masjid_name_en: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Effective From (IST)</label>
                <input
                  type="date"
                  value={jamaatForm.effective_from}
                  onChange={e => setJamaatForm({ ...jamaatForm, effective_from: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-mono"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-3">
              {[
                { key: 'fajr_jamaat', label: 'Fajr Jama’at', ph: '05:45 AM' },
                { key: 'dhuhr_jamaat', label: 'Dhuhr Jama’at', ph: '01:30 PM' },
                { key: 'asr_jamaat', label: 'Asr Jama’at', ph: '04:15 PM' },
                { key: 'maghrib_jamaat', label: 'Maghrib Jama’at', ph: 'Sunset + 3m' },
                { key: 'isha_jamaat', label: 'Isha Jama’at', ph: '07:45 PM' },
                { key: 'jumuah_khutbah_time', label: 'Jumu’ah Khutbah', ph: '01:15 PM' },
                { key: 'jumuah_jamaat_time', label: 'Jumu’ah Jama’at', ph: '01:45 PM' }
              ].map(slot => (
                <div key={slot.key}>
                  <label className="block font-semibold text-slate-700 mb-1">{slot.label}</label>
                  <input
                    type="text"
                    placeholder={slot.ph}
                    value={(jamaatForm as any)[slot.key]}
                    onChange={e => setJamaatForm({ ...jamaatForm, [slot.key]: e.target.value })}
                    className="w-full px-2.5 py-2 bg-slate-50 border border-slate-300 rounded-xl font-mono"
                  />
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Masjid Notes (English)</label>
                <input
                  type="text"
                  value={jamaatForm.notes_en}
                  onChange={e => setJamaatForm({ ...jamaatForm, notes_en: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Masjid Name (Hindi)</label>
                <input
                  type="text"
                  value={jamaatForm.masjid_name_hi}
                  onChange={e => setJamaatForm({ ...jamaatForm, masjid_name_hi: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Masjid Name (Urdu)</label>
                <input
                  type="text"
                  dir="rtl"
                  value={jamaatForm.masjid_name_ur}
                  onChange={e => setJamaatForm({ ...jamaatForm, masjid_name_ur: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-urdu"
                />
              </div>
            </div>

            <div className="flex justify-end">
              <button type="submit" className="px-4 py-2 bg-emerald-900 hover:bg-emerald-800 text-white font-bold rounded-xl">
                {pickText('Save Mosque Jama’at Schedule', 'मस्जिद जमाअत अनुसूची सहेजें', 'مسجد جماعت شیڈول محفوظ کریں')}
              </button>
            </div>
          </form>

          <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-3">
            <h4 className="font-bold text-sm text-slate-900">
              {pickText('Configured Mosque Jama’at Schedules', 'कॉन्फ़िगर की गई मस्जिद जमाअत अनुसूचियाँ', 'موجودہ مسجد جماعت شیڈولز')}
            </h4>
            {jamaatSchedules.map(j => (
              <div key={j.id} className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row justify-between items-start gap-3">
                <div className="space-y-1">
                  <div className="font-bold text-slate-900">{j.masjid_name_en}</div>
                  <div className="font-mono text-[11px] text-emerald-900">
                    Fajr: {j.fajr_jamaat || '—'} • Dhuhr: {j.dhuhr_jamaat || '—'} • Asr: {j.asr_jamaat || '—'} • Maghrib: {j.maghrib_jamaat || '—'} • Isha: {j.isha_jamaat || '—'} • Jumu’ah: {j.jumuah_jamaat_time}
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingJamaatId(j.id);
                      setJamaatForm({
                        location_id: j.location_id,
                        masjid_name_en: j.masjid_name_en,
                        masjid_name_hi: j.masjid_name_hi,
                        masjid_name_ur: j.masjid_name_ur,
                        fajr_jamaat: j.fajr_jamaat,
                        dhuhr_jamaat: j.dhuhr_jamaat,
                        asr_jamaat: j.asr_jamaat,
                        maghrib_jamaat: j.maghrib_jamaat,
                        isha_jamaat: j.isha_jamaat,
                        jumuah_bayan_time: j.jumuah_bayan_time || '',
                        jumuah_khutbah_time: j.jumuah_khutbah_time,
                        jumuah_jamaat_time: j.jumuah_jamaat_time,
                        effective_from: j.effective_from,
                        notes_en: j.notes_en || '',
                        notes_hi: j.notes_hi || '',
                        notes_ur: j.notes_ur || ''
                      });
                    }}
                    className="p-1.5 rounded-lg bg-white border border-slate-300 hover:bg-slate-100 text-slate-700"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                  </button>
                  {j.id !== 'jamaat-jamia-campus' && (
                    <button
                      type="button"
                      onClick={() => handleDeleteJamaatSchedule(j.id)}
                      className="p-1.5 rounded-lg bg-red-50 border border-red-200 hover:bg-red-100 text-red-700"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* SUB-TAB 4: LOCATIONS CRUD */}
      {subTab === 'locations' && (
        <div className="space-y-6">
          <form onSubmit={handleSaveLocation} className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-4 text-xs">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h4 className="font-bold text-sm text-slate-900 flex items-center gap-2">
                <Plus className="w-4 h-4 text-emerald-700" />
                <span>
                  {editingLocId
                    ? pickText('Edit Prayer Location Coordinates', 'स्थान संपादित करें', 'مقام کی ترمیم کریں')
                    : pickText('Add Custom Indian City / District', 'नया भारतीय शहर / ज़िला जोड़ें', 'نیا بھارتی شہر / ضلع شامل کریں')}
                </span>
              </h4>
              {editingLocId && (
                <button
                  type="button"
                  onClick={() => setEditingLocId(null)}
                  className="text-xs font-bold text-slate-500 hover:text-slate-900"
                >
                  {t('btn_cancel')}
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">State / UT *</label>
                <input
                  type="text"
                  required
                  value={locForm.state_ut}
                  onChange={e => setLocForm({ ...locForm, state_ut: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">District *</label>
                <input
                  type="text"
                  required
                  value={locForm.district}
                  onChange={e => setLocForm({ ...locForm, district: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">City Name *</label>
                <input
                  type="text"
                  required
                  value={locForm.city}
                  onChange={e => setLocForm({ ...locForm, city: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Region Type</label>
                <select
                  value={locForm.region_type}
                  onChange={e => setLocForm({ ...locForm, region_type: e.target.value as 'state' | 'union_territory' })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl"
                >
                  <option value="state">State</option>
                  <option value="union_territory">Union Territory</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Latitude (-90 to 90) *</label>
                <input
                  type="number"
                  step="0.0001"
                  required
                  value={locForm.latitude}
                  onChange={e => setLocForm({ ...locForm, latitude: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-mono"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Longitude (-180 to 180) *</label>
                <input
                  type="number"
                  step="0.0001"
                  required
                  value={locForm.longitude}
                  onChange={e => setLocForm({ ...locForm, longitude: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-mono"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">City (Hindi)</label>
                <input
                  type="text"
                  value={locForm.city_hi}
                  onChange={e => setLocForm({ ...locForm, city_hi: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">City (Urdu)</label>
                <input
                  type="text"
                  dir="rtl"
                  value={locForm.city_ur}
                  onChange={e => setLocForm({ ...locForm, city_ur: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-urdu"
                />
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                className="px-4 py-2 bg-emerald-900 hover:bg-emerald-800 text-white font-bold rounded-xl"
              >
                {editingLocId
                  ? pickText('Update Location', 'स्थान अपडेट करें', 'مقام اپڈیٹ کریں')
                  : pickText('Add Prayer Location', 'स्थान जोड़ें', 'مقام شامل کریں')}
              </button>
            </div>
          </form>

          <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h4 className="font-bold text-sm text-slate-900">
                {pickText('Configured Indian Locations Directory', 'कॉन्फ़िगर किए गए भारतीय स्थान', 'بھارتی مقامات کی فہرست')}
              </h4>
              <input
                type="text"
                value={locFilter}
                onChange={e => setLocFilter(e.target.value)}
                placeholder={pickText('Filter state, district, city...', 'फ़िल्टर करें...', 'تلاش کریں...')}
                className="px-3 py-1.5 bg-slate-50 border border-slate-300 rounded-xl text-xs w-full sm:w-64"
              />
            </div>

            <div className="overflow-x-auto max-h-96 overflow-y-auto">
              <table className="w-full text-start text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-100 text-slate-700 font-bold border-b border-slate-200">
                    <th className="p-2.5 text-start">{pickText('City', 'शहर', 'شہر')}</th>
                    <th className="p-2.5 text-start">{pickText('District / State', 'ज़िला / राज्य', 'ضلع / ریاست')}</th>
                    <th className="p-2.5 text-start">{pickText('Coordinates', 'निर्देशांक', 'عرض و طول')}</th>
                    <th className="p-2.5 text-start">{pickText('Status', 'स्थिति', 'حالت')}</th>
                    <th className="p-2.5 text-end">{pickText('Actions', 'कार्रवाई', 'عمل')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredLocations.slice(0, 80).map(loc => (
                    <tr key={loc.id} className="hover:bg-slate-50">
                      <td className="p-2.5 font-bold text-slate-900">
                        {loc.city}
                        {loc.id === INSTITUTION_DEFAULT_LOCATION_ID && (
                          <span className="ms-1.5 px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-900 text-[9px] font-bold">
                            CAMPUS
                          </span>
                        )}
                      </td>
                      <td className="p-2.5 text-slate-600">
                        {loc.district}, {loc.state_ut}
                      </td>
                      <td className="p-2.5 font-mono tabular-nums text-slate-600">
                        {loc.latitude.toFixed(4)}, {loc.longitude.toFixed(4)}
                      </td>
                      <td className="p-2.5">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            loc.is_active ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-600'
                          }`}
                        >
                          {loc.is_active ? pickText('Active', 'सक्रिय', 'فعال') : pickText('Inactive', 'निष्क्रिय', 'غیر فعال')}
                        </span>
                      </td>
                      <td className="p-2.5 text-end space-x-1 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingLocId(loc.id);
                            setLocForm({
                              state_ut: loc.state_ut,
                              state_ut_hi: loc.state_ut_hi || '',
                              state_ut_ur: loc.state_ut_ur || '',
                              region_type: loc.region_type,
                              district: loc.district,
                              district_hi: loc.district_hi || '',
                              district_ur: loc.district_ur || '',
                              city: loc.city,
                              city_hi: loc.city_hi || '',
                              city_ur: loc.city_ur || '',
                              latitude: String(loc.latitude),
                              longitude: String(loc.longitude)
                            });
                          }}
                          className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700"
                          title="Edit"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        {loc.id !== INSTITUTION_DEFAULT_LOCATION_ID && (
                          <>
                            <button
                              type="button"
                              onClick={() => handleToggleLocation(loc)}
                              className="p-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-800"
                              title="Toggle Active"
                            >
                              <Power className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteLocation(loc.id)}
                              className="p-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-700"
                              title="Remove Location"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* SUB-TAB 5: PRAYER ANNOUNCEMENTS */}
      {subTab === 'announcements' && (
        <PrayerAnnouncementsManager
          announcements={announcements}
          annForm={annForm}
          setAnnForm={setAnnForm}
          editingAnnId={editingAnnId}
          setEditingAnnId={setEditingAnnId}
          onSubmit={handleSaveAnnouncement}
          onDelete={handleDeleteAnnouncement}
          canDelete={true}
        />
      )}
    </div>
  );
};

interface PrayerAnnouncementsManagerProps {
  announcements: PrayerAnnouncement[];
  annForm: {
    title_en: string;
    title_hi: string;
    title_ur: string;
    body_en: string;
    body_hi: string;
    body_ur: string;
    category: PrayerAnnouncement['category'];
    scheduled_date: string;
    status: PrayerAnnouncement['status'];
  };
  setAnnForm: React.Dispatch<React.SetStateAction<PrayerAnnouncementsManagerProps['annForm']>>;
  editingAnnId: string | null;
  setEditingAnnId: React.Dispatch<React.SetStateAction<string | null>>;
  onSubmit: (e: React.FormEvent) => void;
  onDelete?: (id: string) => void;
  canDelete: boolean;
}

export const PrayerAnnouncementsManager: React.FC<PrayerAnnouncementsManagerProps> = ({
  announcements,
  annForm,
  setAnnForm,
  editingAnnId,
  setEditingAnnId,
  onSubmit,
  onDelete,
  canDelete
}) => {
  const { fontClass, pickText, t } = useLanguage();
  return (
    <div className={`space-y-6 text-xs ${fontClass}`}>
      <form onSubmit={onSubmit} className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <h4 className="font-bold text-sm text-slate-900 flex items-center gap-2">
            <Megaphone className="w-4 h-4 text-emerald-700" />
            <span>
              {editingAnnId
                ? pickText('Edit Prayer Announcement', 'नमाज़ घोषणा संपादित करें', 'اعلانِ نماز میں ترمیم')
                : pickText('Add / Schedule Prayer Announcement', 'नमाज़ घोषणा जोड़ें / शेड्यूल करें', 'نیا اعلانِ نماز شامل / شیڈول کریں')}
            </span>
          </h4>
          {editingAnnId && (
            <button type="button" onClick={() => setEditingAnnId(null)} className="text-slate-500 font-bold">
              {t('btn_cancel')}
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Title (English) *</label>
            <input
              type="text"
              required
              value={annForm.title_en}
              onChange={e => setAnnForm({ ...annForm, title_en: e.target.value })}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Title (Hindi)</label>
            <input
              type="text"
              value={annForm.title_hi}
              onChange={e => setAnnForm({ ...annForm, title_hi: e.target.value })}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Title (Urdu)</label>
            <input
              type="text"
              dir="rtl"
              value={annForm.title_ur}
              onChange={e => setAnnForm({ ...annForm, title_ur: e.target.value })}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-urdu"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Details (English) *</label>
            <textarea
              rows={2}
              required
              value={annForm.body_en}
              onChange={e => setAnnForm({ ...annForm, body_en: e.target.value })}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Details (Hindi)</label>
            <textarea
              rows={2}
              value={annForm.body_hi}
              onChange={e => setAnnForm({ ...annForm, body_hi: e.target.value })}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Details (Urdu)</label>
            <textarea
              rows={2}
              dir="rtl"
              value={annForm.body_ur}
              onChange={e => setAnnForm({ ...annForm, body_ur: e.target.value })}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-urdu"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Category</label>
            <select
              value={annForm.category}
              onChange={e => setAnnForm({ ...annForm, category: e.target.value as PrayerAnnouncement['category'] })}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl"
            >
              <option value="jumuah">Jumu'ah Schedule</option>
              <option value="ramadan">Ramadan / Sehri / Iftar</option>
              <option value="calculation_notice">Methodology / Calculation Notice</option>
              <option value="general">General Prayer Notice</option>
            </select>
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Scheduled Date (IST)</label>
            <input
              type="date"
              value={annForm.scheduled_date}
              onChange={e => setAnnForm({ ...annForm, scheduled_date: e.target.value })}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-mono"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Publication Status</label>
            <select
              value={annForm.status}
              onChange={e => setAnnForm({ ...annForm, status: e.target.value as PrayerAnnouncement['status'] })}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl"
            >
              <option value="published">Published (Visible Publicly)</option>
              <option value="scheduled">Scheduled</option>
              <option value="draft">Draft</option>
              <option value="inactive">Inactive</option>
            </select>
          </div>
        </div>

        <div className="flex justify-end">
          <button type="submit" className="px-4 py-2 bg-emerald-900 hover:bg-emerald-800 text-white font-bold rounded-xl">
            {editingAnnId
              ? pickText('Update Announcement', 'अपडेट करें', 'تحدیث کریں')
              : pickText('Publish / Save Announcement', 'प्रकाशन / सहेजें', 'اعلان محفوظ کریں')}
          </button>
        </div>
      </form>

      <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-3">
        <h4 className="font-bold text-sm text-slate-900">
          {pickText('Existing Prayer Announcements', 'मौजूदा नमाज़ घोषणाएँ', 'موجودہ اعلاناتِ نماز')}
        </h4>
        {announcements.map(ann => (
          <div key={ann.id} className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row justify-between items-start gap-3">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-bold text-slate-900">{pickText(ann.title_en, ann.title_hi, ann.title_ur)}</span>
                <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-900 text-[10px] font-bold uppercase">
                  {ann.status}
                </span>
                <span className="text-[11px] font-mono text-slate-500">{ann.scheduled_date}</span>
              </div>
              <p className="text-slate-600">{pickText(ann.body_en, ann.body_hi, ann.body_ur)}</p>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setEditingAnnId(ann.id);
                  setAnnForm({
                    title_en: ann.title_en,
                    title_hi: ann.title_hi,
                    title_ur: ann.title_ur,
                    body_en: ann.body_en,
                    body_hi: ann.body_hi,
                    body_ur: ann.body_ur,
                    category: ann.category,
                    scheduled_date: ann.scheduled_date,
                    status: ann.status
                  });
                }}
                className="p-1.5 rounded-lg bg-white border border-slate-300 hover:bg-slate-100 text-slate-700"
              >
                <Edit3 className="w-3.5 h-3.5" />
              </button>
              {canDelete && onDelete && (
                <button
                  type="button"
                  onClick={() => onDelete(ann.id)}
                  className="p-1.5 rounded-lg bg-red-50 border border-red-200 hover:bg-red-100 text-red-700"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
