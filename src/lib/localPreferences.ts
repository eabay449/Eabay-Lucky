export type SocialPlatformId =
  | 'whatsapp'
  | 'facebook'
  | 'instagram'
  | 'tiktok'
  | 'youtube'
  | 'telegram';

export interface SocialAccountLink {
  platform: SocialPlatformId;
  handleOrUrl: string;
  normalizedUrl: string;
  connectedAtIso: string;
}

const FAVORITES_KEY = 'eabay_lucky_favorites';
const SOCIAL_LINKS_PREFIX = 'eabay_lucky_social_';
const MEDIA_ORDER_PREFIX = 'eabay_lucky_media_order_';

export function loadFavorites(): string[] {
  try {
    const raw = window.localStorage.getItem(FAVORITES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export function saveFavorites(ids: string[]): void {
  try {
    window.localStorage.setItem(FAVORITES_KEY, JSON.stringify(Array.from(new Set(ids))));
  } catch {
    // ignore storage quota
  }
}

export function normalizeSocialInput(
  platform: SocialPlatformId,
  rawInput: string,
): { valid: boolean; normalizedUrl: string; error?: string } {
  const value = rawInput.trim();
  if (!value) return { valid: false, normalizedUrl: '', error: 'Enter a valid profile URL or username.' };

  if (/^https?:\/\//i.test(value)) {
    try {
      const parsed = new URL(value);
      if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
        return { valid: false, normalizedUrl: '', error: 'Only http and https links are allowed.' };
      }
      return { valid: true, normalizedUrl: parsed.toString() };
    } catch {
      return { valid: false, normalizedUrl: '', error: 'Please enter a valid web address.' };
    }
  }

  const handle = value.replace(/^@+/, '').trim();
  if (!handle || /\s/.test(handle)) {
    return { valid: false, normalizedUrl: '', error: 'Enter a valid username without spaces or a full https:// link.' };
  }

  switch (platform) {
    case 'whatsapp': {
      const digits = value.replace(/\D/g, '');
      if (digits.length < 7) {
        return { valid: false, normalizedUrl: '', error: 'Enter a valid WhatsApp phone number with country code.' };
      }
      return { valid: true, normalizedUrl: `https://wa.me/${digits}` };
    }
    case 'facebook':
      return { valid: true, normalizedUrl: `https://www.facebook.com/${encodeURIComponent(handle)}` };
    case 'instagram':
      return { valid: true, normalizedUrl: `https://www.instagram.com/${encodeURIComponent(handle)}` };
    case 'tiktok':
      return { valid: true, normalizedUrl: `https://www.tiktok.com/@${encodeURIComponent(handle)}` };
    case 'youtube':
      return { valid: true, normalizedUrl: `https://www.youtube.com/@${encodeURIComponent(handle)}` };
    case 'telegram':
      return { valid: true, normalizedUrl: `https://t.me/${encodeURIComponent(handle)}` };
  }
}

export function loadSocialLinks(businessId: string): SocialAccountLink[] {
  try {
    const raw = window.localStorage.getItem(`${SOCIAL_LINKS_PREFIX}${businessId}`);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as SocialAccountLink[]) : [];
  } catch {
    return [];
  }
}

export function saveSocialLinks(businessId: string, links: SocialAccountLink[]): void {
  try {
    window.localStorage.setItem(`${SOCIAL_LINKS_PREFIX}${businessId}`, JSON.stringify(links));
  } catch {
    // ignore storage quota
  }
}

export function loadMediaOrder(businessId: string): string[] {
  try {
    const raw = window.localStorage.getItem(`${MEDIA_ORDER_PREFIX}${businessId}`);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export function saveMediaOrder(businessId: string, orderedIds: string[]): void {
  try {
    window.localStorage.setItem(`${MEDIA_ORDER_PREFIX}${businessId}`, JSON.stringify(orderedIds));
  } catch {
    // ignore storage quota
  }
}

export function sortMediaByOrder<T extends { id: string }>(items: T[], orderedIds: string[]): T[] {
  if (!orderedIds.length) return items;
  const rank = new Map<string, number>();
  orderedIds.forEach((id, idx) => rank.set(id, idx));
  return [...items].sort((a, b) => {
    const ra = rank.has(a.id) ? rank.get(a.id)! : Number.MAX_SAFE_INTEGER;
    const rb = rank.has(b.id) ? rank.get(b.id)! : Number.MAX_SAFE_INTEGER;
    return ra - rb;
  });
}
