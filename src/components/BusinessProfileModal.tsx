import {
  ArrowRight,
  ExternalLink,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Share2,
  ShieldCheck,
  X,
} from 'lucide-react';
import { loadSocialLinks } from '../lib/localPreferences';
import { formatZAR } from '../lib/seedData';
import { buildWhatsAppDirectUrl } from '../lib/sharing';
import type { BusinessPublic, Competition } from '../types';
import { SafeImage } from './SafeImage';

interface BusinessProfileModalProps {
  business: BusinessPublic;
  competitions: Competition[];
  onClose: () => void;
  onSelectCompetition: (comp: Competition) => void;
  onShareBusiness: (biz: BusinessPublic) => void;
}

const SOCIAL_LABELS: Record<string, string> = {
  whatsapp: 'WhatsApp',
  facebook: 'Facebook',
  instagram: 'Instagram',
  tiktok: 'TikTok',
  youtube: 'YouTube',
  telegram: 'Telegram',
};

export function BusinessProfileModal({
  business,
  competitions,
  onClose,
  onSelectCompetition,
  onShareBusiness,
}: BusinessProfileModalProps) {
  const bizCompetitions = competitions.filter((c) => c.businessId === business.id);
  const socialLinks = loadSocialLinks(business.id);

  return (
    <div
      className="fixed inset-0 z-50 bg-[#17202E]/45 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-6 animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-label={business.businessName}
      onClick={onClose}
    >
      <div
        className="bg-[#F5F6F8] border border-[#E5E8EE] rounded-t-3xl sm:rounded-2xl shadow-[0_24px_80px_rgba(23,32,46,0.2)] max-w-4xl w-full max-h-[92vh] overflow-y-auto animate-slide-up pb-safe"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-10 h-1 bg-white/70 rounded-full mx-auto mt-2.5 -mb-5 relative z-20 sm:hidden" />

        {/* Banner header */}
        <div className="relative aspect-[16/6] sm:aspect-[16/5] bg-[#17202E] overflow-hidden sm:rounded-t-2xl">
          <SafeImage
            src={business.bannerUrl || business.logoUrl}
            alt={business.businessName}
            fallbackTitle={business.businessName}
            className="w-full h-full object-cover opacity-80"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#17202E]/85 via-[#17202E]/30 to-transparent" />
          <div className="absolute top-3 right-3 flex items-center gap-2">
            <button
              type="button"
              onClick={() => onShareBusiness(business)}
              aria-label="Share"
              className="min-w-[40px] min-h-[40px] rounded-xl bg-white/90 hover:bg-white text-[#17202E] inline-flex items-center justify-center transition-colors shadow-sm"
            >
              <Share2 className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="min-w-[40px] min-h-[40px] rounded-xl bg-white/90 hover:bg-white text-[#17202E] inline-flex items-center justify-center transition-colors shadow-sm"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
          <div className="absolute bottom-4 left-4 right-4 sm:left-6 sm:right-6 flex items-end gap-4">
            <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl overflow-hidden border-2 border-white bg-white shadow-md shrink-0">
              <SafeImage src={business.logoUrl} alt={business.businessName} fallbackTitle={business.businessName} />
            </div>
            <div className="min-w-0 text-white pb-1">
              <div className="flex items-center gap-1.5">
                <h2 className="font-display text-xl sm:text-2xl font-bold truncate">
                  {business.businessName}
                </h2>
                <ShieldCheck className="w-5 h-5 text-[#D9C3A0] shrink-0" />
              </div>
              <p className="text-xs sm:text-sm text-white/85 flex items-center gap-1 mt-0.5">
                <MapPin className="w-3.5 h-3.5 shrink-0" />
                {business.city}, {business.country}
              </p>
            </div>
          </div>
        </div>

        <div className="p-5 sm:p-6 space-y-6">
          {/* Public description & contact */}
          <div className="bg-white border border-[#E5E8EE] rounded-2xl p-5 sm:p-6 space-y-4">
            <p className="text-sm text-[#647082] leading-relaxed">{business.description}</p>

            <div className="pt-4 border-t border-[#E5E8EE] flex flex-wrap gap-3">
              {business.businessWhatsapp && (
                <a
                  href={buildWhatsAppDirectUrl(business.businessWhatsapp)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[44px] px-4 py-2 bg-[#1D6F52] hover:bg-[#175A42] text-white text-xs sm:text-sm font-medium rounded-xl inline-flex items-center gap-2 transition-colors"
                >
                  <MessageCircle className="w-4 h-4" />
                  WhatsApp
                  <ExternalLink className="w-3 h-3" />
                </a>
              )}
              {business.businessPhone && (
                <a
                  href={`tel:${business.businessPhone.replace(/\s+/g, '')}`}
                  className="min-h-[44px] px-4 py-2 border border-[#D5DAE3] bg-white hover:bg-[#F5F6F8] text-[#17202E] text-xs sm:text-sm font-medium rounded-xl inline-flex items-center gap-2 transition-colors font-mono"
                >
                  <Phone className="w-4 h-4 text-[#1F4E79]" />
                  {business.businessPhone}
                </a>
              )}
              {business.businessEmail && (
                <a
                  href={`mailto:${business.businessEmail}`}
                  className="min-h-[44px] px-4 py-2 border border-[#D5DAE3] bg-white hover:bg-[#F5F6F8] text-[#17202E] text-xs sm:text-sm font-medium rounded-xl inline-flex items-center gap-2 transition-colors"
                >
                  <Mail className="w-4 h-4 text-[#1F4E79]" />
                  {business.businessEmail}
                </a>
              )}
            </div>

            {socialLinks.length > 0 && (
              <div className="pt-3 border-t border-[#E5E8EE] flex flex-wrap items-center gap-x-4 gap-y-2 text-xs">
                <span className="text-[#647082]">Social Profiles:</span>
                {socialLinks.map((link) => (
                  <a
                    key={link.platform}
                    href={link.normalizedUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-medium text-[#1F4E79] hover:underline"
                  >
                    {SOCIAL_LABELS[link.platform] || link.platform}
                    <ExternalLink className="w-3 h-3" />
                  </a>
                ))}
              </div>
            )}
          </div>

          {/* Business Listings */}
          <div className="space-y-3">
            <div className="flex items-baseline justify-between">
              <h3 className="font-display text-lg font-semibold text-[#17202E]">
                Active Listings & Prizes
              </h3>
              <span className="text-xs text-[#647082] tabular-nums">
                {bizCompetitions.length} listings
              </span>
            </div>

            {bizCompetitions.length === 0 ? (
              <div className="bg-white border border-[#E5E8EE] rounded-2xl p-8 text-center text-sm text-[#647082]">
                No active listings published by this business yet.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {bizCompetitions.map((comp) => (
                  <article
                    key={comp.id}
                    onClick={() => onSelectCompetition(comp)}
                    className="group bg-white border border-[#E5E8EE] rounded-2xl overflow-hidden cursor-pointer hover:shadow-[0_10px_28px_rgba(23,32,46,0.06)] transition-all flex flex-col"
                  >
                    <div className="aspect-[16/10] bg-[#ECEFF4] overflow-hidden">
                      <SafeImage
                        src={comp.primaryImageUrl}
                        alt={comp.title}
                        fallbackTitle={comp.title}
                        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                      />
                    </div>
                    <div className="p-4 flex flex-col flex-1 gap-2">
                      <h4 className="font-display text-sm font-semibold text-[#17202E] line-clamp-2">
                        {comp.title}
                      </h4>
                      <div className="mt-auto pt-2 border-t border-[#E5E8EE] flex items-center justify-between text-xs tabular-nums">
                        <span className="font-mono font-semibold text-[#1F4E79]">
                          {formatZAR(comp.ticketPrice)} / entry
                        </span>
                        <span className="inline-flex items-center gap-1 font-medium text-[#17202E] group-hover:text-[#1F4E79]">
                          View Prize
                          <ArrowRight className="w-3.5 h-3.5" />
                        </span>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
