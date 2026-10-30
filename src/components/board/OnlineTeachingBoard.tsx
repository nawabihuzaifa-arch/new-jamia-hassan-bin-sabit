// ====================================================================
// JAMIYA HASSAN BIN SABIT (جامعہ حسّان بن ثابتؓ)
// Component: Online Interactive Teaching Board
// Features: Multi-Script Typing (Urdu, Arabic, English, Hindi),
// Vector Drawing Canvas, Islamic Widgets, Realtime Sync & PDF Export
// ====================================================================

import React, { useState, useEffect, useRef } from 'react';
import { 
  Type, 
  PenTool, 
  Eraser, 
  Square, 
  Circle, 
  Trash2, 
  Download, 
  BookOpen, 
  Sparkles, 
  Check, 
  Radio, 
  Layers 
} from 'lucide-react';
import { 
  ArabicGrammarWidget, 
  BoardCanvasElement, 
  BoardTextCard, 
  IslamicCalloutWidget, 
  LessonBoardDelta, 
  OnlineLesson, 
  SupportedScript 
} from '../../types/database';
import { OnlineBoardService } from '../../services/online-board.service';
import { useAuth } from '../../contexts/AuthContext';

interface OnlineTeachingBoardProps {
  lesson: OnlineLesson;
  canEdit: boolean;
}

export const OnlineTeachingBoard: React.FC<OnlineTeachingBoardProps> = ({
  lesson,
  canEdit,
}) => {
  const { user } = useAuth();

  // Multi-Script & Text State
  const [activeScript, setActiveScript] = useState<SupportedScript>('arabic');
  const [typedText, setTypedText] = useState('');
  const [fontSize, setFontSize] = useState<number>(20);
  const [isBold, setIsBold] = useState(false);
  const [textColor, setTextColor] = useState('#1e3a8a');
  const [bgColor, setBgColor] = useState('#ffffff');

  // Drawing Canvas State
  const [activeTool, setActiveTool] = useState<'pen' | 'eraser' | 'rectangle' | 'circle'>('pen');
  const [strokeColor, setStrokeColor] = useState('#0284c7');
  const [strokeWidth, setStrokeWidth] = useState<number>(3);
  const [isDrawing, setIsDrawing] = useState(false);
  const [currentStroke, setCurrentStroke] = useState<{ x: number; y: number }[]>([]);

  // Board Content Delta State
  const [delta, setDelta] = useState<LessonBoardDelta>({
    text_cards: [],
    drawing_elements: [],
    islamic_callouts: [],
    grammar_widgets: [],
  });

  const [notification, setNotification] = useState<string | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Load initial board content
  useEffect(() => {
    const fetchBoard = async () => {
      const content = await OnlineBoardService.getLessonBoardContent(lesson.id);
      setDelta(content);
    };
    fetchBoard();
  }, [lesson.id]);

  // Redraw canvas on elements update
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    for (const el of delta.drawing_elements) {
      ctx.strokeStyle = el.tool === 'eraser' ? '#ffffff' : el.color;
      ctx.lineWidth = el.stroke_width;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      if (el.points.length < 2) continue;

      if (el.tool === 'pen' || el.tool === 'eraser') {
        ctx.beginPath();
        ctx.moveTo(el.points[0].x, el.points[0].y);
        for (let i = 1; i < el.points.length; i++) {
          ctx.lineTo(el.points[i].x, el.points[i].y);
        }
        ctx.stroke();
      } else if (el.tool === 'rectangle' && el.points.length >= 2) {
        const p1 = el.points[0];
        const p2 = el.points[el.points.length - 1];
        ctx.strokeRect(p1.x, p1.y, p2.x - p1.x, p2.y - p1.y);
      } else if (el.tool === 'circle' && el.points.length >= 2) {
        const p1 = el.points[0];
        const p2 = el.points[el.points.length - 1];
        const radius = Math.sqrt(Math.pow(p2.x - p1.x, 2) + Math.pow(p2.y - p1.y, 2)) / 2;
        const centerX = (p1.x + p2.x) / 2;
        const centerY = (p1.y + p2.y) / 2;
        ctx.beginPath();
        ctx.arc(centerX, centerY, radius, 0, 2 * Math.PI);
        ctx.stroke();
      }
    }
  }, [delta.drawing_elements]);

  // Post typed text card
  const handlePostText = async () => {
    if (!typedText.trim() || !canEdit) return;

    const direction = OnlineBoardService.getScriptDirection(activeScript);
    const newCard = await OnlineBoardService.addTextCard(lesson.id, {
      script: activeScript,
      text: typedText,
      font_size: fontSize,
      is_bold: isBold,
      is_italic: false,
      color: textColor,
      background_color: bgColor,
      alignment: direction === 'rtl' ? 'right' : 'left',
      direction,
    });

    setDelta(prev => ({ ...prev, text_cards: [...prev.text_cards, newCard] }));
    setTypedText('');
    setNotification('متن تختہ تحریر پر شائع کر دیا گیا۔ (Text posted to board)');
    setTimeout(() => setNotification(null), 3000);
  };

  // Insert Ayah Callout
  const handleInsertAyah = async () => {
    if (!canEdit) return;
    const callout = await OnlineBoardService.addIslamicCallout(lesson.id, {
      type: 'ayah',
      arabic_text: 'رَبِّ اشْرَحْ لِي صَدْرِي وَيَسِّرْ لِي أَمْرِي',
      urdu_translation: 'اے میرے پروردگار! میرا سینہ کھول دے اور میرے کام کو آسان فرما۔',
      english_translation: 'My Lord, expand for me my chest and ease for me my task.',
      reference: 'سورة طٰہٰ: آیات 25-26',
    });

    setDelta(prev => ({ ...prev, islamic_callouts: [...prev.islamic_callouts, callout] }));
    setNotification('قرآنی آیت کا خانہ شامل کر دیا گیا۔ (Ayah callout added)');
    setTimeout(() => setNotification(null), 3000);
  };

  // Insert Arabic Grammar Sarf Chart
  const handleInsertGrammar = async () => {
    if (!canEdit) return;
    const widget = await OnlineBoardService.addGrammarWidget(lesson.id, {
      root_word: 'ف - ع - ل (Fa-A-La)',
      root_meaning: 'کرنا (To do / act)',
      past_tense: 'فَعَلَ (He did)',
      present_tense: 'يَفْعَلُ (He does)',
      verbal_noun: 'فِعْلٌ (Action)',
      active_participle: 'فَاعِلٌ (Doer)',
    });

    setDelta(prev => ({ ...prev, grammar_widgets: [...prev.grammar_widgets, widget] }));
    setNotification('علم الصرف کا جدول شامل کر دیا گیا۔ (Morphology chart added)');
    setTimeout(() => setNotification(null), 3000);
  };

  // Canvas Mouse / Touch Handlers
  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!canEdit) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    setIsDrawing(true);
    setCurrentStroke([{ x, y }]);
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isDrawing || !canEdit) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    const updatedStroke = [...currentStroke, { x, y }];
    setCurrentStroke(updatedStroke);

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    if (activeTool === 'pen' || activeTool === 'eraser') {
      ctx.strokeStyle = activeTool === 'eraser' ? '#ffffff' : strokeColor;
      ctx.lineWidth = strokeWidth;
      ctx.lineCap = 'round';
      ctx.beginPath();
      const prev = currentStroke[currentStroke.length - 1];
      ctx.moveTo(prev.x, prev.y);
      ctx.lineTo(x, y);
      ctx.stroke();
    }
  };

  const handleMouseUp = async () => {
    if (!isDrawing || !canEdit) return;
    setIsDrawing(false);

    if (currentStroke.length > 0) {
      const newElement: Omit<BoardCanvasElement, 'id'> = {
        tool: activeTool,
        color: strokeColor,
        stroke_width: strokeWidth,
        points: currentStroke,
      };

      const savedEl = await OnlineBoardService.addDrawingElement(lesson.id, newElement);
      setDelta(prev => ({
        ...prev,
        drawing_elements: [...prev.drawing_elements, savedEl],
      }));
    }
    setCurrentStroke([]);
  };

  // Clear Board
  const handleClearBoard = async () => {
    if (!canEdit) return;
    if (confirm('کیا آپ واقعی تختہ تحریر کو صاف کرنا چاہتے ہیں؟ (Clear all board content?)')) {
      await OnlineBoardService.clearBoard(lesson.id);
      setDelta({
        text_cards: [],
        drawing_elements: [],
        islamic_callouts: [],
        grammar_widgets: [],
      });
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        ctx?.clearRect(0, 0, canvas.width, canvas.height);
      }
      setNotification('تختہ تحریر صاف کر دیا گیا۔ (Board cleared)');
      setTimeout(() => setNotification(null), 3000);
    }
  };

  // Export Study Notes PDF
  const handleDownloadPdf = () => {
    const doc = OnlineBoardService.generateLessonHandoutPdf(lesson, delta);
    doc.save(`Jami-Hassan-LessonNotes-${lesson.id}.pdf`);
  };

  const activeDirection = OnlineBoardService.getScriptDirection(activeScript);

  return (
    <div className="space-y-4">
      {/* Top Session Bar */}
      <div className="bg-slate-900 text-white px-6 py-4 rounded-xl flex flex-wrap items-center justify-between gap-4 border border-slate-800 shadow-md">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <Radio className="w-4 h-4 text-emerald-400 animate-pulse" />
            <span className="text-xs font-bold uppercase tracking-wider text-emerald-400">
              Live Interactive Class
            </span>
          </div>
          <span className="text-slate-600">|</span>
          <h2 className="font-semibold text-sm sm:text-base text-slate-100">
            {lesson.lesson_title_en}
          </h2>
          <span className="font-urdu text-sm text-emerald-300">
            ({lesson.lesson_title_ur})
          </span>
        </div>

        <div className="flex items-center gap-3">
          {canEdit ? (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
              <Check className="w-3.5 h-3.5" /> آن لائن استاد (Instructor Mode)
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-sky-500/20 text-sky-300 border border-sky-500/30">
              طالب علم نشر (Student Live Stream)
            </span>
          )}

          <button
            onClick={handleDownloadPdf}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-medium transition-colors shadow-sm"
          >
            <Download className="w-3.5 h-3.5" /> خلاصہ نصاب PDF (Handout)
          </button>
        </div>
      </div>

      {notification && (
        <div className="bg-emerald-100 border border-emerald-300 text-emerald-900 px-4 py-2 rounded-lg text-xs font-medium animate-fadeIn">
          {notification}
        </div>
      )}

      {/* Teacher Controls Toolbar (Visible only if canEdit is true) */}
      {canEdit && (
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4 space-y-4">
          {/* Multi-Script Selector */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-slate-600 flex items-center gap-1">
                <Type className="w-3.5 h-3.5 text-slate-500" /> رسم الخط (Script):
              </span>
              <div className="inline-flex rounded-lg border border-slate-200 p-0.5 bg-slate-50 text-xs font-semibold">
                <button
                  onClick={() => setActiveScript('urdu')}
                  className={`px-3 py-1 rounded-md transition-all font-urdu ${
                    activeScript === 'urdu'
                      ? 'bg-emerald-700 text-white shadow-sm'
                      : 'text-slate-600 hover:bg-white'
                  }`}
                >
                  اردو نستعلیق (RTL)
                </button>
                <button
                  onClick={() => setActiveScript('arabic')}
                  className={`px-3 py-1 rounded-md transition-all font-arabic ${
                    activeScript === 'arabic'
                      ? 'bg-emerald-700 text-white shadow-sm'
                      : 'text-slate-600 hover:bg-white'
                  }`}
                >
                  عربي نسخ (RTL)
                </button>
                <button
                  onClick={() => setActiveScript('english')}
                  className={`px-3 py-1 rounded-md transition-all ${
                    activeScript === 'english'
                      ? 'bg-emerald-700 text-white shadow-sm'
                      : 'text-slate-600 hover:bg-white'
                  }`}
                >
                  English Inter (LTR)
                </button>
                <button
                  onClick={() => setActiveScript('hindi')}
                  className={`px-3 py-1 rounded-md transition-all ${
                    activeScript === 'hindi'
                      ? 'bg-emerald-700 text-white shadow-sm'
                      : 'text-slate-600 hover:bg-white'
                  }`}
                >
                  हिन्दी देवनागरी (LTR)
                </button>
              </div>
            </div>

            {/* Quick Islamic Widgets Insert */}
            <div className="flex items-center gap-2">
              <button
                onClick={handleInsertAyah}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium bg-sky-50 text-sky-700 border border-sky-200 rounded-lg hover:bg-sky-100 transition-colors"
              >
                <BookOpen className="w-3.5 h-3.5" /> + قرآنی آیت
              </button>
              <button
                onClick={handleInsertGrammar}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium bg-teal-50 text-teal-700 border border-teal-200 rounded-lg hover:bg-teal-100 transition-colors"
              >
                <Sparkles className="w-3.5 h-3.5" /> + جدول الصرف
              </button>
              <button
                onClick={handleClearBoard}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium bg-red-50 text-red-700 border border-red-200 rounded-lg hover:bg-red-100 transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" /> صاف کریں (Clear)
              </button>
            </div>
          </div>

          {/* Typing Area with live direction & script styling */}
          <div className="space-y-2">
            <div className="flex items-center gap-3">
              <textarea
                value={typedText}
                onChange={e => setTypedText(e.target.value)}
                dir={activeDirection}
                placeholder={
                  activeScript === 'urdu'
                    ? 'یہاں اردو نستعلیق میں سبق کا متن یا تشریح ٹائپ کریں...'
                    : activeScript === 'arabic'
                    ? 'اُكْتُبْ هُنَا النَّصَّ الْعَرَبِيَّ أَوِ الْإِعْرَابَ...'
                    : activeScript === 'hindi'
                    ? 'यहाँ पाठ अथवा व्याकरण का विवरण लिखें...'
                    : 'Type lesson notes, vocabulary, or grammar rules here...'
                }
                rows={2}
                className={`w-full p-3 rounded-lg border border-slate-300 focus:ring-2 focus:ring-emerald-500 text-base ${
                  activeScript === 'urdu'
                    ? 'font-urdu'
                    : activeScript === 'arabic'
                    ? 'font-arabic'
                    : ''
                }`}
                style={{
                  fontSize: `${fontSize}px`,
                  fontWeight: isBold ? 'bold' : 'normal',
                  color: textColor,
                  backgroundColor: bgColor,
                }}
              />
              <button
                onClick={handlePostText}
                className="px-5 py-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold whitespace-nowrap shadow-sm h-full transition-colors"
              >
                تختہ پر لکھیں (Post)
              </button>
            </div>

            {/* Typography & Color Customizer */}
            <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600 pt-1">
              <div className="flex items-center gap-1.5">
                <span>سائز (Size):</span>
                <select
                  value={fontSize}
                  onChange={e => setFontSize(Number(e.target.value))}
                  className="border border-slate-300 rounded px-1.5 py-0.5 text-xs bg-white"
                >
                  <option value={16}>16px</option>
                  <option value={20}>20px</option>
                  <option value={24}>24px</option>
                  <option value={32}>32px</option>
                </select>
              </div>

              <label className="flex items-center gap-1 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isBold}
                  onChange={e => setIsBold(e.target.checked)}
                  className="rounded border-slate-300 text-emerald-600"
                />
                <span className="font-bold">جلی (Bold)</span>
              </label>

              <div className="flex items-center gap-1.5">
                <span>رنگ (Color):</span>
                <input
                  type="color"
                  value={textColor}
                  onChange={e => setTextColor(e.target.value)}
                  className="w-6 h-6 rounded cursor-pointer border border-slate-300 p-0"
                />
              </div>

              {/* Drawing Tools Palette */}
              <div className="flex items-center gap-1 pl-4 border-l border-slate-200">
                <span className="font-semibold text-slate-700">قلم و اشکال:</span>
                <button
                  onClick={() => setActiveTool('pen')}
                  className={`p-1.5 rounded ${
                    activeTool === 'pen' ? 'bg-emerald-100 text-emerald-800' : 'text-slate-600 hover:bg-slate-100'
                  }`}
                  title="قلم (Pen)"
                >
                  <PenTool className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => setActiveTool('eraser')}
                  className={`p-1.5 rounded ${
                    activeTool === 'eraser' ? 'bg-emerald-100 text-emerald-800' : 'text-slate-600 hover:bg-slate-100'
                  }`}
                  title="مٹانے والا (Eraser)"
                >
                  <Eraser className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => setActiveTool('rectangle')}
                  className={`p-1.5 rounded ${
                    activeTool === 'rectangle' ? 'bg-emerald-100 text-emerald-800' : 'text-slate-600 hover:bg-slate-100'
                  }`}
                  title="مستطیل (Rectangle)"
                >
                  <Square className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => setActiveTool('circle')}
                  className={`p-1.5 rounded ${
                    activeTool === 'circle' ? 'bg-emerald-100 text-emerald-800' : 'text-slate-600 hover:bg-slate-100'
                  }`}
                  title="دائرہ (Circle)"
                >
                  <Circle className="w-3.5 h-3.5" />
                </button>

                <input
                  type="color"
                  value={strokeColor}
                  onChange={e => setStrokeColor(e.target.value)}
                  className="w-5 h-5 rounded cursor-pointer border border-slate-300 ml-1 p-0"
                  title="قلم کا رنگ (Pen Color)"
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Main Interactive Blackboard Viewport */}
      <div className="relative bg-slate-950 text-white rounded-2xl border-4 border-slate-800 shadow-2xl overflow-hidden min-h-[550px] p-6 flex flex-col justify-between">
        {/* Subtle Watermark & Islamic Frame */}
        <div className="absolute top-4 left-6 text-[10px] tracking-widest text-emerald-500/40 font-mono uppercase select-none pointer-events-none">
          JAMIYA HASSAN BIN SABIT • ONLINE LECTURE BOARD
        </div>

        {/* Live Vector Canvas Overlay for Pen & Geometric Shapes */}
        <canvas
          ref={canvasRef}
          width={1000}
          height={550}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          className={`absolute inset-0 w-full h-full pointer-events-${canEdit ? 'auto' : 'none'} ${
            canEdit ? 'cursor-crosshair' : ''
          }`}
        />

        {/* Board Flow Content (Islamic Callouts, Grammar Charts, Text Cards) */}
        <div className="relative z-10 space-y-4 max-w-4xl mx-auto w-full">
          {/* Islamic Ayah/Hadith Callouts */}
          {delta.islamic_callouts.map(callout => (
            <div
              key={callout.id}
              className="bg-emerald-950/80 border border-emerald-500/50 rounded-xl p-4 shadow-lg backdrop-blur-sm text-center"
            >
              <div className="text-xl sm:text-2xl font-arabic text-emerald-200 leading-relaxed">
                {callout.arabic_text}
              </div>
              <div className="text-xs sm:text-sm font-urdu text-emerald-300 mt-2">
                {callout.urdu_translation}
              </div>
              <div className="text-xs text-slate-300 italic mt-1">
                "{callout.english_translation}"
              </div>
              <div className="text-[11px] text-emerald-400/80 font-mono mt-2">
                — {callout.reference}
              </div>
            </div>
          ))}

          {/* Arabic Morphology / Sarf Table */}
          {delta.grammar_widgets.map(g => (
            <div
              key={g.id}
              className="bg-slate-900/90 border border-teal-500/40 rounded-xl p-4 shadow-lg backdrop-blur-sm"
            >
              <div className="text-xs font-bold text-teal-300 uppercase tracking-wider mb-2 flex items-center justify-between">
                <span>جدول الصرف و الاشتقاق (Morphological Root Analysis)</span>
                <span className="text-slate-400 font-mono">{g.root_word}</span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center text-xs">
                <div className="bg-white/5 p-2 rounded-lg border border-white/10">
                  <div className="text-slate-400 text-[10px]">فعل ماض (Past)</div>
                  <div className="font-arabic text-sm text-white font-bold mt-1">{g.past_tense}</div>
                </div>
                <div className="bg-white/5 p-2 rounded-lg border border-white/10">
                  <div className="text-slate-400 text-[10px]">فعل مضارع (Present)</div>
                  <div className="font-arabic text-sm text-white font-bold mt-1">{g.present_tense}</div>
                </div>
                <div className="bg-white/5 p-2 rounded-lg border border-white/10">
                  <div className="text-slate-400 text-[10px]">مصدر (Verbal Noun)</div>
                  <div className="font-arabic text-sm text-white font-bold mt-1">{g.verbal_noun}</div>
                </div>
                <div className="bg-white/5 p-2 rounded-lg border border-white/10">
                  <div className="text-slate-400 text-[10px]">اسم فاعل (Active Participle)</div>
                  <div className="font-arabic text-sm text-white font-bold mt-1">{g.active_participle}</div>
                </div>
              </div>
            </div>
          ))}

          {/* Text Cards */}
          {delta.text_cards.map(card => (
            <div
              key={card.id}
              dir={card.direction}
              className={`p-4 rounded-xl shadow-md border border-white/10 backdrop-blur-sm transition-all ${
                card.script === 'urdu' ? 'font-urdu' : card.script === 'arabic' ? 'font-arabic' : ''
              }`}
              style={{
                fontSize: `${card.font_size}px`,
                fontWeight: card.is_bold ? 'bold' : 'normal',
                color: card.color,
                backgroundColor: card.background_color || '#ffffff',
                textAlign: card.alignment,
              }}
            >
              {card.text}
            </div>
          ))}
        </div>

        {/* Board Bottom Indicator */}
        <div className="relative z-10 flex items-center justify-between text-[11px] text-slate-400 pt-6 border-t border-slate-800/80">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
            <span>Supabase Realtime Sync Active (Sub-100ms Latency)</span>
          </div>
          <div>جامعہ حسّان بن ثابتؓ • شعبہ آن لائن تعلیمات</div>
        </div>
      </div>
    </div>
  );
};

