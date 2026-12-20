import { useEffect, useState } from 'react';
import { doc, getDoc, serverTimestamp, writeBatch } from 'firebase/firestore';
import { CheckCircle2, Loader2, Lock, Upload } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { encryptIdentityNumber } from '../lib/api';
import {
  db,
  formatFriendlyError,
  handleFirestoreError,
  OperationType,
  uploadFileWithProgress,
} from '../lib/firebase';
import type { UserIdentityPrivate } from '../types';
import { OtpVerifier } from './OtpVerifier';
import { SafeImage } from './SafeImage';

interface CustomerRegistrationProps {
  onComplete: () => void;
}

export function CustomerRegistration({ onComplete }: CustomerRegistrationProps) {
  const { user, profile, signInWithGoogle, refreshProfile } = useAuth();
  const [loadingExisting, setLoadingExisting] = useState(false);

  const [fullLegalName, setFullLegalName] = useState('');
  const [phone, setPhone] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [streetNameAndNumber, setStreetNameAndNumber] = useState('');
  const [houseNumber, setHouseNumber] = useState('');
  const [fullAddress, setFullAddress] = useState('');
  const [photoUrl, setPhotoUrl] = useState('');
  const [idType, setIdType] = useState<'none' | 'sa_id' | 'passport'>('none');
  const [idNumber, setIdNumber] = useState('');
  const [existingIdMeta, setExistingIdMeta] = useState<{
    encryptedIdNumber?: string;
    idIv?: string;
    idAuthTag?: string;
    idMaskedPreview?: string;
  }>({});
  const [phoneVerified, setPhoneVerified] = useState(false);
  const [phoneVerifiedAt, setPhoneVerifiedAt] = useState('');
  const [popiaConsent, setPopiaConsent] = useState(false);
  const [marketingOptIn, setMarketingOptIn] = useState(false);
  const [dataRetentionYears, setDataRetentionYears] = useState(5);

  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [photoUploadMsg, setPhotoUploadMsg] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    if (!user) return;
    setFullLegalName((v) => v || profile?.displayName || user.displayName || '');
    setPhotoUrl((v) => v || profile?.photoUrl || user.photoURL || '');
    setLoadingExisting(true);
    getDoc(doc(db, 'users', user.uid, 'private', 'identity'))
      .then((snap) => {
        if (snap.exists()) {
          const data = snap.data() as UserIdentityPrivate;
          setFullLegalName(data.fullLegalName || '');
          setPhone(data.phone || '');
          setWhatsapp(data.whatsapp || '');
          setStreetNameAndNumber(data.streetNameAndNumber || '');
          setHouseNumber(data.houseNumber || '');
          setFullAddress(data.fullAddress || '');
          setIdType(data.idType || 'none');
          setPhoneVerified(Boolean(data.phoneVerified));
          setPhoneVerifiedAt(data.phoneVerifiedAt || '');
          setPopiaConsent(Boolean(data.popiaConsent));
          setExistingIdMeta({
            encryptedIdNumber: data.encryptedIdNumber,
            idIv: data.idIv,
            idAuthTag: data.idAuthTag,
            idMaskedPreview: data.idMaskedPreview,
          });
        }
      })
      .catch(() => {})
      .finally(() => setLoadingExisting(false));
  }, [user, profile]);

  const handlePhotoUpload = async (file: File | null) => {
    if (!file || !user) return;
    setPhotoUploadMsg('');
    setError('');
    if (!file.type.startsWith('image/')) {
      setPhotoUploadMsg('Select an image file (JPG, PNG, WebP).');
      return;
    }
    setUploadingPhoto(true);
    try {
      const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 50);
      const { promise } = uploadFileWithProgress(
        file,
        `public/${user.uid}/avatar_${Date.now()}_${safeName}`,
        () => {},
        12000,
      );
      const res = await promise;
      setPhotoUrl(res.url);
      setPhotoUploadMsg('Profile photo uploaded.');
    } catch (err) {
      setPhotoUploadMsg(
        err instanceof Error
          ? `${err.message} You can also paste an image link in the field below.`
          : 'Storage upload unavailable. Paste an image link below instead.',
      );
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    if (!user) {
      setError('Sign in with Google first to create your protected EABAY LUCKY account.');
      return;
    }
    if (!popiaConsent) {
      setError('Please accept the POPIA privacy and data-protection consent to continue.');
      return;
    }
    if (fullLegalName.trim().length < 2) {
      setError('Enter your full legal name.');
      return;
    }
    if (phone.trim().length < 6 || whatsapp.trim().length < 6) {
      setError('Provide both your phone number and WhatsApp number.');
      return;
    }
    if (!streetNameAndNumber.trim() || !houseNumber.trim() || !fullAddress.trim()) {
      setError('Complete your street name/number, house number, and full residential address.');
      return;
    }
    const trimmedPhoto = photoUrl.trim();
    if (
      trimmedPhoto !== '' &&
      !/^https?:\/\//i.test(trimmedPhoto) &&
      !trimmedPhoto.startsWith('/src/assets/')
    ) {
      setError('Profile photo URL must start with https:// or http:// (or be left blank).');
      return;
    }

    setSaving(true);
    try {
      let idFields = {
        encryptedIdNumber: existingIdMeta.encryptedIdNumber || '',
        idIv: existingIdMeta.idIv || '',
        idAuthTag: existingIdMeta.idAuthTag || '',
        idMaskedPreview: existingIdMeta.idMaskedPreview || '',
      };

      if (idType !== 'none' && idNumber.trim()) {
        const enc = await encryptIdentityNumber(idNumber.trim(), idType);
        idFields = {
          encryptedIdNumber: enc.encryptedIdNumber,
          idIv: enc.idIv,
          idAuthTag: enc.idAuthTag,
          idMaskedPreview: enc.idMaskedPreview,
        };
      }

      const batch = writeBatch(db);
      const userRef = doc(db, 'users', user.uid);
      const idRef = doc(db, 'users', user.uid, 'private', 'identity');
      const existingUserSnap = await getDoc(userRef);

      if (existingUserSnap.exists()) {
        batch.update(userRef, {
          displayName: fullLegalName.trim().slice(0, 120),
          photoUrl: photoUrl.trim().slice(0, 1000),
          phoneVerified,
          popiaConsentAt: serverTimestamp(),
          dataRetentionYears,
          marketingOptIn,
          updatedAt: serverTimestamp(),
        });
      } else {
        batch.set(userRef, {
          uid: user.uid,
          role: 'customer',
          displayName: fullLegalName.trim().slice(0, 120),
          email: user.email || '',
          photoUrl: photoUrl.trim().slice(0, 1000),
          phoneVerified,
          accountStatus: 'active',
          popiaConsentAt: serverTimestamp(),
          dataRetentionYears,
          marketingOptIn,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      const existingIdSnap = await getDoc(idRef);
      const verificationStatus = idFields.encryptedIdNumber ? 'pending' : 'unverified';
      if (existingIdSnap.exists()) {
        batch.update(idRef, {
          fullLegalName: fullLegalName.trim().slice(0, 160),
          phone: phone.trim().slice(0, 40),
          whatsapp: whatsapp.trim().slice(0, 40),
          streetNameAndNumber: streetNameAndNumber.trim().slice(0, 200),
          houseNumber: houseNumber.trim().slice(0, 40),
          fullAddress: fullAddress.trim().slice(0, 400),
          idType,
          ...idFields,
          verificationStatus,
          phoneVerified,
          phoneVerifiedAt,
          popiaConsent: true,
          updatedAt: serverTimestamp(),
        });
      } else {
        batch.set(idRef, {
          ownerId: user.uid,
          fullLegalName: fullLegalName.trim().slice(0, 160),
          phone: phone.trim().slice(0, 40),
          whatsapp: whatsapp.trim().slice(0, 40),
          streetNameAndNumber: streetNameAndNumber.trim().slice(0, 200),
          houseNumber: houseNumber.trim().slice(0, 40),
          fullAddress: fullAddress.trim().slice(0, 400),
          idType,
          ...idFields,
          verificationStatus,
          phoneVerified,
          phoneVerifiedAt,
          popiaConsent: true,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      await batch.commit().catch((err) => handleFirestoreError(err, OperationType.WRITE, `users/${user.uid}`));
      await refreshProfile();
      setIdNumber('');
      setExistingIdMeta(idFields);
      setSuccess('Your customer profile and encrypted personal details have been saved securely.');
      window.setTimeout(onComplete, 700);
    } catch (err) {
      setError(formatFriendlyError(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 space-y-8">
      <div className="space-y-2 border-b border-[#E5E8EE] pb-6">
        <p className="text-xs font-medium text-[#1F4E79]">POPIA-Protected Customer Account</p>
        <h1 className="font-display text-3xl font-bold tracking-tight text-[#17202E]">
          Customer Registration
        </h1>
        <p className="text-sm text-[#647082] max-w-2xl leading-relaxed">
          Complete your verified customer profile to enter competitions, reserve lucky numbers, and track your draws. Residential addresses and ID numbers are isolated and encrypted on our server.
        </p>
      </div>

      {!user ? (
        <div className="bg-white border border-[#E5E8EE] rounded-lg p-8 text-center space-y-4">
          <Lock className="w-8 h-8 mx-auto text-[#1F4E79]" strokeWidth={1.6} />
          <h2 className="font-display text-xl font-semibold">Authenticate first to protect your details</h2>
          <p className="text-sm text-[#647082] max-w-md mx-auto">
            Sign in with your verified Google account so your personal records are locked strictly to your identity in Firebase.
          </p>
          <button
            type="button"
            onClick={signInWithGoogle}
            className="px-6 py-3 bg-[#1F4E79] hover:bg-[#173B5C] text-white text-sm font-medium rounded-md transition-colors"
          >
            Continue with Google
          </button>
        </div>
      ) : loadingExisting ? (
        <div className="bg-white border border-[#E5E8EE] rounded-lg p-12 flex items-center justify-center gap-2 text-sm text-[#647082]">
          <Loader2 className="w-4 h-4 animate-spin" /> Loading your profile...
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="bg-white border border-[#E5E8EE] rounded-lg p-6 sm:p-8 space-y-6">
          {/* Profile photo */}
          <div className="flex flex-col sm:flex-row gap-5 items-start sm:items-center pb-6 border-b border-[#E5E8EE]">
            <div className="w-20 h-20 rounded-full overflow-hidden border border-[#E5E8EE] shrink-0 bg-[#ECEFF4]">
              <SafeImage src={photoUrl} alt="Profile preview" fallbackTitle="Photo" />
            </div>
            <div className="flex-1 w-full space-y-2">
              <label className="block text-xs font-medium text-[#17202E]">Profile Photograph</label>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="url"
                  value={photoUrl}
                  onChange={(e) => setPhotoUrl(e.target.value)}
                  placeholder="Paste hosted photo URL (https://...)"
                  className="flex-1 px-3 py-2 bg-[#F5F6F8] border border-[#D5DAE3] rounded-md text-sm"
                />
                <label className="cursor-pointer px-4 py-2 bg-[#17202E] text-white text-xs font-medium rounded-md hover:bg-[#253247] inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0">
                  <input
                    type="file"
                    accept="image/*"
                    className="sr-only"
                    onChange={(e) => handlePhotoUpload(e.target.files?.[0] || null)}
                  />
                  {uploadingPhoto ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
                  Upload File
                </label>
              </div>
              {photoUploadMsg && <p className="text-xs text-[#647082]">{photoUploadMsg}</p>}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-[#17202E] mb-1">Full Legal Name</label>
              <input
                type="text"
                required
                value={fullLegalName}
                onChange={(e) => setFullLegalName(e.target.value)}
                placeholder="As shown on your ID or passport"
                className="w-full px-3 py-2.5 bg-[#F5F6F8] border border-[#D5DAE3] rounded-md text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#17202E] mb-1">Phone Number</label>
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => {
                  setPhone(e.target.value);
                  setPhoneVerified(false);
                }}
                placeholder="e.g. 082 555 1234"
                className="w-full px-3 py-2.5 bg-[#F5F6F8] border border-[#D5DAE3] rounded-md text-sm font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#17202E] mb-1">WhatsApp Number</label>
              <input
                type="tel"
                required
                value={whatsapp}
                onChange={(e) => setWhatsapp(e.target.value)}
                placeholder="e.g. 082 555 1234"
                className="w-full px-3 py-2.5 bg-[#F5F6F8] border border-[#D5DAE3] rounded-md text-sm font-mono"
              />
            </div>

            <div className="sm:col-span-2">
              <OtpVerifier
                phone={phone}
                verified={phoneVerified}
                onVerified={(normalized, verifiedAt) => {
                  setPhone(normalized);
                  setPhoneVerified(true);
                  setPhoneVerifiedAt(verifiedAt);
                }}
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#17202E] mb-1">Street Name and Number</label>
              <input
                type="text"
                required
                value={streetNameAndNumber}
                onChange={(e) => setStreetNameAndNumber(e.target.value)}
                placeholder="e.g. 42 Rivonia Road"
                className="w-full px-3 py-2.5 bg-[#F5F6F8] border border-[#D5DAE3] rounded-md text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#17202E] mb-1">House / Unit Number</label>
              <input
                type="text"
                required
                value={houseNumber}
                onChange={(e) => setHouseNumber(e.target.value)}
                placeholder="e.g. Unit 14B"
                className="w-full px-3 py-2.5 bg-[#F5F6F8] border border-[#D5DAE3] rounded-md text-sm"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-[#17202E] mb-1">Full Residential Address</label>
              <textarea
                rows={2}
                required
                value={fullAddress}
                onChange={(e) => setFullAddress(e.target.value)}
                placeholder="Suburb, City, Province, Postal Code"
                className="w-full px-3 py-2.5 bg-[#F5F6F8] border border-[#D5DAE3] rounded-md text-sm"
              />
            </div>
          </div>

          {/* Encrypted ID/Passport */}
          <div className="p-5 bg-[#F5F6F8] border border-[#E5E8EE] rounded-md space-y-4">
            <div className="flex items-start gap-2.5">
              <Lock className="w-4 h-4 text-[#1F4E79] mt-0.5 shrink-0" />
              <div>
                <h3 className="text-sm font-semibold text-[#17202E]">
                  Identity Verification (Optional unless legally required)
                </h3>
                <p className="text-xs text-[#647082] mt-0.5 leading-relaxed">
                  Encrypted on the server with AES-256-GCM before storage. Never displayed publicly or shared with businesses.
                </p>
              </div>
            </div>

            {existingIdMeta.idMaskedPreview && (
              <p className="text-xs text-[#1F4E79] font-mono">
                Stored securely on file: {existingIdMeta.idMaskedPreview}
              </p>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#17202E] mb-1">Document Type</label>
                <select
                  value={idType}
                  onChange={(e) => setIdType(e.target.value as 'none' | 'sa_id' | 'passport')}
                  className="w-full px-3 py-2 bg-white border border-[#D5DAE3] rounded-md text-sm"
                >
                  <option value="none">Provide later if required</option>
                  <option value="sa_id">South African ID Number (13 digits)</option>
                  <option value="passport">Passport Number</option>
                </select>
              </div>
              {idType !== 'none' && (
                <div>
                  <label className="block text-xs font-medium text-[#17202E] mb-1">
                    {idType === 'sa_id' ? 'SA ID Number' : 'Passport Number'}
                  </label>
                  <input
                    type="password"
                    autoComplete="off"
                    value={idNumber}
                    onChange={(e) => setIdNumber(e.target.value)}
                    placeholder={existingIdMeta.idMaskedPreview ? 'Enter new number to replace' : 'Encrypted before saving'}
                    className="w-full px-3 py-2 bg-white border border-[#D5DAE3] rounded-md text-sm font-mono"
                  />
                </div>
              )}
            </div>
          </div>

          {/* POPIA Consent */}
          <div className="space-y-3 pt-2 border-t border-[#E5E8EE]">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <label className="text-xs font-medium text-[#17202E]">Data Retention Preference</label>
              <select
                value={dataRetentionYears}
                onChange={(e) => setDataRetentionYears(Number(e.target.value))}
                className="px-3 py-1.5 bg-[#F5F6F8] border border-[#D5DAE3] rounded-md text-xs"
              >
                <option value={1}>1 year after last entry</option>
                <option value={3}>3 years after last entry</option>
                <option value={5}>5 years (default legal compliance)</option>
                <option value={7}>7 years</option>
              </select>
            </div>

            <label className="flex items-start gap-2.5 text-xs text-[#17202E] leading-relaxed cursor-pointer">
              <input
                type="checkbox"
                checked={popiaConsent}
                onChange={(e) => setPopiaConsent(e.target.checked)}
                className="mt-0.5 accent-[#1F4E79]"
              />
              <span>
                I consent to EABAY LUCKY processing my personal details strictly for account verification, competition administration, and prize fulfillment in accordance with South Africa&apos;s Protection of Personal Information Act (POPIA).
              </span>
            </label>

            <label className="flex items-start gap-2.5 text-xs text-[#647082] leading-relaxed cursor-pointer">
              <input
                type="checkbox"
                checked={marketingOptIn}
                onChange={(e) => setMarketingOptIn(e.target.checked)}
                className="mt-0.5 accent-[#1F4E79]"
              />
              <span>Send me optional updates about newly verified prize draws and promotional media.</span>
            </label>
          </div>

          {error && <p className="text-xs text-[#B91C1C] bg-[#FEF2F2] border border-[#FECACA] p-3 rounded-md">{error}</p>}
          {success && (
            <div className="flex items-center gap-2 text-xs text-[#1D6F52] bg-[#F0F5F2] border border-[#CDE0D5] p-3 rounded-md">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{success}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={saving}
            className="w-full py-3 bg-[#1F4E79] hover:bg-[#173B5C] text-white text-sm font-medium rounded-md disabled:opacity-50 transition-colors inline-flex items-center justify-center gap-2"
          >
            {saving && <Loader2 className="w-4 h-4 animate-spin" />}
            Save Verified Customer Profile
          </button>
        </form>
      )}
    </div>
  );
}
