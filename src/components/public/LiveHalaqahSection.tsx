import React, { useState } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { useAuth } from '../../context/AuthContext';
import { supabaseDataService } from '../../services/supabaseDataService';
import { 
  Radio, 
  Calendar, 
  Clock, 
  User, 
  Lock, 
  ExternalLink, 
  CheckCircle, 
  AlertCircle,
  Video
} from 'lucide-react';

interface LiveHalaqahSectionProps {
  onOpenAuth: () => void;
}

export const LiveHalaqahSection: React.FC<LiveHalaqahSectionProps> = ({ onOpenAuth }) => {
  const { language, t, fontClass, direction } = useLanguage();
  const tr = (en: string, hi: string, ur: string) =>
    language === 'ur' ? ur : language === 'hi' ? hi : en;

  const { isAuthenticated, role, profile } = useAuth();
  const [meetingUrl, setMeetingUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const handleAccessMeeting = async () => {
    if (!isAuthenticated) {
      onOpenAuth();
      return;
    }

    setLoading(true);
    setStatusMessage(null);
    try {
      const res = await supabaseDataService.getClassMeetingLink('cls-on-tafseer', profile?.id, profile?.id, profile?.role);
      if (res.link) {
        setMeetingUrl(res.link);
      } else {
        setStatusMessage(res.error || tr(
          'Access to live link requires verified active enrollment.',
          'लाइव लिंक तक पहुँच के लिए सत्यापित सक्रिय नामांकन आवश्यक है।',
          'لائیو لنک تک رسائی کے لیے باضابطہ داخلے کی تصدیق لازم ہے۔'
        ));
      }
    } catch {
      setStatusMessage(tr('Verification error occurred', 'सत्यापन त्रुटि उत्पन्न हुई', 'تصدیق کے دوران خرابی پیش آئی'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <section dir={direction} className={`py-16 bg-white border-b border-slate-200 ${fontClass}`}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-gradient-to-br from-rose-950 via-slate-900 to-emerald-950 text-white rounded-3xl p-8 sm:p-12 shadow-2xl border-2 border-rose-800/40 relative overflow-hidden">
          {/* Ambient Glow */}
          <div className="absolute top-0 right-0 -mr-16 -mt-16 w-80 h-80 rounded-full bg-rose-600/10 blur-3xl pointer-events-none"></div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            {/* Left Content */}
            <div className="lg:col-span-8 space-y-6">
              <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-rose-600/20 border border-rose-500/40 text-rose-300 text-xs font-semibold">
                <Radio className="w-4 h-4 text-rose-400 animate-pulse" />
                <span>{t('halaqah_badge')}</span>
              </div>

              <h2 className={`text-2xl sm:text-4xl font-bold ${fontClass} text-white leading-tight`}>
                {t('halaqah_title')}
              </h2>

              <p className="text-slate-300 text-sm sm:text-base leading-relaxed">
                {t('halaqah_desc')}
              </p>

              {/* Schedule and Instructor Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
                <div className="bg-white/5 border border-white/10 rounded-xl p-3.5 flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-rose-900/60 flex items-center justify-center text-rose-400 shrink-0">
                    <User className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-[11px] text-slate-400">{tr('Instructor', 'प्रशिक्षक', 'استاذِ محترم')}</div>
                    <div className="text-xs font-semibold text-white">
                      {tr('Maulana Dr. Saeed Ahmad', 'मौलाना डॉ. सईद अहमद', 'مولانا ڈاکٹر سعید احمد')}
                    </div>
                  </div>
                </div>

                <div className="bg-white/5 border border-white/10 rounded-xl p-3.5 flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-emerald-900/60 flex items-center justify-center text-emerald-400 shrink-0">
                    <Calendar className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-[11px] text-slate-400">{tr('Broadcast Days', 'प्रसारण दिवस', 'ایامِ نشریات')}</div>
                    <div className="text-xs font-semibold text-white">
                      {tr('Saturday & Sunday (Weekly)', 'शनिवार एवं रविवार (साप्ताहिक)', 'ہفتہ اور اتوار (Weekly)')}
                    </div>
                  </div>
                </div>

                <div className="bg-white/5 border border-white/10 rounded-xl p-3.5 flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-amber-900/60 flex items-center justify-center text-amber-400 shrink-0">
                    <Clock className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-[11px] text-slate-400">{tr('Timing', 'समय', 'وقت')}</div>
                    <div className="text-xs font-semibold text-white font-mono">08:00 PM - 09:30 PM IST</div>
                  </div>
                </div>
              </div>

              {/* Security Privacy Notice */}
              <div className="flex items-center gap-2 text-xs text-rose-200/90 bg-rose-950/50 p-3 rounded-lg border border-rose-900/50">
                <Lock className="w-4 h-4 text-rose-400 shrink-0" />
                <span>{t('halaqah_link_secure_note')}</span>
              </div>
            </div>

            {/* Right Interactive Access Box */}
            <div className="lg:col-span-4 bg-slate-900/90 rounded-2xl p-6 border border-slate-700/80 shadow-xl space-y-5">
              <div className="text-center space-y-1">
                <div className="w-12 h-12 rounded-full bg-rose-600/20 text-rose-400 mx-auto flex items-center justify-center mb-2">
                  <Video className="w-6 h-6" />
                </div>
                <h3 className="font-bold text-white text-base">
                  {tr('Live Classroom Portal', 'लाइव कक्षा पोर्टल', 'لائیو نشریات روم')}
                </h3>
                <p className="text-xs text-slate-400 font-mono">
                  {tr('Class ID: cls-on-tafseer', 'कक्षा ID: cls-on-tafseer', 'کلاس ID: cls-on-tafseer')}
                </p>
              </div>

              {meetingUrl ? (
                <div className="space-y-3 bg-emerald-950/60 border border-emerald-500/40 rounded-xl p-4 text-center">
                  <div className="flex items-center justify-center gap-1.5 text-emerald-400 text-xs font-semibold">
                    <CheckCircle className="w-4 h-4" />
                    <span>{tr('Access Verified', 'पहुँच सत्यापित', 'رسائی تصدیق شدہ')}</span>
                  </div>
                  <a
                    href={meetingUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full py-2.5 px-4 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-lg shadow transition-colors flex items-center justify-center gap-2"
                  >
                    <span>{tr('Join on Google Meet', 'Google Meet पर जुड़ें', 'گوگل میٹ پر شامل ہوں')}</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                  <p className="text-[10px] text-slate-400 font-mono break-all">
                    {meetingUrl}
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  <button
                    onClick={handleAccessMeeting}
                    disabled={loading}
                    className="w-full py-3 px-4 bg-rose-600 hover:bg-rose-500 disabled:bg-slate-700 text-white font-bold text-sm rounded-xl shadow-lg transition-colors flex items-center justify-center gap-2"
                  >
                    {loading ? (
                      <span>{tr('Verifying...', 'सत्यापन हो रहा है...', 'تصدیق جاری ہے...')}</span>
                    ) : (
                      <>
                        <Radio className="w-4 h-4" />
                        <span>
                          {isAuthenticated
                            ? tr('Get Meeting Link', 'मीटिंग लिंक प्राप्त करें', 'میٹنگ لنک حاصل کریں')
                            : tr('Login to Join', 'जुड़ने के लिए लॉगिन करें', 'لاگ ان کر کے شامل ہوں')}
                        </span>
                      </>
                    )}
                  </button>

                  {statusMessage && (
                    <div className="flex items-start gap-2 text-xs text-amber-300 bg-amber-950/50 p-2.5 rounded border border-amber-900">
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                      <span>{statusMessage}</span>
                    </div>
                  )}

                  <div className="text-center text-[11px] text-slate-400">
                    {isAuthenticated ? (
                      <span>
                        {tr(
                          `Logged in as: ${profile?.full_name} (${role})`,
                          `लॉगिन: ${profile?.full_name} (${role})`,
                          `خوش آمدید: ${profile?.full_name} (${role})`
                        )}
                      </span>
                    ) : (
                      <span>
                        {tr(
                          'Attendees must register to join',
                          'भाग लेने के लिए पंजीकरण आवश्यक है',
                          'عام سامعین کیلئے رجسٹریشن لازم ہے'
                        )}
                      </span>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
