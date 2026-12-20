import { useCallback, useEffect, useState } from 'react';
import {
  addDoc,
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  BarChart3,
  Bell,
  Building2,
  CheckCircle2,
  Hash,
  ImagePlus,
  Loader2,
  Megaphone,
  Plus,
  Settings,
  Share2,
  ShieldCheck,
  Trophy,
  Users,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  db,
  formatFriendlyError,
  handleFirestoreError,
  OperationType,
} from '../lib/firebase';
import { parseMediaUrlClient } from '../lib/mediaParser';
import { formatZAR } from '../lib/seedData';
import type {
  BusinessPublic,
  BusinessVerificationPrivate,
  Competition,
  CompetitionCategory,
  Entry,
  MediaItem,
  NotificationItem,
} from '../types';
import { DualMediaUploader } from './DualMediaUploader';
import { SafeImage } from './SafeImage';
import { SocialMediaHub } from './SocialMediaHub';

type BusinessTab =
  | 'profile'
  | 'verification'
  | 'media'
  | 'social'
  | 'competitions'
  | 'numbers'
  | 'customers'
  | 'ads'
  | 'reports'
  | 'notifications'
  | 'settings';

interface BusinessDashboardProps {
  onOpenRegistration: () => void;
  onShareCompetition?: (competition: Competition) => void;
  onToast?: (text: string, tone?: 'success' | 'error' | 'info') => void;
}

export function BusinessDashboard({
  onOpenRegistration,
  onShareCompetition,
  onToast,
}: BusinessDashboardProps) {
  const { user } = useAuth();
  const [tab, setTab] = useState<BusinessTab>('media');
  const [business, setBusiness] = useState<BusinessPublic | null>(null);
  const [vault, setVault] = useState<BusinessVerificationPrivate | null>(null);
  const [competitions, setCompetitions] = useState<Competition[]>([]);
  const [mediaItems, setMediaItems] = useState<MediaItem[]>([]);
  const [entries, setEntries] = useState<Entry[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  // Editable business profile
  const [bizName, setBizName] = useState('');
  const [bizDesc, setBizDesc] = useState('');
  const [bizLogo, setBizLogo] = useState('');
  const [bizPhone, setBizPhone] = useState('');
  const [bizWhatsapp, setBizWhatsapp] = useState('');
  const [bizCity, setBizCity] = useState('');

  // New competition form
  const [compTitle, setCompTitle] = useState('');
  const [compDesc, setCompDesc] = useState('');
  const [compCategory, setCompCategory] = useState<CompetitionCategory>('cars');
  const [compPrizeValue, setCompPrizeValue] = useState('500000');
  const [compTicketPrice, setCompTicketPrice] = useState('99');
  const [compTotalNumbers, setCompTotalNumbers] = useState('1000');
  const [compDrawDate, setCompDrawDate] = useState('2027-03-15');
  const [compImage, setCompImage] = useState('');
  const [compSpecs, setCompSpecs] = useState('');
  const [creatingComp, setCreatingComp] = useState(false);

  // Ad submission form
  const [adTitle, setAdTitle] = useState('');
  const [adSubtitle, setAdSubtitle] = useState('');
  const [adUrl, setAdUrl] = useState('');
  const [adPlacement, setAdPlacement] = useState<'video_showcase' | 'banner'>('video_showcase');

  const loadData = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const bizSnap = await getDocs(
        query(collection(db, 'businesses'), where('ownerId', '==', user.uid), limit(5)),
      );
      if (bizSnap.empty) {
        setBusiness(null);
        setLoading(false);
        return;
      }
      const firstBiz = {
        id: bizSnap.docs[0].id,
        ...(bizSnap.docs[0].data() as Omit<BusinessPublic, 'id'>),
      };
      setBusiness(firstBiz);
      setBizName(firstBiz.businessName);
      setBizDesc(firstBiz.description);
      setBizLogo(firstBiz.logoUrl || '');
      setBizPhone(firstBiz.businessPhone);
      setBizWhatsapp(firstBiz.businessWhatsapp);
      setBizCity(firstBiz.city);

      const [vaultSnap, compSnap, mediaSnap, entrySnap, notifSnap] = await Promise.all([
        getDoc(doc(db, 'businesses', firstBiz.id, 'private', 'verification')).catch(() => null),
        getDocs(query(collection(db, 'competitions'), where('ownerId', '==', user.uid), limit(30))),
        getDocs(query(collection(db, 'mediaItems'), where('ownerId', '==', user.uid), limit(50))),
        getDocs(query(collection(db, 'entries'), where('businessOwnerId', '==', user.uid), limit(60))),
        getDocs(query(collection(db, 'notifications'), where('recipientId', '==', user.uid), limit(30))),
      ]);

      setVault(vaultSnap?.exists() ? (vaultSnap.data() as BusinessVerificationPrivate) : null);
      setCompetitions(compSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Competition, 'id'>) })));
      setMediaItems(mediaSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<MediaItem, 'id'>) })));
      setEntries(entrySnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Entry, 'id'>) })));
      setNotifications(
        notifSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<NotificationItem, 'id'>) })),
      );
    } catch (e) {
      setError(formatFriendlyError(e));
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSaveProfile = async () => {
    if (!business) return;
    setError('');
    setNotice('');
    try {
      await updateDoc(doc(db, 'businesses', business.id), {
        businessName: bizName.trim().slice(0, 140),
        description: bizDesc.trim().slice(0, 1200),
        logoUrl: bizLogo.trim().slice(0, 1000),
        businessPhone: bizPhone.trim().slice(0, 40),
        businessWhatsapp: bizWhatsapp.trim().slice(0, 40),
        city: bizCity.trim().slice(0, 100),
        updatedAt: serverTimestamp(),
      }).catch((e) => handleFirestoreError(e, OperationType.UPDATE, `businesses/${business.id}`));
      setNotice('Business profile saved.');
      loadData();
    } catch (e) {
      setError(formatFriendlyError(e));
    }
  };

  const handleCreateCompetition = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !business) return;
    setError('');
    setNotice('');
    if (business.verificationStatus !== 'approved') {
      setError('Your business must be approved by a Super Admin before publishing competitions.');
      return;
    }
    setCreatingComp(true);
    try {
      await addDoc(collection(db, 'competitions'), {
        ownerId: user.uid,
        businessId: business.id,
        businessName: business.businessName,
        title: compTitle.trim().slice(0, 160),
        description: compDesc.trim().slice(0, 2000),
        category: compCategory,
        prizeValue: Math.max(1, Number(compPrizeValue) || 1),
        ticketPrice: Math.max(1, Number(compTicketPrice) || 1),
        totalNumbers: Math.min(100000, Math.max(10, Number(compTotalNumbers) || 100)),
        soldCount: 0,
        drawDate: compDrawDate,
        primaryImageUrl: compImage.trim().slice(0, 1000),
        specs: compSpecs.trim().slice(0, 1000),
        status: 'pending_approval',
        isFeatured: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      }).catch((err) => handleFirestoreError(err, OperationType.CREATE, 'competitions'));

      setCompTitle('');
      setCompDesc('');
      setCompImage('');
      setCompSpecs('');
      setNotice('Competition submitted for Super Admin review.');
      loadData();
    } catch (err) {
      setError(formatFriendlyError(err));
    } finally {
      setCreatingComp(false);
    }
  };

  const handleSubmitAd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !business) return;
    setError('');
    setNotice('');
    const parsed = parseMediaUrlClient(adUrl);
    if (!parsed.valid) {
      setError(parsed.error || 'Enter a valid image, YouTube, TikTok, or WhatsApp link.');
      return;
    }
    try {
      await addDoc(collection(db, 'platformAds'), {
        ownerId: user.uid,
        businessId: business.id,
        businessName: business.businessName,
        title: adTitle.trim().slice(0, 160),
        subtitle: adSubtitle.trim().slice(0, 300),
        mediaUrl: parsed.url,
        embedUrl: parsed.embedUrl || '',
        provider: parsed.provider,
        sourceType: 'external_link',
        ctaLabel: 'View Prize',
        targetCompetitionId: competitions[0]?.id || '',
        placement: adPlacement,
        status: 'pending',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      }).catch((err) => handleFirestoreError(err, OperationType.CREATE, 'platformAds'));
      setAdTitle('');
      setAdSubtitle('');
      setAdUrl('');
      setNotice('Promotional advertisement submitted for homepage approval.');
    } catch (err) {
      setError(formatFriendlyError(err));
    }
  };

  const handleEntryStatus = async (entryId: string, status: 'confirmed' | 'cancelled') => {
    try {
      await updateDoc(doc(db, 'entries', entryId), {
        status,
        updatedAt: serverTimestamp(),
      });
      loadData();
    } catch (e) {
      setError(formatFriendlyError(e));
    }
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-16 flex items-center justify-center gap-2 text-sm text-[#647082]">
        <Loader2 className="w-4 h-4 animate-spin" /> Loading business dashboard...
      </div>
    );
  }

  if (!business) {
    return (
      <div className="max-w-2xl mx-auto px-4 sm:px-6 py-16">
        <div className="bg-white border border-[#E5E8EE] rounded-lg p-8 text-center space-y-4">
          <Building2 className="w-9 h-9 mx-auto text-[#1F4E79]" strokeWidth={1.6} />
          <h2 className="font-display text-2xl font-semibold">No business profile yet</h2>
          <p className="text-sm text-[#647082] leading-relaxed">
            Register your business and submit verification documents to unlock the business dashboard, dual media upload suite, and competition listings.
          </p>
          <button
            type="button"
            onClick={onOpenRegistration}
            className="px-6 py-2.5 bg-[#1F4E79] hover:bg-[#173B5C] text-white text-sm font-medium rounded-md"
          >
            Register Business
          </button>
        </div>
      </div>
    );
  }

  const totalRevenue = entries.reduce((sum, e) => sum + (e.status !== 'cancelled' ? e.totalAmount : 0), 0);
  const totalTickets = entries.reduce((sum, e) => sum + (e.status !== 'cancelled' ? e.selectedNumbers.length : 0), 0);

  const navItems: Array<{ id: BusinessTab; label: string; icon: typeof Building2 }> = [
    { id: 'media', label: 'Images, Videos & Links', icon: ImagePlus },
    { id: 'social', label: 'Social Media', icon: Share2 },
    { id: 'competitions', label: 'Competitions', icon: Trophy },
    { id: 'profile', label: 'Business Profile', icon: Building2 },
    { id: 'verification', label: 'Verification Status', icon: ShieldCheck },
    { id: 'numbers', label: 'Lucky Numbers', icon: Hash },
    { id: 'customers', label: 'Customer Transactions', icon: Users },
    { id: 'ads', label: 'Promotions & Ads', icon: Megaphone },
    { id: 'reports', label: 'Reports', icon: BarChart3 },
    { id: 'notifications', label: 'Notifications', icon: Bell },
    { id: 'settings', label: 'Account Settings', icon: Settings },
  ];

  const notify = (text: string, tone?: 'success' | 'error' | 'info') => {
    if (onToast) onToast(text, tone);
    else if (tone === 'error') setError(text);
    else setNotice(text);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-10 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
      {/* Mobile-first horizontal scrollable navigation rail */}
      <div className="lg:hidden bg-white border border-[#E5E8EE] rounded-2xl p-3 space-y-2.5">
        <div className="flex items-center justify-between gap-2 px-1">
          <div className="min-w-0">
            <p className="text-[11px] text-[#647082]">Business Account</p>
            <p className="font-display font-semibold text-sm text-[#17202E] truncate">
              {business.businessName}
            </p>
          </div>
          <span
            className={`text-[11px] font-medium shrink-0 capitalize ${
              business.verificationStatus === 'approved'
                ? 'text-[#1D6F52]'
                : business.verificationStatus === 'pending'
                  ? 'text-[#9A7B4F]'
                  : 'text-[#B91C1C]'
            }`}
          >
            {business.verificationStatus === 'approved'
              ? 'Verified'
              : business.verificationStatus === 'pending'
                ? 'Pending'
                : business.verificationStatus}
          </span>
        </div>
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`min-h-[40px] inline-flex items-center gap-1.5 px-3 py-2 text-xs rounded-xl whitespace-nowrap shrink-0 transition-colors ${
                  active
                    ? 'bg-[#1F4E79] text-white font-medium'
                    : 'bg-[#F5F6F8] text-[#647082] hover:text-[#17202E]'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" strokeWidth={1.7} />
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Desktop Sidebar */}
      <aside className="hidden lg:block lg:col-span-3 bg-white border border-[#E5E8EE] rounded-2xl shadow-[0_4px_20px_rgba(23,32,46,0.03)] p-3 space-y-1 sticky top-24">
        <div className="px-3 py-3 border-b border-[#E5E8EE] mb-2">
          <p className="text-xs text-[#647082]">Business Account</p>
          <p className="font-display font-semibold text-[#17202E] truncate">{business.businessName}</p>
          <p
            className={`text-xs font-medium mt-1 capitalize ${
              business.verificationStatus === 'approved'
                ? 'text-[#1D6F52]'
                : business.verificationStatus === 'pending'
                  ? 'text-[#9A7B4F]'
                  : 'text-[#B91C1C]'
            }`}
          >
            {business.verificationStatus === 'approved'
              ? 'Verified & Approved'
              : business.verificationStatus === 'pending'
                ? 'Pending Admin Verification'
                : business.verificationStatus}
          </p>
        </div>
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`w-full min-h-[42px] flex items-center gap-2.5 px-3 py-2 text-sm rounded-xl transition-colors whitespace-nowrap ${
                active
                  ? 'bg-[#1F4E79] text-white font-medium'
                  : 'text-[#647082] hover:bg-[#F5F6F8] hover:text-[#17202E]'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" strokeWidth={1.7} />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </aside>

      <main className="lg:col-span-9 space-y-6">
        {notice && (
          <div className="p-3 bg-[#F0F5F2] border border-[#CDE0D5] rounded-md text-xs text-[#1D6F52] flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{notice}</span>
          </div>
        )}
        {error && (
          <div className="p-3 bg-[#FEF2F2] border border-[#FECACA] rounded-md text-xs text-[#991B1B]">
            {error}
          </div>
        )}

        {tab === 'media' && user && (
          <DualMediaUploader
            ownerId={user.uid}
            businessId={business.id}
            competitions={competitions}
            items={mediaItems}
            onChanged={loadData}
            onQuickUrlSelected={(url) => {
              if (!compImage) setCompImage(url);
            }}
          />
        )}

        {tab === 'social' && (
          <SocialMediaHub
            business={business}
            competitions={competitions}
            onToast={notify}
          />
        )}

        {tab === 'profile' && (
          <div className="bg-white border border-[#E5E8EE] rounded-lg p-6 space-y-5">
            <h2 className="font-display text-xl font-semibold border-b border-[#E5E8EE] pb-3">
              Business Profile
            </h2>
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-lg overflow-hidden border border-[#E5E8EE] shrink-0 bg-[#ECEFF4]">
                <SafeImage src={bizLogo} alt={bizName} fallbackTitle="Logo" />
              </div>
              <div className="flex-1">
                <label className="block text-xs font-medium mb-1">Logo URL</label>
                <input
                  type="url"
                  value={bizLogo}
                  onChange={(e) => setBizLogo(e.target.value)}
                  className="w-full px-3 py-2 bg-[#F5F6F8] border border-[#D5DAE3] rounded-md text-sm"
                />
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium mb-1">Business Name</label>
                <input
                  type="text"
                  value={bizName}
                  onChange={(e) => setBizName(e.target.value)}
                  className="w-full px-3 py-2 bg-[#F5F6F8] border border-[#D5DAE3] rounded-md text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">City</label>
                <input
                  type="text"
                  value={bizCity}
                  onChange={(e) => setBizCity(e.target.value)}
                  className="w-full px-3 py-2 bg-[#F5F6F8] border border-[#D5DAE3] rounded-md text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Phone</label>
                <input
                  type="tel"
                  value={bizPhone}
                  onChange={(e) => setBizPhone(e.target.value)}
                  className="w-full px-3 py-2 bg-[#F5F6F8] border border-[#D5DAE3] rounded-md text-sm font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">WhatsApp</label>
                <input
                  type="tel"
                  value={bizWhatsapp}
                  onChange={(e) => setBizWhatsapp(e.target.value)}
                  className="w-full px-3 py-2 bg-[#F5F6F8] border border-[#D5DAE3] rounded-md text-sm font-mono"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium mb-1">Description</label>
                <textarea
                  rows={3}
                  value={bizDesc}
                  onChange={(e) => setBizDesc(e.target.value)}
                  className="w-full px-3 py-2 bg-[#F5F6F8] border border-[#D5DAE3] rounded-md text-sm"
                />
              </div>
            </div>
            <button
              type="button"
              onClick={handleSaveProfile}
              className="px-5 py-2.5 bg-[#1F4E79] hover:bg-[#173B5C] text-white text-sm font-medium rounded-md"
            >
              Save Business Profile
            </button>
          </div>
        )}

        {tab === 'verification' && (
          <div className="bg-white border border-[#E5E8EE] rounded-lg p-6 space-y-4">
            <h2 className="font-display text-xl font-semibold border-b border-[#E5E8EE] pb-3">
              Identity Verification Status
            </h2>
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <div className="p-4 bg-[#F5F6F8] border border-[#E5E8EE] rounded-md">
                <dt className="text-xs text-[#647082]">Status</dt>
                <dd className="font-semibold text-[#17202E] capitalize mt-1">
                  {business.verificationStatus}
                </dd>
              </div>
              <div className="p-4 bg-[#F5F6F8] border border-[#E5E8EE] rounded-md">
                <dt className="text-xs text-[#647082]">Encrypted ID on File</dt>
                <dd className="font-mono text-[#17202E] mt-1">
                  {vault?.idMaskedPreview || 'Submitted'}
                </dd>
              </div>
              <div className="p-4 bg-[#F5F6F8] border border-[#E5E8EE] rounded-md">
                <dt className="text-xs text-[#647082]">Registration Number</dt>
                <dd className="font-mono text-[#17202E] mt-1">
                  {vault?.regNumber || 'Not supplied'}
                </dd>
              </div>
              <div className="p-4 bg-[#F5F6F8] border border-[#E5E8EE] rounded-md">
                <dt className="text-xs text-[#647082]">Document Storage Mode</dt>
                <dd className="text-[#17202E] mt-1 capitalize">
                  {(vault?.storageMode || 'reference_only').replace('_', ' ')}
                </dd>
              </div>
            </dl>
            {vault?.reviewNotes && (
              <div className="p-4 bg-[#FFFBEB] border border-[#FDE68A] rounded-md text-xs text-[#92400E]">
                Reviewer Notes: {vault.reviewNotes}
              </div>
            )}
          </div>
        )}

        {tab === 'competitions' && (
          <div className="space-y-6">
            <form onSubmit={handleCreateCompetition} className="bg-white border border-[#E5E8EE] rounded-lg p-6 space-y-4">
              <div className="flex items-center justify-between border-b border-[#E5E8EE] pb-3">
                <h2 className="font-display text-xl font-semibold">Create Competition Listing</h2>
                {business.verificationStatus !== 'approved' && (
                  <span className="text-xs font-medium text-[#9A7B4F]">Requires Admin Approval First</span>
                )}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium mb-1">Prize / Competition Title</label>
                  <input
                    type="text"
                    required
                    value={compTitle}
                    onChange={(e) => setCompTitle(e.target.value)}
                    placeholder="e.g. 2026 Performance Hatch Draw"
                    className="w-full px-3 py-2 bg-[#F5F6F8] border border-[#D5DAE3] rounded-md text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Category</label>
                  <select
                    value={compCategory}
                    onChange={(e) => setCompCategory(e.target.value as CompetitionCategory)}
                    className="w-full px-3 py-2 bg-[#F5F6F8] border border-[#D5DAE3] rounded-md text-sm"
                  >
                    <option value="cars">Cars</option>
                    <option value="watches">Watches</option>
                    <option value="solar">Solar & Home</option>
                    <option value="tech">Technology</option>
                    <option value="prizes">Cash & Prizes</option>
                    <option value="lifestyle">Lifestyle</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Draw Date</label>
                  <input
                    type="date"
                    required
                    value={compDrawDate}
                    onChange={(e) => setCompDrawDate(e.target.value)}
                    className="w-full px-3 py-2 bg-[#F5F6F8] border border-[#D5DAE3] rounded-md text-sm font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Prize Value (ZAR)</label>
                  <input
                    type="number"
                    required
                    min={1}
                    value={compPrizeValue}
                    onChange={(e) => setCompPrizeValue(e.target.value)}
                    className="w-full px-3 py-2 bg-[#F5F6F8] border border-[#D5DAE3] rounded-md text-sm font-mono tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Ticket Price (ZAR)</label>
                  <input
                    type="number"
                    required
                    min={1}
                    value={compTicketPrice}
                    onChange={(e) => setCompTicketPrice(e.target.value)}
                    className="w-full px-3 py-2 bg-[#F5F6F8] border border-[#D5DAE3] rounded-md text-sm font-mono tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Total Lucky Numbers</label>
                  <input
                    type="number"
                    required
                    min={10}
                    max={100000}
                    value={compTotalNumbers}
                    onChange={(e) => setCompTotalNumbers(e.target.value)}
                    className="w-full px-3 py-2 bg-[#F5F6F8] border border-[#D5DAE3] rounded-md text-sm font-mono tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Primary Image URL (Upload or Link)</label>
                  <input
                    type="url"
                    value={compImage}
                    onChange={(e) => setCompImage(e.target.value)}
                    placeholder="https://..."
                    className="w-full px-3 py-2 bg-[#F5F6F8] border border-[#D5DAE3] rounded-md text-sm"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium mb-1">Description</label>
                  <textarea
                    rows={3}
                    required
                    value={compDesc}
                    onChange={(e) => setCompDesc(e.target.value)}
                    className="w-full px-3 py-2 bg-[#F5F6F8] border border-[#D5DAE3] rounded-md text-sm"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium mb-1">Specifications (Optional)</label>
                  <input
                    type="text"
                    value={compSpecs}
                    onChange={(e) => setCompSpecs(e.target.value)}
                    placeholder="Year · Warranty · Delivery terms"
                    className="w-full px-3 py-2 bg-[#F5F6F8] border border-[#D5DAE3] rounded-md text-sm"
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={creatingComp || business.verificationStatus !== 'approved'}
                className="px-5 py-2.5 bg-[#1F4E79] hover:bg-[#173B5C] text-white text-sm font-medium rounded-md disabled:opacity-50 inline-flex items-center gap-2"
              >
                <Plus className="w-4 h-4" />
                Submit for Approval
              </button>
            </form>

            <div className="bg-white border border-[#E5E8EE] rounded-lg p-6 space-y-3">
              <h3 className="font-display text-lg font-semibold">Your Competitions</h3>
              {competitions.length === 0 ? (
                <p className="text-sm text-[#647082] py-6 text-center">No competitions created yet.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead className="border-b border-[#E5E8EE] text-xs text-[#647082]">
                      <tr>
                        <th className="py-2 pr-4 font-medium">Title</th>
                        <th className="py-2 pr-4 font-medium text-right">Prize</th>
                        <th className="py-2 pr-4 font-medium text-right">Sold</th>
                        <th className="py-2 pr-4 font-medium text-right">Status</th>
                        <th className="py-2 font-medium text-right">Share</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E5E8EE]">
                      {competitions.map((c) => (
                        <tr key={c.id}>
                          <td className="py-3 pr-4 font-medium">{c.title}</td>
                          <td className="py-3 pr-4 text-right font-mono tabular-nums">{formatZAR(c.prizeValue)}</td>
                          <td className="py-3 pr-4 text-right font-mono tabular-nums">
                            {c.soldCount}/{c.totalNumbers}
                          </td>
                          <td className="py-3 pr-4 text-right capitalize text-xs font-medium text-[#1F4E79]">
                            {c.status.replace('_', ' ')}
                          </td>
                          <td className="py-3 text-right">
                            <button
                              type="button"
                              onClick={() => onShareCompetition?.(c)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#EEF3F8] text-[#1F4E79] hover:bg-[#DFE8F2] text-xs font-medium whitespace-nowrap transition-colors"
                            >
                              <Share2 className="w-3.5 h-3.5" />
                              Share
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {(tab === 'numbers' || tab === 'customers') && (
          <div className="bg-white border border-[#E5E8EE] rounded-lg p-6 space-y-4">
            <div className="border-b border-[#E5E8EE] pb-3">
              <h2 className="font-display text-xl font-semibold">
                {tab === 'numbers' ? 'Lucky Number Allocations' : 'Customer Transactions'}
              </h2>
              <p className="text-xs text-[#647082] mt-0.5">
                Only minimal contact details required for legitimate draw fulfillment are shown (no IDs or home addresses).
              </p>
            </div>
            {entries.length === 0 ? (
              <p className="text-sm text-[#647082] py-8 text-center">No customer entries received yet.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="border-b border-[#E5E8EE] text-xs text-[#647082]">
                    <tr>
                      <th className="py-2 pr-4 font-medium">Customer</th>
                      <th className="py-2 pr-4 font-medium">Phone</th>
                      <th className="py-2 pr-4 font-medium">Competition</th>
                      <th className="py-2 pr-4 font-medium">Numbers</th>
                      <th className="py-2 pr-4 font-medium text-right">Amount</th>
                      <th className="py-2 font-medium text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E5E8EE]">
                    {entries.map((e) => (
                      <tr key={e.id}>
                        <td className="py-3 pr-4 font-medium">{e.customerName}</td>
                        <td className="py-3 pr-4 font-mono text-xs">{e.customerPhone}</td>
                        <td className="py-3 pr-4 text-xs text-[#647082]">{e.competitionTitle}</td>
                        <td className="py-3 pr-4 font-mono text-xs">{e.selectedNumbers.join(', ')}</td>
                        <td className="py-3 pr-4 text-right font-mono tabular-nums">{formatZAR(e.totalAmount)}</td>
                        <td className="py-3 text-right whitespace-nowrap">
                          {e.status === 'reserved' ? (
                            <div className="inline-flex gap-2">
                              <button
                                type="button"
                                onClick={() => handleEntryStatus(e.id, 'confirmed')}
                                className="text-xs font-medium text-[#1F4E79] hover:underline"
                              >
                                Confirm
                              </button>
                              <button
                                type="button"
                                onClick={() => handleEntryStatus(e.id, 'cancelled')}
                                className="text-xs font-medium text-[#B91C1C] hover:underline"
                              >
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <span className="text-xs capitalize text-[#647082]">{e.status}</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {tab === 'ads' && (
          <form onSubmit={handleSubmitAd} className="bg-white border border-[#E5E8EE] rounded-lg p-6 space-y-4">
            <h2 className="font-display text-xl font-semibold border-b border-[#E5E8EE] pb-3">
              Submit Homepage Advertisement / Promo Link
            </h2>
            <p className="text-xs text-[#647082]">
              Submit a YouTube, TikTok, WhatsApp, or hosted image link for Super Admin approval to feature on the homepage media hub.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium mb-1">Headline</label>
                <input
                  type="text"
                  required
                  value={adTitle}
                  onChange={(e) => setAdTitle(e.target.value)}
                  className="w-full px-3 py-2 bg-[#F5F6F8] border border-[#D5DAE3] rounded-md text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Placement</label>
                <select
                  value={adPlacement}
                  onChange={(e) => setAdPlacement(e.target.value as 'video_showcase' | 'banner')}
                  className="w-full px-3 py-2 bg-[#F5F6F8] border border-[#D5DAE3] rounded-md text-sm"
                >
                  <option value="video_showcase">Video & Media Showcase</option>
                  <option value="banner">Featured Banner</option>
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium mb-1">Subtitle</label>
                <input
                  type="text"
                  required
                  value={adSubtitle}
                  onChange={(e) => setAdSubtitle(e.target.value)}
                  className="w-full px-3 py-2 bg-[#F5F6F8] border border-[#D5DAE3] rounded-md text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium mb-1">Media URL (YouTube, TikTok, WhatsApp, Image/Video)</label>
                <input
                  type="url"
                  required
                  value={adUrl}
                  onChange={(e) => setAdUrl(e.target.value)}
                  placeholder="https://..."
                  className="w-full px-3 py-2 bg-[#F5F6F8] border border-[#D5DAE3] rounded-md text-sm"
                />
              </div>
            </div>
            <button
              type="submit"
              className="px-5 py-2.5 bg-[#1F4E79] hover:bg-[#173B5C] text-white text-sm font-medium rounded-md"
            >
              Submit Advertisement for Approval
            </button>
          </form>
        )}

        {tab === 'reports' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label: 'Active Competitions', value: competitions.length },
              { label: 'Media Assets & Links', value: mediaItems.length },
              { label: 'Tickets Allocated', value: totalTickets },
              { label: 'Entry Value (ZAR)', value: formatZAR(totalRevenue) },
            ].map((kpi) => (
              <div key={kpi.label} className="bg-white border border-[#E5E8EE] rounded-lg p-5">
                <p className="text-xs text-[#647082]">{kpi.label}</p>
                <p className="font-display text-2xl font-bold text-[#17202E] tabular-nums mt-1">
                  {kpi.value}
                </p>
              </div>
            ))}
          </div>
        )}

        {tab === 'notifications' && (
          <div className="bg-white border border-[#E5E8EE] rounded-lg p-6 space-y-3">
            <h2 className="font-display text-xl font-semibold border-b border-[#E5E8EE] pb-3">
              Notifications
            </h2>
            {notifications.length === 0 ? (
              <p className="text-sm text-[#647082] py-8 text-center">No notifications yet.</p>
            ) : (
              <div className="divide-y divide-[#E5E8EE]">
                {notifications.map((n) => (
                  <div key={n.id} className="py-3">
                    <p className="text-sm font-semibold text-[#17202E]">{n.title}</p>
                    <p className="text-xs text-[#647082] mt-0.5">{n.message}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {tab === 'settings' && (
          <div className="bg-white border border-[#E5E8EE] rounded-lg p-6 space-y-3">
            <h2 className="font-display text-xl font-semibold border-b border-[#E5E8EE] pb-3">
              Account Settings
            </h2>
            <p className="text-sm text-[#647082] leading-relaxed">
              Your business dashboard operates under strict POPIA isolation. To re-submit verification documents or rotate ID records, contact platform verification support or update your profile directly above.
            </p>
            <button
              type="button"
              onClick={onOpenRegistration}
              className="px-4 py-2 border border-[#D5DAE3] rounded-md text-xs font-medium hover:bg-[#F5F6F8]"
            >
              Submit Another Business Application
            </button>
          </div>
        )}
      </main>
    </div>
  );
}
