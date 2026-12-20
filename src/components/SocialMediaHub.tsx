import { useEffect, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  Link2,
  MessageCircle,
  Send,
  Share2,
  Unlink,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import {
  loadSocialLinks,
  normalizeSocialInput,
  saveSocialLinks,
  type SocialAccountLink,
  type SocialPlatformId,
} from '../lib/localPreferences';
import {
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

interface SocialMediaHubProps {
  business: BusinessPublic;
  competitions: Competition[];
  onToast: (text: string, tone?: 'success' | 'error' | 'info') => void;
}

const PLATFORMS: Array<{
  id: SocialPlatformId;
  name: string;
  placeholder: string;
  hint: string;
  accent: string;
}> = [
  {
    id: 'whatsapp',
    name: 'WhatsApp Business',
    placeholder: '+27 82 555 0142 or https://wa.me/...',
    hint: 'Direct customer chat & group share link',
    accent: 'text-[#1D6F52]',
  },
  {
    id: 'facebook',
    name: 'Facebook Page',
    placeholder: '@yourpage or https://facebook.com/...',
    hint: 'Share product previews directly to Facebook',
    accent: 'text-[#1F4E79]',
  },
  {
    id: 'instagram',
    name: 'Instagram',
    placeholder: '@yourhandle or https://instagram.com/...',
    hint: 'Copy ready captions & download images for posts',
    accent: 'text-[#6E3B52]',
  },
  {
    id: 'tiktok',
    name: 'TikTok',
    placeholder: '@yourhandle or https://tiktok.com/@...',
    hint: 'Link your business channel & copy video captions',
    accent: 'text-[#17202E]',
  },
  {
    id: 'youtube',
    name: 'YouTube',
    placeholder: '@yourchannel or https://youtube.com/...',
    hint: 'Showcase walkthrough videos in galleries',
    accent: 'text-[#991B1B]',
  },
  {
    id: 'telegram',
    name: 'Telegram',
    placeholder: '@yourchannel or https://t.me/...',
    hint: 'Broadcast new listings to channels & chats',
    accent: 'text-[#1D5E80]',
  },
];

export function SocialMediaHub({ business, competitions, onToast }: SocialMediaHubProps) {
  const { lang } = useLanguage();
  const [links, setLinks] = useState<SocialAccountLink[]>([]);
  const [inputs, setInputs] = useState<Record<SocialPlatformId, string>>({
    whatsapp: business.businessWhatsapp || '',
    facebook: '',
    instagram: '',
    tiktok: '',
    youtube: '',
    telegram: '',
  });
  const [errors, setErrors] = useState<Partial<Record<SocialPlatformId, string>>>({});
  const [selectedCompId, setSelectedCompId] = useState(competitions[0]?.id || '');
  const [customNote, setCustomNote] = useState('');
  const [copiedKey, setCopiedKey] = useState<'link' | 'caption' | null>(null);

  useEffect(() => {
    const saved = loadSocialLinks(business.id);
    setLinks(saved);
    setInputs((prev) => {
      const next = { ...prev };
      if (!next.whatsapp && business.businessWhatsapp) {
        next.whatsapp = business.businessWhatsapp;
      }
      saved.forEach((s) => {
        next[s.platform] = s.handleOrUrl;
      });
      return next;
    });
  }, [business.id, business.businessWhatsapp]);

  useEffect(() => {
    if (!selectedCompId && competitions.length > 0) {
      setSelectedCompId(competitions[0].id);
    }
  }, [competitions, selectedCompId]);

  const handleSavePlatform = (platform: SocialPlatformId) => {
    const raw = inputs[platform] || '';
    const check = normalizeSocialInput(platform, raw);
    if (!check.valid) {
      setErrors((prev) => ({ ...prev, [platform]: check.error }));
      return;
    }
    setErrors((prev) => ({ ...prev, [platform]: undefined }));
    const next: SocialAccountLink[] = [
      ...links.filter((l) => l.platform !== platform),
      {
        platform,
        handleOrUrl: raw.trim(),
        normalizedUrl: check.normalizedUrl,
        connectedAtIso: new Date().toISOString(),
      },
    ];
    setLinks(next);
    saveSocialLinks(business.id, next);
    onToast('Social profile saved and linked to your public business page.');
  };

  const handleDisconnect = (platform: SocialPlatformId) => {
    const next = links.filter((l) => l.platform !== platform);
    setLinks(next);
    saveSocialLinks(business.id, next);
    onToast('Social profile disconnected.', 'info');
  };

  const activeComp = competitions.find((c) => c.id === selectedCompId) || competitions[0];
  const baseShareUrl = activeComp ? buildCompetitionShareUrl(activeComp.id) : '';
  const baseCaption = activeComp ? buildCompetitionShareText(activeComp, lang, true) : '';
  const composedCaption = customNote.trim()
    ? `${customNote.trim()}\n\n${baseCaption}`
    : baseCaption;

  const handleCopy = async (kind: 'link' | 'caption', text: string) => {
    const ok = await copyToClipboard(text);
    if (ok) {
      setCopiedKey(kind);
      onToast(kind === 'link' ? 'Product share link copied.' : 'Ready-to-share caption copied.');
      setTimeout(() => setCopiedKey(null), 1800);
    }
  };

  const handleNative = async () => {
    if (!activeComp) return;
    const outcome = await tryNativeShare({
      title: activeComp.title,
      text: customNote.trim() || activeComp.description,
      url: baseShareUrl,
      imageUrl: activeComp.primaryImageUrl,
    });
    if (!outcome.supported) {
      await handleCopy('caption', composedCaption);
    }
  };

  const handleDownload = async () => {
    if (!activeComp?.primaryImageUrl) return;
    const ok = await downloadRemoteImage(activeComp.primaryImageUrl, activeComp.title);
    onToast(
      ok ? 'Product image downloaded for posting.' : 'Could not download this external image directly.',
      ok ? 'success' : 'info',
    );
  };

  return (
    <div className="space-y-6">
      {/* Official Social Connections Section */}
      <section className="bg-white border border-[#E5E8EE] rounded-2xl shadow-[0_4px_20px_rgba(23,32,46,0.03)] p-5 sm:p-6 space-y-5">
        <div className="border-b border-[#E5E8EE] pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-xl font-semibold text-[#17202E]">
              Social Media Connections
            </h2>
            <p className="text-xs sm:text-sm text-[#647082] mt-1">
              Connect your official public business profiles so customers can reach and follow you directly. No social media passwords are ever requested or stored.
            </p>
          </div>
          <span className="text-xs font-medium text-[#1F4E79] tabular-nums shrink-0">
            {links.length} / {PLATFORMS.length} linked
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {PLATFORMS.map((p) => {
            const connected = links.find((l) => l.platform === p.id);
            const err = errors[p.id];
            return (
              <div
                key={p.id}
                className="p-4 bg-[#F5F6F8] border border-[#E5E8EE] rounded-2xl flex flex-col gap-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className={`text-sm font-semibold ${p.accent}`}>{p.name}</h3>
                    <p className="text-xs text-[#647082] mt-0.5">{p.hint}</p>
                  </div>
                  {connected ? (
                    <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#1D6F52] shrink-0">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Connected
                    </span>
                  ) : (
                    <span className="text-[11px] text-[#647082] shrink-0">Not linked</span>
                  )}
                </div>

                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    value={inputs[p.id]}
                    onChange={(e) => {
                      setInputs((prev) => ({ ...prev, [p.id]: e.target.value }));
                      if (err) setErrors((prev) => ({ ...prev, [p.id]: undefined }));
                    }}
                    placeholder={p.placeholder}
                    className="flex-1 min-w-0 px-3.5 py-2.5 bg-white border border-[#D5DAE3] rounded-xl text-xs sm:text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => handleSavePlatform(p.id)}
                    className="min-h-[42px] px-4 bg-[#1F4E79] hover:bg-[#173B5C] text-white text-xs font-medium rounded-xl whitespace-nowrap shrink-0 transition-colors"
                  >
                    {connected ? 'Update' : 'Connect'}
                  </button>
                </div>

                {err && <p className="text-xs text-[#B91C1C]">{err}</p>}

                {connected && (
                  <div className="flex items-center justify-between gap-3 pt-1 text-xs">
                    <a
                      href={connected.normalizedUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-medium text-[#1F4E79] hover:underline truncate"
                    >
                      <Link2 className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">{connected.normalizedUrl}</span>
                      <ExternalLink className="w-3 h-3 shrink-0" />
                    </a>
                    <button
                      type="button"
                      onClick={() => handleDisconnect(p.id)}
                      className="inline-flex items-center gap-1 text-[#647082] hover:text-[#B91C1C] whitespace-nowrap shrink-0 transition-colors"
                    >
                      <Unlink className="w-3.5 h-3.5" />
                      Disconnect
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <p className="text-xs text-[#647082] leading-relaxed pt-1">
          Automated direct posting to Facebook, Instagram, TikTok, and YouTube requires official platform developer app authorization (Meta Graph API, TikTok Content Posting API, or YouTube Data API). In the meantime, use the ready-to-share publisher below to post verified links, captions, and images directly from your device.
        </p>
      </section>

      {/* Ready-to-Share Product Publisher */}
      <section className="bg-white border border-[#E5E8EE] rounded-2xl shadow-[0_4px_20px_rgba(23,32,46,0.03)] p-5 sm:p-6 space-y-4">
        <div className="border-b border-[#E5E8EE] pb-3">
          <h2 className="font-display text-xl font-semibold text-[#17202E]">
            Product Sharing Studio
          </h2>
          <p className="text-xs sm:text-sm text-[#647082] mt-0.5">
            Prepare and share any listing to WhatsApp, groups, Facebook, Telegram, Instagram, or TikTok.
          </p>
        </div>

        {!activeComp ? (
          <p className="text-sm text-[#647082] py-6 text-center">
            Publish a listing first to generate shareable links and social media captions.
          </p>
        ) : (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#17202E] mb-1">
                  Select Listing
                </label>
                <select
                  value={activeComp.id}
                  onChange={(e) => setSelectedCompId(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-[#F5F6F8] border border-[#D5DAE3] rounded-xl text-sm"
                >
                  {competitions.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.title}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#17202E] mb-1">
                  Promotional Note (Optional)
                </label>
                <input
                  type="text"
                  value={customNote}
                  onChange={(e) => setCustomNote(e.target.value)}
                  placeholder="e.g. Limited numbers remaining this week!"
                  className="w-full px-3.5 py-2.5 bg-[#F5F6F8] border border-[#D5DAE3] rounded-xl text-sm"
                />
              </div>
            </div>

            <div className="p-4 bg-[#F5F6F8] border border-[#E5E8EE] rounded-2xl space-y-2">
              <p className="text-xs font-medium text-[#17202E]">Generated Share Caption</p>
              <pre className="text-xs text-[#647082] whitespace-pre-wrap font-sans leading-relaxed">
                {composedCaption}
              </pre>
            </div>

            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={handleNative}
                className="min-h-[44px] px-4 bg-[#17202E] hover:bg-[#253247] text-white text-xs sm:text-sm font-medium rounded-xl inline-flex items-center gap-2 transition-colors"
              >
                <Share2 className="w-4 h-4" />
                Share to Apps & Groups
              </button>
              <a
                href={buildWhatsAppShareUrl(composedCaption)}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[44px] px-4 bg-[#1D6F52] hover:bg-[#175A42] text-white text-xs sm:text-sm font-medium rounded-xl inline-flex items-center gap-2 transition-colors"
              >
                <MessageCircle className="w-4 h-4" />
                WhatsApp
              </a>
              <a
                href={buildFacebookShareUrl(baseShareUrl, composedCaption)}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[44px] px-4 bg-[#1F4E79] hover:bg-[#173B5C] text-white text-xs sm:text-sm font-medium rounded-xl inline-flex items-center gap-2 transition-colors"
              >
                <ExternalLink className="w-4 h-4" />
                Facebook
              </a>
              <a
                href={buildTelegramShareUrl(baseShareUrl, composedCaption)}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[44px] px-4 border border-[#CFE0EB] bg-[#F0F6FA] hover:bg-[#E2EEF6] text-[#1D5E80] text-xs sm:text-sm font-medium rounded-xl inline-flex items-center gap-2 transition-colors"
              >
                <Send className="w-4 h-4" />
                Telegram
              </a>
              <button
                type="button"
                onClick={() => handleCopy('link', baseShareUrl)}
                className="min-h-[44px] px-4 border border-[#D5DAE3] bg-white hover:bg-[#F5F6F8] text-[#17202E] text-xs sm:text-sm font-medium rounded-xl inline-flex items-center gap-2 transition-colors"
              >
                {copiedKey === 'link' ? <Check className="w-4 h-4 text-[#1D6F52]" /> : <Copy className="w-4 h-4" />}
                Copy Link
              </button>
              <button
                type="button"
                onClick={() => handleCopy('caption', composedCaption)}
                className="min-h-[44px] px-4 border border-[#D5DAE3] bg-white hover:bg-[#F5F6F8] text-[#17202E] text-xs sm:text-sm font-medium rounded-xl inline-flex items-center gap-2 transition-colors"
              >
                {copiedKey === 'caption' ? <Check className="w-4 h-4 text-[#1D6F52]" /> : <Copy className="w-4 h-4" />}
                Copy Details
              </button>
              {activeComp.primaryImageUrl && (
                <button
                  type="button"
                  onClick={handleDownload}
                  className="min-h-[44px] px-4 border border-[#D5DAE3] bg-white hover:bg-[#F5F6F8] text-[#17202E] text-xs sm:text-sm font-medium rounded-xl inline-flex items-center gap-2 transition-colors"
                >
                  <Download className="w-4 h-4" />
                  Download Image
                </button>
              )}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
