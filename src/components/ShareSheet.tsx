import { useState } from 'react';
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  FileText,
  MessageCircle,
  Send,
  Share2,
  X,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import {
  buildBusinessShareText,
  buildBusinessShareUrl,
  buildCompetitionShareText,
  buildCompetitionShareUrl,
  buildFacebookShareUrl,
  buildTelegramShareUrl,
  buildWhatsAppShareUrl,
  copyToClipboard,
  downloadRemoteImage,
  tryNativeShare,
} from '../lib/sharing';
import type { BusinessPublic, Competition } from '../types';
import { SafeImage } from './SafeImage';

export type ShareTarget =
  | { kind: 'competition'; item: Competition }
  | { kind: 'business'; item: BusinessPublic };

interface ShareSheetProps {
  target: ShareTarget | null;
  onClose: () => void;
  onToast: (text: string, tone?: 'success' | 'error' | 'info') => void;
}

export function ShareSheet({ target, onClose, onToast }: ShareSheetProps) {
  const { lang } = useLanguage();
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedText, setCopiedText] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [sharingNative, setSharingNative] = useState(false);

  if (!target) return null;

  const isComp = target.kind === 'competition';
  const shareUrl = isComp
    ? buildCompetitionShareUrl(target.item.id)
    : buildBusinessShareUrl(target.item.id);
  const shareText = isComp
    ? buildCompetitionShareText(target.item, lang, true)
    : buildBusinessShareText(target.item, lang);
  const captionOnly = isComp
    ? buildCompetitionShareText(target.item, lang, false)
    : target.item.description;
  const title = isComp ? target.item.title : target.item.businessName;
  const imageUrl = isComp ? target.item.primaryImageUrl : target.item.logoUrl;

  const handleCopyLink = async () => {
    const ok = await copyToClipboard(shareUrl);
    if (ok) {
      setCopiedLink(true);
      onToast('Share link copied to clipboard.');
      setTimeout(() => setCopiedLink(false), 2000);
    } else {
      onToast('Could not copy link automatically. Select and copy the URL below.', 'error');
    }
  };

  const handleCopyCaption = async () => {
    const ok = await copyToClipboard(shareText);
    if (ok) {
      setCopiedText(true);
      onToast('Product details & link copied.');
      setTimeout(() => setCopiedText(false), 2000);
    } else {
      onToast('Could not copy description automatically.', 'error');
    }
  };

  const handleNativeShare = async () => {
    setSharingNative(true);
    try {
      const result = await tryNativeShare({
        title,
        text: captionOnly,
        url: shareUrl,
        imageUrl,
      });
      if (!result.supported) {
        await handleCopyCaption();
        onToast('Native share menu is not supported on this browser. Caption & link copied instead.', 'info');
      } else if (result.shared) {
        onToast('Shared successfully.');
      }
    } finally {
      setSharingNative(false);
    }
  };

  const handleDownloadImage = async () => {
    if (!imageUrl) return;
    setDownloading(true);
    const ok = await downloadRemoteImage(imageUrl, title);
    setDownloading(false);
    if (ok) {
      onToast('Image downloaded and ready to share.');
    } else {
      onToast('Could not download this external image directly. Open or save it from the gallery.', 'info');
    }
  };

  const handleCopyAndOpenApp = async (platform: 'instagram' | 'tiktok', appUrl: string) => {
    await copyToClipboard(shareText);
    onToast(
      platform === 'instagram'
        ? 'Caption & link copied. Paste directly inside Instagram.'
        : 'Caption & link copied. Paste directly inside TikTok.',
      'info',
    );
    const anchor = document.createElement('a');
    anchor.href = appUrl;
    anchor.target = '_blank';
    anchor.rel = 'noopener noreferrer';
    anchor.click();
  };

  const whatsAppUrl = buildWhatsAppShareUrl(shareText);
  const facebookUrl = buildFacebookShareUrl(shareUrl, captionOnly);
  const telegramUrl = buildTelegramShareUrl(shareUrl, captionOnly);

  return (
    <div
      className="fixed inset-0 z-[65] bg-[#17202E]/45 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4 animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-label="Share"
      onClick={onClose}
    >
      <div
        className="bg-white border border-[#E5E8EE] rounded-t-3xl sm:rounded-2xl shadow-[0_24px_80px_rgba(23,32,46,0.22)] w-full sm:max-w-lg max-h-[90vh] overflow-y-auto p-5 sm:p-6 space-y-5 animate-slide-up pb-safe"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-10 h-1 bg-[#D5DAE3] rounded-full mx-auto sm:hidden -mt-1" />

        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-12 h-12 rounded-xl overflow-hidden bg-[#ECEFF4] border border-[#E5E8EE] shrink-0">
              <SafeImage src={imageUrl} alt={title} fallbackTitle={title} />
            </div>
            <div className="min-w-0">
              <p className="text-xs text-[#647082]">
                {isComp ? 'Share Listing' : 'Share Business Profile'}
              </p>
              <h3 className="font-display text-base font-semibold text-[#17202E] truncate">
                {title}
              </h3>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="min-w-[44px] min-h-[44px] -m-2 flex items-center justify-center rounded-xl text-[#647082] hover:bg-[#F5F6F8] hover:text-[#17202E] transition-colors shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Unique Public Share Link */}
        <div className="space-y-2">
          <label className="block text-xs font-medium text-[#17202E]">Public Share Link</label>
          <div className="flex gap-2">
            <input
              type="text"
              readOnly
              value={shareUrl}
              onFocus={(e) => e.currentTarget.select()}
              className="flex-1 min-w-0 px-3.5 py-2.5 bg-[#F5F6F8] border border-[#D5DAE3] rounded-xl text-xs font-mono text-[#17202E] truncate"
            />
            <button
              type="button"
              onClick={handleCopyLink}
              className="min-h-[44px] px-4 bg-[#1F4E79] hover:bg-[#173B5C] text-white text-xs font-medium rounded-xl inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
            >
              {copiedLink ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              {copiedLink ? 'Copied' : 'Copy Link'}
            </button>
          </div>
        </div>

        {/* Native Phone Share Menu (best for WhatsApp groups & other apps) */}
        <button
          type="button"
          disabled={sharingNative}
          onClick={handleNativeShare}
          className="w-full min-h-[48px] px-4 py-3 bg-[#17202E] hover:bg-[#253247] text-white text-sm font-medium rounded-xl inline-flex items-center justify-center gap-2 transition-colors active:scale-[0.99]"
        >
          <Share2 className="w-4 h-4" />
          Share to Other Apps & Groups
        </button>

        {/* Direct Social Channels Grid */}
        <div className="space-y-2">
          <p className="text-xs font-medium text-[#647082]">Send directly to social platforms</p>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            <a
              href={whatsAppUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[48px] px-3 py-2.5 rounded-xl bg-[#F0F5F2] border border-[#CDE0D5] text-[#1D6F52] hover:bg-[#E2EDE7] text-xs font-medium inline-flex items-center justify-center gap-2 transition-colors"
            >
              <MessageCircle className="w-4 h-4 shrink-0" />
              WhatsApp
            </a>
            <a
              href={facebookUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[48px] px-3 py-2.5 rounded-xl bg-[#EEF3F8] border border-[#D7E2EE] text-[#1F4E79] hover:bg-[#DFE8F2] text-xs font-medium inline-flex items-center justify-center gap-2 transition-colors"
            >
              <ExternalLink className="w-4 h-4 shrink-0" />
              Facebook
            </a>
            <a
              href={telegramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[48px] px-3 py-2.5 rounded-xl bg-[#F0F6FA] border border-[#CFE0EB] text-[#1D5E80] hover:bg-[#E2EEF6] text-xs font-medium inline-flex items-center justify-center gap-2 transition-colors"
            >
              <Send className="w-4 h-4 shrink-0" />
              Telegram
            </a>
            <button
              type="button"
              onClick={() => handleCopyAndOpenApp('instagram', 'https://www.instagram.com/')}
              className="min-h-[48px] px-3 py-2.5 rounded-xl bg-[#F8F4F6] border border-[#E6D7DE] text-[#6E3B52] hover:bg-[#F1E8EC] text-xs font-medium inline-flex items-center justify-center gap-2 transition-colors"
            >
              <ExternalLink className="w-4 h-4 shrink-0" />
              Instagram
            </button>
            <button
              type="button"
              onClick={() => handleCopyAndOpenApp('tiktok', 'https://www.tiktok.com/upload')}
              className="min-h-[48px] px-3 py-2.5 rounded-xl bg-[#F5F6F8] border border-[#D5DAE3] text-[#17202E] hover:bg-[#EAECEF] text-xs font-medium inline-flex items-center justify-center gap-2 transition-colors"
            >
              <ExternalLink className="w-4 h-4 shrink-0" />
              TikTok
            </button>
            <button
              type="button"
              onClick={handleCopyCaption}
              className="min-h-[48px] px-3 py-2.5 rounded-xl bg-[#F5F6F8] border border-[#D5DAE3] text-[#17202E] hover:bg-[#EAECEF] text-xs font-medium inline-flex items-center justify-center gap-2 transition-colors"
            >
              {copiedText ? <Check className="w-4 h-4 shrink-0 text-[#1D6F52]" /> : <FileText className="w-4 h-4 shrink-0" />}
              Copy Details
            </button>
          </div>
        </div>

        {/* Ready-to-share caption preview & image download */}
        <div className="p-4 bg-[#F5F6F8] border border-[#E5E8EE] rounded-2xl space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-[#17202E]">Ready-to-Share Caption</span>
            {imageUrl && (
              <button
                type="button"
                disabled={downloading}
                onClick={handleDownloadImage}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1F4E79] hover:underline whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" />
                {downloading ? 'Downloading...' : 'Download Image'}
              </button>
            )}
          </div>
          <pre className="text-xs text-[#647082] whitespace-pre-wrap font-sans leading-relaxed max-h-28 overflow-y-auto">
            {shareText}
          </pre>
        </div>

        <p className="text-[11px] text-[#647082] leading-relaxed">
          Use your phone&apos;s share button above to send directly to WhatsApp groups, Instagram Stories, or messaging apps. For Instagram and TikTok web links, your caption and URL are copied automatically so you can paste immediately.
        </p>
      </div>
    </div>
  );
}
