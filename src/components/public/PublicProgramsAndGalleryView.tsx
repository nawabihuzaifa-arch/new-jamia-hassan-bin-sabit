import React, { useState, useEffect } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { supabaseDataService } from '../../services/supabaseDataService';
import { WeeklyProgram, MediaItem } from '../../types';
import { 
  Calendar, 
  Clock, 
  MapPin, 
  Video, 
  Play, 
  Image as ImageIcon, 
  Radio, 
  Users, 
  Share2, 
  ExternalLink, 
  X, 
  Download, 
  Sparkles, 
  BookOpen, 
  Volume2,
  Filter,
  Check
} from 'lucide-react';

export const PublicProgramsAndGalleryView: React.FC = () => {
  const { language, direction, fontClass, pickText, formatNumber } = useLanguage();
  const [activeTab, setActiveTab] = useState<'programs' | 'gallery'>('programs');

  // Programs State
  const [programs, setPrograms] = useState<WeeklyProgram[]>([]);
  const [programFilter, setProgramFilter] = useState<string>('all');

  // Gallery State
  const [mediaItems, setMediaItems] = useState<MediaItem[]>([]);
  const [galleryFilter, setGalleryFilter] = useState<string>('all');
  const [selectedVideo, setSelectedVideo] = useState<MediaItem | null>(null);
  const [selectedPhoto, setSelectedPhoto] = useState<MediaItem | null>(null);
  const [shareNotice, setShareNotice] = useState<string | null>(null);

  useEffect(() => {
    supabaseDataService.getWeeklyPrograms().then(data => setPrograms(data));
    supabaseDataService.getMediaItems().then(data => setMediaItems(data));
  }, []);

  const handleShareProgram = (prog: WeeklyProgram) => {
    const text = pickText(
      `*JAMIA HASSAN BIN SABIT: ${prog.title}*\nSpeaker: ${prog.speaker}\nSchedule: ${prog.day_time}\nVenue: ${prog.location}\nDetails: https://jamiahassanbinsabit.edu`,
      `*जामिया हस्सान बिन साबित: ${prog.title}*\nवक्ता: ${prog.speaker}\nसमय: ${prog.day_time}\nस्थान: ${prog.location}\nविवरण: https://jamiahassanbinsabit.edu`,
      `*جامعہ حسّان بن ثابتؓ: ${prog.title_ur}*\nبیان / درس: ${prog.speaker_ur}\nاوقات: ${prog.day_time_ur}\nمقام: ${prog.location_ur}\nمزید تفصیلات: https://jamiahassanbinsabit.edu`
    );

    if (navigator.share) {
      navigator.share({ title: prog.title, text }).catch(() => {});
    } else {
      navigator.clipboard.writeText(text);
      setShareNotice(prog.id);
      setTimeout(() => setShareNotice(null), 2500);
    }
  };

  const filteredPrograms = programFilter === 'all'
    ? programs
    : programs.filter(p => p.category === programFilter);

  const filteredMedia = galleryFilter === 'all'
    ? mediaItems
    : mediaItems.filter(m => m.category === galleryFilter);

  return (
    <div dir={direction} className={`max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10 animate-in fade-in duration-300 ${fontClass}`}>
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-emerald-950 via-slate-900 to-teal-950 text-white rounded-3xl p-8 sm:p-12 shadow-2xl border-b-4 border-amber-400 relative overflow-hidden">
        <div className="absolute -end-12 -top-12 w-64 h-64 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10 max-w-3xl space-y-3">
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-emerald-800/80 text-gold-300 text-xs font-semibold border border-emerald-600/50">
            <Sparkles className="w-3.5 h-3.5" />
            <span>
              {pickText(
                'Public Gatherings, Lectures & Archives',
                'सार्वजनिक सभाएँ, व्याख्यान एवं संग्रह',
                'عوامی مجالس، خطابات و علمی سرگرمیاں'
              )}
            </span>
          </div>
          <h2 className={`text-3xl sm:text-5xl font-bold leading-tight text-white ${fontClass}`}>
            {pickText(
              'Weekly Programs & Media Gallery',
              'साप्ताहिक कार्यक्रम एवं मीडिया गैलरी',
              'ہفتہ وار پروگرامز و میڈیا گیلری'
            )}
          </h2>
          <p className={`text-sm sm:text-base text-slate-300 leading-relaxed ${fontClass}`}>
            {pickText(
              'Official weekly Quran study halaqahs, Friday discourses, youth gatherings, and audiovisual archives of JAMIA HASSAN BIN SABIT.',
              'जामिया हस्सान बिन साबित के तत्वावधान में आयोजित साप्ताहिक क़ुरआन हल्क़े, जुमा बयान, प्रशिक्षण सभाएँ और वीडियो/फ़ोटो संग्रह।',
              'جامعہ حسّان بن ثابتؓ کے زیرِ اہتمام منعقد ہونے والے دروسِ قرآن، خطباتِ جمعہ، تربیتی مجالس اور تصویری و ویڈیو ریکارڈنگز۔'
            )}
          </p>

          {/* Navigation Sub-Tabs */}
          <div className="flex flex-wrap items-center gap-3 pt-4">
            <button
              onClick={() => setActiveTab('programs')}
              className={`px-5 py-2.5 rounded-xl font-bold text-xs sm:text-sm flex items-center gap-2 transition-all shadow ${
                activeTab === 'programs'
                  ? 'bg-amber-400 text-slate-950 scale-105'
                  : 'bg-emerald-900/60 hover:bg-emerald-800/80 text-emerald-100'
              }`}
            >
              <Calendar className="w-4 h-4" />
              <span>{pickText('Weekly & Monthly Programs', 'साप्ताहिक व मासिक कार्यक्रम', 'ہفتہ وار و ماہانہ پروگرامز')}</span>
              <span className="ms-1 text-[10px] px-1.5 py-0.5 rounded-full bg-slate-950/20">{formatNumber(programs.length)}</span>
            </button>

            <button
              onClick={() => setActiveTab('gallery')}
              className={`px-5 py-2.5 rounded-xl font-bold text-xs sm:text-sm flex items-center gap-2 transition-all shadow ${
                activeTab === 'gallery'
                  ? 'bg-amber-400 text-slate-950 scale-105'
                  : 'bg-emerald-900/60 hover:bg-emerald-800/80 text-emerald-100'
              }`}
            >
              <ImageIcon className="w-4 h-4" />
              <span>{pickText('Media Gallery & Videos', 'मीडिया गैलरी (वीडियो व फ़ोटो)', 'میڈیا گیلری (ویڈیوز و تصاویر)')}</span>
              <span className="ms-1 text-[10px] px-1.5 py-0.5 rounded-full bg-slate-950/20">{formatNumber(mediaItems.length)}</span>
            </button>
          </div>
        </div>
      </div>

      {/* ================================================================ */}
      {/* TAB 1: WEEKLY & MONTHLY PROGRAMS */}
      {/* ================================================================ */}
      {activeTab === 'programs' && (
        <div className="space-y-6">
          {/* Filters Bar */}
          <div className="flex items-center justify-between flex-wrap gap-3 pb-2 border-b border-slate-200">
            <div className="flex items-center gap-2 text-xs font-semibold overflow-x-auto pb-1 max-w-full">
              <span className="text-slate-400 flex items-center gap-1 shrink-0">
                <Filter className="w-3.5 h-3.5" />
                <span>{pickText('Filter:', 'फ़िल्टर:', 'فلٹر:')}</span>
              </span>
              {[
                { id: 'all', label_en: 'All Programs', label_hi: 'सभी कार्यक्रम', label_ur: 'تمام پروگرامز' },
                { id: 'dars', label_en: 'Dars-e-Quran', label_hi: 'दरस-ए-क़ुरआन', label_ur: 'درسِ قرآن' },
                { id: 'halaqah', label_en: 'Juma Halaqah', label_hi: 'जुमा बयान', label_ur: 'جمعہ بیان' },
                { id: 'majlis', label_en: 'Tarbiyati Majlis', label_hi: 'तरबियती मजलिस', label_ur: 'تربیتی مجلس' },
                { id: 'conference', label_en: 'Conferences', label_hi: 'सम्मेलन', label_ur: 'کانفرنسز' },
                { id: 'quran_circle', label_en: 'Tajweed Circles', label_hi: 'तजवीद हल्क़ा', label_ur: 'حلقۂ تجوید' }
              ].map(cat => (
                <button
                  key={cat.id}
                  onClick={() => setProgramFilter(cat.id)}
                  className={`px-3 py-1.5 rounded-xl transition-colors whitespace-nowrap ${
                    programFilter === cat.id
                      ? 'bg-emerald-800 text-white shadow-sm'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {pickText(cat.label_en, cat.label_hi, cat.label_ur)}
                </button>
              ))}
            </div>

            <div className="text-xs text-slate-500 font-medium">
              {formatNumber(filteredPrograms.length)} {pickText('programs listed', 'कार्यक्रम सूचीबद्ध', 'پروگرامز درج ہیں')}
            </div>
          </div>

          {/* Programs Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {filteredPrograms.map(prog => (
              <div
                key={prog.id}
                className="bg-white rounded-3xl p-6 sm:p-7 border border-slate-200 shadow-sm hover:shadow-md transition-shadow flex flex-col justify-between space-y-5"
              >
                <div className="space-y-3">
                  {/* Category & Audience Badges */}
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold px-3 py-1 rounded-full bg-emerald-100 text-emerald-950 border border-emerald-300">
                      {prog.mode === 'hybrid'
                        ? pickText('Online + Campus', 'ऑनलाइन + कैंपस', 'حاضری و آن لائن')
                        : prog.mode === 'online'
                        ? pickText('Online Live Stream', 'ऑनलाइन लाइव स्ट्रीम', 'آن لائن لائیو نشریات')
                        : pickText('In-Person Campus', 'कैंपस में प्रत्यक्ष', 'حضوری کیمپس')}
                    </span>

                    <span className="text-[11px] font-semibold text-slate-500 flex items-center gap-1">
                      <Users className="w-3.5 h-3.5 text-slate-400" />
                      <span>
                        {prog.audience === 'all'
                          ? pickText('Open to All', 'सभी के लिए खुला', 'عام شرکت')
                          : pickText('Brothers Only', 'केवल भाइयों के लिए', 'برائے برادران')}
                      </span>
                    </span>
                  </div>

                  {/* Program Title */}
                  <div>
                    <h3 className={`text-xl font-bold text-slate-900 leading-snug ${fontClass}`}>
                      {pickText(prog.title, prog.title_hi, prog.title_ur)}
                    </h3>
                    <p className="text-xs text-slate-500 font-medium mt-0.5 font-urdu">
                      {pickText(prog.title_ur, prog.title_ur, prog.title)}
                    </p>
                  </div>

                  {/* Speaker Info */}
                  <div className="flex items-center gap-2 p-3 bg-emerald-50/60 rounded-2xl border border-emerald-100 text-xs">
                    <BookOpen className="w-4 h-4 text-emerald-700 shrink-0" />
                    <div>
                      <span className="text-[10px] text-slate-400 block font-medium">
                        {pickText('Instructor / Speaker:', 'प्रशिक्षक / वक्ता:', 'فاضلِ محترم / مقرر:')}
                      </span>
                      <strong className={`text-emerald-950 text-sm ${fontClass}`}>
                        {pickText(prog.speaker, prog.speaker_hi, prog.speaker_ur)}
                      </strong>
                    </div>
                  </div>

                  {/* Schedule & Venue Details */}
                  <div className="space-y-2 text-xs text-slate-600">
                    <div className="flex items-center gap-2">
                      <Clock className="w-4 h-4 text-amber-600 shrink-0" />
                      <span className={fontClass}>{pickText(prog.day_time, prog.day_time_hi, prog.day_time_ur)}</span>
                    </div>

                    <div className="flex items-center gap-2">
                      <MapPin className="w-4 h-4 text-slate-500 shrink-0" />
                      <span className={fontClass}>{pickText(prog.location, prog.location_hi, prog.location_ur)}</span>
                    </div>
                  </div>

                  {/* Description */}
                  <p className={`text-xs text-slate-600 leading-relaxed pt-1 ${fontClass}`}>
                    {pickText(prog.description, prog.description_hi, prog.description_ur)}
                  </p>
                </div>

                {/* Actions */}
                <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-3">
                  <button
                    onClick={() => handleShareProgram(prog)}
                    className="py-2 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold flex items-center gap-1.5 transition-colors"
                  >
                    {shareNotice === prog.id ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Share2 className="w-3.5 h-3.5" />}
                    <span>
                      {shareNotice === prog.id
                        ? pickText('Copied!', 'कॉपी किया गया!', 'تفصیلات کاپی ہوگئیں')
                        : pickText('Share', 'साझा करें', 'شیئر کریں')}
                    </span>
                  </button>

                  {prog.live_stream_url ? (
                    <a
                      href={prog.live_stream_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="py-2 px-4 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold flex items-center gap-1.5 shadow transition-colors"
                    >
                      <Radio className="w-3.5 h-3.5 animate-pulse" />
                      <span>{pickText('Watch Live Stream', 'लाइव प्रसारण देखें', 'لائیو نشریات دیکھیں')}</span>
                    </a>
                  ) : (
                    <span className="text-[11px] text-emerald-800 font-bold px-3 py-1.5 bg-emerald-50 rounded-xl">
                      {pickText('In-Person Attendance Welcome', 'प्रत्यक्ष उपस्थिति का स्वागत है', 'حاضری شرکت خوش آمدید')}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ================================================================ */}
      {/* TAB 2: MEDIA GALLERY (VIDEOS & PHOTOGRAPHY) */}
      {/* ================================================================ */}
      {activeTab === 'gallery' && (
        <div className="space-y-6">
          {/* Gallery Filters Bar */}
          <div className="flex items-center justify-between flex-wrap gap-3 pb-2 border-b border-slate-200">
            <div className="flex items-center gap-2 text-xs font-semibold overflow-x-auto pb-1 max-w-full">
              <span className="text-slate-400 flex items-center gap-1 shrink-0">
                <Filter className="w-3.5 h-3.5" />
                <span>{pickText('Category:', 'श्रेणी:', 'شعبہ منتخب کریں:')}</span>
              </span>
              {[
                { id: 'all', label_en: 'All Media', label_hi: 'सभी मीडिया', label_ur: 'تمام میڈیا' },
                { id: 'lecture', label_en: 'Video Lectures', label_hi: 'वीडियो व्याख्यान', label_ur: 'علمی دروس' },
                { id: 'campus', label_en: 'Campus & Library', label_hi: 'कैंपस व पुस्तकालय', label_ur: 'کیمپس و کتب خانہ' },
                { id: 'conference', label_en: 'Conferences & Events', label_hi: 'सम्मेलन व कार्यक्रम', label_ur: 'کانفرنسز و تقریبات' },
                { id: 'recitation', label_en: 'Quran Recitations', label_hi: 'क़ुरआन तिलावत', label_ur: 'حسنِ قراءت' }
              ].map(cat => (
                <button
                  key={cat.id}
                  onClick={() => setGalleryFilter(cat.id)}
                  className={`px-3 py-1.5 rounded-xl transition-colors whitespace-nowrap ${
                    galleryFilter === cat.id
                      ? 'bg-amber-600 text-white shadow-sm'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {pickText(cat.label_en, cat.label_hi, cat.label_ur)}
                </button>
              ))}
            </div>

            <div className="text-xs text-slate-500 font-medium">
              {formatNumber(filteredMedia.length)} {pickText('media files available', 'मीडिया फ़ाइलें उपलब्ध', 'میڈیا فائلز دستیاب ہیں')}
            </div>
          </div>

          {/* Media Items Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredMedia.map(item => (
              <div
                key={item.id}
                className="bg-white rounded-3xl overflow-hidden border border-slate-200 shadow-sm hover:shadow-lg transition-all group flex flex-col justify-between"
              >
                {/* Media Thumbnail with Overlay */}
                <div
                  className="relative aspect-video w-full overflow-hidden bg-slate-900 cursor-pointer"
                  onClick={() => item.media_type === 'video' ? setSelectedVideo(item) : setSelectedPhoto(item)}
                >
                  <img
                    src={item.thumbnail_url}
                    alt={item.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                  <div className="absolute inset-0 bg-black/30 group-hover:bg-black/10 transition-colors" />

                  {/* Play Button for Video */}
                  {item.media_type === 'video' ? (
                    <div className="absolute inset-0 flex items-center justify-center">
                      <div className="w-12 h-12 rounded-full bg-rose-600/90 text-white flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform">
                        <Play className="w-5 h-5 fill-white ml-0.5" />
                      </div>
                    </div>
                  ) : (
                    <div className="absolute top-3 end-3 bg-black/60 text-white text-[10px] px-2.5 py-1 rounded-full flex items-center gap-1 backdrop-blur-sm">
                      <ImageIcon className="w-3 h-3" />
                      <span>{pickText('Photo', 'फ़ोटो', 'تصویر')}</span>
                    </div>
                  )}

                  {/* Duration Badge */}
                  {item.duration && (
                    <div className="absolute bottom-3 end-3 bg-black/70 text-white text-[10px] font-mono font-bold px-2 py-0.5 rounded backdrop-blur-sm">
                      {item.duration}
                    </div>
                  )}
                </div>

                {/* Details */}
                <div className="p-5 space-y-2.5 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="text-[11px] text-slate-400 flex items-center justify-between">
                      <span>{item.date}</span>
                      <span className="capitalize px-2 py-0.5 rounded bg-slate-100 text-slate-600 font-medium">
                        {item.category}
                      </span>
                    </div>

                    <h4 className={`text-base font-bold text-slate-900 mt-1 leading-snug line-clamp-2 ${fontClass}`}>
                      {pickText(item.title, item.title_hi, item.title_ur)}
                    </h4>

                    {item.speaker && (
                      <p className={`text-xs text-emerald-800 font-semibold mt-1 ${fontClass}`}>
                        {pickText(item.speaker, item.speaker_hi || item.speaker, item.speaker_ur || item.speaker)}
                      </p>
                    )}

                    <p className={`text-xs text-slate-600 line-clamp-2 mt-1 leading-relaxed ${fontClass}`}>
                      {pickText(item.description, item.description_hi, item.description_ur)}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                    <button
                      onClick={() => item.media_type === 'video' ? setSelectedVideo(item) : setSelectedPhoto(item)}
                      className="text-xs font-bold text-emerald-800 hover:text-emerald-950 flex items-center gap-1"
                    >
                      <span>
                        {item.media_type === 'video'
                          ? pickText('Watch Lecture', 'व्याख्यान देखें', 'ویڈیو دیکھیں')
                          : pickText('View Full Image', 'पूर्ण छवि देखें', 'مکمل تصویر دیکھیں')}
                      </span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ================================================================ */}
      {/* VIDEO PLAYER MODAL */}
      {/* ================================================================ */}
      {selectedVideo && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className={`bg-slate-950 text-white rounded-3xl max-w-4xl w-full overflow-hidden shadow-2xl border border-slate-800 space-y-4 p-6 animate-in zoom-in-95 ${fontClass}`}>
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div>
                <h3 className={`text-lg font-bold text-white ${fontClass}`}>
                  {pickText(selectedVideo.title, selectedVideo.title_hi, selectedVideo.title_ur)}
                </h3>
                <p className="text-xs text-slate-400">
                  {pickText(
                    selectedVideo.speaker || '',
                    selectedVideo.speaker_hi || selectedVideo.speaker || '',
                    selectedVideo.speaker_ur || selectedVideo.speaker || ''
                  )} • {selectedVideo.date}
                </p>
              </div>
              <button
                onClick={() => setSelectedVideo(null)}
                className="w-8 h-8 rounded-full bg-slate-800 hover:bg-slate-700 flex items-center justify-center text-slate-300"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Video Player Container */}
            <div className="aspect-video w-full bg-black rounded-2xl overflow-hidden shadow-inner flex items-center justify-center">
              <iframe
                src={selectedVideo.url}
                title={selectedVideo.title}
                className="w-full h-full border-0"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            </div>

            <p className={`text-xs text-slate-300 leading-relaxed ${fontClass}`}>
              {pickText(selectedVideo.description, selectedVideo.description_hi, selectedVideo.description_ur)}
            </p>
          </div>
        </div>
      )}

      {/* ================================================================ */}
      {/* PHOTO LIGHTBOX MODAL */}
      {/* ================================================================ */}
      {selectedPhoto && (
        <div className="fixed inset-0 z-50 bg-black/90 backdrop-blur-md flex items-center justify-center p-4">
          <div className={`bg-slate-900 text-white rounded-3xl max-w-4xl w-full overflow-hidden shadow-2xl border border-slate-800 p-6 space-y-4 animate-in zoom-in-95 ${fontClass}`}>
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div>
                <h3 className={`text-lg font-bold text-white ${fontClass}`}>
                  {pickText(selectedPhoto.title, selectedPhoto.title_hi, selectedPhoto.title_ur)}
                </h3>
                <p className="text-xs text-slate-400">{selectedPhoto.date}</p>
              </div>
              <button
                onClick={() => setSelectedPhoto(null)}
                className="w-8 h-8 rounded-full bg-slate-800 hover:bg-slate-700 flex items-center justify-center text-slate-300"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="max-h-[65vh] w-full flex items-center justify-center bg-black/50 rounded-2xl overflow-hidden">
              <img
                src={selectedPhoto.url}
                alt={selectedPhoto.title}
                className="max-h-[65vh] w-auto object-contain rounded-xl"
              />
            </div>

            <div className="flex items-center justify-between flex-wrap gap-3 pt-2">
              <p className={`text-xs text-slate-300 max-w-xl ${fontClass}`}>
                {pickText(selectedPhoto.description, selectedPhoto.description_hi, selectedPhoto.description_ur)}
              </p>

              <a
                href={selectedPhoto.url}
                target="_blank"
                rel="noopener noreferrer"
                download
                className="px-4 py-2 bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-semibold rounded-xl flex items-center gap-1.5 transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                <span>{pickText('Download Photo', 'फ़ोटो डाउनलोड करें', 'تصویر ڈاؤنلوڈ کریں')}</span>
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
