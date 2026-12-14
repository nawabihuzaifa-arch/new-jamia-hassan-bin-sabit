// Comprehensive India-Wide Prayer Timetable & President-Controlled Staff Governance Tests
import assert from 'node:assert';

const memoryLocalStorage = new Map<string, string>();
const memorySessionStorage = new Map<string, string>();

(globalThis as any).localStorage = {
  getItem: (k: string) => memoryLocalStorage.get(k) ?? null,
  setItem: (k: string, v: string) => {
    memoryLocalStorage.set(k, v);
  },
  removeItem: (k: string) => {
    memoryLocalStorage.delete(k);
  },
  clear: () => {
    memoryLocalStorage.clear();
  },
  key: (i: number) => Array.from(memoryLocalStorage.keys())[i] ?? null,
  get length() {
    return memoryLocalStorage.size;
  }
};

(globalThis as any).sessionStorage = {
  getItem: (k: string) => memorySessionStorage.get(k) ?? null,
  setItem: (k: string, v: string) => {
    memorySessionStorage.set(k, v);
  },
  removeItem: (k: string) => {
    memorySessionStorage.delete(k);
  },
  clear: () => {
    memorySessionStorage.clear();
  }
};

(globalThis as any).CustomEvent = class MockCustomEvent {
  type: string;
  constructor(type: string) {
    this.type = type;
  }
};

(globalThis as any).window = {
  localStorage: (globalThis as any).localStorage,
  sessionStorage: (globalThis as any).sessionStorage,
  location: { origin: 'http://localhost:3000', hostname: 'localhost' },
  dispatchEvent: () => true
};

async function runTests() {
  const {
    INITIAL_INDIAN_PRAYER_LOCATIONS,
    INSTITUTION_DEFAULT_LOCATION_ID,
    DEFAULT_PRAYER_CALCULATION_SETTINGS
  } = await import('../src/data/indianLocationsData');
  const {
    calculateDayPrayerTimes,
    calculateMonthlyPrayerTimetable,
    getNextPrayerCountdown,
    getIslamicHijriDateDisplay,
    getGregorianDateDisplay,
    validateLocationCoordinates,
    resolveDayPrayerPresentation,
    parseVerifiedTimetableImport,
    normalizeCalculationMethodKey,
    PRAYER_CALCULATION_METHOD_DOCS,
    DEOBAND_METHODOLOGY_RESEARCH_STATUS
  } = await import('../src/services/prayerTimesService');
  const { supabaseDataService } = await import('../src/services/supabaseDataService');
  const { INITIAL_TEACHERS, OFFICIAL_COURSES } = await import('../src/data/madrasaData');
  const { getMissingTranslationKeys } = await import('../src/i18n/translations');
  const { formatCurrency } = await import('../src/utils/numberFormat');

  console.log('--- RUNNING INDIA PRAYER TIMETABLE & STAFF GOVERNANCE TESTS ---');

  // ------------------------------------------------------------------
  // 0. Darul Uloom Deoband — India Prayer Method & Zero Karachi Label Check
  // ------------------------------------------------------------------
  console.log('Test 0: Verify DarulUloomDeobandIndia default, Hanafi lock & zero Karachi method labels');
  assert.strictEqual(DEFAULT_PRAYER_CALCULATION_SETTINGS.calculation_method, 'DarulUloomDeobandIndia');
  assert.strictEqual(DEFAULT_PRAYER_CALCULATION_SETTINGS.asr_method, 'Hanafi');
  assert.strictEqual(DEFAULT_PRAYER_CALCULATION_SETTINGS.allow_asr_juristic_override, false);
  assert.strictEqual(normalizeCalculationMethodKey('Karachi'), 'DarulUloomDeobandIndia');
  assert.strictEqual(
    PRAYER_CALCULATION_METHOD_DOCS.DarulUloomDeobandIndia.name_en,
    'Darul Uloom Deoband — India Prayer Time Method'
  );
  assert.ok(DEOBAND_METHODOLOGY_RESEARCH_STATUS.verifiedOfficialAspects.length >= 4);
  assert.ok(DEOBAND_METHODOLOGY_RESEARCH_STATUS.unverifiedOfficialAspects.length >= 1);
  for (const doc of Object.values(PRAYER_CALCULATION_METHOD_DOCS)) {
    assert.ok(!doc.name_en.includes('Karachi'), `Found disallowed Karachi label in ${doc.key}`);
    assert.ok(!doc.note_en.includes('University of Islamic Sciences, Karachi'));
  }

  // ------------------------------------------------------------------
  // 1. Complete All-India Coverage (28 States + 8 UTs = 36 Regions), Deoband, Saharanpur & Anchor
  // ------------------------------------------------------------------
  console.log('Test 1: Verify all 28 States + 8 UTs, Jamia New Delhi Default, Deoband & Saharanpur');
  const statesSet = new Set(
    INITIAL_INDIAN_PRAYER_LOCATIONS.filter(l => l.region_type === 'state').map(l => l.state_ut)
  );
  const utsSet = new Set(
    INITIAL_INDIAN_PRAYER_LOCATIONS.filter(l => l.region_type === 'union_territory').map(l => l.state_ut)
  );
  assert.strictEqual(statesSet.size, 28, `Expected exactly 28 Indian States, found ${statesSet.size}`);
  assert.strictEqual(utsSet.size, 8, `Expected exactly 8 Union Territories, found ${utsSet.size}`);

  const campusLoc = INITIAL_INDIAN_PRAYER_LOCATIONS.find(l => l.id === INSTITUTION_DEFAULT_LOCATION_ID);
  assert.ok(campusLoc, 'Jamia Shaheen Bagh New Delhi default location must exist');
  assert.strictEqual(campusLoc?.is_institution_default, true);
  assert.strictEqual(campusLoc?.timezone, 'Asia/Kolkata');
  assert.ok(Math.abs((campusLoc?.latitude || 0) - 28.5494) < 0.01);
  assert.ok(Math.abs((campusLoc?.longitude || 0) - 77.2995) < 0.01);

  const deobandLoc = INITIAL_INDIAN_PRAYER_LOCATIONS.find(l => l.id === 'loc-up-deoband');
  const saharanpurLoc = INITIAL_INDIAN_PRAYER_LOCATIONS.find(l => l.id === 'loc-up-saharanpur');
  assert.ok(deobandLoc, 'Deoband (Uttar Pradesh) must exist');
  assert.ok(saharanpurLoc, 'Saharanpur (Uttar Pradesh) must exist');
  assert.strictEqual(deobandLoc?.state_ut, 'Uttar Pradesh');
  assert.strictEqual(deobandLoc?.district, 'Saharanpur');
  assert.strictEqual(saharanpurLoc?.state_ut, 'Uttar Pradesh');
  assert.strictEqual(saharanpurLoc?.district, 'Saharanpur');
  assert.notStrictEqual(deobandLoc?.latitude, saharanpurLoc?.latitude);
  assert.notStrictEqual(deobandLoc?.longitude, saharanpurLoc?.longitude);

  for (const loc of INITIAL_INDIAN_PRAYER_LOCATIONS) {
    const check = validateLocationCoordinates(loc);
    assert.strictEqual(check.valid, true, `Invalid coordinates in ${loc.id}: ${check.error}`);
    assert.strictEqual(loc.timezone, 'Asia/Kolkata', `Location ${loc.id} must use Asia/Kolkata`);
  }

  // ------------------------------------------------------------------
  // 2. Coordinate-Accurate Prayer Calculations: New Delhi vs Deoband vs Saharanpur & Pan-India
  // ------------------------------------------------------------------
  console.log('Test 2: Verify New Delhi, Deoband, Saharanpur & Pan-India city-specific timings');
  const mumbai = INITIAL_INDIAN_PRAYER_LOCATIONS.find(l => l.id === 'loc-mh-mumbai');
  const kolkata = INITIAL_INDIAN_PRAYER_LOCATIONS.find(l => l.id === 'loc-wb-kolkata');
  const srinagar = INITIAL_INDIAN_PRAYER_LOCATIONS.find(l => l.id === 'loc-jk-srinagar');
  const guwahati = INITIAL_INDIAN_PRAYER_LOCATIONS.find(l => l.id === 'loc-as-guwahati');
  const chennai = INITIAL_INDIAN_PRAYER_LOCATIONS.find(l => l.id === 'loc-tn-chennai');
  assert.ok(mumbai && kolkata && srinagar && guwahati && chennai);

  const testDate = { year: 2026, month: 6, day: 15 };
  const delhiTimes = calculateDayPrayerTimes(campusLoc, DEFAULT_PRAYER_CALCULATION_SETTINGS, testDate);
  const deobandTimes = calculateDayPrayerTimes(deobandLoc, DEFAULT_PRAYER_CALCULATION_SETTINGS, testDate);
  const saharanpurTimes = calculateDayPrayerTimes(saharanpurLoc, DEFAULT_PRAYER_CALCULATION_SETTINGS, testDate);
  const mumbaiTimes = calculateDayPrayerTimes(mumbai, DEFAULT_PRAYER_CALCULATION_SETTINGS, testDate);
  const kolkataTimes = calculateDayPrayerTimes(kolkata, DEFAULT_PRAYER_CALCULATION_SETTINGS, testDate);
  const srinagarTimes = calculateDayPrayerTimes(srinagar, DEFAULT_PRAYER_CALCULATION_SETTINGS, testDate);
  const guwahatiTimes = calculateDayPrayerTimes(guwahati, DEFAULT_PRAYER_CALCULATION_SETTINGS, testDate);

  assert.strictEqual(delhiTimes.ok, true);
  assert.strictEqual(deobandTimes.ok, true);
  assert.strictEqual(saharanpurTimes.ok, true);
  assert.strictEqual(mumbaiTimes.ok, true);
  assert.strictEqual(kolkataTimes.ok, true);
  assert.strictEqual(srinagarTimes.ok, true);
  assert.strictEqual(guwahatiTimes.ok, true);

  if (
    delhiTimes.ok &&
    deobandTimes.ok &&
    saharanpurTimes.ok &&
    mumbaiTimes.ok &&
    kolkataTimes.ok &&
    srinagarTimes.ok &&
    guwahatiTimes.ok
  ) {
    assert.notStrictEqual(delhiTimes.timings.formatted.fajr, mumbaiTimes.timings.formatted.fajr);
    assert.notStrictEqual(delhiTimes.timings.formatted.maghrib, kolkataTimes.timings.formatted.maghrib);
    assert.notStrictEqual(guwahatiTimes.timings.formatted.sunrise, mumbaiTimes.timings.formatted.sunrise);
    assert.notStrictEqual(srinagarTimes.timings.formatted.isha, delhiTimes.timings.formatted.isha);

    // Delhi vs Deoband vs Saharanpur solar difference verification (distinct astronomical coordinates)
    assert.notStrictEqual(
      delhiTimes.timings.fajr.getTime(),
      deobandTimes.timings.fajr.getTime(),
      'Deoband Fajr must differ astronomically from New Delhi'
    );
    assert.notStrictEqual(
      deobandTimes.timings.maghrib.getTime(),
      saharanpurTimes.timings.maghrib.getTime(),
      'Saharanpur Maghrib must differ astronomically from Deoband'
    );
    assert.notStrictEqual(
      delhiTimes.timings.isha.getTime(),
      saharanpurTimes.timings.isha.getTime(),
      'Saharanpur Isha must differ astronomically from New Delhi'
    );

    // East India (Guwahati ~91.7E) sunrise strictly precedes West India (Mumbai ~72.8E)
    assert.ok(
      guwahatiTimes.timings.sunrise.getTime() < mumbaiTimes.timings.sunrise.getTime(),
      'Guwahati sunrise must occur earlier in UTC/IST than Mumbai sunrise'
    );
    // Ramadan Sehri & Iftar relationships
    assert.ok(delhiTimes.timings.sehri_imsak.getTime() < delhiTimes.timings.sehri_ends_fajr.getTime());
    assert.strictEqual(delhiTimes.timings.sehri_ends_fajr.getTime(), delhiTimes.timings.fajr.getTime());
    assert.ok(delhiTimes.timings.iftar.getTime() >= delhiTimes.timings.maghrib.getTime());
  }

  // Hanafi lock: without allow_asr_juristic_override = true, build stays Hanafi!
  const lockedShafiAttempt = calculateDayPrayerTimes(
    campusLoc,
    { ...DEFAULT_PRAYER_CALCULATION_SETTINGS, asr_method: 'Shafi', allow_asr_juristic_override: false },
    testDate
  );
  const authorizedShafiTimes = calculateDayPrayerTimes(
    campusLoc,
    { ...DEFAULT_PRAYER_CALCULATION_SETTINGS, asr_method: 'Shafi', allow_asr_juristic_override: true },
    testDate
  );
  assert.strictEqual(delhiTimes.ok && lockedShafiAttempt.ok && authorizedShafiTimes.ok, true);
  if (delhiTimes.ok && lockedShafiAttempt.ok && authorizedShafiTimes.ok) {
    assert.strictEqual(
      lockedShafiAttempt.timings.asr.getTime(),
      delhiTimes.timings.asr.getTime(),
      'Without explicit President override flag, Asr must remain Hanafi'
    );
    assert.ok(
      delhiTimes.timings.asr.getTime() > authorizedShafiTimes.timings.asr.getTime(),
      'Hanafi Asr must be later than President-authorized Shafi Asr for same city & date'
    );
  }

  // Monthly timetable + Leap year February check + Friday detection
  const febLeap = calculateMonthlyPrayerTimetable(campusLoc, DEFAULT_PRAYER_CALCULATION_SETTINGS, 2024, 2);
  const febRegular = calculateMonthlyPrayerTimetable(campusLoc, DEFAULT_PRAYER_CALCULATION_SETTINGS, 2026, 2);
  assert.strictEqual(febLeap.ok && febLeap.days.length, 29);
  assert.strictEqual(febRegular.ok && febRegular.days.length, 28);
  if (febRegular.ok) {
    const fridays = febRegular.days.filter(d => d.is_friday);
    assert.strictEqual(fridays.length, 4);
    assert.ok(febRegular.days.every(d => d.sourceKind === 'astronomical_estimate'));
  }

  // Countdown + Date/Hijri formatting + Honest error on bad coordinates
  const countdown = getNextPrayerCountdown(campusLoc, DEFAULT_PRAYER_CALCULATION_SETTINGS, new Date());
  assert.strictEqual(countdown.ok, true);
  if (countdown.ok) {
    assert.ok(/^\d{2}:\d{2}:\d{2}$/.test(countdown.countdownHHMMSS));
  }
  const badCoordRes = calculateDayPrayerTimes(
    { ...campusLoc!, latitude: 999, longitude: 77 },
    DEFAULT_PRAYER_CALCULATION_SETTINGS
  );
  assert.strictEqual(badCoordRes.ok, false, 'Out-of-range coordinates must return explicit ok=false error');

  const gregEn = getGregorianDateDisplay(new Date(), 'en');
  const hijriCheck = getIslamicHijriDateDisplay(new Date(), 'ur');
  assert.ok(gregEn.length > 5);
  assert.ok(hijriCheck.available ? hijriCheck.formatted.length > 0 : (hijriCheck.notice || '').length > 0);

  // ------------------------------------------------------------------
  // 3. Prayer Governance RBAC, Verified Calendar Import, Mosque Jama'at & Nazim Boundaries
  // ------------------------------------------------------------------
  console.log('Test 3: President-only Prayer, Verified Calendar, Mosque Jamaat & Nazim delegation');
  memorySessionStorage.clear();

  for (const deniedRole of ['', 'guest', 'student', 'parent', 'teacher', 'accountant', 'alima', 'nazim', 'nazim_e_taleemaat']) {
    const sRes = await supabaseDataService.updatePrayerSettings(
      { asr_method: 'Shafi', allow_asr_juristic_override: true },
      deniedRole,
      'Unauthorized Actor'
    );
    assert.strictEqual(sRes.success, false, `Role "${deniedRole}" must never modify prayer settings`);

    const lRes = await supabaseDataService.savePrayerLocation(
      {
        id: 'loc-unauth-test',
        state_ut: 'Delhi (NCT)',
        region_type: 'union_territory',
        district: 'East Delhi',
        city: 'Unauthorized Test',
        latitude: 28.6,
        longitude: 77.3,
        timezone: 'Asia/Kolkata',
        is_active: true
      },
      deniedRole,
      'Unauthorized Actor'
    );
    assert.strictEqual(lRes.success, false, `Role "${deniedRole}" must never modify prayer locations`);

    const vRes = await supabaseDataService.saveVerifiedPrayerEntry(
      {
        location_id: 'loc-up-deoband',
        date_iso: '2026-11-15',
        fajr: '05:18 AM',
        sunrise: '06:40 AM',
        dhuhr: '12:08 PM',
        asr: '03:55 PM',
        maghrib: '05:24 PM',
        isha: '06:48 PM',
        source_name: 'Unauthorized Import Attempt'
      },
      deniedRole,
      'Unauthorized Actor'
    );
    assert.strictEqual(vRes.success, false, `Role "${deniedRole}" must never publish verified calendars`);

    const jRes = await supabaseDataService.saveMosqueJamaatSchedule(
      {
        location_id: 'loc-dl-shaheen-bagh',
        masjid_name_en: 'Unauthorized Masjid Edit',
        fajr_jamaat: '06:00 AM'
      },
      deniedRole,
      'Unauthorized Actor'
    );
    assert.strictEqual(jRes.success, false, `Role "${deniedRole}" must never edit mosque Jamaat schedules`);
  }

  // Verified Calendar Mode vs Calculated Estimate separation + CSV Bulk Import
  const defaultResolvedDeoband = resolveDayPrayerPresentation(
    deobandLoc,
    DEFAULT_PRAYER_CALCULATION_SETTINGS,
    { year: 2026, month: 11, day: 15 },
    []
  );
  assert.strictEqual(defaultResolvedDeoband.ok, true);
  if (defaultResolvedDeoband.ok) {
    assert.strictEqual(
      defaultResolvedDeoband.sourceKind,
      'astronomical_estimate',
      'Without verified entry, resolution must transparently label output astronomical_estimate'
    );
  }

  const strictMissing = resolveDayPrayerPresentation(
    deobandLoc,
    { ...DEFAULT_PRAYER_CALCULATION_SETTINGS, timetable_mode: 'verified_calendar_only' },
    { year: 2026, month: 11, day: 15 },
    []
  );
  assert.strictEqual(strictMissing.ok, false, 'verified_calendar_only without entry must return honest missing error');

  const csvSample = [
    'date_iso,fajr,sunrise,dhuhr,asr,maghrib,isha,source_reference',
    '2026-11-15,05:18 AM,06:40 AM,12:08 PM,03:55 PM,05:24 PM,06:48 PM,Naqsha Awqat Deoband Nov-2026',
    '2026-11-16,05:19 AM,06:41 AM,12:08 PM,03:54 PM,05:23 PM,06:48 PM,Naqsha Awqat Deoband Nov-2026'
  ].join('\n');

  const parsedCsv = parseVerifiedTimetableImport(
    csvSample,
    deobandLoc!,
    'Printed Deoband Awqat Timetable (Verified Copy)',
    'Deoband Ledger 2026',
    'Qari Muhammad Huzaifa Nawabi'
  );
  assert.strictEqual(parsedCsv.success, true);

  memorySessionStorage.set('jh_preview_role', 'president');
  if (parsedCsv.success) {
    const bulkImportRes = await supabaseDataService.importVerifiedPrayerEntries(
      parsedCsv.entries,
      'president',
      'Qari Muhammad Huzaifa Nawabi'
    );
    assert.strictEqual(bulkImportRes.success, true);
    assert.strictEqual(bulkImportRes.importedCount, 2);
  }

  const verifiedList = await supabaseDataService.getVerifiedPrayerCalendars('loc-up-deoband', false, 'guest');
  assert.strictEqual(verifiedList.length, 2);

  const verifiedResolved = resolveDayPrayerPresentation(
    deobandLoc,
    DEFAULT_PRAYER_CALCULATION_SETTINGS,
    { year: 2026, month: 11, day: 15 },
    verifiedList
  );
  assert.strictEqual(verifiedResolved.ok, true);
  if (verifiedResolved.ok) {
    assert.strictEqual(verifiedResolved.sourceKind, 'verified_calendar');
    assert.strictEqual(verifiedResolved.formatted.fajr, '05:18 AM');
    assert.strictEqual(verifiedResolved.verifiedEntry?.source_name, 'Printed Deoband Awqat Timetable (Verified Copy)');
  }

  // Separate Mosque Jama'at CRUD by President (distinct from Shariah start times)
  const jamaatSave = await supabaseDataService.saveMosqueJamaatSchedule(
    {
      location_id: 'loc-up-deoband',
      masjid_name_en: 'Test Masjid Deoband',
      masjid_name_ur: 'ٹیسٹ مسجد دیوبند',
      fajr_jamaat: '05:50 AM',
      dhuhr_jamaat: '01:30 PM',
      asr_jamaat: '04:30 PM',
      maghrib_jamaat: '3 min after Sunset',
      isha_jamaat: '07:45 PM',
      jumuah_khutbah_time: '01:15 PM',
      jumuah_jamaat_time: '01:45 PM',
      effective_from: '2026-11-15'
    },
    'president',
    'Qari Muhammad Huzaifa Nawabi'
  );
  assert.strictEqual(jamaatSave.success, true);
  const deobandJamaats = await supabaseDataService.getMosqueJamaatSchedules('loc-up-deoband', false, 'guest');
  assert.strictEqual(deobandJamaats.length, 1);
  assert.strictEqual(deobandJamaats[0].fajr_jamaat, '05:50 AM');

  // Cleanup test verified entries & jamaat
  for (const ve of verifiedList) {
    await supabaseDataService.deleteVerifiedPrayerEntry(ve.id, 'president', 'Qari Muhammad Huzaifa Nawabi');
  }
  if (jamaatSave.schedule) {
    await supabaseDataService.deleteMosqueJamaatSchedule(jamaatSave.schedule.id, 'president', 'Qari Muhammad Huzaifa Nawabi');
  }

  // President Asr juristic override guard test
  const unauthShafiUpdate = await supabaseDataService.updatePrayerSettings(
    { asr_method: 'Shafi' },
    'president',
    'Qari Muhammad Huzaifa Nawabi'
  );
  assert.strictEqual(unauthShafiUpdate.success, false, 'Cannot switch to Shafi without allow_asr_juristic_override=true');

  const authShafiUpdate = await supabaseDataService.updatePrayerSettings(
    { asr_method: 'Shafi', allow_asr_juristic_override: true },
    'president',
    'Qari Muhammad Huzaifa Nawabi'
  );
  assert.strictEqual(authShafiUpdate.success, true);
  await supabaseDataService.updatePrayerSettings(
    { asr_method: 'Hanafi', allow_asr_juristic_override: false },
    'president',
    'Qari Muhammad Huzaifa Nawabi'
  );

  // Nazim initially cannot publish prayer announcements (can_manage_prayer_announcements = false by default)
  memorySessionStorage.set('jh_preview_role', 'nazim_e_taleemaat');
  const nazimAnnDenied = await supabaseDataService.savePrayerAnnouncement(
    { title_en: 'Test Jumuah Bayan', body_en: 'Blocked until permitted' },
    'nazim_e_taleemaat',
    'Maulana Abdul Rehman'
  );
  assert.strictEqual(nazimAnnDenied.success, false);

  // President grants ONLY announcement permission to Nazim and updates settings
  memorySessionStorage.set('jh_preview_role', 'president');
  const grantedPerms = await supabaseDataService.updateNazimPermissions(
    { can_manage_prayer_announcements: true },
    'president',
    'Qari Muhammad Huzaifa Nawabi'
  );
  assert.strictEqual(grantedPerms.success, true);

  const presSettingSave = await supabaseDataService.updatePrayerSettings(
    { jumuah_iqamah_time: '01:50 PM' },
    'president',
    'Qari Muhammad Huzaifa Nawabi'
  );
  assert.strictEqual(presSettingSave.success, true);
  assert.strictEqual(presSettingSave.settings?.jumuah_iqamah_time, '01:50 PM');

  // Now Nazim CAN publish announcement, yet STILL CANNOT modify prayer calculation settings
  memorySessionStorage.set('jh_preview_role', 'nazim_e_taleemaat');
  const nazimAnnAllowed = await supabaseDataService.savePrayerAnnouncement(
    {
      title_en: 'Ramadan Taraweeh Congregation Schedule',
      title_ur: 'رمضان المبارک: نمازِ تراویح کا شیڈول',
      body_en: 'Taraweeh begins 15 minutes after Isha Azan in Main Hall.',
      category: 'ramadan',
      status: 'published'
    },
    'nazim_e_taleemaat',
    'Maulana Abdul Rehman'
  );
  assert.strictEqual(nazimAnnAllowed.success, true);

  const nazimStillBlockedSettings = await supabaseDataService.updatePrayerSettings(
    { asr_method: 'Shafi', allow_asr_juristic_override: true },
    'nazim_e_taleemaat',
    'Maulana Abdul Rehman'
  );
  assert.strictEqual(nazimStillBlockedSettings.success, false);

  // Nazim permission enforcement: revoke teacher logs & academic admission review
  memorySessionStorage.set('jh_preview_role', 'president');
  await supabaseDataService.updateNazimPermissions(
    {
      can_view_teacher_logs: false,
      can_review_admissions_academic: false,
      can_manage_prayer_announcements: false
    },
    'president',
    'Qari Muhammad Huzaifa Nawabi'
  );

  memorySessionStorage.set('jh_preview_role', 'nazim_e_taleemaat');
  const nazimRevokedLogs = await supabaseDataService.getTeacherLogs(undefined, 'nazim_e_taleemaat');
  assert.strictEqual(nazimRevokedLogs.length, 0, 'Nazim must get empty logs when can_view_teacher_logs=false');

  const nazimRevokedAdm = await supabaseDataService.reviewAdmission(
    'adm-test',
    'under_review',
    'Review blocked',
    'Maulana Abdul Rehman',
    'nazim_e_taleemaat'
  );
  assert.strictEqual(nazimRevokedAdm.success, false);

  // Restore Nazim academic defaults cleanly
  memorySessionStorage.set('jh_preview_role', 'president');
  await supabaseDataService.updateNazimPermissions(
    {
      can_view_teacher_logs: true,
      can_review_admissions_academic: true,
      can_view_classes_roster: true,
      can_manage_curriculum_oversight: true,
      can_manage_prayer_announcements: false
    },
    'president',
    'Qari Muhammad Huzaifa Nawabi'
  );

  // ------------------------------------------------------------------
  // 4. Teacher Strict Isolation, PII Protection & President Staff Lifecycle
  // ------------------------------------------------------------------
  console.log('Test 4: Teacher isolation, PII masking, President protection & Deactivation-before-deletion');
  const publicTeachers = await supabaseDataService.getTeachers('teacher');
  assert.ok(publicTeachers.length >= INITIAL_TEACHERS.length);
  for (const pt of publicTeachers) {
    assert.strictEqual(pt.email, '', 'Non-President must not see teacher private email');
    assert.strictEqual(pt.phone, '', 'Non-President must not see teacher private phone');
  }

  // Record a log for tch-001 and verify tch-002 cannot read tch-001's logs
  await supabaseDataService.recordTeacherLog({
    class_id: 'cls-hifz-01',
    teacher_id: 'tch-001',
    date: '2026-11-14',
    topic_covered: 'Surah Al-Mulk Hifz & Makharij Drill',
    duration_minutes: 60
  });
  await supabaseDataService.recordTeacherLog({
    class_id: 'cls-alima-01',
    teacher_id: 'tch-002',
    date: '2026-11-14',
    topic_covered: 'Arabic Sarf Chapter 3',
    duration_minutes: 45
  });

  memorySessionStorage.set('jh_preview_role', 'teacher');
  const tch2LogsEvenAskingForTch1 = await supabaseDataService.getTeacherLogs('tch-001', 'teacher', 'tch-002');
  assert.ok(
    tch2LogsEvenAskingForTch1.every(l => l.teacher_id === 'tch-002'),
    'Teacher tch-002 must ONLY receive own logs even if requesting tch-001'
  );

  // Non-President roles rejected for staff governance
  for (const nonPres of ['teacher', 'nazim_e_taleemaat', 'nazim', 'accountant', 'student', 'parent']) {
    const hireFail = await supabaseDataService.appointStaffMember(
      { name: 'Illegal Hire', staff_role: 'teacher', specialization: 'Test' },
      nonPres,
      'Unauthorized'
    );
    assert.strictEqual(hireFail.success, false);
  }

  // President appoints temporary test teacher, assigns class, attempts premature deletion (blocked), suspends, deactivates, then permanently deletes
  memorySessionStorage.set('jh_preview_role', 'president');
  const hireRes = await supabaseDataService.appointStaffMember(
    {
      name: 'Maulana Test Governance Scholar',
      staff_role: 'teacher',
      specialization: 'Fiqh & Usool',
      email: 'test.scholar@example.com'
    },
    'president',
    'Qari Muhammad Huzaifa Nawabi'
  );
  assert.strictEqual(hireRes.success, true);
  assert.ok(hireRes.staffId);

  const assignRes = await supabaseDataService.assignClassesToTeacher(
    hireRes.staffId!,
    ['cls-diniyat-01'],
    'president',
    'Qari Muhammad Huzaifa Nawabi'
  );
  assert.strictEqual(assignRes.success, true);

  // President protection check
  const protectSuspend = await supabaseDataService.updateStaffAccountStatus(
    'usr-president-01',
    'suspended',
    'Should fail',
    'president',
    'Qari Muhammad Huzaifa Nawabi'
  );
  assert.strictEqual(protectSuspend.success, false, 'President account cannot be suspended');

  const protectDelete = await supabaseDataService.initiatePermanentStaffDeletion(
    'usr-president-01',
    'PERMANENTLY DELETE',
    'Should fail',
    'president',
    'Qari Muhammad Huzaifa Nawabi'
  );
  assert.strictEqual(protectDelete.success, false, 'President account cannot be deleted');

  // Deactivation-before-deletion guardrail check
  const deleteWhileActive = await supabaseDataService.initiatePermanentStaffDeletion(
    hireRes.staffId!,
    'PERMANENTLY DELETE',
    'Attempting deletion before deactivation',
    'president',
    'Qari Muhammad Huzaifa Nawabi'
  );
  assert.strictEqual(deleteWhileActive.success, false, 'Cannot permanently delete an active teacher');

  // Suspend -> still blocked from permanent deletion until Deactivated
  const suspRes = await supabaseDataService.updateStaffAccountStatus(
    hireRes.staffId!,
    'suspended',
    'Administrative review period',
    'president',
    'Qari Muhammad Huzaifa Nawabi'
  );
  assert.strictEqual(suspRes.success, true);

  const deleteWhileSuspended = await supabaseDataService.initiatePermanentStaffDeletion(
    hireRes.staffId!,
    'PERMANENTLY DELETE',
    'Attempting deletion while suspended',
    'president',
    'Qari Muhammad Huzaifa Nawabi'
  );
  assert.strictEqual(deleteWhileSuspended.success, false, 'Suspended account must still be explicitly deactivated first');

  // Deactivate -> Wrong phrase rejected -> Exact phrase succeeds & creates audit log
  const deactRes = await supabaseDataService.updateStaffAccountStatus(
    hireRes.staffId!,
    'deactivated',
    'Resignation accepted by President',
    'president',
    'Qari Muhammad Huzaifa Nawabi'
  );
  assert.strictEqual(deactRes.success, true);

  const badPhraseDel = await supabaseDataService.initiatePermanentStaffDeletion(
    hireRes.staffId!,
    'delete please',
    'Resignation completed',
    'president',
    'Qari Muhammad Huzaifa Nawabi'
  );
  assert.strictEqual(badPhraseDel.success, false);

  const finalDel = await supabaseDataService.initiatePermanentStaffDeletion(
    hireRes.staffId!,
    'PERMANENTLY DELETE',
    'Completed separation & audit archive',
    'president',
    'Qari Muhammad Huzaifa Nawabi'
  );
  assert.strictEqual(finalDel.success, true);
  assert.ok(finalDel.authRemovalNote && finalDel.authRemovalNote.includes('SUPABASE_SERVICE_ROLE_KEY'));

  const auditRes = await supabaseDataService.getStaffAuditLogs('president');
  assert.strictEqual(auditRes.authorized, true);
  assert.ok(
    auditRes.logs.some(l => l.target_id === hireRes.staffId && l.action === 'permanent_delete_account'),
    'Immutable staff_audit_logs must record permanent deletion entry'
  );

  // ------------------------------------------------------------------
  // 5. Institutional Preservation, i18n Completeness & Currency Checks
  // ------------------------------------------------------------------
  console.log('Test 5: Verify 8 courses, 5 Alima levels, tch-005 preservation, EN/HI/UR parity & INR');
  assert.strictEqual(OFFICIAL_COURSES.length, 8);
  const alima = OFFICIAL_COURSES.find(c => c.id === 'alima-course');
  assert.strictEqual(alima?.levels?.length, 5);
  assert.strictEqual(formatCurrency(125000, 'en'), '₹1,25,000');

  // Ensure uncertain record tch-005 (Mufti Muhammad Arshad) remains completely intact
  const tch005 = INITIAL_TEACHERS.find(t => t.id === 'tch-005');
  assert.ok(tch005 && tch005.name.includes('Mufti Muhammad Arshad'));

  const missingKeys = getMissingTranslationKeys();
  assert.strictEqual(missingKeys.en.length, 0);
  assert.strictEqual(missingKeys.hi.length, 0);
  assert.strictEqual(missingKeys.ur.length, 0);

  console.log('✅ ALL PRAYER TIMETABLE & STAFF GOVERNANCE TESTS PASSED');
}

runTests().catch(err => {
  console.error('❌ Test failure:', err);
  process.exit(1);
});
