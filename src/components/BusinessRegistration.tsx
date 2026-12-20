import { useState } from 'react';
import { collection, doc, getDoc, serverTimestamp, writeBatch } from 'firebase/firestore';
import { CheckCircle2, FileCheck2, Loader2, Lock, Upload } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { encryptIdentityNumber } from '../lib/api';
import {
  db,
  formatFriendlyError,
  handleFirestoreError,
  OperationType,
  uploadFileWithProgress,
} from '../lib/firebase';
import { SafeImage } from './SafeImage';

interface BusinessRegistrationProps {
  onComplete: () => void;
}

export function BusinessRegistration({ onComplete }: BusinessRegistrationProps) {
  const { user, signInWithGoogle, refreshProfile } = useAuth();

  const [fullLegalName, setFullLegalName] = useState('');
  const [businessName, setBusinessName] = useState('');
  const [logoUrl, setLogoUrl] = useState('');
  const [description, setDescription] = useState('');
  const [businessPhone, setBusinessPhone] = useState('');
  const [businessWhatsapp, setBusinessWhatsapp] = useState('');
  const [businessEmail, setBusinessEmail] = useState('');
  const [city, setCity] = useState('');
  const [country, setCountry] = useState('South Africa');
  const [streetAndHouse, setStreetAndHouse] = useState('');
  const [businessAddress, setBusinessAddress] = useState('');
  const [idType, setIdType] = useState<'sa_id' | 'passport'>('sa_id');
  const [idNumber, setIdNumber] = useState('');
  const [regNumber, setRegNumber] = useState('');
  const [regDocName, setRegDocName] = useState('');
  const [regDocUrl, setRegDocUrl] = useState('');
  const [verificationDocName, setVerificationDocName] = useState('');
  const [verificationDocUrl, setVerificationDocUrl] = useState('');
  const [storageMode, setStorageMode] = useState<'firebase_storage' | 'external_link' | 'reference_only'>('reference_only');
  const [popiaConsent, setPopiaConsent] = useState(false);

  const [uploadingField, setUploadingField] = useState<string | null>(null);
  const [uploadNotice, setUploadNotice] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleUploadAsset = async (
    file: File | null,
    target: 'logo' | 'regDoc' | 'verifyDoc',
  ) => {
    if (!file || !user) return;
    setUploadNotice('');
    setUploadingField(target);
    try {
      const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 60);
      const isPrivate = target !== 'logo';
      const path = isPrivate
        ? `private/verification/${user.uid}/${target}_${Date.now()}_${safeName}`
        : `public/${user.uid}/logo_${Date.now()}_${safeName}`;
      const { promise } = uploadFileWithProgress(file, path, () => {}, 12000);
      const res = await promise;
      if (target === 'logo') {
        setLogoUrl(res.url);
      } else if (target === 'regDoc') {
        setRegDocName(file.name);
        setRegDocUrl(res.url);
        setStorageMode('firebase_storage');
      } else {
        setVerificationDocName(file.name);
        setVerificationDocUrl(res.url);
        setStorageMode('firebase_storage');
      }
      setUploadNotice(`${file.name} uploaded securely.`);
    } catch (err) {
      if (target === 'regDoc') setRegDocName(file.name);
      if (target === 'verifyDoc') setVerificationDocName(file.name);
      setUploadNotice(
        err instanceof Error
          ? `${err.message} Document filename has been recorded — you can also attach a private document link below.`
          : 'Storage upload unavailable right now. Document reference recorded so your application can still proceed.',
      );
    } finally {
      setUploadingField(null);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!user) {
      setError('Sign in with Google first to register your business.');
      return;
    }
    if (!popiaConsent) {
      setError('Accept the POPIA verification and compliance consent to submit.');
      return;
    }
    if (description.trim().length < 10) {
      setError('Write at least a brief description of your business (10+ characters).');
      return;
    }
    if (idNumber.trim().length < 5) {
      setError('A valid South African ID or passport number is required for business verification.');
      return;
    }

    setSaving(true);
    try {
      const enc = await encryptIdentityNumber(idNumber.trim(), idType);
      const batch = writeBatch(db);
      const userRef = doc(db, 'users', user.uid);
      const bizRef = doc(collection(db, 'businesses'));
      const vaultRef = doc(db, 'businesses', bizRef.id, 'private', 'verification');
      const notifRef = doc(collection(db, 'notifications'));

      const userSnap = await getDoc(userRef);
      if (!userSnap.exists()) {
        batch.set(userRef, {
          uid: user.uid,
          role: 'business_owner',
          displayName: fullLegalName.trim().slice(0, 120),
          email: user.email || businessEmail.trim(),
          photoUrl: logoUrl.trim().slice(0, 1000),
          phoneVerified: false,
          accountStatus: 'active',
          popiaConsentAt: serverTimestamp(),
          dataRetentionYears: 5,
          marketingOptIn: false,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      batch.set(bizRef, {
        ownerId: user.uid,
        businessName: businessName.trim().slice(0, 140),
        description: description.trim().slice(0, 1200),
        logoUrl: logoUrl.trim().slice(0, 1000),
        bannerUrl: '',
        businessPhone: businessPhone.trim().slice(0, 40),
        businessWhatsapp: businessWhatsapp.trim().slice(0, 40),
        businessEmail: businessEmail.trim().slice(0, 160),
        city: city.trim().slice(0, 100),
        country: country.trim().slice(0, 80),
        verificationStatus: 'pending',
        isFeatured: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      const resolvedMode =
        regDocUrl.startsWith('http') && storageMode !== 'firebase_storage'
          ? 'external_link'
          : storageMode;

      batch.set(vaultRef, {
        ownerId: user.uid,
        businessId: bizRef.id,
        fullLegalName: fullLegalName.trim().slice(0, 160),
        businessAddress: businessAddress.trim().slice(0, 400),
        streetAndHouse: streetAndHouse.trim().slice(0, 200),
        country: country.trim().slice(0, 80),
        idType: enc.idType,
        encryptedIdNumber: enc.encryptedIdNumber,
        idIv: enc.idIv,
        idAuthTag: enc.idAuthTag,
        idMaskedPreview: enc.idMaskedPreview,
        regNumber: regNumber.trim().slice(0, 80),
        regDocName: regDocName.trim().slice(0, 200),
        regDocUrl: regDocUrl.trim().slice(0, 1000),
        verificationDocName: verificationDocName.trim().slice(0, 200),
        verificationDocUrl: verificationDocUrl.trim().slice(0, 1000),
        storageMode: resolvedMode,
        reviewNotes: '',
        popiaConsent: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      batch.set(notifRef, {
        recipientId: user.uid,
        title: 'Business Verification Submitted',
        message: `${businessName.trim()} has been submitted for administrator verification. Competitions can be published once approved.`,
        kind: 'approval',
        isRead: false,
        createdAt: serverTimestamp(),
      });

      await batch.commit().catch((err) => handleFirestoreError(err, OperationType.WRITE, 'businesses'));
      await refreshProfile();
      setIdNumber('');
      setSubmitted(true);
    } catch (err) {
      setError(formatFriendlyError(err));
    } finally {
      setSaving(false);
    }
  };

  if (submitted) {
    return (
      <div className="max-w-2xl mx-auto px-4 sm:px-6 py-16">
        <div className="bg-white border border-[#E5E8EE] rounded-lg p-8 text-center space-y-4">
          <CheckCircle2 className="w-10 h-10 text-[#1F4E79] mx-auto" />
          <h2 className="font-display text-2xl font-bold text-[#17202E]">
            Business Application Received
          </h2>
          <p className="text-sm text-[#647082] leading-relaxed">
            Your business profile is now awaiting identity verification and Super Admin approval. Once approved, you can publish competitions and feature advertisements on the homepage. Meanwhile, you can already prepare media using Direct Upload or external links in your dashboard.
          </p>
          <button
            type="button"
            onClick={onComplete}
            className="px-6 py-2.5 bg-[#1F4E79] hover:bg-[#173B5C] text-white text-sm font-medium rounded-md transition-colors"
          >
            Open Business Dashboard
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12 space-y-8">
      <div className="space-y-2 border-b border-[#E5E8EE] pb-6">
        <p className="text-xs font-medium text-[#1F4E79]">Business Verification Portal</p>
        <h1 className="font-display text-3xl font-bold tracking-tight text-[#17202E]">
          Register a Verified Business
        </h1>
        <p className="text-sm text-[#647082] max-w-2xl leading-relaxed">
          All business owners must complete identity verification and receive Super Admin approval before publishing prize competitions. Personal ID numbers and verification documents are strictly sealed from public view.
        </p>
      </div>

      {!user ? (
        <div className="bg-white border border-[#E5E8EE] rounded-lg p-8 text-center space-y-4">
          <Lock className="w-8 h-8 mx-auto text-[#1F4E79]" strokeWidth={1.6} />
          <h2 className="font-display text-xl font-semibold">Sign in to begin verification</h2>
          <p className="text-sm text-[#647082] max-w-md mx-auto">
            Your private business dashboard and encrypted verification vault require a verified account.
          </p>
          <button
            type="button"
            onClick={signInWithGoogle}
            className="px-6 py-3 bg-[#1F4E79] hover:bg-[#173B5C] text-white text-sm font-medium rounded-md transition-colors"
          >
            Continue with Google
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="bg-white border border-[#E5E8EE] rounded-lg p-6 sm:p-8 space-y-7">
          {/* Logo & Brand */}
          <div className="flex flex-col sm:flex-row gap-5 items-start sm:items-center pb-6 border-b border-[#E5E8EE]">
            <div className="w-20 h-20 rounded-lg overflow-hidden border border-[#E5E8EE] shrink-0 bg-[#ECEFF4]">
              <SafeImage src={logoUrl} alt="Business logo preview" fallbackTitle="Logo" />
            </div>
            <div className="flex-1 w-full space-y-2">
              <label className="block text-xs font-medium text-[#17202E]">Business Logo</label>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="url"
                  value={logoUrl}
                  onChange={(e) => setLogoUrl(e.target.value)}
                  placeholder="Paste hosted logo URL (https://...)"
                  className="flex-1 px-3 py-2 bg-[#F5F6F8] border border-[#D5DAE3] rounded-md text-sm"
                />
                <label className="cursor-pointer px-4 py-2 bg-[#17202E] text-white text-xs font-medium rounded-md hover:bg-[#253247] inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0">
                  <input
                    type="file"
                    accept="image/*"
                    className="sr-only"
                    onChange={(e) => handleUploadAsset(e.target.files?.[0] || null, 'logo')}
                  />
                  {uploadingField === 'logo' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
                  Upload Logo
                </label>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#17202E] mb-1">Owner Full Legal Name</label>
              <input
                type="text"
                required
                value={fullLegalName}
                onChange={(e) => setFullLegalName(e.target.value)}
                placeholder="Authorized director or owner"
                className="w-full px-3 py-2.5 bg-[#F5F6F8] border border-[#D5DAE3] rounded-md text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#17202E] mb-1">Business Name</label>
              <input
                type="text"
                required
                value={businessName}
                onChange={(e) => setBusinessName(e.target.value)}
                placeholder="Registered trading name"
                className="w-full px-3 py-2.5 bg-[#F5F6F8] border border-[#D5DAE3] rounded-md text-sm"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-[#17202E] mb-1">Business Description</label>
              <textarea
                rows={3}
                required
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe your products, vehicles, prizes, and verification credentials..."
                className="w-full px-3 py-2.5 bg-[#F5F6F8] border border-[#D5DAE3] rounded-md text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#17202E] mb-1">Business Phone</label>
              <input
                type="tel"
                required
                value={businessPhone}
                onChange={(e) => setBusinessPhone(e.target.value)}
                placeholder="+27 11 555 0100"
                className="w-full px-3 py-2.5 bg-[#F5F6F8] border border-[#D5DAE3] rounded-md text-sm font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#17202E] mb-1">Business WhatsApp</label>
              <input
                type="tel"
                required
                value={businessWhatsapp}
                onChange={(e) => setBusinessWhatsapp(e.target.value)}
                placeholder="+27 82 555 0100"
                className="w-full px-3 py-2.5 bg-[#F5F6F8] border border-[#D5DAE3] rounded-md text-sm font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#17202E] mb-1">Business Email Address</label>
              <input
                type="email"
                required
                value={businessEmail}
                onChange={(e) => setBusinessEmail(e.target.value)}
                placeholder="verifications@yourbusiness.co.za"
                className="w-full px-3 py-2.5 bg-[#F5F6F8] border border-[#D5DAE3] rounded-md text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#17202E] mb-1">City</label>
              <input
                type="text"
                required
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="Johannesburg / Cape Town / Durban"
                className="w-full px-3 py-2.5 bg-[#F5F6F8] border border-[#D5DAE3] rounded-md text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#17202E] mb-1">Street and House Number</label>
              <input
                type="text"
                required
                value={streetAndHouse}
                onChange={(e) => setStreetAndHouse(e.target.value)}
                placeholder="e.g. 120 Grayston Drive, Unit 3"
                className="w-full px-3 py-2.5 bg-[#F5F6F8] border border-[#D5DAE3] rounded-md text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#17202E] mb-1">Country</label>
              <input
                type="text"
                required
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                className="w-full px-3 py-2.5 bg-[#F5F6F8] border border-[#D5DAE3] rounded-md text-sm"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-[#17202E] mb-1">Full Business Physical Address</label>
              <input
                type="text"
                required
                value={businessAddress}
                onChange={(e) => setBusinessAddress(e.target.value)}
                placeholder="Building, Suburb, City, Province, Postal Code"
                className="w-full px-3 py-2.5 bg-[#F5F6F8] border border-[#D5DAE3] rounded-md text-sm"
              />
            </div>
          </div>

          {/* Confidential Verification Vault */}
          <div className="p-5 bg-[#F5F6F8] border border-[#E5E8EE] rounded-md space-y-4">
            <div className="flex items-start gap-2.5">
              <Lock className="w-4 h-4 text-[#1F4E79] mt-0.5 shrink-0" />
              <div>
                <h3 className="text-sm font-semibold text-[#17202E]">
                  Confidential Identity & Registration Vault
                </h3>
                <p className="text-xs text-[#647082] mt-0.5 leading-relaxed">
                  Strictly restricted to authorized EABAY LUCKY verification personnel. ID/Passport numbers are encrypted via AES-256-GCM before storage.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#17202E] mb-1">ID Type</label>
                <select
                  value={idType}
                  onChange={(e) => setIdType(e.target.value as 'sa_id' | 'passport')}
                  className="w-full px-3 py-2 bg-white border border-[#D5DAE3] rounded-md text-sm"
                >
                  <option value="sa_id">SA ID (13 digits)</option>
                  <option value="passport">Passport</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#17202E] mb-1">ID / Passport Number</label>
                <input
                  type="password"
                  required
                  autoComplete="off"
                  value={idNumber}
                  onChange={(e) => setIdNumber(e.target.value)}
                  placeholder="Encrypted server-side"
                  className="w-full px-3 py-2 bg-white border border-[#D5DAE3] rounded-md text-sm font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#17202E] mb-1">CIPC / Reg Number</label>
                <input
                  type="text"
                  value={regNumber}
                  onChange={(e) => setRegNumber(e.target.value)}
                  placeholder="e.g. 2024/123456/07"
                  className="w-full px-3 py-2 bg-white border border-[#D5DAE3] rounded-md text-sm font-mono"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              <div className="space-y-2">
                <label className="block text-xs font-medium text-[#17202E]">Business Registration Document</label>
                <label className="cursor-pointer flex items-center justify-center gap-2 px-3 py-2.5 bg-white border border-[#D5DAE3] rounded-md text-xs font-medium hover:bg-[#EEF1F5]">
                  <input
                    type="file"
                    accept="image/*,application/pdf"
                    className="sr-only"
                    onChange={(e) => handleUploadAsset(e.target.files?.[0] || null, 'regDoc')}
                  />
                  {uploadingField === 'regDoc' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <FileCheck2 className="w-3.5 h-3.5 text-[#1F4E79]" />}
                  <span className="truncate">{regDocName || 'Upload PDF/Image (private)'}</span>
                </label>
                <input
                  type="url"
                  value={regDocUrl}
                  onChange={(e) => setRegDocUrl(e.target.value)}
                  placeholder="Or secure document reference URL"
                  className="w-full px-3 py-2 bg-white border border-[#D5DAE3] rounded-md text-xs"
                />
              </div>

              <div className="space-y-2">
                <label className="block text-xs font-medium text-[#17202E]">ID / Proof of Address Document</label>
                <label className="cursor-pointer flex items-center justify-center gap-2 px-3 py-2.5 bg-white border border-[#D5DAE3] rounded-md text-xs font-medium hover:bg-[#EEF1F5]">
                  <input
                    type="file"
                    accept="image/*,application/pdf"
                    className="sr-only"
                    onChange={(e) => handleUploadAsset(e.target.files?.[0] || null, 'verifyDoc')}
                  />
                  {uploadingField === 'verifyDoc' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <FileCheck2 className="w-3.5 h-3.5 text-[#1F4E79]" />}
                  <span className="truncate">{verificationDocName || 'Upload PDF/Image (private)'}</span>
                </label>
                <input
                  type="url"
                  value={verificationDocUrl}
                  onChange={(e) => setVerificationDocUrl(e.target.value)}
                  placeholder="Or secure document reference URL"
                  className="w-full px-3 py-2 bg-white border border-[#D5DAE3] rounded-md text-xs"
                />
              </div>
            </div>

            {uploadNotice && <p className="text-xs text-[#647082]">{uploadNotice}</p>}
          </div>

          <label className="flex items-start gap-2.5 text-xs text-[#17202E] leading-relaxed cursor-pointer">
            <input
              type="checkbox"
              checked={popiaConsent}
              onChange={(e) => setPopiaConsent(e.target.checked)}
              className="mt-0.5 accent-[#1F4E79]"
            />
            <span>
              I confirm these registration details are accurate and consent to POPIA-compliant verification review before my business is permitted to publish competitions on EABAY LUCKY.
            </span>
          </label>

          {error && <p className="text-xs text-[#B91C1C] bg-[#FEF2F2] border border-[#FECACA] p-3 rounded-md">{error}</p>}

          <button
            type="submit"
            disabled={saving}
            className="w-full py-3 bg-[#1F4E79] hover:bg-[#173B5C] text-white text-sm font-medium rounded-md disabled:opacity-50 transition-colors inline-flex items-center justify-center gap-2"
          >
            {saving && <Loader2 className="w-4 h-4 animate-spin" />}
            Submit Business for Verification
          </button>
        </form>
      )}
    </div>
  );
}
