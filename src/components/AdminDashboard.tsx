import { useCallback, useEffect, useState } from 'react';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import {
  BarChart3,
  Building2,
  CheckCircle2,
  Database,
  Eye,
  Image as ImageIcon,
  Loader2,
  Megaphone,
  ShieldCheck,
  Trophy,
  Users,
} from 'lucide-react';
import { decryptIdentityNumber } from '../lib/api';
import { db, formatFriendlyError } from '../lib/firebase';
import { getProviderLabel } from '../lib/mediaParser';
import {
  formatZAR,
  SHOWCASE_ADS,
  SHOWCASE_BUSINESSES,
  SHOWCASE_COMPETITIONS,
  SHOWCASE_MEDIA,
} from '../lib/seedData';
import type {
  BusinessPublic,
  BusinessVerificationPrivate,
  Competition,
  MediaItem,
  PlatformAd,
  UserProfile,
} from '../types';
import { MediaEmbedCard } from './MediaEmbedCard';

type AdminTab = 'overview' | 'businesses' | 'users' | 'competitions' | 'media' | 'ads';

interface AdminDashboardProps {
  onCatalogUpdated: () => void;
}

export function AdminDashboard({ onCatalogUpdated }: AdminDashboardProps) {
  const [tab, setTab] = useState<AdminTab>('overview');
  const [businesses, setBusinesses] = useState<BusinessPublic[]>([]);
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [competitions, setCompetitions] = useState<Competition[]>([]);
  const [mediaItems, setMediaItems] = useState<MediaItem[]>([]);
  const [ads, setAds] = useState<PlatformAd[]>([]);
  const [loading, setLoading] = useState(true);
  const [seeding, setSeeding] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  const [inspectedVault, setInspectedVault] = useState<{
    businessName: string;
    vault: BusinessVerificationPrivate;
    decryptedId?: string;
  } | null>(null);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [bSnap, uSnap, cSnap, mSnap, aSnap] = await Promise.all([
        getDocs(query(collection(db, 'businesses'), limit(50))),
        getDocs(query(collection(db, 'users'), limit(50))),
        getDocs(query(collection(db, 'competitions'), limit(50))),
        getDocs(query(collection(db, 'mediaItems'), limit(60))),
        getDocs(query(collection(db, 'platformAds'), limit(40))),
      ]);
      setBusinesses(bSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<BusinessPublic, 'id'>) })));
      setUsers(uSnap.docs.map((d) => d.data() as UserProfile));
      setCompetitions(cSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Competition, 'id'>) })));
      setMediaItems(mSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<MediaItem, 'id'>) })));
      setAds(aSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<PlatformAd, 'id'>) })));
    } catch (e) {
      setError(formatFriendlyError(e));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const seedShowcaseCatalog = async () => {
    setSeeding(true);
    setNotice('');
    setError('');
    try {
      for (const b of SHOWCASE_BUSINESSES) {
        const { id, ...rest } = b;
        await setDoc(doc(db, 'businesses', id), {
          ...rest,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      for (const c of SHOWCASE_COMPETITIONS) {
        const { id, ...rest } = c;
        await setDoc(doc(db, 'competitions', id), {
          ...rest,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      for (const m of SHOWCASE_MEDIA) {
        const { id, ...rest } = m;
        await setDoc(doc(db, 'mediaItems', id), {
          ...rest,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      for (const a of SHOWCASE_ADS) {
        const { id, ...rest } = a;
        await setDoc(doc(db, 'platformAds', id), {
          ...rest,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      setNotice('Showcase businesses, prizes, media items, and homepage advertisements published to Firestore.');
      await loadAll();
      onCatalogUpdated();
    } catch (e) {
      setError(formatFriendlyError(e));
    } finally {
      setSeeding(false);
    }
  };

  const inspectBusinessVault = async (b: BusinessPublic) => {
    setError('');
    try {
      const snap = await getDoc(doc(db, 'businesses', b.id, 'private', 'verification'));
      if (!snap.exists()) {
        setError('No private verification vault document exists for this showcase business.');
        return;
      }
      setInspectedVault({
        businessName: b.businessName,
        vault: snap.data() as BusinessVerificationPrivate,
      });
    } catch (e) {
      setError(formatFriendlyError(e));
    }
  };

  const handleDecryptVaultId = async () => {
    if (!inspectedVault) return;
    setError('');
    try {
      const plain = await decryptIdentityNumber({
        ownerId: inspectedVault.vault.ownerId,
        encryptedIdNumber: inspectedVault.vault.encryptedIdNumber,
        idIv: inspectedVault.vault.idIv,
        idAuthTag: inspectedVault.vault.idAuthTag,
      });
      setInspectedVault({ ...inspectedVault, decryptedId: plain });
    } catch (e) {
      setError(formatFriendlyError(e));
    }
  };

  const setBusinessStatus = async (b: BusinessPublic, status: BusinessPublic['verificationStatus']) => {
    try {
      await updateDoc(doc(db, 'businesses', b.id), {
        verificationStatus: status,
        updatedAt: serverTimestamp(),
      });
      setNotice(`${b.businessName} marked as ${status}.`);
      await loadAll();
      onCatalogUpdated();
    } catch (e) {
      setError(formatFriendlyError(e));
    }
  };

  const setUserStatus = async (u: UserProfile, accountStatus: UserProfile['accountStatus']) => {
    try {
      await updateDoc(doc(db, 'users', u.uid), {
        accountStatus,
        updatedAt: serverTimestamp(),
      });
      setNotice(`${u.displayName} account set to ${accountStatus}.`);
      loadAll();
    } catch (e) {
      setError(formatFriendlyError(e));
    }
  };

  const setCompetitionStatus = async (c: Competition, status: Competition['status'], isFeatured?: boolean) => {
    try {
      await updateDoc(doc(db, 'competitions', c.id), {
        status,
        ...(typeof isFeatured === 'boolean' ? { isFeatured } : {}),
        updatedAt: serverTimestamp(),
      });
      setNotice(`${c.title} updated to ${status}.`);
      await loadAll();
      onCatalogUpdated();
    } catch (e) {
      setError(formatFriendlyError(e));
    }
  };

  const setMediaStatus = async (m: MediaItem, status: MediaItem['status'], isFeaturedAd?: boolean) => {
    try {
      await updateDoc(doc(db, 'mediaItems', m.id), {
        status,
        ...(typeof isFeaturedAd === 'boolean' ? { isFeaturedAd } : {}),
        updatedAt: serverTimestamp(),
      });
      setNotice(`Media "${m.title}" set to ${status}.`);
      await loadAll();
      onCatalogUpdated();
    } catch (e) {
      setError(formatFriendlyError(e));
    }
  };

  const setAdStatus = async (a: PlatformAd, status: PlatformAd['status']) => {
    try {
      await updateDoc(doc(db, 'platformAds', a.id), {
        status,
        updatedAt: serverTimestamp(),
      });
      setNotice(`Advertisement "${a.title}" set to ${status}.`);
      await loadAll();
      onCatalogUpdated();
    } catch (e) {
      setError(formatFriendlyError(e));
    }
  };

  const navItems: Array<{ id: AdminTab; label: string; icon: typeof BarChart3 }> = [
    { id: 'overview', label: 'Reports & Overview', icon: BarChart3 },
    { id: 'businesses', label: 'Business Verification', icon: Building2 },
    { id: 'users', label: 'Customer Accounts', icon: Users },
    { id: 'competitions', label: 'Competition Approvals', icon: Trophy },
    { id: 'media', label: 'Media & Link Review', icon: ImageIcon },
    { id: 'ads', label: 'Homepage Ads', icon: Megaphone },
  ];

  const pendingBusinesses = businesses.filter((b) => b.verificationStatus === 'pending').length;
  const pendingMedia = mediaItems.filter((m) => m.status === 'pending').length;
  const pendingComps = competitions.filter((c) => c.status === 'pending_approval').length;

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
                    ? 'bg-[#17202E] border-[#17202E] text-white'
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
          <div className="flex items-center gap-1.5 text-xs font-medium text-[#1F4E79]">
            <ShieldCheck className="w-4 h-4" />
            <span>Super Admin Console</span>
          </div>
          <p className="font-display font-semibold text-[#17202E] mt-1">Platform Governance</p>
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
                  ? 'bg-[#17202E] text-white font-medium'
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

        {loading ? (
          <div className="bg-white border border-[#E5E8EE] rounded-lg p-12 flex items-center justify-center gap-2 text-sm text-[#647082]">
            <Loader2 className="w-4 h-4 animate-spin" /> Loading platform data...
          </div>
        ) : (
          <>
            {tab === 'overview' && (
              <div className="space-y-6">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  {[
                    { label: 'Registered Users', value: users.length },
                    { label: 'Pending Businesses', value: pendingBusinesses },
                    { label: 'Pending Competitions', value: pendingComps },
                    { label: 'Pending Media / Links', value: pendingMedia },
                  ].map((kpi) => (
                    <div key={kpi.label} className="bg-white border border-[#E5E8EE] rounded-lg p-5">
                      <p className="text-xs text-[#647082]">{kpi.label}</p>
                      <p className="font-display text-2xl font-bold text-[#17202E] tabular-nums mt-1">
                        {kpi.value}
                      </p>
                    </div>
                  ))}
                </div>

                <div className="bg-white border border-[#E5E8EE] rounded-lg p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <h3 className="font-display text-lg font-semibold flex items-center gap-2">
                      <Database className="w-4 h-4 text-[#1F4E79]" />
                      Initialize Verified Showcase Catalog
                    </h3>
                    <p className="text-xs text-[#647082] mt-1 max-w-xl leading-relaxed">
                      Publishes the curated South African showroom businesses, prize competitions, media items, and homepage advertisements directly into Firestore so customers can interact with live records.
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={seeding}
                    onClick={seedShowcaseCatalog}
                    className="px-5 py-2.5 bg-[#1F4E79] hover:bg-[#173B5C] text-white text-sm font-medium rounded-md disabled:opacity-50 whitespace-nowrap shrink-0 inline-flex items-center gap-2"
                  >
                    {seeding && <Loader2 className="w-4 h-4 animate-spin" />}
                    Seed Showcase Catalog
                  </button>
                </div>
              </div>
            )}

            {tab === 'businesses' && (
              <div className="space-y-6">
                <div className="bg-white border border-[#E5E8EE] rounded-lg p-6 space-y-4">
                  <h2 className="font-display text-xl font-semibold border-b border-[#E5E8EE] pb-3">
                    Businesses & Verification Queue
                  </h2>
                  {businesses.length === 0 ? (
                    <p className="text-sm text-[#647082] py-6 text-center">No business applications found.</p>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm text-left">
                        <thead className="border-b border-[#E5E8EE] text-xs text-[#647082]">
                          <tr>
                            <th className="py-2 pr-4 font-medium">Business</th>
                            <th className="py-2 pr-4 font-medium">Location</th>
                            <th className="py-2 pr-4 font-medium">Status</th>
                            <th className="py-2 font-medium text-right">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#E5E8EE]">
                          {businesses.map((b) => (
                            <tr key={b.id}>
                              <td className="py-3 pr-4">
                                <p className="font-medium text-[#17202E]">{b.businessName}</p>
                                <p className="text-xs text-[#647082]">{b.businessEmail}</p>
                              </td>
                              <td className="py-3 pr-4 text-xs text-[#647082]">
                                {b.city}, {b.country}
                              </td>
                              <td className="py-3 pr-4 capitalize text-xs font-medium text-[#17202E]">
                                {b.verificationStatus}
                              </td>
                              <td className="py-3 text-right whitespace-nowrap">
                                <div className="inline-flex items-center gap-3 text-xs font-medium">
                                  <button
                                    type="button"
                                    onClick={() => inspectBusinessVault(b)}
                                    className="text-[#17202E] hover:underline inline-flex items-center gap-1"
                                  >
                                    <Eye className="w-3.5 h-3.5" /> Vault
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setBusinessStatus(b, 'approved')}
                                    className="text-[#1F4E79] hover:underline"
                                  >
                                    Approve
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setBusinessStatus(b, 'rejected')}
                                    className="text-[#9A7B4F] hover:underline"
                                  >
                                    Reject
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setBusinessStatus(b, 'suspended')}
                                    className="text-[#B91C1C] hover:underline"
                                  >
                                    Suspend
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

                {inspectedVault && (
                  <div className="bg-white border border-[#1F4E79] rounded-lg p-6 space-y-4">
                    <div className="flex items-center justify-between border-b border-[#E5E8EE] pb-3">
                      <h3 className="font-display text-lg font-semibold">
                        Confidential Vault: {inspectedVault.businessName}
                      </h3>
                      <button
                        type="button"
                        onClick={() => setInspectedVault(null)}
                        className="text-xs text-[#647082] hover:text-[#17202E]"
                      >
                        Close
                      </button>
                    </div>
                    <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                      <div>
                        <dt className="text-xs text-[#647082]">Full Legal Name</dt>
                        <dd className="font-medium">{inspectedVault.vault.fullLegalName}</dd>
                      </div>
                      <div>
                        <dt className="text-xs text-[#647082]">Registration Number</dt>
                        <dd className="font-mono">{inspectedVault.vault.regNumber || 'Not provided'}</dd>
                      </div>
                      <div className="sm:col-span-2">
                        <dt className="text-xs text-[#647082]">Physical Address</dt>
                        <dd>{inspectedVault.vault.businessAddress}</dd>
                      </div>
                      <div>
                        <dt className="text-xs text-[#647082]">Encrypted ID ({inspectedVault.vault.idType})</dt>
                        <dd className="font-mono">
                          {inspectedVault.decryptedId || inspectedVault.vault.idMaskedPreview}
                        </dd>
                      </div>
                      <div className="flex items-end">
                        {!inspectedVault.decryptedId && (
                          <button
                            type="button"
                            onClick={handleDecryptVaultId}
                            className="px-3.5 py-2 bg-[#17202E] text-white text-xs font-medium rounded-md"
                          >
                            Decrypt ID for Verification
                          </button>
                        )}
                      </div>
                    </dl>
                    {(inspectedVault.vault.regDocUrl || inspectedVault.vault.verificationDocUrl) && (
                      <div className="flex flex-wrap gap-3 pt-2 border-t border-[#E5E8EE] text-xs">
                        {inspectedVault.vault.regDocUrl && (
                          <a
                            href={inspectedVault.vault.regDocUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-[#1F4E79] hover:underline font-medium"
                          >
                            Open Registration Doc ({inspectedVault.vault.regDocName || 'file'})
                          </a>
                        )}
                        {inspectedVault.vault.verificationDocUrl && (
                          <a
                            href={inspectedVault.vault.verificationDocUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-[#1F4E79] hover:underline font-medium"
                          >
                            Open Verification Doc ({inspectedVault.vault.verificationDocName || 'file'})
                          </a>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {tab === 'users' && (
              <div className="bg-white border border-[#E5E8EE] rounded-lg p-6 space-y-4">
                <h2 className="font-display text-xl font-semibold border-b border-[#E5E8EE] pb-3">
                  Registered User Accounts
                </h2>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead className="border-b border-[#E5E8EE] text-xs text-[#647082]">
                      <tr>
                        <th className="py-2 pr-4 font-medium">Name</th>
                        <th className="py-2 pr-4 font-medium">Role</th>
                        <th className="py-2 pr-4 font-medium">Phone OTP</th>
                        <th className="py-2 pr-4 font-medium">Status</th>
                        <th className="py-2 font-medium text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E5E8EE]">
                      {users.map((u) => (
                        <tr key={u.uid}>
                          <td className="py-3 pr-4">
                            <p className="font-medium">{u.displayName}</p>
                            <p className="text-xs text-[#647082]">{u.email}</p>
                          </td>
                          <td className="py-3 pr-4 text-xs capitalize">{u.role.replace('_', ' ')}</td>
                          <td className="py-3 pr-4 text-xs">{u.phoneVerified ? 'Verified' : 'Unverified'}</td>
                          <td className="py-3 pr-4 text-xs capitalize">{u.accountStatus}</td>
                          <td className="py-3 text-right">
                            {u.accountStatus === 'active' ? (
                              <button
                                type="button"
                                onClick={() => setUserStatus(u, 'suspended')}
                                className="text-xs font-medium text-[#B91C1C] hover:underline"
                              >
                                Suspend
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setUserStatus(u, 'active')}
                                className="text-xs font-medium text-[#1F4E79] hover:underline"
                              >
                                Reactivate
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {tab === 'competitions' && (
              <div className="bg-white border border-[#E5E8EE] rounded-lg p-6 space-y-4">
                <h2 className="font-display text-xl font-semibold border-b border-[#E5E8EE] pb-3">
                  Competition Listings & Approvals
                </h2>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead className="border-b border-[#E5E8EE] text-xs text-[#647082]">
                      <tr>
                        <th className="py-2 pr-4 font-medium">Competition</th>
                        <th className="py-2 pr-4 font-medium">Business</th>
                        <th className="py-2 pr-4 font-medium text-right">Value</th>
                        <th className="py-2 pr-4 font-medium">Status</th>
                        <th className="py-2 font-medium text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E5E8EE]">
                      {competitions.map((c) => (
                        <tr key={c.id}>
                          <td className="py-3 pr-4 font-medium">{c.title}</td>
                          <td className="py-3 pr-4 text-xs text-[#647082]">{c.businessName}</td>
                          <td className="py-3 pr-4 text-right font-mono tabular-nums">{formatZAR(c.prizeValue)}</td>
                          <td className="py-3 pr-4 text-xs capitalize">{c.status.replace('_', ' ')}</td>
                          <td className="py-3 text-right whitespace-nowrap space-x-3 text-xs font-medium">
                            <button
                              type="button"
                              onClick={() => setCompetitionStatus(c, 'approved', false)}
                              className="text-[#1F4E79] hover:underline"
                            >
                              Approve
                            </button>
                            <button
                              type="button"
                              onClick={() => setCompetitionStatus(c, 'featured', true)}
                              className="text-[#9A7B4F] hover:underline"
                            >
                              Feature
                            </button>
                            <button
                              type="button"
                              onClick={() => setCompetitionStatus(c, 'rejected', false)}
                              className="text-[#B91C1C] hover:underline"
                            >
                              Reject
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {tab === 'media' && (
              <div className="space-y-4">
                <h2 className="font-display text-xl font-semibold">Review Photos, Videos & External Links</h2>
                {mediaItems.length === 0 ? (
                  <p className="text-sm text-[#647082] bg-white border border-[#E5E8EE] rounded-lg p-8 text-center">
                    No media items submitted yet.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
                    {mediaItems.map((m) => (
                      <MediaEmbedCard
                        key={m.id}
                        title={m.title}
                        caption={`${getProviderLabel(m.provider)} · ${m.status}`}
                        provider={m.provider}
                        mediaKind={m.mediaKind}
                        url={m.url}
                        embedUrl={m.embedUrl}
                        isEmbeddable={m.isEmbeddable}
                        onAction={
                          <div className="flex items-center justify-between text-xs font-medium">
                            <button
                              type="button"
                              onClick={() => setMediaStatus(m, 'approved', false)}
                              className="text-[#1F4E79] hover:underline"
                            >
                              Approve
                            </button>
                            <button
                              type="button"
                              onClick={() => setMediaStatus(m, 'approved', true)}
                              className="text-[#9A7B4F] hover:underline"
                            >
                              Approve & Feature
                            </button>
                            <button
                              type="button"
                              onClick={() => setMediaStatus(m, 'rejected', false)}
                              className="text-[#B91C1C] hover:underline"
                            >
                              Reject
                            </button>
                          </div>
                        }
                      />
                    ))}
                  </div>
                )}
              </div>
            )}

            {tab === 'ads' && (
              <div className="bg-white border border-[#E5E8EE] rounded-lg p-6 space-y-4">
                <h2 className="font-display text-xl font-semibold border-b border-[#E5E8EE] pb-3">
                  Homepage Advertisements & Promotional Links
                </h2>
                {ads.length === 0 ? (
                  <p className="text-sm text-[#647082] py-6 text-center">No advertisements submitted yet.</p>
                ) : (
                  <div className="divide-y divide-[#E5E8EE]">
                    {ads.map((a) => (
                      <div key={a.id} className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div>
                          <p className="font-medium text-[#17202E]">{a.title}</p>
                          <p className="text-xs text-[#647082]">
                            {a.businessName} · {getProviderLabel(a.provider)} · {a.status}
                          </p>
                        </div>
                        <div className="flex gap-3 text-xs font-medium">
                          <button
                            type="button"
                            onClick={() => setAdStatus(a, 'approved')}
                            className="text-[#1F4E79] hover:underline"
                          >
                            Approve on Homepage
                          </button>
                          <button
                            type="button"
                            onClick={() => setAdStatus(a, 'rejected')}
                            className="text-[#B91C1C] hover:underline"
                          >
                            Reject
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
