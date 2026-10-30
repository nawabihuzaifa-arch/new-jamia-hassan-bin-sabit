# JAMIYA HASSAN BIN SABIT (جامعہ حسّان بن ثابتؓ)
## EXTERNAL SERVICES & THIRD-PARTY INTEGRATION PLAN
**Document Version:** 1.2.0-PROD-INTEG  
**Governance Standard:** Presidential Final Authority • Shariah Compliance • Dual-Department Isolation  
**Scope:** WhatsApp Cloud API • 5-Fund QR & Payment Gateways • LED Signage Kiosk • Islamic Calendar • Virtual Classrooms • PDF Services • Supabase Security  

---

## 1. INTEGRATION ECOSYSTEM & ROLE-PERMISSION ALIGNMENT

```
                               ┌────────────────────────────────────────────────────────┐
                               │             JAMIYA HASSAN BIN SABIT CORE               │
                               │        (React 18+ Frontend & Supabase Cloud)           │
                               └───────────┬────────────────────────────────┬───────────┘
                                           │                                │
            ┌──────────────────────────────┼────────────────────────────────┼──────────────────────────────┐
            │                              │                                │                              │
┌───────────▼────────────┐     ┌───────────▼────────────┐       ┌───────────▼────────────┐     ┌───────────▼────────────┐
│ META WHATSAPP CLOUD API│     │ 5 DEDICATED QR / GATWY │       │ CAMPUS TV / LED KIOSK  │     │ ISLAMIC CALENDAR ENGINE│
│ - Verified Attendance  │     │ - Campus Fees QR       │       │ - Low-latency Signage  │     │ - Prayer Times (Karachi│
│ - Arrival & Departure  │     │ - Online Fees QR       │       │ - Auto-rotating feed   │       & Umm al-Qura)         │
│ - Class-Teacher Gated  │     │ - General Donation QR  │       │ - 10-Day Exam Results  │     │ - Lunar Moon Sighting  │
│ - Consent Verified     │     │ - Holy Zakat Fund QR   │       │ - Approved Ads Only    │     │ - Daily Hadith & Duas  │
│ - President Toggle     │     │ - Imdad Welfare QR     │       │ - NO Online Board Here │     │ - President Calibrated │
└────────────────────────┘     └────────────────────────┘       └────────────────────────┘     └────────────────────────┘
            │                              │                                │                              │
┌───────────▼────────────┐     ┌───────────▼────────────┐       ┌───────────▼────────────┐     ┌───────────▼────────────┐
│ VIRTUAL CLASS PROVIDER │     │ HIGH-PERFORMANCE PDF   │       │ RESEND EMAIL GATEWAY   │     │ SUPABASE STORAGE CDN   │
│ - Jitsi / Zoom / Meet  │     │ - Verified Transcripts │       │ - President Alerts     │     │ - Watermarked Books    │
│ - ONLINE DEPT ONLY     │     │ - Official Fee Vouchers│       │ - Ad Submission Alerts │     │ - Approved Ad Media    │
│ - Live Teaching Board  │     │ - Zakat Tamleek Recpts │       │ - System Audit Reports │     │ - Gallery Archives     │
│ - Zero Campus Presence │     │ - Student Handouts     │       │ - Password Resets      │     │ - Verified QR Images   │
└────────────────────────┘     └────────────────────────┘       └────────────────────────┘     └────────────────────────┘
```

### 1.1 Master Integration Role-Permission Alignment Matrix

| Integration Domain | President (Supreme) | Nazim-e-Taleemaat | Campus Teacher | Online Teacher | Alima Teacher | Accountant | Student | Parent |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **WhatsApp Attendance Alerts** | **Full Control** (Toggle/Audit) | **DENIED** (No Send/No Edit) | **Send** (Assigned Class Only) | **Send** (Assigned Class Only) | **Send** (Assigned Class Only) | **DENIED** | **DENIED** | **Receive Only** (Linked Child) |
| **Campus & Online Fee QRs / Gateways** | **Full Control** (Config/Reconcile) | **DENIED** | **DENIED** | **DENIED** | **DENIED** | **Operate & Voucher** (Fees Only) | **View/Pay** (Own Fees) | **View/Pay** (Child Fees) |
| **Zakat & Imdad Fund Ledgers / QRs** | **Full Control** (Exclusive Disbursal) | **DENIED** | **DENIED** | **DENIED** | **DENIED** | **STRICTLY DENIED** (No Access) | **DENIED** | **DENIED** |
| **Campus TV / LED Kiosk Display Feed** | **Full Control** (Publish/Schedule) | **DENIED** | **DENIED** | **DENIED** | **DENIED** | **DENIED** | **View Kiosk** | **View Kiosk** |
| **Exam Results (10-Day Ephemeral)** | **Approve & Publish** (Exclusive) | **DENIED** | **Enter Marks** (Assigned Class) | **Enter Marks** (Assigned Class) | **Enter Marks** (Assigned Class) | **DENIED** | **View Self** (Active+Archive) | **View Child** (Active+Archive) |
| **Advertisement Submission & Approval** | **Approve & Publish** (Exclusive) | **Submit Only** | **Submit Only** | **Submit Only** | **Submit Only** | **Submit Only** | **Submit Only** | **Submit Only** |
| **Online Interactive Teaching Board** | **Full Monitor** (All Cohorts) | **DENIED** | **DENIED** (No Campus Use) | **Live Teach** (Assigned Only) | **DENIED** | **DENIED** | **Live Stream** (Enrolled Only) | **DENIED** |
| **Books & Syllabus Repository** | **Full Control** (CRUD/Approve) | **Full Repository CRUD** (Approve/Reject) | **Submit Requests** (Assigned Class) | **Submit Requests** (Assigned Class) | **Submit Requests** (Assigned Class) | **DENIED** | **View/Read** (Enrolled) | **DENIED** |
| **Islamic Calendar Lunar Calibration** | **Exclusive Offset** (+1/0/-1 Day) | **DENIED** | **DENIED** | **DENIED** | **DENIED** | **DENIED** | **View Feed** | **View Feed** |
| **System Audit Logs & Security Vaults** | **Exclusive Audit** (All Events) | **DENIED** | **DENIED** | **DENIED** | **DENIED** | **DENIED** | **DENIED** | **DENIED** |

---

## 2. META WHATSAPP CLOUD API INTEGRATION

### 2.1 Purpose & Departmental Scope
Delivers real-time student attendance notifications (Arrival and Departure) to registered, consent-verified parents upon attendance confirmation by their assigned classroom faculty.

### 2.2 Strict Role & Departmental Permissions
1. **President / Super Admin:** Full institutional authority. Exclusively controls the global and departmental WhatsApp toggle (enable/disable), registers approved message templates, manages Meta API secrets, and inspects complete delivery audit logs.
2. **Campus Teacher:** Can trigger WhatsApp notifications **strictly** for parents of students enrolled in their assigned physical campus classes. Cannot message online students or unassigned classes.
3. **Online Teacher:** Can trigger WhatsApp notifications **strictly** for parents of students enrolled in their assigned virtual classes. Cannot message campus students.
4. **Alima Teacher:** Can trigger WhatsApp notifications **strictly** for parents of students in their assigned Alima classes.
5. **Nazim-e-Taleemaat (STRICT BOUNDARY):** **Explicitly prohibited** from dispatching WhatsApp messages, modifying parent contact details, or altering notification settings. Nazim-e-Taleemaat has read-only visibility into student attendance records only.
6. **Accountant & Student:** **Zero access** to WhatsApp messaging triggers or configurations.
7. **Parent:** Can receive verified notifications and update notification consent preferences for their linked children only.

### 2.3 Integration Architecture
- **Provider:** Official Meta WhatsApp Business Platform (Cloud API v20.0+).
- **Execution Environment:** Private Supabase Edge Function (`/functions/v1/send-whatsapp-attendance`).
- **Endpoint:** `https://graph.facebook.com/v20.0/{PHONE_NUMBER_ID}/messages`
- **Security:** Protected by permanent System User Access Token stored in Supabase Secrets (`WHATSAPP_SYSTEM_USER_TOKEN`). Never exposed to client browsers.

### 2.4 Approved Message Templates

#### Template 1: Arrival Notification (`jhasan_attendance_arrival_v1`)
**Category:** `UTILITY` | **Languages:** English (`en_US`), Urdu (`ur`)

*Urdu Format:*
```text
السلام علیکم،

آپ کا بچہ جامعہ حسّان بن ثابتؓ پہنچ چکا ہے۔

طالب علم: {{1}}
کلاس: {{2}}
تاریخ: {{3}}
وقت حاضری: {{4}}
کیفیت: حاضر

شکریہ،
جامعہ حسّان بن ثابتؓ
```

*English Format:*
```text
Assalamu Alaikum,

Your child has arrived at JAMIYA HASSAN BIN SABIT.

Student: {{1}}
Class: {{2}}
Date: {{3}}
Arrival Time: {{4}}
Attendance: Present

Thank you.
JAMIYA HASSAN BIN SABIT
```

#### Template 2: Departure Notification (`jhasan_attendance_departure_v1`)
**Category:** `UTILITY` | **Languages:** English (`en_US`), Urdu (`ur`)

*Urdu Format:*
```text
السلام علیکم،

آپ کا بچہ جامعہ حسّان بن ثابتؓ سے رخصت ہو چکا ہے۔

طالب علم: {{1}}
کلاس: {{2}}
تاریخ: {{3}}
وقت رخصت: {{4}}

شکریہ،
جامعہ حسّان بن ثابتؓ
```

*English Format:*
```text
Assalamu Alaikum,

Your child has departed from JAMIYA HASSAN BIN SABIT.

Student: {{1}}
Class: {{2}}
Date: {{3}}
Departure Time: {{4}}

Thank you.
JAMIYA HASSAN BIN SABIT
```

### 2.5 Compliance, Reliability & Anti-Fraud Rules
1. **Verified Consent Record:** The edge function validates `public.parents.whatsapp_notifications_enabled` prior to dispatch. If consent is absent, the dispatch is bypassed and logged as `cancelled`.
2. **Dual Mode Operation:** Supports both automated dispatch upon teacher attendance submission (when activated by the President) and manual individual "Send WhatsApp" action per student.
3. **Idempotency Protection:** An SHA-256 hash `(student_id + attendance_date + session_type)` is enforced via a unique database index on `notification_logs.idempotency_key`. Duplicate triggers within the same calendar day are rejected with `409 Conflict`.
4. **No Simulated Delivery:** The system never marks a notification as "Sent" without a valid HTTP 200 response containing Meta's `messages.id`.
5. **Webhook Delivery Tracking:** Edge function `/functions/v1/whatsapp-webhook` authenticates incoming Meta webhooks using `WHATSAPP_WEBHOOK_VERIFY_TOKEN` and updates delivery states: `QUEUED` -> `SENT` -> `DELIVERED` -> `READ` or `FAILED`.
6. **Automatic Retry with Exponential Backoff:** Network dropouts trigger up to 3 automatic retries before recording a `FAILED` status with the provider error payload.

---

## 3. PAYMENT GATEWAY & 5 DEDICATED QR CODE INTEGRATIONS

### 3.1 Five Strictly Segregated Fund Streams
In strict compliance with institutional governance and Islamic law, five independent fund streams are maintained with dedicated bank accounts, UPI IDs, and QR codes. Sacred funds (Zakat and Imdad) are never co-mingled with institutional tuition or general revenues:
1. **Campus Fees QR & Gateway:** Physical campus tuition, admissions, transport, and exam fees.
2. **Online Fees QR & Gateway:** Virtual academy tuition, admissions, and digital resource fees.
3. **General Donations QR & Gateway:** General institutional development and operational donations.
4. **Holy Zakat Fund QR & Gateway:** Strictly restricted to Shariah-verified beneficiaries (*Mustahiqeen-e-Zakat*). Ledgers are completely isolated.
5. **Imdad Welfare Fund QR & Gateway:** General relief, disaster aid, medical emergency assistance, and widow/orphan support.

### 3.2 Role Permissions for Financial Integrations
- **President / Super Admin:** Supreme financial control. Exclusively authorized to upload, update, activate, or deactivate official QR codes, configure payment gateway credentials, verify Zakat beneficiaries, and approve Zakat/Imdad disbursements.
- **Accountant (RESTRICTED TO FEES ONLY):** Permitted to record operational fee payments (Campus and Online) and issue fee receipts. **Strictly locked out** of Zakat and Imdad funds, beneficiary lists, relief vouchers, QR code configurations, and gateway credentials.
- **Nazim-e-Taleemaat & Teachers:** **Zero financial access.** Cannot view, record, or modify any financial records or ledgers.

### 3.3 Verification Workflow & Anti-Fraud Architecture
```
                              DONOR / PARENT CHECKOUT
                                         │
                 ┌───────────────────────┴───────────────────────┐
                 │                                               │
        DIRECT GATEWAY CHECKOUT                          UPI / BANK QR SCAN
       (Razorpay / Stripe / Card)                     (Dedicated Fund QR Code)
                 │                                               │
                 ▼                                               ▼
       GATEWAY SECURE MODAL                           CLIENT SCANS & PAYS IN APP
                 │                                               │
                 ▼                                               ▼
      SERVER WEBHOOK CALLBACK                         SUBMITS TRANSACTION REFERENCE
   (HMAC SHA-256 Signature Verify)                    (Bank UTR / Transaction ID)
                 │                                               │
                 ▼                                               ▼
    AUTOMATIC LEDGER UPDATE                       MANUAL RECONCILIATION QUEUE
  (`payment_status = 'verified'`)                (`payment_status = 'pending'`)
                 │                                               │
                 │                                               ▼
                 │                                  ACCOUNTANT / PRESIDENT VERIFIES
                 │                                  (Reconciled against Bank Statement)
                 │                                               │
                 └───────────────────────┬───────────────────────┘
                                         │
                                         ▼
                             OFFICIAL NUMBERED RECEIPT
                       (PDF Generated with Cryptographic Hash)
```

1. **Scan/Screenshot Invalidation:** Scanning a QR code or uploading a screenshot does not constitute verified payment. Transactions remain `pending_verification` until cryptographic webhook callback or manual bank-statement reconciliation.
2. **Cryptographic Webhook Authentication:** The webhook verifies incoming payloads against `GATEWAY_WEBHOOK_SECRET` using HMAC SHA-256. Unsigned or malformed requests are dropped immediately.
3. **Zero Browser Secrets:** Gateway secret keys, merchant IDs, and banking credentials reside solely in encrypted serverless environment variables.

---

## 4. CAMPUS TV / LED DIGITAL SIGNAGE KIOSK INTEGRATION

### 4.1 Overview & Hardware Standards
The campus operates high-visibility commercial LED displays in courtyards, lobbies, and administrative waiting areas. The application serves an autonomous, low-latency digital signage feed at `/display/kiosk`.

- **Hardware Compatibility:** Android Smart TVs, Google TV boxes, Raspberry Pi 4/5 (Chromium Kiosk Mode), Fire TV sticks.
- **Operation:** Unattended 24/7 continuous operation with auto-recovery on network disruption.

### 4.2 Dynamic Display Rotation Engine
The kiosk rotates through four high-definition presentation layers:

1. **Slide 1: Islamic Astronomical & Daily Content (45s)**
   - High-contrast Gregorian and lunar Hijri dates.
   - Live digital clock and prayer (*Salah*) countdown.
   - Daily Hadith with Arabic calligraphy, Urdu translation, and authentic citation.
2. **Slide 2: Active 10-Day Examination Results (30s)**
   - Displays unexpired examination results approved by the President (see Section 7).
   - **Departmental Distinction:** Clear badges designating "Campus Department" vs "Online Department".
   - **Student Privacy Shield:** Strips sensitive personal information (no phone numbers, addresses, or fee statuses). Shows only Roll Number, Student Name, Class, Marks, and Grade.
3. **Slide 3: Institutional Announcements & Circulars (30s)**
   - President-approved madrasa notices, event dates, and admission announcements.
4. **Slide 4: President-Approved Advertisements (20s)**
   - Rotating playback of approved commercial, business, or educational advertisements (see Section 8).

### 4.3 Departmental Separation Enforcement
> [!IMPORTANT]
> **EXCLUSION DIRECTIVE:** The **Online Interactive Teaching Board** is strictly prohibited from appearing on the Campus TV/LED Display or within the Campus Department. The kiosk feed is restricted to public announcements, approved ads, daily Islamic content, and 10-day results.

---

## 5. ISLAMIC CALENDAR & PRAYER TIMES COMPUTATION

### 5.1 Astronomical Calculation Algorithms
- **Calculation Standards:** University of Islamic Sciences, Karachi (primary regional standard) and Umm al-Qura (Makkah).
- **Asr Juristic Calculation:** Hanafi standard (shadow ratio 2:1) with Shafii option.
- **Computed Timings:** Fajr, Sunrise (Shurooq), Dhuhr, Asr, Maghrib, Isha.
- **Offline Mathematical Resilience:** If the Aladhan API is unreachable, an onboard astronomical math engine computes accurate timings using institutional latitude and longitude coordinates.

### 5.2 Presidential Lunar Hijri Calibration
- Lunar Hijri dates vary by local moon sighting (*Ruyat-e-Hilal*).
- The President Portal contains an exclusive calibration control: `hijri_day_offset` (`-1`, `0`, or `+1` day).
- Changing this value instantly broadcasts via Supabase Realtime to all client browsers, mobile devices, and campus LED displays.

---

## 6. VIRTUAL CLASSROOM INTEGRATION (ONLINE DEPARTMENT ONLY)

### 6.1 Departmental Isolation
Virtual Classroom integration is **strictly exclusive to the Online Department**. It does not exist in Campus Department workflows, campus classrooms, or physical timetables.

### 6.2 Supported Virtual Engines
1. **Embedded Jitsi Meet API:** In-app encrypted video conference embedded directly inside the Online Classroom, requiring no external app installation.
2. **Zoom / Google Meet Gateway:** Online Teachers can link verified meeting URLs, presented to enrolled students through an authenticated single-click launcher.

### 6.3 Online Interactive Teaching Board Companion
- Runs alongside the video feed for real-time pedagogical collaboration.
- **Multi-Script Typing Engine:** Supports Urdu Nastaliq, Arabic Naskh, English Inter, and Hindi Devanagari with automatic RTL/LTR direction switching.
- **Supabase Realtime Sync:** Syncs blackboard strokes, Hadith callouts, and grammar cards with sub-100ms latency to enrolled students.
- **Restricted Access:** Visible only to assigned Online Teachers and enrolled Online Students. Completely inaccessible to Campus teachers and students.

---

## 7. EXAMINATION RESULTS: 10-DAY EPHEMERAL PUBLIC DISPLAY

### 7.1 Lifecycle & Presidential Approval Pipeline
```
┌─────────────────┐       ┌─────────────────┐       ┌─────────────────┐       ┌─────────────────┐
│ 1. MARKS ENTRY  │  ──►  │ 2. PRESIDENT    │  ──►  │ 3. PUBLISH TO   │  ──►  │ 4. 10-DAY TIMER │
│ Faculty enters  │       │    APPROVAL     │       │    PUBLIC & LED │       │ Automated cron  │
│ assigned marks  │       │ President signs │       │ Campus/Online ID│       │ expires display │
└─────────────────┘       └─────────────────┘       └─────────────────┘       └────────┬────────┘
                                                                                       │
                                                    ┌─────────────────┐                │
                                                    │ 5. PRIVATE ONLY │  ◄─────────────┘
                                                    │ Archived to     │
                                                    │ Student/Parent  │
                                                    └─────────────────┘
```

1. **Faculty Marks Entry:** Campus, Online, and Alima teachers submit raw scores for their assigned classes. Results remain in `draft` state.
2. **Presidential Review & Approval:** **Only the President** can approve examination results. Results cannot be published without Presidential cryptographic sign-off.
3. **Public & Kiosk Publishing:** Once approved, results appear on the public portal and the Campus TV/LED Display with clear badges for **Campus Department** and **Online Department**.
4. **Automated 10-Day Expiry:**
   - Database column `public_expires_at` is set to `published_at + INTERVAL '10 days'`.
   - The public database view `public.active_public_results` automatically excludes records where `NOW() > public_expires_at`.
   - An hourly Supabase Edge Cron job sets `is_publicly_visible = FALSE` for expired publications.
5. **Permanent Authenticated Archival:** After the 10-day public window, results are removed from public and kiosk displays, remaining accessible permanently through authenticated Student and Parent portals.

---

## 8. ADVERTISEMENT MANAGEMENT & PUBLIC / KIOSK DISPLAY

### 8.1 External Submission Workflow
External individuals, businesses, and institutions can submit advertisements via `/submit-ad`.
- **Submission Fields:** Advertiser name, contact phone, email, ad title (Urdu/English), media type (image or video), media file upload (to Supabase Storage `advertisements` bucket), target URL, requested campaign dates.
- **Initial Status:** All submissions are set to `submitted` status.

### 8.2 Presidential Approval Control
> [!IMPORTANT]
> **APPROVAL DIRECTIVE:** Under no circumstances shall any advertisement be published automatically upon submission or payment. **Only the President** can review, approve, schedule, reject, or delete advertisements.

- **Review Dashboard (President Portal):** Preview creative, inspect advertiser details, set display targets (Public Website, Campus TV/LED Display, or both), and assign active campaign dates.
- **Automatic Expiration:** Ads automatically cease displaying on the website and kiosk displays at 23:59:59 on their `campaign_end_date`.

---

## 9. HIGH-FIDELITY VECTOR PDF GENERATION ENGINE

### 9.1 Generated Institutional Documents
1. **Academic Transcripts & Report Cards:** Multi-term marks, grade breakdown, attendance percentages, official seal, and Presidential signature watermark.
2. **Operational Fee Receipts:** Unique serialized receipt number, student admission number, department (Campus/Online), fee breakdown, and Accountant verifier ID.
3. **Zakat & Imdad Donation Receipts:** Shariah compliance declaration (*Tamleek* confirmation for Zakat), donor acknowledgement, and official institutional registration seal.
4. **Whiteboard Lesson Handouts:** Teacher whiteboard snapshot formatted into A4 printable vector study guides.

### 9.2 Technology & Anti-Tamper Measures
- Client-Side: `jspdf` + `jspdf-autotable` with embedded vector Urdu and Arabic typography.
- Serverless: Edge Function utilizing headless Chromium for high-resolution bulk report card batching.
- Every PDF receipt embeds an SHA-256 verification hash verifiable against `public.financial_receipts`.

---

## 10. TRANSACTIONAL NOTIFICATIONS (RESEND / SMTP)

- **Provider:** Resend API / SMTP via Supabase Edge Functions.
- **Key Event Triggers:**
  - **President High-Priority Alerts:** Instant notification when new advertisements are submitted for review or large donations are registered.
  - **Parent Password Resets:** Secure, expiring token links.
  - **Admission Confirmations:** Digital acknowledgment sent to prospective students upon application submission.
  - **Monthly Financial Settlement:** End-of-month summary report delivered to the President.

---

## 11. SUPABASE SECURITY & INTEGRATION DEFENSE ARCHITECTURE

```
                                INCOMING INTEGRATION TRAFFIC
                                              │
                      ┌───────────────────────┴───────────────────────┐
                      │                                               │
             CLIENT APP REQUESTS                             WEBHOOK CALLBACKS
            (Auth JWT in Header)                           (Meta, Gateway Signatures)
                      │                                               │
                      ▼                                               ▼
         SUPABASE POSTGREST & RLS                        SUPABASE EDGE FUNCTIONS
    ┌───────────────────────────────────┐           ┌───────────────────────────────────┐
    │  - Evaluates `auth.uid()`         │           │  - Verifies HMAC SHA-256 Sign.    │
    │  - Checks Role via Security Def.  │           │  - Holds Private API Secrets      │
    │  - Blocks Unauthorized Mutations  │           │  - Service Role Key Isolated Here │
    └─────────────────┬─────────────────┘           └─────────────────┬─────────────────┘
                      │                                               │
                      └───────────────────────┬───────────────────────┘
                                              │
                                              ▼
                                 DATABASE MUTATION & AUDIT
                            ┌───────────────────────────────────┐
                            │  - Updates Table Records          │
                            │  - Trigger Writes to `audit_logs` │
                            │  - Immutable Timestamp & Actor ID │
                            └───────────────────────────────────┘
```

### 11.1 Integration Row Level Security (RLS) Policies
1. **`notification_logs`:**
   - Teachers can only insert and view notification logs for their assigned class students.
   - Nazim-e-Taleemaat has **zero access**.
   - President can view all logs.
2. **`qr_codes`:**
   - Public and authenticated users can view only `is_active = TRUE` QR codes.
   - **Only the President** can insert, update, or delete QR codes.
   - Accountants and Nazim-e-Taleemaat have **zero modification rights**.
3. **`advertisements`:**
   - Public and Campus Kiosk can view only `approval_status = 'approved'` within active campaign dates.
   - Advertisers can submit (`INSERT`) new advertisements.
   - **Only the President** can approve (`UPDATE`) or delete advertisements.
4. **`result_publications`:**
   - Public endpoints view results through `active_public_results` (enforcing the 10-day filter).
   - **Only the President** can insert or modify publication records.
5. **`zakat_donations` & `imdad_donations`:**
   - **Only the President** has management and distribution authority.
   - Accountants, Nazim-e-Taleemaat, and teachers have **zero modification or view access** to beneficiary identities and disbursements.
6. **`books` & `book_requests` (Approval-Based Book Management):**
   - **`books`:** President and Nazim-e-Taleemaat have full CRUD permissions over published books. Teachers and students have read-only access to published books.
   - **`book_requests`:** Teachers can `INSERT` requests (Add, Update, Delete) strictly for classes where `is_assigned_teacher(class_id) = TRUE`. Teachers can view only their own submitted requests.
   - **Approval Authority:** Either the **President** OR **Nazim-e-Taleemaat** can approve or reject teacher requests via the atomic `process_book_request` database function, which locks the row (`FOR UPDATE`) to prevent duplicate or conflicting approvals. Pending requests never mutate the published book repository.

### 11.2 Secret Management & Zero-Trust Mandate
- No secret keys (Meta Permanent Token, Gateway Webhook Secrets, Resend API Keys) shall ever be included in the frontend client application bundle.
- All secrets are stored in encrypted Supabase Vault Secrets and accessible only to serverless Edge Functions.
- All integration actions generate an immutable record in `public.audit_logs` recording the actor, action type, IP address, and payload delta.
