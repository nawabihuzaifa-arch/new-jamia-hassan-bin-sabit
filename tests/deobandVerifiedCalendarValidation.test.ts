// DEOBAND VERIFIED PRAYER CALENDAR VALIDATION SUITE
// Uses strictly clearly identified [TEST-ONLY SYNTHETIC SAMPLE] data.
// Never invents official Darul Uloom Deoband prayer times and never executes Production SQL.
import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';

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

async function runValidation() {
  const {
    INITIAL_INDIAN_PRAYER_LOCATIONS,
    INSTITUTION_DEFAULT_LOCATION_ID,
    DEFAULT_PRAYER_CALCULATION_SETTINGS
  } = await import('../src/data/indianLocationsData');
  const {
    parseVerifiedTimetableImport,
    resolveDayPrayerPresentation,
    calculateMonthlyPrayerTimetable,
    DEOBAND_METHODOLOGY_RESEARCH_STATUS,
    PRAYER_CALCULATION_METHOD_DOCS,
    isValidPrayerTimeString
  } = await import('../src/services/prayerTimesService');
  const { supabaseDataService } = await import('../src/services/supabaseDataService');
  const { OFFICIAL_COURSES, INITIAL_TEACHERS } = await import('../src/data/madrasaData');
  const { getMissingTranslationKeys } = await import('../src/i18n/translations');
  const { formatCurrency } = await import('../src/utils/numberFormat');

  console.log('=== JAMIA HASSAN BIN SABIT — DEOBAND VERIFIED PRAYER CALENDAR VALIDATION ===');

  const delhiLoc = INITIAL_INDIAN_PRAYER_LOCATIONS.find(l => l.id === INSTITUTION_DEFAULT_LOCATION_ID)!;
  const deobandLoc = INITIAL_INDIAN_PRAYER_LOCATIONS.find(l => l.id === 'loc-up-deoband')!;
  const saharanpurLoc = INITIAL_INDIAN_PRAYER_LOCATIONS.find(l => l.id === 'loc-up-saharanpur')!;
  assert.ok(delhiLoc && deobandLoc && saharanpurLoc, 'New Delhi, Deoband & Saharanpur locations must exist');

  // ------------------------------------------------------------------
  // 1. Validate CSV Import Workflow with Clearly Identified Synthetic Data
  // ------------------------------------------------------------------
  console.log('1. Validating CSV import workflow for New Delhi, Deoband & Saharanpur...');
  memorySessionStorage.set('jh_preview_role', 'president');

  const presidentActor = 'Qari Muhammad Huzaifa Nawabi';
  const syntheticSourceName = '[TEST-ONLY SYNTHETIC SAMPLE] Verified Chart Validation';
  const syntheticSourceRef = 'TEST-VALIDATION-LEDGER-2026-CSV';

  const makeCsvForDate = (dateIso: string, f: string, s: string, d: string, a: string, m: string, i: string) =>
    [
      'date_iso,fajr,sunrise,dhuhr,asr,maghrib,isha,sehri_ends,iftar,verification_notes',
      `${dateIso},${f},${s},${d},${a},${m},${i},${f},${m},Synthetic validation test entry (not official printed timings)`
    ].join('\n');

  const delhiCsv = parseVerifiedTimetableImport(
    makeCsvForDate('2026-12-01', '05:25 AM', '06:55 AM', '12:12 PM', '03:45 PM', '05:24 PM', '06:51 PM'),
    delhiLoc,
    syntheticSourceName,
    `${syntheticSourceRef}-DL`,
    presidentActor
  );
  const deobandCsv = parseVerifiedTimetableImport(
    makeCsvForDate('2026-12-01', '05:26 AM', '06:57 AM', '12:10 PM', '03:42 PM', '05:21 PM', '06:49 PM'),
    deobandLoc,
    syntheticSourceName,
    `${syntheticSourceRef}-DBD`,
    presidentActor
  );
  const saharanpurCsv = parseVerifiedTimetableImport(
    makeCsvForDate('2026-12-01', '05:27 AM', '06:58 AM', '12:11 PM', '03:43 PM', '05:22 PM', '06:50 PM'),
    saharanpurLoc,
    syntheticSourceName,
    `${syntheticSourceRef}-SRE`,
    presidentActor
  );

  assert.strictEqual(delhiCsv.success, true);
  assert.strictEqual(deobandCsv.success, true);
  assert.strictEqual(saharanpurCsv.success, true);

  if (delhiCsv.success && deobandCsv.success && saharanpurCsv.success) {
    const res1 = await supabaseDataService.importVerifiedPrayerEntries(delhiCsv.entries, 'president', presidentActor);
    const res2 = await supabaseDataService.importVerifiedPrayerEntries(deobandCsv.entries, 'president', presidentActor);
    const res3 = await supabaseDataService.importVerifiedPrayerEntries(saharanpurCsv.entries, 'president', presidentActor);
    assert.strictEqual(res1.success && res1.importedCount === 1, true);
    assert.strictEqual(res2.success && res2.importedCount === 1, true);
    assert.strictEqual(res3.success && res3.importedCount === 1, true);
  }

  const allImportedCsv = await supabaseDataService.getVerifiedPrayerCalendars(undefined, true, 'president');
  for (const locId of [delhiLoc.id, deobandLoc.id, saharanpurLoc.id]) {
    const rec = allImportedCsv.find(e => e.location_id === locId && e.date_iso === '2026-12-01');
    assert.ok(rec, `Imported entry missing for ${locId}`);
    assert.ok(rec!.city.length > 0);
    assert.strictEqual(rec!.date_iso, '2026-12-01');
    assert.strictEqual(rec!.source_name, syntheticSourceName);
    assert.ok((rec!.source_reference || '').startsWith(syntheticSourceRef));
    assert.strictEqual(rec!.verified_by, presidentActor);
    assert.strictEqual(rec!.status, 'published');
  }

  // ------------------------------------------------------------------
  // 2. Validate JSON Import Workflow + Draft -> President Publish Approval
  // ------------------------------------------------------------------
  console.log('2. Validating JSON import workflow & President draft approval...');
  const jsonPayload = JSON.stringify([
    {
      date_iso: '2026-12-02',
      fajr: '05:27 AM',
      sunrise: '06:58 AM',
      dhuhr: '12:11 PM',
      asr: '03:43 PM',
      maghrib: '05:21 PM',
      isha: '06:49 PM',
      source_name: '[TEST-ONLY SYNTHETIC SAMPLE] JSON Verified Calendar',
      source_reference: 'TEST-VALIDATION-JSON-2026-01',
      status: 'published',
      verification_notes: 'Synthetic JSON validation row'
    },
    {
      date_iso: '2026-12-03',
      fajr: '05:28 AM',
      sunrise: '06:59 AM',
      dhuhr: '12:11 PM',
      asr: '03:43 PM',
      maghrib: '05:21 PM',
      isha: '06:50 PM',
      source_name: '[TEST-ONLY SYNTHETIC SAMPLE] JSON Draft Calendar',
      source_reference: 'TEST-VALIDATION-JSON-2026-DRAFT',
      status: 'draft'
    }
  ]);

  const parsedJson = parseVerifiedTimetableImport(
    jsonPayload,
    deobandLoc,
    '[TEST-ONLY SYNTHETIC SAMPLE] Fallback Source',
    'TEST-REF-JSON',
    presidentActor
  );
  assert.strictEqual(parsedJson.success, true);
  if (parsedJson.success) {
    const jsonImportRes = await supabaseDataService.importVerifiedPrayerEntries(
      parsedJson.entries,
      'president',
      presidentActor
    );
    assert.strictEqual(jsonImportRes.success, true);
    assert.strictEqual(jsonImportRes.importedCount, 2);
  }

  // Verify draft row is NOT exposed to public reads before approval
  const publicBeforePublish = await supabaseDataService.getVerifiedPrayerCalendars(deobandLoc.id, false, 'guest');
  assert.ok(publicBeforePublish.some(e => e.date_iso === '2026-12-02'));
  assert.ok(!publicBeforePublish.some(e => e.date_iso === '2026-12-03'), 'Draft entry must remain hidden from public');

  const draftRow = (await supabaseDataService.getVerifiedPrayerCalendars(deobandLoc.id, true, 'president')).find(
    e => e.date_iso === '2026-12-03'
  )!;
  assert.strictEqual(draftRow.status, 'draft');

  // Non-President roles CANNOT approve & publish draft
  for (const denied of ['guest', 'student', 'teacher', 'nazim', 'nazim_e_taleemaat', 'accountant']) {
    memorySessionStorage.set('jh_preview_role', denied);
    const pubDeny = await supabaseDataService.publishVerifiedPrayerEntry(draftRow.id, denied, 'Unauthorized User');
    assert.strictEqual(pubDeny.success, false, `Role ${denied} must never publish draft verified calendars`);
  }

  // President approves & publishes draft
  memorySessionStorage.set('jh_preview_role', 'president');
  const pubOk = await supabaseDataService.publishVerifiedPrayerEntry(draftRow.id, 'president', presidentActor);
  assert.strictEqual(pubOk.success, true);
  assert.strictEqual(pubOk.entry?.status, 'published');

  const publicAfterPublish = await supabaseDataService.getVerifiedPrayerCalendars(deobandLoc.id, false, 'guest');
  assert.ok(publicAfterPublish.some(e => e.date_iso === '2026-12-03'), 'Approved entry must become publicly visible');

  // ------------------------------------------------------------------
  // 3 & 4. Reject Incomplete or Unverified Entries from Publication
  // ------------------------------------------------------------------
  console.log('3. Testing strict rejection of incomplete or unverified calendar entries...');
  assert.strictEqual(isValidPrayerTimeString('05:18 AM'), true);
  assert.strictEqual(isValidPrayerTimeString('17:24'), true);
  assert.strictEqual(isValidPrayerTimeString('TBD'), false);
  assert.strictEqual(isValidPrayerTimeString('25:99'), false);

  // Parser rejections
  assert.strictEqual(
    parseVerifiedTimetableImport('', deobandLoc, syntheticSourceName, 'REF-1', presidentActor).success,
    false
  );
  assert.strictEqual(
    parseVerifiedTimetableImport('[]', deobandLoc, syntheticSourceName, 'REF-1', presidentActor).success,
    false
  );
  assert.strictEqual(
    parseVerifiedTimetableImport(
      makeCsvForDate('2026-12-10', '05:20 AM', '06:50 AM', '12:10 PM', '03:40 PM', '05:20 PM', '06:45 PM'),
      deobandLoc,
      '', // missing source_name
      'REF-1',
      presidentActor
    ).success,
    false
  );
  assert.strictEqual(
    parseVerifiedTimetableImport(
      makeCsvForDate('2026-12-10', '05:20 AM', '06:50 AM', '12:10 PM', '03:40 PM', '05:20 PM', '06:45 PM'),
      deobandLoc,
      syntheticSourceName,
      '', // missing source_reference
      presidentActor
    ).success,
    false
  );
  assert.strictEqual(
    parseVerifiedTimetableImport(
      makeCsvForDate('2026-12-10', '05:20 AM', '06:50 AM', '12:10 PM', '03:40 PM', '05:20 PM', '06:45 PM'),
      deobandLoc,
      syntheticSourceName,
      'REF-1',
      '' // missing verified_by
    ).success,
    false
  );
  assert.strictEqual(
    parseVerifiedTimetableImport(
      'date_iso,fajr,sunrise,dhuhr,asr,maghrib,isha\n2026-12-10,TBD,06:50 AM,12:10 PM,03:40 PM,05:20 PM,06:45 PM',
      deobandLoc,
      syntheticSourceName,
      'REF-1',
      presidentActor
    ).success,
    false
  );

  // Direct service publication rejections
  const missingSourceRefSave = await supabaseDataService.saveVerifiedPrayerEntry(
    {
      location_id: deobandLoc.id,
      date_iso: '2026-12-11',
      fajr: '05:28 AM',
      sunrise: '06:58 AM',
      dhuhr: '12:11 PM',
      asr: '03:43 PM',
      maghrib: '05:21 PM',
      isha: '06:50 PM',
      source_name: syntheticSourceName,
      source_reference: '', // missing on published entry
      status: 'published'
    },
    'president',
    presidentActor
  );
  assert.strictEqual(missingSourceRefSave.success, false, 'Published entry without source_reference must fail');

  const unknownLocSave = await supabaseDataService.saveVerifiedPrayerEntry(
    {
      location_id: 'loc-unknown-999',
      date_iso: '2026-12-11',
      fajr: '05:28 AM',
      sunrise: '06:58 AM',
      dhuhr: '12:11 PM',
      asr: '03:43 PM',
      maghrib: '05:21 PM',
      isha: '06:50 PM',
      source_name: syntheticSourceName,
      source_reference: 'TEST-REF',
      status: 'published'
    },
    'president',
    presidentActor
  );
  assert.strictEqual(unknownLocSave.success, false, 'Entry with unregistered location_id must fail');

  const incompleteSlotsSave = await supabaseDataService.saveVerifiedPrayerEntry(
    {
      location_id: deobandLoc.id,
      date_iso: '2026-12-11',
      fajr: '05:28 AM',
      sunrise: '06:58 AM',
      dhuhr: '12:11 PM',
      asr: '', // incomplete
      maghrib: '05:21 PM',
      isha: '06:50 PM',
      source_name: syntheticSourceName,
      source_reference: 'TEST-REF',
      status: 'published'
    },
    'president',
    presidentActor
  );
  assert.strictEqual(incompleteSlotsSave.success, false, 'Incomplete slots must fail');

  // Atomic batch validation test (1 good row + 1 invalid row -> 0 rows saved)
  const atomicFailBatch = await supabaseDataService.importVerifiedPrayerEntries(
    [
      {
        location_id: delhiLoc.id,
        date_iso: '2026-12-20',
        fajr: '05:30 AM',
        sunrise: '07:02 AM',
        dhuhr: '12:15 PM',
        asr: '03:44 PM',
        maghrib: '05:24 PM',
        isha: '06:53 PM',
        source_name: syntheticSourceName,
        source_reference: 'TEST-ATOMIC-OK',
        status: 'published'
      },
      {
        location_id: delhiLoc.id,
        date_iso: '2026-12-21',
        fajr: '05:30 AM',
        sunrise: '07:02 AM',
        dhuhr: '12:15 PM',
        asr: '03:44 PM',
        maghrib: '05:24 PM',
        isha: '06:53 PM',
        source_name: syntheticSourceName,
        source_reference: '', // bad row triggers full batch rollback
        status: 'published'
      }
    ],
    'president',
    presidentActor
  );
  assert.strictEqual(atomicFailBatch.success, false);
  const checkPartialLeak = await supabaseDataService.getVerifiedPrayerCalendars(delhiLoc.id, true, 'president');
  assert.ok(!checkPartialLeak.some(e => e.date_iso === '2026-12-20'), 'Atomic failure must prevent partial batch persistence');

  // ------------------------------------------------------------------
  // 5, 6 & 7. Publication Modes, Authenticity Non-Mislabelling & Separate Jama'at
  // ------------------------------------------------------------------
  console.log('4. Validating three publication modes, authenticity labels & Jamaat separation...');
  const deobandEntries = await supabaseDataService.getVerifiedPrayerCalendars(deobandLoc.id, false, 'guest');

  // Date WITH verified entry: 2026-12-01; Date WITHOUT verified entry: 2026-12-15
  const verifiedDate = { year: 2026, month: 12, day: 1 };
  const unverifiedDate = { year: 2026, month: 12, day: 15 };

  // Mode 1: hybrid_verified_first
  const hybridHasVerified = resolveDayPrayerPresentation(
    deobandLoc,
    { ...DEFAULT_PRAYER_CALCULATION_SETTINGS, timetable_mode: 'hybrid_verified_first' },
    verifiedDate,
    deobandEntries
  );
  const hybridNoVerified = resolveDayPrayerPresentation(
    deobandLoc,
    { ...DEFAULT_PRAYER_CALCULATION_SETTINGS, timetable_mode: 'hybrid_verified_first' },
    unverifiedDate,
    deobandEntries
  );
  assert.strictEqual(hybridHasVerified.ok && hybridHasVerified.sourceKind === 'verified_calendar', true);
  assert.strictEqual(hybridNoVerified.ok && hybridNoVerified.sourceKind === 'astronomical_estimate', true);
  if (hybridNoVerified.ok) {
    assert.strictEqual(hybridNoVerified.verifiedEntry, undefined, 'Estimated day must never attach verifiedEntry');
  }

  // Mode 2: verified_calendar_only
  const strictHasVerified = resolveDayPrayerPresentation(
    deobandLoc,
    { ...DEFAULT_PRAYER_CALCULATION_SETTINGS, timetable_mode: 'verified_calendar_only' },
    verifiedDate,
    deobandEntries
  );
  const strictNoVerified = resolveDayPrayerPresentation(
    deobandLoc,
    { ...DEFAULT_PRAYER_CALCULATION_SETTINGS, timetable_mode: 'verified_calendar_only' },
    unverifiedDate,
    deobandEntries
  );
  assert.strictEqual(strictHasVerified.ok && strictHasVerified.sourceKind === 'verified_calendar', true);
  assert.strictEqual(strictNoVerified.ok, false);
  if (!strictNoVerified.ok && 'missingVerifiedCalendarOnly' in strictNoVerified) {
    assert.strictEqual(strictNoVerified.missingVerifiedCalendarOnly, true);
  }
  const monthlyStrict = calculateMonthlyPrayerTimetable(
    deobandLoc,
    { ...DEFAULT_PRAYER_CALCULATION_SETTINGS, timetable_mode: 'verified_calendar_only' },
    2026,
    12,
    deobandEntries
  );
  assert.strictEqual(monthlyStrict.ok, true);
  if (monthlyStrict.ok) {
    const dec01 = monthlyStrict.days.find(d => d.date_iso === '2026-12-01');
    const dec15 = monthlyStrict.days.find(d => d.date_iso === '2026-12-15');
    assert.strictEqual(dec01?.formatted.fajr, '05:26 AM');
    assert.strictEqual(dec15?.formatted.fajr, '—', 'Missing entry in verified_calendar_only mode must not fabricate time');
  }

  // Mode 3: calculated_estimate_only
  const estOnly = resolveDayPrayerPresentation(
    deobandLoc,
    { ...DEFAULT_PRAYER_CALCULATION_SETTINGS, timetable_mode: 'calculated_estimate_only' },
    verifiedDate,
    deobandEntries
  );
  assert.strictEqual(estOnly.ok && estOnly.sourceKind === 'astronomical_estimate', true);
  if (estOnly.ok) {
    assert.strictEqual(estOnly.verifiedEntry, undefined, 'calculated_estimate_only must never attach verified entry');
  }

  // Authenticity non-mislabelling check
  assert.strictEqual(PRAYER_CALCULATION_METHOD_DOCS.DarulUloomDeobandIndia.isAstronomicalEstimateForDeoband, true);
  assert.ok(DEOBAND_METHODOLOGY_RESEARCH_STATUS.unverifiedOfficialAspects.length >= 2);
  assert.ok(!JSON.stringify(PRAYER_CALCULATION_METHOD_DOCS).includes('University of Islamic Sciences, Karachi'));

  // Mosque Jama'at separation check
  const jSave = await supabaseDataService.saveMosqueJamaatSchedule(
    {
      location_id: saharanpurLoc.id,
      masjid_name_en: '[TEST-ONLY] Saharanpur Validation Masjid',
      fajr_jamaat: '06:05 AM',
      dhuhr_jamaat: '01:30 PM',
      asr_jamaat: '04:10 PM',
      maghrib_jamaat: '3 min after Sunset',
      isha_jamaat: '07:45 PM',
      jumuah_khutbah_time: '01:15 PM',
      jumuah_jamaat_time: '01:45 PM',
      effective_from: '2026-12-01'
    },
    'president',
    presidentActor
  );
  assert.strictEqual(jSave.success, true);
  const saharanpurVerified = (await supabaseDataService.getVerifiedPrayerCalendars(saharanpurLoc.id, false, 'guest')).find(
    v => v.date_iso === '2026-12-01'
  );
  const saharanpurJamaat = (await supabaseDataService.getMosqueJamaatSchedules(saharanpurLoc.id, false, 'guest'))[0];
  assert.strictEqual(saharanpurVerified?.fajr, '05:27 AM', 'Shariah start time remains unchanged');
  assert.strictEqual(saharanpurJamaat?.fajr_jamaat, '06:05 AM', 'Mosque Jamaat time stays separate');

  // ------------------------------------------------------------------
  // 8. Clean Up Synthetic Validation Entries & Verify Nazim Boundary
  // ------------------------------------------------------------------
  console.log('5. Verifying President-only permissions & cleaning up synthetic test rows...');
  memorySessionStorage.set('jh_preview_role', 'nazim_e_taleemaat');
  await (async () => {
    // Even if Nazim somehow tries to delete or insert verified calendar
    const delDeny = await supabaseDataService.deleteVerifiedPrayerEntry(draftRow.id, 'nazim_e_taleemaat', 'Nazim');
    assert.strictEqual(delDeny.success, false);
  })();

  memorySessionStorage.set('jh_preview_role', 'president');
  for (const row of await supabaseDataService.getVerifiedPrayerCalendars(undefined, true, 'president')) {
    if (row.source_name.includes('[TEST-ONLY SYNTHETIC SAMPLE]')) {
      const dRes = await supabaseDataService.deleteVerifiedPrayerEntry(row.id, 'president', presidentActor);
      assert.strictEqual(dRes.success, true);
    }
  }
  if (jSave.schedule) {
    await supabaseDataService.deleteMosqueJamaatSchedule(jSave.schedule.id, 'president', presidentActor);
  }

  // ------------------------------------------------------------------
  // 9. Static Verification of Staging Migration SQL & RLS (No SQL Execution)
  // ------------------------------------------------------------------
  console.log('6. Performing static verification of staging SQL & RLS policies (read-only)...');
  const sqlPath = path.resolve(process.cwd(), 'supabase/migrations/20261114_proposed_prayer_times_and_staff_governance.sql');
  const sqlText = fs.readFileSync(sqlPath, 'utf8');
  const sqlStatementsOnly = sqlText.replace(/--.*$/gm, '');
  assert.ok(!sqlText.includes("DEFAULT 'Karachi'"), 'Karachi must not be default in staging migration');
  assert.ok(sqlText.includes("DEFAULT 'DarulUloomDeobandIndia'"));
  assert.ok(sqlText.includes("'loc-up-deoband'"));
  assert.ok(sqlText.includes("'loc-up-saharanpur'"));
  assert.ok(sqlText.includes('CREATE TABLE IF NOT EXISTS public.verified_prayer_timetables'));
  assert.ok(sqlText.includes('CREATE TABLE IF NOT EXISTS public.mosque_jamaat_schedules'));
  assert.ok(sqlText.includes('chk_verified_prayer_published_complete'));
  assert.ok(sqlText.includes('ALTER TABLE public.verified_prayer_timetables ENABLE ROW LEVEL SECURITY'));
  assert.ok(sqlText.includes('ALTER TABLE public.mosque_jamaat_schedules ENABLE ROW LEVEL SECURITY'));
  assert.ok(sqlText.includes('CREATE POLICY "President manages verified prayer timetables"'));
  assert.ok(sqlText.includes('USING (public.get_auth_role() = \'president\')'));
  assert.ok(!/\bDROP\s+TABLE\b/i.test(sqlStatementsOnly), 'Migration must contain zero DROP TABLE');
  assert.ok(!/\bTRUNCATE\b/i.test(sqlStatementsOnly), 'Migration must contain zero TRUNCATE');

  // ------------------------------------------------------------------
  // 10. Institutional Preservation Checks
  // ------------------------------------------------------------------
  console.log('7. Checking preserved institutional invariants...');
  assert.strictEqual(OFFICIAL_COURSES.length, 8);
  assert.strictEqual(OFFICIAL_COURSES.find(c => c.id === 'alima-course')?.levels?.length, 5);
  assert.strictEqual(OFFICIAL_COURSES.find(c => c.id === 'diniyat')?.levels?.length, 5);
  assert.ok(INITIAL_TEACHERS.some(t => t.id === 'tch-005' && t.name.includes('Mufti Muhammad Arshad')));
  assert.strictEqual(formatCurrency(125000, 'en'), '₹1,25,000');
  const missing = getMissingTranslationKeys();
  assert.strictEqual(missing.en.length + missing.hi.length + missing.ur.length, 0);

  console.log('✅ DEOBAND VERIFIED PRAYER CALENDAR VALIDATION PASSED (100%)');
}

runValidation().catch(err => {
  console.error('❌ Validation failure:', err);
  process.exit(1);
});
