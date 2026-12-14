# Jamiya Hassan Bin Sabit (جامعہ حسّان بن ثابتؓ)
## Phase 3.8: Safe Backend Readiness & Staging Test Plan

### Executive Status Summary
* **Current Operational Mode:** Client-side local storage persistence and in-memory simulated stores (`jh_video_lessons`).
* **Production Database State:** Preserved and untouched. Zero migrations or destructive SQL executed.
* **Supabase Status:** 
  * `classes`, `courses`, `profiles`, `admissions`: Responding `HTTP 200`.
  * `attendance_records`: Fails with PostgreSQL error `42P17` (Infinite recursion in `students` relation policy).
  * `public.video_lessons`: Responds `HTTP 404` (Table has not yet been provisioned).
  * `storage.buckets`: Empty array `[]` (No buckets provisioned).
* **Remote Backend Real Tests Status:** **BLOCKED** pending deployment to an isolated, disposable staging instance.

---

### 1. Proposed Migration Specification
* **File:** `supabase/migrations/20261017_proposed_video_lessons_and_president_approval.sql`
* **Status:** Prepared for audit; **strictly non-executed on production**.
* **Core Table:** `public.video_lessons`
  * Foreign key constraints to `public.courses(id)` and `public.classes(id)` with `ON DELETE RESTRICT`.
  * Dedicated Presidential approval fields: `president_approved_free` (BOOLEAN), `president_approved_by` (TEXT), `president_approved_at` (TIMESTAMPTZ).
  * Access modes strictly typed: `'free_in_full'`, `'free_trial'`, `'restricted'`.

---

### 2. Zero-Trust Row-Level Security (RLS) Design

The proposed RLS policies eliminate reliance on client-provided `actor.role`:

1. **Anonymous / Public Read (`video_lessons_select_public_free`):**
   * Can only select records where `publication_status = 'published'` AND (`access_type = 'free_in_full' AND president_approved_free = true` OR `access_type = 'free_trial'`).
   * Restricted records are filtered out by the database engine before reaching the network.

2. **Enrolled Student Read (`video_lessons_select_enrolled_student`):**
   * Uses verified `auth.uid()`.
   * Checks `public.get_auth_profile_role() = 'student'`.
   * Subquery against `public.class_enrollments` joins `public.students` where `s.profile_id = auth.uid()` and `ce.status = 'active'`.

3. **Faculty Insert / Update Guard (`video_lessons_insert_teacher`):**
   * Faculty can only manage lessons for their assigned classes (`public.classes.teacher_id`).
   * `WITH CHECK` enforces: `access_type IN ('free_trial', 'restricted') AND president_approved_free = false`.
   * Any attempt by a faculty JWT to insert or update `president_approved_free = true` or `free_in_full` is rejected with an RLS permission violation.

4. **President Sole Approval Authority (`video_lessons_president_all`):**
   * Evaluates `public.get_auth_profile_role() = 'president'::public.app_role`.
   * Only authenticated President credentials can set or revoke `president_approved_free`.

5. **Server-Authoritative Stream Resolver RPC (`get_authorized_lesson_stream`):**
   * Does not expose direct media URLs in public queries.
   * Clients invoke `rpc/get_authorized_lesson_stream(p_lesson_id)`.
   * Verifies credentials against database tables and returns stream grants only to verified callers.

---

### 3. Investigation of PostgreSQL Error 42P17 (Attendance Recursion)

#### Root Cause Analysis:
1. `public.attendance_records` has an RLS policy calling `student_id = public.get_auth_student_id()`.
2. `public.get_auth_student_id()` queries `public.students` (`profile_id = auth.uid()`).
3. `public.students` has policy `"students_select_teacher"`: `USING (public.is_teacher_of_student(id))`.
4. `public.is_teacher_of_student(id)` queries `public.class_enrollments`.
5. `public.class_enrollments` has policy `"enrollments_select_own"`: `USING (student_id = public.get_auth_student_id())`.
6. This queries `public.students` again, triggering an infinite recursive loop (`42P17`).

#### Safe Staging Remediation Path (Prepared in `supabase/migrations/20261014_safe_rls_recursion_repair.sql`):
* Convert security helper functions from `LANGUAGE sql STABLE` to `LANGUAGE plpgsql`. PL/pgSQL functions evaluate procedurally with their own execution contexts and are not inlined into the outer query AST by PostgreSQL's query rewriter.
* Place short-circuiting role checks (`public.get_auth_profile_role() = ...`) before subqueries so that queries from one role never invoke evaluation logic for another role.
* **Safety Mandate:** Do not run this fix on production until verified in staging.

---

### 4. Storage Bucket Configuration & Media Protection

* **Current Storage Status:** `https://gjlkqvwqjqnuboifdroj.supabase.co/storage/v1/bucket` returns `[]`. No storage bucket exists.
* **Current Fallback:** Configured public sample URLs (Google Cloud Storage) with client-side DOM unmounting for restricted classes.
* **Production Signed URL Architecture:**
  1. Once storage bucket `course-recordings` is provisioned as private (`public = false`), files are stored at: `course-recordings/{course_id}/{class_id}/{lesson_id}.mp4`.
  2. The server-side RPC or Edge Function verifies user enrollment and calls:
     ```ts
     const { data, error } = await supabase.storage
       .from('course-recordings')
       .createSignedUrl(objectPath, 900); // 15-minute expiration token
     ```
  3. The client receives the temporary signed URL with an expiring signature token.
  4. Restricted direct links are never leaked or made permanent.

---

### 5. Staging Test Matrix & Verification Protocols

| Test ID | Test Scenario | Target Environment | Method | Expected Status |
| :--- | :--- | :--- | :--- | :--- |
| **ST-01** | Public access to President-approved Fully Free lesson | Staging DB | Anonymous GET | Verified PASS on staging deploy |
| **ST-02** | Public access to President-revoked lesson | Staging DB | Anonymous GET | 0 rows returned (RLS blocked) |
| **ST-03** | Faculty attempt to update `president_approved_free = true` | Staging DB | Teacher JWT | 42501 (Permission Denied) |
| **ST-04** | President enable/disable toggle persistence | Staging DB | President JWT | 200 OK + Updated row committed |
| **ST-05** | Cross-device consistency check | Staging DB | Device A (Pres) / Device B (Student) | Immediate consistent read |
| **ST-06** | Student attendance query without 42P17 recursion | Staging DB | Student JWT | 200 OK (Clean roster) |
| **ST-07** | Teacher attendance entry for assigned class | Staging DB | Teacher JWT | 200 OK (Insert allowed) |
| **ST-08** | Teacher attendance entry for unassigned class | Staging DB | Teacher JWT | 42501 (Blocked by RLS) |
| **ST-09** | Signed URL generation for authorized enrolled student | Staging DB + Storage | Student JWT | Valid 15-min signed token |
| **ST-10** | Signed URL generation rejected for unauthorized viewer | Staging DB + Storage | Anonymous/Guest | 42501 Unauthorized |

---

### 6. User Approvals Required Prior to Production Deployment

The following actions require explicit user approval before execution:
1. **Executing database migrations** (`20261017_proposed_video_lessons_and_president_approval.sql` or `20261014_safe_rls_recursion_repair.sql`) on the live Supabase instance.
2. **Creating Supabase Storage buckets** (`course-recordings` / `course-books`).
3. **Modifying existing student records or class assignments** in the production database.
