import { auth } from './firebase';
import type { InspectedMediaResult } from '../types';

async function getBearerHeaders(): Promise<Record<string, string>> {
  const token = await auth.currentUser?.getIdToken();
  if (!token) throw new Error('Please sign in first to continue.');
  return {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token}`,
  };
}

export interface EncryptedIdPayload {
  encryptedIdNumber: string;
  idIv: string;
  idAuthTag: string;
  idMaskedPreview: string;
  idType: 'sa_id' | 'passport';
}

export async function encryptIdentityNumber(
  idNumber: string,
  idType: 'sa_id' | 'passport',
): Promise<EncryptedIdPayload> {
  const headers = await getBearerHeaders();
  const res = await fetch('/api/crypto/encrypt-id', {
    method: 'POST',
    headers,
    body: JSON.stringify({ idNumber, idType }),
  });
  const data = (await res.json()) as EncryptedIdPayload & { error?: string };
  if (!res.ok) throw new Error(data.error || 'Could not encrypt identity number.');
  return data;
}

export async function decryptIdentityNumber(payload: {
  ownerId: string;
  encryptedIdNumber: string;
  idIv: string;
  idAuthTag: string;
}): Promise<string> {
  const headers = await getBearerHeaders();
  const res = await fetch('/api/crypto/decrypt-id', {
    method: 'POST',
    headers,
    body: JSON.stringify(payload),
  });
  const data = (await res.json()) as { idNumber?: string; error?: string };
  if (!res.ok || !data.idNumber) throw new Error(data.error || 'Unable to decrypt identity number.');
  return data.idNumber;
}

export interface OtpSendResponse {
  sent: boolean;
  deliveredVia: 'sms' | 'preview';
  previewCode?: string;
  maskedPhone: string;
  normalizedPhone: string;
  expiresInSeconds: number;
  notice?: string;
  error?: string;
}

export async function sendPhoneOtp(phone: string): Promise<OtpSendResponse> {
  const headers = await getBearerHeaders();
  const res = await fetch('/api/otp/send', {
    method: 'POST',
    headers,
    body: JSON.stringify({ phone }),
  });
  const data = (await res.json()) as OtpSendResponse;
  if (!res.ok) throw new Error(data.error || 'Could not send OTP code.');
  return data;
}

export async function verifyPhoneOtp(
  phone: string,
  code: string,
): Promise<{ verified: boolean; normalizedPhone: string; verifiedAt: string }> {
  const headers = await getBearerHeaders();
  const res = await fetch('/api/otp/verify', {
    method: 'POST',
    headers,
    body: JSON.stringify({ phone, code }),
  });
  const data = (await res.json()) as {
    verified?: boolean;
    normalizedPhone?: string;
    verifiedAt?: string;
    error?: string;
  };
  if (!res.ok || !data.verified || !data.normalizedPhone || !data.verifiedAt) {
    throw new Error(data.error || 'Incorrect OTP code.');
  }
  return {
    verified: true,
    normalizedPhone: data.normalizedPhone,
    verifiedAt: data.verifiedAt,
  };
}

export async function inspectExternalMediaLink(url: string): Promise<InspectedMediaResult> {
  const res = await fetch('/api/media/inspect-link', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ url }),
  });
  const data = (await res.json()) as InspectedMediaResult;
  if (!res.ok || !data.valid) {
    throw new Error(data.error || 'This link could not be validated.');
  }
  return data;
}
