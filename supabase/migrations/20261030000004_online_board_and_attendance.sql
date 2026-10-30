-- ====================================================================
-- JAMIYA HASSAN BIN SABIT (جامعہ حسّان بن ثابتؓ)
-- Migration 004: Online Teaching Board, Attendance & WhatsApp Verification
-- ====================================================================

-- 1. Online Interactive Teaching Board Tables
CREATE TABLE IF NOT EXISTS public.online_lessons (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    class_id UUID NOT NULL REFERENCES public.classes(id) ON DELETE CASCADE,
    teacher_id UUID NOT NULL REFERENCES public.teachers(id) ON DELETE CASCADE,
    subject_id UUID REFERENCES public.subjects(id) ON DELETE SET NULL,
    lesson_title_en VARCHAR(255) NOT NULL,
    lesson_title_ur VARCHAR(255) NOT NULL,
    scheduled_start TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    scheduled_end TIMESTAMPTZ,
    is_live BOOLEAN NOT NULL DEFAULT FALSE,
    active_script VARCHAR(50) NOT NULL DEFAULT 'urdu', -- 'urdu', 'arabic', 'english', 'hindi'
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.lesson_board_content (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    lesson_id UUID NOT NULL REFERENCES public.online_lessons(id) ON DELETE CASCADE,
    page_number INT NOT NULL DEFAULT 1,
    content_delta JSONB NOT NULL DEFAULT '{"elements": [], "text_cards": []}',
    html_snapshot TEXT,
    last_modified_by UUID NOT NULL REFERENCES public.profiles(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (lesson_id, page_number)
);

CREATE TABLE IF NOT EXISTS public.lesson_board_handouts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    lesson_id UUID NOT NULL REFERENCES public.online_lessons(id) ON DELETE CASCADE,
    pdf_url TEXT NOT NULL,
    generated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_online_lessons_class ON public.online_lessons(class_id);
CREATE INDEX IF NOT EXISTS idx_online_lessons_teacher ON public.online_lessons(teacher_id);
CREATE INDEX IF NOT EXISTS idx_board_content_lesson ON public.lesson_board_content(lesson_id);

-- 2. Authorization Security Helper Functions

-- Check if teacher is assigned to a specific class
CREATE OR REPLACE FUNCTION public.is_assigned_class_teacher(p_class_id UUID, p_user_id UUID DEFAULT auth.uid())
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
STABLE
AS $$
    SELECT EXISTS (
        SELECT 1
        FROM public.teacher_assignments ta
        JOIN public.teachers t ON t.id = ta.teacher_id
        WHERE ta.class_id = p_class_id
          AND t.profile_id = p_user_id
    ) OR public.is_president();
$$;

-- Check if teacher is assigned to an ONLINE class
CREATE OR REPLACE FUNCTION public.is_assigned_online_teacher(p_class_id UUID, p_user_id UUID DEFAULT auth.uid())
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
STABLE
AS $$
    SELECT EXISTS (
        SELECT 1
        FROM public.teacher_assignments ta
        JOIN public.teachers t ON t.id = ta.teacher_id
        JOIN public.classes c ON c.id = ta.class_id
        WHERE ta.class_id = p_class_id
          AND t.profile_id = p_user_id
          AND c.is_online = TRUE
    ) OR public.is_president();
$$;

-- Check if student is enrolled in a specific class
CREATE OR REPLACE FUNCTION public.is_enrolled_class_student(p_class_id UUID, p_user_id UUID DEFAULT auth.uid())
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
STABLE
AS $$
    SELECT EXISTS (
        SELECT 1
        FROM public.class_enrollments ce
        JOIN public.students s ON s.id = ce.student_id
        WHERE ce.class_id = p_class_id
          AND s.profile_id = p_user_id
          AND ce.status = 'active'
    ) OR public.is_president();
$$;

-- Check if student is enrolled in an ONLINE class
CREATE OR REPLACE FUNCTION public.is_enrolled_online_student(p_class_id UUID, p_user_id UUID DEFAULT auth.uid())
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
STABLE
AS $$
    SELECT EXISTS (
        SELECT 1
        FROM public.class_enrollments ce
        JOIN public.students s ON s.id = ce.student_id
        JOIN public.classes c ON c.id = ce.class_id
        WHERE ce.class_id = p_class_id
          AND s.profile_id = p_user_id
          AND ce.status = 'active'
          AND c.is_online = TRUE
    ) OR public.is_president();
$$;

-- 3. Row-Level Security Policies for Online Board & Attendance

ALTER TABLE public.online_lessons ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lesson_board_content ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lesson_board_handouts ENABLE ROW LEVEL SECURITY;

-- ONLINE LESSONS: Assigned Online Faculty can manage
CREATE POLICY "Online Faculty: Manage own online lessons"
ON public.online_lessons FOR ALL
USING (public.is_assigned_online_teacher(class_id) OR public.is_president())
WITH CHECK (public.is_assigned_online_teacher(class_id) OR public.is_president());

-- ONLINE LESSONS: Enrolled Online Students can view active lessons
CREATE POLICY "Online Students: View assigned online lessons"
ON public.online_lessons FOR SELECT
USING (public.is_enrolled_online_student(class_id) OR public.is_president());

-- LESSON BOARD CONTENT: Online Faculty can edit content
CREATE POLICY "Online Faculty: Manage board content"
ON public.lesson_board_content FOR ALL
USING (
    EXISTS (
        SELECT 1 FROM public.online_lessons ol
        WHERE ol.id = lesson_board_content.lesson_id
          AND (public.is_assigned_online_teacher(ol.class_id) OR public.is_president())
    )
)
WITH CHECK (
    EXISTS (
        SELECT 1 FROM public.online_lessons ol
        WHERE ol.id = lesson_board_content.lesson_id
          AND (public.is_assigned_online_teacher(ol.class_id) OR public.is_president())
    )
);

-- LESSON BOARD CONTENT: Enrolled Online Students can view content
CREATE POLICY "Online Students: View board content"
ON public.lesson_board_content FOR SELECT
USING (
    EXISTS (
        SELECT 1 FROM public.online_lessons ol
        WHERE ol.id = lesson_board_content.lesson_id
          AND (public.is_enrolled_online_student(ol.class_id) OR public.is_president())
    )
);

-- ATTENDANCE RECORDS POLICIES
CREATE POLICY "Assigned Teachers: Mark & view attendance for assigned classes"
ON public.attendance_records FOR ALL
USING (public.is_assigned_class_teacher(class_id) OR public.is_president())
WITH CHECK (public.is_assigned_class_teacher(class_id) OR public.is_president());

CREATE POLICY "Nazim-e-Taleemaat: Read-only attendance view"
ON public.attendance_records FOR SELECT
USING (public.get_auth_role() = 'nazim_taleemaat');

CREATE POLICY "Students & Parents: View own attendance records"
ON public.attendance_records FOR SELECT
USING (
    EXISTS (
        SELECT 1 FROM public.students s
        WHERE s.id = attendance_records.student_id
          AND s.profile_id = auth.uid()
    )
    OR
    EXISTS (
        SELECT 1 FROM public.parents p
        WHERE p.student_id = attendance_records.student_id
          AND p.profile_id = auth.uid()
    )
);

-- NOTIFICATION LOGS POLICIES
ALTER TABLE public.notification_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "President: Full access to notification logs"
ON public.notification_logs FOR ALL
USING (public.is_president());

CREATE POLICY "Assigned Teachers: View notification logs for their classes"
ON public.notification_logs FOR SELECT
USING (
    EXISTS (
        SELECT 1 FROM public.attendance_records ar
        WHERE ar.id = notification_logs.attendance_record_id
          AND (public.is_assigned_class_teacher(ar.class_id) OR public.is_president())
    )
);

CREATE POLICY "Parents: View own student notification logs"
ON public.notification_logs FOR SELECT
USING (
    EXISTS (
        SELECT 1 FROM public.parents p
        WHERE p.id = notification_logs.parent_id
          AND p.profile_id = auth.uid()
    )
);

