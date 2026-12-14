import React, { useState, useEffect, useRef } from 'react';
import { Advertisement, AdPlacement } from '../../types';
import { supabaseDataService } from '../../services/supabaseDataService';
import { useLanguage, Language } from '../../context/LanguageContext';
import {
  Megaphone,
  ChevronRight,
  ChevronLeft,
  X,
  ExternalLink,
  Sparkles,
  Calendar,
  Video,
  Image as ImageIcon,
  Play,
  Pause,
  Volume2,
  VolumeX,
  RotateCcw,
  Maximize2,
  Repeat
} from 'lucide-react';

interface AdvertisementBannerProps {
  placement?: AdPlacement;
  language?: Language;
  onNavigate?: (tab: string) => void;
  className?: string;
  variant?: 'banner' | 'card' | 'hero_embed';
}

export const AdvertisementBanner: React.FC<AdvertisementBannerProps> = ({
  placement = 'top_banner',
  language: propLanguage,
  onNavigate,
  className = '',
  variant
}) => {
  const { language: ctxLanguage, fontClass, direction, pickText: ctxPickText, formatNumber } = useLanguage();
  const activeLang = propLanguage || ctxLanguage;
  const tr = (en: string, hi: string, ur: string) =>
    activeLang === ctxLanguage ? ctxPickText(en, hi, ur) : activeLang === 'ur' ? ur : activeLang === 'hi' ? hi : en;

  const [activeAds, setActiveAds] = useState<Advertisement[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isDismissed, setIsDismissed] = useState(false);
  const [isHovered, setIsHovered] = useState(false);

  // Video & image playback/display states
  const [isPlaying, setIsPlaying] = useState(true);
  const [isMuted, setIsMuted] = useState(true);
  const [isVideoModalOpen, setIsVideoModalOpen] = useState(false);
  const [videoProgress, setVideoProgress] = useState(0);
  const [brokenImageIds, setBrokenImageIds] = useState<Record<string, boolean>>({});

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const modalVideoRef = useRef<HTMLVideoElement | null>(null);

  const effectiveVariant = variant || (placement === 'homepage_hero' ? 'hero_embed' : 'banner');

  useEffect(() => {
    let isMounted = true;
    const fetchAds = async () => {
      try {
        const ads = await supabaseDataService.getActiveAdvertisements(placement);

        const filtered = ads.filter(ad => {
          if (ad.display_frequency === 'once_per_session') {
            if (typeof window !== 'undefined') {
              const dismissed = sessionStorage.getItem(`jh_ad_dismissed_${ad.id}`);
              if (dismissed) return false;
            }
          }
          return true;
        });

        if (isMounted) {
          setActiveAds(filtered);
          setCurrentIndex(prev => (filtered.length === 0 ? 0 : prev >= filtered.length ? 0 : prev));
          setIsDismissed(false);
          if (filtered.length > 0) {
            supabaseDataService.recordAdImpression(filtered[0].id);
          }
        }
      } catch (e) {
        console.warn('Error loading advertisement banner:', e);
      }
    };

    fetchAds();

    const handleAdsUpdated = () => {
      fetchAds();
    };
    if (typeof window !== 'undefined') {
      window.addEventListener('jh_advertisements_updated', handleAdsUpdated);
      window.addEventListener('storage', handleAdsUpdated);
    }

    return () => {
      isMounted = false;
      if (typeof window !== 'undefined') {
        window.removeEventListener('jh_advertisements_updated', handleAdsUpdated);
        window.removeEventListener('storage', handleAdsUpdated);
      }
    };
  }, [placement]);

  useEffect(() => {
    if (activeAds.length <= 1 || isHovered || isDismissed || !isMuted) return;

    const currentAd = activeAds[currentIndex % activeAds.length];
    const duration = (currentAd?.duration_seconds || (currentAd?.media_type === 'video' ? 15 : 10)) * 1000;

    const timer = setInterval(() => {
      setCurrentIndex((prev) => {
        const next = (prev + 1) % activeAds.length;
        supabaseDataService.recordAdImpression(activeAds[next].id);
        return next;
      });
    }, duration);

    return () => clearInterval(timer);
  }, [activeAds, currentIndex, isHovered, isDismissed, isMuted]);

  useEffect(() => {
    setIsPlaying(true);
    setVideoProgress(0);
    if (videoRef.current) {
      videoRef.current.currentTime = 0;
      videoRef.current.play().catch(() => {
        if (videoRef.current) {
          videoRef.current.muted = true;
          setIsMuted(true);
          videoRef.current.play().catch(e => console.log('Autoplay deferred:', e));
        }
      });
    }
  }, [currentIndex]);

  if (isDismissed || activeAds.length === 0) {
    return null;
  }

  const safeIndex = currentIndex % activeAds.length;
  const currentAd = activeAds[safeIndex];
  if (!currentAd) return null;

  const handleDismiss = (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsDismissed(true);
    if (currentAd && typeof window !== 'undefined') {
      sessionStorage.setItem(`jh_ad_dismissed_${currentAd.id}`, 'true');
    }
  };

  const handleClick = () => {
    supabaseDataService.recordAdClick(currentAd.id);

    if (currentAd.destination_type === 'external' && currentAd.destination_link.startsWith('http')) {
      const a = document.createElement('a');
      a.href = currentAd.destination_link;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      a.click();
    } else if (onNavigate) {
      onNavigate(currentAd.destination_link);
    }
  };

  const handlePrev = (e: React.MouseEvent) => {
    e.stopPropagation();
    const prev = (currentIndex - 1 + activeAds.length) % activeAds.length;
    setCurrentIndex(prev);
    supabaseDataService.recordAdImpression(activeAds[prev].id);
  };

  const handleNext = (e: React.MouseEvent) => {
    e.stopPropagation();
    const next = (currentIndex + 1) % activeAds.length;
    setCurrentIndex(next);
    supabaseDataService.recordAdImpression(activeAds[next].id);
  };

  const handleTogglePlay = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!videoRef.current) return;

    if (videoRef.current.paused) {
      videoRef.current.play();
      setIsPlaying(true);
    } else {
      videoRef.current.pause();
      setIsPlaying(false);
    }
  };

  const handleToggleMute = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!videoRef.current) return;

    const nextMuted = !videoRef.current.muted;
    videoRef.current.muted = nextMuted;
    setIsMuted(nextMuted);
  };

  const handleReplay = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!videoRef.current) return;

    videoRef.current.currentTime = 0;
    videoRef.current.play();
    setIsPlaying(true);
  };

  const handleOpenVideoModal = (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsVideoModalOpen(true);
  };

  const handleTimeUpdate = () => {
    if (videoRef.current && videoRef.current.duration) {
      const prog = (videoRef.current.currentTime / videoRef.current.duration) * 100;
      setVideoProgress(prog);
    }
  };

  const isVideo = currentAd.media_type === 'video' && !!currentAd.video_url;
  const isLoopEnabled = currentAd.video_loop ?? true;

  const ctaLabel = tr(
    currentAd.cta_text || 'View Details',
    currentAd.cta_text_hi || currentAd.cta_text || 'विवरण देखें',
    currentAd.cta_text_ur || currentAd.cta_text || 'تفصیلات دیکھیں'
  );

  const adTitle = tr(currentAd.title, currentAd.title_hi || currentAd.title, currentAd.title_ur || currentAd.title);
  const adDescription = tr(currentAd.description, currentAd.description_hi || currentAd.description, currentAd.description_ur || currentAd.description);

  const slotBadge = currentAd.monthly_rotation_slot ? (
    currentAd.monthly_rotation_slot === 1
      ? tr('Slot 1 (1–10)', 'अवधि 1 (1–10)', 'دورانیہ ۱ (۱ تا ۱۰ تاریخ)')
      : currentAd.monthly_rotation_slot === 2
      ? tr('Slot 2 (11–20)', 'अवधि 2 (11–20)', 'دورانیہ ۲ (۱۱ تا ۲۰ تاریخ)')
      : tr('Slot 3 (21–End)', 'अवधि 3 (21–अंत)', 'دورانیہ ۳ (۲۱ تا اختتامِ ماہ)')
  ) : null;

  // VARIANT 1: HERO EMBEDDED VIDEO ADVERTISEMENT
  if (effectiveVariant === 'hero_embed' && isVideo) {
    return (
      <div
        className={`relative w-full rounded-2xl overflow-hidden shadow-2xl border-2 border-amber-400/50 bg-slate-950 text-white ${fontClass} ${className}`}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
      >
        <div className="relative aspect-video sm:aspect-[21/9] w-full overflow-hidden bg-black flex items-center justify-center">
          <video
            ref={videoRef}
            src={currentAd.video_url}
            poster={currentAd.image_url}
            autoPlay
            muted={isMuted}
            loop={isLoopEnabled}
            playsInline
            onTimeUpdate={handleTimeUpdate}
            onEnded={() => {
              if (!isLoopEnabled && activeAds.length > 1) {
                const next = (currentIndex + 1) % activeAds.length;
                setCurrentIndex(next);
              }
            }}
            className="w-full h-full object-cover"
          />

          <div className="absolute top-3 left-3 right-3 flex items-center justify-between z-20 pointer-events-none">
            <div className="flex items-center gap-2 pointer-events-auto">
              <span className="px-2.5 py-1 bg-amber-500/90 text-slate-950 font-black text-xs rounded-lg flex items-center gap-1.5 shadow-md">
                <Video className="w-3.5 h-3.5" />
                <span>{tr('Featured Video', 'विशेष वीडियो', 'ویڈیو اشتہار')}</span>
              </span>

              {slotBadge && (
                <span className="px-2.5 py-1 bg-emerald-900/90 text-emerald-200 border border-emerald-500/40 text-xs font-bold rounded-lg shadow-md">
                  {slotBadge}
                </span>
              )}

              {isLoopEnabled && (
                <span className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 bg-black/60 text-slate-300 text-[10px] font-mono rounded border border-white/20">
                  <Repeat className="w-3 h-3 text-amber-300" />
                  <span>{tr('Loop', 'लूप', 'لوپ')}</span>
                </span>
              )}
            </div>

            <button
              type="button"
              onClick={handleDismiss}
              className="p-1.5 bg-black/60 hover:bg-black/90 text-white/80 hover:text-white rounded-lg transition-all pointer-events-auto"
              title={tr('Dismiss', 'बंद करें', 'بند کریں')}
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 via-black/60 to-transparent p-4 z-20 flex flex-col gap-2">
            <div className="w-full h-1 bg-white/20 rounded-full overflow-hidden">
              <div
                className="h-full bg-amber-400 transition-all duration-200"
                style={{ width: `${videoProgress}%` }}
              />
            </div>

            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleTogglePlay}
                  className="p-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold transition-transform hover:scale-105 shadow"
                  title={isPlaying ? tr('Pause', 'रोकें', 'روکیں') : tr('Play', 'चलाएं', 'چلائیں')}
                >
                  {isPlaying ? <Pause className="w-4 h-4 fill-slate-950" /> : <Play className="w-4 h-4 fill-slate-950" />}
                </button>

                <button
                  type="button"
                  onClick={handleToggleMute}
                  className={`p-2 rounded-xl border transition-all ${
                    !isMuted
                      ? 'bg-emerald-600 border-emerald-400 text-white shadow-lg shadow-emerald-900/50'
                      : 'bg-black/60 hover:bg-black/80 border-white/20 text-white'
                  }`}
                  title={isMuted ? tr('Turn Sound ON', 'आवाज़ चालू करें', 'آواز کھولیں') : tr('Turn Sound OFF', 'आवाज़ बंद करें', 'آواز بند کریں')}
                >
                  {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4 animate-pulse" />}
                </button>

                <button
                  type="button"
                  onClick={handleReplay}
                  className="p-2 rounded-xl bg-black/60 hover:bg-black/80 border border-white/20 text-white transition-all"
                  title={tr('Replay', 'फिर से चलाएं', 'دوبارہ چلائیں')}
                >
                  <RotateCcw className="w-4 h-4" />
                </button>

                <span className="text-[11px] text-amber-300 font-medium hidden sm:inline">
                  {isMuted
                    ? tr('Click sound icon to unmute', 'आवाज़ के लिए आइकन दबाएं', 'آواز کھولنے کے لیے کلک فرمائیں')
                    : tr('Sound Active', 'आवाज़ चालू है', 'آواز فعال ہے')}
                </span>
              </div>

              <div className="hidden md:block flex-1 min-w-0 px-2 text-center">
                <div className="font-bold text-sm text-white line-clamp-1">
                  {adTitle}
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleOpenVideoModal}
                  className="p-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-white text-xs font-semibold flex items-center gap-1.5 transition-all"
                  title={tr('Full Theater Player', 'पूर्ण स्क्रीन प्लेयर', 'بڑا ویڈیو پلیئر')}
                >
                  <Maximize2 className="w-4 h-4" />
                  <span className="hidden lg:inline">{tr('Expand', 'विस्तार करें', 'وسیع پلیئر')}</span>
                </button>

                <button
                  type="button"
                  onClick={handleClick}
                  className="px-4 py-2 bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-slate-950 text-xs font-black rounded-xl shadow-lg transition-transform hover:scale-105 flex items-center gap-1.5"
                >
                  <span>{ctaLabel}</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Theater Modal */}
        {isVideoModalOpen && (
          <div
            className="fixed inset-0 z-50 bg-black/90 backdrop-blur-md flex items-center justify-center p-4"
            onClick={() => setIsVideoModalOpen(false)}
          >
            <div
              className="bg-slate-950 border border-amber-400/40 rounded-2xl max-w-4xl w-full overflow-hidden shadow-2xl relative"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="p-3 bg-slate-900 border-b border-slate-800 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Video className="w-4 h-4 text-amber-400" />
                  <span className="text-sm font-bold text-white">{adTitle}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setIsVideoModalOpen(false)}
                  className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-white/10"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="relative aspect-video bg-black flex items-center justify-center">
                <video
                  ref={modalVideoRef}
                  src={currentAd.video_url}
                  poster={currentAd.image_url}
                  autoPlay
                  controls
                  loop={isLoopEnabled}
                  className="w-full h-full object-contain"
                />
              </div>

              <div className="p-4 bg-slate-900 flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs text-slate-300 max-w-xl">{adDescription}</p>

                <button
                  type="button"
                  onClick={() => {
                    setIsVideoModalOpen(false);
                    handleClick();
                  }}
                  className="px-5 py-2 bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs rounded-xl shadow transition-all flex items-center gap-1.5"
                >
                  <span>{ctaLabel}</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // VARIANT 1B: HERO EMBEDDED IMAGE / BANNER ADVERTISEMENT
  if (effectiveVariant === 'hero_embed' && !isVideo) {
    const hasValidImage = !!currentAd.image_url && !brokenImageIds[currentAd.id];
    return (
      <div
        className={`relative w-full rounded-2xl overflow-hidden shadow-2xl border-2 border-amber-400/50 bg-gradient-to-r from-emerald-950 via-slate-900 to-emerald-900 text-white ${fontClass} ${className}`}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
      >
        <div
          onClick={handleClick}
          className="cursor-pointer grid grid-cols-1 md:grid-cols-12 items-stretch group"
        >
          {hasValidImage && (
            <div className="md:col-span-5 relative h-48 sm:h-56 md:h-auto min-h-[180px] bg-slate-950 overflow-hidden">
              <img
                src={currentAd.image_url}
                alt={currentAd.title}
                onError={() => setBrokenImageIds(prev => ({ ...prev, [currentAd.id]: true }))}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
              />
              <div className="absolute inset-0 bg-gradient-to-t md:bg-gradient-to-r from-slate-950/70 via-transparent to-transparent" />
            </div>
          )}

          <div className={`${hasValidImage ? 'md:col-span-7' : 'md:col-span-12'} p-5 sm:p-6 flex flex-col justify-between gap-4`}>
            <div className="space-y-2.5 text-start" dir={direction}>
              <div className="flex items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-2.5 py-1 bg-amber-400/20 border border-amber-300/40 text-amber-300 font-bold text-xs rounded-lg flex items-center gap-1.5">
                    <ImageIcon className="w-3.5 h-3.5" />
                    <span>{tr('Featured Banner', 'विशेष बैनर', 'نمایاں بینر اعلان')}</span>
                  </span>
                  {slotBadge && (
                    <span className="px-2.5 py-1 bg-emerald-800/80 text-emerald-200 border border-emerald-500/40 text-xs font-semibold rounded-lg">
                      {slotBadge}
                    </span>
                  )}
                </div>

                <button
                  type="button"
                  onClick={handleDismiss}
                  className="p-1.5 bg-white/10 hover:bg-white/20 text-white/80 hover:text-white rounded-lg transition-all"
                  title={tr('Dismiss', 'बंद करें', 'بند کریں')}
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <h3 className="text-base sm:text-lg font-bold text-amber-200 group-hover:text-amber-100 transition-colors leading-relaxed">
                {adTitle}
              </h3>

              <p className="text-xs sm:text-sm text-slate-200/90 line-clamp-2 leading-relaxed">
                {adDescription}
              </p>
            </div>

            <div className="flex items-center justify-between gap-3 pt-2 border-t border-white/10">
              {activeAds.length > 1 ? (
                <div className="flex items-center gap-1 bg-slate-800/80 rounded-lg p-1 border border-slate-700" onClick={(e) => e.stopPropagation()}>
                  <button
                    type="button"
                    onClick={handlePrev}
                    className="p-1 text-slate-300 hover:text-white hover:bg-slate-700 rounded transition-colors"
                    title={tr('Previous ad', 'पिछला', 'پچھلا اشتہار')}
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                  </button>
                  <span className="text-[11px] text-amber-300 font-mono px-1.5">
                    {formatNumber(safeIndex + 1)}/{formatNumber(activeAds.length)}
                  </span>
                  <button
                    type="button"
                    onClick={handleNext}
                    className="p-1 text-slate-300 hover:text-white hover:bg-slate-700 rounded transition-colors"
                    title={tr('Next ad', 'अगला', 'اگلا اشتہار')}
                  >
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              ) : (
                <span className="text-[11px] text-emerald-300/80 font-mono">
                  {currentAd.start_date} → {currentAd.end_date}
                </span>
              )}

              <span className="inline-flex items-center gap-1.5 px-4 py-2 bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-slate-950 text-xs font-black rounded-xl shadow-lg transition-transform group-hover:scale-105">
                <span>{ctaLabel}</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // VARIANT 2: STANDARD RESPONSIVE TOP BANNER
  const hasValidImage = !!currentAd.image_url && !brokenImageIds[currentAd.id];

  return (
    <div
      className={`relative w-full overflow-hidden transition-all duration-300 ${fontClass} ${className}`}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <div
        onClick={handleClick}
        className="cursor-pointer bg-gradient-to-r from-emerald-950 via-slate-900 to-emerald-900 text-white border-y border-amber-500/40 hover:border-amber-400/80 transition-all shadow-md group"
      >
        <div className="max-w-7xl mx-auto px-4 py-2 sm:py-2.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 shrink-0">
            {isVideo ? (
              <div
                className="relative w-16 h-10 sm:w-20 sm:h-12 rounded-lg overflow-hidden border border-amber-400/60 shrink-0 bg-black group-hover:scale-105 transition-transform"
                onClick={(e) => {
                  e.stopPropagation();
                  handleTogglePlay(e);
                }}
              >
                <video
                  ref={videoRef}
                  src={currentAd.video_url}
                  poster={currentAd.image_url}
                  autoPlay
                  muted={isMuted}
                  loop={isLoopEnabled}
                  playsInline
                  onTimeUpdate={handleTimeUpdate}
                  className="w-full h-full object-cover"
                />

                <div className="absolute inset-0 bg-black/20 hover:bg-black/40 transition-colors flex items-center justify-center">
                  {!isPlaying ? (
                    <Play className="w-4 h-4 text-amber-300 fill-amber-300 drop-shadow" />
                  ) : (
                    <div className="opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-1 bg-black/60 px-1 py-0.5 rounded">
                      <Pause className="w-3 h-3 text-white fill-white" />
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  onClick={handleToggleMute}
                  className="absolute bottom-0.5 end-0.5 p-0.5 bg-black/80 rounded text-amber-300 hover:text-white"
                  title={isMuted ? tr('Unmute', 'अनम्यूट', 'آواز کھولیں') : tr('Mute', 'म्यूट', 'آواز بند کریں')}
                >
                  {isMuted ? <VolumeX className="w-2.5 h-2.5" /> : <Volume2 className="w-2.5 h-2.5 text-emerald-400" />}
                </button>
              </div>
            ) : hasValidImage ? (
              <div className={`${placement === 'top_banner' ? 'w-14 h-10 sm:w-20 sm:h-12' : 'w-20 h-12 sm:w-28 sm:h-16'} rounded-lg overflow-hidden border border-amber-400/40 shrink-0 bg-slate-950`}>
                <img
                  src={currentAd.image_url}
                  alt={currentAd.title}
                  onError={() => setBrokenImageIds(prev => ({ ...prev, [currentAd.id]: true }))}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                />
              </div>
            ) : (
              <div className="w-12 h-10 rounded-lg border border-amber-400/40 shrink-0 bg-emerald-900/60 flex items-center justify-center">
                <Megaphone className="w-5 h-5 text-amber-300" />
              </div>
            )}

            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-1.5">
              <span className="hidden sm:inline-flex items-center gap-1.5 px-2 py-0.5 bg-amber-400/20 border border-amber-300/40 rounded-full text-amber-300 text-[11px] font-bold">
                {isVideo ? <Video className="w-3 h-3 text-amber-300" /> : <Sparkles className="w-3 h-3 text-amber-300 animate-pulse" />}
                <span>
                  {isVideo
                    ? tr('Video Ad', 'वीडियो विज्ञापन', 'ویڈیو اشتہار')
                    : tr('Official Notice', 'आधिकारिक सूचना', 'سرکاری اعلان')}
                </span>
              </span>

              {slotBadge && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-emerald-800/80 border border-emerald-500/40 rounded-full text-emerald-200 text-[10px] font-semibold">
                  <Calendar className="w-3 h-3 text-emerald-300" />
                  <span>{slotBadge}</span>
                </span>
              )}
            </div>
          </div>

          <div className="flex-1 min-w-0 text-center sm:text-start">
            <div className="flex flex-col sm:flex-row sm:items-center justify-center sm:justify-start gap-1 sm:gap-2">
              <span className="font-bold text-xs sm:text-sm text-amber-200 line-clamp-1 group-hover:text-amber-100 transition-colors">
                {adTitle}
              </span>
              <span className="hidden md:inline text-slate-400 text-xs">•</span>
              <span className="text-slate-200 text-xs line-clamp-1 hidden sm:inline">
                {adDescription}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {isVideo && (
              <div className="flex items-center gap-1 bg-black/40 p-1 rounded-lg border border-white/10" onClick={(e) => e.stopPropagation()}>
                <button
                  type="button"
                  onClick={handleToggleMute}
                  className={`p-1 rounded text-xs transition-colors ${
                    !isMuted ? 'text-amber-300 bg-amber-950/60' : 'text-slate-400 hover:text-white'
                  }`}
                  title={isMuted ? tr('Unmute', 'आवाज़ चालू करें', 'آواز کھولیں') : tr('Mute', 'म्यूट करें', 'آواز بند کریں')}
                >
                  {isMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                </button>

                <button
                  type="button"
                  onClick={handleReplay}
                  className="p-1 rounded text-slate-400 hover:text-white transition-colors"
                  title={tr('Replay', 'दोबारा चलाएं', 'دوبارہ چلائیں')}
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>

                <button
                  type="button"
                  onClick={handleOpenVideoModal}
                  className="p-1 rounded text-slate-400 hover:text-amber-300 transition-colors hidden sm:block"
                  title={tr('Full Theater Player', 'पूर्ण स्क्रीन प्लेयर', 'بڑا ویڈیو پلیئر')}
                >
                  <Maximize2 className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-bold rounded-lg shadow transition-all group-hover:scale-105 whitespace-nowrap">
              <span>{ctaLabel}</span>
              <ExternalLink className="w-3 h-3" />
            </span>

            {activeAds.length > 1 && (
              <div className="hidden sm:flex items-center gap-1 bg-slate-800/80 rounded-lg p-0.5 border border-slate-700" onClick={(e) => e.stopPropagation()}>
                <button
                  type="button"
                  onClick={handlePrev}
                  className="p-1 text-slate-300 hover:text-white hover:bg-slate-700 rounded transition-colors"
                  title={tr('Previous ad', 'पिछला', 'پچھلا')}
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                </button>
                <span className="text-[10px] text-amber-300 font-mono px-1">
                  {formatNumber(currentIndex + 1)}/{formatNumber(activeAds.length)}
                </span>
                <button
                  type="button"
                  onClick={handleNext}
                  className="p-1 text-slate-300 hover:text-white hover:bg-slate-700 rounded transition-colors"
                  title={tr('Next ad', 'अगला', 'اگلا')}
                >
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={handleDismiss}
              className="p-1 text-slate-400 hover:text-white hover:bg-white/10 rounded-lg transition-colors"
              title={tr('Dismiss', 'बंद करें', 'بند کریں')}
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Theater Video Modal */}
      {isVideoModalOpen && isVideo && (
        <div
          className="fixed inset-0 z-50 bg-black/90 backdrop-blur-md flex items-center justify-center p-4"
          onClick={() => setIsVideoModalOpen(false)}
        >
          <div
            className="bg-slate-950 border border-amber-400/40 rounded-2xl max-w-4xl w-full overflow-hidden shadow-2xl relative"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-3 bg-slate-900 border-b border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Video className="w-4 h-4 text-amber-400" />
                <span className="text-sm font-bold text-white">{adTitle}</span>
              </div>
              <button
                type="button"
                onClick={() => setIsVideoModalOpen(false)}
                className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-white/10"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="relative aspect-video bg-black flex items-center justify-center">
              <video
                ref={modalVideoRef}
                src={currentAd.video_url}
                poster={currentAd.image_url}
                autoPlay
                controls
                loop={isLoopEnabled}
                className="w-full h-full object-contain"
              />
            </div>

            <div className="p-4 bg-slate-900 flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs text-slate-300 max-w-xl">{adDescription}</p>

              <button
                type="button"
                onClick={() => {
                  setIsVideoModalOpen(false);
                  handleClick();
                }}
                className="px-5 py-2 bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs rounded-xl shadow transition-all flex items-center gap-1.5"
              >
                <span>{ctaLabel}</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

