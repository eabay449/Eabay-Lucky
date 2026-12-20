import { useState } from 'react';
import { CheckCircle2, Loader2, ShieldCheck } from 'lucide-react';
import { sendPhoneOtp, verifyPhoneOtp } from '../lib/api';

interface OtpVerifierProps {
  phone: string;
  verified: boolean;
  onVerified: (normalizedPhone: string, verifiedAt: string) => void;
  disabled?: boolean;
}

export function OtpVerifier({ phone, verified, onVerified, disabled }: OtpVerifierProps) {
  const [step, setStep] = useState<'idle' | 'code_sent'>('idle');
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [previewCode, setPreviewCode] = useState('');
  const [maskedPhone, setMaskedPhone] = useState('');

  const handleSend = async () => {
    setError('');
    setInfo('');
    if (!phone.trim() || phone.replace(/\D/g, '').length < 9) {
      setError('Enter a valid South African or international phone number first.');
      return;
    }
    setLoading(true);
    try {
      const res = await sendPhoneOtp(phone);
      setStep('code_sent');
      setMaskedPhone(res.maskedPhone);
      if (res.deliveredVia === 'preview' && res.previewCode) {
        setPreviewCode(res.previewCode);
        setInfo(`Verification code generated for ${res.maskedPhone}.`);
      } else {
        setPreviewCode('');
        setInfo(`SMS verification code sent to ${res.maskedPhone}.`);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to send OTP right now.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerify = async () => {
    setError('');
    if (!/^\d{6}$/.test(code.trim())) {
      setError('Enter the 6-digit verification code.');
      return;
    }
    setLoading(true);
    try {
      const res = await verifyPhoneOtp(phone, code.trim());
      onVerified(res.normalizedPhone, res.verifiedAt);
      setStep('idle');
      setCode('');
      setPreviewCode('');
      setInfo('Phone number verified.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Incorrect OTP code.');
    } finally {
      setLoading(false);
    }
  };

  if (verified) {
    return (
      <div className="flex items-center gap-2 text-xs font-medium text-[#1F4E79] pt-1">
        <CheckCircle2 className="w-4 h-4 shrink-0" />
        <span>Phone number verified via OTP</span>
      </div>
    );
  }

  return (
    <div className="mt-3 p-4 bg-[#F5F6F8] border border-[#E5E8EE] rounded-md space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-medium text-[#17202E]">
          <ShieldCheck className="w-4 h-4 text-[#1F4E79]" />
          <span>Phone OTP Verification</span>
        </div>
        <button
          type="button"
          disabled={loading || disabled}
          onClick={handleSend}
          className="px-3.5 py-1.5 bg-[#17202E] text-white text-xs font-medium rounded-md hover:bg-[#253247] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 inline-flex items-center gap-1.5"
        >
          {loading && step === 'idle' && <Loader2 className="w-3 h-3 animate-spin" />}
          {step === 'code_sent' ? 'Resend OTP' : 'Send OTP Code'}
        </button>
      </div>

      {step === 'code_sent' && (
        <div className="space-y-2.5">
          {previewCode && (
            <div className="p-2.5 bg-white border border-[#E5E8EE] rounded text-xs text-[#647082]">
              <span>SMS gateway secrets are unset in this environment. Preview code for {maskedPhone}: </span>
              <span className="font-mono font-semibold text-[#17202E] tracking-widest tabular-nums">
                {previewCode}
              </span>
            </div>
          )}
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              inputMode="numeric"
              maxLength={6}
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
              placeholder="Enter 6-digit code"
              className="flex-1 px-3 py-2 bg-white border border-[#D5DAE3] rounded-md text-sm font-mono tracking-widest tabular-nums"
              aria-label="6-digit OTP verification code"
            />
            <button
              type="button"
              disabled={loading || code.length !== 6}
              onClick={handleVerify}
              className="px-4 py-2 bg-[#1F4E79] text-white text-xs font-medium rounded-md hover:bg-[#173B5C] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 inline-flex items-center justify-center gap-1.5"
            >
              {loading && <Loader2 className="w-3 h-3 animate-spin" />}
              Verify Code
            </button>
          </div>
        </div>
      )}

      {info && !error && <p className="text-xs text-[#1F4E79]">{info}</p>}
      {error && <p className="text-xs text-[#B91C1C]">{error}</p>}
    </div>
  );
}
