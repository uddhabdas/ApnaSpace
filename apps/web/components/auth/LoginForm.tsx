'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  Lock,
  Mail,
  ShieldCheck,
  ArrowRight,
} from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { FormField } from './FormField';
import { PasswordInput } from './PasswordInput';
import { AuthSubmitButton } from './AuthSubmitButton';
import { AuthErrorMessage } from './AuthErrorMessage';
import { AuthSuccessMessage } from './AuthSuccessMessage';
import { RoleSelectionCard, PortalRole } from './RoleSelectionCard';

export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();

  // Unified Password Login state (for Super Admin, Owner, Manager, and Resident)
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);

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

      {/* Error & Success Feedback */}
      <AuthErrorMessage message={errorMessage} onDismiss={() => setErrorMessage(null)} />
      <AuthSuccessMessage message={successMessage} onDismiss={() => setSuccessMessage(null)} />

      {/* UNIFIED LOGIN FORM FOR ALL PORTALS */}
      <form onSubmit={handlePasswordSubmit} className="space-y-4">
          <FormField
            id="login-identifier"
            label="Email or Registered Mobile"
            required
            helperText="Super Admin, PG Owner, Manager, or Resident credentials"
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

      <div className="space-y-2 pt-2 text-center text-xs text-slate-500">
        <p>
          Resident?{' '}
          <Link
            href="/login/resident"
            className="font-bold text-[#1F4B99] hover:text-[#163875] transition"
          >
            Sign in with Google or OTP
          </Link>
        </p>
        <p>
          <span>Are you a PG owner looking to list your property? </span>
          <Link
            href="/register"
            className="font-bold text-[#1F4B99] hover:text-[#163875] transition"
          >
            Create PG Account
          </Link>
        </p>
      </div>
    </div>
  );
}
