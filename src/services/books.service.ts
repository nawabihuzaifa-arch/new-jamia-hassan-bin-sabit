// ====================================================================
// JAMIYA HASSAN BIN SABIT (جامعہ حسّان بن ثابتؓ)
// Books & Syllabus Management Service with Dual-Authority Approvals
// ====================================================================

import { supabase, isLiveSupabaseConfigured } from '@/lib/supabase';
import { Book, BookRequest, Course, Subject, BookRequestStatus } from '@/types/database';

// In-memory / persistent seed for books & academic structure
const STORAGE_BOOKS_KEY = 'jhasan_books_v1';
const STORAGE_REQUESTS_KEY = 'jhasan_book_requests_v1';
const STORAGE_COURSES_KEY = 'jhasan_courses_v1';

const INITIAL_COURSES: Course[] = [
  {
    id: 'c-deeniyat',
    department_id: 'dept-campus',
    slug: 'deeniyat',
    title_en: 'Deeniyat Course (5 Years)',
    title_ur: 'دینیات کورس (۵ سالہ)',
    duration_months: 60,
    description_en: 'Comprehensive 5-year foundation in Islamic theology, Hadith, Fiqh, and Arabic.',
    description_ur: 'اسلامی عقائد، احادیث، فقہ اور ابتدائی عربی کی جامع پانچ سالہ تعلیم۔',
    is_active: true,
    display_order: 1,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: 'c-alima',
    department_id: 'dept-alima',
    slug: 'alima-course',
    title_en: 'Alima Course (5 Years)',
    title_ur: 'عالمہ کورس (۵ سالہ)',
    duration_months: 60,
    description_en: 'Advanced Islamic studies, Tafseer, Hadith principles, and Fiqh for female scholars.',
    description_ur: 'شعبہ طالبات کے لیے تفسیر، حدیث اور فقہ اسلامی کا اعلیٰ تعلیمی نصاب۔',
    is_active: true,
    display_order: 2,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: 'c-nazra',
    department_id: 'dept-campus',
    slug: 'nazra-ul-quran',
    title_en: 'Nazra-ul-Quran (1 Year)',
    title_ur: 'ناظرہ قرآن کریم (۱ سالہ)',
    duration_months: 12,
    description_en: 'Accurate Quranic recitation with Makharij and foundational Tajweed.',
    description_ur: 'مخارج اور بنیادی تجوید کے اصولوں کے ساتھ قرآن مجید کی درست قراءت۔',
    is_active: true,
    display_order: 3,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: 'c-hifz',
    department_id: 'dept-campus',
    slug: 'hifz-ul-quran',
    title_en: 'Hifz-ul-Quran (3 Years)',
    title_ur: 'حفظ القرآن الکریم (۳ سالہ)',
    duration_months: 36,
    description_en: 'Full memorization of the Holy Quran with continuous revision and Tajweed mastery.',
    description_ur: 'کامل حفظ کلام پاک مع دورہ و حسن قراءت۔',
    is_active: true,
    display_order: 4,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: 'c-tajweed',
    department_id: 'dept-campus',
    slug: 'tajweed-qiraat',
    title_en: 'Tajweed & Qiraat (1 Year)',
    title_ur: 'تجوید و قراءت (۱ سالہ)',
    duration_months: 12,
    description_en: 'Theoretical and practical phonetics and classical modes of recitation.',
    description_ur: 'فن تجوید و اتقان قراءت کا ایک سالہ خصوصی شعبہ۔',
    is_active: true,
    display_order: 5,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: 'c-urdu',
    department_id: 'dept-campus',
    slug: 'urdu-course',
    title_en: 'Urdu Course (6 Months)',
    title_ur: 'اردو کورس (۶ ماہ)',
    duration_months: 6,
    description_en: 'Intensive Urdu literacy, composition, orthography, and classical prose.',
    description_ur: 'اردو زبان کی تدریس، خوش خطی، اور بنیادی نگارشات۔',
    is_active: true,
    display_order: 6,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: 'c-arabic',
    department_id: 'dept-online',
    slug: 'arabic-language',
    title_en: 'Arabic Language (1 Year)',
    title_ur: 'عربی زبان و ادب (۱ سالہ)',
    duration_months: 12,
    description_en: 'Classical Arabic grammar, Nahw, Sarf, and conversational Arabic.',
    description_ur: 'صرف و نحو اور فصیح عربی بول چال و تکلم کی عملی تربیت۔',
    is_active: true,
    display_order: 7,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: 'c-english',
    department_id: 'dept-online',
    slug: 'english-language',
    title_en: 'English Language (1 Year)',
    title_ur: 'انگریزی زبان (۱ سالہ)',
    duration_months: 12,
    description_en: 'Functional English language and communication skills for madrasa scholars.',
    description_ur: 'علماء اور طلبہ کے لیے عملی انگریزی ابلاغ و تحریری مہارتیں۔',
    is_active: true,
    display_order: 8,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
];

const INITIAL_BOOKS: Book[] = [
  {
    id: 'b-taleem-ul-islam',
    course_id: 'c-deeniyat',
    uploaded_by: 'p-president',
    title_en: 'Ta\'leem-ul-Islam (Complete)',
    title_ur: 'تعلیم الاسلام (مکمل چار حصے)',
    author_en: 'Mufti Kifayatullah Dehlawi',
    author_ur: 'مفتی کفایت اللہ دہلویؒ',
    publisher: 'Maktaba Jamia',
    description_en: 'Foundational catechism in Islamic faith, prayer, fast, Zakat and morals.',
    description_ur: 'بنیادی اسلامی عقائد، عبادات، احکام اور اخلاق کی مستند رہنمائی۔',
    pdf_file_path: 'https://archive.org/download/Taleem-ul-islam-Complete-Urdu/Taleem-ul-islam-Complete-Urdu.pdf',
    cover_image_path: 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&q=80&w=400',
    file_size_bytes: 8400000,
    is_published: true,
    created_at: '2026-01-15T09:00:00Z',
    updated_at: '2026-01-15T09:00:00Z',
  },
  {
    id: 'b-noorani-qaida',
    course_id: 'c-nazra',
    uploaded_by: 'p-president',
    title_en: 'Noorani Qaida with Tajweed Rules',
    title_ur: 'نورانی قاعدہ مع قواعد تجوید',
    author_en: 'Noor Muhammad Haqqani',
    author_ur: 'مولانا نور محمد حقانیؒ',
    publisher: 'Haqqani Press',
    description_en: 'Primary phonetic primer for correct Arabic articulation and Quranic phonemes.',
    description_ur: 'مخارج اور حروف تہجی کی شناخت اور تجویدی قرائت کا بنیادی قاعدہ۔',
    pdf_file_path: 'https://archive.org/download/noorani-qaida/noorani-qaida.pdf',
    cover_image_path: 'https://images.unsplash.com/photo-1609599006353-e629aaabfeae?auto=format&fit=crop&q=80&w=400',
    file_size_bytes: 4200000,
    is_published: true,
    created_at: '2026-01-16T10:00:00Z',
    updated_at: '2026-01-16T10:00:00Z',
  },
  {
    id: 'b-al-qiraat-al-wazihah',
    course_id: 'c-arabic',
    uploaded_by: 'p-president',
    title_en: 'Al-Qira\'at-ul-Wazihah (Part 1)',
    title_ur: 'القراءۃ الواضحۃ (الجزء الاول)',
    author_en: 'Wahiduz Zaman Kairanawi',
    author_ur: 'مولانا وحید الزماں کیرانویؒ',
    publisher: 'Darul Musannifeen',
    description_en: 'Graded Arabic prose lessons for developing natural reading fluency and vocabulary.',
    description_ur: 'عربی عبارت فہمی اور لغوی استعداد پیدا کرنے کے لیے مثالی کتاب۔',
    pdf_file_path: 'https://archive.org/download/alqiraatulwazihah/alqiraatulwazihah.pdf',
    cover_image_path: 'https://images.unsplash.com/photo-1532012164546-f432f2e3edd4?auto=format&fit=crop&q=80&w=400',
    file_size_bytes: 6500000,
    is_published: true,
    created_at: '2026-01-18T11:00:00Z',
    updated_at: '2026-01-18T11:00:00Z',
  },
  {
    id: 'b-bahishti-zewar',
    course_id: 'c-alima',
    uploaded_by: 'p-president',
    title_en: 'Bahishti Zewar (Selected Fiqh)',
    title_ur: 'بہشتی زیور (منتخب ابواب الفقہ)',
    author_en: 'Mawlana Ashraf Ali Thanawi',
    author_ur: 'حکیم الامت مولانا اشرف علی تھانویؒ',
    publisher: 'Maktaba Thanawi',
    description_en: 'Comprehensive compendium of Hanafi Fiqh, beliefs, manners and womanhood.',
    description_ur: 'عقائد و عبادات اور فقہی مسائل کا معتبر و معروف ترین انسائیکلوپیڈیا۔',
    pdf_file_path: 'https://archive.org/download/BahishtiZewarComplete/BahishtiZewarComplete.pdf',
    cover_image_path: 'https://images.unsplash.com/photo-1589829085413-56de8ae18c73?auto=format&fit=crop&q=80&w=400',
    file_size_bytes: 12500000,
    is_published: true,
    created_at: '2026-01-20T12:00:00Z',
    updated_at: '2026-01-20T12:00:00Z',
  },
];

// Helper to access persistent local storage cache
const getLocalData = <T>(key: string, fallback: T): T => {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
};

const setLocalData = <T>(key: string, value: T): void => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (err) {
    console.error('Failed to save to local cache', err);
  }
};

export const BooksService = {
  // 1. Fetch Courses
  async getCourses(): Promise<Course[]> {
    if (isLiveSupabaseConfigured) {
      const { data, error } = await supabase
        .from('courses')
        .select('*')
        .eq('is_active', true)
        .order('display_order');
      if (!error && data && data.length > 0) return data;
    }
    return getLocalData(STORAGE_COURSES_KEY, INITIAL_COURSES);
  },

  // 2. Fetch Published Books
  async getPublishedBooks(courseId?: string, searchQuery?: string): Promise<Book[]> {
    let books: Book[] = [];

    if (isLiveSupabaseConfigured) {
      let query = supabase.from('books').select('*, course:courses(*)').eq('is_published', true);
      if (courseId) query = query.eq('course_id', courseId);
      const { data, error } = await query;
      if (!error && data) books = data;
    }

    if (books.length === 0) {
      books = getLocalData(STORAGE_BOOKS_KEY, INITIAL_BOOKS);
    }

    // Attach course objects if missing
    const courses = await this.getCourses();
    const courseMap = new Map(courses.map(c => [c.id, c]));
    books = books.map(b => ({
      ...b,
      course: b.course_id ? courseMap.get(b.course_id) : undefined,
    }));

    if (courseId) {
      books = books.filter(b => b.course_id === courseId);
    }

    if (searchQuery && searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      books = books.filter(
        b =>
          b.title_en.toLowerCase().includes(q) ||
          b.title_ur.includes(q) ||
          (b.author_en && b.author_en.toLowerCase().includes(q)) ||
          (b.author_ur && b.author_ur.includes(q))
      );
    }

    return books;
  },

  // 3. Add Book Directly (President & Nazim-e-Taleemaat Only)
  async addBook(
    bookData: Omit<Book, 'id' | 'created_at' | 'updated_at'>,
    pdfFile?: File,
    coverFile?: File
  ): Promise<Book> {
    let pdfUrl = bookData.pdf_file_path;
    let coverUrl = bookData.cover_image_path;

    // If real Supabase storage is active, upload files
    if (isLiveSupabaseConfigured) {
      if (pdfFile) {
        const fileExt = pdfFile.name.split('.').pop();
        const fileName = `${Date.now()}-${Math.random().toString(36).substring(7)}.${fileExt}`;
        const { data: uploadData } = await supabase.storage.from('book-pdfs').upload(fileName, pdfFile);
        if (uploadData) {
          const { data } = supabase.storage.from('book-pdfs').getPublicUrl(fileName);
          pdfUrl = data.publicUrl;
        }
      }

      if (coverFile) {
        const fileExt = coverFile.name.split('.').pop();
        const fileName = `${Date.now()}-${Math.random().toString(36).substring(7)}.${fileExt}`;
        const { data: uploadData } = await supabase.storage.from('book-covers').upload(fileName, coverFile);
        if (uploadData) {
          const { data } = supabase.storage.from('book-covers').getPublicUrl(fileName);
          coverUrl = data.publicUrl;
        }
      }

      const { data, error } = await supabase
        .from('books')
        .insert([{ ...bookData, pdf_file_path: pdfUrl, cover_image_path: coverUrl }])
        .select()
        .single();

      if (!error && data) return data;
    }

    // Fallback persistence
    const newBook: Book = {
      ...bookData,
      id: `b-${Date.now()}`,
      pdf_file_path: pdfUrl || 'https://archive.org/download/Taleem-ul-islam-Complete-Urdu/Taleem-ul-islam-Complete-Urdu.pdf',
      cover_image_path: coverUrl || 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&q=80&w=400',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    const currentBooks = getLocalData<Book[]>(STORAGE_BOOKS_KEY, INITIAL_BOOKS);
    const updated = [newBook, ...currentBooks];
    setLocalData(STORAGE_BOOKS_KEY, updated);
    return newBook;
  },

  // 4. Update Book (President & Nazim-e-Taleemaat Only)
  async updateBook(id: string, updates: Partial<Book>, pdfFile?: File, coverFile?: File): Promise<Book> {
    let pdfUrl = updates.pdf_file_path;
    let coverUrl = updates.cover_image_path;

    if (isLiveSupabaseConfigured) {
      if (pdfFile) {
        const fileName = `${Date.now()}-${pdfFile.name}`;
        const { data } = await supabase.storage.from('book-pdfs').upload(fileName, pdfFile);
        if (data) pdfUrl = supabase.storage.from('book-pdfs').getPublicUrl(fileName).data.publicUrl;
      }
      if (coverFile) {
        const fileName = `${Date.now()}-${coverFile.name}`;
        const { data } = await supabase.storage.from('book-covers').upload(fileName, coverFile);
        if (data) coverUrl = supabase.storage.from('book-covers').getPublicUrl(fileName).data.publicUrl;
      }

      const payload = {
        ...updates,
        ...(pdfUrl ? { pdf_file_path: pdfUrl } : {}),
        ...(coverUrl ? { cover_image_path: coverUrl } : {}),
        updated_at: new Date().toISOString(),
      };

      const { data, error } = await supabase.from('books').update(payload).eq('id', id).select().single();
      if (!error && data) return data;
    }

    const currentBooks = getLocalData<Book[]>(STORAGE_BOOKS_KEY, INITIAL_BOOKS);
    const index = currentBooks.findIndex(b => b.id === id);
    if (index === -1) throw new Error('Book not found');

    const updatedBook: Book = {
      ...currentBooks[index],
      ...updates,
      ...(pdfUrl ? { pdf_file_path: pdfUrl } : {}),
      ...(coverUrl ? { cover_image_path: coverUrl } : {}),
      updated_at: new Date().toISOString(),
    };

    currentBooks[index] = updatedBook;
    setLocalData(STORAGE_BOOKS_KEY, currentBooks);
    return updatedBook;
  },

  // 5. Delete Book (President & Nazim-e-Taleemaat Only)
  async deleteBook(id: string): Promise<boolean> {
    if (isLiveSupabaseConfigured) {
      const { error } = await supabase.from('books').delete().eq('id', id);
      if (!error) return true;
    }
    const currentBooks = getLocalData<Book[]>(STORAGE_BOOKS_KEY, INITIAL_BOOKS);
    const filtered = currentBooks.filter(b => b.id !== id);
    setLocalData(STORAGE_BOOKS_KEY, filtered);
    return true;
  },

  // 6. Submit Book Request (Teachers for Assigned Classes)
  async submitBookRequest(
    requestData: Omit<BookRequest, 'id' | 'status' | 'created_at' | 'updated_at'>,
    pdfFile?: File,
    coverFile?: File
  ): Promise<BookRequest> {
    let pdfUrl = requestData.proposed_pdf_file_path;
    let coverUrl = requestData.proposed_cover_image_path;

    if (isLiveSupabaseConfigured) {
      if (pdfFile) {
        const fileName = `request-${Date.now()}-${pdfFile.name}`;
        const { data } = await supabase.storage.from('book-pdfs').upload(fileName, pdfFile);
        if (data) pdfUrl = supabase.storage.from('book-pdfs').getPublicUrl(fileName).data.publicUrl;
      }
      if (coverFile) {
        const fileName = `request-${Date.now()}-${coverFile.name}`;
        const { data } = await supabase.storage.from('book-covers').upload(fileName, coverFile);
        if (data) coverUrl = supabase.storage.from('book-covers').getPublicUrl(fileName).data.publicUrl;
      }

      const { data, error } = await supabase
        .from('book_requests')
        .insert([{
          ...requestData,
          status: 'pending',
          proposed_pdf_file_path: pdfUrl,
          proposed_cover_image_path: coverUrl,
        }])
        .select()
        .single();

      if (!error && data) return data;
    }

    const newRequest: BookRequest = {
      ...requestData,
      id: `req-${Date.now()}`,
      status: 'pending',
      proposed_pdf_file_path: pdfUrl || 'https://archive.org/download/Taleem-ul-islam-Complete-Urdu/Taleem-ul-islam-Complete-Urdu.pdf',
      proposed_cover_image_path: coverUrl || 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&q=80&w=400',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    const currentRequests = getLocalData<BookRequest[]>(STORAGE_REQUESTS_KEY, []);
    setLocalData(STORAGE_REQUESTS_KEY, [newRequest, ...currentRequests]);
    return newRequest;
  },

  // 7. Fetch Teacher's Submitted Requests
  async getTeacherRequests(teacherId: string): Promise<BookRequest[]> {
    if (isLiveSupabaseConfigured) {
      const { data, error } = await supabase
        .from('book_requests')
        .select('*, course:courses(*), target_book:books(*)')
        .eq('requesting_teacher_id', teacherId)
        .order('created_at', { ascending: false });
      if (!error && data) return data;
    }

    const currentRequests = getLocalData<BookRequest[]>(STORAGE_REQUESTS_KEY, []);
    const courses = await this.getCourses();
    const courseMap = new Map(courses.map(c => [c.id, c]));

    return currentRequests
      .filter(r => r.requesting_teacher_id === teacherId)
      .map(r => ({ ...r, course: r.course_id ? courseMap.get(r.course_id) : undefined }));
  },

  // 8. Fetch All Requests for Approval Panel (President & Nazim-e-Taleemaat)
  async getAllBookRequests(statusFilter?: BookRequestStatus): Promise<BookRequest[]> {
    if (isLiveSupabaseConfigured) {
      let query = supabase.from('book_requests').select('*, course:courses(*), target_book:books(*)');
      if (statusFilter) query = query.eq('status', statusFilter);
      const { data, error } = await query.order('created_at', { ascending: false });
      if (!error && data) return data;
    }

    let currentRequests = getLocalData<BookRequest[]>(STORAGE_REQUESTS_KEY, []);
    const courses = await this.getCourses();
    const courseMap = new Map(courses.map(c => [c.id, c]));

    if (statusFilter) {
      currentRequests = currentRequests.filter(r => r.status === statusFilter);
    }

    return currentRequests.map(r => ({
      ...r,
      course: r.course_id ? courseMap.get(r.course_id) : undefined,
    }));
  },

  // 9. Process Book Request (Atomic Approval / Rejection by President OR Nazim-e-Taleemaat)
  async processBookRequest(
    requestId: string,
    action: 'approved' | 'rejected',
    reviewerId: string,
    reviewerRole: 'president' | 'nazim_taleemaat',
    rejectionReason?: string
  ): Promise<{ success: boolean; message: string }> {
    if (isLiveSupabaseConfigured) {
      const { data, error } = await supabase.rpc('process_book_request', {
        p_request_id: requestId,
        p_action: action,
        p_rejection_reason: rejectionReason || null,
      });
      if (!error) return { success: true, message: `Request successfully ${action}.` };
    }

    // Local atomic state mutation
    const allRequests = getLocalData<BookRequest[]>(STORAGE_REQUESTS_KEY, []);
    const reqIndex = allRequests.findIndex(r => r.id === requestId);
    if (reqIndex === -1) throw new Error('Book request not found.');

    const targetRequest = allRequests[reqIndex];
    if (targetRequest.status !== 'pending') {
      throw new Error(`Request has already been processed with status: ${targetRequest.status}`);
    }

    targetRequest.status = action;
    targetRequest.reviewed_by_id = reviewerId;
    targetRequest.reviewed_at = new Date().toISOString();
    targetRequest.rejection_reason = action === 'rejected' ? rejectionReason : undefined;
    targetRequest.updated_at = new Date().toISOString();

    if (action === 'approved') {
      const allBooks = getLocalData<Book[]>(STORAGE_BOOKS_KEY, INITIAL_BOOKS);

      if (targetRequest.request_type === 'add_book') {
        const newBookId = `b-${Date.now()}`;
        const createdBook: Book = {
          id: newBookId,
          course_id: targetRequest.course_id,
          subject_id: targetRequest.subject_id,
          uploaded_by: targetRequest.requesting_teacher_id,
          title_en: targetRequest.title_en,
          title_ur: targetRequest.title_ur,
          author_en: targetRequest.author_en,
          author_ur: targetRequest.author_ur,
          publisher: targetRequest.publisher,
          description_en: targetRequest.description_en,
          description_ur: targetRequest.description_ur,
          pdf_file_path: targetRequest.proposed_pdf_file_path || '',
          cover_image_path: targetRequest.proposed_cover_image_path,
          is_published: true,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        };
        targetRequest.applied_book_id = newBookId;
        setLocalData(STORAGE_BOOKS_KEY, [createdBook, ...allBooks]);
      } else if (targetRequest.request_type === 'update_book' && targetRequest.target_book_id) {
        const bIndex = allBooks.findIndex(b => b.id === targetRequest.target_book_id);
        if (bIndex !== -1) {
          allBooks[bIndex] = {
            ...allBooks[bIndex],
            title_en: targetRequest.title_en || allBooks[bIndex].title_en,
            title_ur: targetRequest.title_ur || allBooks[bIndex].title_ur,
            author_en: targetRequest.author_en || allBooks[bIndex].author_en,
            author_ur: targetRequest.author_ur || allBooks[bIndex].author_ur,
            publisher: targetRequest.publisher || allBooks[bIndex].publisher,
            description_en: targetRequest.description_en || allBooks[bIndex].description_en,
            description_ur: targetRequest.description_ur || allBooks[bIndex].description_ur,
            pdf_file_path: targetRequest.proposed_pdf_file_path || allBooks[bIndex].pdf_file_path,
            cover_image_path: targetRequest.proposed_cover_image_path || allBooks[bIndex].cover_image_path,
            updated_at: new Date().toISOString(),
          };
          targetRequest.applied_book_id = targetRequest.target_book_id;
          setLocalData(STORAGE_BOOKS_KEY, allBooks);
        }
      } else if (targetRequest.request_type === 'delete_book' && targetRequest.target_book_id) {
        const remaining = allBooks.filter(b => b.id !== targetRequest.target_book_id);
        setLocalData(STORAGE_BOOKS_KEY, remaining);
      }
    }

    allRequests[reqIndex] = targetRequest;
    setLocalData(STORAGE_REQUESTS_KEY, allRequests);

    return {
      success: true,
      message: `Request successfully ${action} by ${reviewerRole === 'president' ? 'President' : 'Nazim-e-Taleemaat'}.`,
    };
  },
};

