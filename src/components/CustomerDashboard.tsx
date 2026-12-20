import { useCallback, useEffect, useState } from 'react';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  ArrowRight,
  Bell,
  CheckCircle2,
  Download,
  Hash,
  Heart,
  History,
  Loader2,
  MessageCircle,
  Settings,
  Share2,
  Ticket,
  User,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import {
  db,
  formatFriendlyError,
  handleFirestoreError,
  OperationType,
} from '../lib/firebase';
import { formatZAR } from '../lib/seedData';
import {
  buildWhatsAppTicketUrl,
  downloadTicketPdf,
  loadTicketSlips,
  type TicketSlip,
} from '../lib/ticketReceipt';
import type { Competition, Entry, NotificationItem, UserIdentityPrivate } from '../types';
import { ConfirmDialog } from './ConfirmDialog';
import { OtpVerifier } from './OtpVerifier';
import { SafeImage } from './SafeImage';

type CustomerTab = 'profile' | 'entries' | 'numbers' | 'favorites' | 'history' | 'notifications' | 'settings';

interface CustomerDashboardProps {
  onOpenRegistration: () => void;
  favoriteIds?: string[];
  competitions?: Competition[];
  onToggleFavorite?: (id: string) => void;
  onSelectCompetition?: (c: Competition) => void;
  onShareCompetition?: (c: Competition) => void;
  onToast?: (text: string, tone?: 'success' | 'error' | 'info') => void;
}

export function CustomerDashboard({
  onOpenRegistration,
  favoriteIds = [],
  competitions = [],
  onToggleFavorite,
  onSelectCompetition,
  onShareCompetition,
  onToast,
}: CustomerDashboardProps) {
  const { user, profile, refreshProfile } = useAuth();
  const { lang } = useLanguage();
  const [tab, setTab] = useState<CustomerTab>('profile');
  const [identity, setIdentity] = useState<UserIdentityPrivate | null>(null);
  const [entries, setEntries] = useState<Entry[]>([]);
  const [ticketSlips, setTicketSlips] = useState<TicketSlip[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);

  // Inline edit state
  const [displayName, setDisplayName] = useState('');
  const [photoUrl, setPhotoUrl] = useState('');
  const [phone, setPhone] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [fullAddress, setFullAddress] = useState('');
  const [retentionYears, setRetentionYears] = useState(5);
  const [marketingOptIn, setMarketingOptIn] = useState(false);

  const loadData = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const [idSnap, entrySnap, notifSnap] = await Promise.all([
        getDoc(doc(db, 'users', user.uid, 'private', 'identity')),
        getDocs(query(collection(db, 'entries'), where('customerId', '==', user.uid), limit(50))),
        getDocs(query(collection(db, 'notifications'), where('recipientId', '==', user.uid), limit(30))),
      ]);
      if (idSnap.exists()) {
        const d = idSnap.data() as UserIdentityPrivate;
        setIdentity(d);
        setPhone(d.phone || '');
        setWhatsapp(d.whatsapp || '');
        setFullAddress(d.fullAddress || '');
      }
      setEntries(entrySnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Entry, 'id'>) })));
      setTicketSlips(loadTicketSlips());
      setNotifications(
        notifSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<NotificationItem, 'id'>) })),
      );
      setDisplayName(profile?.displayName || user.displayName || '');
      setPhotoUrl(profile?.photoUrl || user.photoURL || '');
      setRetentionYears(profile?.dataRetentionYears || 5);
      setMarketingOptIn(Boolean(profile?.marketingOptIn));
    } catch (e) {
      setTicketSlips(loadTicketSlips());
      setErr(formatFriendlyError(e));
    } finally {
      setLoading(false);
    }
  }, [user, profile]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const isValidPhotoUrl = (url: string): boolean => {
    const trimmed = url.trim();
    return trimmed === '' || /^https?:\/\//i.test(trimmed) || trimmed.startsWith('/src/assets/');
  };

  const upsertUserFields = async (updates: {
    displayName?: string;
    photoUrl?: string;
    phoneVerified?: boolean;
    dataRetentionYears?: number;
    marketingOptIn?: boolean;
  }) => {
    if (!user) return;
    const userRef = doc(db, 'users', user.uid);
    const snap = await getDoc(userRef);
    const safeRetention = Math.min(10, Math.max(1, Number(updates.dataRetentionYears ?? retentionYears) || 5));

    if (snap.exists()) {
      const payload: Record<string, unknown> = {
        updatedAt: serverTimestamp(),
      };
      if (updates.displayName !== undefined) {
        payload.displayName = updates.displayName.trim().slice(0, 120) || 'Customer';
      }
      if (updates.photoUrl !== undefined) {
        payload.photoUrl = updates.photoUrl.trim().slice(0, 1000);
      }
      if (updates.phoneVerified !== undefined) {
        payload.phoneVerified = Boolean(updates.phoneVerified);
      }
      if (updates.dataRetentionYears !== undefined) {
        payload.dataRetentionYears = safeRetention;
      }
      if (updates.marketingOptIn !== undefined) {
        payload.marketingOptIn = Boolean(updates.marketingOptIn);
      }
      await updateDoc(userRef, payload).catch((e) =>
        handleFirestoreError(e, OperationType.UPDATE, `users/${user.uid}`),
      );
    } else {
      const rawPhoto = (updates.photoUrl ?? photoUrl).trim().slice(0, 1000);
      const safePhoto = isValidPhotoUrl(rawPhoto) ? rawPhoto : '';
      const safeEmail = (user.email || '').trim().slice(0, 160);
      await setDoc(userRef, {
        uid: user.uid,
        role: 'customer',
        displayName:
          (updates.displayName ?? displayName).trim().slice(0, 120) ||
          (user.displayName || '').trim().slice(0, 120) ||
          'Customer',
        email: safeEmail.length >= 3 ? safeEmail : 'customer@example.com',
        photoUrl: safePhoto,
        phoneVerified: Boolean(updates.phoneVerified),
        accountStatus: 'active',
        popiaConsentAt: serverTimestamp(),
        dataRetentionYears: safeRetention,
        marketingOptIn: Boolean(updates.marketingOptIn ?? marketingOptIn),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      }).catch((e) => handleFirestoreError(e, OperationType.CREATE, `users/${user.uid}`));
    }
  };

  const handleSaveProfile = async () => {
    if (!user) return;
    setSaving(true);
    setMsg('');
    setErr('');
    try {
      const trimmedPhoto = photoUrl.trim().slice(0, 1000);
      if (!isValidPhotoUrl(trimmedPhoto)) {
        setErr('Profile photo URL must start with https:// or http:// (or be left blank).');
        return;
      }
      await upsertUserFields({
        displayName: displayName.trim().slice(0, 120) || 'Customer',
        photoUrl: trimmedPhoto,
      });
      if (identity && identity.verificationStatus !== 'verified') {
        const cleanPhone = phone.trim().slice(0, 40);
        const cleanWhatsapp = whatsapp.trim().slice(0, 40);
        const cleanAddress = fullAddress.trim().slice(0, 400);
        if (cleanPhone.length < 6 || cleanWhatsapp.length < 6 || cleanAddress.length < 5) {
          setErr('Phone and WhatsApp numbers need at least 6 characters, and address needs at least 5 characters.');
          await refreshProfile();
          return;
        }
        await updateDoc(doc(db, 'users', user.uid, 'private', 'identity'), {
          phone: cleanPhone,
          whatsapp: cleanWhatsapp,
          fullAddress: cleanAddress,
          updatedAt: serverTimestamp(),
        }).catch((e) =>
          handleFirestoreError(e, OperationType.UPDATE, `users/${user.uid}/private/identity`),
        );
      }
      await refreshProfile();
      setMsg('Profile updated successfully.');
      await loadData();
    } catch (e) {
      setErr(formatFriendlyError(e));
    } finally {
      setSaving(false);
    }
  };

  const handleSaveSettings = async () => {
    if (!user) return;
    setSaving(true);
    setMsg('');
    setErr('');
    try {
      await upsertUserFields({
        dataRetentionYears: retentionYears,
        marketingOptIn,
      });
      await refreshProfile();
      setMsg('POPIA retention and notification preferences saved.');
    } catch (e) {
      setErr(formatFriendlyError(e));
    } finally {
      setSaving(false);
    }
  };

  const handleMarkRead = async (id: string) => {
    try {
      await updateDoc(doc(db, 'notifications', id), { isRead: true });
      setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, isRead: true } : n)));
    } catch {
      // ignore
    }
  };

  const handleDeleteIdentity = async () => {
    if (!user) return;
    setConfirmDeleteOpen(false);
    setSaving(true);
    setErr('');
    try {
      await deleteDoc(doc(db, 'users', user.uid, 'private', 'identity'));
      setIdentity(null);
      setMsg('Your private identity record has been removed per POPIA request.');
      onToast?.('Private identity vault removed.', 'info');
    } catch (e) {
      setErr(formatFriendlyError(e));
    } finally {
      setSaving(false);
    }
  };

  const findMatchingSlip = (entry: Entry): TicketSlip | undefined => {
    const key = [...entry.selectedNumbers].sort((a, b) => a - b).join(',');
    return ticketSlips.find(
      (s) =>
        s.competitionId === entry.competitionId &&
        [...s.selectedNumbers].sort((a, b) => a - b).join(',') === key,
    );
  };

  const matchedSlipRefs = new Set(
    entries
      .map((e) => findMatchingSlip(e)?.reference)
      .filter((ref): ref is string => Boolean(ref)),
  );

  const extraSlips = ticketSlips.filter((s) => !matchedSlipRefs.has(s.reference));

  const allSelectedNumbers = [
    ...entries.flatMap((e) =>
      e.selectedNumbers.map((num) => ({
        num,
        competitionTitle: e.competitionTitle,
        status: e.status,
        entryId: e.id,
      })),
    ),
    ...extraSlips.flatMap((s) =>
      s.selectedNumbers.map((num) => ({
        num,
        competitionTitle: s.competitionTitle,
        status: 'confirmed',
        entryId: s.reference,
      })),
    ),
  ];

  const totalCombinedCount = entries.length + extraSlips.length;

  const savedCompetitions = competitions.filter((c) => favoriteIds.includes(c.id));

  const navItems: Array<{ id: CustomerTab; label: string; icon: typeof User }> = [
    { id: 'profile', label: 'Personal Profile', icon: User },
    { id: 'entries', label: 'My Entries', icon: Ticket },
    { id: 'numbers', label: 'My Selected Numbers', icon: Hash },
    { id: 'favorites', label: 'Saved Items', icon: Heart },
    { id: 'history', label: 'Competition History', icon: History },
    { id: 'notifications', label: 'Notifications', icon: Bell },
    { id: 'settings', label: 'Account Settings', icon: Settings },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 lg:py-10 grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-8 items-start">
      {/* Mobile-first horizontal scrollable tab rail */}
      <div className="lg:hidden -mx-4 px-4 overflow-x-auto no-scrollbar">
        <div className="flex items-center gap-2 pb-1 min-w-max">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`min-h-[42px] inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-xl border whitespace-nowrap transition-colors ${
                  active
                    ? 'bg-[#1F4E79] border-[#1F4E79] text-white'
                    : 'bg-white border-[#E5E8EE] text-[#647082]'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" strokeWidth={1.8} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <aside className="hidden lg:block lg:col-span-3 lg:sticky lg:top-20 bg-white border border-[#E5E8EE] rounded-2xl shadow-[0_4px_20px_rgba(23,32,46,0.03)] p-3 space-y-1">
        <div className="px-3 py-3 border-b border-[#E5E8EE] mb-2">
          <p className="text-xs text-[#647082]">Customer Account</p>
          <p className="font-display font-semibold text-[#17202E] truncate">
            {profile?.displayName || user?.displayName || 'Customer'}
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
              className={`w-full flex items-center gap-2.5 px-3 py-2.5 text-sm rounded-xl transition-colors whitespace-nowrap ${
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

      <div className="lg:col-span-9 space-y-6">
        {loading ? (
          <div className="bg-white border border-[#E5E8EE] rounded-lg p-12 flex items-center justify-center gap-2 text-sm text-[#647082]">
            <Loader2 className="w-4 h-4 animate-spin" /> Loading dashboard...
          </div>
        ) : (
          <>
            {msg && (
              <div className="p-3 bg-[#F0F5F2] border border-[#CDE0D5] rounded-md text-xs text-[#1D6F52] flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{msg}</span>
              </div>
            )}
            {err && (
              <div className="p-3 bg-[#FEF2F2] border border-[#FECACA] rounded-md text-xs text-[#991B1B]">
                {err}
              </div>
            )}

            {tab === 'profile' && (
              <div className="bg-white border border-[#E5E8EE] rounded-2xl shadow-[0_4px_20px_rgba(23,32,46,0.03)] p-6 space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E5E8EE] pb-4">
                  <div>
                    <h2 className="font-display text-xl font-semibold">Personal Profile & Contact</h2>
                    <p className="text-xs text-[#647082] mt-0.5">
                      ID numbers and residential addresses are strictly private to your account.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={onOpenRegistration}
                    className="px-4 py-2 border border-[#D5DAE3] rounded-md text-xs font-medium hover:bg-[#F5F6F8] whitespace-nowrap"
                  >
                    Full Registration Form
                  </button>
                </div>

                <div className="flex flex-col sm:flex-row gap-4 items-center">
                  <div className="w-20 h-20 rounded-full overflow-hidden border border-[#E5E8EE] shrink-0 bg-[#ECEFF4]">
                    <SafeImage src={photoUrl} alt="Customer avatar" fallbackTitle="Photo" />
                  </div>
                  <div className="flex-1 w-full space-y-2">
                    <label className="block text-xs font-medium">Profile Photo URL</label>
                    <input
                      type="url"
                      value={photoUrl}
                      onChange={(e) => setPhotoUrl(e.target.value)}
                      placeholder="https://..."
                      className="w-full px-3 py-2 bg-[#F5F6F8] border border-[#D5DAE3] rounded-md text-sm"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium mb-1">Full Name</label>
                    <input
                      type="text"
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      className="w-full px-3 py-2 bg-[#F5F6F8] border border-[#D5DAE3] rounded-md text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">Email Address</label>
                    <input
                      type="email"
                      readOnly
                      value={user?.email || ''}
                      className="w-full px-3 py-2 bg-[#ECEFF4] border border-[#D5DAE3] rounded-md text-sm text-[#647082]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">Phone Number</label>
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="w-full px-3 py-2 bg-[#F5F6F8] border border-[#D5DAE3] rounded-md text-sm font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">WhatsApp Number</label>
                    <input
                      type="tel"
                      value={whatsapp}
                      onChange={(e) => setWhatsapp(e.target.value)}
                      className="w-full px-3 py-2 bg-[#F5F6F8] border border-[#D5DAE3] rounded-md text-sm font-mono"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium mb-1">Residential Address</label>
                    <input
                      type="text"
                      value={fullAddress}
                      onChange={(e) => setFullAddress(e.target.value)}
                      className="w-full px-3 py-2 bg-[#F5F6F8] border border-[#D5DAE3] rounded-md text-sm"
                    />
                  </div>
                </div>

                {identity && user && (
                  <OtpVerifier
                    phone={phone}
                    verified={Boolean(identity.phoneVerified)}
                    onVerified={async (normalized, verifiedAt) => {
                      try {
                        await updateDoc(doc(db, 'users', user.uid, 'private', 'identity'), {
                          phone: normalized,
                          phoneVerified: true,
                          phoneVerifiedAt: verifiedAt,
                          updatedAt: serverTimestamp(),
                        }).catch((e) =>
                          handleFirestoreError(
                            e,
                            OperationType.UPDATE,
                            `users/${user.uid}/private/identity`,
                          ),
                        );
                        await upsertUserFields({ phoneVerified: true });
                        await refreshProfile();
                        await loadData();
                      } catch (e) {
                        setErr(formatFriendlyError(e));
                      }
                    }}
                  />
                )}

                <div className="pt-2 flex flex-wrap items-center justify-between gap-4 border-t border-[#E5E8EE]">
                  <div className="text-xs text-[#647082]">
                    Identity status:{' '}
                    <span className="font-medium text-[#17202E] capitalize">
                      {identity?.verificationStatus || 'Not submitted'}
                    </span>
                    {identity?.idMaskedPreview && (
                      <>
                        {' · '}
                        <span className="font-mono">{identity.idMaskedPreview}</span>
                      </>
                    )}
                  </div>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={handleSaveProfile}
                    className="px-5 py-2.5 bg-[#1F4E79] hover:bg-[#173B5C] text-white text-sm font-medium rounded-md disabled:opacity-50"
                  >
                    Save Changes
                  </button>
                </div>
              </div>
            )}

            {(tab === 'entries' || tab === 'history') && (
              <div className="bg-white border border-[#E5E8EE] rounded-2xl shadow-[0_4px_20px_rgba(23,32,46,0.03)] p-6 space-y-4">
                <div className="flex items-baseline justify-between border-b border-[#E5E8EE] pb-3">
                  <h2 className="font-display text-xl font-semibold">
                    {tab === 'entries' ? 'My Competition Entries' : 'Competition History'}
                  </h2>
                  <span className="text-xs text-[#647082] tabular-nums">{totalCombinedCount} entries</span>
                </div>
                {totalCombinedCount === 0 ? (
                  <p className="text-sm text-[#647082] py-8 text-center">
                    No entries yet. Explore featured competitions on the homepage to reserve your lucky numbers.
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left">
                      <thead className="border-b border-[#E5E8EE] text-xs text-[#647082]">
                        <tr>
                          <th className="py-2.5 pr-4 font-medium">Competition</th>
                          <th className="py-2.5 pr-4 font-medium">Numbers</th>
                          <th className="py-2.5 pr-4 font-medium text-right">Amount</th>
                          <th className="py-2.5 pr-4 font-medium text-right">Status</th>
                          <th className="py-2.5 font-medium text-right">Receipt</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#E5E8EE]">
                        {entries.map((e) => {
                          const slip = findMatchingSlip(e);
                          return (
                            <tr key={e.id}>
                              <td className="py-3 pr-4 font-medium text-[#17202E]">{e.competitionTitle}</td>
                              <td className="py-3 pr-4 font-mono text-xs text-[#647082]">
                                {e.selectedNumbers.join(', ')}
                              </td>
                              <td className="py-3 pr-4 text-right font-mono tabular-nums">
                                {formatZAR(e.totalAmount)}
                              </td>
                              <td className="py-3 pr-4 text-right capitalize text-xs font-medium text-[#1D6F52]">
                                {e.status}
                              </td>
                              <td className="py-3 text-right">
                                {slip ? (
                                  <div className="inline-flex items-center gap-1.5">
                                    <a
                                      href={buildWhatsAppTicketUrl(slip, lang)}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#F0F5F2] border border-[#CDE0D5] text-[#1D6F52] hover:bg-[#E2EDE7] text-[11px] font-medium whitespace-nowrap transition-colors"
                                    >
                                      <MessageCircle className="w-3 h-3" />
                                      WhatsApp
                                    </a>
                                    <button
                                      type="button"
                                      onClick={() => downloadTicketPdf(slip, lang)}
                                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#EEF3F8] border border-[#D7E2EE] text-[#1F4E79] hover:bg-[#DFE8F2] text-[11px] font-medium whitespace-nowrap transition-colors"
                                    >
                                      <Download className="w-3 h-3" />
                                      PDF
                                    </button>
                                  </div>
                                ) : (
                                  <span className="text-[11px] text-[#647082]">—</span>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                        {extraSlips.map((slip) => (
                          <tr key={slip.reference}>
                            <td className="py-3 pr-4 font-medium text-[#17202E]">
                              <span>{slip.competitionTitle}</span>
                              <span className="block font-mono text-[11px] text-[#647082]">
                                {slip.reference}
                              </span>
                            </td>
                            <td className="py-3 pr-4 font-mono text-xs text-[#647082]">
                              {slip.selectedNumbers.join(', ')}
                            </td>
                            <td className="py-3 pr-4 text-right font-mono tabular-nums">
                              {formatZAR(slip.totalAmount)}
                            </td>
                            <td className="py-3 pr-4 text-right capitalize text-xs font-medium text-[#1D6F52]">
                              confirmed
                            </td>
                            <td className="py-3 text-right">
                              <div className="inline-flex items-center gap-1.5">
                                <a
                                  href={buildWhatsAppTicketUrl(slip, lang)}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#F0F5F2] border border-[#CDE0D5] text-[#1D6F52] hover:bg-[#E2EDE7] text-[11px] font-medium whitespace-nowrap transition-colors"
                                >
                                  <MessageCircle className="w-3 h-3" />
                                  WhatsApp
                                </a>
                                <button
                                  type="button"
                                  onClick={() => downloadTicketPdf(slip, lang)}
                                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#EEF3F8] border border-[#D7E2EE] text-[#1F4E79] hover:bg-[#DFE8F2] text-[11px] font-medium whitespace-nowrap transition-colors"
                                >
                                  <Download className="w-3 h-3" />
                                  PDF
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {tab === 'numbers' && (
              <div className="bg-white border border-[#E5E8EE] rounded-2xl shadow-[0_4px_20px_rgba(23,32,46,0.03)] p-6 space-y-4">
                <h2 className="font-display text-xl font-semibold border-b border-[#E5E8EE] pb-3">
                  My Selected Lucky Numbers
                </h2>
                {allSelectedNumbers.length === 0 ? (
                  <p className="text-sm text-[#647082] py-8 text-center">
                    You have not reserved any lucky numbers yet.
                  </p>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-3">
                    {allSelectedNumbers.map((item, idx) => (
                      <div
                        key={`${item.entryId}-${item.num}-${idx}`}
                        className="p-3 bg-[#F5F6F8] border border-[#E5E8EE] rounded-xl text-center"
                      >
                        <p className="font-mono text-lg font-semibold text-[#1F4E79] tabular-nums">
                          #{item.num}
                        </p>
                        <p className="text-[11px] text-[#647082] truncate mt-0.5">
                          {item.competitionTitle}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {tab === 'favorites' && (
              <div className="bg-white border border-[#E5E8EE] rounded-2xl shadow-[0_4px_20px_rgba(23,32,46,0.03)] p-5 sm:p-6 space-y-4">
                <div className="flex items-baseline justify-between border-b border-[#E5E8EE] pb-3">
                  <h2 className="font-display text-xl font-semibold">Saved Items</h2>
                  <span className="text-xs text-[#647082] tabular-nums">
                    {savedCompetitions.length} saved
                  </span>
                </div>
                {savedCompetitions.length === 0 ? (
                  <p className="text-sm text-[#647082] py-8 text-center">
                    Tap the heart icon on any prize listing to save it here for quick access.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {savedCompetitions.map((comp) => (
                      <article
                        key={comp.id}
                        className="border border-[#E5E8EE] rounded-2xl overflow-hidden bg-[#F5F6F8] flex flex-col"
                      >
                        <div className="relative aspect-[16/10] bg-[#ECEFF4]">
                          <SafeImage src={comp.primaryImageUrl} alt={comp.title} fallbackTitle={comp.title} />
                          {onToggleFavorite && (
                            <button
                              type="button"
                              onClick={() => onToggleFavorite(comp.id)}
                              aria-label="Remove from saved"
                              className="absolute top-2.5 right-2.5 w-9 h-9 rounded-xl bg-white/95 text-[#B91C1C] flex items-center justify-center shadow-sm"
                            >
                              <Heart className="w-4 h-4 fill-current" />
                            </button>
                          )}
                        </div>
                        <div className="p-4 flex flex-col flex-1 gap-2">
                          <p className="text-[11px] text-[#647082] truncate">{comp.businessName}</p>
                          <h3 className="font-display text-sm font-semibold text-[#17202E] line-clamp-2">
                            {comp.title}
                          </h3>
                          <div className="mt-auto pt-2.5 border-t border-[#E5E8EE] flex items-center justify-between gap-2">
                            <span className="font-mono text-xs font-semibold text-[#1F4E79]">
                              {formatZAR(comp.ticketPrice)} / entry
                            </span>
                            <div className="flex items-center gap-2">
                              {onShareCompetition && (
                                <button
                                  type="button"
                                  onClick={() => onShareCompetition(comp)}
                                  aria-label="Share"
                                  className="min-w-[36px] min-h-[36px] rounded-lg border border-[#D5DAE3] bg-white hover:bg-[#ECEFF4] inline-flex items-center justify-center text-[#17202E]"
                                >
                                  <Share2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                              {onSelectCompetition && (
                                <button
                                  type="button"
                                  onClick={() => onSelectCompetition(comp)}
                                  className="min-h-[36px] px-3 rounded-lg bg-[#1F4E79] hover:bg-[#173B5C] text-white text-xs font-medium inline-flex items-center gap-1"
                                >
                                  Open
                                  <ArrowRight className="w-3 h-3" />
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      </article>
                    ))}
                  </div>
                )}
              </div>
            )}

            {tab === 'notifications' && (
              <div className="bg-white border border-[#E5E8EE] rounded-2xl shadow-[0_4px_20px_rgba(23,32,46,0.03)] p-6 space-y-4">
                <h2 className="font-display text-xl font-semibold border-b border-[#E5E8EE] pb-3">
                  Notifications
                </h2>
                {notifications.length === 0 ? (
                  <p className="text-sm text-[#647082] py-8 text-center">No notifications right now.</p>
                ) : (
                  <div className="divide-y divide-[#E5E8EE]">
                    {notifications.map((n) => (
                      <div key={n.id} className="py-3.5 flex items-start justify-between gap-4">
                        <div>
                          <p className="text-sm font-semibold text-[#17202E]">{n.title}</p>
                          <p className="text-xs text-[#647082] mt-0.5">{n.message}</p>
                        </div>
                        {!n.isRead && (
                          <button
                            type="button"
                            onClick={() => handleMarkRead(n.id)}
                            className="text-xs font-medium text-[#1F4E79] hover:underline whitespace-nowrap shrink-0"
                          >
                            Mark read
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {tab === 'settings' && (
              <div className="bg-white border border-[#E5E8EE] rounded-2xl shadow-[0_4px_20px_rgba(23,32,46,0.03)] p-6 space-y-6">
                <h2 className="font-display text-xl font-semibold border-b border-[#E5E8EE] pb-3">
                  POPIA & Account Settings
                </h2>
                <div className="space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <p className="text-sm font-medium">Data Retention Window</p>
                      <p className="text-xs text-[#647082]">How long your encrypted records are retained after your last entry.</p>
                    </div>
                    <select
                      value={retentionYears}
                      onChange={(e) => setRetentionYears(Number(e.target.value))}
                      className="px-3 py-2 bg-[#F5F6F8] border border-[#D5DAE3] rounded-md text-sm"
                    >
                      <option value={1}>1 year</option>
                      <option value={3}>3 years</option>
                      <option value={5}>5 years</option>
                      <option value={7}>7 years</option>
                    </select>
                  </div>

                  <label className="flex items-center gap-2.5 text-sm cursor-pointer">
                    <input
                      type="checkbox"
                      checked={marketingOptIn}
                      onChange={(e) => setMarketingOptIn(e.target.checked)}
                      className="accent-[#1F4E79]"
                    />
                    <span>Receive optional updates about newly approved prize draws</span>
                  </label>

                  <button
                    type="button"
                    disabled={saving}
                    onClick={handleSaveSettings}
                    className="px-5 py-2.5 bg-[#1F4E79] text-white text-sm font-medium rounded-md hover:bg-[#173B5C] disabled:opacity-50"
                  >
                    Save Preferences
                  </button>
                </div>

                {identity && (
                  <div className="pt-6 border-t border-[#E5E8EE] space-y-2">
                    <p className="text-sm font-semibold text-[#991B1B]">Remove Private Identity Record</p>
                    <p className="text-xs text-[#647082]">
                      Deletes your encrypted ID number and residential address from the private verification vault.
                    </p>
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => setConfirmDeleteOpen(true)}
                      className="min-h-[42px] px-4 py-2 border border-[#FCA5A5] text-[#991B1B] text-xs font-medium rounded-xl hover:bg-[#FEF2F2] transition-colors"
                    >
                      Delete Private Identity Vault
                    </button>
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </div>

      <ConfirmDialog
        open={confirmDeleteOpen}
        title="Delete Private Identity Vault?"
        message="This permanently removes your encrypted ID number and residential address from your private verification vault. You can re-submit them later if needed."
        confirmLabel="Delete Record"
        cancelLabel="Cancel"
        destructive
        onConfirm={handleDeleteIdentity}
        onCancel={() => setConfirmDeleteOpen(false)}
      />
    </div>
  );
}
