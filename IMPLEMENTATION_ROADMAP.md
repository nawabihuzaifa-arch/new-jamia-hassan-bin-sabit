# JAMIYA HASSAN BIN SABIT (جامعہ حسّان بن ثابتؓ)
## PHASED IMPLEMENTATION ROADMAP & ENGINEERING MILESTONES
**Document Version:** 1.0.0-PROD-ROADMAP  
**Governance Process:** Sequential Phase Execution • Presidential Sign-Off Required at Each Milestone  
**Total Phases:** 13 Phases  

---

## 1. PHASE EXECUTION OVERVIEW

```
┌─────────────────────────────────────────────────────────────────────────────┐
│ FOUNDATIONAL CORE                                                           │
│ Phase 1: Architecture & DB ──► Phase 2: Public UI ──► Phase 3: Auth & Roles │
└──────────────────────────────────────┬──────────────────────────────────────┘
                                       │
┌──────────────────────────────────────▼──────────────────────────────────────┐
│ ACADEMIC & DEPARTMENTAL OPERATIONS                                          │
│ Phase 4: Campus/Online ────► Phase 5: Courses & Books ──► Phase 6: Attendance│
└──────────────────────────────────────┬──────────────────────────────────────┘
                                       │
┌──────────────────────────────────────▼──────────────────────────────────────┐
│ DIGITAL CLASSROOM & COMMUNICATIONS                                          │
│ Phase 7: WhatsApp API ──────► Phase 8: Online Live Board                    │
└──────────────────────────────────────┬──────────────────────────────────────┘
                                       │
┌──────────────────────────────────────▼──────────────────────────────────────┐
│ FINANCIAL & EVALUATION SYSTEMS                                              │
│ Phase 9: Fees, Zakat, QR ───► Phase 10: Exams & 10-Day Display              │
└──────────────────────────────────────┬──────────────────────────────────────┘
                                       │
┌──────────────────────────────────────▼──────────────────────────────────────┐
│ INSTITUTIONAL OUTREACH, KIOSK & GOVERNANCE                                  │
│ Phase 11: Ads & LED Kiosk ──► Phase 12: Calendar & Events ──► Phase 13: Test│
└─────────────────────────────────────────────────────────────────────────────┘
```

---

## 2. DETAILED PHASE BREAKDOWN

### PHASE 1: Architecture, Folder Structure, Database Design & Permission Matrix
* **Target Timeline:** Milestone 1 (Foundation)
* **Status:** Prepared & Submitted for President Approval
* **Key Deliverables:**
  - Complete technical specification documents.
  - Initial repository layout and configuration files (`package.json`, `tsconfig.json`, `vite.config.ts`, `tailwind.config.js`).
  - PostgreSQL schema migration scripts for all 50+ tables.
  - Complete RLS policy rules and database security functions.
* **Verification & Acceptance Criteria:**
  - All 8 institutional roles defined. Zero reference to ordinary Nazim.
  - Supabase local/cloud project successfully provisions schema and validates RLS tests.
  - President reviews and approves master planning artifacts.

---

### PHASE 2: Professional Public Website & Bilingual Design System
* **Prerequisites:** Phase 1 Approval
* **Key Deliverables:**
  - Core Brand Identity: Emerald Green (`#065f46`), Deep Islamic Green (`#022c22`), Gold/Amber (`#d97706`), crisp typography.
  - Bidirectional Localization engine (`i18next`): Instant Urdu RTL (`Noto Nastaliq Urdu`) and English LTR (`Inter`).
  - Public Pages:
    - Homepage (`/`) with Hero Banner, Arabic Motto (*العلم نور*), Vision & Mission.
    - Academic Programs Showcase (`/courses`).
    - About the Madrasa & Shariah Board (`/about`).
    - Online Admissions Application Form (`/admissions`).
    - Public Islamic Library & Book Reader (`/books`).
    - Events & Gallery Showcase (`/events`, `/gallery`).
    - Public Donations, Zakat & Imdad Portal (`/donate`).
    - External Advertisement Submission Form (`/submit-ad`).
    - Contact Us & Location Map (`/contact`).
  - Mobile responsive drawer and accessible navigation.
* **Verification & Acceptance Criteria:**
  - Layout switches cleanly between Urdu (RTL) and English (LTR) without layout distortion.
  - Fast page loading score (>90 Mobile & Desktop Lighthouse).

---

### PHASE 3: Authentication, User Roles & Secure Dashboards
* **Prerequisites:** Phase 2
* **Key Deliverables:**
  - Universal Authentication Portal (`/login`) supporting Email/Password and Roll Number login.
  - JWT Session management with auto-token refresh via Supabase Auth.
  - Client-side Route Guards (`ProtectedRoute.tsx`) gating access to dedicated dashboards:
    1. `/portal/president` (Full institutional governance).
    2. `/portal/taleemaat` (Strictly restricted attendance viewing & book uploading).
    3. `/portal/campus-teacher` (Assigned physical classes).
    4. `/portal/online-teacher` (Assigned virtual cohorts).
    5. `/portal/alima-teacher` (Dedicated Alima department).
    6. `/portal/student` (Student academic transcript & materials).
    7. `/portal/parent` (Multi-child switcher & progress monitoring).
    8. `/portal/accountant` (Tuition & fee vouchers).
* **Verification & Acceptance Criteria:**
  - Nazim-e-Taleemaat account strictly denied access to student editing, teacher editing, fees, courses, or system settings.
  - Unauthorized direct URL navigation redirects to unauthorized page.
  - Zero exposure of service-role keys in browser console or bundle.

---

### PHASE 4: Campus & Online Departments Segregation
* **Prerequisites:** Phase 3
* **Key Deliverables:**
  - Physical Campus Module: Room numbers, building blocks, classroom capacities, offline timetables.
  - Online Department Module: Global student cohorts, virtual meeting provider links (Zoom/Google Meet/Jitsi), server timezone synchronization.
  - Faculty assignment engine ensuring teachers assigned to Campus cannot access Online department rosters and vice versa.
  - Dedicated Alima Department workflows with female-only faculty and student rosters.
* **Verification & Acceptance Criteria:**
  - Complete isolation between Campus and Online student directories.
  - Online Interactive Teaching Board is completely hidden from Campus department views.

---

### PHASE 5: Academic Courses, Books & Syllabus Management
* **Prerequisites:** Phase 4
* **Key Deliverables:**
  - Dynamic Academic Manager (President Portal):
    - Configure the 8 core courses (Diniyat, Nazra, Hifz, Tajweed, Urdu, English, Arabic, Alima).
    - Manage academic years, progressive levels, subject allocations, credit hours.
  - Books & Syllabus Repository:
    - Supabase Storage integration (`book-pdfs` and `book-covers` buckets).
    - Metadata tagging: Course, Level, Subject, Author, Publisher, bilingual descriptions.
    - Watermarked in-browser PDF reader.
    - Nazim-e-Taleemaat book upload interface (Upload rights enabled; Delete/Modify disabled).
* **Verification & Acceptance Criteria:**
  - President can add new courses or adjust durations dynamically without code changes.
  - Nazim-e-Taleemaat successfully uploads book PDFs, but attempts to delete or modify existing books are rejected by RLS.

---

### PHASE 6: Attendance Management & Parent Panel
* **Prerequisites:** Phase 5
* **Key Deliverables:**
  - High-Speed Attendance Register for Campus and Online faculty:
    - Daily attendance (Present, Absent, Late, Excused).
    - Exact arrival time and departure time logging.
    - Batch marking with keyboard navigation.
  - Teacher Attendance Module: Daily clock-in/out and monthly leave tracking.
  - Nazim-e-Taleemaat Attendance Inspector: Read-only cross-departmental attendance viewer.
  - Dedicated Parent Portal:
    - Multi-child toggle switcher.
    - Real-time timestamped arrival and departure timeline.
    - Monthly attendance percentage cards.
* **Verification & Acceptance Criteria:**
  - Class teachers can only mark attendance for their assigned sections.
  - Nazim-e-Taleemaat can inspect all attendance data but has no UI controls or API access to edit records.
  - Parents only see data for their verified linked children.

---

### PHASE 7: Official WhatsApp Parent Notification Engine
* **Prerequisites:** Phase 6
* **Key Deliverables:**
  - Supabase Edge Function `send-whatsapp-attendance` integrating Meta WhatsApp Cloud API.
  - Approved WhatsApp bilingual message template:
    - "Assalamu Alaikum, Your child [Name] has arrived at JAMIYA HASSAN BIN SABIT..."
  - Teacher Attendance Workflow Integration:
    - Automatic dispatch toggle (when enabled by President).
    - One-click manual "Send WhatsApp" option for individual students.
  - Delivery Log Dashboard:
    - Real-time status: Queued, Sent, Delivered, Read, Failed.
    - Idempotency protection ensuring no parent receives duplicate messages for the same check-in session.
* **Verification & Acceptance Criteria:**
  - WhatsApp messages dispatched strictly to the registered parent's number.
  - Teacher cannot alter the destination number or message text.
  - Fake delivery states are prohibited; only webhooks from Meta confirm delivery.

---

### PHASE 8: Online Interactive Teaching Board
* **Prerequisites:** Phase 7
* **Key Deliverables:**
  - Multi-Script Typography Canvas:
    - Real-time toggle: Urdu Nastaliq, Arabic Naskh, English Inter, Hindi Devanagari.
    - Automatic RTL/LTR text direction switching.
  - Rich Pedagogical Tools:
    - Hadith callout blocks, Quranic Ayah highlighting, grammar analysis tables, step-by-step numbered cards.
  - Supabase Realtime WebSocket synchronization:
    - Live mirroring from teacher canvas to enrolled online students.
    - Sub-100ms synchronization latency.
  - Archival & Handout Generation:
    - Save lesson snapshots to `lesson_board_content`.
    - One-click vector PDF study guide export for enrolled students.
* **Verification & Acceptance Criteria:**
  - Feature is accessible strictly within Online Teacher and enrolled Online Student views.
  - Zero presence in Campus/Offline classroom modules.

---

### PHASE 9: Fees, Zakat, Imdad & QR Payment Integration
* **Prerequisites:** Phase 8
* **Key Deliverables:**
  - Triple Segregated Ledgers:
    1. Operational Fees: Tuition, admission, exam fees, receipts.
    2. Holy Zakat Fund: Mustahiqeen-e-Zakat eligibility records, direct distribution (*Tamleek*), audit trail.
    3. Imdad Welfare Fund: Disaster relief, orphan and widow aid, public applications.
  - QR Code Management Center (President Portal):
    - Separate dynamic/static QR codes for General Fees, Zakat, Imdad, Campus, and Online.
    - Upload banking credentials and verified payment QR images.
  - Accountant Portal:
    - Fee collection interface, automated receipt generation, fee arrears list.
    - Strict prohibition from altering Zakat or Imdad ledgers.
  - Public Payment & Verification Portal:
    - Public donor checkout with separate tabs for Donations, Zakat, and Imdad.
    - Server-side payment reconciliation (no fake success states).
* **Verification & Acceptance Criteria:**
  - Zakat, Imdad, and Tuition balances never co-mingle in reports or database queries.
  - Accountants cannot access or modify Zakat beneficiary identities or disbursements.

---

### PHASE 10: Examinations, Results & 10-Day Ephemeral Public Display
* **Prerequisites:** Phase 9
* **Key Deliverables:**
  - Examination Management:
    - Scheduling for Campus, Online, and Alima examinations.
    - Marks entry by assigned faculty with automatic grade and percentage calculation.
  - Presidential Review & Publication Workflow:
    - Staged approval: `Draft` -> `President Reviewed` -> `Approved & Published`.
  - Ephemeral Public Result System:
    - Automated countdown timer (exactly 10 days from `published_at`).
    - Real-time database view `active_public_results` automatically filtering expired entries.
    - Public Roll Number search modal.
  - Permanent Private Archival:
    - Continuous access for students and parents via authenticated login.
    - Official printable transcript PDF generator.
* **Verification & Acceptance Criteria:**
  - Results appear publicly and on Campus LED Kiosks immediately upon President publishing.
  - At `T + 10 days`, results vanish from public views while remaining fully intact in student transcripts.

---

### PHASE 11: Advertisement Management & Campus TV / LED Display
* **Prerequisites:** Phase 10
* **Key Deliverables:**
  - Public Advertisement Submission Form:
    - External business submission for image and video campaigns.
    - Campaign duration, start/end dates, target links.
  - Presidential Ad Governance Portal:
    - Review ad creatives, approve, schedule, or reject with feedback.
  - Campus TV / LED Digital Signage Kiosk (`/display/kiosk`):
    - Unattended, full-screen digital signage engine.
    - Rotation loop: Hijri/Gregorian Clock -> Daily Hadith -> Active 10-Day Results -> Institutional Notices -> Approved Ads.
* **Verification & Acceptance Criteria:**
  - Unapproved external advertisements NEVER appear on public sites or LED displays.
  - Expired advertisements terminate automatically on `campaign_end_date`.

---

### PHASE 12: Islamic Calendar, Events, Gallery & Notification Hub
* **Prerequisites:** Phase 11
* **Key Deliverables:**
  - Islamic Daily Content:
    - Synchronized Hijri, Gregorian, and Hindi calendar dates.
    - Daily Hadith with Urdu/English translations and references.
    - Daily Duas, Masnoon Azkar, and Tasbeeh counter widget.
    - President-managed lunar Hijri date calibration (+1 / -1 day adjustment).
  - Events & Photo/Video Gallery:
    - Madrasa events, annual Jalsas, graduation convocations, YouTube media embeds.
* **Verification & Acceptance Criteria:**
  - Hijri date adjusts accurately according to President's moon-sighting settings.
  - Daily Hadith updates dynamically on public site, student portals, and campus TV display.

---

### PHASE 13: End-to-End Testing, Security Audits, Backups & Production Launch
* **Prerequisites:** Phases 1 through 12
* **Key Deliverables:**
  - 24 Core Mandatory Test Suites executed (as defined in Section 26 of Master Prompt).
  - Penetration testing of RLS policies, SQL injection defenses, and route guards.
  - High concurrency stress testing simulating 5,000 students and 2,000 teachers.
  - Automated cloud backup schedule configuration and point-in-time recovery runbook.
  - Production deployment to Vercel and Supabase Cloud.
  - Presidential final inspection and handoff documentation.
* **Verification & Acceptance Criteria:**
  - 100% compliance with all non-negotiable rules.
  - Formal sign-off and launch authorization from the President.

