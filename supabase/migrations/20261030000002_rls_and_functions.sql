-- ====================================================================
-- JAMIYA HASSAN BIN SABIT (جامعہ حسّان بن ثابتؓ)
-- MIGRATION 002: Row Level Security, Helpers & Book Request Processor
-- ====================================================================

-- 1. Security Helper Functions
CREATE OR REPLACE FUNCTION public.get_auth_role()
RETURNS institutional_role AS $$
    SELECT role FROM public.profiles WHERE id = auth.uid();
$$ LANGUAGE sql STABLE SECURITY DEFINER;

CREATE OR REPLACE FUNCTION public.is_president()
RETURNS BOOLEAN AS $$
    SELECT EXISTS (
        SELECT 1 FROM public.profiles 
        WHERE id = auth.uid() AND role = 'president' AND is_active = TRUE
    );
$$ LANGUAGE sql STABLE SECURITY DEFINER;

CREATE OR REPLACE FUNCTION public.is_assigned_teacher(p_class_id UUID)
RETURNS BOOLEAN AS $$
    SELECT EXISTS (
        SELECT 1 FROM public.teacher_assignments ta
        JOIN public.teachers t ON ta.teacher_id = t.id
        WHERE t.profile_id = auth.uid() AND ta.class_id = p_class_id
    );
$$ LANGUAGE sql STABLE SECURITY DEFINER;

-- 2. Atomic Stored Procedure: Process Book Request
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

    -- Lock request row to prevent race conditions or duplicate approvals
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

        -- Audit log
        INSERT INTO public.audit_logs (actor_id, action_type, entity_name, entity_id, new_state)
        VALUES (auth.uid(), 'REJECT_BOOK_REQUEST', 'book_requests', p_request_id::TEXT, 
                jsonb_build_object('status', 'rejected', 'reason', p_rejection_reason));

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

        -- Audit log
        INSERT INTO public.audit_logs (actor_id, action_type, entity_name, entity_id, new_state)
        VALUES (auth.uid(), 'APPROVE_BOOK_REQUEST', 'book_requests', p_request_id::TEXT, 
                jsonb_build_object('status', 'approved', 'request_type', v_request.request_type));

        RETURN jsonb_build_object('success', true, 'status', 'approved');
    ELSE
        RAISE EXCEPTION 'Invalid action. Must be approved or rejected.';
    END IF;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 3. Row Level Security Policies
ALTER TABLE public.books ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.book_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.attendance_records ENABLE ROW LEVEL SECURITY;

-- BOOKS POLICIES
CREATE POLICY "Public & Authenticated: Read published books"
ON public.books FOR SELECT
USING (is_published = TRUE);

CREATE POLICY "President & Taleemaat: Full CRUD on books"
ON public.books FOR ALL
USING (public.get_auth_role() IN ('president', 'nazim_taleemaat'))
WITH CHECK (public.get_auth_role() IN ('president', 'nazim_taleemaat'));

-- BOOK REQUESTS POLICIES
CREATE POLICY "Teachers: Submit book requests for assigned classes"
ON public.book_requests FOR INSERT
WITH CHECK (
    EXISTS (
        SELECT 1 FROM public.teachers t
        WHERE t.id = book_requests.requesting_teacher_id
          AND t.profile_id = auth.uid()
          AND public.is_assigned_teacher(book_requests.class_id)
    )
);

CREATE POLICY "Teachers: View own book requests"
ON public.book_requests FOR SELECT
USING (
    EXISTS (
        SELECT 1 FROM public.teachers t
        WHERE t.id = book_requests.requesting_teacher_id
          AND t.profile_id = auth.uid()
    )
);

CREATE POLICY "President & Taleemaat: View all book requests"
ON public.book_requests FOR SELECT
USING (public.get_auth_role() IN ('president', 'nazim_taleemaat'));

CREATE POLICY "President & Taleemaat: Update book requests"
ON public.book_requests FOR UPDATE
USING (public.get_auth_role() IN ('president', 'nazim_taleemaat'))
WITH CHECK (public.get_auth_role() IN ('president', 'nazim_taleemaat'));

-- PROFILES POLICIES
CREATE POLICY "Users: View self profile"
ON public.profiles FOR SELECT
USING (id = auth.uid() OR public.is_president());

CREATE POLICY "President: Manage all profiles"
ON public.profiles FOR ALL
USING (public.is_president());

