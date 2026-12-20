import type { InspectedMediaResult, MediaProvider } from '../types';

const IMAGE_EXT_RE = /\.(jpe?g|png|webp|gif|avif)(\?.*)?$/i;
const VIDEO_EXT_RE = /\.(mp4|webm|mov|m4v)(\?.*)?$/i;

export function parseMediaUrlClient(rawUrl: string): InspectedMediaResult {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    return {
      valid: false,
      provider: 'external_other',
      mediaKind: 'image',
      url: rawUrl,
      embedUrl: '',
      isEmbeddable: false,
      note: 'Please enter a complete URL starting with https://',
      error: 'Please enter a complete URL starting with https://',
    };
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    return {
      valid: false,
      provider: 'external_other',
      mediaKind: 'image',
      url: rawUrl,
      embedUrl: '',
      isEmbeddable: false,
      note: 'Only http and https URLs are supported.',
      error: 'Only http and https URLs are supported.',
    };
  }

  const host = parsed.hostname.toLowerCase().replace(/^www\./, '');
  const fullUrl = parsed.toString();

  // YouTube
  if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'youtu.be' || host === 'youtube-nocookie.com') {
    let videoId = '';
    if (host === 'youtu.be') {
      videoId = parsed.pathname.split('/').filter(Boolean)[0] || '';
    } else if (parsed.pathname.startsWith('/shorts/')) {
      videoId = parsed.pathname.split('/')[2] || '';
    } else if (parsed.pathname.startsWith('/embed/')) {
      videoId = parsed.pathname.split('/')[2] || '';
    } else {
      videoId = parsed.searchParams.get('v') || '';
    }

    if (!/^[a-zA-Z0-9_-]{6,20}$/.test(videoId)) {
      return {
        valid: false,
        provider: 'youtube',
        mediaKind: 'video',
        url: fullUrl,
        embedUrl: '',
        isEmbeddable: false,
        note: 'Paste a full YouTube video or Shorts URL containing a valid video ID.',
        error: 'Could not extract a valid YouTube video ID.',
      };
    }

    return {
      valid: true,
      provider: 'youtube',
      mediaKind: 'video',
      url: fullUrl,
      embedUrl: `https://www.youtube-nocookie.com/embed/${videoId}`,
      isEmbeddable: true,
      thumbnailUrl: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
      note: 'YouTube video ready for privacy-enhanced embedding. Private videos will not play for visitors.',
    };
  }

  // TikTok
  if (host === 'tiktok.com' || host === 'vm.tiktok.com' || host === 'vt.tiktok.com') {
    const match = parsed.pathname.match(/\/video\/(\d{10,25})/);
    if (match?.[1]) {
      return {
        valid: true,
        provider: 'tiktok',
        mediaKind: 'video',
        url: fullUrl,
        embedUrl: `https://www.tiktok.com/embed/v2/${match[1]}`,
        isEmbeddable: true,
        thumbnailUrl: '',
        note: 'TikTok video configured with TikTok embed player. Private posts will not play inline.',
      };
    }
    return {
      valid: true,
      provider: 'tiktok',
      mediaKind: 'video',
      url: fullUrl,
      embedUrl: '',
      isEmbeddable: false,
      note: 'Short TikTok share link detected. Paste the desktop URL with /video/... for inline playback, or visitors can open it directly on TikTok.',
    };
  }

  // Vimeo
  if (host === 'vimeo.com' || host === 'player.vimeo.com') {
    const match = parsed.pathname.match(/\/(\d{6,14})/);
    if (match?.[1]) {
      return {
        valid: true,
        provider: 'vimeo',
        mediaKind: 'video',
        url: fullUrl,
        embedUrl: `https://player.vimeo.com/video/${match[1]}`,
        isEmbeddable: true,
        note: 'Vimeo video configured for embedded playback.',
      };
    }
  }

  // WhatsApp
  if (host === 'wa.me' || host === 'api.whatsapp.com' || host === 'chat.whatsapp.com' || host === 'whatsapp.com') {
    return {
      valid: true,
      provider: 'whatsapp',
      mediaKind: 'video',
      url: fullUrl,
      embedUrl: '',
      isEmbeddable: false,
      note: 'WhatsApp does not support inline video embedding. Customers will see an Open in WhatsApp action button.',
    };
  }

  if (IMAGE_EXT_RE.test(parsed.pathname) || (host.includes('cloudinary.com') && parsed.pathname.includes('/image/'))) {
    return {
      valid: true,
      provider: 'direct_image',
      mediaKind: 'image',
      url: fullUrl,
      embedUrl: fullUrl,
      isEmbeddable: true,
      thumbnailUrl: fullUrl,
      note: 'Direct image link detected. Ensure the image host allows public viewing.',
    };
  }

  if (VIDEO_EXT_RE.test(parsed.pathname) || (host.includes('cloudinary.com') && parsed.pathname.includes('/video/'))) {
    return {
      valid: true,
      provider: 'direct_video',
      mediaKind: 'video',
      url: fullUrl,
      embedUrl: fullUrl,
      isEmbeddable: true,
      note: 'Direct HTML5 video file detected.',
    };
  }

  return {
    valid: true,
    provider: 'external_other',
    mediaKind: 'image',
    url: fullUrl,
    embedUrl: '',
    isEmbeddable: false,
    note: 'External link recognized. Because direct embedding is not verified for this host, it will appear as an external link button.',
  };
}

export function getProviderLabel(provider: MediaProvider): string {
  switch (provider) {
    case 'firebase_storage':
      return 'Direct Upload';
    case 'youtube':
      return 'YouTube';
    case 'tiktok':
      return 'TikTok';
    case 'whatsapp':
      return 'WhatsApp';
    case 'vimeo':
      return 'Vimeo';
    case 'direct_image':
      return 'Hosted Image';
    case 'direct_video':
      return 'Hosted Video';
    default:
      return 'External Link';
  }
}

export function isSafeHttpUrl(url?: string): boolean {
  if (!url) return false;
  if (url.startsWith('/src/assets/')) return true;
  try {
    const u = new URL(url);
    return u.protocol === 'https:' || u.protocol === 'http:';
  } catch {
    return false;
  }
}
