# JAMIYA HASSAN BIN SABIT (جامعہ حسّان بن ثابتؓ)
## TECHNICAL SYSTEM ARCHITECTURE & FOLDER STRUCTURE
**Document Version:** 1.0.0-PROD-ARCH  
**Architecture Classification:** Enterprise Web & Cloud Backend  
**Frontend Framework:** React 18+ with TypeScript  
**Backend Platform:** Supabase (PostgreSQL 15+, Auth, Storage, Realtime, Edge Functions)  
**Target Environment:** Cross-Platform Responsive PWA (Desktop, Laptop, Tablet, Android, iOS)  

---

## 1. HIGH-LEVEL ARCHITECTURAL TOPOLOGY

The application follows an Event-Driven, Multi-Tenant Hybrid architecture separating public institutional portals from authenticated, role-gated administrative workspaces.

```
                              PUBLIC INTERNET CLIENTS
                   ┌───────────────────────────────────────────┐
                   │  Desktop Browsers • Mobile Devices • PWA  │
                   │  Campus TV / LED Digital Signage Kiosk    │
                   └─────────────────────┬─────────────────────┘
                                         │ HTTPS / WSS
                                         ▼
                     CLOUDFLARE EDGE / CDN & HOSTING (VERCEL)
       ┌──────────────────────────────────────────────────────────────────┐
       │ - Static Asset Caching                                           │
       │ - SSR & Edge Routes                                              │
       │ - Security Headers (CSP, HSTS, X-Frame-Options)                  │
       └─────────────────────────────────┬────────────────────────────────┘
                                         │
                   ┌─────────────────────┴─────────────────────┐
                   │                                           │
         REST / GRAPHQL / RPC                       SUPABASE REALTIME (WSS)
                   ▼                                           ▼
┌─────────────────────────────────────┐     ┌─────────────────────────────────────┐
│       SUPABASE API GATEWAY          │     │     POSTGRES NOTIFY / LISTEN        │
│       - Supabase Auth (JWT)         │     │     - Live Teaching Board           │
│       - PostgREST Engine            │     │     - Live Attendance Broadcast     │
│       - Row Level Security (RLS)    │     │     - Campus Kiosk Instant Update   │
└──────────────────┬──────────────────┘     └──────────────────┬──────────────────┘
                   │                                           │
                   ▼                                           ▼
┌─────────────────────────────────────────────────────────────────────────────────┐
│                          SUPABASE POSTGRESQL 15+                                │
│  - Relational Schema (50+ Tables)                                               │
│  - Multi-Department Isolation (Campus vs Online vs Alima)                       │
│  - Database Functions & Triggers (10-Day Result Expiry, Audit Logs)             │
│  - Dedicated Ledgers (General Fees, Zakat, Imdad)                               │
└──────────────────┬───────────────────────────────────────────┬──────────────────┘
                   │                                           │
                   ▼                                           ▼
┌─────────────────────────────────────┐     ┌─────────────────────────────────────┐
│        SUPABASE STORAGE BUCKETS     │     │       SERVERLESS EDGE FUNCTIONS     │
│  - `book-pdfs` (Secure, Watermarked)│     │  - `send-whatsapp-notification`     │
│  - `book-covers` (Public CDN)       │     │  - `reconcile-qr-payment`           │
│  - `advertisements` (Public/Kiosk)  │     │  - `expire-public-results` (Cron)   │
│  - `gallery-media` (Photos/Videos)  │     │  - `generate-pdf-receipt`           │
│  - `financial-receipts` (Private)   │     │  - `audit-trail-logger`             │
└─────────────────────────────────────┘     └──────────────────┬──────────────────┘
                                                               │
                                                               ▼
                                               EXTERNAL SERVICE INTEGRATIONS
                                            ┌─────────────────────────────────┐
                                            │ - Meta WhatsApp Cloud API       │
                                            │ - Payment Gateway (Razorpay/UPI)│
                                            │ - Resend / Transactional Email  │
                                            │ - Aladhan Islamic Prayer API    │
                                            └─────────────────────────────────┘
```

---

## 2. CLIENT-SIDE ARCHITECTURE (REACT + TYPESCRIPT)

### Core Technologies
- **Language:** TypeScript 5.0+ (Strict Type Checking enabled).
- **Core Library:** React 18+ (Functional Components, Hooks, React Suspense).
- **Build Tool:** Vite (Optimized ESM HMR, sub-second production builds).
- **Styling & Design System:** TailwindCSS with dynamic RTL plugin (`tailwindcss-rtl`), custom Islamic theme palettes, and headless UI components.
- **Routing:** React Router v6 with declarative Protected Route Guards and role-based redirect resolvers.
- **State Management:**
  - Server State & Cache: `@tanstack/react-query` for query caching, background polling, and optimistic UI mutations.
  - Client Application State: Zustand for lightweight global session states (Auth User, Active Language, Active Theme, Child Switcher).
- **Internationalization (i18n):** `i18next` with custom Arabic, Urdu, and English typography drivers.
  - English: LTR layout, font family `Inter`, `sans-serif`.
  - Urdu: RTL layout, font family `Noto Nastaliq Urdu`, `Jameel Noori Nastaleeq`, `Amiri`.
  - Arabic: RTL layout, font family `Amiri`, `Noto Naskh Arabic`.

---

## 3. COMPLETE REPOSITORY FOLDER STRUCTURE

```
c:\Users\hp\new jamia hassan bin sabit
├── .github/
│   └── workflows/
│       ├── ci.yml                     # Automated Linting, Typecheck, and Test runner
│       └── deploy.yml                 # Production automated deployment pipeline
├── supabase/
│   ├── config.toml                    # Supabase local and project configuration
│   ├── migrations/
│   │   ├── 20261030000001_initial_schema.sql         # Base tables, domains, types
│   │   ├── 20261030000002_rls_security_policies.sql   # Comprehensive Row Level Security
│   │   ├── 20261030000003_stored_functions.sql       # Ephemeral results, audit triggers
│   │   ├── 20261030000004_initial_seed_data.sql      # Courses, initial levels, roles
│   │   └── 20261030000005_storage_buckets.sql        # Storage policies & buckets
│   └── functions/
│       ├── send-whatsapp-attendance/
│       │   └── index.ts               # Cloud API WhatsApp dispatcher with idempotency
│       ├── verify-payment-callback/
│       │   └── index.ts               # Webhook for payment gateway & QR reconciliation
│       ├── expire-ephemeral-results/
│       │   └── index.ts               # Scheduled job: cleans public results at 10 days
│       └── generate-financial-receipt/
│           └── index.ts               # Serverless PDF generation for fee/donation receipts
├── public/
│   ├── favicon.ico
│   ├── manifest.json                  # PWA Progressive Web App manifest
│   ├── robots.txt
│   ├── assets/
│   │   ├── logos/                     # Official brand logos in vector SVG & PNG
│   │   ├── badges/                    # Islamic heraldry & motto emblems
│   │   └── patterns/                  # Islamic geometric arabesque SVG backgrounds
│   └── fonts/
│       ├── Amiri/
│       ├── NotoNaskhArabic/
│       └── JameelNoori/
├── src/
│   ├── @types/                        # Ambient TypeScript interfaces
│   │   ├── database.ts                # Auto-generated Supabase PostgreSQL schema types
│   │   ├── auth.ts                    # User session, JWT payload, and role definitions
│   │   ├── academic.ts                # Courses, subjects, syllabus, books types
│   │   ├── finance.ts                 # Fee, Zakat, Imdad ledger types
│   │   └── board.ts                   # Online Interactive Teaching Board delta types
│   ├── api/                           # Typed API clients and Supabase singletons
│   │   ├── supabase.ts                # Initialized Supabase client with auth listeners
│   │   ├── attendance.api.ts          # Attendance submission & WhatsApp trigger API
│   │   ├── books.api.ts               # Book repository and PDF streaming API
│   │   ├── examination.api.ts         # Result entry, approval, and 10-day publication API
│   │   ├── finance.api.ts             # Fees, Zakat, and Imdad accounting API
│   │   └── advertising.api.ts         # Public ad submission and approval API
│   ├── components/                    # Reusable Presentation & Layout Components
│   │   ├── common/
│   │   │   ├── Button.tsx             # Accessible button with loading spinner
│   │   │   ├── Input.tsx              # Input with RTL/LTR bidi-support
│   │   │   ├── Modal.tsx              # Focus-trapped accessible dialog
│   │   │   ├── DataTable.tsx          # Virtualized table for up to 5,000 records
│   │   │   ├── StatusBadge.tsx        # Colored status pills
│   │   │   ├── LanguageSwitcher.tsx   # Instant Urdu/English layout switcher
│   │   │   ├── HijriDatePicker.tsx    # Combined Hijri-Gregorian interactive calendar
│   │   │   └── ConfirmDialog.tsx      # Confirmation modal for destructive actions
│   │   ├── layout/
│   │   │   ├── PublicHeader.tsx       # Institutional public website navigation
│   │   │   ├── PublicFooter.tsx       # Institutional footer with motto and links
│   │   │   ├── DashboardLayout.tsx    # Shell for authenticated panels
│   │   │   ├── DashboardSidebar.tsx   # Role-adaptive dynamic sidebar
│   │   │   ├── DashboardHeader.tsx    # Header with user profile and notifications
│   │   │   └── ChildSwitcher.tsx      # Multi-child selector for parent portal
│   │   ├── public/
│   │   │   ├── HeroBanner.tsx         # Grand landing hero with Arabic motto
│   │   │   ├── CourseShowcase.tsx     # Dynamic courses cards
│   │   │   ├── DailyHadithWidget.tsx  # Dynamic daily hadith with translations
│   │   │   ├── PublicAdBanner.tsx     # Display for approved public ads
│   │   │   ├── DonationCard.tsx       # Distinct Cards for Fees, Zakat, and Imdad
│   │   │   └── ResultSearchModal.tsx  # Search tool for 10-day active public results
│   │   ├── attendance/
│   │   │   ├── AttendanceSheet.tsx    # High-speed daily attendance register
│   │   │   ├── WhatsAppStatusPill.tsx # Delivery status indicator
│   │   │   └── AttendanceHistory.tsx  # Date-filtered historical reports
│   │   ├── board/
│   │   │   ├── InteractiveBoard.tsx   # Real-time multi-script canvas & rich-text editor
│   │   │   ├── ScriptSelector.tsx     # Urdu Nastaliq / Arabic Naskh / English toggle
│   │   │   ├── BoardToolbar.tsx       # Headings, bold, lists, Hadith callouts
│   │   │   └── HandoutExportModal.tsx # Export notes to PDF for enrolled students
│   │   ├── finance/
│   │   │   ├── FeeCollectionForm.tsx  # Payment entry with receipt numbering
│   │   │   ├── QRCodeDisplay.tsx      # Dynamic fund-specific QR display
│   │   │   ├── ZakatLedgerTable.tsx   # Strict Mustahiqeen audit ledger
│   │   │   └── ImdadLedgerTable.tsx   # Relief distribution ledger
│   │   └── kiosk/
│   │       ├── KioskClockHeader.tsx   # Live digital clock & Hijri date
│   │       ├── KioskResultTicker.tsx  # Scrolling results ticker
│   │       ├── KioskAdRotator.tsx     # Automated video/image ad playback
│   │       └── KioskHadithCard.tsx    # Grand Hadith display card
│   ├── contexts/                      # React Context Providers
│   │   ├── AuthContext.tsx            # Session lifecycle & role authentication
│   │   ├── LanguageContext.tsx        # Urdu RTL / English LTR direction manager
│   │   └── RealtimeBoardContext.tsx   # WebSocket subscription for live board
│   ├── hooks/                         # Custom React Hooks
│   │   ├── useAuth.ts                 # Shortcut for user, role, and permission check
│   │   ├── useRoleAccess.ts           # Route guard validation
│   │   ├── useAttendance.ts           # Class attendance mutations & state
│   │   ├── useBooks.ts                # PDF resource streaming & filters
│   │   ├── useResults.ts              # Examination publication & countdown logic
│   │   └── useKioskSync.ts            # Dynamic screen refresh for LED signage
│   ├── i18n/                          # Localization Resources
│   │   ├── i18n.ts                    # i18next configuration
│   │   ├── locales/
│   │   │   ├── en.json                # English dictionary
│   │   │   ├── ur.json                # Urdu dictionary
│   │   │   └── ar.json                # Arabic theological phrases
│   ├── pages/                         # Application Views & Pages
│   │   ├── public/
│   │   │   ├── HomePage.tsx           # Institutional Homepage
│   │   │   ├── AboutPage.tsx          # Vision, Mission, Shariah Board
│   │   │   ├── CoursesPage.tsx        # Dynamic academic programs list
│   │   │   ├── CourseDetailPage.tsx   # Course breakdown, syllabus, faculty
│   │   │   ├── AdmissionsPage.tsx     # Online admission application form
│   │   │   ├── BooksPage.tsx          # Public approved Islamic literature reader
│   │   │   ├── ResultsPage.tsx        # Ephemeral 10-Day Public Result Portal
│   │   │   ├── DonatePage.tsx         # Segregated Donations, Zakat, and Imdad portal
│   │   │   ├── EventsPage.tsx         # Programs, Jalsas, and Seminars
│   │   │   ├── GalleryPage.tsx        # Photo and video archives
│   │   │   ├── SubmitAdPage.tsx       # External advertisement submission form
│   │   │   ├── ContactPage.tsx        # Map, campus address, contact numbers
│   │   │   └── LoginPage.tsx          # Universal Secure Authentication Portal
│   │   ├── kiosk/
│   │   │   └── CampusKioskPage.tsx    # Full-screen Campus TV / LED Display View
│   │   └── portals/
│   │       ├── president/             # PRESIDENT / SUPER ADMIN PORTAL
│   │       │   ├── Dashboard.tsx      # Comprehensive institutional KPI analytics
│   │       │   ├── UsersManagement.tsx# Manage all 8 roles, activate/deactivate
│   │       │   ├── CoursesConfig.tsx  # Dynamic course, level, subject manager
│   │       │   ├── CampusDept.tsx     # Rooms, physical classes, offline faculty
│   │       │   ├── OnlineDept.tsx     # Virtual links, online cohorts, tech settings
│   │       │   ├── AlimaDept.tsx      # Dedicated Alima department oversight
│   │       │   ├── ResultApproval.tsx # Examination marks review & 10-day publish
│   │       │   ├── AdsApproval.tsx    # External ad review, schedule & publish
│   │       │   ├── TreasuryLedgers.tsx# Triple-ledger: Fees, Zakat, and Imdad
│   │       │   ├── QRCodeSettings.tsx # Banking QR code upload & assignment
│   │       │   └── AuditLogs.tsx      # System-wide tamper-evident event log
│   │       ├── taleemaat/             # NAZIM-E-TALEEMAAT PORTAL (STRICTLY RESTRICTED)
│   │       │   ├── AttendanceViewer.tsx # Read-only Campus & Online student attendance
│   │       │   ├── TeacherAttendanceViewer.tsx # Read-only faculty attendance
│   │       │   └── BookUpload.tsx     # Add & upload books and syllabi ONLY
│   │       ├── campus-teacher/        # CAMPUS TEACHER PORTAL
│   │       │   ├── MyClasses.tsx      # Assigned physical classes
│   │       │   ├── MarkAttendance.tsx # Register with instant WhatsApp trigger
│   │       │   ├── ExamMarksEntry.tsx # Assigned subject examination scoring
│   │       │   └── Timetable.tsx      # Classroom schedule and room allocations
│   │       ├── online-teacher/        # ONLINE TEACHER PORTAL
│   │       │   ├── MyVirtualClasses.tsx # Active cohorts & virtual meeting links
│   │       │   ├── LiveTeachingBoard.tsx# Real-time multi-lingual canvas
│   │       │   ├── OnlineAttendance.tsx # Digital attendance & WhatsApp alerts
│   │       │   └── ResourceUpload.tsx # Homework & study PDF distribution
│   │       ├── alima-teacher/         # ALIMA TEACHER PORTAL
│   │       │   ├── AlimaClasses.tsx   # Dedicated Alima section classes
│   │       │   ├── AlimaAttendance.tsx# Alima student attendance
│   │       │   └── AlimaExams.tsx     # Classical Arabic & Fiqh marks entry
│   │       ├── student/               # STUDENT PORTAL
│   │       │   ├── MyProfile.tsx      # Enrollment & personal details
│   │       │   ├── MyTimetable.tsx    # Class schedule
│   │       │   ├── MyAttendance.tsx   # Personal attendance history
│   │       │   ├── MyResults.tsx      # Permanent academic transcript & report cards
│   │       │   ├── EnrolledBoard.tsx  # Live stream of teacher's interactive board
│   │       │   └── MyFees.tsx         # Fee status and digital receipts
│   │       ├── parent/                # PARENT PORTAL
│   │       │   ├── ChildrenOverview.tsx # Multi-child dashboard
│   │       │   ├── ChildAttendance.tsx  # Timestamps of arrival and departure
│   │       │   ├── ChildResults.tsx     # Approved examination cards
│   │       │   ├── SchoolNotices.tsx    # Circulars and official notices
│   │       │   └── ChildFeeReceipts.tsx # Outstanding fees & receipt downloads
│   │       └── accountant/            # ACCOUNTANT PORTAL
│   │           ├── FeeCollection.tsx  # Record tuition & admission payments
│   │           ├── ReceiptGenerator.tsx # Print & issue verified vouchers
│   │           ├── OutstandingDues.tsx  # Defaulters list & collection reminders
│   │           └── DailyFinancials.tsx  # Day-end collection settlement report
│   ├── routes/
│   │   ├── AppRoutes.tsx              # Master route tree with Code Splitting
│   │   └── ProtectedRoute.tsx         # Role-based route guard and redirection
│   ├── utils/
│   │   ├── formatters.ts              # Currency, Hijri dates, Arabic numerals
│   │   ├── pdfGenerator.ts            # Client-side receipt and report card layout
│   │   └── validators.ts              # Mobile phone, WhatsApp consent validation
│   ├── App.tsx                        # Root Application Component
│   ├── index.css                      # Master CSS (Tailwind directives, Font faces)
│   └── main.tsx                       # React DOM entry point
├── tests/
│   ├── unit/                          # Unit tests for business logic
│   ├── integration/                   # Attendance WhatsApp trigger & RLS tests
│   └── e2e/                           # Cypress/Playwright end-to-end scenarios
├── package.json
├── tsconfig.json
├── vite.config.ts
├── tailwind.config.js
└── README.md
```

---

## 4. AUTHENTICATION & ACCESS GUARD ARCHITECTURE

```
                               USER LOGIN REQUEST
                               (Email / Roll No + Password)
                                        │
                                        ▼
                               SUPABASE AUTH (JWT)
                      - Validates credentials
                      - Signs JWT with user UUID & metadata
                                        │
                                        ▼
                         QUERY `public.profiles` TABLE
                      - Fetch Role: (president, nazim_taleemaat,
                        campus_teacher, online_teacher, alima_teacher,
                        student, parent, accountant)
                      - Fetch Account Status (active / suspended)
                                        │
                                        ▼
                                CLIENT ROUTE GUARD
        ┌───────────────────────────────┴───────────────────────────────┐
        │                                                               │
  ROLE AUTHORIZED?                                              ROLE UNAUTHORIZED?
        ▼                                                               ▼
Render Target Portal                                           Redirect to Unauthorized
(Inject verified role scope)                                   Page or Default Portal
        │                                                               │
        ▼                                                               ▼
DATABASE ROW LEVEL SECURITY (RLS)                              TERMINATE REQUEST
PostgreSQL verifies `auth.uid()` against
underlying table RLS policies on EVERY request.
```

---

## 5. REALTIME SYNCHRONIZATION DATAFLOW: ONLINE TEACHING BOARD

The Online Interactive Teaching Board guarantees that any stroke, typed character, Urdu Nastaliq phrase, or pedagogical formatting performed by the Online Teacher is mirrored to all enrolled students in the virtual classroom in real time.

```
┌─────────────────────────────────┐
│     ONLINE TEACHER BROWSER      │
│  - Types Urdu / Arabic / English│
│  - Formats Hadith / Q&A Card    │
└────────────────┬────────────────┘
                 │ 1. Local optimistic render
                 │ 2. Broadcasts delta mutation via WebSocket
                 ▼
┌─────────────────────────────────┐
│     SUPABASE REALTIME CHANNEL   │
│  Channel: `board:{class_id}`    │
│  - Validates Teacher Session    │
│  - Broadcasts to Subscribers    │
└────────┬────────────────────────┘
         │
         ├─────────────────────────────────────────┐
         │ 3. Broadcast stream (sub-100ms)         │ 4. Debounced snapshot persistence
         ▼                                         ▼
┌─────────────────────────────────┐       ┌─────────────────────────────────┐
│     ENROLLED STUDENTS' SCREENS  │       │     SUPABASE POSTGRESQL         │
│  - Instant Canvas Synchronization│      │  Table: `lesson_board_content`  │
│  - Multi-script RTL/LTR render   │      │  - Saves lesson history         │
└─────────────────────────────────┘       │  - Enables replay & PDF export  │
                                          └─────────────────────────────────┘
```

---

## 6. CAMPUS TV / LED DISPLAY (KIOSK VIEW) SUBSYSTEM

The Campus TV Display view is an unattended digital signage engine configured to run continuously on smart screens across the madrasa campus without user intervention:

- **Route:** `/display/kiosk` (Autonomous full-screen layout).
- **Auto-Recovery:** Built-in connection watchdog that re-establishes Supabase Realtime subscriptions upon network flicker.
- **Rotation Engine:**
  - 40 seconds: Daily Hadith, Quranic Ayah, Translation & Daily Tasbeeh.
  - 30 seconds: Active Public Examination Results (only those within the 10-day active window).
  - 30 seconds: Institutional Announcements, Admission Circulars, Events.
  - 20 seconds: President-approved Commercial / Educational Advertisements.
- **Privacy Shield:** Public kiosk results display student Roll Numbers, Grades, and Percentages, while concealing private telephone numbers, parent contacts, or home addresses.

---

## 7. SCALABILITY STRATEGY FOR 5,000 STUDENTS & 2,000 TEACHERS

1. **Database Partitioning & Indexing:**
   - Table `attendance_records` is indexed on `(academic_year_id, class_id, attendance_date)` with composite indexing over `(student_id, attendance_date)`.
   - Table `examination_marks` uses composite indexing on `(examination_id, subject_id, student_id)`.
2. **Supabase Supavisor Connection Pooling:**
   - Handles thousands of concurrent morning attendance check-ins without exhausting Postgres process limits.
3. **Asset Delivery via CDN:**
   - All uploaded Book PDFs, Book Covers, Advertisement Videos, and Gallery photos are stored in Supabase Storage with edge caching headers (Cache-Control: public, max-age=31536000).
4. **PWA Offline Resilience:**
   - Campus Teachers marking attendance in low-connectivity areas benefit from client-side service worker queuing, which buffers check-in transactions and syncs with Supabase once network connectivity resumes.

