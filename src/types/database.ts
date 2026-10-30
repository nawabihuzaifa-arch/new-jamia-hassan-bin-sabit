// ====================================================================
// JAMIYA HASSAN BIN SABIT (جامعہ حسّان بن ثابتؓ)
// TypeScript Database Definitions & Enums
// ====================================================================

export type InstitutionalRole = 
  | 'president'
  | 'nazim_taleemaat'
  | 'nazim'
  | 'campus_teacher'
  | 'online_teacher'
  | 'alima_teacher'
  | 'student'
  | 'parent'
  | 'accountant';

export type DepartmentCategory = 'campus' | 'online' | 'alima';

export type AttendanceStatus = 'present' | 'absent' | 'late' | 'excused';

export type NotificationDeliveryStatus = 'queued' | 'sent' | 'delivered' | 'read' | 'failed' | 'cancelled';

export type FinancialFundCategory = 'general_fees' | 'zakat' | 'imdad';

export type PaymentStatus = 'pending_verification' | 'verified' | 'rejected' | 'refunded';

export type AdApprovalStatus = 'submitted' | 'under_review' | 'approved' | 'rejected' | 'expired';

export type BookRequestType = 'add_book' | 'update_book' | 'delete_book';

export type BookRequestStatus = 'pending' | 'approved' | 'rejected';

export interface UserProfile {
  id: string;
  role: InstitutionalRole;
  full_name_en: string;
  full_name_ur: string;
  email?: string;
  phone_number?: string;
  is_active: boolean;
  avatar_url?: string;
  national_id_or_bform?: string;
  created_at: string;
  updated_at: string;
}

export interface Department {
  id: string;
  category: DepartmentCategory;
  name_en: string;
  name_ur: string;
  description?: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Course {
  id: string;
  department_id: string;
  slug: string;
  title_en: string;
  title_ur: string;
  duration_months: number;
  description_en?: string;
  description_ur?: string;
  is_active: boolean;
  display_order: number;
  created_at: string;
  updated_at: string;
  department?: Department;
}

export interface AcademicYear {
  id: string;
  title: string;
  start_date: string;
  end_date: string;
  is_current: boolean;
  created_at: string;
}

export interface Level {
  id: string;
  course_id: string;
  level_number: number;
  title_en: string;
  title_ur: string;
  created_at: string;
  course?: Course;
}

export interface Subject {
  id: string;
  level_id: string;
  title_en: string;
  title_ur: string;
  code?: string;
  credit_hours: number;
  created_at: string;
  level?: Level;
}

export interface Book {
  id: string;
  subject_id?: string;
  course_id?: string;
  uploaded_by: string;
  title_en: string;
  title_ur: string;
  author_en?: string;
  author_ur?: string;
  publisher?: string;
  description_en?: string;
  description_ur?: string;
  pdf_file_path: string;
  cover_image_path?: string;
  file_size_bytes?: number;
  is_published: boolean;
  created_at: string;
  updated_at: string;
  course?: Course;
  subject?: Subject;
  uploader?: UserProfile;
}

export interface BookRequest {
  id: string;
  request_type: BookRequestType;
  status: BookRequestStatus;
  target_book_id?: string;
  requesting_teacher_id: string;
  class_id: string;
  course_id: string;
  subject_id?: string;
  title_en: string;
  title_ur: string;
  author_en?: string;
  author_ur?: string;
  publisher?: string;
  description_en?: string;
  description_ur?: string;
  proposed_pdf_file_path?: string;
  proposed_cover_image_path?: string;
  request_reason: string;
  reviewed_by_id?: string;
  reviewed_at?: string;
  rejection_reason?: string;
  applied_book_id?: string;
  created_at: string;
  updated_at: string;
  // Joins
  teacher?: {
    id: string;
    profile: UserProfile;
  };
  class?: {
    id: string;
    name_en: string;
    name_ur: string;
  };
  course?: Course;
  subject?: Subject;
  target_book?: Book;
  reviewer?: UserProfile;
}

export interface ClassRoom {
  id: string;
  level_id: string;
  academic_year_id: string;
  name_en: string;
  name_ur: string;
  room_number?: string;
  max_capacity: number;
  is_online: boolean;
  virtual_meeting_url?: string;
  created_at: string;
  level?: Level;
}

export interface TeacherAssignment {
  id: string;
  class_id: string;
  teacher_id: string;
  subject_id: string;
  is_class_teacher: boolean;
  assigned_at: string;
  class?: ClassRoom;
  subject?: Subject;
}

