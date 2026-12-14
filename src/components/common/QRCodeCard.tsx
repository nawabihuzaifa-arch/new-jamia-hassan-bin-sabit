import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Copy, Check, Download, Share2, Smartphone, Building2, QrCode } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { normalizeAccountType } from '../../services/supabaseDataService';

interface QRCodeCardProps {
  value?: string;
  qrImageUrl?: string;
  title: string;
  titleUr: string;
  titleHi?: string;
  subtitle?: string;
  upiId?: string;
  accountTitle?: string;
  accountNo?: string;
  bankName?: string;
  ifscCode?: string;
  branchName?: string;
  accountType?: string;
  amount?: number;
  size?: number;
  badgeText?: string;
  badgeColor?: 'emerald' | 'amber' | 'blue' | 'teal' | 'purple';
}

export const QRCodeCard: React.FC<QRCodeCardProps> = ({
  value = '',
  qrImageUrl,
  title,
  titleUr,
  titleHi,
  subtitle,
  upiId,
  accountTitle,
  accountNo,
  bankName,
  ifscCode,
  branchName,
  accountType,
  amount,
  size = 220,
  badgeText,
  badgeColor = 'emerald'
}) => {
  const { t, pickText, fontClass, direction, formatCurrency, formatText } = useLanguage();
  const [generatedQrUrl, setGeneratedQrUrl] = useState<string>('');
  const [copiedKey, setCopiedKey] = useState<'upi' | 'acc' | 'ifsc' | 'link' | null>(null);

  const hasValidUpiUri = Boolean(value && value.trim() && !value.includes('pa=&'));

  useEffect(() => {
    if (qrImageUrl && qrImageUrl.trim()) {
      setGeneratedQrUrl('');
      return;
    }
    if (!hasValidUpiUri) {
      setGeneratedQrUrl('');
      return;
    }
    QRCode.toDataURL(value, {
      width: size * 2,
      margin: 2,
      color: {
        dark: '#0f172a',
        light: '#ffffff'
      }
    })
      .then(url => setGeneratedQrUrl(url))
      .catch(err => console.error('Failed to generate QR code:', err));
  }, [value, size, qrImageUrl, hasValidUpiUri]);

  const activeQrSrc = qrImageUrl?.trim() || generatedQrUrl;

  const handleCopy = (text: string, type: 'upi' | 'acc' | 'ifsc' | 'link') => {
    if (!text) return;
    navigator.clipboard.writeText(text);
    setCopiedKey(type);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const handleDownload = () => {
    if (!activeQrSrc) return;
    const a = document.createElement('a');
    a.href = activeQrSrc;
    a.download = `JHB-QR-${title.replace(/\s+/g, '-').toLowerCase()}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const badgeClasses: Record<NonNullable<QRCodeCardProps['badgeColor']>, string> = {
    emerald: 'bg-emerald-100 text-emerald-900 border-emerald-300',
    amber: 'bg-amber-100 text-amber-950 border-amber-300',
    blue: 'bg-blue-100 text-blue-900 border-blue-300',
    teal: 'bg-teal-100 text-teal-900 border-teal-300',
    purple: 'bg-purple-100 text-purple-900 border-purple-300'
  };

  const displayTitle = pickText(title, titleHi, titleUr);

  return (
    <div dir={direction} className={`bg-white rounded-3xl p-6 border border-slate-200 shadow-md flex flex-col items-center text-center space-y-4 ${fontClass}`}>
      {badgeText && (
        <span className={`text-[11px] font-bold px-3 py-1 rounded-md border ${badgeClasses[badgeColor]}`}>
          {badgeText}
        </span>
      )}

      <div className="space-y-1">
        <h4 className={`text-lg font-bold text-slate-900 ${fontClass} leading-relaxed`}>{displayTitle}</h4>
        {subtitle && <p className={`text-[11px] text-slate-500 ${fontClass}`}>{subtitle}</p>}
      </div>

      {/* QR Code Container or Bank-Only Badge */}
      {activeQrSrc ? (
        <div className="p-3 bg-white border-2 border-dashed border-slate-200 rounded-2xl shadow-inner relative group">
          <img
            src={activeQrSrc}
            alt={displayTitle}
            className="w-48 h-48 object-contain rounded-lg bg-white"
          />
          {qrImageUrl && (
            <span className="mt-2 inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded">
              <QrCode className="w-3 h-3" />
              <span>{t('qr_custom_image_label')}</span>
            </span>
          )}
          {amount && amount > 0 && (
            <div className="mt-2 bg-emerald-950 text-gold-400 text-xs font-bold px-3 py-1 rounded-lg shadow-sm border border-gold-400/50 tabular-nums">
              {formatCurrency(amount)}
            </div>
          )}
        </div>
      ) : (
        <div className="w-full p-5 bg-slate-50 border border-slate-200 rounded-2xl text-center space-y-2">
          <Building2 className="w-8 h-8 text-emerald-700 mx-auto" />
          <p className={`text-xs font-semibold text-slate-700 ${fontClass}`}>
            {pickText(
              'Direct Bank Transfer Channel Active',
              'सीधा बैंक ट्रांसफर माध्यम सक्रिय है',
              'براہِ راست بینک ٹرانسفر چینل فعال ہے'
            )}
          </p>
          {amount && amount > 0 && (
            <div className="inline-block bg-emerald-950 text-gold-400 text-xs font-bold px-3 py-1 rounded-lg tabular-nums">
              {formatCurrency(amount)}
            </div>
          )}
        </div>
      )}

      {/* UPI & Bank Particulars with Quick Copy */}
      <div className="w-full space-y-2 text-xs">
        {upiId && (
          <div className="flex items-center justify-between p-2.5 bg-slate-50 rounded-xl border border-slate-200">
            <div className="text-start min-w-0">
              <span className={`text-[10px] text-slate-500 block font-medium ${fontClass}`}>{t('upi_id_label')}</span>
              <span className="font-mono font-bold text-slate-800 break-all">{formatText(upiId)}</span>
            </div>
            <button
              type="button"
              onClick={() => handleCopy(upiId, 'upi')}
              className="px-2 py-1.5 hover:bg-slate-200 rounded-lg text-slate-600 transition-colors shrink-0 ms-2 flex items-center gap-1 text-[11px] font-semibold"
              title={t('copy_upi')}
            >
              {copiedKey === 'upi' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
              <span className="hidden sm:inline">{copiedKey === 'upi' ? t('copy_success') : t('copy_upi')}</span>
            </button>
          </div>
        )}

        {(accountNo || bankName || accountTitle) && (
          <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-2 text-start">
            {accountTitle && (
              <div className="flex justify-between gap-2 text-[11px]">
                <span className={`text-slate-500 ${fontClass}`}>{t('bank_account_holder')}:</span>
                <span className="font-bold text-slate-800 text-end">{accountTitle}</span>
              </div>
            )}
            {bankName && (
              <div className="flex justify-between gap-2 text-[11px]">
                <span className={`text-slate-500 ${fontClass}`}>{t('bank_name_label')}:</span>
                <span className="font-semibold text-slate-800 text-end">{bankName}</span>
              </div>
            )}
            {branchName && (
              <div className="flex justify-between gap-2 text-[11px]">
                <span className={`text-slate-500 ${fontClass}`}>{t('bank_branch_label')}:</span>
                <span className="text-slate-700 text-end">{branchName}</span>
              </div>
            )}
            {accountType && (() => {
              const normalizedType = normalizeAccountType(accountType);
              const accountTypeLabel =
                normalizedType === 'zakat_dedicated'
                  ? t('acct_type_zakat_dedicated')
                  : normalizedType === 'savings'
                  ? t('acct_type_savings')
                  : normalizedType === 'current'
                  ? t('acct_type_current')
                  : normalizedType === 'waqf'
                  ? t('acct_type_waqf')
                  : t('acct_type_trust');
              return (
                <div className="flex justify-between gap-2 text-[11px]">
                  <span className={`text-slate-500 ${fontClass}`}>{t('bank_account_type')}:</span>
                  <span className={`font-semibold text-[10px] text-slate-700 text-end ${fontClass}`}>
                    {accountTypeLabel}
                  </span>
                </div>
              );
            })()}
            {accountNo && (
              <div className="flex items-center justify-between pt-1.5 border-t border-slate-200">
                <div className="min-w-0">
                  <span className={`text-[10px] text-slate-500 block ${fontClass}`}>{t('bank_account_no')}</span>
                  <span className="font-mono font-bold text-slate-900 break-all">{formatText(accountNo)}</span>
                </div>
                <button
                  type="button"
                  onClick={() => handleCopy(accountNo, 'acc')}
                  className="px-2 py-1 hover:bg-slate-200 rounded-lg text-slate-600 transition-colors shrink-0 ms-2 flex items-center gap-1 text-[11px] font-semibold"
                  title={t('copy_account')}
                >
                  {copiedKey === 'acc' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedKey === 'acc' ? t('copy_success') : t('copy_account')}</span>
                </button>
              </div>
            )}
            {ifscCode && (
              <div className="flex items-center justify-between pt-1.5 border-t border-slate-200">
                <div className="min-w-0">
                  <span className={`text-[10px] text-slate-500 block ${fontClass}`}>{t('bank_ifsc_label')}</span>
                  <span className="font-mono font-bold text-slate-900 break-all">{formatText(ifscCode)}</span>
                </div>
                <button
                  type="button"
                  onClick={() => handleCopy(ifscCode, 'ifsc')}
                  className="px-2 py-1 hover:bg-slate-200 rounded-lg text-slate-600 transition-colors shrink-0 ms-2 flex items-center gap-1 text-[11px] font-semibold"
                  title={t('copy_ifsc')}
                >
                  {copiedKey === 'ifsc' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedKey === 'ifsc' ? t('copy_success') : t('copy_ifsc')}</span>
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Action Buttons */}
      <div className="flex items-center gap-2 w-full pt-1">
        {activeQrSrc && (
          <button
            type="button"
            onClick={handleDownload}
            className={`flex-1 py-2 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors ${fontClass}`}
          >
            <Download className="w-3.5 h-3.5" />
            <span>{pickText('Download QR', 'QR डाउनलोड करें', 'کیو آر ڈاؤن لوڈ کریں')}</span>
          </button>
        )}

        {(hasValidUpiUri || upiId || accountNo) && (
          <button
            type="button"
            onClick={() =>
              handleCopy(
                hasValidUpiUri
                  ? value
                  : [title, bankName, accountTitle, accountNo, ifscCode, upiId].filter(Boolean).join(' | '),
                'link'
              )
            }
            className={`flex-1 py-2 px-3 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-900 border border-emerald-200 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors ${fontClass}`}
          >
            {copiedKey === 'link' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Share2 className="w-3.5 h-3.5" />}
            <span>
              {copiedKey === 'link'
                ? t('copy_success')
                : pickText('Copy Details', 'विवरण कॉपी करें', 'تفصیلات کاپی کریں')}
            </span>
          </button>
        )}
      </div>

      <div className={`text-[10px] text-slate-400 flex items-center gap-1.5 ${fontClass}`}>
        <Smartphone className="w-3 h-3 text-slate-400 shrink-0" />
        <span>
          {pickText(
            'Scan with any banking or UPI app or transfer via IFSC/Account',
            'किसी भी बैंक या UPI ऐप से स्कैन करें अथवा बैंक खाते में भेजें',
            'کسی بھی بینکنگ یا یو پی آئی ایپ سے اسکین کریں یا بینک ٹرانسفر کریں'
          )}
        </span>
      </div>
    </div>
  );
};
