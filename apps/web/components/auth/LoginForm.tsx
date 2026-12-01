'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  Lock,
  Mail,
  Phone,
  Building2,
  Users,
  ShieldCheck,
  CheckCircle2,
  Sparkles,
  ArrowRight,
  RotateCcw,
  Edit2,
  HelpCircle,
  KeyRound,
} from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { FormField } from './FormField';
import { PasswordInput } from './PasswordInput';
import { MobileNumberInput } from './MobileNumberInput';
import { OtpInput } from './OtpInput';
import { AuthSubmitButton } from './AuthSubmitButton';
import { AuthErrorMessage } from './AuthErrorMessage';
import { AuthSuccessMessage } from './AuthSuccessMessage';
import { RoleSelectionCard, PortalRole } from './RoleSelectionCard';

type LoginMode = 'password' | 'otp';

export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();

  // Mode: password (staff/admin) vs otp (resident)
  const initialRole = searchParams.get('role');
  const [mode, setMode] = useState<LoginMode>(initialRole === 'resident' ? 'otp' : 'password');

  // Password Login state
  const [identifier, setIdentifier] = useState('admin@apnaspace.example');
  const [password, setPassword] = useState('Password123!');
  const [rememberMe, setRememberMe] = useState(true);

  // OTP Login state
  const [otpStep, setOtpStep] = useState<'phone' | 'code'>('phone');
  const [mobileNumber, setMobileNumber] = useState('0000000012');
  const [otpDigits, setOtpDigits] = useState<string[]>(['1', '2', '3', '4', '5', '6']);
  const [resendSeconds, setResendSeconds] = useState(30);
  const [canResend, setCanResend] = useState(false);

  // Role Selection (if multiple roles authorized)
  const [authorizedRoles, setAuthorizedRoles] = useState<PortalRole[] | null>(null);

  // Status & Feedback
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Resend Countdown
  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (otpStep === 'code' && resendSeconds > 0) {
      timer = setTimeout(() => setResendSeconds((prev) => prev - 1), 1000);
    } else if (resendSeconds === 0) {
      setCanResend(true);
    }
    return () => clearTimeout(timer);
  }, [otpStep, resendSeconds]);

  // Demo account quick filler
  const fillDemoAccount = (role: 'admin' | 'owner' | 'manager' | 'resident') => {
    setErrorMessage(null);
    setSuccessMessage(null);
    if (role === 'admin') {
      setMode('password');
      setIdentifier('admin@apnaspace.example');
      setPassword('Password123!');
    } else if (role === 'owner') {
      setMode('password');
      setIdentifier('owner@demo-a.example');
      setPassword('Password123!');
    } else if (role === 'manager') {
      setMode('password');
      setIdentifier('manager@demo-a.example');
      setPassword('Password123!');
    } else if (role === 'resident') {
      if (mode === 'password') {
        setIdentifier('resident1@demo-pg-alpha.example');
        setPassword('Password123!');
      } else {
        setMode('otp');
        setOtpStep('phone');
        setMobileNumber('0000000012');
        setOtpDigits(['1', '2', '3', '4', '5', '6']);
      }
    }
  };

  const getClean10Digit = (val: string) => {
    const digits = val.replace(/[^0-9]/g, '');
    if (digits.length > 10 && digits.startsWith('91')) return digits.slice(2, 12);
    if (digits.length === 11 && digits.startsWith('0')) return digits.slice(1, 11);
    return digits.slice(-10);
  };

  // Instant 1-click resident demo sign-in
  const handleInstantResidentLogin = async () => {
    setLoading(true);
    setErrorMessage(null);
    setSuccessMessage(null);
    try {
      await apiFetch('/auth/resident/send-otp', {
        method: 'POST',
        body: JSON.stringify({ mobile: '+910000000012' }),
        redirectOn401: false,
      });

      const res = await apiFetch<{
        user: { id: string; email: string; mobile: string };
        role: PortalRole;
        accessToken: string;
      }>('/auth/resident/verify-otp', {
        method: 'POST',
        body: JSON.stringify({ mobile: '+910000000012', code: '123456' }),
      });

      if (!res.success || !res.data) {
        setErrorMessage(res.error?.message || 'Demo resident authentication failed');
        setLoading(false);
        return;
      }

      if (typeof window !== 'undefined') {
        const residentUser = {
          ...res.data.user,
          tenantId: (res.data as any).tenantId,
          role: 'RESIDENT',
        };
        localStorage.setItem('apnaspace_access_token', res.data.accessToken);
        if ((res.data as any).tenantId) {
          localStorage.setItem('apnaspace_active_tenant_id', (res.data as any).tenantId);
        }
        localStorage.setItem('apnaspace_user', JSON.stringify(residentUser));
        localStorage.setItem('apnaspace_roles', JSON.stringify(['RESIDENT']));
        try {
          document.cookie = `apnaspace_access_token=${res.data.accessToken}; path=/; max-age=604800; SameSite=Lax`;
        } catch {}
        window.dispatchEvent(new Event('apnaspace_auth_change'));
      }

      setSuccessMessage('Logged in as Demo Resident! Entering portal...');
      setTimeout(() => {
        handlePortalRedirect('RESIDENT');
      }, 500);
    } catch (err: any) {
      setErrorMessage(err.message || 'Quick login failed');
      setLoading(false);
    }
  };

  const handlePortalRedirect = (role: string) => {
    const redirect = searchParams.get('redirect');
    if (redirect && redirect.startsWith('/') && !redirect.startsWith('//')) {
      router.push(redirect);
      return;
    }
    if (role === 'PLATFORM_SUPER_ADMIN') router.push('/admin');
    else if (role === 'PG_OWNER') router.push('/owner');
    else if (role === 'PG_MANAGER' || role === 'PG_STAFF') router.push('/manager');
    else if (role === 'RESIDENT') router.push('/resident');
    else router.push('/find-pg');
  };

  // 1. Password Login Submit
  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    if (!identifier.trim()) {
      setErrorMessage('Please enter your email or registered mobile number');
      return;
    }
    if (!password) {
      setErrorMessage('Please enter your password');
      return;
    }

    setLoading(true);
    try {
      const res = await apiFetch<{
        user: { id: string; email: string; mobile: string; isPlatformSuperAdmin: boolean };
        role: PortalRole;
        roles?: PortalRole[];
        accessToken: string;
      }>('/auth/login', {
        method: 'POST',
        body: JSON.stringify({
          identifier: identifier.trim(),
          password,
        }),
      });

      if (!res.success || !res.data) {
        setErrorMessage(res.error?.message || 'Invalid email/phone or password');
        setLoading(false);
        return;
      }

      // Store token & user metadata in localStorage and cookie
      if (typeof window !== 'undefined') {
        const userObj = {
          ...res.data.user,
          tenantId: (res.data as any).tenantId,
          role: res.data.role || (res.data.roles && res.data.roles[0]) || 'PG_OWNER',
        };
        localStorage.setItem('apnaspace_access_token', res.data.accessToken);
        if ((res.data as any).tenantId) {
          localStorage.setItem('apnaspace_active_tenant_id', (res.data as any).tenantId);
        }
        if ((res.data as any).refreshToken) {
          localStorage.setItem('apnaspace_refresh_token', (res.data as any).refreshToken);
        }
        localStorage.setItem('apnaspace_user', JSON.stringify(userObj));
        if (res.data.roles) {
          localStorage.setItem('apnaspace_roles', JSON.stringify(res.data.roles));
        } else if (res.data.role) {
          localStorage.setItem('apnaspace_roles', JSON.stringify([res.data.role]));
        }
        try {
          document.cookie = `apnaspace_access_token=${res.data.accessToken}; path=/; max-age=604800; SameSite=Lax`;
        } catch {}
        window.dispatchEvent(new Event('apnaspace_auth_change'));
      }

      setSuccessMessage('Authentication successful. Redirecting...');

      // Check if multiple roles exist
      const roles = res.data.roles || [res.data.role];
      if (roles.length > 1) {
        setAuthorizedRoles(roles);
        setLoading(false);
        return;
      }

      // Single role - direct portal route
      setTimeout(() => {
        handlePortalRedirect(res.data.role);
      }, 500);
    } catch (err: any) {
      setErrorMessage(err.message || 'Unable to connect to the authentication server');
      setLoading(false);
    }
  };

  // 2. Request OTP
  const handleRequestOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    const clean10 = getClean10Digit(mobileNumber);
    if (clean10.length < 10) {
      setErrorMessage('Please enter a valid 10-digit Indian mobile number');
      return;
    }

    const fullMobile = `+91${clean10}`;
    setLoading(true);

    try {
      const res = await apiFetch<{ sent: boolean }>('/auth/resident/send-otp', {
        method: 'POST',
        body: JSON.stringify({ mobile: fullMobile }),
      });

      if (!res.success) {
        setErrorMessage(
          res.error?.message || 'No active resident stay found for this mobile number.'
        );
        setLoading(false);
        return;
      }

      setOtpStep('code');
      setResendSeconds(30);
      setCanResend(false);
      setSuccessMessage('Verification code sent to ' + fullMobile);
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to request OTP');
    } finally {
      setLoading(false);
    }
  };

  // 3. Verify OTP
  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    const code = otpDigits.join('');
    if (code.length < 6) {
      setErrorMessage('Please enter the full 6-digit verification code');
      return;
    }

    const clean10 = getClean10Digit(mobileNumber);
    const fullMobile = `+91${clean10}`;
    setLoading(true);

    try {
      const res = await apiFetch<{
        user: { id: string; email: string; mobile: string };
        role: PortalRole;
        accessToken: string;
      }>('/auth/resident/verify-otp', {
        method: 'POST',
        body: JSON.stringify({ mobile: fullMobile, code }),
      });

      if (!res.success || !res.data) {
        setErrorMessage(res.error?.message || 'Invalid or expired OTP. Please check the code.');
        setLoading(false);
        return;
      }

      if (typeof window !== 'undefined') {
        const residentUser = {
          ...res.data.user,
          tenantId: (res.data as any).tenantId,
          role: 'RESIDENT',
        };
        localStorage.setItem('apnaspace_access_token', res.data.accessToken);
        if ((res.data as any).tenantId) {
          localStorage.setItem('apnaspace_active_tenant_id', (res.data as any).tenantId);
        }
        localStorage.setItem('apnaspace_user', JSON.stringify(residentUser));
        localStorage.setItem('apnaspace_roles', JSON.stringify(['RESIDENT']));
        try {
          document.cookie = `apnaspace_access_token=${res.data.accessToken}; path=/; max-age=604800; SameSite=Lax`;
        } catch {}
        window.dispatchEvent(new Event('apnaspace_auth_change'));
      }

      setSuccessMessage('OTP verified! Entering resident portal...');
      setTimeout(() => {
        handlePortalRedirect('RESIDENT');
      }, 500);
    } catch (err: any) {
      setErrorMessage(err.message || 'Verification failed. Please try again.');
      setLoading(false);
    }
  };

  // Role Selection View (if user has multiple authorized roles)
  if (authorizedRoles && authorizedRoles.length > 1) {
    return (
      <div className="space-y-6 animate-fadeIn">
        <div className="p-3 bg-blue-50 border border-blue-200 rounded-2xl text-xs text-[#1F4B99] font-medium flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 shrink-0 text-[#1F4B99]" />
          <span>Your account has authorized access to multiple portals. Select destination:</span>
        </div>

        <div className="space-y-3">
          {authorizedRoles.map((role) => (
            <RoleSelectionCard
              key={role}
              role={role}
              onClick={() => handlePortalRedirect(role)}
            />
          ))}
        </div>

        <button
          type="button"
          onClick={() => setAuthorizedRoles(null)}
          className="w-full text-center text-xs font-semibold text-slate-500 hover:text-slate-800 transition py-2"
        >
          Sign in with a different account
        </button>
      </div>
    );
  }

  const redirectTarget = searchParams.get('redirect');

  return (
    <div className="space-y-6">
      {/* Notice when redirected to login to access a protected portal */}
      {redirectTarget && (
        <div className="p-3 bg-blue-50 border border-blue-200 rounded-2xl text-xs text-[#1F4B99] font-medium flex items-center gap-2.5 animate-fadeIn">
          <Lock className="w-4 h-4 shrink-0 text-[#1F4B99]" />
          <span>
            <strong>Portal Authentication:</strong> Sign in with your registered account to continue to {redirectTarget}.
          </span>
        </div>
      )}

      {/* Tab Switcher: Staff & Admin vs Resident OTP */}
      <div className="p-1 bg-slate-100 rounded-2xl flex items-center gap-1 border border-slate-200/80">
        <button
          type="button"
          onClick={() => {
            setMode('password');
            setErrorMessage(null);
            setSuccessMessage(null);
          }}
          className={`flex-1 py-2.5 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 ${
            mode === 'password'
              ? 'bg-white text-[#1F4B99] shadow-xs'
              : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          <Building2 className="w-3.5 h-3.5" />
          <span>Staff &amp; Admin</span>
        </button>
        <button
          type="button"
          onClick={() => {
            setMode('otp');
            setOtpStep('phone');
            setErrorMessage(null);
            setSuccessMessage(null);
          }}
          className={`flex-1 py-2.5 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 ${
            mode === 'otp'
              ? 'bg-white text-[#1F4B99] shadow-xs'
              : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          <Users className="w-3.5 h-3.5" />
          <span>Resident OTP</span>
        </button>
      </div>

      {/* Error & Success Feedback */}
      <AuthErrorMessage message={errorMessage} onDismiss={() => setErrorMessage(null)} />
      <AuthSuccessMessage message={successMessage} onDismiss={() => setSuccessMessage(null)} />

      {/* MODE 1: STAFF & ADMIN PASSWORD FORM */}
      {mode === 'password' && (
        <form onSubmit={handlePasswordSubmit} className="space-y-4">
          <FormField
            id="login-identifier"
            label="Email or Registered Mobile"
            required
            helperText="Super Admin, PG Owner, or PG Manager credentials"
          >
            <div className="relative flex items-center rounded-xl border border-[#E2E8F0] focus-within:border-[#1F4B99] focus-within:ring-2 focus-within:ring-[#1F4B99]/15 overflow-hidden transition-all bg-white">
              <div className="pl-3.5 text-slate-400 shrink-0">
                <Mail className="w-4 h-4" />
              </div>
              <input
                id="login-identifier"
                type="text"
                autoComplete="username"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="name@property.com or 9876543210"
                disabled={loading}
                className="w-full px-3 py-2.5 text-xs sm:text-sm font-medium text-[#0F172A] placeholder-slate-400 bg-transparent focus:outline-hidden"
              />
            </div>
          </FormField>

          <FormField id="login-password" label="Password" required>
            <PasswordInput
              id="login-password"
              value={password}
              onChange={setPassword}
              disabled={loading}
            />
          </FormField>

          <div className="flex items-center justify-between pt-1">
            <label className="flex items-center gap-2 text-xs text-slate-600 font-medium cursor-pointer select-none">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="w-4 h-4 rounded text-[#1F4B99] border-slate-300 focus:ring-[#1F4B99]"
              />
              <span>Remember this session</span>
            </label>

            <Link
              href="/login/forgot-password"
              className="text-xs font-bold text-[#1F4B99] hover:text-[#163875] transition"
            >
              Forgot password?
            </Link>
          </div>

          <AuthSubmitButton
            label="Sign In to Dashboard"
            loading={loading}
            className="mt-2"
          />
        </form>
      )}

      {/* MODE 2: RESIDENT OTP AUTHENTICATION */}
      {mode === 'otp' && (
        <div className="space-y-4">
          {otpStep === 'phone' ? (
            <form onSubmit={handleRequestOtp} className="space-y-4">
              <FormField
                id="resident-mobile"
                label="Registered Mobile Number"
                required
                helperText="Enter the 10-digit phone number registered with your PG"
              >
                <MobileNumberInput
                  id="resident-mobile"
                  value={mobileNumber}
                  onChange={setMobileNumber}
                  disabled={loading}
                />
              </FormField>

              <AuthSubmitButton
                label="Send Verification Code"
                loading={loading}
                className="mt-2"
              />

              <button
                type="button"
                onClick={handleInstantResidentLogin}
                disabled={loading}
                className="w-full py-2.5 px-3 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs font-bold transition flex items-center justify-center gap-1.5 shadow-2xs"
              >
                <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
                <span>1-Click Sign-In as Demo Resident (+910000000012)</span>
              </button>

              <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200 text-[11px] text-slate-500 flex items-start gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>
                  ApnaSpace verifies your tenant profile and stay room number instantly via secure SMS / WhatsApp OTP.
                </span>
              </div>
            </form>
          ) : (
            <form onSubmit={handleVerifyOtp} className="space-y-4 animate-fadeIn">
              <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-200">
                <div className="space-y-0.5">
                  <p className="text-[11px] text-slate-500 font-medium">Verifying destination:</p>
                  <p className="text-xs font-bold text-[#0F172A] font-mono">
                    +91 ••••• ••{mobileNumber.slice(-3)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setOtpStep('phone');
                    setErrorMessage(null);
                  }}
                  className="inline-flex items-center gap-1 text-xs font-bold text-[#1F4B99] hover:text-[#163875] transition p-1"
                >
                  <Edit2 className="w-3.5 h-3.5" />
                  <span>Edit</span>
                </button>
              </div>

              <div className="space-y-2">
                <label className="block text-xs font-bold text-[#0F172A]">
                  Enter 6-Digit Code
                </label>
                <OtpInput
                  value={otpDigits}
                  onChange={setOtpDigits}
                  disabled={loading}
                  hasError={Boolean(errorMessage)}
                />
                <div className="flex items-center justify-between text-xs pt-1">
                  <span className="text-slate-400">
                    {canResend ? (
                      'Didn&apos;t receive code?'
                    ) : (
                      `Resend code in ${resendSeconds}s`
                    )}
                  </span>
                  <button
                    type="button"
                    disabled={!canResend || loading}
                    onClick={handleRequestOtp}
                    className="font-bold text-[#1F4B99] hover:text-[#163875] disabled:text-slate-300 disabled:cursor-not-allowed transition"
                  >
                    Resend OTP
                  </button>
                </div>
              </div>

              {/* Dev mode bypass hint */}
              <div className="p-2.5 rounded-xl bg-blue-50/80 border border-blue-200/60 text-[11px] text-[#1F4B99] flex items-center justify-between">
                <span className="font-semibold">Local Dev Mode Active</span>
                <span className="font-mono bg-white px-2 py-0.5 rounded-md border border-blue-200 text-xs font-bold">
                  Code: 123456
                </span>
              </div>

              <AuthSubmitButton
                label="Verify &amp; Enter Portal"
                loading={loading}
              />
            </form>
          )}
        </div>
      )}

      {/* QUICK 1-CLICK DEMO TESTER PILLS */}
      <div className="pt-4 border-t border-slate-100">
        <div className="flex items-center justify-between mb-2">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
            Quick Fill Demo Accounts:
          </span>
          <span className="text-[10px] text-slate-400">Click to autofill</span>
        </div>
        <div className="grid grid-cols-2 gap-1.5 text-xs">
          <button
            type="button"
            onClick={() => fillDemoAccount('admin')}
            className="p-2 rounded-xl bg-purple-50 hover:bg-purple-100 text-purple-900 border border-purple-200/80 text-left transition flex items-center justify-between group"
          >
            <div>
              <p className="font-bold text-[11px] leading-tight">Super Admin</p>
              <p className="text-[10px] text-purple-600">admin@apnaspace.example</p>
            </div>
            <ArrowRight className="w-3.5 h-3.5 text-purple-400 group-hover:translate-x-0.5 transition" />
          </button>

          <button
            type="button"
            onClick={() => fillDemoAccount('owner')}
            className="p-2 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-900 border border-blue-200/80 text-left transition flex items-center justify-between group"
          >
            <div>
              <p className="font-bold text-[11px] leading-tight">PG Owner</p>
              <p className="text-[10px] text-blue-600">owner@demo-a.example</p>
            </div>
            <ArrowRight className="w-3.5 h-3.5 text-blue-400 group-hover:translate-x-0.5 transition" />
          </button>

          <button
            type="button"
            onClick={() => fillDemoAccount('manager')}
            className="p-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200/80 text-left transition flex items-center justify-between group"
          >
            <div>
              <p className="font-bold text-[11px] leading-tight">PG Manager</p>
              <p className="text-[10px] text-amber-600">manager@demo-a.example</p>
            </div>
            <ArrowRight className="w-3.5 h-3.5 text-amber-400 group-hover:translate-x-0.5 transition" />
          </button>

          <button
            type="button"
            onClick={() => fillDemoAccount('resident')}
            className="p-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-900 border border-emerald-200/80 text-left transition flex items-center justify-between group"
          >
            <div>
              <p className="font-bold text-[11px] leading-tight">
                {mode === 'password' ? 'Resident (Password)' : 'Resident (OTP)'}
              </p>
              <p className="text-[10px] text-emerald-600">
                {mode === 'password' ? 'resident1@demo-pg-alpha.example' : '+910000000012'}
              </p>
            </div>
            <ArrowRight className="w-3.5 h-3.5 text-emerald-400 group-hover:translate-x-0.5 transition" />
          </button>
        </div>
      </div>

      {/* Account creation / Onboarding link */}
      <div className="pt-2 text-center text-xs text-slate-500">
        <span>Are you a PG owner looking to list your property? </span>
        <Link
          href="/register"
          className="font-bold text-[#1F4B99] hover:text-[#163875] transition"
        >
          Create PG Account
        </Link>
      </div>
    </div>
  );
}
