import { ExternalLink, MessageCircle, Play, ShieldAlert } from 'lucide-react';
import type { MediaProvider } from '../types';
import { getProviderLabel, isSafeHttpUrl } from '../lib/mediaParser';
import { SafeImage } from './SafeImage';

interface MediaEmbedCardProps {
  title: string;
  caption?: string;
  provider: MediaProvider;
  mediaKind: 'image' | 'video' | 'logo' | 'profile';
  url: string;
  embedUrl?: string;
  isEmbeddable: boolean;
  aspectClass?: string;
  onAction?: React.ReactNode;
}

export function MediaEmbedCard({
  title,
  caption,
  provider,
  mediaKind,
  url,
  embedUrl,
  isEmbeddable,
  aspectClass = 'aspect-video',
  onAction,
}: MediaEmbedCardProps) {
  const safeUrl = isSafeHttpUrl(url) ? url : '';
  const safeEmbed = isSafeHttpUrl(embedUrl) ? embedUrl : '';

  const renderPreview = () => {
    if (!safeUrl) {
      return (
        <div className={`${aspectClass} w-full bg-[#ECEFF4] flex flex-col items-center justify-center text-[#647082] p-6 text-center`}>
          <ShieldAlert className="w-7 h-7 mb-2 opacity-60" strokeWidth={1.5} />
          <p className="text-xs font-medium">Invalid or restricted media link</p>
        </div>
      );
    }

    // Embedded YouTube / TikTok / Vimeo
    if (isEmbeddable && safeEmbed && (provider === 'youtube' || provider === 'tiktok' || provider === 'vimeo')) {
      return (
        <div className={`${aspectClass} w-full bg-[#17202E] relative overflow-hidden`}>
          <iframe
            src={safeEmbed}
            title={title}
            className="w-full h-full border-0"
            loading="lazy"
            referrerPolicy="no-referrer"
            sandbox="allow-scripts allow-same-origin allow-presentation allow-popups"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          />
        </div>
      );
    }

    // Direct HTML5 Video
    if (isEmbeddable && (provider === 'direct_video' || (provider === 'firebase_storage' && mediaKind === 'video'))) {
      return (
        <div className={`${aspectClass} w-full bg-[#17202E] overflow-hidden`}>
          <video
            src={safeUrl}
            controls
            preload="metadata"
            className="w-full h-full object-contain bg-black"
          >
            Your browser cannot play this video inline.
          </video>
        </div>
      );
    }

    // Image / Logo / Profile / Direct Hosted Image
    if (isEmbeddable && (mediaKind === 'image' || mediaKind === 'logo' || mediaKind === 'profile' || provider === 'direct_image')) {
      return (
        <div className={`${aspectClass} w-full bg-[#ECEFF4] overflow-hidden`}>
          <SafeImage src={safeUrl} alt={title} fallbackTitle={title} />
        </div>
      );
    }

    // WhatsApp (explicitly honest external open link — never pretended to be an inline video)
    if (provider === 'whatsapp') {
      return (
        <div className={`${aspectClass} w-full bg-[#1C3B32] text-white flex flex-col items-center justify-center p-6 text-center`}>
          <MessageCircle className="w-8 h-8 mb-3 text-[#C5DDD3]" strokeWidth={1.6} />
          <p className="text-sm font-medium mb-1">WhatsApp Media / Contact Link</p>
          <p className="text-xs text-white/75 max-w-xs mb-4 leading-relaxed">
            WhatsApp does not allow embedded players on websites. Open directly to view or message.
          </p>
          <a
            href={safeUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-4 py-2 bg-[#1D6F52] hover:bg-[#175A42] text-white text-xs font-medium rounded-xl transition-colors whitespace-nowrap"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            Open in WhatsApp
          </a>
        </div>
      );
    }

    // Non-embeddable external link fallback
    return (
      <div className={`${aspectClass} w-full bg-[#243245] text-white flex flex-col items-center justify-center p-6 text-center`}>
        <Play className="w-8 h-8 mb-3 text-white/70" strokeWidth={1.5} />
        <p className="text-sm font-medium mb-1">{getProviderLabel(provider)} External Link</p>
        <p className="text-xs text-white/70 max-w-xs mb-4 leading-relaxed">
          Inline preview is not permitted by this provider or privacy setting. Open safely on the host site.
        </p>
        <a
          href={safeUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 px-4 py-2 bg-white text-[#17202E] hover:bg-[#EEF3F8] text-xs font-medium rounded-xl transition-colors whitespace-nowrap"
        >
          <ExternalLink className="w-3.5 h-3.5" />
          Open on {getProviderLabel(provider)}
        </a>
      </div>
    );
  };

  return (
    <article className="bg-white border border-[#E5E8EE] rounded-2xl shadow-[0_4px_20px_rgba(23,32,46,0.03)] overflow-hidden flex flex-col">
      {renderPreview()}
      <div className="p-4 flex flex-col gap-2 flex-1">
        <div className="flex items-center justify-between gap-2 text-xs text-[#647082]">
          <span>{getProviderLabel(provider)}</span>
          <span aria-hidden="true">·</span>
          <span>{isEmbeddable ? 'Inline Preview' : 'External Open'}</span>
          {safeUrl && (
            <a
              href={safeUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="ml-auto inline-flex items-center gap-1 text-[#1F4E79] hover:underline whitespace-nowrap"
            >
              Open
              <ExternalLink className="w-3 h-3" />
            </a>
          )}
        </div>
        <h4 className="font-display text-sm font-semibold text-[#17202E] leading-snug line-clamp-1">
          {title}
        </h4>
        {caption && <p className="text-xs text-[#647082] leading-relaxed line-clamp-2">{caption}</p>}
        {onAction && <div className="pt-2 mt-auto border-t border-[#E5E8EE]/80">{onAction}</div>}
      </div>
    </article>
  );
}
