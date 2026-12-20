import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import express, { type Request, type Response } from 'express';
import { z } from 'zod';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const ADMIN_EMAIL = 'eabayesa@gmail.com';

// Read Firebase web config strictly for public Identity Toolkit verify token calls
let firebaseApiKey = '';
try {
  const cfgPath = path.resolve(__dirname, 'firebase-applet-config.json');
  if (fs.existsSync(cfgPath)) {
    const raw = JSON.parse(fs.readFileSync(cfgPath, 'utf-8')) as { apiKey?: string };
    firebaseApiKey = raw.apiKey || '';
  }
} catch {
  // Handled gracefully when checking token
}

// Server-side encryption key (AES-256-GCM) with ephemeral fallback for local preview
const rawEncKey = process.env.ENCRYPTION_KEY?.trim() || '';
const ENCRYPTION_KEY_BUF: Buffer = rawEncKey
  ? /^[0-9a-fA-F]{64}$/.test(rawEncKey)
    ? Buffer.from(rawEncKey, 'hex')
    : crypto.createHash('sha256').update(rawEncKey).digest()
  : crypto.randomBytes(32);

const OTP_HMAC_SECRET = process.env.OTP_SECRET?.trim() || crypto.randomBytes(32).toString('hex');

interface VerifiedFirebaseUser {
  localId: string;
  email: string;
  emailVerified: boolean;
}

interface OtpSession {
  uid: string;
  phone: string;
  codeHash: string;
  expiresAt: number;
  lastSentAt: number;
  attempts: number;
  verified: boolean;
}

const otpStore = new Map<string, OtpSession>();

function normalizePhone(input: string): string {
  const cleaned = input.replace(/[^\d+]/g, '');
  if (cleaned.startsWith('0') && cleaned.length === 10) {
    return `+27${cleaned.slice(1)}`;
  }
  if (!cleaned.startsWith('+') && cleaned.length >= 9) {
    return `+${cleaned}`;
  }
  return cleaned;
}

function maskPhone(phone: string): string {
  if (phone.length < 6) return '****';
  return `${phone.slice(0, 4)}****${phone.slice(-3)}`;
}

function maskIdNumber(idVal: string): string {
  const clean = idVal.trim();
  if (clean.length <= 4) return '****';
  return `${'•'.repeat(Math.min(clean.length - 4, 10))}${clean.slice(-4)}`;
}

function hmacOtp(uid: string, phone: string, code: string): string {
  return crypto
    .createHmac('sha256', OTP_HMAC_SECRET)
    .update(`${uid}:${phone}:${code}`)
    .digest('hex');
}

function timingSafeHexEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'hex');
  const bufB = Buffer.from(b, 'hex');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

async function verifyFirebaseIdToken(req: Request): Promise<VerifiedFirebaseUser | null> {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) return null;
  const idToken = authHeader.slice(7).trim();
  if (!idToken || idToken.length > 4096 || !firebaseApiKey) return null;

  try {
    const resp = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(firebaseApiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
      },
    );
    if (!resp.ok) return null;
    const data = (await resp.json()) as {
      users?: Array<{ localId?: string; email?: string; emailVerified?: boolean }>;
    };
    const u = data.users?.[0];
    if (!u?.localId || !u.email) return null;
    return {
      localId: u.localId,
      email: u.email.toLowerCase(),
      emailVerified: Boolean(u.emailVerified),
    };
  } catch {
    return null;
  }
}

function isPrivateOrLocalHostname(hostname: string): boolean {
  const h = hostname.toLowerCase();
  if (
    h === 'localhost' ||
    h === '127.0.0.1' ||
    h === '0.0.0.0' ||
    h === '::1' ||
    h.endsWith('.local') ||
    h.endsWith('.internal')
  ) {
    return true;
  }
  const ipv4Match = h.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (ipv4Match) {
    const a = Number(ipv4Match[1]);
    const b = Number(ipv4Match[2]);
    if (a === 10 || a === 127 || a === 0) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
  }
  return false;
}

const IMAGE_EXT_RE = /\.(jpe?g|png|webp|gif|avif)(\?.*)?$/i;
const VIDEO_EXT_RE = /\.(mp4|webm|mov|m4v)(\?.*)?$/i;

function parseExternalMedia(rawUrl: string) {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    return { valid: false as const, error: 'Enter a complete URL starting with https://' };
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    return { valid: false as const, error: 'Only http and https media links are supported.' };
  }
  if (isPrivateOrLocalHostname(parsed.hostname)) {
    return { valid: false as const, error: 'Private or local network URLs are not allowed.' };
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
        valid: false as const,
        error: 'Could not find a valid YouTube video ID in this link. Use a watch, share, or Shorts link.',
      };
    }
    return {
      valid: true as const,
      provider: 'youtube' as const,
      mediaKind: 'video' as const,
      url: fullUrl,
      embedUrl: `https://www.youtube-nocookie.com/embed/${videoId}`,
      isEmbeddable: true,
      thumbnailUrl: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
      note: 'Public YouTube videos play inline via privacy-enhanced embed. Private or unlisted restrictions still apply on YouTube.',
    };
  }

  // TikTok
  if (host === 'tiktok.com' || host === 'vm.tiktok.com' || host === 'vt.tiktok.com') {
    const match = parsed.pathname.match(/\/video\/(\d{10,25})/);
    if (match && match[1]) {
      return {
        valid: true as const,
        provider: 'tiktok' as const,
        mediaKind: 'video' as const,
        url: fullUrl,
        embedUrl: `https://www.tiktok.com/embed/v2/${match[1]}`,
        isEmbeddable: true,
        thumbnailUrl: '',
        note: 'Public TikTok video detected and configured with TikTok embed player. Private posts will not play inline.',
      };
    }
    return {
      valid: true as const,
      provider: 'tiktok' as const,
      mediaKind: 'video' as const,
      url: fullUrl,
      embedUrl: '',
      isEmbeddable: false,
      thumbnailUrl: '',
      note: 'Short TikTok share link detected. Paste the full desktop URL containing /video/... for inline playback, or open directly on TikTok.',
    };
  }

  // Vimeo
  if (host === 'vimeo.com' || host === 'player.vimeo.com') {
    const match = parsed.pathname.match(/\/(\d{6,14})/);
    if (match && match[1]) {
      return {
        valid: true as const,
        provider: 'vimeo' as const,
        mediaKind: 'video' as const,
        url: fullUrl,
        embedUrl: `https://player.vimeo.com/video/${match[1]}`,
        isEmbeddable: true,
        thumbnailUrl: '',
        note: 'Vimeo video configured for embedded playback where privacy settings permit.',
      };
    }
  }

  // WhatsApp
  if (host === 'wa.me' || host === 'api.whatsapp.com' || host === 'chat.whatsapp.com' || host === 'whatsapp.com') {
    return {
      valid: true as const,
      provider: 'whatsapp' as const,
      mediaKind: 'video' as const,
      url: fullUrl,
      embedUrl: '',
      isEmbeddable: false,
      thumbnailUrl: '',
      note: 'WhatsApp does not permit inline embedding. Customers will see a direct Open in WhatsApp link.',
    };
  }

  // Direct Image
  if (IMAGE_EXT_RE.test(parsed.pathname) || host.includes('cloudinary.com') && parsed.pathname.includes('/image/')) {
    return {
      valid: true as const,
      provider: 'direct_image' as const,
      mediaKind: 'image' as const,
      url: fullUrl,
      embedUrl: fullUrl,
      isEmbeddable: true,
      thumbnailUrl: fullUrl,
      note: 'Direct image link detected. Verify the image is publicly accessible without login.',
    };
  }

  // Direct Video
  if (VIDEO_EXT_RE.test(parsed.pathname) || host.includes('cloudinary.com') && parsed.pathname.includes('/video/')) {
    return {
      valid: true as const,
      provider: 'direct_video' as const,
      mediaKind: 'video' as const,
      url: fullUrl,
      embedUrl: fullUrl,
      isEmbeddable: true,
      thumbnailUrl: '',
      note: 'Direct HTML5 video file detected.',
    };
  }

  // Other HTTPS media link (never pretend it's an embedded public video)
  return {
    valid: true as const,
    provider: 'external_other' as const,
    mediaKind: 'image' as const,
    url: fullUrl,
    embedUrl: '',
    isEmbeddable: false,
    thumbnailUrl: '',
    note: 'External provider detected. Because inline embedding could not be verified, this link will be shown as an external open button.',
  };
}

const encryptSchema = z.object({
  idNumber: z.string().trim().min(5).max(40),
  idType: z.enum(['sa_id', 'passport']),
});

const decryptSchema = z.object({
  ownerId: z.string().trim().min(1).max(128),
  encryptedIdNumber: z.string().trim().min(1).max(512),
  idIv: z.string().trim().min(1).max(128),
  idAuthTag: z.string().trim().min(1).max(128),
});

const otpSendSchema = z.object({
  phone: z.string().trim().min(8).max(24),
});

const otpVerifySchema = z.object({
  phone: z.string().trim().min(8).max(24),
  code: z.string().trim().regex(/^\d{6}$/, 'Enter the 6-digit verification code'),
});

const inspectLinkSchema = z.object({
  url: z.string().trim().min(5).max(1200),
});

const ALLOWED_PROBE_HOSTS = new Set([
  'i.imgur.com',
  'res.cloudinary.com',
  'firebasestorage.googleapis.com',
  'storage.googleapis.com',
]);

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '100kb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true, service: 'eabay-lucky-api', encryptionConfigured: Boolean(rawEncKey), smsConfigured: Boolean(process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN && process.env.TWILIO_FROM_NUMBER) });
  });

  // AES-256-GCM encryption for ID / Passport numbers before Firestore persistence
  app.post('/api/crypto/encrypt-id', async (req: Request, res: Response) => {
    const user = await verifyFirebaseIdToken(req);
    if (!user) {
      res.status(401).json({ error: 'Sign in required to encrypt identity details.' });
      return;
    }
    const parsed = encryptSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Provide a valid ID or passport number (5-40 characters).' });
      return;
    }

    const { idNumber, idType } = parsed.data;
    const clean = idNumber.replace(/\s+/g, '');
    if (idType === 'sa_id' && !/^\d{13}$/.test(clean)) {
      res.status(400).json({ error: 'South African ID numbers must be exactly 13 digits.' });
      return;
    }

    const iv = crypto.randomBytes(12);
    const cipher = crypto.createCipheriv('aes-256-gcm', ENCRYPTION_KEY_BUF, iv);
    const encrypted = Buffer.concat([cipher.update(clean, 'utf8'), cipher.final()]);
    const authTag = cipher.getAuthTag();

    res.json({
      encryptedIdNumber: encrypted.toString('base64'),
      idIv: iv.toString('base64'),
      idAuthTag: authTag.toString('base64'),
      idMaskedPreview: maskIdNumber(clean),
      idType,
    });
  });

  // Restricted decryption — only the record owner or verified Super Admin
  app.post('/api/crypto/decrypt-id', async (req: Request, res: Response) => {
    const user = await verifyFirebaseIdToken(req);
    if (!user) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    const parsed = decryptSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid encrypted identity payload.' });
      return;
    }
    const { ownerId, encryptedIdNumber, idIv, idAuthTag } = parsed.data;
    const isVerifiedAdmin = user.email === ADMIN_EMAIL && user.emailVerified;
    if (user.localId !== ownerId && !isVerifiedAdmin) {
      res.status(403).json({ error: 'Only the account owner or authorized verification personnel may view this identity number.' });
      return;
    }

    try {
      const iv = Buffer.from(idIv, 'base64');
      const authTag = Buffer.from(idAuthTag, 'base64');
      const ciphertext = Buffer.from(encryptedIdNumber, 'base64');
      const decipher = crypto.createDecipheriv('aes-256-gcm', ENCRYPTION_KEY_BUF, iv);
      decipher.setAuthTag(authTag);
      const plain = Buffer.concat([decipher.update(ciphertext), decipher.final()]).toString('utf8');
      res.json({ idNumber: plain });
    } catch {
      res.status(422).json({ error: 'Unable to decrypt record with the current encryption key. Ask the user to re-submit their ID number.' });
    }
  });

  // Real OTP send (Twilio if configured, otherwise explicit preview code)
  app.post('/api/otp/send', async (req: Request, res: Response) => {
    const user = await verifyFirebaseIdToken(req);
    if (!user) {
      res.status(401).json({ error: 'Sign in first before requesting a phone verification code.' });
      return;
    }
    const parsed = otpSendSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Enter a valid mobile number.' });
      return;
    }
    const phone = normalizePhone(parsed.data.phone);
    if (!/^\+\d{9,15}$/.test(phone)) {
      res.status(400).json({ error: 'Enter a valid phone number (e.g. 082 555 1234 or +27825551234).' });
      return;
    }

    const key = `${user.localId}:${phone}`;
    const existing = otpStore.get(key);
    const now = Date.now();
    if (existing && now - existing.lastSentAt < 20_000) {
      res.status(429).json({ error: 'Please wait 20 seconds before requesting another OTP code.' });
      return;
    }

    const code = String(crypto.randomInt(100000, 999999));
    otpStore.set(key, {
      uid: user.localId,
      phone,
      codeHash: hmacOtp(user.localId, phone, code),
      expiresAt: now + 10 * 60_000,
      lastSentAt: now,
      attempts: 0,
      verified: false,
    });

    const sid = process.env.TWILIO_ACCOUNT_SID;
    const token = process.env.TWILIO_AUTH_TOKEN;
    const fromNum = process.env.TWILIO_FROM_NUMBER;

    if (sid && token && fromNum) {
      try {
        const body = new URLSearchParams({
          To: phone,
          From: fromNum,
          Body: `Your EABAY LUCKY verification code is ${code}. It expires in 10 minutes. Never share this code.`,
        });
        const smsRes = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(sid)}/Messages.json`, {
          method: 'POST',
          headers: {
            Authorization: `Basic ${Buffer.from(`${sid}:${token}`).toString('base64')}`,
            'Content-Type': 'application/x-www-form-urlencoded',
          },
          body: body.toString(),
        });
        if (!smsRes.ok) {
          res.status(502).json({ error: 'SMS provider declined delivery. Check your mobile number and try again.' });
          return;
        }
        res.json({
          sent: true,
          deliveredVia: 'sms',
          maskedPhone: maskPhone(phone),
          normalizedPhone: phone,
          expiresInSeconds: 600,
        });
        return;
      } catch {
        res.status(502).json({ error: 'Could not reach SMS provider right now.' });
        return;
      }
    }

    // Preview mode when SMS credentials are not configured in Secrets
    res.json({
      sent: true,
      deliveredVia: 'preview',
      previewCode: code,
      maskedPhone: maskPhone(phone),
      normalizedPhone: phone,
      expiresInSeconds: 600,
      notice: 'SMS gateway secrets are not configured yet; use this preview verification code to complete testing.',
    });
  });

  app.post('/api/otp/verify', async (req: Request, res: Response) => {
    const user = await verifyFirebaseIdToken(req);
    if (!user) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    const parsed = otpVerifySchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Enter a valid phone number and 6-digit OTP code.' });
      return;
    }
    const phone = normalizePhone(parsed.data.phone);
    const key = `${user.localId}:${phone}`;
    const session = otpStore.get(key);
    if (!session) {
      res.status(400).json({ error: 'No active verification code found for this number. Request a new OTP.' });
      return;
    }
    if (Date.now() > session.expiresAt) {
      otpStore.delete(key);
      res.status(400).json({ error: 'This OTP code has expired. Please request a new one.' });
      return;
    }
    if (session.attempts >= 5) {
      otpStore.delete(key);
      res.status(429).json({ error: 'Too many incorrect attempts. Request a new OTP code.' });
      return;
    }

    session.attempts += 1;
    const expectedHash = hmacOtp(user.localId, phone, parsed.data.code);
    if (!timingSafeHexEqual(session.codeHash, expectedHash)) {
      res.status(400).json({ error: `Incorrect code. ${5 - session.attempts} attempts remaining.` });
      return;
    }

    session.verified = true;
    otpStore.delete(key);
    res.json({
      verified: true,
      normalizedPhone: phone,
      verifiedAt: new Date().toISOString(),
    });
  });

  // Safe External Media Link Inspector (no arbitrary SSRF)
  app.post('/api/media/inspect-link', async (req: Request, res: Response) => {
    const parsed = inspectLinkSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ valid: false, error: 'Paste a valid media URL.' });
      return;
    }
    const result = parseExternalMedia(parsed.data.url);
    if (!result.valid) {
      res.status(400).json(result);
      return;
    }

    let reachable: boolean | null = null;
    try {
      const host = new URL(result.url).hostname.toLowerCase();
      if ((result.provider === 'direct_image' || result.provider === 'direct_video') && ALLOWED_PROBE_HOSTS.has(host)) {
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 3000);
        const headRes = await fetch(result.url, { method: 'HEAD', signal: controller.signal });
        clearTimeout(timeout);
        reachable = headRes.ok;
      }
    } catch {
      reachable = null;
    }

    res.json({ ...result, reachable });
  });

  const escapeHtml = (value: string): string =>
    value
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');

  const OG_PRIZES: Record<string, { title: string; description: string; image: string }> = {
    'comp-obsidian-suv': {
      title: '2025 Luxury Obsidian SUV Grand Draw — EABAY LUCKY',
      description: 'Prize value R 2 150 000 · R 199 / entry · Sandton Prestige Motors. Full-specification metallic obsidian-grey SUV.',
      image: '/src/assets/images/hero_luxury_suv_1797722081001.jpg',
    },
    'comp-white-sedan': {
      title: 'Pearl White Performance Sedan — EABAY LUCKY',
      description: 'Prize value R 1 380 000 · R 149 / entry · Sandton Prestige Motors. Inspected performance saloon with warranty.',
      image: '/src/assets/images/prize_sports_sedan_1797722080062.jpg',
    },
    'comp-steel-chronograph': {
      title: 'Brushed Steel Mechanical Chronograph — EABAY LUCKY',
      description: 'Prize value R 145 000 · R 75 / entry · Cape Horology House. Authenticated stainless steel chronograph.',
      image: '/src/assets/images/prize_luxury_watch_1797722080481.jpg',
    },
    'comp-solar-backup': {
      title: '8kW Complete Home Solar & Battery Kit — EABAY LUCKY',
      description: 'Prize value R 185 000 · R 89 / entry · Highveld Solar Systems. Load-shedding ready backup system with COC.',
      image: '/src/assets/images/prize_solar_home_1797722079508.jpg',
    },
    'comp-creator-tech-suite': {
      title: 'Flagship Creator Studio Tech Bundle — EABAY LUCKY',
      description: 'Prize value R 92 000 · R 49 / entry · Cape Horology House. Sealed laptop, smartphone, and studio headphones.',
      image: '/src/assets/images/prize_tech_bundle_1797722081722.jpg',
    },
  };

  const OG_BUSINESSES: Record<string, { title: string; description: string; image: string }> = {
    'biz-sandton-motors': {
      title: 'Sandton Prestige Motors — EABAY LUCKY',
      description: 'Independent luxury automotive showroom in Gauteng curating verified SUV and performance sedan prize competitions.',
      image: '/src/assets/images/business_showroom_feature_1797722080039.jpg',
    },
    'biz-cape-horology': {
      title: 'Cape Horology House — EABAY LUCKY',
      description: 'Authenticated Swiss mechanical watches and collectible timepieces with serial verification certificates.',
      image: '/src/assets/images/prize_luxury_watch_1797722080481.jpg',
    },
    'biz-highveld-energy': {
      title: 'Highveld Solar Systems — EABAY LUCKY',
      description: 'Residential hybrid solar inverter and lithium backup energy installations by registered contractors.',
      image: '/src/assets/images/prize_solar_home_1797722079508.jpg',
    },
  };

  const resolveOgMeta = (req: Request) => {
    const prizeId = typeof req.query.prize === 'string' ? req.query.prize : '';
    const bizId = typeof req.query.business === 'string' ? req.query.business : '';
    if (prizeId && Object.prototype.hasOwnProperty.call(OG_PRIZES, prizeId)) {
      return { ...OG_PRIZES[prizeId], queryKey: 'prize', queryVal: prizeId };
    }
    if (bizId && Object.prototype.hasOwnProperty.call(OG_BUSINESSES, bizId)) {
      return { ...OG_BUSINESSES[bizId], queryKey: 'business', queryVal: bizId };
    }
    return null;
  };

  const injectOpenGraphMeta = (html: string, req: Request): string => {
    const meta = resolveOgMeta(req);
    if (!meta) return html;
    const protocol = req.headers['x-forwarded-proto'] === 'https' ? 'https' : req.protocol;
    const host = req.get('host') || 'localhost:3000';
    const baseUrl = `${protocol}://${host}`;
    const pageUrl = `${baseUrl}/?${meta.queryKey}=${encodeURIComponent(meta.queryVal)}`;
    const imageUrl = meta.image.startsWith('http') ? meta.image : `${baseUrl}${meta.image}`;
    const safeTitle = escapeHtml(meta.title);
    const safeDesc = escapeHtml(meta.description);
    const safeUrl = escapeHtml(pageUrl);
    const safeImg = escapeHtml(imageUrl);

    let out = html.replace(/<title>[\s\S]*?<\/title>/i, `<title>${safeTitle}</title>`);
    out = out.replace(
      /<meta\s+name="description"\s+content="[^"]*"\s*\/?>/i,
      `<meta name="description" content="${safeDesc}" />`,
    );
    out = out.replace(
      /<meta\s+property="og:title"\s+content="[^"]*"\s*\/?>/i,
      `<meta property="og:title" content="${safeTitle}" />`,
    );
    out = out.replace(
      /<meta\s+property="og:description"\s+content="[^"]*"\s*\/?>/i,
      `<meta property="og:description" content="${safeDesc}" />`,
    );
    const extraTags = [
      `<meta property="og:type" content="website" />`,
      `<meta property="og:url" content="${safeUrl}" />`,
      `<meta property="og:image" content="${safeImg}" />`,
      `<meta name="twitter:card" content="summary_large_image" />`,
      `<meta name="twitter:title" content="${safeTitle}" />`,
      `<meta name="twitter:description" content="${safeDesc}" />`,
      `<meta name="twitter:image" content="${safeImg}" />`,
    ].join('\n    ');
    return out.replace('</head>', `    ${extraTags}\n  </head>`);
  };

  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(__dirname, 'dist');
    const distIndexPath = path.join(distDir, 'index.html');
    app.use(express.static(distDir, { index: false }));
    app.get('*', (req: Request, res: Response) => {
      if (resolveOgMeta(req) && fs.existsSync(distIndexPath)) {
        const html = fs.readFileSync(distIndexPath, 'utf-8');
        res.status(200).set({ 'Content-Type': 'text/html' }).end(injectOpenGraphMeta(html, req));
        return;
      }
      res.sendFile(distIndexPath);
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.get('/', async (req: Request, res: Response, next) => {
      if (!resolveOgMeta(req)) {
        next();
        return;
      }
      try {
        const indexPath = path.resolve(__dirname, 'index.html');
        const template = fs.readFileSync(indexPath, 'utf-8');
        const transformed = await vite.transformIndexHtml(req.originalUrl, template);
        res.status(200).set({ 'Content-Type': 'text/html' }).end(injectOpenGraphMeta(transformed, req));
      } catch (err) {
        next(err);
      }
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`EABAY LUCKY server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
