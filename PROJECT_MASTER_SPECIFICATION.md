# JAMIYA HASSAN BIN SABIT (جامعہ حسّان بن ثابتؓ)
## MASTER PROJECT SPECIFICATION & SYSTEM CHARTER
**Document Version:** 1.0.0-PROD-SPEC  
**Author:** Principal Software Architecture & Engineering Team  
**Institution Authority:** President / Super Admin  
**Status:** Submitted for President Approval  
**Date:** October 2026  

---

## 1. INSTITUTIONAL IDENTITY & MOTTO

| Attribute | Specification |
| :--- | :--- |
| **Institution Name (English)** | **JAMIYA HASSAN BIN SABIT** |
| **Institution Name (Urdu)** | **جامعہ حسّان بن ثابتؓ** |
| **Tagline** | **Knowledge • Character • Service** |
| **Core Values** | **ILM (علم) • TARBIYA (تربیت) • AKHLAQ (اخلاق) • KHIDMAT (خدمت)** |
| **Arabic Motto** | **العِلْمُ نُورٌ يَقْذِفُهُ اللهُ فِي قَلْبِ مَنْ يَشَاءُ** |
| **Motto Meaning** | *Knowledge is Light; Allah puts it in the heart of whom He wills.* |
| **Institutional Capacity** | **Exactly 5,000 Students** and **Exactly 2,000 Teachers** (target capacity with modular horizontal scalability) |

---

## 2. EXECUTIVE SYSTEM OBJECTIVES

The digital management platform for **Jamiya Hassan Bin Sabit** is engineered as an enterprise-grade, cloud-persisted, bilingual (Urdu RTL & English LTR) academic and operational ecosystem. The system unifies offline campus administration, digital online education, student and teacher governance, financial management with distinct religious fund segregation, verified parent communications, digital signage, and public outreach into a cohesive, high-security infrastructure.

### Fundamental System Principles:
1. **Real Cloud Persistence:** All critical records persist in PostgreSQL via Supabase. Zero reliance on transient browser `localStorage` for system state or transactional integrity.
2. **Absolute Role-Based Security with Row Level Security (RLS):** Every database row is defended at the database engine level via PostgreSQL RLS policies, ensuring client-side requests cannot bypass authorization boundaries.
3. **No Ordinary Nazim Role:** In strict compliance with institutional governance, there is no generic or unconstrained "Nazim" role. Administrative rights are concentrated in the President, with granularly restricted roles for academic oversight.
4. **Strict Segregation of Campus vs. Online Departments:** Physical campus operations and digital virtual school operations maintain separate student directories, faculty rosters, timetables, fee streams, and grading.
5. **Separation of Sacred & Operational Ledgers:** General Educational Fees, Zakat Donations, and Imdad (Charitable Relief) are kept in completely separate accounting ledgers with dedicated QR codes and non-commingled balances.
6. **Parent Engagement & Verified Automated Notifications:** WhatsApp Business Platform integration provides real-time arrival and departure notifications directly to verified parents upon attendance marking by assigned class teachers.
7. **Exclusivity of Online Teaching Tools:** The real-time multi-lingual Online Interactive Teaching Board is restricted strictly to online classrooms.
8. **Automated Ephemeral Public Results (10-Day Policy):** Examination results approved by the President are published for exactly 10 days on the public portal and Campus LED displays, after which they automatically transition to private authenticated archives.

---

## 3. USER ROLES & ACCESS CONTROL ARCHITECTURE

The system defines exactly eight (8) authorized actors. Any attempt to introduce an unconstrained intermediary role (e.g., standard "Nazim") is prohibited.

```
                               ┌────────────────────────────────────────────────────────┐
                               │                 PRESIDENT / SUPER ADMIN                │
                               │  Supreme Authority • System Configuration • Approvals  │
                               └───────────────────────────┬────────────────────────────┘
                                                           │
        ┌───────────────────────────┬──────────────────────┼──────────────────────┬──────────────────────────┐
        │                           │                      │                      │                          │
┌───────▼────────┐          ┌───────▼────────┐     ┌───────▼────────┐     ┌───────▼────────┐         ┌───────▼────────┐
│NAZIM-TALEEMAAT │          │ CAMPUS TEACHER │     │ ONLINE TEACHER │     │ ALIMA TEACHER  │         │   ACCOUNTANT   │
│ Attendance View│          │ Assigned Class │     │ Assigned Class │     │ Alima Dept Only│         │  Fees & Trans. │
│ Books Upload   │          │ WhatsApp Alert │     │ Live Board     │     │ Female Section │         │  No Zakat Mod. │
└────────────────┘          └───────┬────────┘     └───────┬────────┘     └───────┬────────┘         └───────┬────────┘
                                    │                      │                      │                          │
                                    └──────────────────────┼──────────────────────┘                          │
                                                           │                                                 │
                                            ┌──────────────┴──────────────┐                                  │
                                            │      STUDENT & PARENT       │◄─────────────────────────────────┘
                                            │ Isolated Profile & Progress │ (Receipts & Fee Status)
                                            └─────────────────────────────┘
```

### Role Specifications:

#### 1. President / Super Admin
- **Institutional Authority:** Supreme governance across all departments, faculties, finances, and public portals.
- **Capabilities:**
  - Full CRUD operations over all user accounts (activation, suspension, role assignment).
  - Creation and curriculum configuration of all academic courses, academic years, levels, and subjects.
  - Complete authority over Books & Syllabus repository: Add new books, edit/update existing books, delete books.
  - Approve or reject teacher book requests (additions, updates, deletions).
  - Final approval and publishing authority for Examination Results and Public Advertisements.
  - Oversight of Fees, Zakat, and Imdad ledgers, payment gateways, and official QR codes.
  - Management of Campus TV/LED Display feeds and public website content.
  - Full access to institutional audit logs and analytical dashboards.

#### 2. Nazim-e-Taleemaat (Academic Directorate)
- **Approved Permissions:**
  1. **View Teacher Attendance:** Real-time and historical view across Campus and Online departments.
  2. **View Student Attendance:** Class-wise and student-wise attendance records.
  3. **Manage Books & Syllabus:** Can add, upload, edit, update, and delete books in the central Books & Syllabus repository.
  4. **Approve / Reject Teacher Book Requests:** Review book requests submitted by teachers and apply or reject requested actions.
- **Strictly Prohibited:** Absolutely no authority over student/teacher profile CRUD, admissions, fees, donations, Zakat, Imdad, course creation, system settings, or result publication.

#### 2B. Nazim (Assigned Academic Supervisor - View Only)
- View only assigned classes, schedules, students, and classroom activities.
- Zero CRUD, financial, or system administration permissions.

#### 3. Campus Teacher
- Restricted strictly to assigned physical classrooms.
- Mark daily attendance (Arrival / Departure) for enrolled campus students.
- Trigger verified WhatsApp arrival/departure notifications to parents of assigned students.
- Record classroom activities, homework, and academic remarks.
- Access approved campus syllabus and lesson resources.
- Enter campus examination scores for authorized subjects.
- **Book Requests:** Can submit new book requests, update requests, and deletion requests for their assigned classes only (uploading PDFs, covers, and descriptions). Cannot directly publish, edit, or delete approved books without authorization.
- **Prohibited:** Cannot view online classes, online boards, or unassigned physical classrooms.

#### 4. Online Teacher
- Restricted strictly to assigned virtual classrooms.
- Launch and facilitate virtual classes with integrated video links (Zoom, Google Meet, or Jitsi).
- Operate the **Online Interactive Teaching Board** (multi-script: Urdu, Arabic, English, Hindi).
- Mark online attendance and notify parents of enrolled virtual students.
- Upload digital supplementary study material.
- Conduct online assessments and quizzes.
- **Book Requests:** Can submit new book requests, update requests, and deletion requests for their assigned online classes only. Cannot directly publish, edit, or delete approved books without authorization.
- **Prohibited:** Cannot access campus classroom management or physical room allocations.

#### 5. Alima Teacher
- Operates within the autonomous **Alima Department** (dedicated female higher Islamic studies branch).
- Dedicated Alima dashboard maintaining strict privacy and segregated academic workflows.
- Manage assigned Alima students, attendance, syllabus, and examination evaluations.
- Access curated Alima classical literature and fiqh resources.
- **Book Requests:** Can submit new book requests, update requests, and deletion requests for their assigned Alima classes only. Cannot directly publish, edit, or delete approved books without authorization.

#### 6. Student
- Individual authenticated access to personal student portal.
- View enrolled courses, weekly timetable, attendance summaries, and study resources.
- Access Online Interactive Teaching Board in view-only / collaborative mode during live online sessions.
- View published examination results and personal academic transcripts.
- View personal fee ledger and download official receipts.

#### 7. Parent
- Dedicated multi-child dashboard linking verified parents to their registered wards.
- One-click profile switching between siblings.
- Real-time attendance monitoring with timestamped arrival and departure records.
- Instant viewing of published results, progress cards, and teacher notices.
- Verification of fee status and digital receipt downloads.
- Direct delivery of official WhatsApp attendance alerts.

#### 8. Accountant
- Dedicated financial dashboard focused on operational fee management.
- Record fee collections (Campus and Online), issue official numbered digital receipts.
- Track pending dues, partial payments, and generate student financial clearance certificates.
- Generate operational daily/monthly collection summaries.
- **Explicit Denials:** Cannot alter academic records, attendance, user roles, or system settings. Cannot reallocate Zakat or Imdad funds without explicit President authorization.

---

## 4. ACADEMIC PROGRAM ARCHITECTURE

The academic structure is fully dynamic. Durations, levels, subjects, and book mappings are database-driven and managed by the President.

| Program Key | Canonical Course Name | Urdu Name | Initial Duration | Target Student Capacity | Assigned Department |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `DINIYAT` | **Diniyat** | دینیات | 5 Years | 1,000 | Campus & Online |
| `NAZRA` | **Nazra-ul-Quran** | ناظرہ قرآن کریم | 1 Year | 800 | Campus & Online |
| `HIFZ` | **Hifz-ul-Quran** | حفظ القرآن الکریم | 3 Years | 600 | Campus |
| `TAJWEED` | **Tajweed & Qiraat** | تجوید و قراءت | 1 Year | 400 | Campus & Online |
| `LANG_URDU` | **Urdu Language** | اردو زبان و ادب | 6 Months | 300 | Campus & Online |
| `LANG_ENG` | **English Language** | انگریزی زبان | 1 Year | 300 | Campus & Online |
| `LANG_ARB` | **Arabic Language** | لغة القرآن والادب العربي | 1 Year | 400 | Campus & Online |
| `ALIMA` | **Alima Course** | عالمہ کورس | 5 Years | 1,200 | Dedicated Alima Dept |

---

## 5. BOOKS & SYLLABUS MANAGEMENT: APPROVAL WORKFLOW & REQUEST TRACKING

The Books & Syllabus module implements an approval-based workflow governing all additions, updates, and removals of educational resources.

### 5.1 Dual-Authority Governance Structure
- **President / Super Admin:** Supreme authority over all books, syllabus, courses, academic levels, and classes. Can directly add, edit, or delete any book in the repository. Has full authority to review, approve, or reject teacher requests.
- **Nazim-e-Taleemaat:** Direct administrative authority within Books & Syllabus. Can add, upload, edit, update, and delete books in the central repository. Can review, approve, or reject teacher book requests.
- **Teachers (Campus, Online, Alima):** Restricted strictly to their assigned classes. Teachers cannot directly publish, edit, or delete books. Instead, they submit structured requests with proposed PDFs, covers, and details.

### 5.2 Approval Workflow Lifecycle
```
┌─────────────────────────────────┐
│     TEACHER SUBMISSION          │
│  - New Book Request             │
│  - Book Update Request          │
│  - Book Deletion Request        │
│  (Assigned Classes Only)        │
└────────────────┬────────────────┘
                 │ Status: `pending`
                 ▼
┌────────────────────────────────────────────────────────┐
│     DUAL-AUTHORITY APPROVAL PANEL                      │
│     (Reviewed by President OR Nazim-e-Taleemaat)       │
└───────────────┬────────────────────────┬───────────────┘
                │                        │
       [APPROVE ACTION]         [REJECT ACTION]
                │                        │
                ▼                        ▼
┌──────────────────────────────┐ ┌──────────────────────────────┐
│  APPLY ACTION TO REPOSITORY  │ │  REJECT & RECORD REASON      │
│  - Insert new book, OR       │ │  - Status: `rejected`        │
│  - Update existing book, OR  │ │  - Reason stored in log      │
│  - Delete targeted book      │ │  - Teacher receives feedback │
│  Status: `approved`          │ │  - Repository unchanged      │
└──────────────────────────────┘ └──────────────────────────────┘
```

1. **Submission:** Teacher uploads PDF and cover, selects assigned course/class/subject, specifies request type (`add_book`, `update_book`, `delete_book`), and provides justification.
2. **Isolation:** While in `pending` state, the request has zero impact on the published books repository accessible to students.
3. **Dual Review:** Either the President OR Nazim-e-Taleemaat can act upon the request.
4. **Race Condition & Duplicate Prevention:** The PostgreSQL approval function uses `FOR UPDATE` row locking to ensure that once a request is approved or rejected by either authority, subsequent actions are rejected.
5. **Request Tracking & Audit:** Full tracking of requesting teacher, assigned class, book details, reviewing authority (`reviewed_by_id`), exact timestamp (`reviewed_at`), and rejection reason if applicable.

---

## 6. REVENUE & SACRED FUNDS SEGREGATION

The financial architecture guarantees that holy funds (Zakat and Imdad) are never co-mingled with institutional tuition or general revenues.

```
                                  INSTITUTIONAL TREASURY
                                             │
         ┌───────────────────────────────────┼───────────────────────────────────┐
         │                                   │                                   │
┌────────▼────────┐                 ┌────────▼────────┐                 ┌────────▼────────┐
│  GENERAL FEES   │                 │   ZAKAT FUND    │                 │   IMDAD FUND    │
│  - Tuition      │                 │  - Shariah Must.│                 │  - Disaster     │
│  - Admission    │                 │  - Verified المستحق│              │  - Widow/Orphan │
│  - Exam Fees    │                 │  - 100% Tamleek │                 │  - Medical Aid  │
│  - Dedicated QR │                 │  - Dedicated QR │                 │  - Dedicated QR │
└─────────────────┘                 └─────────────────┘                 └─────────────────┘
```

1. **General Fees Ledger:** Tracks institutional tuition, admissions, transport, and examination fees.
2. **Zakat Ledger:** Strictly governed by Shariah guidelines. Receipts and disbursements are restricted to eligible beneficiaries (*Mustahiqeen-e-Zakat*) verified by institutional assessment. Direct *Tamleek* verification is maintained.
3. **Imdad Ledger:** General charity, community welfare, student emergency financial assistance, and orphan support.
4. **QR Code Integrity:** Each fund has unique banking credentials, UPI IDs, and verified dynamic/static QR codes. Manual upload of bank payment slips is supported with server-side reconciliation and President approval.

---

## 7. EXAMINATION LIFECYCLE & 10-DAY EPHEMERAL PUBLIC DISPLAY

To balance institutional transparency with long-term student data privacy:

```
┌─────────────────┐       ┌─────────────────┐       ┌─────────────────┐       ┌─────────────────┐
│ 1. MARKS ENTRY  │  ──►  │ 2. REVIEW &     │  ──►  │ 3. PUBLISH TO   │  ──►  │ 4. 10-DAY TIMER │
│ Faculty enters  │       │    APPROVAL     │       │    PUBLIC & LED │       │ Automated cron  │
│ subject scores  │       │ President signs │       │ Public & TV feed│       │ expires display │
└─────────────────┘       └─────────────────┘       └─────────────────┘       └────────┬────────┘
                                                                                       │
                                                    ┌─────────────────┐                │
                                                    │ 5. PRIVATE ONLY │  ◄─────────────┘
                                                    │ Archived to     │
                                                    │ Student/Parent  │
                                                    └─────────────────┘
```

1. **Marks Entry:** Authorized faculty input scores for internal assessments, midterms, and finals.
2. **President Approval:** Results remain in `draft` state until formally validated and signed by the President.
3. **Publication:** Upon publication, results become visible on the public website and the Campus TV/LED display stream.
4. **Automated 10-Day Expiry:** An automated edge trigger computes `published_at + INTERVAL '10 days'`. After this interval, public endpoints filter out the result records.
5. **Permanent Archival:** Student and parent portals retain perpetual authenticated access to historical report cards and official transcripts.

---

## 8. PARENT WHATSAPP ATTENDANCE NOTIFICATION SPECIFICATION

Attendance check-in triggers an automated dispatch through the WhatsApp Cloud API:

- **Template Identifier:** `jhasan_attendance_notification_v1`
- **Languages Supported:** Urdu (`ur`) and English (`en_US`)
- **Format:**
```text
Assalamu Alaikum,

Your child has arrived at JAMIYA HASSAN BIN SABIT.

Student: {{student_name}}
Class: {{class_name}}
Date: {{attendance_date}}
Arrival Time: {{arrival_time}}
Attendance: Present

Thank you.
JAMIYA HASSAN BIN SABIT
جامعہ حسّان بن ثابتؓ
```
- **Security & Delivery Controls:**
  - Idempotency keys prevent duplicate dispatches within 12 hours for the same student session.
  - Delivery logs record message status: `QUEUED`, `SENT`, `DELIVERED`, `READ`, or `FAILED`.
  - Parent consent records are tracked in compliance with global messaging privacy standards.

---

## 9. ONLINE INTERACTIVE TEACHING BOARD

Exclusively available in the Online Classrooms. Designed to emulate an advanced madrasa whiteboard:

1. **Multi-Script Typing Engine:** Native switching between Nastaliq Urdu, Naskh Arabic, English, and Devanagari Hindi with auto-adjusting RTL/LTR cursor behavior.
2. **Rich Pedagogical Formatting:** Headings, Hadith text highlighting, Ayah callout blocks, vocabulary comparison tables, and step-by-step Q&A cards.
3. **Realtime WebSocket Synchronization:** Built on Supabase Realtime Channels. Broadcasts canvas and board delta mutations to all connected students with sub-100ms latency.
4. **Lesson Archival & Student Handouts:** One-click conversion of board state into downloadable vector PDF study guides.

---

## 10. PUBLIC LED DISPLAY & DIGITAL SIGNAGE (CAMPUS KIOSK)

A specialized full-screen, low-latency kiosk view (`/display/kiosk`) designed for high-resolution displays across the institutional campus:
- **Carousel Rotation:**
  1. Live Hijri & Gregorian clock with prayer (*Salah*) timings.
  2. Daily Hadith & Tasbeeh of the day.
  3. Active published examination results (during the 10-day window).
  4. President-approved institutional announcements and event notices.
  5. President-approved commercial and community advertisements.
- **Hardware Agnostic:** Optimized for Android Smart TVs, Raspberry Pi signage boxes, and commercial web-enabled LED video walls.

---

## 11. INSTITUTION CAPACITY COMMITMENT

- **Design Target:** 5,000 Active Students and 2,000 Active Faculty Members.
- **Database Indexing:** B-Tree and Composite indexing over `(department_id, class_id, status)` and `(academic_year_id, course_id)` ensure query times under 20ms even under peak concurrent morning attendance operations.
- **High Concurrency Readiness:** Connection pooling via Supabase Supavisor and serverless edge caching for public website visitors.

