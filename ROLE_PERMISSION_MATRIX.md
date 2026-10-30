# JAMIYA HASSAN BIN SABIT (جامعہ حسّان بن ثابتؓ)
## ROLE & PERMISSION MATRIX & RLS ENFORCEMENT SPECIFICATION
**Document Version:** 1.0.0-PROD-PERM  
**Security Model:** Dual-Layer Enforcement (Application Route Guards + Database-Level Row Level Security)  
**Governance Clause:** Zero-Trust Access • Absolute Prohibition of Ordinary "Nazim" Role  

---

## 1. THE 8 AUTHORIZED INSTITUTIONAL ROLES

| Role Code | Display Name (English) | Display Name (Urdu) | Institutional Scope |
| :--- | :--- | :--- | :--- |
| `president` | **President / Super Admin** | **صدر محترم / سپراعظم** | Supreme Institutional Authority. Full access to every module, ledger, policy, and configuration. Full authority to approve/reject book requests. |
| `nazim_taleemaat` | **Nazim-e-Taleemaat** | **ناظم تعلیمات** | **Academic Directorate:** View Teacher & Student Attendance. Manage Books & Syllabus repository (Add, Upload, Edit, Update, Delete books). Approve/Reject Teacher Book Requests. Strictly no financial, admission, or student CRUD rights. |
| `nazim` | **Nazim (Academic Supervisor)** | **ناظم (نگران)** | **View-Only Supervisor:** View assigned classes, timetables, enrolled students, and classroom activities. Zero CRUD or financial permissions. |
| `campus_teacher` | **Campus Teacher** | **مدرس (کیمپس)** | Assigned physical classrooms only. Attendance marking, WhatsApp alerts, offline exam marks. Submit book requests for assigned classes. |
| `online_teacher` | **Online Teacher** | **مدرس (آن لائن)** | Assigned virtual classrooms only. Interactive Teaching Board, digital attendance, online exams. Submit book requests for assigned classes. |
| `alima_teacher` | **Alima Teacher** | **معلمہ عالمہ کورس** | Dedicated Alima Department only. Female section classes, attendance, classical syllabus. Submit book requests for assigned classes. |
| `student` | **Student** | **طالب علم** | Enrolled courses, personal timetable, personal attendance, published results, online live board stream. |
| `parent` | **Parent / Guardian** | **سرپرست / والد** | Verified registered children only. Arrival/departure timestamps, published results, fee receipts. |
| `accountant` | **Accountant** | **محاسب / اکاونٹنٹ** | Operational tuition & admission fees, receipt generation. Strictly locked out of Zakat or Imdad. |

> [!IMPORTANT]
> **GOVERNANCE & SUPERVISION DIRECTIVE:**
> The President is the supreme institutional authority. The Nazim-e-Taleemaat manages academic books/syllabus and attendance inspection, but possesses zero financial or admissions authority. The assigned Nazim role is strictly view-only for assigned classes, without any CRUD or financial permissions.

---

## 2. CROSS-CUTTING PERMISSION MATRIX

**Legend:**
- **`C`**: Create / Add
- **`R`**: Read / View
- **`U`**: Update / Edit
- **`D`**: Delete / Deactivate
- **`A`**: Approve / Publish / Disburse
- **`--`**: Absolute Access Denied (Enforced at RLS & Route Guard)

| Functional Domain / Capability | President | Nazim-e-Taleemaat | Campus Teacher | Online Teacher | Alima Teacher | Student | Parent | Accountant |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **1. User & Account Management** |
| Create / Edit / Deactivate Users | `CRUD` | `--` | `--` | `--` | `--` | `--` | `--` | `--` |
| Assign Roles & Permissions | `CRUD` | `--` | `--` | `--` | `--` | `--` | `--` | `--` |
| Link Parent to Student | `CRUD` | `--` | `--` | `--` | `--` | `--` | `--` | `--` |
| **2. Academic Architecture** |
| Courses, Levels, Duration Setup | `CRUD` | `--` | `--` | `--` | `--` | `--` | `--` | `--` |
| Subjects & Curricula Mapping | `CRUD` | `--` | `--` | `--` | `--` | `--` | `--` | `--` |
| Class Roster & Section Setup | `CRUD` | `--` | `--` | `--` | `--` | `--` | `--` | `--` |
| Assign Faculty to Classes | `CRUD` | `--` | `--` | `--` | `--` | `--` | `--` | `--` |
| **3. Books & Learning Resources** |
| Upload & Add New Books (Direct)| **`CRUD`** | **`CRUD`** | `--` | `--` | `--` | `--` | `--` | `--` |
| Edit, Reorganize, Delete Books | **`CRUD`** | **`CRUD`** | `--` | `--` | `--` | `--` | `--` | `--` |
| Submit Book Requests (Add/Edit/Del)| `CRUD` | `CRUD` | **`C`** *(Assigned)*| **`C`** *(Assigned)*| **`C`** *(Assigned)*| `--` | `--` | `--` |
| Approve / Reject Book Requests | **`A`** *(Exclusive)*| **`A`** *(Authorized)*| `--` | `--` | `--` | `--` | `--` | `--` |
| Read / Download Approved Books | `R` | `R` | `R` *(Dept)* | `R` *(Dept)* | `R` *(Alima)*| `R` *(Enrolled)*| `--` | `--` |
| **4. Attendance Management** |
| View Campus Student Attendance | `R` | **`R`** *(Full)* | `R` *(Assigned)*| `--` | `--` | `R` *(Self)* | `R` *(Child)*| `--` |
| Mark Campus Student Attendance | `CRUD` | `--` | **`CU`** *(Assigned)*| `--` | `--` | `--` | `--` | `--` |
| View Online Student Attendance | `R` | **`R`** *(Full)* | `--` | `R` *(Assigned)*| `--` | `R` *(Self)* | `R` *(Child)*| `--` |
| Mark Online Student Attendance | `CRUD` | `--` | `--` | **`CU`** *(Assigned)*| `--` | `--` | `--` | `--` |
| View Alima Student Attendance | `R` | **`R`** *(Full)* | `--` | `--` | `R` *(Assigned)*| `R` *(Self)* | `R` *(Child)*| `--` |
| Mark Alima Student Attendance | `CRUD` | `--` | `--` | `--` | **`CU`** *(Assigned)*| `--` | `--` | `--` |
| View Faculty Attendance | `CRUD` | **`R`** *(Full)* | `R` *(Self)* | `R` *(Self)* | `R` *(Self)* | `--` | `--` | `--` |
| Mark / Approve Faculty Attendance| `CRUD` | `--` | `--` | `--` | `--` | `--` | `--` | `--` |
| **5. WhatsApp Parent Notifications**|
| Send Arrival Alert (Assigned) | `A` | `--` | **`C`** *(Assigned)*| **`C`** *(Assigned)*| **`C`** *(Assigned)*| `--` | `--` | `--` |
| View Notification Logs | `R` | `--` | `R` *(Assigned)*| `R` *(Assigned)*| `R` *(Assigned)*| `--` | `--` | `--` |
| Enable / Disable Gateway API | `U` | `--` | `--` | `--` | `--` | `--` | `--` | `--` |
| **6. Online Interactive Board** |
| Launch & Operate Live Canvas | `R` *(Monitor)*| `--` | `--` | **`CRUD`** *(Assigned)*| `--` | `--` | `--` | `--` |
| View Live Board Stream | `R` | `--` | `--` | `R` | `--` | **`R`** *(Enrolled)*| `--` | `--` |
| Export & Share Lesson Handout | `R` | `--` | `--` | **`C`** *(Assigned)*| `--` | `R` *(Enrolled)*| `--` | `--` |
| **7. Examinations & Results** |
| Create Examination Schedules | `CRUD` | `--` | `--` | `--` | `--` | `--` | `--` | `--` |
| Enter Subject Examination Marks| `CRUD` | `--` | **`CU`** *(Assigned)*| **`CU`** *(Assigned)*| **`CU`** *(Assigned)*| `--` | `--` | `--` |
| Review & Approve Results | **`A`** *(Only)*| `--` | `--` | `--` | `--` | `--` | `--` | `--` |
| Publish Results (10-Day Public)| **`A`** *(Only)*| `--` | `--` | `--` | `--` | `--` | `--` | `--` |
| View Authenticated Transcripts | `R` | `--` | `R` *(Assigned)*| `R` *(Assigned)*| `R` *(Assigned)*| `R` *(Self)* | `R` *(Child)*| `--` |
| **8. Financial & Treasury** |
| Configure Tuition & Fee Rules | `CRUD` | `--` | `--` | `--` | `--` | `--` | `--` | `--` |
| Collect Fees & Issue Receipts | `CRUD` | `--` | `--` | `--` | `--` | `--` | `--` | **`CR`** |
| View Fee Outstanding Reports | `R` | `--` | `--` | `--` | `--` | `R` *(Self)* | `R` *(Child)*| **`R`** |
| Manage Zakat Donations & Fund | `CRUD` | `--` | `--` | `--` | `--` | `--` | `--` | `--` *(Protected)*|
| Verify Zakat Beneficiaries | **`A`** *(Only)*| `--` | `--` | `--` | `--` | `--` | `--` | `--` |
| Disburse Zakat (Tamleek) | **`A`** *(Only)*| `--` | `--` | `--` | `--` | `--` | `--` | `--` |
| Manage Imdad Welfare Ledger | `CRUD` | `--` | `--` | `--` | `--` | `--` | `--` | `--` *(Protected)*|
| Configure Official QR Codes | `CRUD` | `--` | `--` | `--` | `--` | `--` | `--` | `--` |
| **9. Ads & Campus TV Kiosk** |
| Submit External Advertisement | `C` | `C` | `C` | `C` | `C` | `C` | `C` | `C` |
| Approve / Reject Advertisements| **`A`** *(Only)*| `--` | `--` | `--` | `--` | `--` | `--` | `--` |
| Configure Kiosk Rotation Feed | `CRUD` | `--` | `--` | `--` | `--` | `--` | `--` | `--` |
| **10. Institutional Content & Audit**|
| Manage Daily Hadith & Duas | `CRUD` | `--` | `--` | `--` | `--` | `R` | `R` | `--` |
| Manage Events & Photo Gallery | `CRUD` | `--` | `--` | `--` | `--` | `R` | `R` | `--` |
| View System-Wide Audit Logs | **`R`** *(Only)*| `--` | `--` | `--` | `--` | `--` | `--` | `--` |

---

## 3. SUPABASE ROW LEVEL SECURITY (RLS) POLICIES

To prevent any client manipulation, every table is protected by PostgreSQL Row Level Security policies.

### 3.1 Security Helper Functions
```sql
-- Fetch role of the current authenticated user
CREATE OR REPLACE FUNCTION public.get_auth_role()
RETURNS institutional_role AS $$
    SELECT role FROM public.profiles WHERE id = auth.uid();
$$ LANGUAGE sql STABLE SECURITY DEFINER;

-- Check if current user is the President
CREATE OR REPLACE FUNCTION public.is_president()
RETURNS BOOLEAN AS $$
    SELECT EXISTS (
        SELECT 1 FROM public.profiles 
        WHERE id = auth.uid() AND role = 'president' AND is_active = TRUE
    );
$$ LANGUAGE sql STABLE SECURITY DEFINER;

-- Check if teacher is assigned to a specific class
CREATE OR REPLACE FUNCTION public.is_assigned_teacher(p_class_id UUID)
RETURNS BOOLEAN AS $$
    SELECT EXISTS (
        SELECT 1 FROM public.teacher_assignments ta
        JOIN public.teachers t ON ta.teacher_id = t.id
        WHERE t.profile_id = auth.uid() AND ta.class_id = p_class_id
    );
$$ LANGUAGE sql STABLE SECURITY DEFINER;

-- Check if parent is linked to a specific student
CREATE OR REPLACE FUNCTION public.is_linked_parent(p_student_id UUID)
RETURNS BOOLEAN AS $$
    SELECT EXISTS (
        SELECT 1 FROM public.student_parent_links spl
        JOIN public.parents p ON spl.parent_id = p.id
        WHERE p.profile_id = auth.uid() AND spl.student_id = p_student_id
    );
$$ LANGUAGE sql STABLE SECURITY DEFINER;
```

### 3.2 Key Table RLS Enforcements

#### A. `books` & `book_requests` Table Policies
```sql
ALTER TABLE public.books ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.book_requests ENABLE ROW LEVEL SECURITY;

-- === BOOKS POLICIES ===
-- 1. Everyone can read published books
CREATE POLICY "Public & Authenticated: Read published books"
ON public.books FOR SELECT
USING (is_published = TRUE);

-- 2. President has full CRUD
CREATE POLICY "President: Manage all books"
ON public.books FOR ALL
USING (public.is_president());

-- 3. Nazim-e-Taleemaat has full CRUD over books repository
CREATE POLICY "Nazim-e-Taleemaat: Manage books repository"
ON public.books FOR ALL
USING (public.get_auth_role() = 'nazim_taleemaat')
WITH CHECK (public.get_auth_role() = 'nazim_taleemaat');

-- === BOOK REQUESTS POLICIES ===
-- 1. Teachers can submit book requests for their assigned classes only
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

-- 2. Teachers can view only their own submitted requests
CREATE POLICY "Teachers: View own book requests"
ON public.book_requests FOR SELECT
USING (
    EXISTS (
        SELECT 1 FROM public.teachers t
        WHERE t.id = book_requests.requesting_teacher_id
          AND t.profile_id = auth.uid()
    )
);

-- 3. President & Nazim-e-Taleemaat can view and process all book requests
CREATE POLICY "President & Nazim-e-Taleemaat: View all book requests"
ON public.book_requests FOR SELECT
USING (public.get_auth_role() IN ('president', 'nazim_taleemaat'));

CREATE POLICY "President & Nazim-e-Taleemaat: Update book requests status"
ON public.book_requests FOR UPDATE
USING (public.get_auth_role() IN ('president', 'nazim_taleemaat'))
WITH CHECK (public.get_auth_role() IN ('president', 'nazim_taleemaat'));
```

#### B. `attendance_records` Table Policies
```sql
ALTER TABLE public.attendance_records ENABLE ROW LEVEL SECURITY;

-- 1. President can do everything
CREATE POLICY "President: Manage attendance"
ON public.attendance_records FOR ALL
USING (public.is_president());

-- 2. Nazim-e-Taleemaat CAN ONLY VIEW (No Mark, No Edit, No Delete)
CREATE POLICY "Nazim-e-Taleemaat: View all attendance"
ON public.attendance_records FOR SELECT
USING (public.get_auth_role() = 'nazim_taleemaat');

-- 3. Teachers can select & insert only for assigned classes
CREATE POLICY "Teacher: View assigned class attendance"
ON public.attendance_records FOR SELECT
USING (public.is_assigned_teacher(class_id));

CREATE POLICY "Teacher: Mark assigned class attendance"
ON public.attendance_records FOR INSERT
WITH CHECK (public.is_assigned_teacher(class_id));

CREATE POLICY "Teacher: Update assigned class attendance"
ON public.attendance_records FOR UPDATE
USING (public.is_assigned_teacher(class_id));

-- 4. Students can view only their own attendance
CREATE POLICY "Student: View self attendance"
ON public.attendance_records FOR SELECT
USING (
    EXISTS (
        SELECT 1 FROM public.students s 
        WHERE s.id = attendance_records.student_id AND s.profile_id = auth.uid()
    )
);

-- 5. Parents can view only their registered children's attendance
CREATE POLICY "Parent: View child attendance"
ON public.attendance_records FOR SELECT
USING (public.is_linked_parent(student_id));
```

#### C. `online_lessons` & `lesson_board_content` Policies
```sql
ALTER TABLE public.lesson_board_content ENABLE ROW LEVEL SECURITY;

-- 1. President can view and inspect all boards
CREATE POLICY "President: Full access to board content"
ON public.lesson_board_content FOR ALL
USING (public.is_president());

-- 2. Online Teacher can manage only their assigned class board
CREATE POLICY "Online Teacher: Manage assigned board"
ON public.lesson_board_content FOR ALL
USING (
    EXISTS (
        SELECT 1 FROM public.online_lessons ol
        JOIN public.teachers t ON ol.teacher_id = t.id
        WHERE ol.id = lesson_board_content.lesson_id 
          AND t.profile_id = auth.uid()
          AND public.get_auth_role() = 'online_teacher'
    )
);

-- 3. Enrolled students can READ board content in real time
CREATE POLICY "Student: Read enrolled class board"
ON public.lesson_board_content FOR SELECT
USING (
    EXISTS (
        SELECT 1 FROM public.online_lessons ol
        JOIN public.class_enrollments ce ON ol.class_id = ce.class_id
        JOIN public.students s ON ce.student_id = s.id
        WHERE ol.id = lesson_board_content.lesson_id 
          AND s.profile_id = auth.uid()
    )
);

-- Explicit Denial: Campus teachers and Nazim-e-Taleemaat have zero policies on live board mutations.
```

#### D. `zakat_donations` & `zakat_distributions` (Sacred Funds Protection)
```sql
ALTER TABLE public.zakat_donations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.zakat_distributions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.zakat_beneficiaries ENABLE ROW LEVEL SECURITY;

-- Exclusively the President has oversight over Zakat distributions and beneficiary identities
CREATE POLICY "President: Manage Zakat distributions"
ON public.zakat_distributions FOR ALL
USING (public.is_president());

CREATE POLICY "President: Manage Zakat beneficiaries"
ON public.zakat_beneficiaries FOR ALL
USING (public.is_president());

-- Accountants are explicitly blocked from modifying Zakat distribution or beneficiary records
```

#### E. `advertisements` Table Policies
```sql
ALTER TABLE public.advertisements ENABLE ROW LEVEL SECURITY;

-- 1. Public can view only Approved, Scheduled Advertisements
CREATE POLICY "Public: View approved and active ads"
ON public.advertisements FOR SELECT
USING (
    approval_status = 'approved' 
    AND CURRENT_DATE BETWEEN campaign_start_date AND campaign_end_date
);

-- 2. Advertisers can view and submit their own ads
CREATE POLICY "Advertiser: Submit advertisement"
ON public.advertisements FOR INSERT
WITH CHECK (TRUE);

-- 3. Only President can change approval_status, edit, or delete
CREATE POLICY "President: Approve and manage ads"
ON public.advertisements FOR ALL
USING (public.is_president());
```

