// Comprehensive Non-Destructive Browser Data Backup Verification Tests (Mock Data Only)
import assert from 'node:assert';

const expectedStatic26JhKeys = [
  'jh_accountant_perms_v1',
  'jh_admissions_local',
  'jh_ads_local',
  'jh_attendance_notifications',
  'jh_attendance_records',
  'jh_boards_snapshot',
  'jh_books_local',
  'jh_classes_local',
  'jh_course_subjects_local',
  'jh_diniyat_levels_local',
  'jh_enrollments_local',
  'jh_fee_invoices_v1',
  'jh_free_trial_configs_local',
  'jh_holidays_local',
  'jh_imdad_applications_v1',
  'jh_ledger_entries_v1',
  'jh_payment_audit_v2',
  'jh_payment_records_v2',
  'jh_president_allowlist_local',
  'jh_qr_configs_v2',
  'jh_students_local',
  'jh_student_trials',
  'jh_teacher_logs_local',
  'jh_teachers_local',
  'jh_video_lessons',
  'jh_zakat_rates_v1'
];

const memoryLocalStorage = new Map<string, string>();
const memorySessionStorage = new Map<string, string>();

let exportPhaseActive = false;
let writeCallsDuringExport = 0;
let removeCallsDuringExport = 0;
let clearCallsDuringExport = 0;

const guardedLocalStorage = {
  getItem: (k: string) => memoryLocalStorage.get(k) ?? null,
  setItem: (k: string, v: string) => {
    if (exportPhaseActive) writeCallsDuringExport += 1;
    memoryLocalStorage.set(k, v);
  },
  removeItem: (k: string) => {
    if (exportPhaseActive) removeCallsDuringExport += 1;
    memoryLocalStorage.delete(k);
  },
  clear: () => {
    if (exportPhaseActive) clearCallsDuringExport += 1;
    memoryLocalStorage.clear();
  },
  key: (i: number) => Array.from(memoryLocalStorage.keys())[i] ?? null,
  get length() {
    return memoryLocalStorage.size;
  }
};

(globalThis as any).localStorage = guardedLocalStorage;
(globalThis as any).sessionStorage = {
  getItem: (k: string) => memorySessionStorage.get(k) ?? null,
  setItem: (k: string, v: string) => memorySessionStorage.set(k, v),
  removeItem: (k: string) => memorySessionStorage.delete(k),
  clear: () => memorySessionStorage.clear()
};
(globalThis as any).CustomEvent = class MockCustomEvent {
  constructor(public type: string) {}
};

let capturedBlobJson = '';
let capturedDownloadFilename = '';
let clickedDownload = false;

(globalThis as any).Blob = class MockBlob {
  constructor(parts: any[]) {
    capturedBlobJson = String(parts?.[0] || '');
  }
};
const NativeURL = globalThis.URL;
class MockURL extends NativeURL {
  static createObjectURL = () => 'blob:mock-backup-url';
  static revokeObjectURL = () => {};
}
(globalThis as any).URL = MockURL;
(globalThis as any).document = {
  createElement: () => ({
    href: '',
    set download(v: string) {
      capturedDownloadFilename = v;
    },
    click: () => {
      clickedDownload = true;
    }
  }),
  body: {
    appendChild: () => {},
    removeChild: () => {}
  }
};
(globalThis as any).window = {
  localStorage: guardedLocalStorage,
  sessionStorage: (globalThis as any).sessionStorage,
  location: { origin: 'http://localhost:3000', hostname: 'localhost' },
  dispatchEvent: () => true
};

async function runTests() {
  console.log('--- RUNNING BROWSER DATA BACKUP VERIFICATION TESTS (MOCK DATA ONLY) ---');

  const { supabaseDataService } = await import('../src/services/supabaseDataService');
  const { OFFICIAL_COURSES, INITIAL_TEACHERS } = await import('../src/data/madrasaData');

  // Seed mock values into all 26 static jh_* keys + madrasa_lang + 2 dynamic jh_board_sync_* keys
  for (const k of expectedStatic26JhKeys) {
    memoryLocalStorage.set(k, JSON.stringify({ mockKey: k, sample: true }));
  }
  memoryLocalStorage.set('madrasa_lang', 'ur');
  memoryLocalStorage.set('jh_board_sync_cls-on-tafseer', JSON.stringify({ ts: 1794596000000, strokes: 4 }));
  memoryLocalStorage.set('jh_board_sync_cls-diniyat-online', JSON.stringify({ ts: 1794596005000, strokes: 9 }));

  const initialKeyCount = memoryLocalStorage.size;
  const initialSnapshotBefore = new Map(memoryLocalStorage);

  // Enable strict write/delete/clear monitoring during exports
  exportPhaseActive = true;

  // 1. Verify scripts/export-browser-localstorage.js
  console.log('Test 1: Verify scripts/export-browser-localstorage.js covers all 26 static jh_*, madrasa_lang & dynamic jh_board_sync_*');
  await import('../scripts/export-browser-localstorage.js');

  assert.strictEqual(clickedDownload, true, 'Browser export script must trigger file download');
  assert.match(
    capturedDownloadFilename,
    /^jhbs-complete-browser-backup-\d{4}-\d{2}-\d{2}\.json$/,
    'Filename must match jhbs-complete-browser-backup-YYYY-MM-DD.json'
  );

  const scriptPayload = JSON.parse(capturedBlobJson);
  assert.strictEqual(scriptPayload.schema_version, 'jhbs-browser-backup-v1');
  assert.strictEqual(scriptPayload.institution, 'JAMIA HASSAN BIN SABIT');
  assert.strictEqual(scriptPayload.president, 'Qari Muhammad Huzaifa Nawabi');
  assert.strictEqual(scriptPayload.currency, 'INR');
  assert.strictEqual(scriptPayload.populated_key_count, 29, 'Must export all 26 static jh_* + madrasa_lang + 2 dynamic board keys');

  for (const k of expectedStatic26JhKeys) {
    assert.ok(k in scriptPayload.data, `Missing static key ${k} in browser export`);
    assert.deepStrictEqual(scriptPayload.data[k], { mockKey: k, sample: true });
  }
  assert.strictEqual(scriptPayload.data.madrasa_lang, 'ur');
  assert.deepStrictEqual(scriptPayload.data['jh_board_sync_cls-on-tafseer'], { ts: 1794596000000, strokes: 4 });
  assert.deepStrictEqual(scriptPayload.data['jh_board_sync_cls-diniyat-online'], { ts: 1794596005000, strokes: 9 });
  console.log('  ✓ scripts/export-browser-localstorage.js verified');

  // 2. Verify supabaseDataService.exportAllBrowserLocalStorageBackup()
  console.log('Test 2: Verify in-app exportAllBrowserLocalStorageBackup() matches script coverage');
  const serviceFullBackup = supabaseDataService.exportAllBrowserLocalStorageBackup();
  assert.strictEqual(serviceFullBackup.populated_key_count, 29);
  for (const k of expectedStatic26JhKeys) {
    assert.ok(k in serviceFullBackup.data, `Missing static key ${k} in in-app full export`);
  }
  assert.strictEqual(serviceFullBackup.data.madrasa_lang, 'ur');
  assert.ok('jh_board_sync_cls-diniyat-online' in serviceFullBackup.data);
  console.log('  ✓ exportAllBrowserLocalStorageBackup() verified');

  // 3. Verify President Finance JSON Export (exportLocalFinanceBackup)
  console.log('Test 3: Verify President Finance JSON Export');
  const financeBackup = supabaseDataService.exportLocalFinanceBackup();
  assert.strictEqual(financeBackup.institution, 'JAMIA HASSAN BIN SABIT');
  assert.strictEqual(financeBackup.currency, 'INR');
  assert.strictEqual(financeBackup.president, 'Qari Muhammad Huzaifa Nawabi');
  assert.ok(Array.isArray(financeBackup.data.qr_configs));
  assert.ok(Array.isArray(financeBackup.data.payment_records));
  assert.ok(Array.isArray(financeBackup.data.fee_invoices));
  assert.ok(Array.isArray(financeBackup.data.ledger_entries));
  assert.ok(Array.isArray(financeBackup.data.payment_audit_logs));
  assert.ok(Array.isArray(financeBackup.data.imdad_applications));
  assert.ok(financeBackup.data.accountant_permissions && typeof financeBackup.data.accountant_permissions === 'object');
  console.log('  ✓ exportLocalFinanceBackup() verified');

  // 4. Verify President Advertisement JSON Export (exportLocalAdvertisementsBackup)
  console.log('Test 4: Verify President Advertisement JSON Export');
  const adsJson = supabaseDataService.exportLocalAdvertisementsBackup();
  const adsBackup = JSON.parse(adsJson);
  assert.strictEqual(adsBackup.institution, 'JAMIA HASSAN BIN SABIT');
  assert.strictEqual(adsBackup.currency, 'INR');
  assert.strictEqual(adsBackup.president, 'Qari Muhammad Huzaifa Nawabi');
  assert.ok(Array.isArray(adsBackup.advertisements) && adsBackup.advertisements.length > 0);
  console.log('  ✓ exportLocalAdvertisementsBackup() verified');

  // 5. Assert Non-Destructive Invariant (ZERO writes, deletes, or clears during exports)
  exportPhaseActive = false;
  assert.strictEqual(writeCallsDuringExport, 0, 'Exports must NEVER call localStorage.setItem');
  assert.strictEqual(removeCallsDuringExport, 0, 'Exports must NEVER call localStorage.removeItem');
  assert.strictEqual(clearCallsDuringExport, 0, 'Exports must NEVER call localStorage.clear');
  assert.strictEqual(memoryLocalStorage.size, initialKeyCount, 'localStorage key count must stay identical');
  for (const [k, v] of initialSnapshotBefore.entries()) {
    assert.strictEqual(memoryLocalStorage.get(k), v, `Key ${k} value must remain completely unaltered`);
  }

  // 6. Confirm Institutional Courses (8), Alima Levels (5), and tch-005 Preserved
  assert.strictEqual(OFFICIAL_COURSES.length, 8, 'All 8 official courses preserved');
  const alima = OFFICIAL_COURSES.find(c => c.id === 'alima-course');
  assert.strictEqual(alima?.levels?.length, 5, 'All 5 Alima progression levels preserved');
  const tch005 = INITIAL_TEACHERS.find(t => t.id === 'tch-005');
  assert.strictEqual(tch005?.name, 'Mufti Muhammad Arshad', 'Faculty record tch-005 must remain preserved');

  console.log('\nALL BROWSER DATA BACKUP TESTS PASSED (100% NON-DESTRUCTIVE, MOCK DATA ONLY)!');
}

runTests().catch(err => {
  console.error('Browser backup verification failed:', err);
  process.exit(1);
});
