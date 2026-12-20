import type { AppLanguage } from './i18n';
import { translateToAmharic } from './i18n';
import { formatZAR } from './seedData';
import type { BusinessPublic, Competition } from '../types';

export function buildCompetitionShareUrl(competitionId: string): string {
  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const url = new URL(origin || 'https://example.com');
  url.searchParams.set('prize', competitionId);
  return url.toString();
}

export function buildBusinessShareUrl(businessId: string): string {
  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const url = new URL(origin || 'https://example.com');
  url.searchParams.set('business', businessId);
  return url.toString();
}

export function buildCompetitionShareText(
  competition: Competition,
  lang: AppLanguage,
  includeUrl = true,
): string {
  const url = buildCompetitionShareUrl(competition.id);
  const title = lang === 'am' ? translateToAmharic(competition.title) : competition.title;
  const biz = lang === 'am' ? translateToAmharic(competition.businessName) : competition.businessName;
  const remaining = Math.max(0, competition.totalNumbers - competition.soldCount);

  if (lang === 'am') {
    return [
      `${title}`,
      `${biz} · ዋጋ ${formatZAR(competition.prizeValue)}`,
      `አንድ ዕድለኛ ቁጥር: ${formatZAR(competition.ticketPrice)} · ${remaining.toLocaleString()} ቀርተዋል`,
      `የዕጣ ቀን: ${competition.drawDate}`,
      includeUrl ? `\nይመልከቱ እና ቁጥሮችዎን ይምረጡ:\n${url}` : '',
    ]
      .filter(Boolean)
      .join('\n');
  }

  return [
    `${title}`,
    `${biz} · Prize Value ${formatZAR(competition.prizeValue)}`,
    `${formatZAR(competition.ticketPrice)} per lucky number · ${remaining.toLocaleString()} remaining`,
    `Draw Date: ${competition.drawDate}`,
    includeUrl ? `\nView full gallery & reserve your numbers:\n${url}` : '',
  ]
    .filter(Boolean)
    .join('\n');
}

export function buildBusinessShareText(business: BusinessPublic, lang: AppLanguage): string {
  const url = buildBusinessShareUrl(business.id);
  const name = lang === 'am' ? translateToAmharic(business.businessName) : business.businessName;
  const desc = lang === 'am' ? translateToAmharic(business.description) : business.description;
  const city = lang === 'am' ? translateToAmharic(business.city) : business.city;

  if (lang === 'am') {
    return [
      `${name} (${city})`,
      desc,
      `\nየንግዱን ዝርዝር እና ሽልማቶች ይመልከቱ:\n${url}`,
    ].join('\n');
  }
  return [
    `${name} (${city})`,
    desc,
    `\nExplore verified listings and contact details:\n${url}`,
  ].join('\n');
}

export function buildWhatsAppShareUrl(text: string): string {
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}

export function buildWhatsAppDirectUrl(phone: string, text?: string): string {
  const digits = phone.replace(/\D/g, '');
  if (!digits) return buildWhatsAppShareUrl(text || '');
  return text
    ? `https://wa.me/${digits}?text=${encodeURIComponent(text)}`
    : `https://wa.me/${digits}`;
}

export function buildFacebookShareUrl(shareUrl: string, quote?: string): string {
  const params = new URLSearchParams({ u: shareUrl });
  if (quote) params.set('quote', quote);
  return `https://www.facebook.com/sharer/sharer.php?${params.toString()}`;
}

export function buildTelegramShareUrl(shareUrl: string, text: string): string {
  const params = new URLSearchParams({ url: shareUrl, text });
  return `https://t.me/share/url?${params.toString()}`;
}

export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // fallback below
  }
  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

export async function downloadRemoteImage(imageUrl: string, filenameBase: string): Promise<boolean> {
  try {
    const response = await fetch(imageUrl);
    if (!response.ok) return false;
    const blob = await response.blob();
    const ext = blob.type.includes('png') ? 'png' : blob.type.includes('webp') ? 'webp' : 'jpg';
    const objectUrl = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = objectUrl;
    a.download = `${filenameBase.replace(/[^a-zA-Z0-9_-]+/g, '-').slice(0, 48)}.${ext}`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(objectUrl), 1500);
    return true;
  } catch {
    return false;
  }
}

export interface NativeShareOutcome {
  supported: boolean;
  shared: boolean;
  cancelled?: boolean;
}

export async function tryNativeShare(options: {
  title: string;
  text: string;
  url: string;
  imageUrl?: string;
}): Promise<NativeShareOutcome> {
  if (typeof navigator === 'undefined' || typeof navigator.share !== 'function') {
    return { supported: false, shared: false };
  }

  try {
    const payload: ShareData = {
      title: options.title,
      text: options.text,
      url: options.url,
    };

    // Attach image file when browser supports file sharing (Android Chrome, iOS Safari)
    if (options.imageUrl && typeof navigator.canShare === 'function') {
      try {
        const res = await fetch(options.imageUrl);
        if (res.ok) {
          const blob = await res.blob();
          const ext = blob.type.includes('png') ? 'png' : 'jpg';
          const file = new File([blob], `product.${ext}`, { type: blob.type || 'image/jpeg' });
          if (navigator.canShare({ files: [file] })) {
            payload.files = [file];
          }
        }
      } catch {
        // Proceed sharing text + URL even if image cannot be bundled cross-origin
      }
    }

    await navigator.share(payload);
    return { supported: true, shared: true };
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      return { supported: true, shared: false, cancelled: true };
    }
    return { supported: true, shared: false };
  }
}

/**
 * Compresses large camera photographs client-side before upload so mobile uploads
 * stay fast, affordable on cellular data, and crisp across phones and desktops.
 */
export async function compressImageFile(
  file: File,
  maxDimension = 1600,
  quality = 0.84,
): Promise<File> {
  if (!file.type.startsWith('image/') || file.type === 'image/gif' || file.size < 180 * 1024) {
    return file;
  }

  return new Promise((resolve) => {
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      const scale = Math.min(1, maxDimension / Math.max(img.width, img.height));
      const targetW = Math.max(1, Math.round(img.width * scale));
      const targetH = Math.max(1, Math.round(img.height * scale));
      const canvas = document.createElement('canvas');
      canvas.width = targetW;
      canvas.height = targetH;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(file);
        return;
      }
      ctx.drawImage(img, 0, 0, targetW, targetH);
      canvas.toBlob(
        (blob) => {
          if (!blob || blob.size >= file.size) {
            resolve(file);
            return;
          }
          const cleanName = file.name.replace(/\.[^.]+$/, '') + '.jpg';
          resolve(new File([blob], cleanName, { type: 'image/jpeg' }));
        },
        'image/jpeg',
        quality,
      );
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(file);
    };
    img.src = objectUrl;
  });
}
