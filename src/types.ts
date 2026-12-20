export type UserRole = 'customer' | 'business_owner' | 'admin';
export type AccountStatus = 'active' | 'suspended';
export type VerificationStatus = 'unverified' | 'pending' | 'verified' | 'rejected';
export type BusinessVerificationStatus = 'pending' | 'approved' | 'rejected' | 'suspended';
export type CompetitionCategory = 'cars' | 'watches' | 'solar' | 'tech' | 'prizes' | 'lifestyle';
export type CompetitionStatus = 'draft' | 'pending_approval' | 'approved' | 'featured' | 'closed' | 'rejected';
export type MediaSourceType = 'direct_upload' | 'external_link';
export type MediaKind = 'image' | 'video' | 'logo' | 'profile';
export type MediaProvider =
  | 'firebase_storage'
  | 'youtube'
  | 'tiktok'
  | 'whatsapp'
  | 'vimeo'
  | 'direct_image'
  | 'direct_video'
  | 'external_other';
export type ApprovalStatus = 'pending' | 'approved' | 'rejected';
export type EntryStatus = 'reserved' | 'confirmed' | 'cancelled';

export interface UserProfile {
  uid: string;
  role: UserRole;
  displayName: string;
  email: string;
  photoUrl?: string;
  phoneVerified: boolean;
  accountStatus: AccountStatus;
  popiaConsentAt?: unknown;
  dataRetentionYears?: number;
  marketingOptIn?: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface UserIdentityPrivate {
  ownerId: string;
  fullLegalName: string;
  phone: string;
  whatsapp: string;
  streetNameAndNumber: string;
  houseNumber: string;
  fullAddress: string;
  idType: 'sa_id' | 'passport' | 'none';
  encryptedIdNumber?: string;
  idIv?: string;
  idAuthTag?: string;
  idMaskedPreview?: string;
  verificationStatus: VerificationStatus;
  phoneVerified: boolean;
  phoneVerifiedAt?: string;
  popiaConsent: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface BusinessPublic {
  id: string;
  ownerId: string;
  businessName: string;
  description: string;
  logoUrl?: string;
  bannerUrl?: string;
  businessPhone: string;
  businessWhatsapp: string;
  businessEmail: string;
  city: string;
  country: string;
  verificationStatus: BusinessVerificationStatus;
  isFeatured: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface BusinessVerificationPrivate {
  ownerId: string;
  businessId: string;
  fullLegalName: string;
  businessAddress: string;
  streetAndHouse: string;
  country: string;
  idType: 'sa_id' | 'passport';
  encryptedIdNumber: string;
  idIv: string;
  idAuthTag: string;
  idMaskedPreview: string;
  regNumber?: string;
  regDocName?: string;
  regDocUrl?: string;
  verificationDocName?: string;
  verificationDocUrl?: string;
  storageMode?: 'firebase_storage' | 'external_link' | 'reference_only';
  reviewNotes?: string;
  popiaConsent: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Competition {
  id: string;
  ownerId: string;
  businessId: string;
  businessName: string;
  title: string;
  description: string;
  category: CompetitionCategory;
  prizeValue: number;
  ticketPrice: number;
  totalNumbers: number;
  soldCount: number;
  drawDate: string;
  primaryImageUrl?: string;
  specs?: string;
  status: CompetitionStatus;
  isFeatured: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface MediaItem {
  id: string;
  ownerId: string;
  businessId: string;
  competitionId?: string;
  title: string;
  caption?: string;
  sourceType: MediaSourceType;
  mediaKind: MediaKind;
  provider: MediaProvider;
  url: string;
  embedUrl?: string;
  storagePath?: string;
  isEmbeddable: boolean;
  isFeaturedAd: boolean;
  status: ApprovalStatus;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Entry {
  id: string;
  competitionId: string;
  competitionTitle: string;
  businessId: string;
  businessOwnerId: string;
  customerId: string;
  customerName: string;
  customerPhone: string;
  selectedNumbers: number[];
  totalAmount: number;
  status: EntryStatus;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface NotificationItem {
  id: string;
  recipientId: string;
  title: string;
  message: string;
  kind: 'info' | 'approval' | 'security' | 'entry';
  isRead: boolean;
  createdAt?: unknown;
}

export interface PlatformAd {
  id: string;
  ownerId: string;
  businessId: string;
  businessName: string;
  title: string;
  subtitle: string;
  mediaUrl: string;
  embedUrl?: string;
  provider: MediaProvider;
  sourceType: MediaSourceType;
  ctaLabel?: string;
  targetCompetitionId?: string;
  placement: 'hero' | 'video_showcase' | 'banner';
  status: ApprovalStatus;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface InspectedMediaResult {
  valid: boolean;
  provider: MediaProvider;
  mediaKind: 'image' | 'video';
  url: string;
  embedUrl: string;
  isEmbeddable: boolean;
  thumbnailUrl?: string;
  note: string;
  reachable?: boolean | null;
  error?: string;
}

export type AppRoute =
  | 'home'
  | 'competitions'
  | 'businesses'
  | 'media'
  | 'saved'
  | 'how-it-works'
  | 'register-customer'
  | 'register-business'
  | 'privacy'
  | 'dashboard';

export const ADMIN_EMAIL = 'eabayesa@gmail.com';
