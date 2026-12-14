import React, { useRef, useState, useEffect, useCallback } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { useAuth } from '../../context/AuthContext';
import { supabaseDataService } from '../../services/supabaseDataService';
import { getKolkataCurrentDate } from '../../utils/adScheduleUtils';
import { 
  BoardDrawElement, 
  BoardToolType, 
  BoardBackgroundType, 
  DigitalBoardState 
} from '../../types';
import { 
  Pen, 
  Eraser, 
  Square, 
  Circle, 
  Minus, 
  ArrowRight, 
  Type, 
  Undo, 
  Redo, 
  Trash2, 
  Maximize2, 
  Minimize2, 
  Download, 
  FileText, 
  Check, 
  Radio, 
  Wifi, 
  Sparkles, 
  Lock, 
  Eye, 
  Grid, 
  Layers, 
  Palette,
  Share2
} from 'lucide-react';

interface DigitalWritingBoardProps {
  classId: string;
  classNameTitle?: string;
  classNameTitleUr?: string;
  isReadOnly?: boolean; // If student or guest
  teacherName?: string;
}

const COLOR_PALETTE = [
  { id: '#ffffff', name: 'White', name_hi: 'सफ़ेद', name_ur: 'سفید' },
  { id: '#fef08a', name: 'Gold / Yellow', name_hi: 'सुनहरा / पीला', name_ur: 'سنہری / زرد' },
  { id: '#86efac', name: 'Light Green', name_hi: 'हल्का हरा', name_ur: 'سبز' },
  { id: '#7dd3fc', name: 'Sky Cyan', name_hi: 'आसमानी', name_ur: 'آسمانی' },
  { id: '#fca5a5', name: 'Coral Pink', name_hi: 'गुलाबी', name_ur: 'گلابی' },
  { id: '#0f172a', name: 'Slate Dark', name_hi: 'गहरा स्लेट', name_ur: 'سیاہ' }
];

const STROKE_WIDTHS = [
  { width: 2, label: 'Fine (2px)', label_hi: 'बारीक (2px)', label_ur: 'باریک' },
  { width: 4, label: 'Medium (4px)', label_hi: 'मध्यम (4px)', label_ur: 'درمیانہ' },
  { width: 8, label: 'Thick (8px)', label_hi: 'मोटा (8px)', label_ur: 'موٹا' },
  { width: 14, label: 'Calligraphy (14px)', label_hi: 'सुलेख (14px)', label_ur: 'خطاطی / چاک' }
];

const BACKGROUND_OPTIONS: { id: BoardBackgroundType; label: string; label_hi: string; label_ur: string; css: string }[] = [
  { 
    id: 'green_chalkboard', 
    label: 'Islamic Green Board', 
    label_hi: 'इस्लामी हरा बोर्ड',
    label_ur: 'سبز تختی (اسلامی بورڈ)', 
    css: 'bg-emerald-950 border-emerald-900' 
  },
  { 
    id: 'slate', 
    label: 'Dark Slate Board', 
    label_hi: 'डार्क स्लेट बोर्ड',
    label_ur: 'سیاہ بلیک بورڈ', 
    css: 'bg-slate-950 border-slate-900' 
  },
  { 
    id: 'whiteboard', 
    label: 'Whiteboard', 
    label_hi: 'व्हाइटबोर्ड',
    label_ur: 'سفید وائٹ بورڈ', 
    css: 'bg-slate-50 border-slate-300' 
  },
  { 
    id: 'lined_paper', 
    label: 'Lined / Arabic Grid', 
    label_hi: 'रेखांकित / अरबी ग्रिड',
    label_ur: 'مسطر / خطاطی گرڈ', 
    css: 'bg-amber-50/70 border-amber-200' 
  }
];

const QUICK_STAMPS = [
  'بِسْمِ اللَّهِ الرَّحْمَنِ الرَّحِيمِ',
  'قَالَ النَّبِيُّ صَلَّى اللَّهُ عَلَيْهِ وَسَلَّمَ',
  'الْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِينَ',
  'قَالَ اللَّهُ تَعَالَىٰ فِي كِتَابِهِ الْمَجِيدِ'
];

export const DigitalWritingBoard: React.FC<DigitalWritingBoardProps> = ({
  classId,
  classNameTitle,
  classNameTitleUr,
  isReadOnly: explicitReadOnly,
  teacherName
}) => {
  const { language, direction, fontClass, pickText, formatNumber, formatText } = useLanguage();
  const { profile } = useAuth();
  
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  // Determine authorized role via backend/service verification (strictly checks teacher_id + Purdah):
  // Default to read-only until verifiedClassroomAccess confirms write permission.
  const [verifiedCanWrite, setVerifiedCanWrite] = useState(false);
  const [boardAccessError, setBoardAccessError] = useState<string | null>(null);

  const isReadOnly = explicitReadOnly !== undefined ? explicitReadOnly : !verifiedCanWrite;

  // Board State
  const [boardState, setBoardState] = useState<DigitalBoardState>({
    class_id: classId,
    version: 1,
    background: 'green_chalkboard',
    elements: [],
    last_updated_at: new Date().toISOString(),
    updated_by_user_id: '',
    updated_by_name: '',
    active_teacher_present: false
  });

  // Local drawing tool controls
  const [currentTool, setCurrentTool] = useState<BoardToolType>('pen');
  const [currentColor, setCurrentColor] = useState<string>('#fef08a');
  const [currentStrokeWidth, setCurrentStrokeWidth] = useState<number>(4);
  const [currentBackground, setCurrentBackground] = useState<BoardBackgroundType>('green_chalkboard');
  
  // Undo / Redo history stacks
  const [undoStack, setUndoStack] = useState<BoardDrawElement[][]>([]);
  const [redoStack, setRedoStack] = useState<BoardDrawElement[][]>([]);

  // Text insertion state
  const [textInputOpen, setTextInputOpen] = useState(false);
  const [textPosition, setTextPosition] = useState<{ x: number; y: number }>({ x: 100, y: 100 });
  const [textContent, setTextContent] = useState('');
  const [textFontSize, setTextFontSize] = useState(24);

  // Fullscreen state
  const [isFullscreen, setIsFullscreen] = useState(false);

  // Real-time synchronization indicators
  const [syncStatus, setSyncStatus] = useState<'connected' | 'syncing' | 'offline'>('connected');
  const [activeTeacherOnline, setActiveTeacherOnline] = useState(true);
  const [lastSyncTime, setLastSyncTime] = useState<string>('');
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const [showExportModal, setShowExportModal] = useState(false);
  const [exportNotice, setExportNotice] = useState<string | null>(null);

  // Active Drawing Trackers
  const isDrawing = useRef(false);
  const activeElement = useRef<BoardDrawElement | null>(null);

  // --------------------------------------------------------------------------
  // Synchronize board state with Supabase & Broadcast Channel
  // --------------------------------------------------------------------------
  useEffect(() => {
    let isCurrent = true;
    const actorPayload = {
      id: profile?.id || '',
      role: profile?.role || '',
      email: profile?.email,
      full_name: profile?.full_name || teacherName || '',
      is_active: profile?.is_active
    };

    async function initBoard() {
      setSyncStatus('syncing');
      setBoardAccessError(null);
      try {
        const access = await supabaseDataService.verifyClassroomAccess(classId, actorPayload);
        if (!isCurrent) return;
        setVerifiedCanWrite(Boolean(access.allowed && access.canWriteBoard));

        if (!access.canViewClassroom) {
          setVerifiedCanWrite(false);
          setBoardAccessError(
            access.error ||
              pickText(
                'Access Denied: Verified enrollment or assigned faculty authorization required.',
                'पहुंच अस्वीकृत: सत्यापित नामांकन या नियुक्त शिक्षक अनुमति आवश्यक है।',
                'رسائی مسترد: اس بورڈ کے لیے باضابطہ داخلہ یا تفویض کردہ استاذ کی تصدیق ضروری ہے۔'
              )
          );
          setSyncStatus('offline');
          return;
        }

        const initialState = await supabaseDataService.getBoardState(classId, actorPayload);
        if (isCurrent && initialState) {
          if (initialState.access_denied) {
            setBoardAccessError(initialState.error || 'Access Denied');
            setSyncStatus('offline');
            return;
          }
          setBoardState(initialState);
          setCurrentBackground(initialState.background || 'green_chalkboard');
          setSyncStatus('connected');
          const locale = language === 'ur' ? 'ur-IN' : language === 'hi' ? 'hi-IN' : 'en-IN';
          setLastSyncTime(new Date().toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
        }
      } catch (err) {
        if (isCurrent) {
          setVerifiedCanWrite(false);
          setSyncStatus('offline');
        }
      }
    }

    initBoard();

    // Subscribe to live broadcast updates (enforces verified classroom access internally)
    const unsubscribe = supabaseDataService.subscribeToBoard(
      classId,
      (remoteState) => {
        if (!isCurrent) return;
        setBoardState(remoteState);
        if (remoteState.background) {
          setCurrentBackground(remoteState.background);
        }
        setSyncStatus('connected');
        const locale = language === 'ur' ? 'ur-IN' : language === 'hi' ? 'hi-IN' : 'en-IN';
        setLastSyncTime(new Date().toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
      },
      (teacherPresent) => {
        if (isCurrent) setActiveTeacherOnline(teacherPresent);
      },
      undefined,
      actorPayload
    );

    return () => {
      isCurrent = false;
      unsubscribe();
    };
  }, [classId, language, profile?.id, profile?.role, profile?.email, profile?.full_name, profile?.is_active, teacherName]);

  // Redraw canvas whenever boardState or currentBackground changes
  const redrawCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Clear canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // If grid/lined paper, render guidelines
    if (currentBackground === 'lined_paper') {
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 1;
      const lineSpacing = 36;
      for (let y = lineSpacing; y < canvas.height; y += lineSpacing) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(canvas.width, y);
        ctx.stroke();
      }
    } else if (currentBackground === 'whiteboard') {
      // Subtle faint dots grid
      ctx.fillStyle = '#e2e8f0';
      const dotSpacing = 30;
      for (let x = 15; x < canvas.width; x += dotSpacing) {
        for (let y = 15; y < canvas.height; y += dotSpacing) {
          ctx.beginPath();
          ctx.arc(x, y, 1, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    // Render all saved elements
    for (const elem of boardState.elements) {
      renderSingleElement(ctx, elem, currentBackground);
    }
  }, [boardState.elements, currentBackground]);

  // Adjust canvas size to parent container on mount & resize
  useEffect(() => {
    function resizeCanvas() {
      const canvas = canvasRef.current;
      const container = containerRef.current;
      if (!canvas || !container) return;

      const rect = container.getBoundingClientRect();
      const width = Math.max(rect.width, 700);
      const height = isFullscreen ? window.innerHeight - 100 : Math.max(rect.height, 520);

      // Set internal dimensions
      canvas.width = width;
      canvas.height = height;

      redrawCanvas();
    }

    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);
    return () => window.removeEventListener('resize', resizeCanvas);
  }, [isFullscreen, redrawCanvas]);

  useEffect(() => {
    redrawCanvas();
  }, [redrawCanvas]);

  // Helper to render an element on canvas
  function renderSingleElement(ctx: CanvasRenderingContext2D, elem: BoardDrawElement, bg: BoardBackgroundType) {
    ctx.save();
    ctx.strokeStyle = (bg === 'whiteboard' && elem.color === '#ffffff') ? '#0f172a' : elem.color;
    ctx.fillStyle = (bg === 'whiteboard' && elem.color === '#ffffff') ? '#0f172a' : elem.color;
    ctx.lineWidth = elem.strokeWidth;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    switch (elem.tool) {
      case 'pen':
        if (elem.points && elem.points.length > 0) {
          ctx.beginPath();
          ctx.moveTo(elem.points[0].x, elem.points[0].y);
          for (let i = 1; i < elem.points.length; i++) {
            ctx.lineTo(elem.points[i].x, elem.points[i].y);
          }
          ctx.stroke();
        }
        break;

      case 'eraser':
        // Render eraser as background color stroke
        ctx.strokeStyle = bg === 'green_chalkboard' ? '#064e3b' : bg === 'slate' ? '#020617' : bg === 'whiteboard' ? '#f8fafc' : '#fefce8';
        ctx.lineWidth = elem.strokeWidth * 3;
        if (elem.points && elem.points.length > 0) {
          ctx.beginPath();
          ctx.moveTo(elem.points[0].x, elem.points[0].y);
          for (let i = 1; i < elem.points.length; i++) {
            ctx.lineTo(elem.points[i].x, elem.points[i].y);
          }
          ctx.stroke();
        }
        break;

      case 'line':
        if (elem.startX !== undefined && elem.startY !== undefined && elem.endX !== undefined && elem.endY !== undefined) {
          ctx.beginPath();
          ctx.moveTo(elem.startX, elem.startY);
          ctx.lineTo(elem.endX, elem.endY);
          ctx.stroke();
        }
        break;

      case 'arrow':
        if (elem.startX !== undefined && elem.startY !== undefined && elem.endX !== undefined && elem.endY !== undefined) {
          // Draw main shaft
          ctx.beginPath();
          ctx.moveTo(elem.startX, elem.startY);
          ctx.lineTo(elem.endX, elem.endY);
          ctx.stroke();

          // Arrowhead
          const headLength = Math.max(12, elem.strokeWidth * 3);
          const dx = elem.endX - elem.startX;
          const dy = elem.endY - elem.startY;
          const angle = Math.atan2(dy, dx);
          ctx.beginPath();
          ctx.moveTo(elem.endX, elem.endY);
          ctx.lineTo(elem.endX - headLength * Math.cos(angle - Math.PI / 6), elem.endY - headLength * Math.sin(angle - Math.PI / 6));
          ctx.moveTo(elem.endX, elem.endY);
          ctx.lineTo(elem.endX - headLength * Math.cos(angle + Math.PI / 6), elem.endY - headLength * Math.sin(angle + Math.PI / 6));
          ctx.stroke();
        }
        break;

      case 'rectangle':
        if (elem.startX !== undefined && elem.startY !== undefined && elem.endX !== undefined && elem.endY !== undefined) {
          const x = Math.min(elem.startX, elem.endX);
          const y = Math.min(elem.startY, elem.endY);
          const w = Math.abs(elem.endX - elem.startX);
          const h = Math.abs(elem.endY - elem.startY);
          ctx.strokeRect(x, y, w, h);
        }
        break;

      case 'circle':
        if (elem.startX !== undefined && elem.startY !== undefined && elem.endX !== undefined && elem.endY !== undefined) {
          const rx = Math.abs(elem.endX - elem.startX) / 2;
          const ry = Math.abs(elem.endY - elem.startY) / 2;
          const cx = Math.min(elem.startX, elem.endX) + rx;
          const cy = Math.min(elem.startY, elem.endY) + ry;
          ctx.beginPath();
          ctx.ellipse(cx, cy, rx, ry, 0, 0, 2 * Math.PI);
          ctx.stroke();
        }
        break;

      case 'text':
        if (elem.startX !== undefined && elem.startY !== undefined && elem.text) {
          ctx.font = `${elem.fontSize || 24}px 'Amiri', 'Noto Naskh Arabic', sans-serif`;
          ctx.textAlign = 'right';
          ctx.textBaseline = 'top';
          ctx.fillText(elem.text, elem.startX, elem.startY);
        }
        break;
    }
    ctx.restore();
  }

  // --------------------------------------------------------------------------
  // Pointer & Touch Event Handlers for Writing / Drawing
  // --------------------------------------------------------------------------
  const getCoordinates = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();

    if ('touches' in e) {
      const touch = e.touches[0];
      return {
        x: touch.clientX - rect.left,
        y: touch.clientY - rect.top
      };
    } else {
      return {
        x: e.clientX - rect.left,
        y: e.clientY - rect.top
      };
    }
  };

  const handlePointerDown = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    if (isReadOnly) return;
    const { x, y } = getCoordinates(e);

    if (currentTool === 'text') {
      setTextPosition({ x, y });
      setTextInputOpen(true);
      return;
    }

    isDrawing.current = true;

    // Push current elements to undo stack
    setUndoStack(prev => [...prev, boardState.elements]);
    setRedoStack([]); // Clear redo stack on new action

    const newElem: BoardDrawElement = {
      id: `elem-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      tool: currentTool,
      points: [{ x, y }],
      startX: x,
      startY: y,
      endX: x,
      endY: y,
      color: currentTool === 'eraser' ? '#000000' : currentColor,
      strokeWidth: currentStrokeWidth,
      createdAt: Date.now()
    };

    activeElement.current = newElem;
  };

  const handlePointerMove = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    if (!isDrawing.current || !activeElement.current || isReadOnly) return;
    const { x, y } = getCoordinates(e);

    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    if (activeElement.current.tool === 'pen' || activeElement.current.tool === 'eraser') {
      activeElement.current.points?.push({ x, y });
      // Direct live stroke rendering
      redrawCanvas();
      renderSingleElement(ctx, activeElement.current, currentBackground);
    } else {
      // Shape dragging
      activeElement.current.endX = x;
      activeElement.current.endY = y;
      redrawCanvas();
      renderSingleElement(ctx, activeElement.current, currentBackground);
    }
  };

  const persistBoardState = useCallback(
    async (stateUpdate: Partial<DigitalBoardState>, rollbackState?: DigitalBoardState) => {
      const res = await supabaseDataService.saveBoardState(classId, stateUpdate, {
        id: profile?.id || '',
        role: profile?.role || '',
        email: profile?.email,
        full_name: profile?.full_name || teacherName || 'Teacher',
        is_active: profile?.is_active
      });
      if (!res.success) {
        setBoardAccessError(
          res.error ||
            pickText(
              'Access Denied: You are not authorized to save changes to this board.',
              'पहुंच अस्वीकृत: आप इस बोर्ड में बदलाव सहेजने के लिए अधिकृत नहीं हैं।',
              'رسائی مسترد: آپ کو اس بورڈ پر تبدیلی محفوظ کرنے کی اجازت نہیں ہے۔'
            )
        );
        if (rollbackState) {
          setBoardState(rollbackState);
          setCurrentBackground(rollbackState.background || 'green_chalkboard');
        }
      } else {
        setBoardAccessError(null);
      }
      return res;
    },
    [classId, profile?.id, profile?.role, profile?.email, profile?.full_name, profile?.is_active, teacherName, pickText]
  );

  const handlePointerUp = async () => {
    if (!isDrawing.current || !activeElement.current || isReadOnly) return;
    isDrawing.current = false;

    const finishedElem = { ...activeElement.current };
    activeElement.current = null;

    const previousState = boardState;
    const nextElements = [...boardState.elements, finishedElem];
    const nextState = {
      ...boardState,
      elements: nextElements,
      background: currentBackground
    };

    setBoardState(nextState);
    await persistBoardState({ elements: nextElements, background: currentBackground }, previousState);
  };

  // --------------------------------------------------------------------------
  // Board Action Functions: Undo, Redo, Clear, Insert Stamp, Change Background
  // --------------------------------------------------------------------------
  const handleUndo = async () => {
    if (isReadOnly || undoStack.length === 0) return;
    const previousState = boardState;
    const previousElements = undoStack[undoStack.length - 1];
    setUndoStack(prev => prev.slice(0, prev.length - 1));
    setRedoStack(prev => [...prev, boardState.elements]);

    const updated = { ...boardState, elements: previousElements };
    setBoardState(updated);

    await persistBoardState({ elements: previousElements }, previousState);
  };

  const handleRedo = async () => {
    if (isReadOnly || redoStack.length === 0) return;
    const previousState = boardState;
    const nextElements = redoStack[redoStack.length - 1];
    setRedoStack(prev => prev.slice(0, prev.length - 1));
    setUndoStack(prev => [...prev, boardState.elements]);

    const updated = { ...boardState, elements: nextElements };
    setBoardState(updated);

    await persistBoardState({ elements: nextElements }, previousState);
  };

  const handleClearBoardConfirm = async () => {
    if (isReadOnly) return;
    const previousState = boardState;
    setUndoStack(prev => [...prev, boardState.elements]);
    setRedoStack([]);

    const clearedState = { ...boardState, elements: [] };
    setBoardState(clearedState);
    setShowClearConfirm(false);

    await persistBoardState({ elements: [] }, previousState);
  };

  const handleInsertStamp = async (stampText: string) => {
    if (isReadOnly) return;
    const canvas = canvasRef.current;
    const centerX = canvas ? canvas.width - 40 : 400;
    const yPos = 60 + (boardState.elements.length * 35) % 300;

    const newElem: BoardDrawElement = {
      id: `stamp-${Date.now()}`,
      tool: 'text',
      startX: centerX,
      startY: yPos,
      color: currentColor,
      strokeWidth: 2,
      text: stampText,
      fontSize: 26,
      createdAt: Date.now()
    };

    const previousState = boardState;
    setUndoStack(prev => [...prev, boardState.elements]);
    const nextElements = [...boardState.elements, newElem];
    setBoardState(prev => ({ ...prev, elements: nextElements }));

    await persistBoardState({ elements: nextElements }, previousState);
  };

  const handleCommitText = async () => {
    if (!textContent.trim() || isReadOnly) {
      setTextInputOpen(false);
      return;
    }

    const newElem: BoardDrawElement = {
      id: `text-${Date.now()}`,
      tool: 'text',
      startX: textPosition.x,
      startY: textPosition.y,
      color: currentColor,
      strokeWidth: 2,
      text: textContent,
      fontSize: textFontSize,
      createdAt: Date.now()
    };

    const previousState = boardState;
    setUndoStack(prev => [...prev, boardState.elements]);
    const nextElements = [...boardState.elements, newElem];
    setBoardState(prev => ({ ...prev, elements: nextElements }));
    setTextInputOpen(false);
    setTextContent('');

    await persistBoardState({ elements: nextElements }, previousState);
  };

  const handleChangeBackground = async (bg: BoardBackgroundType) => {
    if (isReadOnly) return;
    const previousState = boardState;
    setCurrentBackground(bg);
    setBoardState(prev => ({ ...prev, background: bg }));

    await persistBoardState({ background: bg }, previousState);
  };

  // --------------------------------------------------------------------------
  // Export: Image Download & Printable Notes
  // --------------------------------------------------------------------------
  const handleExportPNG = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    // Create a temporary canvas with solid background for export
    const exportCanvas = document.createElement('canvas');
    exportCanvas.width = canvas.width;
    exportCanvas.height = canvas.height;
    const expCtx = exportCanvas.getContext('2d');
    if (!expCtx) return;

    // Fill background
    expCtx.fillStyle = currentBackground === 'green_chalkboard' ? '#064e3b' : currentBackground === 'slate' ? '#090d16' : '#ffffff';
    expCtx.fillRect(0, 0, exportCanvas.width, exportCanvas.height);

    // Draw main canvas onto export canvas
    expCtx.drawImage(canvas, 0, 0);

    // Watermark
    expCtx.font = '14px sans-serif';
    expCtx.fillStyle = currentBackground === 'whiteboard' ? 'rgba(0,0,0,0.4)' : 'rgba(255,255,255,0.4)';
    expCtx.fillText(`JAMIA HASSAN BIN SABIT — ${classNameTitle || classId}`, 20, exportCanvas.height - 15);

    const dataUrl = exportCanvas.toDataURL('image/png');
    const link = document.createElement('a');
    link.download = `JHB-Class-Board-${classId}-${getKolkataCurrentDate()}.png`;
    link.href = dataUrl;
    link.click();

    setExportNotice(
      pickText(
        'Board image downloaded successfully.',
        'बोर्ड की छवि सफलतापूर्वक डाउनलोड हो गई।',
        'بورڈ کی تصویر کامیابی سے ڈاؤن لوڈ ہو گئی۔'
      )
    );
    setTimeout(() => setExportNotice(null), 3500);
  };

  const handlePrintNotes = () => {
    window.print();
  };

  // Fullscreen Toggle
  const toggleFullscreen = () => {
    if (!containerRef.current) return;
    if (!document.fullscreenElement) {
      containerRef.current.requestFullscreen().then(() => setIsFullscreen(true)).catch(() => {});
    } else {
      document.exitFullscreen().then(() => setIsFullscreen(false)).catch(() => {});
    }
  };

  const currentBgStyle = BACKGROUND_OPTIONS.find(b => b.id === currentBackground)?.css || 'bg-emerald-950';

  return (
    <div 
      ref={containerRef}
      dir={direction}
      className={`rounded-3xl border overflow-hidden shadow-2xl transition-all duration-300 flex flex-col ${fontClass} ${
        isFullscreen ? 'fixed inset-0 z-50 rounded-none bg-slate-950 p-4' : 'w-full bg-slate-900 border-slate-700'
      }`}
    >
      {/* Top Header Bar: Room Info & Real-Time Sync Indicator */}
      <div className="bg-slate-950/90 text-white px-5 py-3 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3">
        {/* Start: Class Identity */}
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-emerald-600/30 border border-emerald-500/40 flex items-center justify-center text-emerald-400 font-bold">
            <Layers className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className={`font-bold text-sm sm:text-base ${fontClass} text-white`}>
                {pickText(
                  classNameTitle || 'Classroom Digital Board',
                  classNameTitle || 'क्लासरूम डिजिटल बोर्ड',
                  classNameTitleUr || 'کلاس روم ڈیجیٹل بورڈ'
                )}
              </h3>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-950 text-emerald-300 border border-emerald-700">
                {formatText(classId)}
              </span>
            </div>
            <p className="text-[11px] text-slate-400 flex items-center gap-1.5">
              <span>{pickText('Instructor:', 'शिक्षक:', 'استاذ:')}</span>
              <span className="font-semibold text-slate-200">
                {teacherName || boardState.updated_by_name || pickText('Assigned Faculty', 'नियुक्त शिक्षक', 'مقرر کردہ استاذ')}
              </span>
            </p>
          </div>
        </div>

        {/* Center: Live Sync & Teacher Status */}
        <div className="flex items-center gap-2 sm:gap-3">
          <div className={`flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold border ${
            syncStatus === 'connected' 
              ? 'bg-emerald-950/80 text-emerald-300 border-emerald-700/60' 
              : 'bg-amber-950/80 text-amber-300 border-amber-700/60'
          }`}>
            <span className={`w-2.5 h-2.5 rounded-full ${syncStatus === 'connected' ? 'bg-emerald-400 animate-ping' : 'bg-amber-400'}`}></span>
            <span>
              {syncStatus === 'connected'
                ? pickText('Realtime Synchronized', 'रीयल-टाइम सिंक्रनाइज़', 'براہ راست متصل (Live Sync)')
                : pickText('Connecting...', 'कनेक्ट हो रहा है...', 'رابطہ قائم ہو رہا ہے...')}
            </span>
          </div>

          {isReadOnly && (
            <div className="flex items-center gap-1.5 px-3 py-1 rounded-full text-xs bg-slate-800 text-slate-300 border border-slate-700">
              <Eye className="w-3.5 h-3.5 text-gold-400" />
              <span>{pickText('Student Live View', 'छात्र लाइव दृश्य', 'مشاہدہ برائے طلبہ (Read-Only)')}</span>
            </div>
          )}
        </div>

        {/* End Actions: Export & Fullscreen */}
        <div className="flex items-center gap-2">
          <button
            onClick={handleExportPNG}
            title={pickText('Download Board Image', 'बोर्ड छवि डाउनलोड करें', 'بورڈ تصویر ڈاؤن لوڈ کریں')}
            className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold transition-all flex items-center gap-1.5 border border-slate-700"
          >
            <Download className="w-3.5 h-3.5 text-emerald-400" />
            <span className="hidden sm:inline">{pickText('Export PNG', 'PNG डाउनलोड', 'ڈاؤن لوڈ')}</span>
          </button>

          <button
            onClick={toggleFullscreen}
            title={
              isFullscreen
                ? pickText('Exit Fullscreen', 'फुलस्क्रीन से बाहर निकलें', 'فل اسکرین بند کریں')
                : pickText('Fullscreen', 'फुलस्क्रीन', 'فل اسکرین')
            }
            className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs transition-all border border-slate-700"
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {boardAccessError && (
        <div className="bg-rose-950/90 border-b border-rose-800 px-5 py-2.5 text-xs text-rose-200 flex items-center gap-2">
          <Lock className="w-4 h-4 shrink-0 text-rose-400" />
          <span>{boardAccessError}</span>
        </div>
      )}

      {/* Main Interactive Toolbar (Only for Authorized Teacher / Admin) */}
      {!isReadOnly && (
        <div className="bg-slate-900 px-4 py-2.5 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs">
          {/* Tool Selector */}
          <div className="flex items-center gap-1 bg-slate-950 p-1 rounded-xl border border-slate-800">
            <button
              onClick={() => setCurrentTool('pen')}
              className={`p-2 rounded-lg transition-all ${currentTool === 'pen' ? 'bg-emerald-600 text-white shadow' : 'text-slate-400 hover:text-white'}`}
              title={pickText('Freehand Pen / Stylus', 'फ़्रीहैंड पेन / स्टाइलस', 'قلم (Pen / Stylus)')}
            >
              <Pen className="w-4 h-4" />
            </button>
            <button
              onClick={() => setCurrentTool('text')}
              className={`p-2 rounded-lg transition-all ${currentTool === 'text' ? 'bg-emerald-600 text-white shadow' : 'text-slate-400 hover:text-white'}`}
              title={pickText('Type Text', 'टेक्स्ट लिखें', 'تحریر (Type Text)')}
            >
              <Type className="w-4 h-4" />
            </button>
            <button
              onClick={() => setCurrentTool('line')}
              className={`p-2 rounded-lg transition-all ${currentTool === 'line' ? 'bg-emerald-600 text-white shadow' : 'text-slate-400 hover:text-white'}`}
              title={pickText('Straight Line', 'सीधी रेखा', 'سیدھی لکیر')}
            >
              <Minus className="w-4 h-4" />
            </button>
            <button
              onClick={() => setCurrentTool('arrow')}
              className={`p-2 rounded-lg transition-all ${currentTool === 'arrow' ? 'bg-emerald-600 text-white shadow' : 'text-slate-400 hover:text-white'}`}
              title={pickText('Pointer Arrow', 'तीर का निशान', 'اشارہ (تیر)')}
            >
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              onClick={() => setCurrentTool('rectangle')}
              className={`p-2 rounded-lg transition-all ${currentTool === 'rectangle' ? 'bg-emerald-600 text-white shadow' : 'text-slate-400 hover:text-white'}`}
              title={pickText('Rectangle Diagram', 'आयत आरेख', 'مستطیل')}
            >
              <Square className="w-4 h-4" />
            </button>
            <button
              onClick={() => setCurrentTool('circle')}
              className={`p-2 rounded-lg transition-all ${currentTool === 'circle' ? 'bg-emerald-600 text-white shadow' : 'text-slate-400 hover:text-white'}`}
              title={pickText('Circle / Ellipse', 'वृत्त / अंडाकार', 'دائرہ')}
            >
              <Circle className="w-4 h-4" />
            </button>
            <button
              onClick={() => setCurrentTool('eraser')}
              className={`p-2 rounded-lg transition-all ${currentTool === 'eraser' ? 'bg-rose-600 text-white shadow' : 'text-slate-400 hover:text-white'}`}
              title={pickText('Eraser', 'रबड़ (इरेज़र)', 'مٹائیے (Eraser)')}
            >
              <Eraser className="w-4 h-4" />
            </button>
          </div>

          {/* Color Palette */}
          <div className="flex items-center gap-1.5 bg-slate-950 p-1.5 rounded-xl border border-slate-800">
            {COLOR_PALETTE.map(col => (
              <button
                key={col.id}
                onClick={() => setCurrentColor(col.id)}
                className={`w-6 h-6 rounded-full border-2 transition-all ${
                  currentColor === col.id ? 'scale-110 border-white ring-2 ring-emerald-500' : 'border-transparent opacity-80 hover:opacity-100'
                }`}
                style={{ backgroundColor: col.id }}
                title={pickText(col.name, col.name_hi, col.name_ur)}
              />
            ))}
          </div>

          {/* Stroke Width Selector */}
          <div className="flex items-center gap-1 bg-slate-950 p-1 rounded-xl border border-slate-800">
            {STROKE_WIDTHS.map(sw => (
              <button
                key={sw.width}
                onClick={() => setCurrentStrokeWidth(sw.width)}
                className={`px-2 py-1 rounded text-[11px] font-bold transition-all ${
                  currentStrokeWidth === sw.width ? 'bg-slate-700 text-emerald-300' : 'text-slate-400 hover:text-slate-200'
                }`}
                title={pickText(sw.label, sw.label_hi, sw.label_ur)}
              >
                {formatNumber(sw.width)}px
              </button>
            ))}
          </div>

          {/* Board Background Selector */}
          <div className="flex items-center gap-1 bg-slate-950 p-1 rounded-xl border border-slate-800">
            {BACKGROUND_OPTIONS.map(bg => (
              <button
                key={bg.id}
                onClick={() => handleChangeBackground(bg.id)}
                className={`px-2.5 py-1 rounded text-[11px] font-bold transition-all ${
                  currentBackground === bg.id ? 'bg-emerald-700 text-white shadow' : 'text-slate-400 hover:text-white'
                }`}
              >
                {pickText(bg.label, bg.label_hi, bg.label_ur)}
              </button>
            ))}
          </div>

          {/* Undo, Redo & Clear */}
          <div className="flex items-center gap-1">
            <button
              onClick={handleUndo}
              disabled={undoStack.length === 0}
              className="p-2 rounded-xl bg-slate-950 text-slate-300 hover:text-white disabled:opacity-40 border border-slate-800"
              title={pickText('Undo', 'पूर्ववत करें (Undo)', 'واپس (Undo)')}
            >
              <Undo className="w-4 h-4" />
            </button>
            <button
              onClick={handleRedo}
              disabled={redoStack.length === 0}
              className="p-2 rounded-xl bg-slate-950 text-slate-300 hover:text-white disabled:opacity-40 border border-slate-800"
              title={pickText('Redo', 'पुनः करें (Redo)', 'دوبارہ (Redo)')}
            >
              <Redo className="w-4 h-4" />
            </button>
            <button
              onClick={() => setShowClearConfirm(true)}
              className="p-2 rounded-xl bg-rose-950/80 hover:bg-rose-900 text-rose-300 border border-rose-800 transition-all"
              title={pickText('Clear Board', 'बोर्ड साफ़ करें', 'تختہ صاف کریں')}
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Islamic Quick Templates Bar (For Teachers) */}
      {!isReadOnly && (
        <div className="bg-slate-950/60 px-4 py-1.5 border-b border-slate-800/80 flex items-center gap-2 overflow-x-auto text-[11px]">
          <span className={`text-gold-400 font-bold shrink-0 ${fontClass} flex items-center gap-1`}>
            <Sparkles className="w-3.5 h-3.5 text-gold-400" />
            <span>{pickText('Quick Text Stamps:', 'त्वरित अरबी स्टाम्प:', 'فوری قرآنی و مسنون عناوین:')}</span>
          </span>
          <div className="flex items-center gap-1.5 shrink-0">
            {QUICK_STAMPS.map((stamp, i) => (
              <button
                key={i}
                dir="rtl"
                onClick={() => handleInsertStamp(stamp)}
                className="px-2.5 py-0.5 rounded-lg bg-slate-800/90 hover:bg-slate-700 text-emerald-200 font-arabic border border-slate-700 transition-all hover:border-gold-500/50"
              >
                {stamp}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Main Canvas Area */}
      <div 
        className={`relative flex-1 min-h-[460px] sm:min-h-[540px] flex items-center justify-center select-none overflow-hidden ${currentBgStyle}`}
      >
        <canvas
          ref={canvasRef}
          onMouseDown={handlePointerDown}
          onMouseMove={handlePointerMove}
          onMouseUp={handlePointerUp}
          onTouchStart={handlePointerDown}
          onTouchMove={handlePointerMove}
          onTouchEnd={handlePointerUp}
          className={`w-full h-full block touch-none ${isReadOnly ? 'cursor-default' : 'cursor-crosshair'}`}
        />

        {/* Floating Read-Only Badge for Students */}
        {isReadOnly && (
          <div className="absolute top-4 start-4 pointer-events-none bg-black/60 backdrop-blur-md px-3.5 py-1.5 rounded-2xl border border-white/10 text-white flex items-center gap-2 text-xs">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse"></span>
            <span className={fontClass}>
              {pickText(
                "Live Synchronized with Teacher's Board",
                'शिक्षक के बोर्ड के साथ लाइव सिंक्रनाइज़',
                'استاذ کا لائیو بورڈ — براہ راست اپ ڈیٹ ہو رہا ہے'
              )}
            </span>
          </div>
        )}

        {/* Text Input Popup when clicking to type */}
        {textInputOpen && !isReadOnly && (
          <div 
            className="absolute z-30 bg-slate-900 border border-gold-500/60 p-3 rounded-2xl shadow-2xl flex flex-col gap-2 w-72"
            style={{ 
              left: Math.min(textPosition.x, (canvasRef.current?.width || 600) - 300), 
              top: Math.min(textPosition.y, 400) 
            }}
          >
            <div className="flex items-center justify-between text-xs text-gold-400 font-bold border-b border-slate-800 pb-1.5">
              <span>{pickText('Type Note on Board', 'बोर्ड पर नोट लिखें', 'تحریر / وضاحت درج کریں')}</span>
              <button onClick={() => setTextInputOpen(false)} className="text-slate-400 hover:text-white">&times;</button>
            </div>
            <textarea
              autoFocus
              dir="auto"
              value={textContent}
              onChange={(e) => setTextContent(e.target.value)}
              placeholder={pickText(
                'Type explanation or Arabic text...',
                'व्याख्या या अरबी पाठ लिखें...',
                'وضاحت یا قرآنی آیت تحریر فرمائیں...'
              )}
              className={`w-full bg-slate-950 text-white rounded-xl p-2.5 text-sm border border-slate-700 focus:outline-none focus:border-gold-500 ${fontClass} resize-none h-20`}
            />
            <div className="flex items-center justify-between gap-2">
              <select
                value={textFontSize}
                onChange={(e) => setTextFontSize(Number(e.target.value))}
                className="bg-slate-950 text-slate-300 text-xs rounded-lg px-2 py-1 border border-slate-700"
              >
                <option value={18}>{formatNumber(18)}px</option>
                <option value={24}>{formatNumber(24)}px ({pickText('Normal', 'सामान्य', 'معمولی')})</option>
                <option value={32}>{formatNumber(32)}px ({pickText('Large', 'बड़ा', 'بڑا')})</option>
                <option value={40}>{formatNumber(40)}px ({pickText('Title', 'शीर्षक', 'عنوان')})</option>
              </select>
              <button
                onClick={handleCommitText}
                className="px-4 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition-all shadow"
              >
                {pickText('Place Text', 'टेक्स्ट जोड़ें', 'شامل کریں')}
              </button>
            </div>
          </div>
        )}

        {/* Clear Board Confirmation Modal */}
        {showClearConfirm && (
          <div className="absolute inset-0 z-40 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-slate-900 border border-rose-600/50 rounded-3xl p-6 max-w-sm w-full text-center space-y-4 shadow-2xl">
              <div className="w-12 h-12 rounded-2xl bg-rose-950 border border-rose-700 mx-auto flex items-center justify-center text-rose-400">
                <Trash2 className="w-6 h-6" />
              </div>
              <h4 className={`text-lg font-bold text-white ${fontClass}`}>
                {pickText('Clear Entire Classroom Board?', 'क्या पूरा क्लासरूम बोर्ड साफ़ करें?', 'کیا آپ پورا بورڈ صاف کرنا چاہتے ہیں؟')}
              </h4>
              <p className="text-xs text-slate-300 leading-relaxed">
                {pickText(
                  'All strokes, shapes, and notes will be removed and synchronized with all attending students.',
                  'सभी रेखाएँ, आकृतियाँ और नोट्स हटा दिए जाएंगे और सभी उपस्थित छात्रों की स्क्रीन पर अपडेट हो जाएंगे।',
                  'بورڈ کے تمام مسودات، لکیریں اور تحریریں صاف کر دی جائیں گی۔ طلبہ کے اسکرین پر بھی بورڈ خالی ہو جائے گا۔'
                )}
              </p>
              <div className="flex items-center justify-center gap-3 pt-2">
                <button
                  onClick={() => setShowClearConfirm(false)}
                  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold"
                >
                  {pickText('Cancel', 'रद्द करें', 'منسوخ')}
                </button>
                <button
                  onClick={handleClearBoardConfirm}
                  className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold shadow-lg shadow-rose-900/50"
                >
                  {pickText('Yes, Clear All', 'हाँ, सब साफ़ करें', 'ہاں، صاف کریں')}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Bottom Status Footnote */}
      <div className="bg-slate-950 px-5 py-2 border-t border-slate-800 flex flex-wrap items-center justify-between text-[11px] text-slate-400">
        <div className="flex items-center gap-3">
          <span>
            {pickText(
              'JHB Digital Classroom Board',
              'जामिया हस्सान बिन साबित डिजिटल बोर्ड',
              'جامعہ حسّان بن ثابتؓ ڈیجیٹل بورڈ'
            )}
          </span>
          <span>•</span>
          <span className="font-mono text-[10px] text-slate-500">
            v{formatNumber(boardState.version)} ({formatNumber(boardState.elements.length)}{' '}
            {pickText('elements', 'तत्व', 'عناصر')})
          </span>
        </div>
        <div className="flex items-center gap-2">
          {exportNotice && <span className="text-emerald-400 font-semibold">{exportNotice}</span>}
          <span>
            {pickText('Last Synced:', 'अंतिम सिंक:', 'آخری مطابقت پذیری:')}{' '}
            {lastSyncTime || pickText('Just now', 'अभी', 'ابھی')}
          </span>
        </div>
      </div>
    </div>
  );
};
