/**
 * JAMIA HASSAN BIN SABIT (جامعہ حسّان بن ثابتؓ)
 * STATIC SCHEMA & MIGRATION INTEGRITY VALIDATOR
 * File: supabase/validate_schema_integrity.js
 * 
 * DISCLAIMER:
 * Static source-code validation verifies syntax, dependency ordering, table/column
 * consistency, and circular dependency graph topology. It is NOT a substitute
 * for live authenticated PostgREST/RLS tests against an isolated database.
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

console.log('====================================================================');
console.log('JAMIA HASSAN BIN SABIT — STATIC SCHEMA INTEGRITY VALIDATOR');
console.log('====================================================================\n');

let totalChecks = 0;
let passedChecks = 0;
let failedChecks = 0;

function assert(description, condition, details = '') {
  totalChecks++;
  if (condition) {
    passedChecks++;
    console.log(`[PASS] ${description}`);
  } else {
    failedChecks++;
    console.error(`[FAIL] ${description}`);
    if (details) console.error(`       Detail: ${details}`);
  }
}

// 1. File Existence Checks
const bootstrapPath = path.join(__dirname, 'staging_bootstrap_candidate.sql');
const remediationPath = path.join(__dirname, 'migrations', '20261022_draft_safe_rls_remediation_plan.sql');
const videoLessonsPath = path.join(__dirname, 'migrations', '20261017_proposed_video_lessons_and_president_approval.sql');

assert('Staging bootstrap candidate exists', fs.existsSync(bootstrapPath));
assert('Phase 4.0 Remediation plan draft exists', fs.existsSync(remediationPath));
assert('Phase 3.8 Video lessons migration draft exists', fs.existsSync(videoLessonsPath));

const bootstrapSQL = fs.readFileSync(bootstrapPath, 'utf8');
const remediationSQL = fs.readFileSync(remediationPath, 'utf8');
const videoLessonsSQL = fs.readFileSync(videoLessonsPath, 'utf8');

// 2. Destructive Commands Detection (Zero Data Loss)
const destructivePatterns = [
  { name: 'DROP TABLE', regex: /\bDROP\s+TABLE\b/i },
  { name: 'TRUNCATE', regex: /\bTRUNCATE\b/i },
  { name: 'DELETE FROM', regex: /\bDELETE\s+FROM\s+(?!auth\.)[a-z_]+/i }
];

destructivePatterns.forEach(({ name, regex }) => {
  assert(`Bootstrap contains zero ${name} statements`, !regex.test(bootstrapSQL));
  assert(`Remediation contains zero ${name} statements`, !regex.test(remediationSQL));
});

// 3. Unsafe Grants Verification
assert('Bootstrap does NOT grant ALL to anon', !/GRANT\s+ALL\s+ON\s+public\.[a-z_]+\s+TO\s+anon/i.test(bootstrapSQL));
assert('Bootstrap does NOT grant ALL to PUBLIC', !/GRANT\s+ALL\s+ON\s+public\.[a-z_]+\s+TO\s+PUBLIC/i.test(bootstrapSQL));
assert('Classes meeting_link is revoked from anon and authenticated', 
  /REVOKE\s+SELECT\s*\(meeting_link\)\s+ON\s+public\.classes\s+FROM\s+anon/i.test(bootstrapSQL));

// 4. Circular Policy Dependency Detection in Bootstrap
// Table students must NEVER reference class_enrollments or attendance_records in its RLS policies
const studentsPolicyMatch = bootstrapSQL.match(/CREATE\s+POLICY\s+"students_[^"]+"\s+ON\s+public\.students[\s\S]*?;/gi) || [];
let studentsQueriesEnrollments = false;
studentsPolicyMatch.forEach(p => {
  if (/class_enrollments|attendance_records/i.test(p)) {
    studentsQueriesEnrollments = true;
  }
});
assert('Acyclic Policy: public.students policies do NOT reference class_enrollments (No 42P17 cycle)', !studentsQueriesEnrollments);

// 5. Column Ground Truth Consistency in Bootstrap
const requiredTables = [
  'profiles', 'courses', 'course_levels', 'teachers', 'students',
  'classes', 'class_enrollments', 'attendance_records', 'admissions',
  'fee_payments', 'institution_profile', 'books', 'donations'
];

requiredTables.forEach(t => {
  assert(`Table public.${t} is defined in bootstrap candidate`, 
    new RegExp(`CREATE\\s+TABLE\\s+IF\\s+NOT\\s+EXISTS\\s+public\\.${t}\\b`, 'i').test(bootstrapSQL));
});

// 6. Alima Purdah Metadata Check & Strict Priority Order in RPC
assert('get_class_meeting_link RPC evaluates authoritative course_id metadata for Alima class',
  /c\.course_id\s*=\s*'alima-course'/i.test(bootstrapSQL));

const rpcMatch = bootstrapSQL.match(/CREATE\s+OR\s+REPLACE\s+FUNCTION\s+public\.get_class_meeting_link[\s\S]*?\$\$;/i);
const rpcBody = rpcMatch ? rpcMatch[0] : '';
const alimaClassIdx = rpcBody.indexOf('IF v_is_alima_class THEN');
const presidentCheckIdx = rpcBody.indexOf("IF v_caller_role = 'president' THEN");

assert('Alima class Purdah restriction is evaluated BEFORE any general President meeting-link bypass',
  alimaClassIdx !== -1 && presidentCheckIdx !== -1 && alimaClassIdx < presidentCheckIdx);

assert('Alima Purdah block strictly restricts access to verified female faculty and enrolled female students without executive bypass',
  /is_alima_teacher\s*=\s*true[\s\S]*?is_alima\s*=\s*true[\s\S]*?strict\s+purdah\s+protocols/i.test(rpcBody));


// 7. Video Lessons Enum Mismatch Correction Check
assert('video_lessons migration does NOT cast to app_role enum in get_auth_profile_role checks',
  !/public\.get_auth_profile_role\(\)\s*=\s*'student'::public\.app_role/i.test(videoLessonsSQL) &&
  !/public\.get_auth_profile_role\(\)\s*=\s*'president'::public\.app_role/i.test(videoLessonsSQL));

// 8. Canonical 8 Courses & 5 Alima Levels in Seed
assert('Bootstrap seeds all 8 official courses',
  /('diniyat'[\s\S]*'nazra-ul-quran'[\s\S]*'hifz-ul-quran'[\s\S]*'tajweed-qiraat'[\s\S]*'alima-course'[\s\S]*'urdu-language'[\s\S]*'arabic-language'[\s\S]*'english-language')/i.test(bootstrapSQL));

assert('Bootstrap seeds all 5 Alima progression levels (I’dadiyah, Ula, Saniyah, Salisah, Dawrah)',
  /alima-lvl-1[\s\S]*alima-lvl-2[\s\S]*alima-lvl-3[\s\S]*alima-lvl-4[\s\S]*alima-lvl-5/i.test(bootstrapSQL));

// 9. President Role Migration Allowlist Security
assert('RLS is explicitly enabled on public.president_role_migration_allowlist',
  /ALTER\s+TABLE\s+public\.president_role_migration_allowlist\s+ENABLE\s+ROW\s+LEVEL\s+SECURITY;/i.test(bootstrapSQL));

assert('Allowlist table revokes all privileges from anon and PUBLIC',
  /REVOKE\s+ALL\s+ON\s+public\.president_role_migration_allowlist\s+FROM\s+anon,\s*PUBLIC;/i.test(bootstrapSQL));

assert('Allowlist policy is strictly restricted to President via get_auth_role()',
  /CREATE\s+POLICY\s+"president_role_allowlist_president_only"\s+ON\s+public\.president_role_migration_allowlist[\s\S]*?public\.get_auth_role\(\)\s*=\s*'president'/i.test(bootstrapSQL));

// 9.1 Role Definition Invariants: Standalone 'nazim' is completely removed, nazim_e_taleemaat preserved
const appRoleEnumMatch = bootstrapSQL.match(/CREATE\s+TYPE\s+public\.app_role\s+AS\s+ENUM\s*\(([^)]+)\)/i);
const appRoleEnumBody = appRoleEnumMatch ? appRoleEnumMatch[1] : '';
assert('public.app_role enum does NOT contain legacy ordinary nazim',
  !/'nazim'(?!_)/i.test(appRoleEnumBody));
assert('public.app_role enum preserves nazim_e_taleemaat as the sole academic director role',
  /'nazim_e_taleemaat'/i.test(appRoleEnumBody));

const typesPath = path.join(__dirname, '..', 'src', 'types', 'index.ts');
if (fs.existsSync(typesPath)) {
  const typesContent = fs.readFileSync(typesPath, 'utf8');
  assert('src/types/index.ts does NOT contain ordinary nazim in ActiveAppRole or LegacyAppRole',
    !/\|\s*'nazim'(?!_)/i.test(typesContent) && !/'admin'\s*\|\s*'nazim'/i.test(typesContent));
}

// 10. Frontend Data Service Queries against public.classes
const dataServicePath = path.join(__dirname, '..', 'src', 'services', 'supabaseDataService.ts');
assert('Frontend supabaseDataService.ts exists', fs.existsSync(dataServicePath));

if (fs.existsSync(dataServicePath)) {
  const dataServiceTS = fs.readFileSync(dataServicePath, 'utf8');

  assert('supabaseDataService contains zero select(\'*\') queries against classes table',
    !/\.from\(['"]classes['"]\)\s*\.select\(['"]\*['"]\)/i.test(dataServiceTS));

  // Extract all .from('classes').select(...) queries
  const classesSelectMatches = dataServiceTS.match(/\.from\(['"]classes['"]\)\s*\.select\(([^)]+)\)/g) || [];
  let directQueryRequestsMeetingLink = false;
  classesSelectMatches.forEach(m => {
    if (m.includes('meeting_link')) {
      directQueryRequestsMeetingLink = true;
    }
  });
  assert('Direct queries against public.classes NEVER request meeting_link column', !directQueryRequestsMeetingLink);

  assert('getClassMeetingLink validates RPC response shape',
    /typeof\s+rpcLink\s*===\s*'string'/i.test(dataServiceTS));

  assert('getClassMeetingLink preserves class access context on RPC error (does not equate RPC error to total class denial)',
    /Class enrollment and schedule access remain intact/i.test(dataServiceTS));
}

// 11. Non-Recursive Profiles Self-Update & Role Immutability Trigger
assert('profiles_update_own contains zero self-referential subqueries against profiles table',
  !/CREATE\s+POLICY\s+"profiles_update_own"[\s\S]*?SELECT\s+p\.role\s+FROM\s+public\.profiles/i.test(bootstrapSQL));

assert('Profile role and active status immutability is enforced via BEFORE UPDATE trigger',
  /trg_enforce_profile_role_immutability/i.test(bootstrapSQL) &&
  /CREATE\s+TRIGGER\s+trg_enforce_profile_role_immutability\s+BEFORE\s+UPDATE\s+ON\s+public\.profiles/i.test(bootstrapSQL));

// 12. Admissions Decision Authority & Bypass Prevention
assert('Nazim-e-Taleemaat direct UPDATE is strictly restricted to academic evaluation states',
  /CREATE\s+POLICY\s+"admissions_update_nazim_academic"[\s\S]*?status\s+IN\s+\('under_review',\s*'interview_scheduled'\)/i.test(bootstrapSQL));

assert('Admissions decision transition is fortified via BEFORE UPDATE trigger',
  /trg_enforce_admission_decision_authority/i.test(bootstrapSQL) &&
  /CREATE\s+TRIGGER\s+trg_enforce_admission_decision_authority\s+BEFORE\s+UPDATE\s+ON\s+public\.admissions/i.test(bootstrapSQL));

assert('Admissions trigger protects applicant identity, contact details, and binds reviewer attribution',
  /Nazim-e-Taleemaat is not permitted to alter applicant identity/i.test(bootstrapSQL) &&
  /NEW\.reviewed_by\s*:=\s*auth\.uid\(\)::text/i.test(bootstrapSQL));

// 13. Audited Application CRUD Grants & Policies
assert('President has INSERT policy on public.teachers for hireTeacher service',
  /CREATE\s+POLICY\s+"teachers_insert_president"\s+ON\s+public\.teachers/i.test(bootstrapSQL));

assert('President has sole INSERT, UPDATE, and DELETE authority on public.students',
  /CREATE\s+POLICY\s+"students_insert_president"\s+ON\s+public\.students/i.test(bootstrapSQL) &&
  /CREATE\s+POLICY\s+"students_update_president"\s+ON\s+public\.students/i.test(bootstrapSQL) &&
  /CREATE\s+POLICY\s+"students_delete_president"\s+ON\s+public\.students/i.test(bootstrapSQL));

assert('Nazim-e-Taleemaat has SELECT-only academic monitoring policy on public.students',
  /CREATE\s+POLICY\s+"students_select_nazim_academic"\s+ON\s+public\.students/i.test(bootstrapSQL));

assert('Public admissions INSERT enforces pending status, non-empty fields, and null reviewer metadata',
  /CREATE\s+POLICY\s+"admissions_insert_public"[\s\S]*?status\s*=\s*'pending'[\s\S]*?reviewed_by\s+IS\s+NULL[\s\S]*?remarks\s+IS\s+NULL/i.test(bootstrapSQL));

assert('Table public.donations declares safe initial status DEFAULT pending',
  /CREATE\s+TABLE\s+IF\s+NOT\s+EXISTS\s+public\.donations\s*\([\s\S]*?status\s+TEXT\s+NOT\s+NULL\s+DEFAULT\s+'pending'/i.test(bootstrapSQL));

assert('Public donations INSERT enforces positive amount, null receipt_number, and status pending',
  /CREATE\s+POLICY\s+"donations_insert_public"[\s\S]*?amount\s*>\s*0[\s\S]*?receipt_number\s+IS\s+NULL[\s\S]*?status\s*=\s*'pending'/i.test(bootstrapSQL));

assert('Financial administration has INSERT policy on public.donations',
  /CREATE\s+POLICY\s+"donations_insert_financial"\s+ON\s+public\.donations/i.test(bootstrapSQL));

assert('Donations status and receipt integrity trigger uses NULL-safe role checks (IS DISTINCT FROM)',
  /CREATE\s+TRIGGER\s+trg_enforce_donation_status_integrity\s+BEFORE\s+INSERT\s+OR\s+UPDATE\s+ON\s+public\.donations/i.test(bootstrapSQL) &&
  /v_role\s+IS\s+DISTINCT\s+FROM\s+'president'[\s\S]*?v_role\s+IS\s+DISTINCT\s+FROM\s+'accountant'/i.test(bootstrapSQL));

assert('Financial officers have INSERT and UPDATE policies on public.fee_payments',
  /CREATE\s+POLICY\s+"fee_payments_insert_financial"\s+ON\s+public\.fee_payments/i.test(bootstrapSQL) &&
  /CREATE\s+POLICY\s+"fee_payments_update_financial"\s+ON\s+public\.fee_payments/i.test(bootstrapSQL));

assert('Academic management has class enrollments INSERT, UPDATE, DELETE permissions and scheduling permissions',
  /GRANT\s+SELECT,\s*INSERT,\s*UPDATE,\s*DELETE\s+ON\s+public\.class_enrollments\s+TO\s+authenticated/i.test(bootstrapSQL) &&
  /CREATE\s+POLICY\s+"enrollments_insert_management"\s+ON\s+public\.class_enrollments/i.test(bootstrapSQL) &&
  /CREATE\s+POLICY\s+"enrollments_update_management"\s+ON\s+public\.class_enrollments/i.test(bootstrapSQL) &&
  /CREATE\s+POLICY\s+"enrollments_delete_management"\s+ON\s+public\.class_enrollments/i.test(bootstrapSQL) &&
  /CREATE\s+POLICY\s+"classes_insert_management"\s+ON\s+public\.classes/i.test(bootstrapSQL));

console.log('\n====================================================================');
console.log(`SUMMARY: ${passedChecks}/${totalChecks} CHECKS PASSED (${failedChecks} FAILS)`);
console.log('====================================================================');

if (failedChecks > 0) {
  process.exit(1);
}

