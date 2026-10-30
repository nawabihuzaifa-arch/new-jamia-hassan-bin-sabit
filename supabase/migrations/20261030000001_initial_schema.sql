-- ====================================================================
-- JAMIYA HASSAN BIN SABIT (جامعہ حسّان بن ثابتؓ)
-- MIGRATION 001: Initial Core Relational Schema
-- ====================================================================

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

-- 1. Profiles (User Accounts)
CREATE TABLE IF NOT EXISTS public.profiles (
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

CREATE INDEX IF NOT EXISTS idx_profiles_role ON public.profiles(role);
CREATE INDEX IF NOT EXISTS idx_profiles_is_active ON public.profiles(is_active);

-- 2. Departments
CREATE TABLE IF NOT EXISTS public.departments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    category department_category NOT NULL,
    name_en VARCHAR(255) NOT NULL,
    name_ur VARCHAR(255) NOT NULL,
    description TEXT,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Teachers
CREATE TABLE IF NOT EXISTS public.teachers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    profile_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    department_id UUID NOT NULL REFERENCES public.departments(id),
    employee_code VARCHAR(50) UNIQUE NOT NULL,
    specialization_en VARCHAR(255),
    specialization_ur VARCHAR(255),
    joining_date DATE NOT NULL DEFAULT CURRENT_DATE,
    qualification_degree VARCHAR(255),
    is_campus_authorized BOOLEAN NOT NULL DEFAULT FALSE,
    is_online_authorized BOOLEAN NOT NULL DEFAULT FALSE,
    is_alima_authorized BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_teachers_dept ON public.teachers(department_id);

-- 4. Students
CREATE TABLE IF NOT EXISTS public.students (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    profile_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    department_id UUID NOT NULL REFERENCES public.departments(id),
    admission_number VARCHAR(50) UNIQUE NOT NULL,
    roll_number VARCHAR(50) NOT NULL,
    admission_date DATE NOT NULL DEFAULT CURRENT_DATE,
    date_of_birth DATE NOT NULL,
    gender VARCHAR(10) CHECK (gender IN ('male', 'female')),
    blood_group VARCHAR(10),
    emergency_contact VARCHAR(50) NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_students_dept ON public.students(department_id);
CREATE INDEX IF NOT EXISTS idx_students_roll ON public.students(roll_number);

-- 5. Parents & Parent Links
CREATE TABLE IF NOT EXISTS public.parents (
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

CREATE TABLE IF NOT EXISTS public.student_parent_links (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    parent_id UUID NOT NULL REFERENCES public.parents(id) ON DELETE CASCADE,
    student_id UUID NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
    relationship_type VARCHAR(50) NOT NULL DEFAULT 'father',
    is_primary_contact BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (parent_id, student_id)
);

-- 6. Academic Programs (Courses)
CREATE TABLE IF NOT EXISTS public.courses (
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

-- 7. Academic Years & Levels
CREATE TABLE IF NOT EXISTS public.academic_years (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title VARCHAR(100) NOT NULL,
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    is_current BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.levels (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    course_id UUID NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
    level_number INT NOT NULL,
    title_en VARCHAR(255) NOT NULL,
    title_ur VARCHAR(255) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (course_id, level_number)
);

-- 8. Subjects
CREATE TABLE IF NOT EXISTS public.subjects (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    level_id UUID NOT NULL REFERENCES public.levels(id) ON DELETE CASCADE,
    title_en VARCHAR(255) NOT NULL,
    title_ur VARCHAR(255) NOT NULL,
    code VARCHAR(50),
    credit_hours INT DEFAULT 3,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 9. Books Repository
CREATE TABLE IF NOT EXISTS public.books (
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

CREATE INDEX IF NOT EXISTS idx_books_course ON public.books(course_id);
CREATE INDEX IF NOT EXISTS idx_books_subject ON public.books(subject_id);

-- 10. Classes, Enrollments & Faculty Assignments
CREATE TABLE IF NOT EXISTS public.classes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    level_id UUID NOT NULL REFERENCES public.levels(id),
    academic_year_id UUID NOT NULL REFERENCES public.academic_years(id),
    name_en VARCHAR(100) NOT NULL,
    name_ur VARCHAR(100) NOT NULL,
    room_number VARCHAR(50),
    max_capacity INT NOT NULL DEFAULT 40,
    is_online BOOLEAN NOT NULL DEFAULT FALSE,
    virtual_meeting_url TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.class_enrollments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    class_id UUID NOT NULL REFERENCES public.classes(id) ON DELETE CASCADE,
    student_id UUID NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
    enrolled_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    status VARCHAR(50) NOT NULL DEFAULT 'active',
    UNIQUE (class_id, student_id)
);

CREATE TABLE IF NOT EXISTS public.teacher_assignments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    class_id UUID NOT NULL REFERENCES public.classes(id) ON DELETE CASCADE,
    teacher_id UUID NOT NULL REFERENCES public.teachers(id) ON DELETE CASCADE,
    subject_id UUID NOT NULL REFERENCES public.subjects(id) ON DELETE CASCADE,
    is_class_teacher BOOLEAN NOT NULL DEFAULT FALSE,
    assigned_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (class_id, teacher_id, subject_id)
);

-- 11. Teacher Book Requests & Approval Tracking
CREATE TABLE IF NOT EXISTS public.book_requests (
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

CREATE INDEX IF NOT EXISTS idx_book_requests_status ON public.book_requests(status);
CREATE INDEX IF NOT EXISTS idx_book_requests_teacher ON public.book_requests(requesting_teacher_id);
CREATE INDEX IF NOT EXISTS idx_book_requests_class ON public.book_requests(class_id);

-- 12. Attendance Records & WhatsApp Logs
CREATE TABLE IF NOT EXISTS public.attendance_records (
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

CREATE TABLE IF NOT EXISTS public.notification_logs (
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

-- 13. Audit Logs
CREATE TABLE IF NOT EXISTS public.audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    actor_id UUID REFERENCES public.profiles(id),
    action_type VARCHAR(100) NOT NULL,
    entity_name VARCHAR(100) NOT NULL,
    entity_id VARCHAR(100),
    old_state JSONB,
    new_state JSONB,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_audit_created ON public.audit_logs(created_at DESC);

