'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AuthLayout } from '@/components/auth/AuthLayout';
import { AuthCard } from '@/components/auth/AuthCard';
import { FormField } from '@/components/auth/FormField';
import { MobileNumberInput } from '@/components/auth/MobileNumberInput';
import { AuthSubmitButton } from '@/components/auth/AuthSubmitButton';
import { AuthErrorMessage } from '@/components/auth/AuthErrorMessage';
import { ResidentGoogleSignIn } from '@/components/auth/ResidentGoogleSignIn';
import { apiFetch } from '@/lib/api';
import { persistAuthSession } from '@/lib/persist-session';

export default function ResidentLoginPage() {
  const router = useRouter();
  const [mobile, setMobile] = useState('');
  const [code, setCode] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const sendOtp = async () => {
    setError(null);
    if (!mobile.trim()) {
      setError('Enter the mobile number your PG registered for you.');
      return;
    }
    setLoading(true);
    try {
      const res = await apiFetch('/auth/resident/send-otp', {
        method: 'POST',
        body: JSON.stringify({ mobile: mobile.trim() }),
      });
      if (!res.success) {
        setError(res.error?.message || 'Could not send OTP.');
        return;
      }
      setOtpSent(true);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Could not send OTP.');
    } finally {
      setLoading(false);
    }
  };

  const verifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!/^[0-9]{6}$/.test(code)) {
      setError('Enter the 6-digit code from SMS.');
      return;
    }
    setLoading(true);
    try {
      const res = await apiFetch<{
        accessToken: string;
        refreshToken?: string;
        tenantId: string;
        user: { id: string; email: string | null; mobile: string; isPlatformSuperAdmin: boolean };
        role: string;
        roles: string[];
      }>('/auth/resident/verify-otp', {
        method: 'POST',
        body: JSON.stringify({ mobile: mobile.trim(), code }),
      });
      if (!res.success || !res.data?.accessToken) {
        setError(res.error?.message || 'Invalid code.');
        return;
      }
      persistAuthSession({
        accessToken: res.data.accessToken,
        refreshToken: res.data.refreshToken,
        tenantId: res.data.tenantId,
        user: res.data.user,
        role: res.data.role,
        roles: res.data.roles,
      });
      router.push('/resident');
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Verification failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      title="Resident sign in"
      subtitle="Use the same email or mobile your PG added when they invited you."
      backHref="/login"
      backLabel="Staff login"
    >
      <AuthCard>
        <div className="space-y-6">
          <div>
            <p className="mb-3 text-sm font-medium text-ink">Continue with Google</p>
            <ResidentGoogleSignIn onError={setError} redirectTo="/resident" />
          </div>

          <div className="flex items-center gap-3 text-xs text-slate-400">
            <div className="h-px flex-1 bg-slate-200" />
            <span>or mobile OTP</span>
            <div className="h-px flex-1 bg-slate-200" />
          </div>

          <AuthErrorMessage message={error} onDismiss={() => setError(null)} />

          <form onSubmit={otpSent ? verifyOtp : (e) => { e.preventDefault(); void sendOtp(); }} className="space-y-4">
            <FormField id="resident-mobile" label="Mobile number" required>
              <MobileNumberInput value={mobile} onChange={setMobile} disabled={loading || otpSent} />
            </FormField>

            {otpSent ? (
              <FormField id="resident-otp" label="6-digit code" required>
                <input
                  id="resident-otp"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  value={code}
                  onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm tracking-widest focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/15"
                  placeholder="••••••"
                />
              </FormField>
            ) : null}

            <AuthSubmitButton
              label={otpSent ? 'Verify and continue' : 'Send OTP'}
              loading={loading}
            />
          </form>

          {otpSent ? (
            <button
              type="button"
              className="w-full text-center text-xs font-medium text-slate-500 hover:text-brand"
              onClick={() => {
                setOtpSent(false);
                setCode('');
              }}
            >
              Use a different number
            </button>
          ) : null}

          <p className="text-center text-xs text-slate-500">
            PG owner or manager?{' '}
            <Link href="/login" className="font-medium text-brand hover:text-brand-dark">
              Staff sign in
            </Link>
          </p>
        </div>
      </AuthCard>
    </AuthLayout>
  );
}