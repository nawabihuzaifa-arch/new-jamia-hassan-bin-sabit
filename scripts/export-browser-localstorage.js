/**
 * JAMIA HASSAN BIN SABIT — NON-DESTRUCTIVE BROWSER LOCALSTORAGE BACKUP EXPORT
 *
 * Exports all 26 static jh_* keys (24 in supabaseDataService + 2 in PresidentDashboard),
 * any dynamic jh_board_sync_* whiteboard keys, and language preference (madrasa_lang)
 * into a downloadable JSON snapshot file.
 *
 * SAFETY: Strictly read-only. NEVER clears, mutates, or deletes localStorage or sessionStorage.
 * Usage: Run in browser DevTools Console on the Jamia Hassan Bin Sabit origin,
 *        or use the built-in President Dashboard export buttons:
 *          - Finance -> Payment Settings -> "Export Backup (JSON)"
 *          - Advertisement Management -> "Export JSON Backup"
 */
(function exportJamiaBrowserBackup() {
  if (typeof window === 'undefined' || typeof window.localStorage === 'undefined') {
    throw new Error('Must be executed inside a browser window context with localStorage access.');
  }

  const knownStaticKeys = [
    'jh_accountant_perms_v1',
    'jh_admissions_local',
    'jh_ads_local',
    'jh_attendance_notifications',
    'jh_attendance_records',
    'jh_boards_snapshot',
    'jh_books_local',
    'jh_classes_local',
    'jh_course_subjects_local',
    'jh_daily_islamic_content_v1',
    'jh_diniyat_levels_local',
    'jh_enrollments_local',
    'jh_fee_invoices_v1',
    'jh_free_trial_configs_local',
    'jh_holidays_local',
    'jh_imdad_applications_v1',
    'jh_ledger_entries_v1',
    'jh_nazim_perms_v1',
    'jh_nazim_staff_v1',
    'jh_payment_audit_v2',
    'jh_payment_records_v2',
    'jh_prayer_announcements_v1',
    'jh_prayer_jamaat_schedules_v1',
    'jh_prayer_locations_v1',
    'jh_prayer_selected_location_v1',
    'jh_prayer_settings_v1',
    'jh_prayer_verified_calendar_v1',
    'jh_president_allowlist_local',
    'jh_qr_configs_v2',
    'jh_staff_audit_v1',
    'jh_students_local',
    'jh_student_trials',
    'jh_teacher_logs_local',
    'jh_teachers_local',
    'jh_video_lessons',
    'jh_zakat_imdad_policies_v1',
    'jh_zakat_rates_v1',
    'madrasa_lang'
  ];

  const allMatchingKeys = new Set(knownStaticKeys);
  for (let i = 0; i < window.localStorage.length; i += 1) {
    const k = window.localStorage.key(i);
    if (k && (k.startsWith('jh_') || k === 'madrasa_lang')) {
      allMatchingKeys.add(k);
    }
  }

  const snapshot = {};
  let populatedKeyCount = 0;

  for (const key of Array.from(allMatchingKeys).sort()) {
    const raw = window.localStorage.getItem(key);
    if (raw === null) {
      snapshot[key] = null;
      continue;
    }
    populatedKeyCount += 1;
    try {
      snapshot[key] = JSON.parse(raw);
    } catch {
      snapshot[key] = raw;
    }
  }

  const payload = {
    schema_version: 'jhbs-browser-backup-v1',
    exported_at: new Date().toISOString(),
    origin: window.location?.origin || 'unknown',
    institution: 'JAMIA HASSAN BIN SABIT',
    institution_ur: 'جامعہ حسّان بن ثابتؓ',
    president: 'Qari Muhammad Huzaifa Nawabi',
    address: 'B-20/21/1, Okhla Vihar, Shaheen Bagh, New Delhi, India',
    currency: 'INR',
    populated_key_count: populatedKeyCount,
    total_inspected_keys: Object.keys(snapshot).length,
    data: snapshot
  };

  const json = JSON.stringify(payload, null, 2);
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const dateStamp = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).format(new Date());
  const a = document.createElement('a');
  a.href = url;
  a.download = `jhbs-complete-browser-backup-${dateStamp}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);

  console.info(
    `[JHBS Backup] Exported ${populatedKeyCount} populated localStorage keys (${json.length} bytes). No browser data was cleared.`
  );
  return payload;
})();
