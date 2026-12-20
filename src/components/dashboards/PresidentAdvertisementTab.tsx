import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Advertisement, AdPlacement, AdDisplayFrequency, AdMediaType, AdConflict } from '../../types';
import { supabaseDataService } from '../../services/supabaseDataService';
import { 
  getKolkataCurrentDate, 
  getKolkataDateParts, 
  getMonthlyRotationPeriods, 
  getDaysInMonth, 
  getMonthName, 
  getMonthNameUr,
  detectAdConflicts, 
  calculateAdDurationDays, 
  calculateCTR,
  INSTITUTION_TIMEZONE
} from '../../utils/adScheduleUtils';
import { 
  Megaphone, 
  Plus, 
  Trash2, 
  Edit3, 
  Pause, 
  Play, 
  Calendar, 
  Eye, 
  MousePointerClick, 
  CheckCircle2, 
  AlertCircle, 
  AlertTriangle,
  Image as ImageIcon,
  ExternalLink,
  Layers,
  Clock,
  Filter,
  Search,
  Sparkles,
  X,
  Video,
  BarChart3,
  CalendarDays,
  LayoutGrid,
  RotateCcw,
  ShieldCheck,
  Check,
  Volume2,
  VolumeX,
  UploadCloud,
  Repeat,
  FileVideo,
  Download
} from 'lucide-react';

import { useLanguage, Language } from '../../context/LanguageContext';
import { useAuth } from '../../context/AuthContext';

interface PresidentAdvertisementTabProps {
  language?: Language;
}

export const PresidentAdvertisementTab: React.FC<PresidentAdvertisementTabProps> = ({ language: propLanguage }) => {
  const { language: ctxLanguage, fontClass, direction, formatNumber } = useLanguage();
  const { role: authRole, profile } = useAuth();
  const actorRole = profile?.role || authRole || '';
  const activeLang: Language = propLanguage || ctxLanguage;
  const isUrdu = activeLang === 'ur';
  const tr = (en: string, hi: string, ur: string) =>
    activeLang === 'ur' ? ur : activeLang === 'hi' ? hi : en;

  const [ads, setAds] = useState<Advertisement[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentView, setCurrentView] = useState<'cards' | 'schedule' | 'reports'>('cards');
  const [filterTab, setFilterTab] = useState<'all' | 'active' | 'upcoming' | 'paused' | 'expired'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  
  // Modals state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingAd, setEditingAd] = useState<Advertisement | null>(null);
  const [previewAd, setPreviewAd] = useState<Advertisement | null>(null);
  const [actionMessage, setActionMessage] = useState<{ type: 'success' | 'error' | 'warning'; text: string } | null>(null);

  // Timezone & current date parts in Asia/Kolkata
  const todayKolkata = getKolkataCurrentDate();
  const dateParts = getKolkataDateParts();

  // Schedule View Selected Year & Month
  const [scheduleYear, setScheduleYear] = useState<number>(dateParts.year);
  const [scheduleMonth, setScheduleMonth] = useState<number>(dateParts.month);

  // Form State
  const [title, setTitle] = useState('');
  const [titleHi, setTitleHi] = useState('');
  const [titleUr, setTitleUr] = useState('');
  const [description, setDescription] = useState('');
  const [descriptionHi, setDescriptionHi] = useState('');
  const [descriptionUr, setDescriptionUr] = useState('');
  const [mediaType, setMediaType] = useState<AdMediaType>('image');
  const [imageUrl, setImageUrl] = useState('');
  const [videoUrl, setVideoUrl] = useState('');
  const [destinationLink, setDestinationLink] = useState('admissions');
  const [destinationType, setDestinationType] = useState<'in_app' | 'external'>('in_app');
  const [ctaText, setCtaText] = useState('');
  const [ctaTextHi, setCtaTextHi] = useState('');
  const [ctaTextUr, setCtaTextUr] = useState('');
  const [placement, setPlacement] = useState<AdPlacement>('top_banner');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [monthlyRotationSlot, setMonthlyRotationSlot] = useState<1 | 2 | 3 | undefined>(undefined);
  const [scheduledMonth, setScheduledMonth] = useState<number>(dateParts.month);
  const [scheduledYear, setScheduledYear] = useState<number>(dateParts.year);
  const [displayFrequency, setDisplayFrequency] = useState<AdDisplayFrequency>('continuous');
  const [durationSeconds, setDurationSeconds] = useState<number>(10);
  const [status, setStatus] = useState<'active' | 'upcoming' | 'paused' | 'scheduled' | 'expired'>('active');
  const [videoLoop, setVideoLoop] = useState<boolean>(true);
  const [videoStoragePath, setVideoStoragePath] = useState<string>('');
  const [videoStorageType, setVideoStorageType] = useState<'cloud' | 'external_url' | 'local_preview' | 'storage_error_fallback'>('local_preview');
  const [videoFormat, setVideoFormat] = useState<'mp4' | 'webm' | 'unknown'>('mp4');
  const [isUploadingVideo, setIsUploadingVideo] = useState<boolean>(false);
  const [videoUploadNotice, setVideoUploadNotice] = useState<string | null>(null);
  const [videoUploadError, setVideoUploadError] = useState<string | null>(null);
  const [previewVideoSound, setPreviewVideoSound] = useState<boolean>(false);
  const [previewVideoPlaying, setPreviewVideoPlaying] = useState<boolean>(true);
  const formVideoRef = useRef<HTMLVideoElement | null>(null);

  // Image upload & preview states
  const [imageStoragePath, setImageStoragePath] = useState<string>('');
  const [imageStorageType, setImageStorageType] = useState<'cloud' | 'external_url' | 'local_preview' | 'storage_error_fallback'>('local_preview');
  const [imageFormat, setImageFormat] = useState<'jpg' | 'jpeg' | 'png' | 'webp' | 'unknown'>('unknown');
  const [imageFileName, setImageFileName] = useState<string>('');
  const [isUploadingImage, setIsUploadingImage] = useState<boolean>(false);
  const [imageUploadNotice, setImageUploadNotice] = useState<string | null>(null);
  const [imageUploadError, setImageUploadError] = useState<string | null>(null);
  const [imagePreviewBroken, setImagePreviewBroken] = useState<boolean>(false);
  const imageFileInputRef = useRef<HTMLInputElement | null>(null);
  const videoFileInputRef = useRef<HTMLInputElement | null>(null);

  // Modal validation, submission & inline confirmations (no window.alert/confirm in iframe)
  const [modalError, setModalError] = useState<string | null>(null);
  const [isSavingAd, setIsSavingAd] = useState<boolean>(false);
  const [confirmOverlapOverride, setConfirmOverlapOverride] = useState<boolean>(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [brokenCardImageIds, setBrokenCardImageIds] = useState<Record<string, boolean>>({});
  const [isMigratingLocalAds, setIsMigratingLocalAds] = useState<boolean>(false);
  const [pendingLocalSummary, setPendingLocalSummary] = useState<{ customCount: number; sampleCount: number; totalUnsynced: number }>({
    customCount: 0,
    sampleCount: 0,
    totalUnsynced: 0
  });
  const modalErrorRef = useRef<HTMLDivElement | null>(null);
  const overlapBoxRef = useRef<HTMLDivElement | null>(null);

  // Load Ads from Service
  const loadAds = async () => {
    setLoading(true);
    try {
      const data = await supabaseDataService.getAdvertisements(actorRole);
      setAds(data);
      const pending = supabaseDataService.getPendingLocalAdvertisements();
      setPendingLocalSummary({
        customCount: pending.customAds.length,
        sampleCount: pending.sampleAds.length,
        totalUnsynced: pending.totalUnsynced
      });
      setBrokenCardImageIds({});
    } catch (err) {
      console.error('Failed to load advertisements:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAds();
  }, []);

  // Flash message
  const showMessage = (type: 'success' | 'error' | 'warning', text: string) => {
    setActionMessage({ type, text });
    setTimeout(() => setActionMessage(null), 5000);
  };

  // Detect Scheduling Conflicts across active and upcoming ads
  const conflicts: AdConflict[] = useMemo(() => {
    return detectAdConflicts(ads);
  }, [ads]);

  // Live conflict check for the current modal dates & placement
  const modalConflictAds = useMemo(() => {
    if (!startDate || !endDate || startDate > endDate) return [];
    if (status === 'paused' || status === 'expired') return [];
    return ads.filter(a =>
      a.id !== editingAd?.id &&
      a.status !== 'paused' &&
      a.status !== 'expired' &&
      (a.placement === 'all' || placement === 'all' || a.placement === placement) &&
      (startDate <= a.end_date && a.start_date <= endDate)
    );
  }, [ads, editingAd, startDate, endDate, placement, status]);

  const modalConflictAd = modalConflictAds[0] || null;

  // Open Create Modal
  const handleOpenCreate = () => {
    const periods = getMonthlyRotationPeriods(dateParts.year, dateParts.month);
    const currentSlot: 1 | 2 | 3 = dateParts.day <= 10 ? 1 : dateParts.day <= 20 ? 2 : 3;
    const activePeriod = currentSlot === 1 ? periods.slot1 : currentSlot === 2 ? periods.slot2 : periods.slot3;

    setEditingAd(null);
    setTitle('');
    setTitleHi('');
    setTitleUr('');
    setDescription('');
    setDescriptionHi('');
    setDescriptionUr('');
    setMediaType('image');
    setImageUrl('');
    setImageStoragePath('');
    setImageStorageType('local_preview');
    setImageFormat('unknown');
    setImageFileName('');
    setIsUploadingImage(false);
    setImageUploadNotice(null);
    setImageUploadError(null);
    setImagePreviewBroken(false);
    setVideoUrl('');
    setVideoLoop(true);
    setVideoStoragePath('');
    setVideoStorageType('local_preview');
    setVideoFormat('mp4');
    setIsUploadingVideo(false);
    setVideoUploadNotice(null);
    setVideoUploadError(null);
    setPreviewVideoSound(false);
    setPreviewVideoPlaying(true);
    setModalError(null);
    setIsSavingAd(false);
    setConfirmOverlapOverride(false);
    setDestinationLink('admissions');
    setDestinationType('in_app');
    setCtaText('Apply Online');
    setCtaTextHi('ऑनलाइन आवेदन करें');
    setCtaTextUr('آن لائن داخلہ لیں');
    setPlacement('top_banner');
    setStartDate(activePeriod.startDate);
    setEndDate(activePeriod.endDate);
    setMonthlyRotationSlot(currentSlot);
    setScheduledMonth(dateParts.month);
    setScheduledYear(dateParts.year);
    setDisplayFrequency('continuous');
    setDurationSeconds(10);
    setStatus('active');
    setIsModalOpen(true);
  };

  // Open Edit Modal
  const handleOpenEdit = (ad: Advertisement) => {
    setEditingAd(ad);
    setTitle(ad.title);
    setTitleHi(ad.title_hi || '');
    setTitleUr(ad.title_ur || '');
    setDescription(ad.description);
    setDescriptionHi(ad.description_hi || '');
    setDescriptionUr(ad.description_ur || '');
    setMediaType(ad.media_type === 'video' ? 'video' : 'image');
    setImageUrl(ad.image_url || '');
    setImageStoragePath(ad.image_storage_path || '');
    setImageStorageType(ad.image_storage_type || (ad.image_url?.startsWith('http') ? 'external_url' : 'local_preview'));
    setImageFormat(ad.image_format || 'unknown');
    setImageFileName(ad.image_file_name || '');
    setIsUploadingImage(false);
    setImageUploadNotice(null);
    setImageUploadError(null);
    setImagePreviewBroken(false);
    setVideoUrl(ad.video_url || '');
    setVideoLoop(ad.video_loop ?? true);
    setVideoStoragePath(ad.video_storage_path || '');
    setVideoStorageType(ad.video_storage_type || (ad.video_url?.startsWith('http') ? 'cloud' : 'local_preview'));
    setVideoFormat(ad.video_format || (ad.video_url?.endsWith('.webm') ? 'webm' : 'mp4'));
    setIsUploadingVideo(false);
    setVideoUploadNotice(null);
    setVideoUploadError(null);
    setPreviewVideoSound(false);
    setPreviewVideoPlaying(true);
    setModalError(null);
    setIsSavingAd(false);
    setConfirmOverlapOverride(true);
    setDestinationLink(ad.destination_link);
    setDestinationType(ad.destination_type || 'in_app');
    setCtaText(ad.cta_text || '');
    setCtaTextHi(ad.cta_text_hi || '');
    setCtaTextUr(ad.cta_text_ur || '');
    setPlacement(ad.placement);
    setStartDate(ad.start_date);
    setEndDate(ad.end_date);
    setMonthlyRotationSlot(ad.monthly_rotation_slot);
    setScheduledMonth(ad.scheduled_month || dateParts.month);
    setScheduledYear(ad.scheduled_year || dateParts.year);
    setDisplayFrequency(ad.display_frequency);
    setDurationSeconds(ad.duration_seconds || 10);
    setStatus(ad.status);
    setIsModalOpen(true);
  };

  // Quick preset: Apply 3-Slot Monthly Rotation Period to the Form
  const applyRotationSlotPreset = (slot: 1 | 2 | 3) => {
    const periods = getMonthlyRotationPeriods(scheduledYear, scheduledMonth);
    const selected = slot === 1 ? periods.slot1 : slot === 2 ? periods.slot2 : periods.slot3;
    setStartDate(selected.startDate);
    setEndDate(selected.endDate);
    setMonthlyRotationSlot(slot);
    setConfirmOverlapOverride(false);
    setModalError(null);
    showMessage('success',
      tr(
        `Selected Rotation Slot ${slot}: ${selected.startDate} to ${selected.endDate}`,
        `चयनित रोटेशन स्लॉट ${slot}: ${selected.startDate} से ${selected.endDate}`,
        `ماہانہ گردش دورانیہ ${slot} منتخب: ${selected.startDate} تا ${selected.endDate}`
      )
    );
  };

  // Validate URL / Data URI / Blob / relative path helper
  const isValidMediaSource = (src: string, kind: 'image' | 'video'): boolean => {
    const trimmed = src.trim();
    if (!trimmed) return false;
    if (/^https?:\/\//i.test(trimmed) || trimmed.startsWith('blob:') || trimmed.startsWith('/')) {
      return true;
    }
    if (kind === 'image' && trimmed.startsWith('data:image/')) return true;
    if (kind === 'video' && trimmed.startsWith('data:video/')) return true;
    return false;
  };

  const focusModalFeedback = (preferOverlap = false) => {
    requestAnimationFrame(() => {
      if (preferOverlap && overlapBoxRef.current) {
        overlapBoxRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
      } else if (modalErrorRef.current) {
        modalErrorRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    });
  };

  // Save Ad (Create or Update) with optional explicit overlap override
  const submitAd = async (overlapConfirmed: boolean) => {
    setModalError(null);

    if (isUploadingImage || isUploadingVideo) {
      setModalError(tr(
        'Please wait for the media upload to finish before saving.',
        'सहेजने से पहले कृपया मीडिया अपलोड पूरा होने की प्रतीक्षा करें।',
        'براہ کرم فائل اپلوڈ مکمل ہونے کا انتظار فرمائیں۔'
      ));
      focusModalFeedback();
      return;
    }

    if (!title.trim()) {
      setModalError(tr(
        'Please enter an advertisement title (English).',
        'कृपया विज्ञापन शीर्षक (अंग्रेज़ी) दर्ज करें।',
        'براہ کرم انگریزی عنوان درج فرمائیں۔'
      ));
      focusModalFeedback();
      return;
    }

    if (!description.trim()) {
      setModalError(tr(
        'Please enter an advertisement description (English).',
        'कृपया विज्ञापन विवरण (अंग्रेज़ी) दर्ज करें।',
        'براہ کرم انگریزی تفصیل درج فرمائیں۔'
      ));
      focusModalFeedback();
      return;
    }

    if (!startDate || !endDate) {
      setModalError(tr(
        'Please select both Start Date and End Date.',
        'कृपया प्रारंभ तिथि और समाप्ति तिथि दोनों चुनें।',
        'براہ کرم شروع اور اختتام کی تاریخیں منتخب فرمائیں۔'
      ));
      focusModalFeedback();
      return;
    }

    if (startDate > endDate) {
      setModalError(tr(
        'Start date must be before or equal to end date.',
        'प्रारंभ तिथि समाप्ति तिथि से पहले या बराबर होनी चाहिए।',
        'شروع کی تاریخ اختتام کی تاریخ سے بعد میں نہیں ہو سکتی۔'
      ));
      focusModalFeedback();
      return;
    }

    if (mediaType === 'video') {
      if (!videoUrl.trim() || !isValidMediaSource(videoUrl, 'video')) {
        setModalError(tr(
          'Please upload an MP4/WebM video file or enter a valid video URL.',
          'कृपया MP4/WebM वीडियो फ़ाइल अपलोड करें या मान्य वीडियो URL दर्ज करें।',
          'ویڈیو اشتہار کے لیے درست MP4/WebM ویڈیو اپلوڈ یا لنک درج کریں۔'
        ));
        focusModalFeedback();
        return;
      }
    } else {
      if (!imageUrl.trim()) {
        setModalError(tr(
          'Please upload a banner image (JPG, JPEG, PNG, WEBP) or enter a valid image URL.',
          'कृपया बैनर छवि (JPG, JPEG, PNG, WEBP) अपलोड करें या मान्य छवि URL दर्ज करें।',
          'براہ کرم تصویر اپلوڈ فرمائیں (JPG/JPEG/PNG/WEBP) یا درست تصویر کا لنک درج کریں۔'
        ));
        focusModalFeedback();
        return;
      }
      if (!isValidMediaSource(imageUrl, 'image')) {
        setModalError(tr(
          'The entered image URL is invalid. Please upload an image or enter a valid http/https image URL.',
          'दर्ज किया गया छवि URL अमान्य है। कृपया छवि अपलोड करें या मान्य http/https URL दर्ज करें।',
          'درج کردہ تصویر کا لنک درست نہیں ہے۔ براہ کرم درست URL یا اپلوڈ شدہ تصویر استعمال کریں۔'
        ));
        focusModalFeedback();
        return;
      }
      if (imagePreviewBroken) {
        setModalError(tr(
          'The selected image failed to load in preview. Please replace it with a valid image before saving.',
          'चयनित छवि पूर्वावलोकन में लोड नहीं हो सकी। सहेजने से पहले कृपया इसे मान्य छवि से बदलें।',
          'منتخب تصویر لوڈ نہیں ہو سکی۔ براہ کرم کوئی دوسری تصویر اپلوڈ کریں یا درست لنک درج کریں۔'
        ));
        focusModalFeedback();
        return;
      }
    }

    if (modalConflictAd && !overlapConfirmed) {
      setModalError(
        tr(
          `Schedule overlaps with "${modalConflictAd.title}" in the same placement. Check the overlap confirmation box above or click "Confirm & Schedule Anyway".`,
          `समय-सारणी इसी स्थान में "${modalConflictAd.title}" से ओवरलैप हो रही है। ऊपर पुष्टि बॉक्स चेक करें या "पुष्टि करें और शेड्यूल करें" पर क्लिक करें।`,
          `یہ تاریخیں پہلے سے موجود اشتہار "${modalConflictAd.title}" کے ساتھ متصادم ہیں۔ محفوظ کرنے کے لیے اوپر تصدیقی باکس پر نشان لگائیں یا "تصدیق کر کے شیڈول کریں" بٹن دبائیں۔`
        )
      );
      focusModalFeedback(true);
      return;
    }

    setIsSavingAd(true);
    try {
      const payload = {
        title: title.trim(),
        title_hi: titleHi.trim() || undefined,
        title_ur: titleUr.trim(),
        description: description.trim(),
        description_hi: descriptionHi.trim() || undefined,
        description_ur: descriptionUr.trim(),
        media_type: mediaType,
        image_url: imageUrl.trim(),
        image_storage_path: mediaType !== 'video' ? (imageStoragePath || undefined) : undefined,
        image_storage_type: mediaType !== 'video' ? imageStorageType : undefined,
        image_format: mediaType !== 'video' ? imageFormat : undefined,
        image_file_name: mediaType !== 'video' ? (imageFileName || undefined) : undefined,
        video_url: mediaType === 'video' ? videoUrl.trim() : undefined,
        video_loop: mediaType === 'video' ? videoLoop : undefined,
        video_storage_path: mediaType === 'video' ? (videoStoragePath || undefined) : undefined,
        video_storage_type: mediaType === 'video' ? videoStorageType : undefined,
        video_format: mediaType === 'video' ? videoFormat : undefined,
        destination_link: destinationLink.trim(),
        destination_type: destinationType,
        cta_text: ctaText.trim() || undefined,
        cta_text_hi: ctaTextHi.trim() || undefined,
        cta_text_ur: ctaTextUr.trim() || undefined,
        placement,
        start_date: startDate,
        end_date: endDate,
        monthly_rotation_slot: monthlyRotationSlot,
        scheduled_month: scheduledMonth,
        scheduled_year: scheduledYear,
        display_frequency: displayFrequency,
        duration_seconds: durationSeconds,
        status
      };

      if (editingAd) {
        const res = await supabaseDataService.updateAdvertisement(editingAd.id, payload, actorRole);
        if (res.success) {
          showMessage(
            res.warning ? 'warning' : 'success',
            res.warning
              ? `${tr('Advertisement updated.', 'विज्ञापन अपडेट किया गया।', 'اشتہار اپ ڈیٹ ہو گیا۔')} ${res.warning}`
              : tr('Advertisement updated and saved successfully.', 'विज्ञापन सफलतापूर्वक अपडेट और सहेजा गया।', 'اشتہار کامیابی کے ساتھ اپ ڈیٹ اور محفوظ کر دیا گیا۔')
          );
          setIsModalOpen(false);
          await loadAds();
        } else {
          setModalError(res.error || 'Failed to update advertisement.');
          focusModalFeedback();
        }
      } else {
        const res = await supabaseDataService.createAdvertisement(payload, actorRole);
        if (res.success) {
          showMessage(
            res.warning ? 'warning' : 'success',
            res.warning
              ? `${tr('Advertisement scheduled.', 'विज्ञापन शेड्यूल किया गया।', 'اشتہار شیڈول ہو گیا۔')} ${res.warning}`
              : tr('New advertisement scheduled and saved successfully.', 'नया विज्ञापन सफलतापूर्वक शेड्यूल और सहेजा गया।', 'نیا اشتہار کامیابی سے شامل اور محفوظ کر دیا گیا۔')
          );
          setIsModalOpen(false);
          await loadAds();
        } else {
          setModalError(res.error || 'Failed to create advertisement.');
          focusModalFeedback();
        }
      }
    } catch (err: any) {
      setModalError(err?.message || 'An unexpected error occurred while saving the advertisement.');
      focusModalFeedback();
    } finally {
      setIsSavingAd(false);
    }
  };

  const handleSaveAd = async (e: React.FormEvent) => {
    e.preventDefault();
    await submitAd(confirmOverlapOverride);
  };

  // Toggle Pause / Resume
  const handleToggleStatus = async (ad: Advertisement) => {
    const newStatus = ad.status === 'paused' ? 'active' : 'paused';
    const res = await supabaseDataService.updateAdvertisement(ad.id, { status: newStatus }, actorRole);
    if (res.success) {
      showMessage(
        'success',
        newStatus === 'active'
          ? tr('Advertisement activated.', 'विज्ञापन सक्रिय किया गया।', 'اشتہار فعال کر دیا گیا۔')
          : tr('Advertisement paused.', 'विज्ञापन रोका (Paused) गया।', 'اشتہار معطل (Paused) کر دیا گیا۔')
      );
      loadAds();
    } else {
      showMessage('error', res.error || 'Unable to update advertisement status.');
    }
  };

  // Delete Ad (inline confirmation, no window.confirm)
  const handleDeleteAd = async (ad: Advertisement) => {
    const res = await supabaseDataService.deleteAdvertisement(ad.id, actorRole);
    setConfirmDeleteId(null);
    if (res.success) {
      if (res.warning) {
        showMessage('warning', res.warning);
      } else {
        const cleanedInfo = res.cleaned_media_paths && res.cleaned_media_paths.length > 0
          ? tr(' and unreferenced cloud media cleaned up.', ' और असंबद्ध क्लाउड मीडिया भी सुरक्षित रूप से हटा दिया गया।', ' اور متعلقہ کلاؤڈ میڈیا فائل بھی محفوظ طریقے سے حذف کر دی گئی۔')
          : '';
        showMessage('success', tr('Advertisement deleted', 'विज्ञापन हटाया गया', 'اشتہار کامیابی سے حذف کر دیا گیا') + cleanedInfo);
      }
      loadAds();
    } else {
      showMessage('error', res.error || 'Failed to delete advertisement.');
    }
  };

  // Export local advertisements JSON backup safely before cloud migration
  const handleExportAdsBackup = () => {
    try {
      const json = supabaseDataService.exportLocalAdvertisementsBackup();
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `jamia-advertisements-backup-${todayKolkata}.json`;
      a.click();
      URL.revokeObjectURL(url);
      showMessage('success', tr('Advertisements JSON backup downloaded safely.', 'विज्ञापन JSON बैकअप सुरक्षित रूप से डाउनलोड हो गया।', 'اشتہارات کا JSON بیک اپ کامیابی سے ڈاؤن لوڈ ہو گیا۔'));
    } catch (err: any) {
      showMessage('error', err?.message || 'Failed to export advertisements backup.');
    }
  };

  // Explicitly migrate unsynced local/demo ads to Supabase when authenticated
  const handleMigrateLocalAdsToCloud = async (includeSampleAds: boolean) => {
    setIsMigratingLocalAds(true);
    try {
      const res = await supabaseDataService.migrateLocalAdvertisementsToSupabase(actorRole, { includeSampleAds });
      if (!res.success && res.error) {
        showMessage('error', res.error);
      } else if (res.needsMediaReupload.length > 0) {
        const names = res.needsMediaReupload.map(n => n.title).join(', ');
        showMessage(
          'warning',
          tr(
            `Migrated ${res.migratedCount} ad(s). Re-upload video file required for browser-only blob URL(s): ${names}`,
            `${res.migratedCount} विज्ञापन क्लाउड पर माइग्रेट किए गए। ब्राउज़र-ओनली ब्लॉब URL वाले विज्ञापनों के लिए वीडियो पुनः अपलोड करें: ${names}`,
            `${res.migratedCount} اشتہار(ات) کلاؤڈ پر منتقل ہو گئے۔ براؤزر-اونلی ویڈیو لنک کی وجہ سے ان اشتہارات کی ویڈیو دوبارہ اپلوڈ کریں: ${names}`
          )
        );
      } else {
        showMessage(
          'success',
          tr(
            `Successfully migrated ${res.migratedCount} local advertisement(s) to Supabase.`,
            `${res.migratedCount} स्थानीय विज्ञापन सफलतापूर्वक Supabase क्लाउड में माइग्रेट किए गए।`,
            `${res.migratedCount} مقامی اشتہار(ات) کامیابی سے Supabase کلاؤڈ میں محفوظ کر دیے گئے۔`
          )
        );
      }
      await loadAds();
    } finally {
      setIsMigratingLocalAds(false);
    }
  };

  // Open device file picker for image
  const handleTriggerImagePicker = () => {
    if (imageFileInputRef.current) {
      imageFileInputRef.current.value = '';
      imageFileInputRef.current.click();
    }
  };

  // Remove selected image inside form
  const handleRemoveImage = () => {
    setImageUrl('');
    setImageStoragePath('');
    setImageStorageType('local_preview');
    setImageFormat('unknown');
    setImageFileName('');
    setImageUploadNotice(null);
    setImageUploadError(null);
    setImagePreviewBroken(false);
    setModalError(null);
    if (imageFileInputRef.current) {
      imageFileInputRef.current.value = '';
    }
  };

  // Image file upload handler (JPG, JPEG, PNG, WEBP with Supabase Storage + local fallback)
  const handleImageFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    // Reset input value so re-selecting the same file always triggers onChange
    e.target.value = '';
    if (!file) return;

    setIsUploadingImage(true);
    setImageUploadNotice(null);
    setImageUploadError(null);
    setModalError(null);
    setImagePreviewBroken(false);

    try {
      const res = await supabaseDataService.uploadAdvertisementImage(file);
      if (res.success && res.file_url) {
        setImageUrl(res.file_url);
        setImageStoragePath(res.storage_path || '');
        setImageStorageType(res.storage_type);
        setImageFormat(res.format);
        setImageFileName(res.file_name);
        setImageUploadNotice(res.cloud_notice || tr('Image uploaded successfully.', 'छवि सफलतापूर्वक अपलोड हो गई।', 'تصویر کامیابی سے اپلوڈ ہو گئی۔'));
      } else {
        setImageUploadError(res.error || 'Image upload failed.');
      }
    } catch (err: any) {
      setImageUploadError(err?.message || 'Error uploading image.');
    } finally {
      setIsUploadingImage(false);
    }
  };

  // Video file upload handler (MP4 & WebM with Supabase Cloud Storage)
  const handleVideoFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    if (file.size > 100 * 1024 * 1024) {
      setVideoUploadError(tr('Video size must be under 100MB.', 'वीडियो का आकार 100 MB से कम होना चाहिए।', 'ویڈیو کا سائز ۱۰۰ ایم بی سے کم ہونا چاہیے۔'));
      return;
    }

    setIsUploadingVideo(true);
    setVideoUploadNotice(null);
    setVideoUploadError(null);
    setModalError(null);

    try {
      const res = await supabaseDataService.uploadAdvertisementVideo(file);
      if (res.success && res.file_url) {
        setVideoUrl(res.file_url);
        setVideoStoragePath(res.storage_path || '');
        setVideoStorageType(res.storage_type);
        setVideoFormat(res.format);
        setVideoUploadNotice(res.cloud_notice || tr('Video uploaded successfully.', 'वीडियो सफलतापूर्वक अपलोड हो गया।', 'ویڈیو کامیابی سے اپلوڈ ہو گئی۔'));
      } else {
        setVideoUploadError(res.error || 'Video upload failed.');
      }
    } catch (err: any) {
      setVideoUploadError(err?.message || 'Error uploading video.');
    } finally {
      setIsUploadingVideo(false);
    }
  };

  // Filtered ads for cards view
  const filteredAds = ads.filter(ad => {
    if (filterTab === 'active' && ad.status !== 'active') return false;
    if (filterTab === 'upcoming' && ad.status !== 'upcoming' && ad.status !== 'scheduled') return false;
    if (filterTab === 'paused' && ad.status !== 'paused') return false;
    if (filterTab === 'expired' && ad.status !== 'expired') return false;

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchTitle = ad.title.toLowerCase().includes(q) || (ad.title_hi && ad.title_hi.toLowerCase().includes(q)) || (ad.title_ur && ad.title_ur.includes(q));
      const matchDesc = ad.description.toLowerCase().includes(q) || (ad.description_hi && ad.description_hi.toLowerCase().includes(q)) || (ad.description_ur && ad.description_ur.includes(q));
      const matchPlacement = ad.placement.toLowerCase().includes(q);
      return matchTitle || matchDesc || matchPlacement;
    }
    return true;
  });

  // Calculate rotation periods for the schedule view
  const scheduleRotationPeriods = useMemo(() => {
    return getMonthlyRotationPeriods(scheduleYear, scheduleMonth);
  }, [scheduleYear, scheduleMonth]);

  // Ads mapped to the schedule view month
  const monthScheduledAds = useMemo(() => {
    const mStr = scheduleMonth < 10 ? `0${scheduleMonth}` : `${scheduleMonth}`;
    const prefix = `${scheduleYear}-${mStr}`;
    return ads.filter(a => {
      return (a.start_date && a.start_date.startsWith(prefix)) || 
             (a.end_date && a.end_date.startsWith(prefix)) ||
             (a.scheduled_month === scheduleMonth && (a.scheduled_year === scheduleYear || !a.scheduled_year));
    });
  }, [ads, scheduleYear, scheduleMonth]);

  // Analytics counts
  const totalAds = ads.length;
  const activeCount = ads.filter(a => a.status === 'active').length;
  const upcomingCount = ads.filter(a => a.status === 'upcoming' || a.status === 'scheduled').length;
  const totalImpressions = ads.reduce((sum, a) => sum + (a.impression_count || 0), 0);
  const totalClicks = ads.reduce((sum, a) => sum + (a.click_count || 0), 0);
  const overallCTR = calculateCTR(totalClicks, totalImpressions);

  const placementLabels: Record<AdPlacement, { en: string; hi: string; ur: string }> = {
    homepage_hero: { en: 'Homepage Hero', hi: 'होमपेज हीरो', ur: 'ہوم پیج ہیرو' },
    top_banner: { en: 'Top Banner', hi: 'टॉप बैनर', ur: 'ٹاپ بینر' },
    courses_section: { en: 'Courses Section', hi: 'पाठ्यक्रम अनुभाग', ur: 'کورسز سیکشن' },
    classes_directory: { en: 'Classes Directory', hi: 'कक्षा निर्देशिका', ur: 'کلاسوں کی فہرست' },
    notice_bar: { en: 'Notice Bar', hi: 'सूचना पट्टी', ur: 'نوٹس بار' },
    all: { en: 'All Placements', hi: 'सभी स्थान', ur: 'تمام مقامات' }
  };

  return (
    <div dir={direction} className={`space-y-6 ${fontClass}`}>
      {/* Header & President Authority Banner */}
      <div className="bg-gradient-to-r from-emerald-950 via-emerald-900 to-teal-950 rounded-2xl p-6 text-white shadow-xl relative overflow-hidden border border-emerald-700/40">
        <div className="absolute top-0 end-0 -me-16 -mt-16 w-64 h-64 bg-amber-400/10 rounded-full blur-3xl pointer-events-none" />
        
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-amber-400/20 border border-amber-300/30 rounded-full text-amber-200 text-xs font-medium mb-3">
              <Sparkles className="w-3.5 h-3.5 text-amber-300" />
              <span>{tr('Automatic Date-Wise Rotating Ad System (Asia/Kolkata)', 'स्वचालित तिथि-वार घूर्णी विज्ञापन प्रणाली (Asia/Kolkata)', 'نظامِ خودکار گردش: تاریخ وار (Asia/Kolkata)')}</span>
            </div>
            <h2 className="text-2xl md:text-3xl font-bold flex items-center gap-3">
              <Megaphone className="w-7 h-7 text-amber-300" />
              <span>{tr('Automatic Date-Wise Advertisement System', 'स्वचालित तिथि-वार विज्ञापन प्रणाली', 'خودکار تاریخ وار اشتہارات کا انتظام')}</span>
            </h2>
            <p className="text-emerald-100/90 text-sm mt-1 max-w-2xl leading-relaxed">
              {tr(
                '3-Period Monthly Rotation: (1–10), (11–20), and (21 to month end, 28/29/30/31). Custom date ranges, video ads, and automatic conflict detection.',
                '3-अवधि मासिक रोटेशन: (1–10), (11–20), और (21 से माह के अंत तक, 28/29/30/31)। कस्टम तिथियाँ, वीडियो विज्ञापन और टकराव की स्वतः पहचान।',
                'ماہانہ گردش کے ۳ باضابطہ ادوار: (۱ تا ۱۰)، (۱۱ تا ۲۰)، اور (۲۱ تا اختتامِ ماہ، ۲۸/۲۹/۳۰/۳۱ تاریخ)۔ ساتھ ہی کسٹم تاریخوں، ویڈیو اشتہارات اور تصادم کی فوری نشاندہی۔'
              )}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleExportAdsBackup}
              className="inline-flex items-center justify-center gap-2 px-4 py-3 bg-white/10 hover:bg-white/20 border border-white/25 text-white font-semibold text-xs sm:text-sm rounded-xl transition-all"
            >
              <Download className="w-4 h-4 text-amber-300 shrink-0" />
              <span>{tr('Export JSON Backup', 'JSON बैकअप डाउनलोड करें', 'JSON بیک اپ ڈاؤن لوڈ')}</span>
            </button>
            <button
              onClick={handleOpenCreate}
              className="inline-flex items-center justify-center gap-2 px-5 py-3 bg-amber-400 hover:bg-amber-300 text-slate-900 font-bold rounded-xl shadow-lg shadow-amber-400/20 transition-all hover:scale-105 active:scale-95"
            >
              <Plus className="w-5 h-5" />
              <span>{tr('+ Schedule New Ad', '+ नया विज्ञापन शेड्यूल करें', '+ نیا اشتہار شیڈول کریں')}</span>
            </button>
          </div>
        </div>

        {/* Quick Analytics & Timezone Info */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 mt-6 pt-5 border-t border-emerald-700/40">
          <div className="bg-emerald-950/50 rounded-xl p-3 border border-emerald-600/30">
            <div className="text-xs text-emerald-200/80">{tr('Total Ads', 'कुल विज्ञापन', 'کل اشتہارات')}</div>
            <div className="text-2xl font-bold text-white mt-0.5">{formatNumber(totalAds)}</div>
          </div>
          <div className="bg-emerald-950/50 rounded-xl p-3 border border-emerald-600/30">
            <div className="text-xs text-emerald-200/80">{tr('Currently Active', 'वर्तमान में सक्रिय', 'فی الوقت فعال')}</div>
            <div className="text-2xl font-bold text-emerald-300 mt-0.5">{formatNumber(activeCount)}</div>
          </div>
          <div className="bg-emerald-950/50 rounded-xl p-3 border border-emerald-600/30">
            <div className="text-xs text-emerald-200/80">{tr('Upcoming / Scheduled', 'आगामी / शेड्यूल्ड', 'مستقبل / شیڈول')}</div>
            <div className="text-2xl font-bold text-amber-300 mt-0.5">{formatNumber(upcomingCount)}</div>
          </div>
          <div className="bg-emerald-950/50 rounded-xl p-3 border border-emerald-600/30">
            <div className="text-xs text-emerald-200/80">{tr('Total Impressions', 'कुल दृश्य (Impressions)', 'کل مشاہدات (Impressions)')}</div>
            <div className="text-2xl font-bold text-sky-300 mt-0.5">{formatNumber(totalImpressions)}</div>
          </div>
          <div className="bg-emerald-950/50 rounded-xl p-3 border border-emerald-600/30 col-span-2 sm:col-span-1">
            <div className="text-xs text-emerald-200/80">{tr('Click-Through Rate', 'क्लिक दर (CTR)', 'کلک کی شرح (CTR)')}</div>
            <div className="text-2xl font-bold text-gold-300 mt-0.5">{overallCTR}%</div>
          </div>
        </div>
      </div>

      {/* Safe Preservation & Cloud Migration Banner for Local / Unsynced Ads */}
      {pendingLocalSummary.customCount > 0 && (
        <div className="bg-sky-50 border-2 border-sky-200 rounded-2xl p-4 shadow-sm text-sky-950 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <UploadCloud className="w-5 h-5 text-sky-700 shrink-0 mt-0.5" />
            <div className="text-xs space-y-0.5">
              <div className="font-bold text-sm">
                {tr(
                  `Local Browser Advertisements Preserved (${pendingLocalSummary.customCount} Unsynced)`,
                  `स्थानीय ब्राउज़र विज्ञापन सुरक्षित हैं (${pendingLocalSummary.customCount} असिंक)`,
                  `مقامی براؤزر اشتہارات محفوظ ہیں (${pendingLocalSummary.customCount} غیر منتقل شدہ)`
                )}
              </div>
              <p className="text-sky-800">
                {tr(
                  'Existing local ads are preserved so no data is lost when switching to Supabase. Download a JSON backup anytime or migrate them once signed in after the SQL migration.',
                  'आपके स्थानीय विज्ञापन सुरक्षित रखे गए हैं ताकि Supabase पर स्विच करते समय कोई डेटा न खोए। आप कभी भी JSON बैकअप डाउनलोड कर सकते हैं या माइग्रेट कर सकते हैं।',
                  'آپ کے مقامی اشتہارات محفوظ رکھے گئے ہیں تاکہ Supabase پر منتقلی کے دوران کوئی ڈیٹا ضائع نہ ہو۔ پہلے JSON بیک اپ ڈاؤن لوڈ کریں اور مائیگریشن کے بعد کلاؤڈ پر منتقل کریں۔'
                )}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleExportAdsBackup}
              className="px-3 py-1.5 bg-white hover:bg-sky-100 text-sky-900 border border-sky-300 rounded-xl text-xs font-bold transition-colors"
            >
              {tr('Export JSON Backup', 'JSON बैकअप डाउनलोड करें', 'JSON بیک اپ ڈاؤن لوڈ')}
            </button>
            <button
              type="button"
              disabled={isMigratingLocalAds}
              onClick={() => handleMigrateLocalAdsToCloud(false)}
              className="px-3.5 py-1.5 bg-sky-700 hover:bg-sky-800 disabled:opacity-60 text-white rounded-xl text-xs font-bold transition-colors shadow-sm"
            >
              {isMigratingLocalAds
                ? tr('Migrating...', 'माइग्रेट हो रहा है...', 'منتقلی جاری ہے...')
                : tr('Migrate Local Ads to Cloud', 'स्थानीय विज्ञापन क्लाउड में भेजें', 'Supabase میں منتقل کریں')}
            </button>
          </div>
        </div>
      )}

      {/* Scheduling Conflict Alert Banner */}
      {conflicts.length > 0 && (
        <div className="bg-amber-50 border-2 border-amber-300 rounded-2xl p-4 shadow-sm text-amber-900">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
            <div className="flex-1">
              <h4 className="font-bold text-sm">
                {tr('Scheduling Overlap Conflict Detected', 'शेड्यूल ओवरलैप टकराव का पता चला', 'انتباہ: تاریخوں میں تصادم کی نشاندہی (Scheduling Conflicts)')}
              </h4>
              <p className="text-xs text-amber-800 mt-0.5">
                {tr(
                  'The following advertisements have overlapping active date ranges in the same placement. Adjust their dates to prevent conflicts.',
                  'निम्नलिखित विज्ञापनों की तिथियाँ एक ही स्थान में ओवरलैप हो रही हैं। टकराव से बचने के लिए उनकी तिथियाँ समायोजित करें।',
                  'مندرجہ ذیل اشتہارات ایک ہی مقام پر ایک ہی وقت میں متصادم تاریخوں کے ساتھ شیڈول ہیں۔ براہ کرم تاریخوں میں تصحیح فرمائیں۔'
                )}
              </p>
              <div className="mt-2 space-y-1.5">
                {conflicts.map((c, idx) => (
                  <div key={idx} className="bg-white/90 px-3 py-1.5 rounded-lg border border-amber-200 text-xs flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold text-slate-800">
                      "{c.ad1Title}" ↔ "{c.ad2Title}"
                    </span>
                    <span className="text-[11px] font-mono text-amber-700 bg-amber-100 px-2 py-0.5 rounded">
                      {tr(`Overlap: ${c.overlapStart} to ${c.overlapEnd}`, `ओवरलैप: ${c.overlapStart} से ${c.overlapEnd}`, `تصادم کا دورانیہ: ${c.overlapStart} تا ${c.overlapEnd}`)}
                    </span>
                    <span className="text-[11px] font-bold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded">
                      {c.placement}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Action Flash Message */}
      {actionMessage && (
        <div className={`p-4 rounded-xl flex items-center gap-3 transition-all ${
          actionMessage.type === 'success' ? 'bg-emerald-50 border border-emerald-200 text-emerald-800' :
          actionMessage.type === 'warning' ? 'bg-amber-50 border border-amber-200 text-amber-800' :
          'bg-red-50 border border-red-200 text-red-800'
        }`}>
          {actionMessage.type === 'success' ? (
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          ) : actionMessage.type === 'warning' ? (
            <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0" />
          ) : (
            <AlertCircle className="w-5 h-5 text-red-600 shrink-0" />
          )}
          <span className="text-sm font-medium">{actionMessage.text}</span>
        </div>
      )}

      {/* Primary View Switcher Tabs (Cards vs Monthly Schedule vs Reports) */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-white p-2.5 rounded-2xl border border-slate-200 shadow-sm">
        <div className="flex flex-wrap items-center gap-1.5 bg-slate-100 p-1 rounded-xl w-full sm:w-auto min-w-0">
          <button
            onClick={() => setCurrentView('cards')}
            className={`flex-1 sm:flex-none px-2.5 sm:px-4 py-2 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-2 min-w-0 whitespace-normal leading-tight ${
              currentView === 'cards' 
                ? 'bg-emerald-900 text-white shadow' 
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <LayoutGrid className="w-4 h-4" />
            <span>{tr('Campaign Cards', 'विज्ञापन कार्ड', 'کارڈز ویو (Cards)')}</span>
          </button>

          <button
            onClick={() => setCurrentView('schedule')}
            className={`flex-1 sm:flex-none px-2.5 sm:px-4 py-2 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-2 min-w-0 whitespace-normal leading-tight ${
              currentView === 'schedule' 
                ? 'bg-emerald-900 text-white shadow' 
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <CalendarDays className="w-4 h-4" />
            <span>{tr('Monthly 3-Period Rotation', 'मासिक 3-अवधि रोटेशन', 'ماہانہ گردش شیڈول (۳ ادوار)')}</span>
          </button>

          <button
            onClick={() => setCurrentView('reports')}
            className={`flex-1 sm:flex-none px-2.5 sm:px-4 py-2 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-2 min-w-0 whitespace-normal leading-tight ${
              currentView === 'reports' 
                ? 'bg-emerald-900 text-white shadow' 
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <BarChart3 className="w-4 h-4" />
            <span>{tr('Performance Reports', 'प्रदर्शन रिपोर्ट', 'کارکردگی و رپورٹس')}</span>
          </button>
        </div>

        {/* Current Timezone Pill */}
        <div className="flex items-center gap-2 text-xs text-slate-500 font-mono px-3 py-1 bg-slate-50 rounded-lg border border-slate-200">
          <Clock className="w-3.5 h-3.5 text-emerald-700" />
          <span>{tr(`Local: ${todayKolkata} (${INSTITUTION_TIMEZONE})`, `स्थानीय: ${todayKolkata} (${INSTITUTION_TIMEZONE})`, `مقامی تاریخ: ${todayKolkata} (${INSTITUTION_TIMEZONE})`)}</span>
        </div>
      </div>

      {/* VIEW 1: CARDS VIEW WITH FILTERS */}
      {currentView === 'cards' && (
        <div className="space-y-4">
          {/* Sub Filters & Search */}
          <div className="bg-white rounded-xl p-4 shadow-sm border border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-2 overflow-x-auto w-full sm:w-auto">
              <button
                onClick={() => setFilterTab('all')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all ${
                  filterTab === 'all' ? 'bg-emerald-800 text-white shadow' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {tr(`All (${formatNumber(totalAds)})`, `सभी (${formatNumber(totalAds)})`, `تمام (${formatNumber(totalAds)})`)}
              </button>
              <button
                onClick={() => setFilterTab('active')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all ${
                  filterTab === 'active' ? 'bg-emerald-800 text-white shadow' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {tr(`Active (${formatNumber(activeCount)})`, `सक्रिय (${formatNumber(activeCount)})`, `فعال (${formatNumber(activeCount)})`)}
              </button>
              <button
                onClick={() => setFilterTab('upcoming')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all ${
                  filterTab === 'upcoming' ? 'bg-emerald-800 text-white shadow' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {tr(`Upcoming (${formatNumber(upcomingCount)})`, `आगामी (${formatNumber(upcomingCount)})`, `مستقبل / شیڈول (${formatNumber(upcomingCount)})`)}
              </button>
              <button
                onClick={() => setFilterTab('paused')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all ${
                  filterTab === 'paused' ? 'bg-emerald-800 text-white shadow' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {tr('Paused', 'रोका गया (Paused)', 'معطل (Paused)')}
              </button>
              <button
                onClick={() => setFilterTab('expired')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all ${
                  filterTab === 'expired' ? 'bg-emerald-800 text-white shadow' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {tr('Expired', 'समाप्त (Expired)', 'ختم شدہ (Expired)')}
              </button>
            </div>

            <div className="relative w-full sm:w-72">
              <Search className="w-4 h-4 text-slate-400 absolute start-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={tr('Search advertisement...', 'विज्ञापन खोजें...', 'اشتہار تلاش کریں...')}
                className="w-full ps-9 pe-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:bg-white"
              />
            </div>
          </div>

          {/* Advertisements Grid */}
          {loading ? (
            <div className="bg-white rounded-xl p-12 text-center text-slate-500 border border-slate-200">
              <div className="animate-spin w-8 h-8 border-4 border-emerald-600 border-t-transparent rounded-full mx-auto mb-3" />
              <p className="text-sm">{tr('Loading advertisements...', 'विज्ञापन लोड हो रहे हैं...', 'اشتہارات لوڈ ہو رہے ہیں...')}</p>
            </div>
          ) : filteredAds.length === 0 ? (
            <div className="bg-white rounded-xl p-12 text-center text-slate-500 border border-slate-200">
              <Megaphone className="w-12 h-12 text-slate-300 mx-auto mb-3" />
              <h3 className="text-base font-semibold text-slate-800 mb-1">
                {tr('No Advertisements Found', 'कोई विज्ञापन नहीं मिला', 'کوئی اشتہار نہیں ملا')}
              </h3>
              <p className="text-xs text-slate-500 max-w-sm mx-auto mb-4">
                {tr('No advertisements match your current filter.', 'आपकी वर्तमान खोज या फ़िल्टर से कोई विज्ञापन मेल नहीं खाता।', 'منتخب کردہ فلٹر کے مطابق کوئی اشتہار موجود نہیں ہے۔')}
              </p>
              <button
                onClick={handleOpenCreate}
                className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-800 text-white text-xs font-medium rounded-lg hover:bg-emerald-700"
              >
                <Plus className="w-4 h-4" />
                <span>{tr('Schedule Ad', 'विज्ञापन शेड्यूल करें', 'نیا اشتہار شیڈول کریں')}</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredAds.map((ad) => {
                const durationDays = calculateAdDurationDays(ad.start_date, ad.end_date);
                const adCtr = calculateCTR(ad.click_count, ad.impression_count);

                return (
                  <div 
                    key={ad.id}
                    className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm hover:shadow-md transition-all flex flex-col justify-between"
                  >
                    {/* Media Thumbnail */}
                    <div className="relative h-44 bg-slate-900 overflow-hidden group">
                      {ad.media_type === 'video' && ad.video_url ? (
                        <div className="w-full h-full relative">
                          <video
                            src={ad.video_url}
                            poster={ad.image_url}
                            muted
                            className="w-full h-full object-cover"
                          />
                          <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
                            <Video className="w-8 h-8 text-amber-300" />
                          </div>
                        </div>
                      ) : ad.image_url && !brokenCardImageIds[ad.id] ? (
                        <img
                          src={ad.image_url}
                          alt={ad.title}
                          onError={() => setBrokenCardImageIds(prev => ({ ...prev, [ad.id]: true }))}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        />
                      ) : (
                        <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-emerald-950 to-slate-900 text-amber-300/70 gap-1.5">
                          <ImageIcon className="w-8 h-8" />
                          <span className="text-[10px] font-medium text-slate-300">
                            {tr('Banner Image Unavailable', 'बैनर छवि उपलब्ध नहीं', 'بینر تصویر دستیاب نہیں')}
                          </span>
                        </div>
                      )}
                      <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/40 to-transparent" />

                      {/* Top Badges */}
                      <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2">
                        <span className={`px-2.5 py-1 rounded-full text-[11px] font-bold tracking-wide uppercase shadow ${
                          ad.status === 'active' 
                            ? 'bg-emerald-500 text-white' 
                            : ad.status === 'upcoming' || ad.status === 'scheduled'
                            ? 'bg-amber-500 text-white' 
                            : ad.status === 'paused'
                            ? 'bg-slate-600 text-white'
                            : 'bg-rose-600 text-white'
                        }`}>
                          {ad.status === 'active' ? tr('● Active', '● सक्रिय', '● فعال (Active)') : 
                           ad.status === 'upcoming' || ad.status === 'scheduled' ? tr('○ Upcoming', '○ आगामी', '○ شیڈول شدہ (Upcoming)') : 
                           ad.status === 'paused' ? tr('Paused', 'रोका गया', 'معطل (Paused)') :
                           tr('Expired', 'समाप्त', 'ختم شدہ (Expired)')}
                        </span>

                        <span className="px-2.5 py-1 rounded-full text-[11px] font-medium bg-black/60 backdrop-blur-md text-amber-200 border border-amber-400/30">
                          {placementLabels[ad.placement]?.[activeLang] || ad.placement}
                        </span>
                      </div>

                      {/* Rotation Slot Badge */}
                      {ad.monthly_rotation_slot && (
                        <div className="absolute top-12 start-3">
                          <span className="px-2 py-0.5 rounded-md bg-emerald-800/90 text-gold-300 text-[10px] font-bold border border-emerald-500/40 shadow">
                            {ad.monthly_rotation_slot === 1 ? 'Slot 1: 1–10' :
                             ad.monthly_rotation_slot === 2 ? 'Slot 2: 11–20' : 'Slot 3: 21–End'}
                          </span>
                        </div>
                      )}

                      {/* Bottom Title */}
                      <div className="absolute bottom-3 left-3 right-3">
                        <h4 className="text-white font-bold text-sm drop-shadow-md line-clamp-1">
                          {tr(ad.title, ad.title_hi || ad.title, ad.title_ur || ad.title)}
                        </h4>
                      </div>
                    </div>

                    {/* Content & Scheduling Details */}
                    <div className="p-4 flex-1 flex flex-col justify-between">
                      <div>
                        <p className="text-slate-600 text-xs line-clamp-2 leading-relaxed">
                          {tr(ad.description, ad.description_hi || ad.description, ad.description_ur || ad.description)}
                        </p>

                        <div className="mt-3 flex flex-wrap gap-2 text-[11px]">
                          <div className="inline-flex items-center gap-1 px-2.5 py-1 bg-slate-100 text-slate-700 rounded-lg">
                            <Calendar className="w-3.5 h-3.5 text-emerald-700" />
                            <span>{ad.start_date} → {ad.end_date}</span>
                          </div>

                          <div className="inline-flex items-center gap-1 px-2 py-1 bg-amber-50 text-amber-800 rounded-lg font-medium">
                            <Clock className="w-3.5 h-3.5 text-amber-600" />
                            <span>{formatNumber(durationDays)} {tr('days', 'दिन', 'دن')}</span>
                          </div>

                          {ad.media_type === 'video' && (
                            <div className="inline-flex items-center gap-1 px-2 py-1 bg-sky-50 text-sky-800 rounded-lg font-semibold">
                              <Video className="w-3.5 h-3.5 text-sky-600" />
                              <span>{tr('Video Ad', 'वीडियो विज्ञापन', 'ویڈیو اشتہار')}</span>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Performance Bar & Actions */}
                      <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-3 text-xs text-slate-500">
                          <span className="flex items-center gap-1" title="Impressions">
                            <Eye className="w-3.5 h-3.5 text-slate-400" />
                            <span className="font-semibold text-slate-700">{formatNumber(ad.impression_count || 0)}</span>
                          </span>
                          <span className="flex items-center gap-1" title="Clicks">
                            <MousePointerClick className="w-3.5 h-3.5 text-slate-400" />
                            <span className="font-semibold text-slate-700">{formatNumber(ad.click_count || 0)}</span>
                          </span>
                          <span className="text-[10px] bg-slate-100 px-1.5 py-0.5 rounded font-mono font-bold text-emerald-800">
                            {adCtr}% CTR
                          </span>
                        </div>

                        <div className="flex items-center gap-1.5">
                          <button
                            onClick={() => setPreviewAd(ad)}
                            className="p-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs transition-colors"
                            title="Live Preview"
                          >
                            <Eye className="w-4 h-4 text-emerald-700" />
                          </button>

                          <button
                            onClick={() => handleToggleStatus(ad)}
                            className={`p-1.5 rounded-lg text-xs font-medium border transition-colors ${
                              ad.status === 'paused' 
                                ? 'bg-emerald-50 border-emerald-200 text-emerald-700 hover:bg-emerald-100' 
                                : 'bg-amber-50 border-amber-200 text-amber-700 hover:bg-amber-100'
                            }`}
                            title={ad.status === 'paused' ? 'Resume Ad' : 'Pause Ad'}
                          >
                            {ad.status === 'paused' ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
                          </button>

                          <button
                            onClick={() => handleOpenEdit(ad)}
                            className="p-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs transition-colors"
                            title="Edit Ad"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>

                          {confirmDeleteId === ad.id ? (
                            <div className="flex items-center gap-1 bg-red-50 border border-red-200 rounded-lg px-1.5 py-0.5">
                              <button
                                type="button"
                                onClick={() => handleDeleteAd(ad)}
                                className="px-1.5 py-0.5 bg-red-600 hover:bg-red-700 text-white rounded text-[10px] font-bold"
                              >
                                {tr('Confirm', 'पुष्टि करें', 'حذف کریں')}
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                className="px-1.5 py-0.5 bg-white text-slate-600 rounded text-[10px] border border-slate-200"
                              >
                                {tr('Cancel', 'रद्द करें', 'نہیں')}
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(ad.id)}
                              className="p-1.5 bg-red-50 hover:bg-red-100 text-red-600 rounded-lg text-xs transition-colors"
                              title="Delete Ad"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* VIEW 2: MONTHLY ROTATION SCHEDULE VIEW (1–10, 11–20, 21–End of Month) */}
      {currentView === 'schedule' && (
        <div className="space-y-6">
          {/* Month & Year Navigation Header */}
          <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center shrink-0">
                <CalendarDays className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-bold text-lg text-slate-900">
                  {tr(
                    `${getMonthName(scheduleMonth)} ${scheduleYear} Rotation Schedule`,
                    `${getMonthName(scheduleMonth)} ${scheduleYear} रोटेशन शेड्यूल`,
                    `${getMonthNameUr(scheduleMonth)} ${scheduleYear} کا خودکار گردش شیڈول`
                  )}
                </h3>
                <p className="text-xs text-slate-500">
                  {tr(
                    `Total calendar days: ${scheduleRotationPeriods.daysInMonth} days (Standard 3-Period Rotation)`,
                    `कुल कैलेंडर दिन: ${scheduleRotationPeriods.daysInMonth} दिन (मानक 3-अवधि रोटेशन)`,
                    `اس ماہ کے کل ایام: ${scheduleRotationPeriods.daysInMonth} دن (۳ معیاری گردش ادوار)`
                  )}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <select
                value={scheduleMonth}
                onChange={(e) => setScheduleMonth(Number(e.target.value))}
                className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold focus:ring-2 focus:ring-emerald-600"
              >
                {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
                  <option key={m} value={m}>
                    {getMonthName(m)} ({getMonthNameUr(m)})
                  </option>
                ))}
              </select>

              <select
                value={scheduleYear}
                onChange={(e) => setScheduleYear(Number(e.target.value))}
                className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold focus:ring-2 focus:ring-emerald-600"
              >
                <option value={2026}>2026</option>
                <option value={2027}>2027</option>
                <option value={2028}>2028 (Leap Year)</option>
              </select>
            </div>
          </div>

          {/* 3 Standard Monthly Rotation Slots Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Slot 1: 1st to 10th */}
            <div className="bg-white rounded-2xl border-2 border-emerald-500/30 p-5 shadow-sm space-y-3">
              <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                <span className="px-2.5 py-1 bg-emerald-100 text-emerald-900 font-bold rounded-lg text-xs">
                  {tr('Slot 1 (10 Days)', 'स्लॉट 1 (10 दिन)', 'دورانیہ ۱ (۱۰ دن)')}
                </span>
                <span className="font-mono text-xs font-bold text-slate-700">
                  {scheduleRotationPeriods.slot1.startDate} → {scheduleRotationPeriods.slot1.endDate}
                </span>
              </div>
              <h4 className="font-bold text-sm text-slate-900">
                {isUrdu ? scheduleRotationPeriods.slot1.labelUr : scheduleRotationPeriods.slot1.labelEn}
              </h4>
              <p className="text-xs text-slate-500">
                {tr('First 10 days of the month: 1st to 10th', 'माह के पहले 10 दिन: 1 से 10 तारीख', 'ماہ کا پہلا ۱۰ روزہ دورانیہ: ۱ تا ۱۰ تاریخ')}
              </p>

              {/* Ads scheduled in Slot 1 */}
              <div className="pt-2 space-y-2">
                {monthScheduledAds.filter(a => a.start_date <= scheduleRotationPeriods.slot1.endDate && a.end_date >= scheduleRotationPeriods.slot1.startDate).map(ad => (
                  <div key={ad.id} className="p-2.5 bg-slate-50 rounded-xl border border-slate-200 text-xs">
                    <div className="flex items-center justify-between gap-1 mb-1">
                      <span className="font-bold text-slate-900 truncate">{tr(ad.title, ad.title_hi || ad.title, ad.title_ur || ad.title)}</span>
                      <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold uppercase ${
                        ad.status === 'active' ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-700'
                      }`}>
                        {ad.status}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-500 flex items-center justify-between">
                      <span>{ad.placement}</span>
                      <span>{ad.start_date} → {ad.end_date}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Slot 2: 11th to 20th */}
            <div className="bg-white rounded-2xl border-2 border-amber-500/30 p-5 shadow-sm space-y-3">
              <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                <span className="px-2.5 py-1 bg-amber-100 text-amber-900 font-bold rounded-lg text-xs">
                  {tr('Slot 2 (10 Days)', 'स्लॉट 2 (10 दिन)', 'دورانیہ ۲ (۱۰ دن)')}
                </span>
                <span className="font-mono text-xs font-bold text-slate-700">
                  {scheduleRotationPeriods.slot2.startDate} → {scheduleRotationPeriods.slot2.endDate}
                </span>
              </div>
              <h4 className="font-bold text-sm text-slate-900">
                {isUrdu ? scheduleRotationPeriods.slot2.labelUr : scheduleRotationPeriods.slot2.labelEn}
              </h4>
              <p className="text-xs text-slate-500">
                {tr('Second 10 days of the month: 11th to 20th', 'माह के दूसरे 10 दिन: 11 से 20 तारीख', 'ماہ کا دوسرا ۱۰ روزہ دورانیہ: ۱۱ تا ۲۰ تاریخ')}
              </p>

              {/* Ads scheduled in Slot 2 */}
              <div className="pt-2 space-y-2">
                {monthScheduledAds.filter(a => a.start_date <= scheduleRotationPeriods.slot2.endDate && a.end_date >= scheduleRotationPeriods.slot2.startDate).map(ad => (
                  <div key={ad.id} className="p-2.5 bg-slate-50 rounded-xl border border-slate-200 text-xs">
                    <div className="flex items-center justify-between gap-1 mb-1">
                      <span className="font-bold text-slate-900 truncate">{tr(ad.title, ad.title_hi || ad.title, ad.title_ur || ad.title)}</span>
                      <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold uppercase ${
                        ad.status === 'active' ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-700'
                      }`}>
                        {ad.status}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-500 flex items-center justify-between">
                      <span>{ad.placement}</span>
                      <span>{ad.start_date} → {ad.end_date}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Slot 3: 21st to End of Month (28, 29, 30, 31) */}
            <div className="bg-white rounded-2xl border-2 border-sky-500/30 p-5 shadow-sm space-y-3">
              <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                <span className="px-2.5 py-1 bg-sky-100 text-sky-900 font-bold rounded-lg text-xs">
                  {tr(`Slot 3 (${scheduleRotationPeriods.daysInMonth - 20} Days)`, `स्लॉट 3 (${scheduleRotationPeriods.daysInMonth - 20} दिन)`, `دورانیہ ۳ (${scheduleRotationPeriods.daysInMonth - 20} دن)`)}
                </span>
                <span className="font-mono text-xs font-bold text-slate-700">
                  {scheduleRotationPeriods.slot3.startDate} → {scheduleRotationPeriods.slot3.endDate}
                </span>
              </div>
              <h4 className="font-bold text-sm text-slate-900">
                {isUrdu ? scheduleRotationPeriods.slot3.labelUr : scheduleRotationPeriods.slot3.labelEn}
              </h4>
              <p className="text-xs text-slate-500">
                {tr(
                  `Final period: 21st to ${scheduleRotationPeriods.daysInMonth}th (Calculated last calendar day)`,
                  `अंतिम अवधि: 21 से ${scheduleRotationPeriods.daysInMonth} तारीख (माह का अंतिम दिन)`,
                  `ماہ کا آخری دورانیہ: ۲۱ تا ${scheduleRotationPeriods.daysInMonth} تاریخ (خودکار آخری دن)`
                )}
              </p>

              {/* Ads scheduled in Slot 3 */}
              <div className="pt-2 space-y-2">
                {monthScheduledAds.filter(a => a.start_date <= scheduleRotationPeriods.slot3.endDate && a.end_date >= scheduleRotationPeriods.slot3.startDate).map(ad => (
                  <div key={ad.id} className="p-2.5 bg-slate-50 rounded-xl border border-slate-200 text-xs">
                    <div className="flex items-center justify-between gap-1 mb-1">
                      <span className="font-bold text-slate-900 truncate">{tr(ad.title, ad.title_hi || ad.title, ad.title_ur || ad.title)}</span>
                      <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold uppercase ${
                        ad.status === 'active' ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-700'
                      }`}>
                        {ad.status}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-500 flex items-center justify-between">
                      <span>{ad.placement}</span>
                      <span>{ad.start_date} → {ad.end_date}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* VIEW 3: PERFORMANCE REPORTS & ANALYTICS */}
      {currentView === 'reports' && (
        <div className="space-y-6">
          <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-bold text-lg text-slate-900">
                  {tr('Advertisement Performance Reports', 'विज्ञापन प्रदर्शन रिपोर्ट', 'اشتہارات کی کارکردگی اور کلک رپورٹس')}
                </h3>
                <p className="text-xs text-slate-500">
                  {tr('Impressions, Click-Through Rate (CTR) and active durations', 'इंप्रेशन, क्लिक दर (CTR) और सक्रिय अवधि का विश्लेषण', 'مشاہدات، کلک کی شرح (CTR) اور فعال دورانیے کا شفاف تجزیہ')}
                </p>
              </div>

              <div className="px-3 py-1 bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-full text-xs font-bold flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-700" />
                <span>{tr('Verified Institutional Tracking', 'सत्यापित संस्थागत ट्रैकिंग', 'مصدقہ ادارہ جاتی ٹریکنگ')}</span>
              </div>
            </div>

            {/* Reports Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-start text-xs">
                <thead className="bg-slate-50 text-slate-600 uppercase tracking-wider text-[11px] border-y border-slate-200">
                  <tr>
                    <th className="py-3 px-4">{tr('Advertisement', 'विज्ञापन', 'اشتہار')}</th>
                    <th className="py-3 px-4">{tr('Placement', 'स्थान (Placement)', 'مقام (Placement)')}</th>
                    <th className="py-3 px-4">{tr('Schedule Range', 'अवधि (तिथि)', 'دورانیہ (تاریخ)')}</th>
                    <th className="py-3 px-4 text-center">{tr('Duration', 'सक्रिय दिन', 'فعال ایام')}</th>
                    <th className="py-3 px-4 text-end">{tr('Impressions', 'दृश्य (Views)', 'مشاہدات (Views)')}</th>
                    <th className="py-3 px-4 text-end">{tr('Clicks', 'क्लिक (Clicks)', 'کلکس (Clicks)')}</th>
                    <th className="py-3 px-4 text-end">{tr('CTR %', 'CTR %', 'شرح (CTR)')}</th>
                    <th className="py-3 px-4 text-center">{tr('Status', 'स्थिति', 'کیفیت')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {ads.map((ad) => {
                    const days = calculateAdDurationDays(ad.start_date, ad.end_date);
                    const ctr = calculateCTR(ad.click_count, ad.impression_count);

                    return (
                      <tr key={ad.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-3 px-4 font-bold text-slate-900 max-w-[200px] truncate">
                          {tr(ad.title, ad.title_hi || ad.title, ad.title_ur || ad.title)}
                        </td>
                        <td className="py-3 px-4 text-slate-600 font-medium">{placementLabels[ad.placement]?.[activeLang] || ad.placement}</td>
                        <td className="py-3 px-4 font-mono text-slate-700">{ad.start_date} → {ad.end_date}</td>
                        <td className="py-3 px-4 text-center font-bold text-slate-700">{formatNumber(days)} {tr('days', 'दिन', 'دن')}</td>
                        <td className="py-3 px-4 text-end font-mono font-bold text-slate-900">{formatNumber(ad.impression_count || 0)}</td>
                        <td className="py-3 px-4 text-end font-mono font-bold text-emerald-800">{formatNumber(ad.click_count || 0)}</td>
                        <td className="py-3 px-4 text-end font-mono font-bold text-gold-700">{ctr}%</td>
                        <td className="py-3 px-4 text-center">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                            ad.status === 'active' ? 'bg-emerald-100 text-emerald-800' : 
                            ad.status === 'upcoming' || ad.status === 'scheduled' ? 'bg-amber-100 text-amber-800' : 
                            'bg-slate-100 text-slate-600'
                          }`}>
                            {ad.status}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* CREATE / EDIT MODAL */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div dir={direction} className={`bg-white rounded-2xl max-w-2xl w-full p-6 shadow-2xl border border-slate-200 relative my-8 ${fontClass}`}>
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <Megaphone className="w-5 h-5 text-emerald-700" />
                <span>
                  {editingAd 
                    ? tr('Edit Advertisement Schedule', 'विज्ञापन समय-सारणी संपादित करें', 'اشتہار کی ترتیبات میں ترمیم') 
                    : tr('Schedule New Advertisement', 'नया विज्ञापन शेड्यूल करें', 'نیا خودکار اشتہار شیڈول فرمائیں')}
                </span>
              </h3>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveAd} noValidate className="space-y-4 mt-4 max-h-[75vh] overflow-y-auto pe-1">
              {/* Preset: Standard 3-Period Monthly Rotation Buttons */}
              <div className="bg-emerald-50/70 p-3.5 rounded-xl border border-emerald-200/80 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-emerald-950 flex items-center gap-1.5">
                    <RotateCcw className="w-4 h-4 text-emerald-700" />
                    <span>{tr('3-Period Monthly Rotation Presets:', '3-अवधि मासिक रोटेशन प्रीसेट:', 'ماہانہ گردش کے ۳ ادوار (1-Click Presets):')}</span>
                  </span>
                  <span className="text-[11px] font-mono text-emerald-800 font-bold">
                    {getMonthName(scheduledMonth)} {scheduledYear} ({formatNumber(getDaysInMonth(scheduledYear, scheduledMonth))} {tr('days', 'दिन', 'دن')})
                  </span>
                </div>
                
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => applyRotationSlotPreset(1)}
                    className={`py-1.5 px-2 rounded-lg text-xs font-bold transition-all border ${
                      monthlyRotationSlot === 1 
                        ? 'bg-emerald-800 text-white border-emerald-900 shadow-sm' 
                        : 'bg-white hover:bg-emerald-100/70 text-emerald-900 border-emerald-200'
                    }`}
                  >
                    {tr('Slot 1: 1st–10th', 'स्लॉट 1: 1–10', 'دورانیہ ۱ (۱ تا ۱۰)')}
                  </button>
                  <button
                    type="button"
                    onClick={() => applyRotationSlotPreset(2)}
                    className={`py-1.5 px-2 rounded-lg text-xs font-bold transition-all border ${
                      monthlyRotationSlot === 2 
                        ? 'bg-emerald-800 text-white border-emerald-900 shadow-sm' 
                        : 'bg-white hover:bg-emerald-100/70 text-emerald-900 border-emerald-200'
                    }`}
                  >
                    {tr('Slot 2: 11th–20th', 'स्लॉट 2: 11–20', 'دورانیہ ۲ (۱۱ تا ۲۰)')}
                  </button>
                  <button
                    type="button"
                    onClick={() => applyRotationSlotPreset(3)}
                    className={`py-1.5 px-2 rounded-lg text-xs font-bold transition-all border ${
                      monthlyRotationSlot === 3 
                        ? 'bg-emerald-800 text-white border-emerald-900 shadow-sm' 
                        : 'bg-white hover:bg-emerald-100/70 text-emerald-900 border-emerald-200'
                    }`}
                  >
                    {tr(`Slot 3: 21st–${getDaysInMonth(scheduledYear, scheduledMonth)}th`, `स्लॉट 3: 21–${getDaysInMonth(scheduledYear, scheduledMonth)}`, `دورانیہ ۳ (۲۱ تا ${getDaysInMonth(scheduledYear, scheduledMonth)})`)}
                  </button>
                </div>
              </div>

              {/* Title EN, HI & UR */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {tr('Title (English) *', 'शीर्षक (अंग्रेज़ी) *', 'عنوان (انگریزی) *')}
                  </label>
                  <input
                    type="text"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g. Autumn Admissions 2026"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs focus:ring-2 focus:ring-emerald-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {tr('Title (Hindi)', 'शीर्षक (हिन्दी)', 'عنوان (ہندی میں)')}
                  </label>
                  <input
                    type="text"
                    value={titleHi}
                    onChange={(e) => setTitleHi(e.target.value)}
                    placeholder="उदा. शरद प्रवेश 2026"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs font-hindi focus:ring-2 focus:ring-emerald-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {tr('Title (Urdu)', 'शीर्षक (उर्दू)', 'عنوان (اردو میں)')}
                  </label>
                  <input
                    type="text"
                    value={titleUr}
                    onChange={(e) => setTitleUr(e.target.value)}
                    dir="rtl"
                    placeholder="مثلاً: داخلہ جات کا باضابطہ آغاز"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs font-urdu focus:ring-2 focus:ring-emerald-600 focus:outline-none text-right"
                  />
                </div>
              </div>

              {/* Description EN, HI & UR */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {tr('Description (English) *', 'विवरण (अंग्रेज़ी) *', 'تفصیل (انگریزی) *')}
                  </label>
                  <textarea
                    rows={2}
                    required
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs focus:ring-2 focus:ring-emerald-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {tr('Description (Hindi)', 'विवरण (हिन्दी)', 'تفصیل (ہندی میں)')}
                  </label>
                  <textarea
                    rows={2}
                    value={descriptionHi}
                    onChange={(e) => setDescriptionHi(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs font-hindi focus:ring-2 focus:ring-emerald-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {tr('Description (Urdu)', 'विवरण (उर्दू)', 'تفصیل (اردو میں)')}
                  </label>
                  <textarea
                    rows={2}
                    value={descriptionUr}
                    onChange={(e) => setDescriptionUr(e.target.value)}
                    dir="rtl"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs font-urdu focus:ring-2 focus:ring-emerald-600 focus:outline-none text-right"
                  />
                </div>
              </div>

              {/* Media Type & Assets */}
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-4">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-800">
                    {tr('Advertisement Media Type:', 'विज्ञापन मीडिया प्रकार:', 'اشتہار میڈیا کی قسم:')}
                  </label>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setMediaType('image');
                        setModalError(null);
                      }}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all flex items-center gap-1.5 ${
                        mediaType !== 'video' ? 'bg-emerald-800 text-white shadow' : 'bg-white border text-slate-700'
                      }`}
                    >
                      <ImageIcon className="w-3.5 h-3.5" />
                      <span>{tr('Image / Banner', 'छवि / बैनर', 'تصویر / بینر')}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMediaType('video');
                        setModalError(null);
                      }}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all flex items-center gap-1.5 ${
                        mediaType === 'video' ? 'bg-emerald-800 text-white shadow' : 'bg-white border text-slate-700'
                      }`}
                    >
                      <Video className="w-3.5 h-3.5" />
                      <span>{tr('Video Advertisement', 'वीडियो विज्ञापन', 'ویڈیو اشتہار (Video)')}</span>
                    </button>
                  </div>
                </div>

                {/* IMAGE / BANNER UPLOAD, URL & IMMEDIATE PREVIEW */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <label className="block text-xs font-semibold text-slate-700">
                      {mediaType === 'video' 
                        ? tr('Video Poster Image (Optional)', 'वीडियो पोस्टर छवि (वैकल्पिक)', 'پوسٹر تصویر (Video Poster - Optional)')
                        : tr('Banner Image (JPG, JPEG, PNG, WEBP) *', 'बैनर छवि (JPG, JPEG, PNG, WEBP) *', 'بینر تصویر (JPG / JPEG / PNG / WEBP) *')}
                    </label>
                    <span className="text-[10px] text-slate-500 font-mono">
                      {tr('Max 10 MB • JPG, JPEG, PNG, WEBP', 'अधिकतम 10 MB • JPG, PNG, WEBP', 'زیادہ سے زیادہ 10 MB')}
                    </span>
                  </div>

                  {/* Hidden Image File Input */}
                  <input
                    ref={imageFileInputRef}
                    type="file"
                    accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                    disabled={isUploadingImage}
                    onChange={handleImageFileUpload}
                    className="hidden"
                    data-testid="ad-image-file-input"
                  />

                  {/* Upload Box + Choose Image Button */}
                  <div className="bg-white p-3 rounded-xl border-2 border-dashed border-emerald-300 hover:border-emerald-500 transition-colors flex flex-col sm:flex-row items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="p-2.5 rounded-xl bg-emerald-50 text-emerald-700">
                        <ImageIcon className="w-5 h-5" />
                      </div>
                      <div>
                        <div className="text-xs font-bold text-slate-800">
                          {imageFileName
                            ? imageFileName
                            : tr('Upload JPG, JPEG, PNG or WEBP Image', 'JPG, JPEG, PNG या WEBP छवि अपलोड करें', 'تصویر / بینر فائل اپلوڈ فرمائیں')}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {tr(
                            'Uploads to configured Supabase Storage when available',
                            'कॉन्फ़िगर होने पर Supabase Storage में सुरक्षित रूप से सहेजा जाता है',
                            'دستیاب ہونے پر Supabase Cloud Storage میں محفوظ کیا جائے گا'
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 w-full sm:w-auto">
                      <button
                        type="button"
                        onClick={handleTriggerImagePicker}
                        disabled={isUploadingImage}
                        data-testid="choose-image-btn"
                        className="flex-1 sm:flex-none px-4 py-2 bg-emerald-800 hover:bg-emerald-700 disabled:opacity-60 text-white text-xs font-bold rounded-xl cursor-pointer flex items-center justify-center gap-1.5 shadow transition-all shrink-0"
                      >
                        <UploadCloud className="w-4 h-4" />
                        <span>
                          {isUploadingImage
                            ? tr('Uploading...', 'अपलोड हो रहा है...', 'اپلوڈ جاری ہے...')
                            : imageUrl
                              ? tr('Replace Image', 'छवि बदलें', 'تصویر تبدیل کریں')
                              : tr('Choose Image', 'छवि चुनें', 'تصویر منتخب کریں')}
                        </span>
                      </button>

                      {imageUrl && (
                        <button
                          type="button"
                          onClick={handleRemoveImage}
                          data-testid="remove-image-btn"
                          className="px-3 py-2 bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 text-xs font-bold rounded-xl flex items-center justify-center gap-1 transition-all shrink-0"
                          title={tr('Remove Image', 'छवि हटाएँ', 'تصویر ہٹائیں')}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>{tr('Remove', 'हटाएँ', 'ہٹائیں')}</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Image Upload Error Message */}
                  {imageUploadError && (
                    <div className="p-2.5 rounded-lg bg-red-50 border border-red-200 text-red-800 text-xs flex items-center gap-2">
                      <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
                      <span className="flex-1">{imageUploadError}</span>
                    </div>
                  )}

                  {/* Image Storage Status Notice (Honest cloud vs local feedback) */}
                  {imageUploadNotice && (
                    <div className={`p-2.5 rounded-lg border text-xs flex items-center gap-2 ${
                      imageStorageType === 'cloud'
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                        : 'bg-amber-50 border-amber-200 text-amber-800'
                    }`}>
                      {imageStorageType === 'cloud' ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      ) : (
                        <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                      )}
                      <span className="flex-1">{imageUploadNotice}</span>
                    </div>
                  )}

                  {/* Direct Image URL Input */}
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      {tr('Or Direct Image URL (HTTPS / Uploaded URL):', 'या सीधा छवि URL (HTTPS / अपलोड किया गया URL):', 'یا تصویر کا براہِ راست لنک (Image URL):')}
                    </label>
                    <input
                      type="text"
                      value={imageUrl.startsWith('data:image/') ? '' : imageUrl}
                      onChange={(e) => {
                        setImageUrl(e.target.value);
                        setImageStorageType('external_url');
                        setImageStoragePath('');
                        setImageFileName('');
                        setImageUploadNotice(null);
                        setImageUploadError(null);
                        setImagePreviewBroken(false);
                        setModalError(null);
                      }}
                      placeholder={
                        imageUrl.startsWith('data:image/')
                          ? tr('Uploaded image attached (or paste a direct HTTPS image URL)', 'अपलोड की गई छवि संलग्न है (या सीधा HTTPS URL पेस्ट करें)', 'اپلوڈ شدہ تصویر فعال ہے (لنک کے لیے نئی URL درج کریں)')
                          : 'https://images.unsplash.com/photo-...'
                      }
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs focus:ring-2 focus:ring-emerald-600 focus:outline-none font-mono"
                    />
                  </div>

                  {/* LIVE IMAGE / BANNER PREVIEW INSIDE THE FORM */}
                  {imageUrl.trim() && mediaType !== 'video' && (
                    <div className="p-3 bg-slate-900 rounded-xl border border-amber-500/40 text-white space-y-2.5" data-testid="ad-image-preview-box">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-amber-300 flex items-center gap-1.5">
                          <Eye className="w-3.5 h-3.5" />
                          <span>{tr('Live Banner Image Preview:', 'सहेजने से पहले लाइव बैनर पूर्वावलोकन:', 'محفوظ کرنے سے پہلے بینر تصویر کا پریویو:')}</span>
                        </span>
                        <div className="flex items-center gap-1.5">
                          {imageFormat !== 'unknown' && (
                            <span className="px-2 py-0.5 rounded text-[10px] bg-slate-800 text-slate-200 font-mono uppercase">
                              {imageFormat}
                            </span>
                          )}
                          <span className={`px-2 py-0.5 rounded text-[10px] font-mono ${
                            imageStorageType === 'cloud'
                              ? 'bg-emerald-800 text-emerald-200'
                              : imageStorageType === 'external_url'
                                ? 'bg-sky-800 text-sky-200'
                                : 'bg-amber-800/80 text-amber-200'
                          }`}>
                            {imageStorageType === 'cloud'
                              ? 'Cloud Storage'
                              : imageStorageType === 'external_url'
                                ? 'External URL'
                                : imageStorageType === 'storage_error_fallback'
                                  ? 'Local Fallback'
                                  : 'Local Preview'}
                          </span>
                        </div>
                      </div>

                      <div className="relative rounded-lg overflow-hidden bg-slate-950 border border-slate-700 max-h-52 flex items-center justify-center">
                        {!imagePreviewBroken ? (
                          <img
                            src={imageUrl}
                            alt={title || 'Advertisement banner preview'}
                            onLoad={() => setImagePreviewBroken(false)}
                            onError={() => setImagePreviewBroken(true)}
                            className="w-full max-h-52 object-contain"
                          />
                        ) : (
                          <div className="p-6 text-center text-rose-300 text-xs flex flex-col items-center gap-2">
                            <AlertCircle className="w-6 h-6 text-rose-400" />
                            <span>
                              {tr(
                                'Unable to load image preview. Please upload a valid JPG, JPEG, PNG, or WEBP file or verify the URL.',
                                'छवि पूर्वावलोकन लोड नहीं हो सका। कृपया मान्य JPG, PNG या WEBP फ़ाइल अपलोड करें या URL जाँचें।',
                                'یہ تصویر لوڈ نہیں ہو سکی۔ براہ کرم درست JPG/JPEG/PNG/WEBP فائل اپلوڈ کریں یا URL چیک کریں۔'
                              )}
                            </span>
                          </div>
                        )}
                      </div>

                      <div className="flex items-center justify-between gap-2 pt-1 text-[11px] text-slate-300">
                        <span className="truncate">
                          {title.trim() ? title.trim() : tr('Advertisement title preview', 'विज्ञापन शीर्षक पूर्वावलोकन', 'اشتہار کا عنوان یہاں ظاہر ہوگا')}
                        </span>
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={handleTriggerImagePicker}
                            className="px-2.5 py-1 bg-white/10 hover:bg-white/20 text-white rounded-md text-[11px] font-semibold transition-colors"
                          >
                            {tr('Replace', 'बदलें', 'تبدیل کریں')}
                          </button>
                          <button
                            type="button"
                            onClick={handleRemoveImage}
                            className="px-2.5 py-1 bg-rose-500/20 hover:bg-rose-500/30 text-rose-200 rounded-md text-[11px] font-semibold transition-colors"
                          >
                            {tr('Remove', 'हटाएँ', 'ہٹائیں')}
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* VIDEO SPECIFIC MANAGEMENT: File Upload, Cloud Storage, Loop, Controls & Live Preview */}
                {mediaType === 'video' && (
                  <div className="space-y-3 pt-3 border-t border-slate-200">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                        <FileVideo className="w-4 h-4 text-emerald-700" />
                        <span>{tr('Video File & Cloud Storage (MP4 / WebM):', 'वीडियो फ़ाइल और क्लाउड स्टोरेज (MP4 / WebM):', 'ویڈیو فائل و کلاؤڈ اسٹوریج (MP4 / WebM):')}</span>
                      </span>
                      <span className="text-[10px] text-slate-500 font-mono">
                        {tr('Max size: 100 MB • MP4 & WebM', 'अधिकतम आकार: 100 MB • MP4 और WebM', 'زیادہ سے زیادہ سائز: 100 MB')}
                      </span>
                    </div>

                    {/* Video Upload Dropzone & Button */}
                    <div className="bg-white p-3 rounded-xl border-2 border-dashed border-emerald-300 hover:border-emerald-500 transition-colors flex flex-col sm:flex-row items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className="p-2.5 rounded-xl bg-emerald-50 text-emerald-700">
                          <UploadCloud className="w-6 h-6 animate-pulse" />
                        </div>
                        <div>
                          <div className="text-xs font-bold text-slate-800">
                            {tr('Upload MP4 or WebM Video File', 'MP4 या WebM वीडियो फ़ाइल अपलोड करें', 'MP4 یا WebM ویڈیو فائل اپلوڈ فرمائیں')}
                          </div>
                          <div className="text-[11px] text-slate-500">
                            {tr(
                              'Secured via Supabase Storage when configured',
                              'कॉन्फ़िगर होने पर Supabase Storage के माध्यम से सुरक्षित',
                              'سیکیور سپابیس کلاؤڈ اسٹوریج کنفیگر ہونے پر خودکار کلاؤڈ اسٹور'
                            )}
                          </div>
                        </div>
                      </div>

                      <input
                        ref={videoFileInputRef}
                        type="file"
                        accept="video/mp4,video/webm,.mp4,.webm"
                        disabled={isUploadingVideo}
                        onChange={handleVideoFileUpload}
                        className="hidden"
                      />

                      <button
                        type="button"
                        onClick={() => videoFileInputRef.current?.click()}
                        disabled={isUploadingVideo}
                        className="w-full sm:w-auto px-4 py-2 bg-emerald-800 hover:bg-emerald-700 disabled:opacity-60 text-white text-xs font-bold rounded-xl cursor-pointer flex items-center justify-center gap-2 shadow transition-all shrink-0"
                      >
                        <UploadCloud className="w-4 h-4" />
                        <span>{isUploadingVideo ? tr('Uploading...', 'अपलोड हो रहा है...', 'اپلوڈ جاری ہے...') : tr('Select Video', 'वीडियो चुनें', 'ویڈیو منتخب کریں')}</span>
                      </button>
                    </div>

                    {/* Video Upload Error */}
                    {videoUploadError && (
                      <div className="p-2.5 rounded-lg bg-red-50 border border-red-200 text-red-800 text-xs flex items-center gap-2">
                        <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
                        <span className="flex-1">{videoUploadError}</span>
                      </div>
                    )}

                    {/* Upload Notice / Storage Badge */}
                    {videoUploadNotice && (
                      <div className={`p-2.5 rounded-lg border text-xs flex items-center gap-2 ${
                        videoStorageType === 'cloud'
                          ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                          : 'bg-amber-50 border-amber-200 text-amber-800'
                      }`}>
                        <Check className="w-4 h-4 shrink-0" />
                        <span className="flex-1">{videoUploadNotice}</span>
                      </div>
                    )}

                    {/* Direct Video URL Input (Alternative or External Link) */}
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        {tr('Or Direct Video URL (CDN / MP4 / WebM):', 'या सीधा वीडियो URL (CDN / MP4 / WebM):', 'یا براہِ راست ویڈیو میڈیا لنک (Direct MP4 / WebM URL):')}
                      </label>
                      <input
                        type="text"
                        value={videoUrl}
                        onChange={(e) => {
                          setVideoUrl(e.target.value);
                          setVideoStorageType('external_url');
                          setVideoUploadError(null);
                          setModalError(null);
                        }}
                        placeholder="https://.../video.mp4"
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs focus:ring-2 focus:ring-emerald-600 focus:outline-none font-mono"
                      />
                    </div>

                    {/* Optional Video Loop Setting */}
                    <div className="flex items-center justify-between p-3 bg-white rounded-xl border border-slate-200">
                      <div className="flex items-center gap-2">
                        <Repeat className={`w-4 h-4 ${videoLoop ? 'text-emerald-700' : 'text-slate-400'}`} />
                        <div>
                          <span className="text-xs font-bold text-slate-800">
                            {tr('Loop Video Setting', 'वीडियो लूप सेटिंग', 'ویڈیو لوپ ترتیبات (Loop Video)')}
                          </span>
                          <p className="text-[11px] text-slate-500">
                            {tr(
                              'Automatically restarts the video seamlessly when it reaches the end.',
                              'वीडियो समाप्त होने पर स्वतः बिना रुके पुनः प्रारंभ हो जाता है।',
                              'ویڈیو اختتام پر خودکار طور پر بغیر رکے دوبارہ شروع ہو'
                            )}
                          </p>
                        </div>
                      </div>
                      <label className="relative inline-flex items-center cursor-pointer">
                        <input
                          type="checkbox"
                          checked={videoLoop}
                          onChange={(e) => setVideoLoop(e.target.checked)}
                          className="sr-only peer"
                        />
                        <div className="w-9 h-5 bg-slate-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-emerald-700"></div>
                      </label>
                    </div>

                    {/* REAL-TIME VIDEO PREVIEW BEFORE SAVING */}
                    {videoUrl && (
                      <div className="mt-3 p-3.5 bg-slate-900 rounded-xl border border-amber-500/40 text-white space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-amber-300 flex items-center gap-1.5">
                            <Eye className="w-3.5 h-3.5" />
                            <span>{tr('Live Video Preview (Before Saving):', 'सहेजने से पहले लाइव वीडियो पूर्वावलोकन:', 'محفوظ فرمانے سے قبل لائیو ویڈیو پریویو:')}</span>
                          </span>
                          <div className="flex items-center gap-2">
                            {videoLoop && (
                              <span className="px-2 py-0.5 rounded text-[10px] bg-emerald-800/80 text-emerald-200 font-mono">
                                Loop: ON
                              </span>
                            )}
                            <span className="px-2 py-0.5 rounded text-[10px] bg-slate-800 text-slate-300 font-mono">
                              {videoFormat.toUpperCase()}
                            </span>
                          </div>
                        </div>

                        {/* Interactive Video Player */}
                        <div className="relative aspect-video w-full rounded-lg overflow-hidden bg-black flex items-center justify-center">
                          <video
                            ref={formVideoRef}
                            src={videoUrl}
                            poster={imageUrl}
                            autoPlay
                            muted={!previewVideoSound}
                            loop={videoLoop}
                            playsInline
                            className="w-full h-full object-contain"
                          />

                          {/* Quick Controls Overlay */}
                          <div className="absolute bottom-2 left-2 right-2 flex items-center justify-between p-1.5 bg-black/70 backdrop-blur rounded-lg">
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => {
                                  if (formVideoRef.current) {
                                    if (formVideoRef.current.paused) {
                                      formVideoRef.current.play();
                                      setPreviewVideoPlaying(true);
                                    } else {
                                      formVideoRef.current.pause();
                                      setPreviewVideoPlaying(false);
                                    }
                                  }
                                }}
                                className="p-1 rounded bg-amber-400 text-slate-950 font-bold hover:bg-amber-300"
                                title="Play / Pause"
                              >
                                {previewVideoPlaying ? <Pause className="w-3.5 h-3.5 fill-slate-950" /> : <Play className="w-3.5 h-3.5 fill-slate-950" />}
                              </button>

                              <button
                                type="button"
                                onClick={() => {
                                  if (formVideoRef.current) {
                                    formVideoRef.current.muted = !formVideoRef.current.muted;
                                    setPreviewVideoSound(!formVideoRef.current.muted);
                                  }
                                }}
                                className={`p-1 rounded text-xs transition-colors ${
                                  previewVideoSound ? 'bg-emerald-600 text-white' : 'bg-slate-700 text-slate-300 hover:text-white'
                                }`}
                                title={previewVideoSound ? 'Mute' : 'Unmute'}
                              >
                                {previewVideoSound ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
                              </button>

                              <button
                                type="button"
                                onClick={() => {
                                  if (formVideoRef.current) {
                                    formVideoRef.current.currentTime = 0;
                                    formVideoRef.current.play();
                                    setPreviewVideoPlaying(true);
                                  }
                                }}
                                className="p-1 rounded bg-slate-700 hover:bg-slate-600 text-slate-300"
                                title="Replay from start"
                              >
                                <RotateCcw className="w-3.5 h-3.5" />
                              </button>
                            </div>

                            <span className="text-[10px] text-slate-400 font-mono">
                              {previewVideoSound ? tr('Audio Active', 'ऑडियो सक्रिय', 'آواز فعال') : tr('Muted', 'म्यूट', 'آواز بند (Muted)')}
                            </span>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Start Date & End Date (Date Range Scheduling) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {tr('Start Date (Inclusive) *', 'प्रारंभ तिथि (सम्मिलित) *', 'شروع کی تاریخ (Start Date) *')}
                  </label>
                  <input
                    type="date"
                    required
                    value={startDate}
                    onChange={(e) => {
                      setStartDate(e.target.value);
                      setMonthlyRotationSlot(undefined); // custom date clears preset flag
                      setConfirmOverlapOverride(false);
                      setModalError(null);
                    }}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs focus:ring-2 focus:ring-emerald-600 focus:outline-none font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {tr('End Date (Inclusive) *', 'समाप्ति तिथि (सम्मिलित) *', 'اختتام کی تاریخ (End Date) *')}
                  </label>
                  <input
                    type="date"
                    required
                    value={endDate}
                    onChange={(e) => {
                      setEndDate(e.target.value);
                      setMonthlyRotationSlot(undefined);
                      setConfirmOverlapOverride(false);
                      setModalError(null);
                    }}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs focus:ring-2 focus:ring-emerald-600 focus:outline-none font-mono"
                  />
                </div>
              </div>

              {/* Placement & Destination */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {tr('Placement *', 'स्थान (Placement) *', 'ظاہر ہونے کا مقام (Placement) *')}
                  </label>
                  <select
                    value={placement}
                    onChange={(e) => {
                      setPlacement(e.target.value as AdPlacement);
                      setConfirmOverlapOverride(false);
                      setModalError(null);
                    }}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs bg-white focus:ring-2 focus:ring-emerald-600 focus:outline-none"
                  >
                    <option value="top_banner">{tr('Top Banner', 'टॉप बैनर', 'ٹاپ بینر (Top Banner)')}</option>
                    <option value="homepage_hero">{tr('Homepage Hero', 'होमपेज हीरो अनुभाग', 'ہوم پیج ہیرو سیکشن')}</option>
                    <option value="courses_section">{tr('Courses Section', 'पाठ्यक्रम अनुभाग', 'کورسز سیکشن')}</option>
                    <option value="classes_directory">{tr('Classes Directory', 'कक्षा निर्देशिका', 'کلاسوں کی ڈائریکٹری')}</option>
                    <option value="notice_bar">{tr('Notice Bar', 'सूचना पट्टी', 'نوٹس بار (Notice Bar)')}</option>
                    <option value="all">{tr('All Placements', 'सभी स्थान', 'تمام مقامات (All Placements)')}</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {tr('Destination Link *', 'गंतव्य लिंक (Destination) *', 'کلک کا رخ (Destination Link) *')}
                  </label>
                  <select
                    value={destinationLink}
                    onChange={(e) => setDestinationLink(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs bg-white focus:ring-2 focus:ring-emerald-600 focus:outline-none"
                  >
                    <option value="admissions">{tr('Admissions', 'प्रवेश फॉर्म (Admissions)', 'داخلہ فارم (Admissions)')}</option>
                    <option value="courses">{tr('Courses', 'सभी पाठ्यक्रम (Courses)', 'تمام کورسز (Courses)')}</option>
                    <option value="classes_directory">{tr('Classes Directory', 'कक्षा निर्देशिका', 'کلاسوں کی فہرست (Classes)')}</option>
                    <option value="zakat">{tr('Zakat & Imdad Fund', 'ज़कात एवं इमदाद कोष', 'زکوٰۃ و امداد فنڈ')}</option>
                    <option value="free_lessons">{tr('Free Lessons & Trial', 'निःशुल्क पाठ एवं ट्रायल', 'مفت اسباق و ٹرائل')}</option>
                    <option value="weekly_programs">{tr('Weekly Programs', 'साप्ताहिक कार्यक्रम', 'ہفتہ وار پروگرامات')}</option>
                  </select>
                </div>
              </div>

              {/* Call-To-Action (CTA) Custom Text */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {tr('Button CTA Text (English)', 'बटन CTA टेक्स्ट (अंग्रेज़ी)', 'بٹن کا متن (CTA Text - English)')}
                  </label>
                  <input
                    type="text"
                    value={ctaText}
                    onChange={(e) => setCtaText(e.target.value)}
                    placeholder="e.g. Apply Online"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs focus:ring-2 focus:ring-emerald-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {tr('Button CTA Text (Hindi)', 'बटन CTA टेक्स्ट (हिन्दी)', 'بٹن کا متن (ہندی میں)')}
                  </label>
                  <input
                    type="text"
                    value={ctaTextHi}
                    onChange={(e) => setCtaTextHi(e.target.value)}
                    placeholder="उदा. ऑनलाइन आवेदन करें"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs font-hindi focus:ring-2 focus:ring-emerald-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {tr('Button CTA Text (Urdu)', 'बटन CTA टेक्स्ट (उर्दू)', 'بٹن کا متن (اردو میں)')}
                  </label>
                  <input
                    type="text"
                    value={ctaTextUr}
                    onChange={(e) => setCtaTextUr(e.target.value)}
                    dir="rtl"
                    placeholder="مثلاً: آن لائن داخلہ لیں"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs font-urdu focus:ring-2 focus:ring-emerald-600 focus:outline-none text-right"
                  />
                </div>
              </div>

              {/* Status */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {tr('Initial Status', 'प्रारंभिक स्थिति', 'ابتدائی کیفیت (Initial Status)')}
                </label>
                <select
                  value={status}
                  onChange={(e) => {
                    setStatus(e.target.value as any);
                    setConfirmOverlapOverride(false);
                    setModalError(null);
                  }}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs bg-white focus:ring-2 focus:ring-emerald-600 focus:outline-none"
                >
                  <option value="active">{tr('Active (auto-activates within date range)', 'सक्रिय (तिथि सीमा में स्वतः सक्रिय)', 'فعال (Active - auto activates if within date range)')}</option>
                  <option value="upcoming">{tr('Upcoming (scheduled)', 'आगामी (शेड्यूल्ड)', 'مستقبل / شیڈول شدہ (Upcoming)')}</option>
                  <option value="paused">{tr('Paused (manually held)', 'रोका गया (मैन्युअल रूप से रोका गया)', 'معطل (Paused - manually held)')}</option>
                </select>
              </div>

              {/* Inline Overlap Conflict Warning & Confirmation (Replaces blocked window.confirm) */}
              {modalConflictAds.length > 0 && (
                <div
                  ref={overlapBoxRef}
                  data-testid="ad-overlap-warning-box"
                  className={`p-3.5 rounded-xl border-2 space-y-2.5 transition-colors ${
                    confirmOverlapOverride
                      ? 'bg-emerald-50/70 border-emerald-400 text-emerald-950'
                      : 'bg-amber-50 border-amber-400 text-amber-950'
                  }`}
                >
                  <div className="flex items-start gap-2 text-xs">
                    <AlertTriangle className={`w-4 h-4 shrink-0 mt-0.5 ${confirmOverlapOverride ? 'text-emerald-700' : 'text-amber-600'}`} />
                    <div className="space-y-1 flex-1">
                      <div className="font-bold">
                        {tr('Schedule Overlap Notice:', 'समय-सारणी ओवरलैप सूचना:', 'تاریخوں میں تصادم کی اطلاع:')}
                      </div>
                      <p>
                        {tr(
                          `Selected dates (${startDate} to ${endDate}) overlap with ${modalConflictAds.length} existing advertisement(s) in this placement:`,
                          `चयनित तिथियाँ (${startDate} से ${endDate}) इस स्थान के ${modalConflictAds.length} मौजूदा विज्ञापन(ओं) से ओवरलैप होती हैं:`,
                          `منتخب تاریخیں (${startDate} تا ${endDate}) درج ذیل ${modalConflictAds.length} اشتہار(ات) سے متصادم ہیں:`
                        )}
                      </p>
                      <ul className="list-disc ps-4 space-y-0.5 text-[11px] font-medium">
                        {modalConflictAds.map(c => (
                          <li key={c.id}>
                            "{c.title}" ({c.start_date} → {c.end_date})
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 ps-6 pt-1">
                    <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer select-none">
                      <input
                        type="checkbox"
                        data-testid="confirm-overlap-checkbox"
                        checked={confirmOverlapOverride}
                        onChange={(e) => {
                          setConfirmOverlapOverride(e.target.checked);
                          if (e.target.checked) setModalError(null);
                        }}
                        className="rounded border-amber-500 text-emerald-700 focus:ring-emerald-600"
                      />
                      <span>
                        {tr(
                          'Confirm & save alongside overlapping advertisement (both will rotate)',
                          'ओवरलैप होने वाले विज्ञापन के साथ सहेजने की पुष्टि करें (दोनों रोटेट होंगे)',
                          'جی ہاں، متصادم تاریخوں کے باوجود اشتہار محفوظ فرمائیں (دونوں گردش میں شامل ہوں گے)'
                        )}
                      </span>
                    </label>

                    {!confirmOverlapOverride && (
                      <button
                        type="button"
                        data-testid="confirm-and-schedule-btn"
                        disabled={isSavingAd || isUploadingImage || isUploadingVideo}
                        onClick={() => {
                          setConfirmOverlapOverride(true);
                          submitAd(true);
                        }}
                        className="px-3 py-1.5 bg-amber-600 hover:bg-amber-700 disabled:opacity-60 text-white rounded-lg text-[11px] font-bold shadow-sm transition-colors shrink-0"
                      >
                        {tr('Confirm & Schedule Anyway', 'पुष्टि करें और शेड्यूल करें', 'تصدیق کر کے شیڈول کریں')}
                      </button>
                    )}
                  </div>
                </div>
              )}

              {/* Visible In-Modal Validation / Save Error Banner */}
              {modalError && (
                <div
                  ref={modalErrorRef}
                  data-testid="ad-modal-error"
                  className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-800 text-xs flex items-center gap-2"
                  role="alert"
                >
                  <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
                  <span className="font-medium flex-1">{modalError}</span>
                </div>
              )}

              {/* Submit / Cancel Buttons */}
              <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 border border-slate-300 rounded-lg text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  {tr('Cancel', 'रद्द करें', 'منسوخ کریں')}
                </button>
                <button
                  type="submit"
                  disabled={isSavingAd || isUploadingImage || isUploadingVideo}
                  data-testid="save-ad-submit-btn"
                  className="px-5 py-2 bg-emerald-800 hover:bg-emerald-700 disabled:opacity-60 text-white rounded-lg text-xs font-bold shadow transition-all"
                >
                  {isSavingAd
                    ? tr('Saving...', 'सहेजा जा रहा है...', 'محفوظ ہو رہا ہے...')
                    : editingAd 
                      ? tr('Save Changes', 'परिवर्तन सहेजें', 'تبدیلیاں محفوظ فرمائیں') 
                      : tr('Schedule Advertisement', 'विज्ञापन शेड्यूल करें', 'اشتہار شیڈول فرمائیں')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* LIVE PREVIEW MODAL */}
      {previewAd && (
        <div className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div dir={direction} className={`bg-white rounded-2xl max-w-xl w-full p-6 shadow-2xl border border-slate-200 relative my-8 ${fontClass}`}>
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <Eye className="w-5 h-5 text-emerald-700" />
                <h3 className="font-bold text-base text-slate-900">
                  {tr('Live Visual Preview', 'लाइव विज़ुअल पूर्वावलोकन', 'لائیو پریویو (Live Visual Preview)')}
                </h3>
              </div>
              <button
                onClick={() => setPreviewAd(null)}
                className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="mt-4 space-y-4">
              {/* Media Preview Player/Image */}
              <div className="rounded-xl overflow-hidden bg-slate-950 border border-slate-800 max-h-72 flex items-center justify-center relative">
                {previewAd.media_type === 'video' && previewAd.video_url ? (
                  <div className="w-full relative">
                    <video
                      src={previewAd.video_url}
                      poster={previewAd.image_url}
                      controls
                      autoPlay
                      muted
                      loop={previewAd.video_loop ?? true}
                      playsInline
                      className="w-full max-h-72 object-contain"
                    />
                    {previewAd.video_loop && (
                      <div className="absolute top-2 end-2 bg-black/70 px-2 py-0.5 rounded text-[10px] text-amber-300 font-mono border border-amber-400/30 flex items-center gap-1">
                        <Repeat className="w-3 h-3" />
                        <span>Loop</span>
                      </div>
                    )}
                  </div>
                ) : previewAd.image_url && !brokenCardImageIds[previewAd.id] ? (
                  <img
                    src={previewAd.image_url}
                    alt={previewAd.title}
                    onError={() => setBrokenCardImageIds(prev => ({ ...prev, [previewAd.id]: true }))}
                    className="w-full max-h-64 object-cover"
                  />
                ) : (
                  <div className="py-12 px-6 flex flex-col items-center justify-center text-amber-300/80 gap-2">
                    <ImageIcon className="w-8 h-8" />
                    <span className="text-xs text-slate-300">
                      {tr('Banner image unavailable', 'बैनर छवि उपलब्ध नहीं', 'بینر تصویر دستیاب نہیں')}
                    </span>
                  </div>
                )}
              </div>

              {/* Simulated Render in Banner Aesthetic */}
              <div className="p-4 rounded-xl bg-gradient-to-r from-emerald-950 via-slate-900 to-emerald-900 text-white border border-amber-400/40 shadow">
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="text-amber-300 text-xs font-bold flex items-center gap-1">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>{tr('Official Notice', 'आधिकारिक सूचना', 'سرکاری اعلان')}</span>
                  </span>
                  <span className="text-[11px] font-mono text-emerald-300">
                    {previewAd.start_date} → {previewAd.end_date}
                  </span>
                </div>
                <h4 className="font-bold text-sm text-white mb-1">
                  {tr(previewAd.title, previewAd.title_hi || previewAd.title, previewAd.title_ur || previewAd.title)}
                </h4>
                <p className="text-xs text-slate-200 line-clamp-2 mb-3">
                  {tr(previewAd.description, previewAd.description_hi || previewAd.description, previewAd.description_ur || previewAd.description)}
                </p>
                <div className="flex justify-end">
                  <span className="inline-flex items-center gap-1 px-3 py-1 bg-amber-400 text-slate-950 font-bold rounded-lg text-xs">
                    <span>
                      {tr(
                        previewAd.cta_text || 'View Details',
                        previewAd.cta_text_hi || previewAd.cta_text || 'विवरण देखें',
                        previewAd.cta_text_ur || previewAd.cta_text || 'تفصیلات دیکھیں'
                      )}
                    </span>
                    <ExternalLink className="w-3 h-3" />
                  </span>
                </div>
              </div>
            </div>

            <div className="mt-5 pt-3 border-t border-slate-100 flex justify-end">
              <button
                onClick={() => setPreviewAd(null)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold"
              >
                {tr('Close Preview', 'पूर्वावलोकन बंद करें', 'بند کریں')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
