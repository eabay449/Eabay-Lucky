import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  collection,
  getDocs,
  limit,
  query,
  where,
} from 'firebase/firestore';
import {
  ArrowRight,
  ExternalLink,
  Heart,
  Home,
  LogOut,
  Menu,
  MessageCircle,
  Search,
  Share2,
  ShieldCheck,
  Trophy,
  User as UserIcon,
  X,
} from 'lucide-react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { LanguageProvider } from './context/LanguageContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LanguageSwitcher } from './components/LanguageSwitcher';
import { AppLogo } from './components/AppLogo';
import { SafeImage } from './components/SafeImage';
import { MediaEmbedCard } from './components/MediaEmbedCard';
import { CompetitionModal } from './components/CompetitionModal';
import { BusinessProfileModal } from './components/BusinessProfileModal';
import { ShareSheet, type ShareTarget } from './components/ShareSheet';
import { Toast, type ToastMessage } from './components/Toast';
import { CustomerRegistration } from './components/CustomerRegistration';
import { BusinessRegistration } from './components/BusinessRegistration';
import { CustomerDashboard } from './components/CustomerDashboard';
import { BusinessDashboard } from './components/BusinessDashboard';
import { AdminDashboard } from './components/AdminDashboard';
import { PrivacyView } from './components/PrivacyView';
import { db } from './lib/firebase';
import { loadFavorites, saveFavorites } from './lib/localPreferences';
import {
  ASSETS,
  formatZAR,
  SHOWCASE_ADS,
  SHOWCASE_BUSINESSES,
  SHOWCASE_COMPETITIONS,
  SHOWCASE_MEDIA,
} from './lib/seedData';
import type {
  AppRoute,
  BusinessPublic,
  Competition,
  CompetitionCategory,
  MediaItem,
  PlatformAd,
} from './types';

type SortOption = 'featured' | 'draw_soon' | 'price_asc' | 'popular';

function EabayLuckyApp() {
  const { user, profile, isAdmin, authReady, authError, clearAuthError, signInWithGoogle, signOut } =
    useAuth();

  const [route, setRoute] = useState<AppRoute>('home');
  const [dashMode, setDashMode] = useState<'customer' | 'business' | 'admin'>('customer');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [businesses, setBusinesses] = useState<BusinessPublic[]>(SHOWCASE_BUSINESSES);
  const [competitions, setCompetitions] = useState<Competition[]>(SHOWCASE_COMPETITIONS);
  const [mediaItems, setMediaItems] = useState<MediaItem[]>(SHOWCASE_MEDIA);
  const [ads, setAds] = useState<PlatformAd[]>(SHOWCASE_ADS);
  const [usingLiveData, setUsingLiveData] = useState(false);

  const [categoryFilter, setCategoryFilter] = useState<'all' | CompetitionCategory>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<SortOption>('featured');
  const [favoriteIds, setFavoriteIds] = useState<string[]>(() => loadFavorites());
  const [activeCompetition, setActiveCompetition] = useState<Competition | null>(null);
  const [activeBusiness, setActiveBusiness] = useState<BusinessPublic | null>(null);
  const [shareTarget, setShareTarget] = useState<ShareTarget | null>(null);
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const [deepLinkChecked, setDeepLinkChecked] = useState(false);

  const showToast = useCallback((text: string, tone: 'success' | 'error' | 'info' = 'success') => {
    setToast({ id: Date.now(), text, tone });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const toggleFavorite = useCallback(
    (competitionId: string) => {
      setFavoriteIds((prev) => {
        const exists = prev.includes(competitionId);
        const next = exists ? prev.filter((id) => id !== competitionId) : [...prev, competitionId];
        saveFavorites(next);
        showToast(exists ? 'Removed from saved items.' : 'Saved to your favorites.', exists ? 'info' : 'success');
        return next;
      });
    },
    [showToast],
  );

  const loadPublicCatalog = useCallback(async () => {
    try {
      const [bSnap, cSnap, mSnap, aSnap] = await Promise.all([
        getDocs(query(collection(db, 'businesses'), where('verificationStatus', '==', 'approved'), limit(24))),
        getDocs(query(collection(db, 'competitions'), where('status', 'in', ['approved', 'featured']), limit(30))),
        getDocs(query(collection(db, 'mediaItems'), where('status', '==', 'approved'), limit(24))),
        getDocs(query(collection(db, 'platformAds'), where('status', '==', 'approved'), limit(12))),
      ]);

      if (!cSnap.empty || !bSnap.empty) {
        setBusinesses(
          bSnap.empty
            ? SHOWCASE_BUSINESSES
            : bSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<BusinessPublic, 'id'>) })),
        );
        setCompetitions(
          cSnap.empty
            ? SHOWCASE_COMPETITIONS
            : cSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Competition, 'id'>) })),
        );
        setMediaItems(
          mSnap.empty
            ? SHOWCASE_MEDIA
            : mSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<MediaItem, 'id'>) })),
        );
        setAds(
          aSnap.empty
            ? SHOWCASE_ADS
            : aSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<PlatformAd, 'id'>) })),
        );
        setUsingLiveData(true);
      }
    } catch {
      // Keep curated showcase catalog when public Firestore collections are empty or offline
    }
  }, []);

  useEffect(() => {
    loadPublicCatalog();
  }, [loadPublicCatalog]);

  useEffect(() => {
    if (!authReady || !user) return;
    if (isAdmin) {
      setDashMode('admin');
    } else if (profile?.role === 'business_owner') {
      setDashMode('business');
    } else {
      setDashMode('customer');
    }
  }, [authReady, user, isAdmin, profile?.role]);

  // Sync ?prize=<id> and ?business=<id> deep links on initial load
  useEffect(() => {
    if (deepLinkChecked) return;
    const params = new URLSearchParams(window.location.search);
    const prizeParam = params.get('prize');
    const businessParam = params.get('business');
    if (prizeParam) {
      const match = competitions.find((c) => c.id === prizeParam);
      if (match) {
        setActiveCompetition(match);
        setDeepLinkChecked(true);
      }
    } else if (businessParam) {
      const match = businesses.find((b) => b.id === businessParam);
      if (match) {
        setActiveBusiness(match);
        setDeepLinkChecked(true);
      }
    } else {
      setDeepLinkChecked(true);
    }
  }, [competitions, businesses, deepLinkChecked]);

  const updateUrlParam = (key: 'prize' | 'business' | null, value?: string) => {
    try {
      const url = new URL(window.location.href);
      url.searchParams.delete('prize');
      url.searchParams.delete('business');
      if (key && value) {
        url.searchParams.set(key, value);
      }
      window.history.replaceState({}, '', `${url.pathname}${url.search}${url.hash}`);
    } catch {
      // Ignore history API restrictions in embedded frames
    }
  };

  const openCompetition = (comp: Competition) => {
    setActiveBusiness(null);
    setActiveCompetition(comp);
    updateUrlParam('prize', comp.id);
  };

  const closeCompetition = () => {
    setActiveCompetition(null);
    updateUrlParam(null);
  };

  const openBusinessProfile = (biz: BusinessPublic) => {
    setActiveCompetition(null);
    setActiveBusiness(biz);
    updateUrlParam('business', biz.id);
  };

  const closeBusinessProfile = () => {
    setActiveBusiness(null);
    updateUrlParam(null);
  };

  const navigate = (next: AppRoute) => {
    setRoute(next);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const filteredCompetitions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = competitions.filter((c) => {
      if (categoryFilter !== 'all' && c.category !== categoryFilter) return false;
      if (q) {
        const hay = `${c.title} ${c.businessName} ${c.category} ${c.description}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const sorted = [...list];
    if (sortBy === 'draw_soon') {
      sorted.sort((a, b) => a.drawDate.localeCompare(b.drawDate));
    } else if (sortBy === 'price_asc') {
      sorted.sort((a, b) => a.ticketPrice - b.ticketPrice);
    } else if (sortBy === 'popular') {
      sorted.sort((a, b) => b.soldCount / Math.max(1, b.totalNumbers) - a.soldCount / Math.max(1, a.totalNumbers));
    } else {
      sorted.sort((a, b) => Number(b.isFeatured) - Number(a.isFeatured));
    }
    return sorted;
  }, [competitions, categoryFilter, searchQuery, sortBy]);

  const savedCompetitions = useMemo(
    () => competitions.filter((c) => favoriteIds.includes(c.id)),
    [competitions, favoriteIds],
  );

  const featuredHero = useMemo(
    () => competitions.find((c) => c.category === 'cars' && c.isFeatured) || competitions[0],
    [competitions],
  );

  const featuredCarsCount = competitions.filter((c) => c.category === 'cars').length;

  const openDashboard = (mode: 'customer' | 'business' | 'admin') => {
    setDashMode(mode);
    navigate('dashboard');
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F5F6F8] text-[#17202E]">
      {/* TOP BAR CONTRACT: 3 zones separated by gap-8, single-line controls */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-sm border-b border-[#E5E8EE]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-4 sm:gap-8">
          <button
            type="button"
            onClick={() => navigate('home')}
            className="inline-flex items-center gap-2.5 font-display text-base sm:text-lg font-bold tracking-tight text-[#17202E] whitespace-nowrap shrink-0"
          >
            <AppLogo size="sm" tone="light" />
            <span>EABAY LUCKY</span>
          </button>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#647082]">
            <button
              type="button"
              onClick={() => navigate('competitions')}
              className={`hover:text-[#17202E] transition-colors whitespace-nowrap shrink-0 ${
                route === 'competitions' ? 'text-[#17202E] underline underline-offset-8 decoration-[#1F4E79] decoration-2' : ''
              }`}
            >
              Competitions
            </button>
            <button
              type="button"
              onClick={() => navigate('businesses')}
              className={`hover:text-[#17202E] transition-colors whitespace-nowrap shrink-0 ${
                route === 'businesses' ? 'text-[#17202E] underline underline-offset-8 decoration-[#1F4E79] decoration-2' : ''
              }`}
            >
              Businesses
            </button>
            <button
              type="button"
              onClick={() => navigate('media')}
              className={`hover:text-[#17202E] transition-colors whitespace-nowrap shrink-0 ${
                route === 'media' ? 'text-[#17202E] underline underline-offset-8 decoration-[#1F4E79] decoration-2' : ''
              }`}
            >
              Media Hub
            </button>
            <button
              type="button"
              onClick={() => navigate('privacy')}
              className={`hover:text-[#17202E] transition-colors whitespace-nowrap shrink-0 ${
                route === 'privacy' ? 'text-[#17202E] underline underline-offset-8 decoration-[#1F4E79] decoration-2' : ''
              }`}
            >
              POPIA Privacy
            </button>
          </nav>

          <div className="flex items-center gap-2.5 shrink-0">
            <LanguageSwitcher />
            {user ? (
              <button
                type="button"
                onClick={() => navigate('dashboard')}
                className="px-4 py-2 bg-[#1F4E79] hover:bg-[#173B5C] text-white text-xs sm:text-sm font-medium rounded-xl transition-colors whitespace-nowrap shrink-0"
              >
                Dashboard
              </button>
            ) : (
              <button
                type="button"
                onClick={signInWithGoogle}
                className="px-4 py-2 bg-[#1F4E79] hover:bg-[#173B5C] text-white text-xs sm:text-sm font-medium rounded-xl transition-colors whitespace-nowrap shrink-0"
              >
                Sign In
              </button>
            )}
            <button
              type="button"
              onClick={() => setMobileMenuOpen((o) => !o)}
              className="md:hidden p-2 text-[#17202E] rounded-md hover:bg-[#F5F6F8]"
              aria-label="Toggle navigation"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="md:hidden border-t border-[#E5E8EE] bg-white px-4 py-3 flex flex-col gap-1 text-sm animate-fade-in">
            {[
              { id: 'home' as const, label: 'Home' },
              { id: 'competitions' as const, label: 'Competitions' },
              { id: 'businesses' as const, label: 'Verified Businesses' },
              { id: 'media' as const, label: 'Media Hub' },
              { id: 'saved' as const, label: 'Saved Items' },
              { id: 'register-customer' as const, label: 'Customer Registration' },
              { id: 'register-business' as const, label: 'Business Registration' },
              { id: 'privacy' as const, label: 'POPIA Privacy' },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => navigate(item.id)}
                className="text-left min-h-[44px] py-2.5 px-3 rounded-xl hover:bg-[#F5F6F8] font-medium text-[#17202E]"
              >
                {item.label}
              </button>
            ))}
          </div>
        )}
      </header>

      {authError && (
        <div className="bg-[#FEF2F2] border-b border-[#FECACA] px-4 py-2.5 text-xs text-[#991B1B] flex items-center justify-between gap-4">
          <span>{authError}</span>
          <button type="button" onClick={clearAuthError} className="font-medium underline shrink-0">
            Dismiss
          </button>
        </div>
      )}

      {/* MAIN CONTENT */}
      <main className="flex-1 pb-20 md:pb-0">
        {route === 'home' && (
          <>
            {/* HERO SECTION: Full-bleed split showcase with single dominant focal anchor */}
            <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-8 pb-12 space-y-8">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
                <div className="lg:col-span-5 bg-white border border-[#E5E8EE] rounded-2xl shadow-[0_8px_30px_rgba(23,32,46,0.04)] p-7 sm:p-9 flex flex-col justify-between gap-6">
                  <div className="space-y-4">
                    <p className="text-xs font-medium text-[#9A7B4F]">
                      South Africa · Verified Competitions & Media
                    </p>
                    <h1
                      className="font-display font-bold tracking-tight text-[#17202E] leading-[1.08]"
                      style={{ fontSize: 'clamp(2.1rem, 3.6vw, 3.25rem)', textWrap: 'balance' }}
                    >
                      Verified prizes from trusted local businesses.
                    </h1>
                    <p className="text-sm sm:text-base text-[#647082] leading-relaxed max-w-md">
                      Every participating business passes identity verification and Super Admin approval before listing vehicles, watches, solar systems, or promotional media.
                    </p>
                  </div>

                  <div className="space-y-4">
                    <div className="flex flex-wrap gap-3">
                      <button
                        type="button"
                        onClick={() => featuredHero && openCompetition(featuredHero)}
                        className="px-5 py-3 bg-[#1F4E79] hover:bg-[#173B5C] text-white text-sm font-medium rounded-xl transition-colors inline-flex items-center gap-2 whitespace-nowrap"
                      >
                        Explore Featured Car
                        <ArrowRight className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => navigate('register-business')}
                        className="px-5 py-3 border border-[#D5DAE3] bg-white hover:bg-[#F5F6F8] text-[#17202E] text-sm font-medium rounded-xl transition-colors whitespace-nowrap"
                      >
                        Register a Business
                      </button>
                    </div>
                    <div className="pt-3 border-t border-[#E5E8EE] flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#647082]">
                      <button
                        type="button"
                        onClick={() => navigate('register-customer')}
                        className="font-medium text-[#17202E] hover:text-[#1F4E79] underline underline-offset-4"
                      >
                        Customer Registration
                      </button>
                      <span aria-hidden="true">·</span>
                      <span>OTP Phone Verification</span>
                      <span aria-hidden="true">·</span>
                      <span>POPIA Encrypted ID Vault</span>
                    </div>
                  </div>
                </div>

                <div className="lg:col-span-7 relative rounded-2xl overflow-hidden border border-[#E5E8EE] shadow-[0_8px_30px_rgba(23,32,46,0.06)] min-h-[300px] lg:min-h-[430px] bg-[#17202E]">
                  <SafeImage
                    src={featuredHero?.primaryImageUrl || ASSETS.heroSuv}
                    alt={featuredHero?.title || 'Featured luxury SUV prize'}
                    className="w-full h-full object-cover lg:absolute lg:inset-0"
                    fallbackTitle={featuredHero?.title}
                    priority
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent flex flex-col justify-end p-6 sm:p-8 text-white">
                    <p className="text-xs text-white/80 mb-1">
                      Featured Grand Draw · {featuredHero?.businessName || 'Sandton Prestige Motors'}
                    </p>
                    <h2 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight">
                      {featuredHero?.title}
                    </h2>
                    <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1 text-sm tabular-nums">
                      <span>Value {formatZAR(featuredHero?.prizeValue || 2150000)}</span>
                      <span aria-hidden="true" className="text-white/50">·</span>
                      <span className="font-mono text-[#D9C3A0]">
                        From {formatZAR(featuredHero?.ticketPrice || 199)} / number
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Full-width 4-column summary strip below hero split */}
              <div className="grid grid-cols-2 lg:grid-cols-4 bg-white border border-[#E5E8EE] rounded-2xl shadow-[0_4px_20px_rgba(23,32,46,0.03)] divide-y lg:divide-y-0 lg:divide-x divide-[#E5E8EE]">
                {[
                  { label: 'Featured Cars', value: String(featuredCarsCount) },
                  { label: 'Active Competitions', value: String(competitions.length) },
                  { label: 'Verified Businesses', value: String(businesses.length) },
                  { label: 'Catalog Mode', value: usingLiveData ? 'Live Firestore' : 'Verified Showcase' },
                ].map((stat) => (
                  <div key={stat.label} className="p-5">
                    <p className="text-xs text-[#647082]">{stat.label}</p>
                    <p className="font-display text-xl font-semibold text-[#17202E] tabular-nums mt-1">
                      {stat.value}
                    </p>
                  </div>
                ))}
              </div>
            </section>

            {/* FEATURED COMPETITIONS & PRIZES */}
            <section className="max-w-7xl mx-auto px-4 sm:px-6 py-12 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#E5E8EE] pb-4">
                <div>
                  <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#17202E]">
                    Latest Competitions & Featured Prizes
                  </h2>
                  <p className="text-sm text-[#647082] mt-1">
                    Select any listing to open the full photo & video gallery and reserve your lucky numbers.
                  </p>
                </div>
                <div className="flex items-center gap-1 p-1 bg-[#ECEFF4] rounded-xl overflow-x-auto no-scrollbar">
                  {(['all', 'cars', 'watches', 'solar', 'tech'] as const).map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setCategoryFilter(cat)}
                      className={`px-3.5 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 capitalize ${
                        categoryFilter === cat
                          ? 'bg-white text-[#17202E] shadow-xs'
                          : 'text-[#647082] hover:text-[#17202E]'
                      }`}
                    >
                      {cat === 'all' ? 'All Prizes' : cat}
                    </button>
                  ))}
                </div>
              </div>

              {/* Search & Sort Controls */}
              <div className="flex flex-col sm:flex-row gap-3">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-[#647082] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search prizes, cars, watches, or businesses..."
                    className="w-full min-h-[44px] pl-10 pr-4 py-2.5 bg-white border border-[#D5DAE3] rounded-xl text-sm text-[#17202E] placeholder:text-[#647082] focus:outline-none focus:border-[#1F4E79]"
                  />
                </div>
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as SortOption)}
                  aria-label="Sort competitions"
                  className="min-h-[44px] px-3.5 py-2.5 bg-white border border-[#D5DAE3] rounded-xl text-sm text-[#17202E] focus:outline-none focus:border-[#1F4E79] sm:w-48"
                >
                  <option value="featured">Featured First</option>
                  <option value="draw_soon">Ending Soonest</option>
                  <option value="price_asc">Lowest Entry Price</option>
                  <option value="popular">Most Popular</option>
                </select>
              </div>

              {filteredCompetitions.length === 0 ? (
                <div className="bg-white border border-[#E5E8EE] rounded-2xl p-10 text-center space-y-2">
                  <p className="text-sm font-medium text-[#17202E]">No matching competitions found.</p>
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      setCategoryFilter('all');
                    }}
                    className="text-xs font-medium text-[#1F4E79] hover:underline"
                  >
                    Clear Filters
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {filteredCompetitions.map((comp) => {
                    const pct = Math.min(100, Math.round((comp.soldCount / comp.totalNumbers) * 100));
                    const isFav = favoriteIds.includes(comp.id);
                    return (
                      <article
                        key={comp.id}
                        onClick={() => openCompetition(comp)}
                        className="group bg-white border border-[#E5E8EE] rounded-2xl shadow-[0_4px_20px_rgba(23,32,46,0.03)] hover:shadow-[0_12px_32px_rgba(23,32,46,0.07)] overflow-hidden flex flex-col cursor-pointer transition-all duration-200 hover:-translate-y-0.5"
                      >
                        <div className="relative aspect-[4/3] bg-[#ECEFF4] overflow-hidden">
                          <SafeImage
                            src={comp.primaryImageUrl}
                            alt={comp.title}
                            fallbackTitle={comp.title}
                            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                          />
                          <div className="absolute top-2.5 right-2.5 flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                toggleFavorite(comp.id);
                              }}
                              aria-label={isFav ? 'Remove from saved' : 'Save item'}
                              className={`w-9 h-9 rounded-xl backdrop-blur-sm border shadow-xs flex items-center justify-center transition-colors ${
                                isFav
                                  ? 'bg-white text-[#B91C1C] border-white'
                                  : 'bg-white/90 text-[#17202E] border-white/60 hover:bg-white'
                              }`}
                            >
                              <Heart className={`w-4 h-4 ${isFav ? 'fill-current' : ''}`} />
                            </button>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setShareTarget({ kind: 'competition', item: comp });
                              }}
                              aria-label="Share"
                              className="w-9 h-9 rounded-xl bg-white/90 hover:bg-white backdrop-blur-sm border border-white/60 shadow-xs text-[#17202E] flex items-center justify-center transition-colors"
                            >
                              <Share2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                        <div className="p-5 flex flex-col flex-1 gap-3">
                          <div className="text-xs text-[#647082] flex items-center gap-2 truncate">
                            <span className="capitalize">{comp.category}</span>
                            <span aria-hidden="true">·</span>
                            <span className="truncate">{comp.businessName}</span>
                          </div>
                          <h3 className="font-display text-lg font-semibold text-[#17202E] leading-snug line-clamp-2">
                            {comp.title}
                          </h3>
                          <div className="space-y-1.5 mt-auto pt-2">
                            <div className="w-full h-1.5 bg-[#ECEFF4] rounded-full overflow-hidden">
                              <div className="h-full bg-[#1F4E79]" style={{ width: `${pct}%` }} />
                            </div>
                            <div className="flex items-center justify-between text-xs text-[#647082] tabular-nums">
                              <span>Value {formatZAR(comp.prizeValue)}</span>
                              <span>{pct}% allocated</span>
                            </div>
                            <div className="pt-3 border-t border-[#E5E8EE] flex items-center justify-between">
                              <span className="font-mono text-sm font-semibold text-[#1F4E79] tabular-nums">
                                {formatZAR(comp.ticketPrice)} / entry
                              </span>
                              <span className="text-xs font-medium text-[#17202E] group-hover:text-[#1F4E79] inline-flex items-center gap-1">
                                Open Gallery
                                <ArrowRight className="w-3.5 h-3.5" />
                              </span>
                            </div>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </section>

            {/* PROMOTIONAL VIDEOS & BUSINESS ADVERTISEMENTS */}
            <section className="bg-white border-y border-[#E5E8EE] py-14">
              <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-8">
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#E5E8EE] pb-4">
                  <div>
                    <p className="text-xs font-medium text-[#1F4E79] mb-1">Admin-Approved Advertising</p>
                    <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#17202E]">
                      Promotional Videos & Business Media
                    </h2>
                    <p className="text-sm text-[#647082] mt-1">
                      Direct uploads alongside YouTube, TikTok, Vimeo, and WhatsApp links — always accessible even when file storage is busy.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate('media')}
                    className="text-sm font-medium text-[#1F4E79] hover:underline whitespace-nowrap shrink-0 inline-flex items-center gap-1"
                  >
                    View All Media
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>

                {ads.length > 0 && (
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    {ads.slice(0, 2).map((ad) => (
                      <div
                        key={ad.id}
                        className="relative rounded-2xl overflow-hidden border border-[#E5E8EE] shadow-[0_6px_24px_rgba(23,32,46,0.05)] aspect-[16/9] bg-[#17202E]"
                      >
                        <SafeImage src={ad.mediaUrl} alt={ad.title} fallbackTitle={ad.title} />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent p-6 flex flex-col justify-end text-white">
                          <p className="text-xs text-white/80 mb-1">
                            Featured Advertisement · {ad.businessName}
                          </p>
                          <h3 className="font-display text-xl sm:text-2xl font-semibold leading-tight">
                            {ad.title}
                          </h3>
                          <p className="text-xs sm:text-sm text-white/80 mt-1 max-w-lg line-clamp-2">
                            {ad.subtitle}
                          </p>
                          {ad.targetCompetitionId && (
                            <button
                              type="button"
                              onClick={() => {
                                const match = competitions.find((c) => c.id === ad.targetCompetitionId);
                                if (match) openCompetition(match);
                              }}
                              className="mt-4 self-start px-4 py-2 bg-white text-[#17202E] text-xs font-medium rounded-xl hover:bg-[#EEF3F8] transition-colors"
                            >
                              {ad.ctaLabel || 'View Prize'}
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
                  {mediaItems.slice(0, 4).map((m) => (
                    <MediaEmbedCard
                      key={m.id}
                      title={m.title}
                      caption={m.caption}
                      provider={m.provider}
                      mediaKind={m.mediaKind}
                      url={m.url}
                      embedUrl={m.embedUrl}
                      isEmbeddable={m.isEmbeddable}
                    />
                  ))}
                </div>
              </div>
            </section>

            {/* VERIFIED BUSINESSES */}
            <section className="max-w-7xl mx-auto px-4 sm:px-6 py-14 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#E5E8EE] pb-4">
                <div>
                  <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#17202E]">
                    Verified Partner Businesses
                  </h2>
                  <p className="text-sm text-[#647082] mt-1">
                    Every partner business completes encrypted ID verification and administrator review.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => navigate('register-business')}
                  className="px-4 py-2 border border-[#D5DAE3] bg-white hover:bg-[#F5F6F8] text-[#17202E] text-xs sm:text-sm font-medium rounded-xl whitespace-nowrap shrink-0 transition-colors"
                >
                  Apply as a Business
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {businesses.slice(0, 3).map((b) => (
                  <article
                    key={b.id}
                    onClick={() => openBusinessProfile(b)}
                    className="group bg-white border border-[#E5E8EE] rounded-2xl shadow-[0_4px_20px_rgba(23,32,46,0.03)] hover:shadow-[0_12px_32px_rgba(23,32,46,0.07)] p-6 flex flex-col gap-4 cursor-pointer transition-all"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-xl overflow-hidden border border-[#E5E8EE] shrink-0 bg-[#ECEFF4]">
                        <SafeImage src={b.logoUrl} alt={b.businessName} fallbackTitle={b.businessName} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <h3 className="font-display text-base font-semibold truncate group-hover:text-[#1F4E79] transition-colors">
                            {b.businessName}
                          </h3>
                          <ShieldCheck className="w-4 h-4 text-[#1F4E79] shrink-0" />
                        </div>
                        <p className="text-xs text-[#647082] truncate">
                          {b.city}, {b.country}
                        </p>
                      </div>
                    </div>
                    <p className="text-sm text-[#647082] leading-relaxed line-clamp-3 flex-1">
                      {b.description}
                    </p>
                    <div className="pt-3 border-t border-[#E5E8EE] flex items-center justify-between text-xs">
                      <a
                        href={`https://wa.me/${b.businessWhatsapp.replace(/\D/g, '')}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        className="inline-flex items-center gap-1.5 font-medium text-[#1D6F52] hover:underline"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        WhatsApp
                        <ExternalLink className="w-3 h-3" />
                      </a>
                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setShareTarget({ kind: 'business', item: b });
                          }}
                          className="font-medium text-[#647082] hover:text-[#1F4E79] inline-flex items-center gap-1"
                        >
                          <Share2 className="w-3.5 h-3.5" />
                          Share
                        </button>
                        <span className="font-medium text-[#17202E] group-hover:text-[#1F4E79]">
                          View Profile
                        </span>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            </section>
          </>
        )}

        {route === 'competitions' && (
          <section className="max-w-7xl mx-auto px-4 sm:px-6 py-10 sm:py-12 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#E5E8EE] pb-4">
              <div>
                <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">All Verified Competitions</h1>
                <p className="text-sm text-[#647082] mt-1">
                  Browse active vehicle, watch, solar, and technology draws from approved South African businesses.
                </p>
              </div>
              <div className="flex items-center gap-1 p-1 bg-[#ECEFF4] rounded-xl overflow-x-auto no-scrollbar">
                {(['all', 'cars', 'watches', 'solar', 'tech', 'prizes', 'lifestyle'] as const).map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategoryFilter(cat)}
                    className={`px-3.5 py-1.5 text-xs font-medium rounded-lg capitalize whitespace-nowrap shrink-0 transition-colors ${
                      categoryFilter === cat ? 'bg-white text-[#17202E] shadow-xs' : 'text-[#647082] hover:text-[#17202E]'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-[#647082] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search prizes, cars, watches, or businesses..."
                  className="w-full min-h-[44px] pl-10 pr-4 py-2.5 bg-white border border-[#D5DAE3] rounded-xl text-sm text-[#17202E] placeholder:text-[#647082] focus:outline-none focus:border-[#1F4E79]"
                />
              </div>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                aria-label="Sort competitions"
                className="min-h-[44px] px-3.5 py-2.5 bg-white border border-[#D5DAE3] rounded-xl text-sm text-[#17202E] focus:outline-none focus:border-[#1F4E79] sm:w-48"
              >
                <option value="featured">Featured First</option>
                <option value="draw_soon">Ending Soonest</option>
                <option value="price_asc">Lowest Entry Price</option>
                <option value="popular">Most Popular</option>
              </select>
            </div>

            {filteredCompetitions.length === 0 ? (
              <div className="bg-white border border-[#E5E8EE] rounded-2xl p-10 text-center space-y-2">
                <p className="text-sm font-medium text-[#17202E]">No matching competitions found.</p>
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setCategoryFilter('all');
                  }}
                  className="text-xs font-medium text-[#1F4E79] hover:underline"
                >
                  Clear Filters
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredCompetitions.map((comp) => {
                  const isFav = favoriteIds.includes(comp.id);
                  return (
                    <article
                      key={comp.id}
                      onClick={() => openCompetition(comp)}
                      className="group bg-white border border-[#E5E8EE] rounded-2xl shadow-[0_4px_20px_rgba(23,32,46,0.03)] hover:shadow-[0_12px_32px_rgba(23,32,46,0.07)] overflow-hidden cursor-pointer hover:-translate-y-0.5 transition-all flex flex-col"
                    >
                      <div className="relative aspect-[4/3] bg-[#ECEFF4] overflow-hidden">
                        <SafeImage
                          src={comp.primaryImageUrl}
                          alt={comp.title}
                          fallbackTitle={comp.title}
                          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                        />
                        <div className="absolute top-2.5 right-2.5 flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleFavorite(comp.id);
                            }}
                            aria-label={isFav ? 'Remove from saved' : 'Save item'}
                            className={`w-9 h-9 rounded-xl backdrop-blur-sm border shadow-xs flex items-center justify-center transition-colors ${
                              isFav
                                ? 'bg-white text-[#B91C1C] border-white'
                                : 'bg-white/90 text-[#17202E] border-white/60 hover:bg-white'
                            }`}
                          >
                            <Heart className={`w-4 h-4 ${isFav ? 'fill-current' : ''}`} />
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setShareTarget({ kind: 'competition', item: comp });
                            }}
                            aria-label="Share"
                            className="w-9 h-9 rounded-xl bg-white/90 hover:bg-white backdrop-blur-sm border border-white/60 shadow-xs text-[#17202E] flex items-center justify-center transition-colors"
                          >
                            <Share2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                      <div className="p-5 space-y-2 flex-1 flex flex-col">
                        <p className="text-xs text-[#647082]">
                          {comp.category} · {comp.businessName}
                        </p>
                        <h2 className="font-display text-lg font-semibold leading-snug">{comp.title}</h2>
                        <div className="pt-3 mt-auto border-t border-[#E5E8EE] flex items-center justify-between text-xs tabular-nums">
                          <span className="font-mono font-semibold text-[#1F4E79]">
                            {formatZAR(comp.ticketPrice)} / number
                          </span>
                          <span className="text-[#647082]">Value {formatZAR(comp.prizeValue)}</span>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {route === 'saved' && (
          <section className="max-w-7xl mx-auto px-4 sm:px-6 py-10 sm:py-12 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#E5E8EE] pb-4">
              <div>
                <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">Saved Items</h1>
                <p className="text-sm text-[#647082] mt-1">
                  Your saved competitions and favorite prizes kept handy on this device.
                </p>
              </div>
              <span className="text-xs text-[#647082] tabular-nums">{savedCompetitions.length} saved</span>
            </div>
            {savedCompetitions.length === 0 ? (
              <div className="bg-white border border-[#E5E8EE] rounded-2xl p-12 text-center space-y-4">
                <Heart className="w-8 h-8 text-[#9AA3B2] mx-auto" strokeWidth={1.5} />
                <div className="space-y-1">
                  <p className="text-sm font-medium text-[#17202E]">No saved items yet</p>
                  <p className="text-xs text-[#647082]">
                    Tap the heart icon on any prize listing to save it here for quick access.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => navigate('competitions')}
                  className="min-h-[44px] px-5 py-2.5 bg-[#1F4E79] hover:bg-[#173B5C] text-white text-sm font-medium rounded-xl transition-colors"
                >
                  Browse Competitions
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {savedCompetitions.map((comp) => (
                  <article
                    key={comp.id}
                    onClick={() => openCompetition(comp)}
                    className="group bg-white border border-[#E5E8EE] rounded-2xl shadow-[0_4px_20px_rgba(23,32,46,0.03)] overflow-hidden cursor-pointer flex flex-col"
                  >
                    <div className="relative aspect-[4/3] bg-[#ECEFF4] overflow-hidden">
                      <SafeImage src={comp.primaryImageUrl} alt={comp.title} fallbackTitle={comp.title} />
                      <div className="absolute top-2.5 right-2.5 flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleFavorite(comp.id);
                          }}
                          aria-label="Remove from saved"
                          className="w-9 h-9 rounded-xl bg-white text-[#B91C1C] shadow-xs flex items-center justify-center"
                        >
                          <Heart className="w-4 h-4 fill-current" />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setShareTarget({ kind: 'competition', item: comp });
                          }}
                          aria-label="Share"
                          className="w-9 h-9 rounded-xl bg-white/95 text-[#17202E] shadow-xs flex items-center justify-center"
                        >
                          <Share2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                    <div className="p-5 flex flex-col flex-1 gap-2">
                      <p className="text-xs text-[#647082]">
                        {comp.category} · {comp.businessName}
                      </p>
                      <h2 className="font-display text-lg font-semibold leading-snug">{comp.title}</h2>
                      <div className="pt-3 mt-auto border-t border-[#E5E8EE] flex items-center justify-between text-xs tabular-nums">
                        <span className="font-mono font-semibold text-[#1F4E79]">
                          {formatZAR(comp.ticketPrice)} / entry
                        </span>
                        <span className="font-medium text-[#17202E] group-hover:text-[#1F4E79] inline-flex items-center gap-1">
                          Open Gallery
                          <ArrowRight className="w-3.5 h-3.5" />
                        </span>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        )}

        {route === 'businesses' && (
          <section className="max-w-7xl mx-auto px-4 sm:px-6 py-10 sm:py-12 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#E5E8EE] pb-4">
              <div>
                <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">Verified Businesses</h1>
                <p className="text-sm text-[#647082] mt-1">
                  Only public business contact information is displayed here. Owner IDs and registration documents stay private.
                </p>
              </div>
              <button
                type="button"
                onClick={() => navigate('register-business')}
                className="px-4 py-2 bg-[#1F4E79] hover:bg-[#173B5C] text-white text-sm font-medium rounded-xl whitespace-nowrap shrink-0 transition-colors"
              >
                Register Your Business
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {businesses.map((b) => (
                <article
                  key={b.id}
                  onClick={() => openBusinessProfile(b)}
                  className="group bg-white border border-[#E5E8EE] rounded-2xl shadow-[0_4px_20px_rgba(23,32,46,0.03)] hover:shadow-[0_12px_32px_rgba(23,32,46,0.07)] p-6 space-y-4 cursor-pointer transition-all flex flex-col"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-14 h-14 rounded-xl overflow-hidden border border-[#E5E8EE] shrink-0 bg-[#ECEFF4]">
                      <SafeImage src={b.logoUrl} alt={b.businessName} fallbackTitle={b.businessName} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <h2 className="font-display text-lg font-semibold flex items-center gap-1.5 group-hover:text-[#1F4E79] transition-colors">
                        <span className="truncate">{b.businessName}</span>
                        <ShieldCheck className="w-4 h-4 text-[#1F4E79] shrink-0" />
                      </h2>
                      <p className="text-xs text-[#647082]">
                        {b.city}, {b.country}
                      </p>
                    </div>
                  </div>
                  <p className="text-sm text-[#647082] leading-relaxed flex-1">{b.description}</p>
                  <div className="pt-3 border-t border-[#E5E8EE] flex items-center justify-between gap-2 text-xs">
                    <div className="text-[#647082] space-y-0.5 min-w-0">
                      <p className="font-mono truncate">{b.businessPhone}</p>
                      <p className="truncate">{b.businessEmail}</p>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setShareTarget({ kind: 'business', item: b });
                      }}
                      aria-label="Share"
                      className="min-w-[38px] min-h-[38px] rounded-xl border border-[#D5DAE3] bg-[#F5F6F8] hover:bg-[#ECEFF4] text-[#17202E] inline-flex items-center justify-center shrink-0"
                    >
                      <Share2 className="w-4 h-4" />
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}

        {route === 'media' && (
          <section className="max-w-7xl mx-auto px-4 sm:px-6 py-12 space-y-8">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#E5E8EE] pb-4">
              <div>
                <h1 className="font-display text-3xl font-bold tracking-tight">Media & Advertising Hub</h1>
                <p className="text-sm text-[#647082] mt-1">
                  Approved promotional videos, showroom photos, YouTube/TikTok embeds, and direct WhatsApp links.
                </p>
              </div>
              <button
                type="button"
                onClick={() => openDashboard('business')}
                className="px-4 py-2 bg-[#1F4E79] hover:bg-[#173B5C] text-white text-sm font-medium rounded-xl whitespace-nowrap shrink-0 transition-colors"
              >
                Upload Media or Add Link
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {mediaItems.map((m) => (
                <MediaEmbedCard
                  key={m.id}
                  title={m.title}
                  caption={m.caption}
                  provider={m.provider}
                  mediaKind={m.mediaKind}
                  url={m.url}
                  embedUrl={m.embedUrl}
                  isEmbeddable={m.isEmbeddable}
                />
              ))}
            </div>
          </section>
        )}

        {route === 'register-customer' && (
          <CustomerRegistration onComplete={() => openDashboard('customer')} />
        )}

        {route === 'register-business' && (
          <BusinessRegistration onComplete={() => openDashboard('business')} />
        )}

        {route === 'privacy' && <PrivacyView />}

        {route === 'dashboard' && (
          <div>
            {!user ? (
              <div className="max-w-lg mx-auto px-4 py-16 text-center space-y-4">
                <h1 className="font-display text-2xl font-bold">Sign in to access your dashboard</h1>
                <p className="text-sm text-[#647082]">
                  View your customer entries, manage your business media links, or open the Super Admin console.
                </p>
                <button
                  type="button"
                  onClick={signInWithGoogle}
                  className="px-6 py-3 bg-[#1F4E79] hover:bg-[#173B5C] text-white text-sm font-medium rounded-xl transition-colors"
                >
                  Continue with Google
                </button>
              </div>
            ) : (
              <>
                {/* Workspace Role Switcher Toolbar (below header per design rules) */}
                <div className="bg-white border-b border-[#E5E8EE]">
                  <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-4">
                    <div className="flex items-center gap-1 p-1 bg-[#EEF1F5] rounded-xl overflow-x-auto">
                      <button
                        type="button"
                        onClick={() => setDashMode('customer')}
                        className={`px-3.5 py-1.5 text-xs font-medium rounded-lg whitespace-nowrap transition-colors ${
                          dashMode === 'customer' ? 'bg-white text-[#17202E] shadow-xs' : 'text-[#647082] hover:text-[#17202E]'
                        }`}
                      >
                        Customer Dashboard
                      </button>
                      <button
                        type="button"
                        onClick={() => setDashMode('business')}
                        className={`px-3.5 py-1.5 text-xs font-medium rounded-lg whitespace-nowrap transition-colors ${
                          dashMode === 'business' ? 'bg-white text-[#17202E] shadow-xs' : 'text-[#647082] hover:text-[#17202E]'
                        }`}
                      >
                        Business Dashboard
                      </button>
                      {isAdmin && (
                        <button
                          type="button"
                          onClick={() => setDashMode('admin')}
                          className={`px-3.5 py-1.5 text-xs font-medium rounded-lg whitespace-nowrap transition-colors ${
                            dashMode === 'admin' ? 'bg-[#1F4E79] text-white' : 'text-[#647082] hover:text-[#17202E]'
                          }`}
                        >
                          Super Admin
                        </button>
                      )}
                    </div>

                    <div className="flex items-center gap-4 text-xs text-[#647082]">
                      <span className="truncate max-w-[200px]">{user.email}</span>
                      <button
                        type="button"
                        onClick={signOut}
                        className="inline-flex items-center gap-1 font-medium text-[#17202E] hover:text-[#B91C1C] whitespace-nowrap"
                      >
                        <LogOut className="w-3.5 h-3.5" />
                        Sign Out
                      </button>
                    </div>
                  </div>
                </div>

                {dashMode === 'customer' && (
                  <CustomerDashboard
                    onOpenRegistration={() => navigate('register-customer')}
                    favoriteIds={favoriteIds}
                    competitions={competitions}
                    onToggleFavorite={toggleFavorite}
                    onSelectCompetition={openCompetition}
                    onShareCompetition={(comp) => setShareTarget({ kind: 'competition', item: comp })}
                    onToast={showToast}
                  />
                )}
                {dashMode === 'business' && (
                  <BusinessDashboard
                    onOpenRegistration={() => navigate('register-business')}
                    onShareCompetition={(comp) => setShareTarget({ kind: 'competition', item: comp })}
                    onToast={showToast}
                  />
                )}
                {dashMode === 'admin' && isAdmin && (
                  <AdminDashboard onCatalogUpdated={loadPublicCatalog} />
                )}
              </>
            )}
          </div>
        )}
      </main>

      {/* CLEAN FOOTER */}
      <footer className="bg-white border-t border-[#E5E8EE] mt-16 pb-20 md:pb-0">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 text-xs text-[#647082]">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2">
              <AppLogo size="sm" tone="light" />
              <p className="font-display text-sm font-bold text-[#17202E]">EABAY LUCKY</p>
            </div>
            <p>Verified South African competitions and partner business marketplace.</p>
          </div>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <button type="button" onClick={() => navigate('register-customer')} className="hover:text-[#17202E]">
              Customer Registration
            </button>
            <button type="button" onClick={() => navigate('register-business')} className="hover:text-[#17202E]">
              Business Registration
            </button>
            <button type="button" onClick={() => navigate('media')} className="hover:text-[#17202E]">
              Media Hub
            </button>
            <button type="button" onClick={() => navigate('privacy')} className="hover:text-[#17202E]">
              POPIA Privacy Policy
            </button>
          </div>
          <p>© {new Date().getFullYear()} EABAY LUCKY</p>
        </div>
      </footer>

      {/* Mobile-first Bottom Tab Bar (thumb-zone, 44px+ targets) */}
      <nav
        className="md:hidden fixed bottom-0 left-0 right-0 z-30 bg-white/95 backdrop-blur-sm border-t border-[#E5E8EE] pb-safe"
        aria-label="Mobile navigation"
      >
        <div className="grid grid-cols-4 h-14">
          {[
            { id: 'home' as const, label: 'Home', icon: Home },
            { id: 'competitions' as const, label: 'Prizes', icon: Trophy },
            { id: 'saved' as const, label: 'Saved', icon: Heart },
            { id: 'dashboard' as const, label: 'Account', icon: UserIcon },
          ].map((item) => {
            const Icon = item.icon;
            const active = route === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigate(item.id)}
                className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors ${
                  active ? 'text-[#1F4E79]' : 'text-[#647082]'
                }`}
              >
                <Icon className={`w-5 h-5 ${item.id === 'saved' && active ? 'fill-current' : ''}`} strokeWidth={active ? 2.2 : 1.7} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {activeCompetition && (
        <CompetitionModal
          competition={activeCompetition}
          business={businesses.find((b) => b.id === activeCompetition.businessId)}
          media={mediaItems}
          isFavorite={favoriteIds.includes(activeCompetition.id)}
          onToggleFavorite={toggleFavorite}
          onShare={(comp) => setShareTarget({ kind: 'competition', item: comp })}
          onOpenBusiness={openBusinessProfile}
          onClose={closeCompetition}
          onRequireAuth={signInWithGoogle}
          onEntrySuccess={loadPublicCatalog}
        />
      )}

      {activeBusiness && (
        <BusinessProfileModal
          business={activeBusiness}
          competitions={competitions}
          onClose={closeBusinessProfile}
          onSelectCompetition={openCompetition}
          onShareBusiness={(biz) => setShareTarget({ kind: 'business', item: biz })}
        />
      )}

      <ShareSheet
        target={shareTarget}
        onClose={() => setShareTarget(null)}
        onToast={showToast}
      />

      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <LanguageProvider>
        <AuthProvider>
          <EabayLuckyApp />
        </AuthProvider>
      </LanguageProvider>
    </ErrorBoundary>
  );
}
