# JAMIYA HASSAN BIN SABIT (جامعہ حسّان بن ثابتؓ)
## RELATIONAL DATABASE SCHEMA & DATA DICTIONARY
**Document Version:** 1.0.0-PROD-DB  
**Database Engine:** PostgreSQL 15+ (Supabase Managed Engine)  
**Security Model:** Mandatory Row Level Security (RLS) on all tables  
**Capacity Target:** 5,000 Enrolled Students • 2,000 Registered Faculty  

---

## 1. ENTITY RELATIONSHIP ARCHITECTURE

```mermaid
erDiagram
    PROFILES ||--o{ STUDENTS : "identifies"
    PROFILES ||--o{ TEACHERS : "identifies"
    PROFILES ||--o{ PARENTS : "identifies"
    
    DEPARTMENTS ||--o{ COURSES : "organizes"
    DEPARTMENTS ||--o{ CLASSES : "houses"
    DEPARTMENTS ||--o{ TEACHERS : "employs"
    
    COURSES ||--o{ LEVELS : "structures"
    LEVELS ||--o{ SUBJECTS : "teaches"
    LEVELS ||--o{ CLASSES : "divides into"
    
    CLASSES ||--o{ CLASS_ENROLLMENTS : "contains"
    STUDENTS ||--o{ CLASS_ENROLLMENTS : "enrolled in"
    CLASSES ||--o{ TEACHER_ASSIGNMENTS : "guided by"
    TEACHERS ||--o{ TEACHER_ASSIGNMENTS : "assigned to"
    
    STUDENTS ||--o{ STUDENT_PARENT_LINKS : "ward of"
    PARENTS ||--o{ STUDENT_PARENT_LINKS : "guardian of"
    
    CLASSES ||--o{ ATTENDANCE_RECORDS : "tracks"
    STUDENTS ||--o{ ATTENDANCE_RECORDS : "recorded in"
    
    CLASSES ||--o{ ONLINE_LESSONS : "schedules"
    ONLINE_LESSONS ||--o{ LESSON_BOARD_DOCUMENTS : "generates"
    
    EXAMINATIONS ||--o{ EXAMINATION_SUBJECTS : "evaluates"
    EXAMINATION_SUBJECTS ||--o{ EXAMINATION_MARKS : "scores"
    STUDENTS ||--o{ EXAMINATION_MARKS : "earns"
    EXAMINATIONS ||--o{ RESULT_PUBLICATIONS : "publishes (10-Day)"
    
    COURSES ||--o{ FEE_STRUCTURES : "costs"
    STUDENTS ||--o{ FEE_TRANSACTIONS : "pays"
    
    ZAKAT_DONATIONS ||--o{ FINANCIAL_RECEIPTS : "receipted"
    IMDAD_DONATIONS ||--o{ FINANCIAL_RECEIPTS : "receipted"
    FEE_TRANSACTIONS ||--o{ FINANCIAL_RECEIPTS : "receipted"
    
    ADVERTISERS ||--o{ ADVERTISEMENTS : "submits"
    ADVERTISEMENTS ||--o{ ADVERTISEMENT_CAMPAIGNS : "runs on Website & Kiosk"
```

---

## 2. CUSTOM DOMAINS, ENUMS & CONSTANTS

```sql
-- Schema extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Approved Institutional Roles
CREATE TYPE institutional_role AS ENUM (
    'president',            -- Super Admin & Final Authority
    'nazim_taleemaat',      -- Academic Directorate: Attendance View & Books/Syllabus Management
    'nazim',                -- Assigned Academic Supervisor (View-Only)
    'campus_teacher',       -- Physical Classroom Faculty
    'online_teacher',       -- Virtual Classroom Faculty
    'alima_teacher',        -- Autonomous Alima Female Department Faculty
    'student',              -- Enrolled Student
    'parent',               -- Verified Parent / Guardian
    'accountant'            -- Tuition & Fee Management (No Zakat/Imdad alteration)
);

-- Operational Department Segregation
CREATE TYPE department_category AS ENUM (
    'campus',               -- Physical On-Site Madrasa
    'online',               -- Global Virtual Madrasa
    'alima'                 -- Dedicated Alima Department
);

-- Attendance Status
CREATE TYPE attendance_status AS ENUM (
    'present',
    'absent',
    'late',
    'excused'
);

-- WhatsApp Notification Delivery Status
CREATE TYPE notification_delivery_status AS ENUM (
    'queued',
    'sent',
    'delivered',
    'read',
    'failed',
    'cancelled'
);

-- Ledger Fund Category (Strictly Isolated Ledgers)
CREATE TYPE financial_fund_category AS ENUM (
    'general_fees',         -- Tuition, Admission, Examination Fees
    'zakat',                -- Mandatory Shariah Charity (Mustahiqeen Only)
    'imdad'                 -- General Relief, Disaster, Orphan & Widow Welfare
);

-- Payment Verification Status
CREATE TYPE payment_status AS ENUM (
    'pending_verification',
    'verified',
    'rejected',
    'refunded'
);

-- Advertisement Review Status
CREATE TYPE ad_approval_status AS ENUM (
    'submitted',
    'under_review',
    'approved',
    'rejected',
    'expired'
);

-- Book Request Types & Workflow Status
CREATE TYPE book_request_type AS ENUM (
    'add_book',             -- Teacher requests adding a new book
    'update_book',          -- Teacher requests updating an existing book
    'delete_book'           -- Teacher requests removing an existing book
);

CREATE TYPE book_request_status AS ENUM (
    'pending',              -- Awaiting President or Nazim-e-Taleemaat review
    'approved',             -- Approved and action applied to books repository
    'rejected'              -- Rejected with recorded reason
);
```

---

## 3. CORE IDENTITY & ACCESS TABLES

### 3.1 `profiles`
Central user registry linked to Supabase Auth (`auth.users`).
```sql
CREATE TABLE public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    role institutional_role NOT NULL,
    full_name_en VARCHAR(255) NOT NULL,
    full_name_ur VARCHAR(255) NOT NULL,
    email VARCHAR(255) UNIQUE,
    phone_number VARCHAR(50) UNIQUE,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    avatar_url TEXT,
    national_id_or_bform VARCHAR(100),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_profiles_role ON public.profiles(role);
CREATE INDEX idx_profiles_is_active ON public.profiles(is_active);
```

### 3.2 `departments`
Segregated departments: Campus, Online, and Alima.
```sql
CREATE TABLE public.departments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    category department_category NOT NULL,
    name_en VARCHAR(255) NOT NULL,
    name_ur VARCHAR(255) NOT NULL,
    description TEXT,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
```

### 3.3 `teachers`
Teacher profiles mapped to operational departments.
```sql
CREATE TABLE public.teachers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    profile_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    department_id UUID NOT NULL REFERENCES public.departments(id),
    employee_code VARCHAR(50) UNIQUE NOT NULL,
    specialization_en VARCHAR(255),
    specialization_ur VARCHAR(255),
    joining_date DATE NOT NULL,
    qualification_degree VARCHAR(255),
    is_campus_authorized BOOLEAN NOT NULL DEFAULT FALSE,
    is_online_authorized BOOLEAN NOT NULL DEFAULT FALSE,
    is_alima_authorized BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_teachers_dept ON public.teachers(department_id);
```

### 3.4 `students`
Student profiles mapped to department, enrollment number, and family links.
```sql
CREATE TABLE public.students (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    profile_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    department_id UUID NOT NULL REFERENCES public.departments(id),
    admission_number VARCHAR(50) UNIQUE NOT NULL,
    roll_number VARCHAR(50) NOT NULL,
    admission_date DATE NOT NULL,
    date_of_birth DATE NOT NULL,
    gender VARCHAR(10) CHECK (gender IN ('male', 'female')),
    blood_group VARCHAR(10),
    emergency_contact VARCHAR(50) NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_students_dept ON public.students(department_id);
CREATE INDEX idx_students_roll ON public.students(roll_number);
```

### 3.5 `parents` & `student_parent_links`
Parent accounts and verified guardianship relationships (Multi-child support).
```sql
CREATE TABLE public.parents (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    profile_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    father_or_guardian_name_en VARCHAR(255) NOT NULL,
    father_or_guardian_name_ur VARCHAR(255) NOT NULL,
    whatsapp_number VARCHAR(50) NOT NULL,
    whatsapp_notifications_enabled BOOLEAN NOT NULL DEFAULT TRUE,
    address TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE public.student_parent_links (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    parent_id UUID NOT NULL REFERENCES public.parents(id) ON DELETE CASCADE,
    student_id UUID NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
    relationship_type VARCHAR(50) NOT NULL DEFAULT 'father',
    is_primary_contact BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (parent_id, student_id)
);

CREATE INDEX idx_parent_links_parent ON public.student_parent_links(parent_id);
CREATE INDEX idx_parent_links_student ON public.student_parent_links(student_id);
```

---

## 4. DYNAMIC ACADEMIC MANAGEMENT TABLES

### 4.1 `courses`
Academic programs dynamically manageable by the President.
```sql
CREATE TABLE public.courses (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    department_id UUID NOT NULL REFERENCES public.departments(id),
    slug VARCHAR(100) UNIQUE NOT NULL,
    title_en VARCHAR(255) NOT NULL,
    title_ur VARCHAR(255) NOT NULL,
    duration_months INT NOT NULL,
    description_en TEXT,
    description_ur TEXT,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    display_order INT NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
```

### 4.2 `academic_years` & `levels`
Academic cohorts and progressive academic levels (e.g., Year 1 to 5).
```sql
CREATE TABLE public.academic_years (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title VARCHAR(100) NOT NULL, -- e.g., '1447-1448 AH / 2026-2027 AC'
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    is_current BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE public.levels (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    course_id UUID NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
    level_number INT NOT NULL,
    title_en VARCHAR(255) NOT NULL,
    title_ur VARCHAR(255) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (course_id, level_number)
);
```

### 4.3 `subjects`, `books` & `syllabi`
Repository of books and curricula mapped to levels.
```sql
CREATE TABLE public.subjects (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    level_id UUID NOT NULL REFERENCES public.levels(id) ON DELETE CASCADE,
    title_en VARCHAR(255) NOT NULL,
    title_ur VARCHAR(255) NOT NULL,
    code VARCHAR(50),
    credit_hours INT DEFAULT 3,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE public.books (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    subject_id UUID REFERENCES public.subjects(id) ON DELETE SET NULL,
    course_id UUID REFERENCES public.courses(id) ON DELETE SET NULL,
    uploaded_by UUID NOT NULL REFERENCES public.profiles(id),
    title_en VARCHAR(255) NOT NULL,
    title_ur VARCHAR(255) NOT NULL,
    author_en VARCHAR(255),
    author_ur VARCHAR(255),
    publisher VARCHAR(255),
    description_en TEXT,
    description_ur TEXT,
    pdf_file_path TEXT NOT NULL,
    cover_image_path TEXT,
    file_size_bytes BIGINT,
    is_published BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_books_course ON public.books(course_id);
CREATE INDEX idx_books_subject ON public.books(subject_id);

-- Teacher Book Requests & Approval Tracking Table
CREATE TABLE public.book_requests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    request_type book_request_type NOT NULL,
    status book_request_status NOT NULL DEFAULT 'pending',
    target_book_id UUID REFERENCES public.books(id) ON DELETE CASCADE,
    requesting_teacher_id UUID NOT NULL REFERENCES public.teachers(id),
    class_id UUID NOT NULL REFERENCES public.classes(id),
    course_id UUID NOT NULL REFERENCES public.courses(id),
    subject_id UUID REFERENCES public.subjects(id),
    title_en VARCHAR(255) NOT NULL,
    title_ur VARCHAR(255) NOT NULL,
    author_en VARCHAR(255),
    author_ur VARCHAR(255),
    publisher VARCHAR(255),
    description_en TEXT,
    description_ur TEXT,
    proposed_pdf_file_path TEXT,
    proposed_cover_image_path TEXT,
    request_reason TEXT NOT NULL,
    reviewed_by_id UUID REFERENCES public.profiles(id),
    reviewed_at TIMESTAMPTZ,
    rejection_reason TEXT,
    applied_book_id UUID REFERENCES public.books(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_book_requests_status ON public.book_requests(status);
CREATE INDEX idx_book_requests_teacher ON public.book_requests(requesting_teacher_id);
CREATE INDEX idx_book_requests_class ON public.book_requests(class_id);

-- Secure Dual-Authority Approval Function (President OR Nazim-e-Taleemaat)
CREATE OR REPLACE FUNCTION public.process_book_request(
    p_request_id UUID,
    p_action VARCHAR, -- 'approved' or 'rejected'
    p_rejection_reason TEXT DEFAULT NULL
)
RETURNS JSONB AS $$
DECLARE
    v_request RECORD;
    v_reviewer_role institutional_role;
    v_new_book_id UUID;
BEGIN
    -- Verify caller is President or Nazim-e-Taleemaat
    SELECT role INTO v_reviewer_role FROM public.profiles WHERE id = auth.uid() AND is_active = TRUE;
    IF v_reviewer_role NOT IN ('president', 'nazim_taleemaat') THEN
        RAISE EXCEPTION 'Unauthorized: Only President or Nazim-e-Taleemaat can process book requests.';
    END IF;

    -- Fetch and lock request to prevent race condition / duplicate approvals
    SELECT * INTO v_request FROM public.book_requests WHERE id = p_request_id FOR UPDATE;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Book request not found.';
    END IF;
    IF v_request.status != 'pending' THEN
        RAISE EXCEPTION 'Request has already been processed with status: %', v_request.status;
    END IF;

    IF p_action = 'rejected' THEN
        UPDATE public.book_requests
        SET status = 'rejected',
            reviewed_by_id = auth.uid(),
            reviewed_at = NOW(),
            rejection_reason = p_rejection_reason,
            updated_at = NOW()
        WHERE id = p_request_id;

        RETURN jsonb_build_object('success', true, 'status', 'rejected');
    ELSIF p_action = 'approved' THEN
        IF v_request.request_type = 'add_book' THEN
            INSERT INTO public.books (
                subject_id, course_id, uploaded_by, title_en, title_ur,
                author_en, author_ur, publisher, description_en, description_ur,
                pdf_file_path, cover_image_path, is_published
            ) VALUES (
                v_request.subject_id, v_request.course_id, v_request.requesting_teacher_id,
                v_request.title_en, v_request.title_ur, v_request.author_en, v_request.author_ur,
                v_request.publisher, v_request.description_en, v_request.description_ur,
                v_request.proposed_pdf_file_path, v_request.proposed_cover_image_path, TRUE
            ) RETURNING id INTO v_new_book_id;

            UPDATE public.book_requests
            SET status = 'approved',
                reviewed_by_id = auth.uid(),
                reviewed_at = NOW(),
                applied_book_id = v_new_book_id,
                updated_at = NOW()
            WHERE id = p_request_id;
        ELSIF v_request.request_type = 'update_book' THEN
            UPDATE public.books
            SET title_en = COALESCE(v_request.title_en, title_en),
                title_ur = COALESCE(v_request.title_ur, title_ur),
                author_en = COALESCE(v_request.author_en, author_en),
                author_ur = COALESCE(v_request.author_ur, author_ur),
                publisher = COALESCE(v_request.publisher, publisher),
                description_en = COALESCE(v_request.description_en, description_en),
                description_ur = COALESCE(v_request.description_ur, description_ur),
                pdf_file_path = COALESCE(v_request.proposed_pdf_file_path, pdf_file_path),
                cover_image_path = COALESCE(v_request.proposed_cover_image_path, cover_image_path),
                updated_at = NOW()
            WHERE id = v_request.target_book_id;

            UPDATE public.book_requests
            SET status = 'approved',
                reviewed_by_id = auth.uid(),
                reviewed_at = NOW(),
                applied_book_id = v_request.target_book_id,
                updated_at = NOW()
            WHERE id = p_request_id;
        ELSIF v_request.request_type = 'delete_book' THEN
            DELETE FROM public.books WHERE id = v_request.target_book_id;

            UPDATE public.book_requests
            SET status = 'approved',
                reviewed_by_id = auth.uid(),
                reviewed_at = NOW(),
                updated_at = NOW()
            WHERE id = p_request_id;
        END IF;

        RETURN jsonb_build_object('success', true, 'status', 'approved');
    ELSE
        RAISE EXCEPTION 'Invalid action. Must be approved or rejected.';
    END IF;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
```

### 4.4 `classes`, `class_enrollments` & `teacher_assignments`
Classroom divisions, student rosters, and faculty assignments.
```sql
CREATE TABLE public.classes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    level_id UUID NOT NULL REFERENCES public.levels(id),
    academic_year_id UUID NOT NULL REFERENCES public.academic_years(id),
    name_en VARCHAR(100) NOT NULL,
    name_ur VARCHAR(100) NOT NULL,
    room_number VARCHAR(50), -- Only for Campus Department
    max_capacity INT NOT NULL DEFAULT 40,
    is_online BOOLEAN NOT NULL DEFAULT FALSE,
    virtual_meeting_url TEXT, -- Only for Online Department
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE public.class_enrollments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    class_id UUID NOT NULL REFERENCES public.classes(id) ON DELETE CASCADE,
    student_id UUID NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
    enrolled_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    status VARCHAR(50) NOT NULL DEFAULT 'active',
    UNIQUE (class_id, student_id)
);

CREATE TABLE public.teacher_assignments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    class_id UUID NOT NULL REFERENCES public.classes(id) ON DELETE CASCADE,
    teacher_id UUID NOT NULL REFERENCES public.teachers(id) ON DELETE CASCADE,
    subject_id UUID NOT NULL REFERENCES public.subjects(id) ON DELETE CASCADE,
    is_class_teacher BOOLEAN NOT NULL DEFAULT FALSE,
    assigned_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (class_id, teacher_id, subject_id)
);
```

---

## 5. ATTENDANCE & WHATSAPP NOTIFICATION TABLES

### 5.1 `attendance_records` & `notification_logs`
```sql
CREATE TABLE public.attendance_records (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    class_id UUID NOT NULL REFERENCES public.classes(id),
    student_id UUID NOT NULL REFERENCES public.students(id),
    marked_by_teacher_id UUID NOT NULL REFERENCES public.teachers(id),
    attendance_date DATE NOT NULL,
    status attendance_status NOT NULL DEFAULT 'present',
    arrival_time TIME NOT NULL DEFAULT CURRENT_TIME,
    departure_time TIME,
    remarks TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (class_id, student_id, attendance_date)
);

CREATE INDEX idx_attendance_date ON public.attendance_records(attendance_date);
CREATE INDEX idx_attendance_student ON public.attendance_records(student_id);
CREATE INDEX idx_attendance_class ON public.attendance_records(class_id);

CREATE TABLE public.notification_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    attendance_record_id UUID REFERENCES public.attendance_records(id) ON DELETE SET NULL,
    parent_id UUID NOT NULL REFERENCES public.parents(id),
    recipient_whatsapp VARCHAR(50) NOT NULL,
    idempotency_key VARCHAR(100) UNIQUE NOT NULL,
    message_payload JSONB NOT NULL,
    delivery_status notification_delivery_status NOT NULL DEFAULT 'queued',
    provider_message_id VARCHAR(100),
    error_message TEXT,
    dispatched_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_notification_logs_status ON public.notification_logs(delivery_status);
CREATE INDEX idx_notification_idempotency ON public.notification_logs(idempotency_key);
```

### 5.2 Teacher Attendance
```sql
CREATE TABLE public.teacher_attendance_records (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    teacher_id UUID NOT NULL REFERENCES public.teachers(id),
    attendance_date DATE NOT NULL,
    status attendance_status NOT NULL DEFAULT 'present',
    arrival_time TIME NOT NULL DEFAULT CURRENT_TIME,
    departure_time TIME,
    remarks TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (teacher_id, attendance_date)
);
```

---

## 6. ONLINE INTERACTIVE TEACHING BOARD TABLES

Exclusively for Online Classes. Stores real-time board delta mutations, lesson notes, and student handouts.

```sql
CREATE TABLE public.online_lessons (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    class_id UUID NOT NULL REFERENCES public.classes(id),
    teacher_id UUID NOT NULL REFERENCES public.teachers(id),
    subject_id UUID NOT NULL REFERENCES public.subjects(id),
    lesson_title_en VARCHAR(255) NOT NULL,
    lesson_title_ur VARCHAR(255) NOT NULL,
    scheduled_start TIMESTAMPTZ NOT NULL,
    scheduled_end TIMESTAMPTZ,
    is_live BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE public.lesson_board_content (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    lesson_id UUID NOT NULL REFERENCES public.online_lessons(id) ON DELETE CASCADE,
    page_number INT NOT NULL DEFAULT 1,
    content_delta JSONB NOT NULL, -- Serialized rich-text & vector drawing delta
    html_snapshot TEXT,           -- Rendered HTML for instant student viewing
    last_modified_by UUID NOT NULL REFERENCES public.profiles(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (lesson_id, page_number)
);

CREATE TABLE public.lesson_board_handouts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    lesson_id UUID NOT NULL REFERENCES public.online_lessons(id) ON DELETE CASCADE,
    pdf_url TEXT NOT NULL,
    generated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
```

---

## 7. EXAMINATIONS, RESULTS & 10-DAY EPHEMERAL DISPLAY TABLES

```sql
CREATE TABLE public.examinations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    academic_year_id UUID NOT NULL REFERENCES public.academic_years(id),
    department_id UUID NOT NULL REFERENCES public.departments(id),
    title_en VARCHAR(255) NOT NULL,
    title_ur VARCHAR(255) NOT NULL,
    exam_type VARCHAR(50) NOT NULL, -- Midterm, Final, Monthly Assessment
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE public.examination_subjects (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    examination_id UUID NOT NULL REFERENCES public.examinations(id) ON DELETE CASCADE,
    subject_id UUID NOT NULL REFERENCES public.subjects(id) ON DELETE CASCADE,
    total_marks DECIMAL(5, 2) NOT NULL DEFAULT 100.00,
    passing_marks DECIMAL(5, 2) NOT NULL DEFAULT 40.00,
    exam_date DATE NOT NULL
);

CREATE TABLE public.examination_marks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    examination_subject_id UUID NOT NULL REFERENCES public.examination_subjects(id) ON DELETE CASCADE,
    student_id UUID NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
    obtained_marks DECIMAL(5, 2) NOT NULL,
    grade VARCHAR(5) NOT NULL,
    is_passed BOOLEAN NOT NULL,
    remarks TEXT,
    entered_by_teacher_id UUID NOT NULL REFERENCES public.teachers(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (examination_subject_id, student_id)
);

CREATE TABLE public.result_publications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    examination_id UUID NOT NULL REFERENCES public.examinations(id) ON DELETE CASCADE,
    approved_by_president_id UUID NOT NULL REFERENCES public.profiles(id),
    is_publicly_visible BOOLEAN NOT NULL DEFAULT FALSE,
    published_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    public_expires_at TIMESTAMPTZ NOT NULL DEFAULT (NOW() + INTERVAL '10 days'),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_result_publications_visibility ON public.result_publications(is_publicly_visible, public_expires_at);

-- Secure Public View that automatically filters out expired results
CREATE OR REPLACE VIEW public.active_public_results AS
SELECT 
    rp.id AS publication_id,
    e.id AS examination_id,
    e.title_en,
    e.title_ur,
    e.exam_type,
    d.category AS department_category,
    s.admission_number,
    s.roll_number,
    p.full_name_en AS student_name_en,
    p.full_name_ur AS student_name_ur,
    em.grade,
    em.is_passed,
    rp.published_at,
    rp.public_expires_at
FROM public.result_publications rp
JOIN public.examinations e ON rp.examination_id = e.id
JOIN public.departments d ON e.department_id = d.id
JOIN public.examination_subjects es ON es.examination_id = e.id
JOIN public.examination_marks em ON em.examination_subject_id = es.id
JOIN public.students s ON em.student_id = s.id
JOIN public.profiles p ON s.profile_id = p.id
WHERE rp.is_publicly_visible = TRUE 
  AND NOW() <= rp.public_expires_at;
```

---

## 8. SEPARATED TREASURY: FEES, ZAKAT, IMDAD & QR CODES

Strict non-commingled ledgers. Each fund category operates independently.

### 8.1 Official QR Codes
```sql
CREATE TABLE public.qr_codes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    fund_category financial_fund_category NOT NULL,
    bank_name VARCHAR(255) NOT NULL,
    account_number VARCHAR(100) NOT NULL,
    ifsc_or_iban VARCHAR(100) NOT NULL,
    upi_id VARCHAR(100),
    qr_image_url TEXT NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
```

### 8.2 Operational General Fees Ledger
```sql
CREATE TABLE public.fee_structures (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    course_id UUID NOT NULL REFERENCES public.courses(id),
    academic_year_id UUID NOT NULL REFERENCES public.academic_years(id),
    fee_title_en VARCHAR(255) NOT NULL,
    fee_title_ur VARCHAR(255) NOT NULL,
    amount DECIMAL(10, 2) NOT NULL,
    due_day_of_month INT DEFAULT 10,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE public.fee_transactions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    receipt_number VARCHAR(100) UNIQUE NOT NULL,
    student_id UUID NOT NULL REFERENCES public.students(id),
    fee_structure_id UUID REFERENCES public.fee_structures(id),
    amount_paid DECIMAL(10, 2) NOT NULL,
    discount_amount DECIMAL(10, 2) DEFAULT 0.00,
    payment_method VARCHAR(50) NOT NULL, -- Cash, UPI, Bank Transfer
    transaction_reference VARCHAR(100),
    collected_by_accountant_id UUID NOT NULL REFERENCES public.profiles(id),
    payment_status payment_status NOT NULL DEFAULT 'verified',
    payment_date DATE NOT NULL DEFAULT CURRENT_DATE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_fee_trans_student ON public.fee_transactions(student_id);
```

### 8.3 Zakat Holy Fund Ledger (Mustahiqeen Only)
```sql
CREATE TABLE public.zakat_donations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    receipt_number VARCHAR(100) UNIQUE NOT NULL,
    donor_name VARCHAR(255) NOT NULL,
    donor_phone VARCHAR(50),
    donor_email VARCHAR(255),
    amount DECIMAL(12, 2) NOT NULL,
    payment_method VARCHAR(50) NOT NULL,
    transaction_reference VARCHAR(100),
    payment_status payment_status NOT NULL DEFAULT 'verified',
    received_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE public.zakat_beneficiaries (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    national_id VARCHAR(100) UNIQUE NOT NULL,
    full_name VARCHAR(255) NOT NULL,
    contact_phone VARCHAR(50),
    address TEXT NOT NULL,
    eligibility_verification_notes TEXT NOT NULL,
    verified_by_president_id UUID NOT NULL REFERENCES public.profiles(id),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE public.zakat_distributions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    voucher_number VARCHAR(100) UNIQUE NOT NULL,
    beneficiary_id UUID NOT NULL REFERENCES public.zakat_beneficiaries(id),
    amount_disbursed DECIMAL(12, 2) NOT NULL,
    disbursement_purpose TEXT NOT NULL,
    approved_by_president_id UUID NOT NULL REFERENCES public.profiles(id),
    disbursed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
```

### 8.4 Imdad Welfare Fund Ledger
```sql
CREATE TABLE public.imdad_donations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    receipt_number VARCHAR(100) UNIQUE NOT NULL,
    donor_name VARCHAR(255) NOT NULL,
    donor_phone VARCHAR(50),
    amount DECIMAL(12, 2) NOT NULL,
    purpose_specified VARCHAR(255),
    payment_method VARCHAR(50) NOT NULL,
    transaction_reference VARCHAR(100),
    payment_status payment_status NOT NULL DEFAULT 'verified',
    received_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE public.imdad_distributions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    voucher_number VARCHAR(100) UNIQUE NOT NULL,
    recipient_title VARCHAR(255) NOT NULL,
    amount_disbursed DECIMAL(12, 2) NOT NULL,
    assistance_category VARCHAR(100) NOT NULL, -- Medical, Orphan, Disaster, Educational Aid
    approved_by_president_id UUID NOT NULL REFERENCES public.profiles(id),
    disbursed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
```

---

## 9. ADVERTISEMENTS & CAMPUS TV / LED KIOSK TABLES

```sql
CREATE TABLE public.advertisers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_or_person_name VARCHAR(255) NOT NULL,
    contact_phone VARCHAR(50) NOT NULL,
    email VARCHAR(255),
    address TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE public.advertisements (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    advertiser_id UUID NOT NULL REFERENCES public.advertisers(id) ON DELETE CASCADE,
    title_en VARCHAR(255) NOT NULL,
    title_ur VARCHAR(255) NOT NULL,
    ad_type VARCHAR(50) NOT NULL, -- 'image', 'video'
    media_url TEXT NOT NULL,
    target_link_url TEXT,
    duration_seconds INT NOT NULL DEFAULT 15,
    approval_status ad_approval_status NOT NULL DEFAULT 'submitted',
    reviewed_by_president_id UUID REFERENCES public.profiles(id),
    rejection_reason TEXT,
    campaign_start_date DATE NOT NULL,
    campaign_end_date DATE NOT NULL,
    show_on_website BOOLEAN NOT NULL DEFAULT TRUE,
    show_on_kiosk BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_ads_active ON public.advertisements(approval_status, campaign_start_date, campaign_end_date);
```

---

## 10. ISLAMIC CONTENT, EVENTS & AUDIT LOGS

```sql
CREATE TABLE public.daily_hadith_content (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    arabic_text TEXT NOT NULL,
    urdu_translation TEXT NOT NULL,
    english_translation TEXT NOT NULL,
    hadith_reference VARCHAR(255) NOT NULL,
    active_date DATE UNIQUE NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE public.events_and_gallery (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title_en VARCHAR(255) NOT NULL,
    title_ur VARCHAR(255) NOT NULL,
    description_en TEXT,
    description_ur TEXT,
    event_date TIMESTAMPTZ NOT NULL,
    venue VARCHAR(255),
    banner_image_url TEXT,
    video_youtube_id VARCHAR(100),
    gallery_images JSONB DEFAULT '[]'::JSONB,
    is_published BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE public.audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    actor_id UUID REFERENCES public.profiles(id),
    action_type VARCHAR(100) NOT NULL,
    entity_name VARCHAR(100) NOT NULL,
    entity_id VARCHAR(100),
    old_state JSONB,
    new_state JSONB,
    ip_address VARCHAR(50),
    user_agent TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_audit_created ON public.audit_logs(created_at DESC);
CREATE INDEX idx_audit_actor ON public.audit_logs(actor_id);
```

