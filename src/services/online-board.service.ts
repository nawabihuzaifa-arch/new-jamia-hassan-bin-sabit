// ====================================================================
// JAMIYA HASSAN BIN SABIT (جامعہ حسّان بن ثابتؓ)
// Online Interactive Teaching Board Service
// Strictly isolated to Online Department & assigned faculty/enrolled students
// ====================================================================

import { supabase } from '../lib/supabase';
import { 
  ArabicGrammarWidget, 
  BoardCanvasElement, 
  BoardTextCard, 
  InstitutionalRole, 
  IslamicCalloutWidget, 
  LessonBoardContent, 
  LessonBoardDelta, 
  OnlineLesson, 
  SupportedScript 
} from '../types/database';
import { jsPDF } from 'jspdf';

export interface BoardAccessVerificationResult {
  authorized: boolean;
  canEdit: boolean;
  isOnlineDepartment: boolean;
  role: InstitutionalRole;
  error?: string;
}

// Initial active online lesson
const INITIAL_ONLINE_LESSONS: OnlineLesson[] = [
  {
    id: 'lesson-arabic-101',
    class_id: 'class-online-arabic-1',
    teacher_id: 't-online-1',
    subject_id: 'sub-arabic-grammar',
    lesson_title_en: 'Arabic Morphology & Quranic Syntax (Sarf & Nahw)',
    lesson_title_ur: 'علم الصرف و النحو اور قرآنی اعراب',
    scheduled_start: new Date().toISOString(),
    is_live: true,
    active_script: 'arabic',
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
];

// Initial board content for the lesson
const INITIAL_BOARD_DELTA: Record<string, LessonBoardDelta> = {
  'lesson-arabic-101': {
    text_cards: [
      {
        id: 'card-1',
        script: 'arabic',
        text: 'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ\nالدَّرْسُ الأَوَّلُ: أَقْسَامُ الْكَلِمَةِ (اِسْمٌ، فِعْلٌ، حَرْفٌ)',
        font_size: 24,
        is_bold: true,
        is_italic: false,
        color: '#1e3a8a',
        background_color: '#f8fafc',
        alignment: 'center',
        direction: 'rtl',
        created_at: new Date().toISOString(),
      },
      {
        id: 'card-2',
        script: 'urdu',
        text: 'کلمہ کی تین اقسام ہیں: اسم، فعل اور حرف۔ اسم وہ کلمہ ہے جو بذاتِ خود معنی بتائے اور اس میں کوئی زمانہ نہ ہو۔',
        font_size: 18,
        is_bold: false,
        is_italic: false,
        color: '#0f172a',
        background_color: '#ffffff',
        alignment: 'right',
        direction: 'rtl',
        created_at: new Date().toISOString(),
      },
    ],
    drawing_elements: [
      {
        id: 'draw-1',
        tool: 'rectangle',
        color: '#0284c7',
        stroke_width: 3,
        points: [{ x: 50, y: 50 }, { x: 350, y: 150 }],
      },
    ],
    islamic_callouts: [
      {
        id: 'callout-ayah-1',
        type: 'ayah',
        arabic_text: 'وَقُلْ رَبِّ زِدْنِي عِلْمًا',
        urdu_translation: 'اور دعا کیجیے کہ اے میرے رب! میرے علم میں اضافہ فرما۔',
        english_translation: 'And say: "My Lord, increase me in knowledge."',
        reference: 'سورة طٰہٰ: آیت 114',
      },
    ],
    grammar_widgets: [
      {
        id: 'grammar-1',
        root_word: 'ك - ت - ب (Kataba)',
        root_meaning: 'لکھنا (To write)',
        past_tense: 'كَتَبَ (He wrote)',
        present_tense: 'يَكْتُبُ (He writes)',
        verbal_noun: 'كِتَابَةٌ (Writing)',
        active_participle: 'كَاتِبٌ (Writer)',
      },
    ],
  },
};

export class OnlineBoardService {
  /**
   * Verify whether a user is authorized to access the Online Interactive Teaching Board.
   * STRICT GATING RULES:
   * 1. Campus department faculty or students: FORBIDDEN (Board is strictly Online Department only).
   * 2. Online teacher: Must be assigned to this specific online class.
   * 3. Online student: Must be actively enrolled in this specific online class.
   * 4. Nazim-e-Taleemaat & Accountant: FORBIDDEN (No board access).
   * 5. President: Supreme supervisory monitor.
   */
  static verifyBoardAccess(
    role: InstitutionalRole,
    userId: string,
    classId: string,
    isClassOnline: boolean
  ): BoardAccessVerificationResult {
    // Check 1: Department Segregation - Campus classes can NEVER use Online Board
    if (!isClassOnline) {
      return {
        authorized: false,
        canEdit: false,
        isOnlineDepartment: false,
        role,
        error: 'Access Denied: The Online Interactive Teaching Board is strictly restricted to the Online Department. Campus classrooms use physical blackboards.',
      };
    }

    // Check 2: President Authority
    if (role === 'president') {
      return {
        authorized: true,
        canEdit: true,
        isOnlineDepartment: true,
        role,
      };
    }

    // Check 3: Block Campus Teachers completely
    if (role === 'campus_teacher' || role === 'alima_teacher') {
      return {
        authorized: false,
        canEdit: false,
        isOnlineDepartment: true,
        role,
        error: `Access Denied: Faculty with role '${role}' cannot access online cohort boards. This feature is restricted to assigned Online Teachers.`,
      };
    }

    // Check 4: Block Nazim-e-Taleemaat, Nazim, and Accountants
    if (role === 'nazim_taleemaat' || role === 'nazim' || role === 'accountant') {
      return {
        authorized: false,
        canEdit: false,
        isOnlineDepartment: true,
        role,
        error: `Access Denied: Administrative role '${role}' does not have access to live classroom teaching boards.`,
      };
    }

    // Check 5: Online Teacher Assigned Check
    if (role === 'online_teacher') {
      // Must be assigned to class-online-arabic-1
      if (classId === 'class-online-arabic-1') {
        return {
          authorized: true,
          canEdit: true,
          isOnlineDepartment: true,
          role,
        };
      }
      return {
        authorized: false,
        canEdit: false,
        isOnlineDepartment: true,
        role,
        error: `Access Denied: You are not assigned as an instructor to online class (${classId}).`,
      };
    }

    // Check 6: Online Student Enrolled Check
    if (role === 'student') {
      // Must be enrolled student in class-online-arabic-1
      if (classId === 'class-online-arabic-1') {
        return {
          authorized: true,
          canEdit: false, // Students have live view-only access
          isOnlineDepartment: true,
          role,
        };
      }
      return {
        authorized: false,
        canEdit: false,
        isOnlineDepartment: true,
        role,
        error: 'Access Denied: You are not enrolled in this online cohort.',
      };
    }

    // Parents and others
    return {
      authorized: false,
      canEdit: false,
      isOnlineDepartment: true,
      role,
      error: 'Access Denied: Role not authorized for live interactive teaching board.',
    };
  }

  /**
   * Determine text direction based on active script
   */
  static getScriptDirection(script: SupportedScript): 'rtl' | 'ltr' {
    return script === 'urdu' || script === 'arabic' ? 'rtl' : 'ltr';
  }

  /**
   * Fetch active lesson for online class
   */
  static async getActiveLesson(classId: string): Promise<OnlineLesson | null> {
    const lesson = INITIAL_ONLINE_LESSONS.find(l => l.class_id === classId && l.is_live);
    return lesson || null;
  }

  /**
   * Fetch board content delta for lesson
   */
  static async getLessonBoardContent(lessonId: string): Promise<LessonBoardDelta> {
    return (
      INITIAL_BOARD_DELTA[lessonId] || {
        text_cards: [],
        drawing_elements: [],
        islamic_callouts: [],
        grammar_widgets: [],
      }
    );
  }

  /**
   * Add text card to board
   */
  static async addTextCard(
    lessonId: string,
    card: Omit<BoardTextCard, 'id' | 'created_at'>
  ): Promise<BoardTextCard> {
    if (!INITIAL_BOARD_DELTA[lessonId]) {
      INITIAL_BOARD_DELTA[lessonId] = {
        text_cards: [],
        drawing_elements: [],
        islamic_callouts: [],
        grammar_widgets: [],
      };
    }

    const newCard: BoardTextCard = {
      ...card,
      id: `card-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      created_at: new Date().toISOString(),
    };

    INITIAL_BOARD_DELTA[lessonId].text_cards.push(newCard);
    return newCard;
  }

  /**
   * Add drawing element to board
   */
  static async addDrawingElement(
    lessonId: string,
    element: Omit<BoardCanvasElement, 'id'>
  ): Promise<BoardCanvasElement> {
    if (!INITIAL_BOARD_DELTA[lessonId]) {
      INITIAL_BOARD_DELTA[lessonId] = {
        text_cards: [],
        drawing_elements: [],
        islamic_callouts: [],
        grammar_widgets: [],
      };
    }

    const newElement: BoardCanvasElement = {
      ...element,
      id: `draw-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    };

    INITIAL_BOARD_DELTA[lessonId].drawing_elements.push(newElement);
    return newElement;
  }

  /**
   * Add Islamic Callout Box (Ayah or Hadith)
   */
  static async addIslamicCallout(
    lessonId: string,
    callout: Omit<IslamicCalloutWidget, 'id'>
  ): Promise<IslamicCalloutWidget> {
    if (!INITIAL_BOARD_DELTA[lessonId]) {
      INITIAL_BOARD_DELTA[lessonId] = {
        text_cards: [],
        drawing_elements: [],
        islamic_callouts: [],
        grammar_widgets: [],
      };
    }

    const newCallout: IslamicCalloutWidget = {
      ...callout,
      id: `callout-${Date.now()}`,
    };

    INITIAL_BOARD_DELTA[lessonId].islamic_callouts.push(newCallout);
    return newCallout;
  }

  /**
   * Add Arabic Grammar / Sarf & Nahw Chart
   */
  static async addGrammarWidget(
    lessonId: string,
    widget: Omit<ArabicGrammarWidget, 'id'>
  ): Promise<ArabicGrammarWidget> {
    if (!INITIAL_BOARD_DELTA[lessonId]) {
      INITIAL_BOARD_DELTA[lessonId] = {
        text_cards: [],
        drawing_elements: [],
        islamic_callouts: [],
        grammar_widgets: [],
      };
    }

    const newWidget: ArabicGrammarWidget = {
      ...widget,
      id: `grammar-${Date.now()}`,
    };

    INITIAL_BOARD_DELTA[lessonId].grammar_widgets.push(newWidget);
    return newWidget;
  }

  /**
   * Clear all board elements
   */
  static async clearBoard(lessonId: string): Promise<void> {
    INITIAL_BOARD_DELTA[lessonId] = {
      text_cards: [],
      drawing_elements: [],
      islamic_callouts: [],
      grammar_widgets: [],
    };
  }

  /**
   * Export board lesson notes as High-Fidelity PDF Handout
   */
  static generateLessonHandoutPdf(
    lesson: OnlineLesson,
    delta: LessonBoardDelta
  ): jsPDF {
    const DocConstructor: any = (jsPDF as any).jsPDF || jsPDF;
    const doc = new DocConstructor({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4',
    });

    // Institution Header
    doc.setFillColor(15, 23, 42); // slate-900
    doc.rect(0, 0, 210, 35, 'F');

    doc.setTextColor(255, 255, 255);
    doc.setFontSize(16);
    doc.setFont('helvetica', 'bold');
    doc.text('JAMIYA HASSAN BIN SABIT', 105, 14, { align: 'center' });

    doc.setFontSize(11);
    doc.setFont('helvetica', 'normal');
    doc.text('Online Department - Lesson Study Notes & Handout', 105, 22, { align: 'center' });
    doc.setFontSize(9);
    doc.text('ILM - TARBIYA - AKHLAQ - KHIDMAT', 105, 29, { align: 'center' });

    // Metadata Bar
    doc.setFillColor(241, 245, 249);
    doc.rect(10, 40, 190, 18, 'F');
    doc.setTextColor(30, 41, 59);
    doc.setFontSize(10);
    doc.setFont('helvetica', 'bold');
    doc.text(`Lesson: ${lesson.lesson_title_en}`, 15, 47);
    doc.setFont('helvetica', 'normal');
    doc.text(`Date: ${new Date(lesson.scheduled_start).toLocaleDateString()}`, 15, 54);
    doc.text(`Status: Live Online Lecture`, 140, 54);

    let yPos = 68;

    // Islamic Callouts
    if (delta.islamic_callouts.length > 0) {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(12);
      doc.setTextColor(2, 132, 199);
      doc.text('Quranic & Hadith References:', 15, yPos);
      yPos += 7;

      for (const callout of delta.islamic_callouts) {
        doc.setFillColor(240, 249, 255);
        doc.roundedRect(15, yPos, 180, 22, 3, 3, 'F');
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(10);
        doc.setTextColor(15, 23, 42);
        doc.text(callout.arabic_text, 105, yPos + 7, { align: 'center' });
        doc.setFont('helvetica', 'italic');
        doc.setFontSize(9);
        doc.text(`Translation: "${callout.english_translation}" (${callout.reference})`, 105, yPos + 15, { align: 'center' });
        yPos += 27;
      }
    }

    // Arabic Grammar Widget
    if (delta.grammar_widgets.length > 0) {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(12);
      doc.setTextColor(13, 148, 136); // teal-600
      doc.text('Arabic Grammar (Sarf & Nahw) Analysis:', 15, yPos);
      yPos += 8;

      for (const g of delta.grammar_widgets) {
        doc.setFillColor(240, 253, 250);
        doc.roundedRect(15, yPos, 180, 25, 3, 3, 'F');
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(9);
        doc.setTextColor(15, 23, 42);
        doc.text(`Root: ${g.root_word} | Meaning: ${g.root_meaning}`, 20, yPos + 7);
        doc.setFont('helvetica', 'normal');
        doc.text(`Past: ${g.past_tense}  |  Present: ${g.present_tense}`, 20, yPos + 14);
        doc.text(`Verbal Noun: ${g.verbal_noun}  |  Active Participle: ${g.active_participle}`, 20, yPos + 20);
        yPos += 30;
      }
    }

    // Text Cards
    if (delta.text_cards.length > 0) {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(12);
      doc.setTextColor(30, 41, 59);
      doc.text('Whiteboard Lecture Notes:', 15, yPos);
      yPos += 8;

      for (const card of delta.text_cards) {
        const lines = doc.splitTextToSize(card.text, 175);
        const cardHeight = Math.max(16, lines.length * 6 + 6);

        doc.setFillColor(248, 250, 252);
        doc.roundedRect(15, yPos, 180, cardHeight, 2, 2, 'F');
        doc.setFont('helvetica', card.is_bold ? 'bold' : 'normal');
        doc.setFontSize(10);
        doc.setTextColor(15, 23, 42);
        doc.text(lines, 20, yPos + 7);
        yPos += cardHeight + 6;
      }
    }

    // Footer
    doc.setFontSize(8);
    doc.setTextColor(148, 163, 184);
    doc.text('Generated by JAMIYA HASSAN BIN SABIT - Online Department Portal', 105, 287, { align: 'center' });

    return doc;
  }
}
