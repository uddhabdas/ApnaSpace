'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  Lock,
  Mail,
  ShieldCheck,
  ArrowRight,
  Smartphone,
} from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { isDemoLoginEnabled } from '@/lib/demo';
import { FormField } from './FormField';
import { PasswordInput } from './PasswordInput';
import { MobileNumberInput } from './MobileNumberInput';
import { OtpInput } from './OtpInput';
import { AuthSubmitButton } from './AuthSubmitButton';
import { AuthErrorMessage } from './AuthErrorMessage';
import { AuthSuccessMessage } from './AuthSuccessMessage';
import { RoleSelectionCard, PortalRole } from './RoleSelectionCard';

export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialMode = searchParams.get('role') === 'resident' ? 'otp' : 'password';

  // Mode Switcher: Password vs Resident OTP
  const [loginMode, setLoginMode] = useState<'password' | 'otp'>(initialMode);

  // Unified Password Login state (for Super Admin, Owner, Manager, and Resident)
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);

  // Resident OTP Login state
  const [mobile, setMobile] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [otpDigits, setOtpDigits] = useState<string[]>(['', '', '', '', '', '']);

  // Role Selection (if multiple roles authorized)
  const [authorizedRoles, setAuthorizedRoles] = useState<PortalRole[] | null>(null);

  // Status & Feedback
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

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

  // 2. Resident OTP Send & Verify
  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);
    const digits = mobile.replace(/\D/g, '');
    if (digits.length < 10) {
      setErrorMessage('Please enter a valid 10-digit mobile number');
      return;
    }
    setLoading(true);
    try {
      const res = await apiFetch('/auth/resident/send-otp', {
        method: 'POST',
        body: JSON.stringify({ mobile: `+91${digits.slice(-10)}` }),
        redirectOn401: false,
      });
      if (!res.success) {
        setErrorMessage(res.error?.message || 'Failed to send OTP');
      } else {
        setOtpSent(true);
        setSuccessMessage('A 6-digit OTP has been sent to your mobile number.');
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'Unable to send OTP');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);
    const code = otpDigits.join('');
    const digits = mobile.replace(/\D/g, '');
    if (code.length !== 6) {
      setErrorMessage('Please enter the 6-digit OTP');
      return;
    }
    setLoading(true);
    try {
      const res = await apiFetch<{
        user: { id: string; email: string; mobile: string; isPlatformSuperAdmin: boolean };
        role: PortalRole;
        roles?: PortalRole[];
        tenantId?: string;
        accessToken: string;
        refreshToken?: string;
        requiresPasswordSetup?: boolean;
      }>('/auth/resident/verify-otp', {
        method: 'POST',
        body: JSON.stringify({ mobile: `+91${digits.slice(-10)}`, code }),
        redirectOn401: false,
      });

      if (!res.success || !res.data) {
        setErrorMessage(res.error?.message || 'Invalid or expired OTP');
        setLoading(false);
        return;
      }

      if (typeof window !== 'undefined') {
        const userObj = {
          ...res.data.user,
          tenantId: res.data.tenantId,
          role: 'RESIDENT',
        };
        localStorage.setItem('apnaspace_access_token', res.data.accessToken);
        if (res.data.tenantId) {
          localStorage.setItem('apnaspace_active_tenant_id', res.data.tenantId);
        }
        if (res.data.refreshToken) {
          localStorage.setItem('apnaspace_refresh_token', res.data.refreshToken);
        }
        localStorage.setItem('apnaspace_user', JSON.stringify(userObj));
        localStorage.setItem('apnaspace_roles', JSON.stringify(['RESIDENT']));
        try {
          document.cookie = `apnaspace_access_token=${res.data.accessToken}; path=/; max-age=604800; SameSite=Lax`;
        } catch {}
        window.dispatchEvent(new Event('apnaspace_auth_change'));
      }

      if (res.data.requiresPasswordSetup) {
        setSuccessMessage('OTP verified! Please set your account password to continue...');
        setTimeout(() => router.push('/resident/set-password'), 400);
        return;
      }

      setSuccessMessage('Authentication successful. Redirecting...');
      setTimeout(() => handlePortalRedirect('RESIDENT'), 400);
    } catch (err: any) {
      setErrorMessage(err.message || 'Unable to verify OTP');
      setLoading(false);
    }
  };

  // Role Selection View (if user has multiple authorized roles)
  if (authorizedRoles && authorizedRoles.length > 1) {
    return (
      <div className="space-y-6 animate-fadeIn">
        <div className="p-3 bg-blue-50 border border-blue-200 rounded-2xl text-xs text-brand font-medium flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 shrink-0 text-brand" />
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
        <div className="p-3 bg-[#EDF3FF] border border-[#2563EB]/20 rounded-2xl text-xs text-[#1D4ED8] font-medium flex items-center gap-2.5 animate-fade-up">
          <Lock className="w-4 h-4 shrink-0 text-brand" />
          <span>
            <strong>Portal Authentication:</strong> Sign in with your registered account to continue to {redirectTarget}.
          </span>
        </div>
      )}

      {/* Error & Success Feedback */}
      <AuthErrorMessage message={errorMessage} onDismiss={() => setErrorMessage(null)} />
      <AuthSuccessMessage message={successMessage} onDismiss={() => setSuccessMessage(null)} />

      {/* Login Mode Tabs */}
      <div className="p-1 bg-surface-soft rounded-2xl flex items-center gap-1 border border-surface-border">
        <button
          type="button"
          onClick={() => {
            setLoginMode('password');
            setErrorMessage(null);
            setSuccessMessage(null);
          }}
          className={`flex-1 py-2 px-3 rounded-xl text-xs font-semibold transition flex items-center justify-center gap-1.5 ${
            loginMode === 'password'
              ? 'bg-white text-ink shadow-subtle'
              : 'text-ink-muted hover:text-ink'
          }`}
        >
          <Lock className="w-3.5 h-3.5" />
          <span>Password Login</span>
        </button>
        <button
          type="button"
          onClick={() => {
            setLoginMode('otp');
            setErrorMessage(null);
            setSuccessMessage(null);
          }}
          className={`flex-1 py-2 px-3 rounded-xl text-xs font-semibold transition flex items-center justify-center gap-1.5 ${
            loginMode === 'otp'
              ? 'bg-white text-ink shadow-subtle'
              : 'text-ink-muted hover:text-ink'
          }`}
        >
          <Smartphone className="w-3.5 h-3.5" />
          <span>Resident OTP</span>
        </button>
      </div>

      {loginMode === 'otp' ? (
        !otpSent ? (
          <form onSubmit={handleSendOtp} className="space-y-4">
            <FormField
              id="resident-mobile"
              label="Registered Mobile Number"
              required
              helperText="First-time residents: sign in with OTP, then set your password"
            >
              <MobileNumberInput
                id="resident-mobile"
                value={mobile}
                onChange={setMobile}
                disabled={loading}
                autoFocus
              />
            </FormField>
            <AuthSubmitButton label="Send 6-Digit OTP" loading={loading} />
          </form>
        ) : (
          <form onSubmit={handleVerifyOtp} className="space-y-4">
            <FormField
              id="resident-otp"
              label={`Enter OTP sent to +91 ${mobile}`}
              required
            >
              <OtpInput
                value={otpDigits}
                onChange={setOtpDigits}
                disabled={loading}
                hasError={Boolean(errorMessage)}
              />
            </FormField>
            <AuthSubmitButton label="Verify & Continue" loading={loading} />
            <button
              type="button"
              onClick={() => {
                setOtpSent(false);
                setOtpDigits(['', '', '', '', '', '']);
                setErrorMessage(null);
              }}
              className="w-full text-center text-xs font-semibold text-slate-500 hover:text-slate-800 py-1"
            >
              Change mobile number
            </button>
          </form>
        )
      ) : (
      /* UNIFIED LOGIN FORM FOR ALL PORTALS */
      <form onSubmit={handlePasswordSubmit} className="space-y-4">
          <FormField
            id="login-identifier"
            label="Email or Registered Mobile"
            required
            helperText="Super Admin, PG Owner, Manager, or Resident credentials"
          >
            <div className="relative flex items-center rounded-xl border border-surface-border focus-within:border-brand focus-within:ring-2 focus-within:ring-brand/15 overflow-hidden transition-all bg-white">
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
                className="w-full px-3 py-2.5 text-xs sm:text-sm font-medium text-ink placeholder-ink-light bg-transparent focus:outline-none"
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
                className="w-4 h-4 rounded text-brand border-slate-300 focus:ring-brand"
              />
              <span>Remember this session</span>
            </label>

            <Link
              href="/login/forgot-password"
              className="text-xs font-bold text-brand hover:text-brand-dark transition"
            >
              Forgot password?
            </Link>
          </div>

          <AuthSubmitButton
            label="Sign In to Dashboard"
            loading={loading}
            className="mt-2"
          />

          {isDemoLoginEnabled() && (
            <div className="pt-3 border-t border-surface-border space-y-2">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                Quick Fill Demo Accounts
              </p>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { label: 'PG Owner', id: 'owner@demo-a.example' },
                  { label: 'PG Manager', id: 'manager@demo-a.example' },
                  { label: 'Resident', id: 'resident1@demo-pg-alpha.example' },
                  { label: 'Super Admin', id: 'admin@apnaspace.example' },
                ].map((demo) => (
                  <button
                    key={demo.label}
                    type="button"
                    disabled={loading}
                    onClick={() => {
                      setLoginMode('password');
                      setIdentifier(demo.id);
                      setPassword('Password123!');
                      setErrorMessage(null);
                    }}
                    className="px-3 py-2 rounded-xl bg-surface-soft hover:bg-[#E6DFD3] border border-surface-border text-left transition"
                  >
                    <span className="block text-xs font-semibold text-ink">{demo.label}</span>
                    <span className="block text-[10px] text-ink-muted truncate">{demo.id}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </form>
      )}

      {/* Account creation / Onboarding link */}
      <div className="pt-2 text-center text-xs text-slate-500">
        <span>Are you a PG owner looking to list your property? </span>
        <Link
          href="/register"
          className="font-bold text-brand hover:text-brand-dark transition"
        >
          Create PG Account
        </Link>
      </div>
    </div>
  );
}
