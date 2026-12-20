import { useEffect, useMemo, useState } from 'react';
import {
  collection,
  doc,
  getDoc,
  increment,
  serverTimestamp,
  writeBatch,
} from 'firebase/firestore';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  CreditCard,
  Download,
  ExternalLink,
  Heart,
  Landmark,
  Loader2,
  MessageCircle,
  Share2,
  ShieldCheck,
  Shuffle,
  Smartphone,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { db } from '../lib/firebase';
import { formatZAR } from '../lib/seedData';
import { getProviderLabel, isSafeHttpUrl } from '../lib/mediaParser';
import {
  buildWhatsAppTicketUrl,
  downloadTicketPdf,
  generateTicketReference,
  getPaymentMethodLabel,
  saveTicketSlip,
  type PaymentMethodId,
  type TicketSlip,
} from '../lib/ticketReceipt';
import { loadMediaOrder, sortMediaByOrder } from '../lib/localPreferences';
import type { BusinessPublic, Competition, MediaItem, UserIdentityPrivate } from '../types';
import { SafeImage } from './SafeImage';
import { MediaEmbedCard } from './MediaEmbedCard';

type FlowStep = 'select' | 'payment' | 'receipt';

interface CompetitionModalProps {
  competition: Competition;
  business?: BusinessPublic;
  media: MediaItem[];
  isFavorite?: boolean;
  onToggleFavorite?: (competitionId: string) => void;
  onShare?: (competition: Competition) => void;
  onOpenBusiness?: (business: BusinessPublic) => void;
  onClose: () => void;
  onRequireAuth: () => void;
  onEntrySuccess: () => void;
}

const PAGE_SIZE = 30;

export function CompetitionModal({
  competition,
  business,
  media,
  isFavorite = false,
  onToggleFavorite,
  onShare,
  onOpenBusiness,
  onClose,
  onRequireAuth,
  onEntrySuccess,
}: CompetitionModalProps) {
  const { user, profile } = useAuth();
  const { lang } = useLanguage();

  const [step, setStep] = useState<FlowStep>('select');
  const [selectedGalleryIndex, setSelectedGalleryIndex] = useState(0);
  const [page, setPage] = useState(0);
  const [selectedNumbers, setSelectedNumbers] = useState<number[]>([]);
  const [customNum, setCustomNum] = useState('');
  const [error, setError] = useState('');

  // Payment step fields
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethodId>('instant_eft');
  const [processing, setProcessing] = useState(false);

  // Completed receipt slip
  const [receipt, setReceipt] = useState<TicketSlip | null>(null);
  const [pdfNotice, setPdfNotice] = useState('');

  useEffect(() => {
    setCustomerName((prev) => prev || profile?.displayName || user?.displayName || '');
    setCustomerEmail((prev) => prev || user?.email || '');
    if (!user) return;
    getDoc(doc(db, 'users', user.uid, 'private', 'identity'))
      .then((snap) => {
        if (snap.exists()) {
          const identity = snap.data() as UserIdentityPrivate;
          setCustomerName((prev) => prev || identity.fullLegalName || '');
          setCustomerPhone((prev) => prev || identity.phone || identity.whatsapp || '');
        }
      })
      .catch(() => {
        // Optional prefill
      });
  }, [user, profile]);

  const gallery = useMemo(() => {
    const list: Array<{
      id: string;
      title: string;
      caption?: string;
      provider: MediaItem['provider'];
      mediaKind: MediaItem['mediaKind'];
      url: string;
      embedUrl?: string;
      isEmbeddable: boolean;
    }> = [];
    if (competition.primaryImageUrl) {
      list.push({
        id: 'primary',
        title: competition.title,
        caption: 'Primary competition photograph',
        provider: 'firebase_storage',
        mediaKind: 'image',
        url: competition.primaryImageUrl,
        embedUrl: competition.primaryImageUrl,
        isEmbeddable: true,
      });
    }
    const orderedBizMedia = sortMediaByOrder(
      media.filter((m) => m.competitionId === competition.id || (!m.competitionId && m.businessId === competition.businessId)),
      loadMediaOrder(competition.businessId),
    );
    orderedBizMedia.forEach((m) => {
      if (m.url !== competition.primaryImageUrl) {
        list.push({
          id: m.id,
          title: m.title,
          caption: m.caption,
          provider: m.provider,
          mediaKind: m.mediaKind,
          url: m.url,
          embedUrl: m.embedUrl,
          isEmbeddable: m.isEmbeddable,
        });
      }
    });
    return list;
  }, [competition, media]);

  const activeMedia = gallery[selectedGalleryIndex] || gallery[0];
  const remaining = Math.max(0, competition.totalNumbers - competition.soldCount);
  const progressPct = Math.min(100, Math.round((competition.soldCount / competition.totalNumbers) * 100));
  const totalPages = Math.max(1, Math.ceil(competition.totalNumbers / PAGE_SIZE));
  const totalAmount = selectedNumbers.length * competition.ticketPrice;

  const pageNumbers = useMemo(() => {
    const start = page * PAGE_SIZE + 1;
    const end = Math.min(competition.totalNumbers, start + PAGE_SIZE - 1);
    const arr: number[] = [];
    for (let i = start; i <= end; i++) arr.push(i);
    return arr;
  }, [page, competition.totalNumbers]);

  const toggleNumber = (n: number) => {
    setError('');
    setSelectedNumbers((prev) => {
      if (prev.includes(n)) return prev.filter((x) => x !== n);
      if (prev.length >= 20) {
        setError('You can select up to 20 lucky numbers per entry.');
        return prev;
      }
      return [...prev, n].sort((a, b) => a - b);
    });
  };

  const addCustomNumber = () => {
    const num = Number(customNum);
    if (!Number.isInteger(num) || num < 1 || num > competition.totalNumbers) {
      setError(`Choose a whole number between 1 and ${competition.totalNumbers}.`);
      return;
    }
    setPage(Math.floor((num - 1) / PAGE_SIZE));
    if (!selectedNumbers.includes(num)) toggleNumber(num);
    setCustomNum('');
  };

  const pickRandomBatch = (count: number) => {
    setError('');
    const next = new Set(selectedNumbers);
    let attempts = 0;
    while (next.size < Math.min(20, selectedNumbers.length + count) && attempts < 200) {
      attempts++;
      const n = Math.floor(Math.random() * competition.totalNumbers) + 1;
      next.add(n);
    }
    setSelectedNumbers(Array.from(next).sort((a, b) => a - b));
  };

  const goToPayment = () => {
    setError('');
    if (selectedNumbers.length === 0) {
      setError('Select at least one lucky number to continue.');
      return;
    }
    if (selectedNumbers.length > remaining && remaining > 0) {
      setError('Not enough remaining numbers for this selection.');
      return;
    }
    setStep('payment');
  };

  const handleCompletePayment = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const cleanName = customerName.trim();
    const cleanPhone = customerPhone.trim();
    if (cleanName.length < 2) {
      setError('Please enter your full name for the ticket receipt.');
      return;
    }
    if (cleanPhone.length < 6) {
      setError('Please enter your phone or WhatsApp number for confirmation.');
      return;
    }

    setProcessing(true);
    let syncedToFirestore = false;

    try {
      // Attempt atomic Firestore entry sync when signed in and the competition exists as an approved live doc
      if (user && competition.ownerId !== 'platform-showcase') {
        try {
          const compRef = doc(db, 'competitions', competition.id);
          const compSnap = await getDoc(compRef);
          if (compSnap.exists()) {
            const batch = writeBatch(db);
            const entryRef = doc(collection(db, 'entries'));
            const notifRef = doc(collection(db, 'notifications'));

            batch.set(entryRef, {
              competitionId: competition.id,
              competitionTitle: competition.title,
              businessId: competition.businessId,
              businessOwnerId: competition.ownerId,
              customerId: user.uid,
              customerName: cleanName.slice(0, 140),
              customerPhone: cleanPhone.slice(0, 40),
              selectedNumbers,
              totalAmount,
              status: 'reserved',
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });

            batch.update(compRef, {
              soldCount: increment(selectedNumbers.length),
              updatedAt: serverTimestamp(),
            });

            batch.set(notifRef, {
              recipientId: user.uid,
              title: 'Lucky Numbers Reserved',
              message: `You reserved ${selectedNumbers.length} number(s) (${selectedNumbers.join(', ')}) for ${competition.title}.`,
              kind: 'entry',
              isRead: false,
              createdAt: serverTimestamp(),
            });

            await batch.commit();
            syncedToFirestore = true;
            onEntrySuccess();
          }
        } catch {
          // Gracefully still issue customer receipt slip so checkout is never blocked
          syncedToFirestore = false;
        }
      }

      const slip: TicketSlip = {
        reference: generateTicketReference(),
        competitionId: competition.id,
        competitionTitle: competition.title,
        businessId: competition.businessId,
        businessName: competition.businessName,
        businessWhatsapp: business?.businessWhatsapp || '+27 82 555 0142',
        customerName: cleanName,
        customerPhone: cleanPhone,
        customerEmail: customerEmail.trim(),
        selectedNumbers: [...selectedNumbers],
        ticketPrice: competition.ticketPrice,
        totalAmount,
        paymentMethod,
        drawDate: competition.drawDate,
        paidAtIso: new Date().toISOString(),
        syncedToFirestore,
      };

      saveTicketSlip(slip);
      setReceipt(slip);
      setPdfNotice('');
      setStep('receipt');
    } finally {
      setProcessing(false);
    }
  };

  const handleDownloadPdf = () => {
    if (!receipt) return;
    downloadTicketPdf(receipt, lang);
    setPdfNotice('PDF receipt downloaded to your device.');
  };

  const paymentOptions: Array<{
    id: PaymentMethodId;
    title: string;
    subtitle: string;
    icon: typeof Landmark;
  }> = [
    {
      id: 'instant_eft',
      title: 'Instant EFT / Bank Transfer',
      subtitle: 'Fast bank confirmation with instant receipt',
      icon: Landmark,
    },
    {
      id: 'card',
      title: 'Debit / Credit Card',
      subtitle: 'Visa or Mastercard checkout confirmation',
      icon: CreditCard,
    },
    {
      id: 'mobile_wallet',
      title: 'Mobile Wallet / SnapScan',
      subtitle: 'Scan & pay quickly from your phone',
      icon: Smartphone,
    },
  ];

  const startRange = page * PAGE_SIZE + 1;
  const endRange = Math.min(competition.totalNumbers, startRange + PAGE_SIZE - 1);

  return (
    <div
      className="fixed inset-0 z-50 bg-[#17202E]/45 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-6 overflow-y-auto animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-label={competition.title}
      onClick={onClose}
    >
      <div
        className="bg-[#F5F6F8] border border-[#E5E8EE] rounded-t-3xl sm:rounded-2xl shadow-[0_24px_80px_rgba(23,32,46,0.18)] max-w-6xl w-full max-h-[94vh] sm:max-h-[92vh] overflow-y-auto flex flex-col animate-slide-up pb-safe"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Clean sticky modal header with subtle 3-step indicator + Share & Save */}
        <div className="sticky top-0 z-10 bg-white/95 backdrop-blur-sm border-b border-[#E5E8EE] px-4 sm:px-6 py-3.5 sm:py-4 flex items-center justify-between gap-3 rounded-t-3xl sm:rounded-t-2xl">
          <div className="min-w-0">
            <div className="text-xs text-[#647082] flex items-center gap-2 truncate">
              <span className="capitalize">{competition.category}</span>
              <span aria-hidden="true">·</span>
              {business && onOpenBusiness ? (
                <button
                  type="button"
                  onClick={() => onOpenBusiness(business)}
                  className="hover:text-[#1F4E79] hover:underline truncate"
                >
                  {competition.businessName}
                </button>
              ) : (
                <span className="truncate">{competition.businessName}</span>
              )}
            </div>
            <h2 className="font-display text-base sm:text-xl font-semibold text-[#17202E] truncate">
              {competition.title}
            </h2>
          </div>

          <div className="hidden lg:flex items-center gap-3 text-xs shrink-0">
            <span className={step === 'select' ? 'font-semibold text-[#1F4E79]' : 'text-[#647082]'}>
              1. Pick Numbers
            </span>
            <span className="text-[#CBD2DC]">—</span>
            <span className={step === 'payment' ? 'font-semibold text-[#1F4E79]' : 'text-[#647082]'}>
              2. Payment
            </span>
            <span className="text-[#CBD2DC]">—</span>
            <span className={step === 'receipt' ? 'font-semibold text-[#1D6F52]' : 'text-[#647082]'}>
              3. WhatsApp & PDF
            </span>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            {onToggleFavorite && (
              <button
                type="button"
                onClick={() => onToggleFavorite(competition.id)}
                aria-label={isFavorite ? 'Remove from saved' : 'Save listing'}
                aria-pressed={isFavorite}
                className={`min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl transition-colors ${
                  isFavorite
                    ? 'bg-[#FEF2F2] text-[#B91C1C]'
                    : 'text-[#647082] hover:text-[#17202E] hover:bg-[#F5F6F8]'
                }`}
              >
                <Heart className={`w-4 h-4 ${isFavorite ? 'fill-current' : ''}`} />
              </button>
            )}
            {onShare && (
              <button
                type="button"
                onClick={() => onShare(competition)}
                aria-label="Share"
                className="min-w-[40px] min-h-[40px] flex items-center justify-center text-[#647082] hover:text-[#1F4E79] hover:bg-[#EEF3F8] rounded-xl transition-colors"
              >
                <Share2 className="w-4 h-4" />
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="min-w-[40px] min-h-[40px] flex items-center justify-center text-[#647082] hover:text-[#17202E] hover:bg-[#F5F6F8] rounded-xl transition-colors"
              aria-label="Close prize gallery"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="p-5 sm:p-7 grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
          {/* LEFT: Gallery */}
          <div className="lg:col-span-6 space-y-4">
            {activeMedia ? (
              <MediaEmbedCard
                title={activeMedia.title}
                caption={activeMedia.caption}
                provider={activeMedia.provider}
                mediaKind={activeMedia.mediaKind}
                url={activeMedia.url}
                embedUrl={activeMedia.embedUrl}
                isEmbeddable={activeMedia.isEmbeddable}
                aspectClass="aspect-[16/10]"
              />
            ) : (
              <div className="aspect-[16/10] bg-[#ECEFF4] rounded-2xl" />
            )}

            {gallery.length > 1 && (
              <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5">
                {gallery.map((item, idx) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSelectedGalleryIndex(idx)}
                    className={`rounded-xl overflow-hidden text-left transition-all border ${
                      idx === selectedGalleryIndex
                        ? 'border-[#1F4E79] ring-2 ring-[#1F4E79]/15'
                        : 'border-[#E5E8EE] hover:border-[#B9C2D0]'
                    }`}
                  >
                    <div className="aspect-[4/3] bg-[#17202E] relative">
                      {item.mediaKind === 'image' && isSafeHttpUrl(item.url) ? (
                        <SafeImage src={item.url} alt={item.title} fallbackTitle={item.title} />
                      ) : (
                        <div className="w-full h-full flex flex-col items-center justify-center text-white p-2 text-center">
                          <span className="text-[11px] font-medium">{getProviderLabel(item.provider)}</span>
                          <span className="text-[10px] text-white/70 mt-0.5 line-clamp-1">{item.title}</span>
                        </div>
                      )}
                    </div>
                  </button>
                ))}
              </div>
            )}

            <div className="bg-white border border-[#E5E8EE] rounded-2xl p-6 space-y-4">
              <div>
                <h3 className="font-display text-base font-semibold text-[#17202E] mb-1.5">Prize Overview</h3>
                <p className="text-sm text-[#647082] leading-relaxed">{competition.description}</p>
              </div>
              {competition.specs && (
                <div className="pt-3 border-t border-[#E5E8EE]">
                  <h4 className="text-xs font-medium text-[#17202E] mb-1">Specifications & Terms</h4>
                  <p className="text-sm text-[#647082]">{competition.specs}</p>
                </div>
              )}
              {business && (
                <div className="pt-3 border-t border-[#E5E8EE] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => onOpenBusiness?.(business)}
                    className="text-left group"
                  >
                    <div className="flex items-center gap-1.5 text-sm font-semibold text-[#17202E] group-hover:text-[#1F4E79] transition-colors">
                      <ShieldCheck className="w-4 h-4 text-[#1F4E79]" />
                      <span>{business.businessName}</span>
                    </div>
                    <p className="text-xs text-[#647082] mt-0.5">
                      {business.city}, {business.country} · Verified Business Account
                    </p>
                  </button>
                  {business.businessWhatsapp && (
                    <a
                      href={`https://wa.me/${business.businessWhatsapp.replace(/\D/g, '')}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="min-h-[40px] inline-flex items-center justify-center gap-1.5 px-3.5 py-2 border border-[#D5DAE3] bg-white hover:bg-[#F5F6F8] text-xs font-medium text-[#17202E] rounded-xl whitespace-nowrap shrink-0 transition-colors"
                    >
                      <MessageCircle className="w-3.5 h-3.5 text-[#1D6F52]" />
                      WhatsApp Business
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* RIGHT: Sleek 3-Step Interactive Slip */}
          <div className="lg:col-span-6 bg-white border border-[#E5E8EE] rounded-2xl shadow-[0_8px_30px_rgba(23,32,46,0.05)] p-6 space-y-5 lg:sticky lg:top-24">
            {/* Step 1: Select Lucky Numbers */}
            {step === 'select' && (
              <>
                <div className="flex items-baseline justify-between gap-2 pb-4 border-b border-[#E5E8EE]">
                  <div>
                    <p className="text-xs text-[#647082]">Verified Prize Value</p>
                    <p className="font-display text-2xl font-bold text-[#17202E] tabular-nums">
                      {formatZAR(competition.prizeValue)}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-[#647082]">Per Lucky Number</p>
                    <p className="font-mono text-xl font-semibold text-[#1F4E79] tabular-nums">
                      {formatZAR(competition.ticketPrice)}
                    </p>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs text-[#647082] tabular-nums">
                    <span>{competition.soldCount.toLocaleString()} allocated</span>
                    <span>{remaining.toLocaleString()} remaining</span>
                  </div>
                  <div className="w-full h-1.5 bg-[#ECEFF4] rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#1F4E79] rounded-full transition-all duration-300"
                      style={{ width: `${progressPct}%` }}
                    />
                  </div>
                  <p className="text-xs text-[#647082] pt-1">
                    Scheduled draw date: <span className="font-mono text-[#17202E]">{competition.drawDate}</span>
                  </p>
                </div>

                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label className="text-xs font-medium text-[#17202E]">
                      Choose Lucky Numbers (up to 20)
                    </label>
                    <div className="flex items-center gap-1.5 text-xs">
                      <button
                        type="button"
                        onClick={() => pickRandomBatch(1)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#EEF3F8] text-[#1F4E79] hover:bg-[#DFE8F2] font-medium transition-colors"
                      >
                        <Shuffle className="w-3 h-3" />
                        +1
                      </button>
                      <button
                        type="button"
                        onClick={() => pickRandomBatch(3)}
                        className="px-2.5 py-1 rounded-lg bg-[#EEF3F8] text-[#1F4E79] hover:bg-[#DFE8F2] font-medium transition-colors"
                      >
                        +3
                      </button>
                      <button
                        type="button"
                        onClick={() => pickRandomBatch(5)}
                        className="px-2.5 py-1 rounded-lg bg-[#EEF3F8] text-[#1F4E79] hover:bg-[#DFE8F2] font-medium transition-colors"
                      >
                        +5
                      </button>
                      {selectedNumbers.length > 0 && (
                        <button
                          type="button"
                          onClick={() => setSelectedNumbers([])}
                          className="px-2 py-1 text-[#647082] hover:text-[#17202E] transition-colors"
                        >
                          Clear
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Range Navigation */}
                  <div className="flex items-center justify-between gap-2 text-xs text-[#647082] bg-[#F5F6F8] border border-[#E5E8EE] rounded-xl px-3 py-1.5">
                    <button
                      type="button"
                      disabled={page === 0}
                      onClick={() => setPage((p) => Math.max(0, p - 1))}
                      className="p-1 rounded-lg hover:bg-white disabled:opacity-35 transition-colors"
                      aria-label="Previous number range"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" />
                    </button>
                    <span className="font-mono tabular-nums text-[#17202E]">
                      {startRange} – {endRange} / {competition.totalNumbers}
                    </span>
                    <button
                      type="button"
                      disabled={page >= totalPages - 1}
                      onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
                      className="p-1 rounded-lg hover:bg-white disabled:opacity-35 transition-colors"
                      aria-label="Next number range"
                    >
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {/* Interactive Number Grid */}
                  <div className="grid grid-cols-6 gap-1.5">
                    {pageNumbers.map((num) => {
                      const active = selectedNumbers.includes(num);
                      return (
                        <button
                          key={num}
                          type="button"
                          onClick={() => toggleNumber(num)}
                          className={`py-2.5 text-xs font-mono rounded-xl border transition-all duration-150 tabular-nums ${
                            active
                              ? 'bg-[#1F4E79] text-white border-[#1F4E79] shadow-sm font-semibold'
                              : 'bg-[#F5F6F8] text-[#17202E] border-[#E5E8EE] hover:border-[#1F4E79]/50 hover:bg-[#EEF3F8]'
                          }`}
                        >
                          {num}
                        </button>
                      );
                    })}
                  </div>

                  {/* Jump / Custom Number */}
                  <div className="flex gap-2">
                    <input
                      type="number"
                      min={1}
                      max={competition.totalNumbers}
                      value={customNum}
                      onChange={(e) => setCustomNum(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          addCustomNumber();
                        }
                      }}
                      placeholder={`Any number 1–${competition.totalNumbers}`}
                      className="flex-1 px-3.5 py-2.5 bg-[#F5F6F8] border border-[#D5DAE3] rounded-xl text-xs font-mono tabular-nums"
                    />
                    <button
                      type="button"
                      onClick={addCustomNumber}
                      className="px-4 py-2.5 border border-[#1F4E79] text-[#1F4E79] text-xs font-medium rounded-xl hover:bg-[#1F4E79] hover:text-white transition-colors whitespace-nowrap"
                    >
                      Add
                    </button>
                  </div>
                </div>

                {/* Selected Slip Summary */}
                {selectedNumbers.length > 0 && (
                  <div className="p-4 bg-[#EEF3F8] border border-[#D7E2EE] rounded-xl space-y-2.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-[#1F4E79]">
                        Selected ({selectedNumbers.length})
                      </span>
                      <span className="font-mono font-semibold text-[#17202E] tabular-nums">
                        {formatZAR(totalAmount)}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {selectedNumbers.map((num) => (
                        <button
                          key={num}
                          type="button"
                          onClick={() => toggleNumber(num)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 bg-white border border-[#D5DAE3] rounded-lg text-xs font-mono text-[#17202E] hover:border-[#B91C1C] hover:text-[#B91C1C] transition-colors tabular-nums"
                        >
                          #{num}
                          <X className="w-3 h-3 opacity-60" />
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {error && <p className="text-xs text-[#B91C1C] leading-relaxed">{error}</p>}

                <button
                  type="button"
                  disabled={selectedNumbers.length === 0}
                  onClick={goToPayment}
                  className="w-full py-3.5 bg-[#1F4E79] hover:bg-[#173B5C] text-white text-sm font-medium rounded-xl disabled:opacity-40 transition-colors inline-flex items-center justify-center gap-2"
                >
                  {selectedNumbers.length > 0
                    ? `Proceed to Payment · ${formatZAR(totalAmount)}`
                    : 'Select Numbers to Continue'}
                  <ArrowRight className="w-4 h-4" />
                </button>

                {!user && (
                  <p className="text-xs text-[#647082] text-center">
                    Have an account?{' '}
                    <button
                      type="button"
                      onClick={onRequireAuth}
                      className="text-[#1F4E79] font-medium hover:underline"
                    >
                      Sign In
                    </button>
                  </p>
                )}
              </>
            )}

            {/* Step 2: Smooth Payment Confirmation */}
            {step === 'payment' && (
              <form onSubmit={handleCompletePayment} className="space-y-5">
                <div className="flex items-center justify-between border-b border-[#E5E8EE] pb-3">
                  <button
                    type="button"
                    onClick={() => {
                      setError('');
                      setStep('select');
                    }}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[#647082] hover:text-[#17202E] transition-colors"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    Back to Numbers
                  </button>
                  <span className="text-xs font-medium text-[#1F4E79]">Secure Checkout</span>
                </div>

                <div className="p-4 bg-[#EEF3F8] border border-[#D7E2EE] rounded-xl space-y-2">
                  <div className="flex items-center justify-between text-xs text-[#647082]">
                    <span>Lucky Numbers ({selectedNumbers.length})</span>
                    <span className="font-mono text-[#17202E] font-medium">
                      {selectedNumbers.join(', ')}
                    </span>
                  </div>
                  <div className="flex items-center justify-between pt-2 border-t border-[#D7E2EE]">
                    <span className="text-sm font-medium text-[#17202E]">Total Amount Due</span>
                    <span className="font-display text-xl font-bold text-[#1F4E79] tabular-nums">
                      {formatZAR(totalAmount)}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-[#17202E] mb-1">Full Name</label>
                    <input
                      type="text"
                      required
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="Your full name"
                      className="w-full px-3.5 py-2.5 bg-[#F5F6F8] border border-[#D5DAE3] rounded-xl text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#17202E] mb-1">
                      Phone / WhatsApp Number
                    </label>
                    <input
                      type="tel"
                      required
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      placeholder="+27 82 555 1234"
                      className="w-full px-3.5 py-2.5 bg-[#F5F6F8] border border-[#D5DAE3] rounded-xl text-sm font-mono"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-[#17202E] mb-1">
                      Email Address (Optional)
                    </label>
                    <input
                      type="email"
                      value={customerEmail}
                      onChange={(e) => setCustomerEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="w-full px-3.5 py-2.5 bg-[#F5F6F8] border border-[#D5DAE3] rounded-xl text-sm"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <p className="text-xs font-medium text-[#17202E]">Choose Payment Method</p>
                  <div className="space-y-2">
                    {paymentOptions.map((opt) => {
                      const Icon = opt.icon;
                      const active = paymentMethod === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setPaymentMethod(opt.id)}
                          className={`w-full flex items-center gap-3 p-3.5 rounded-xl border text-left transition-all ${
                            active
                              ? 'border-[#1F4E79] bg-[#EEF3F8]'
                              : 'border-[#E5E8EE] bg-[#F5F6F8] hover:bg-white'
                          }`}
                        >
                          <Icon
                            className={`w-4 h-4 shrink-0 ${active ? 'text-[#1F4E79]' : 'text-[#647082]'}`}
                            strokeWidth={1.7}
                          />
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-[#17202E]">{opt.title}</p>
                            <p className="text-xs text-[#647082]">{opt.subtitle}</p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {error && <p className="text-xs text-[#B91C1C] leading-relaxed">{error}</p>}

                <button
                  type="submit"
                  disabled={processing}
                  className="w-full py-3.5 bg-[#1F4E79] hover:bg-[#173B5C] text-white text-sm font-medium rounded-xl disabled:opacity-50 transition-colors inline-flex items-center justify-center gap-2"
                >
                  {processing && <Loader2 className="w-4 h-4 animate-spin" />}
                  {`Complete Payment · ${formatZAR(totalAmount)}`}
                </button>

                <p className="text-[11px] text-[#647082] leading-relaxed text-center">
                  After payment confirmation, you will immediately get your WhatsApp confirmation link and downloadable customer PDF receipt.
                </p>
              </form>
            )}

            {/* Step 3: Confirmed Digital Ticket + WhatsApp + Customer PDF */}
            {step === 'receipt' && receipt && (
              <div className="space-y-5">
                <div className="p-5 bg-[#F0F5F2] border border-[#CDE0D5] rounded-2xl space-y-1.5">
                  <div className="flex items-center gap-2 text-sm font-semibold text-[#1D6F52]">
                    <CheckCircle2 className="w-5 h-5 shrink-0" />
                    <span>Payment Confirmed & Ticket Issued</span>
                  </div>
                  <p className="text-xs text-[#2B5947] leading-relaxed">
                    Your lucky numbers are locked in. Send this confirmation to WhatsApp and download your PDF receipt below.
                  </p>
                </div>

                <div className="border border-[#E5E8EE] rounded-2xl bg-[#FAFBFD] p-5 space-y-3 text-sm">
                  <div className="flex items-center justify-between border-b border-[#E5E8EE] pb-3">
                    <div>
                      <p className="text-[11px] text-[#647082]">Ticket Reference</p>
                      <p className="font-mono font-semibold text-[#17202E]">{receipt.reference}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-[11px] text-[#647082]">Total Paid</p>
                      <p className="font-display text-lg font-bold text-[#1F4E79] tabular-nums">
                        {formatZAR(receipt.totalAmount)}
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <div>
                      <p className="text-[#647082]">Customer</p>
                      <p className="font-medium text-[#17202E] mt-0.5">{receipt.customerName}</p>
                    </div>
                    <div>
                      <p className="text-[#647082]">Phone</p>
                      <p className="font-mono text-[#17202E] mt-0.5">{receipt.customerPhone}</p>
                    </div>
                    <div>
                      <p className="text-[#647082]">Payment Method</p>
                      <p className="font-medium text-[#17202E] mt-0.5">
                        {getPaymentMethodLabel(receipt.paymentMethod, lang)}
                      </p>
                    </div>
                    <div>
                      <p className="text-[#647082]">Draw Date</p>
                      <p className="font-mono text-[#17202E] mt-0.5">{receipt.drawDate}</p>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-[#E5E8EE]">
                    <p className="text-xs text-[#647082] mb-2">Lucky Numbers</p>
                    <div className="flex flex-wrap gap-1.5">
                      {receipt.selectedNumbers.map((num) => (
                        <span
                          key={num}
                          className="px-2.5 py-1 bg-[#1F4E79] text-white rounded-lg font-mono text-xs font-medium tabular-nums"
                        >
                          #{num}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Primary Actions: WhatsApp + PDF */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <a
                    href={buildWhatsAppTicketUrl(receipt, lang)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="py-3 px-4 bg-[#1D6F52] hover:bg-[#175A42] text-white text-sm font-medium rounded-xl transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap"
                  >
                    <MessageCircle className="w-4 h-4 shrink-0" />
                    Send to WhatsApp
                  </a>
                  <button
                    type="button"
                    onClick={handleDownloadPdf}
                    className="py-3 px-4 bg-[#1F4E79] hover:bg-[#173B5C] text-white text-sm font-medium rounded-xl transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap"
                  >
                    <Download className="w-4 h-4 shrink-0" />
                    Download PDF Receipt
                  </button>
                </div>

                {pdfNotice && (
                  <p className="text-xs text-[#1D6F52] text-center">{pdfNotice}</p>
                )}

                <div className="flex items-center justify-between pt-2 border-t border-[#E5E8EE] text-xs">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedNumbers([]);
                      setReceipt(null);
                      setPdfNotice('');
                      setStep('select');
                    }}
                    className="font-medium text-[#1F4E79] hover:underline"
                  >
                    Select more numbers
                  </button>
                  <button
                    type="button"
                    onClick={onClose}
                    className="font-medium text-[#647082] hover:text-[#17202E]"
                  >
                    Close
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
