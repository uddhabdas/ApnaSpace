'use client';

import React, { useState, Suspense } from 'react';
import { getApiBaseUrl } from '@/lib/api';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { isDemoLoginEnabled } from '@/lib/demo';
import {
  ShieldCheck,
  Lock,
  Mail,
  ArrowRight,
  Sparkles,
  AlertCircle,
  Eye,
  EyeOff,
  Building2,
} from 'lucide-react';

function AdminLoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [email, setEmail] = useState('admin@apnaspace.example');
  const [password, setPassword] = useState('Password123!');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [demoLoading, setDemoLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const getRedirectTarget = () => {
    const redirect = searchParams.get('redirect');
    return redirect && redirect.startsWith('/') && !redirect.startsWith('//')
      ? redirect
      : '/admin';
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const res = await fetch(`${getApiBaseUrl()}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier: email, password }),
      });
      const data = await res.json();

      if (data.success && data.data?.accessToken) {
        localStorage.setItem('apnaspace_access_token', data.data.accessToken);
        if (data.data.refreshToken) {
          localStorage.setItem('apnaspace_refresh_token', data.data.refreshToken);
        }
        const adminUser = {
          id: data.data.user?.id,
          email: data.data.user?.email || email,
          fullName: 'Super Admin',
          role: data.data.role || 'PLATFORM_SUPER_ADMIN',
          isPlatformSuperAdmin: true,
        };
        localStorage.setItem('apnaspace_user', JSON.stringify(adminUser));
        try {
          document.cookie = `apnaspace_access_token=${data.data.accessToken}; path=/; max-age=604800; SameSite=Lax`;
        } catch {}
        window.dispatchEvent(new Event('apnaspace_auth_change'));
        router.push(getRedirectTarget());
      } else {
        setError(data.error?.message || 'Invalid super admin credentials.');
      }
    } catch {
      setError('Unable to connect to the authentication server.');
    } finally {
      setLoading(false);
    }
  };

  const handleDemoSignIn = async () => {
    setDemoLoading(true);
    setError(null);

    try {
      const res = await fetch(`${getApiBaseUrl()}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          identifier: 'admin@apnaspace.example',
          password: 'Password123!',
        }),
      });
      const data = await res.json();

      if (data.success && data.data?.accessToken) {
        localStorage.setItem('apnaspace_access_token', data.data.accessToken);
        if (data.data.refreshToken) {
          localStorage.setItem('apnaspace_refresh_token', data.data.refreshToken);
        }
        const adminUser = {
          id: data.data.user?.id,
          email: data.data.user?.email || 'admin@apnaspace.example',
          fullName: 'Super Admin',
          role: data.data.role || 'PLATFORM_SUPER_ADMIN',
          isPlatformSuperAdmin: true,
        };
        localStorage.setItem('apnaspace_user', JSON.stringify(adminUser));
        try {
          document.cookie = `apnaspace_access_token=${data.data.accessToken}; path=/; max-age=604800; SameSite=Lax`;
        } catch {}
        window.dispatchEvent(new Event('apnaspace_auth_change'));
        router.push(getRedirectTarget());
      } else {
        setError(data.error?.message || 'Demo sign-in failed. Please verify API server status.');
      }
    } catch {
      setError('Connection to API server failed.');
    } finally {
      setDemoLoading(false);
    }
  };


  return (
    <div className="min-h-screen bg-[#101B35] text-slate-100 flex flex-col justify-center items-center p-4 sm:p-6 font-sans">
      <div className="w-full max-w-md space-y-6">
        {/* Brand */}
        <div className="text-center space-y-2">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-gradient-to-tr from-blue-700 to-blue-500 shadow-lg shadow-blue-500/25 mb-1">
            <span className="text-white font-black text-xl">A</span>
          </div>
          <h1 className="text-2xl font-black tracking-tight text-white">
            Apna<span className="text-blue-400">Space</span> Admin
          </h1>
          <p className="text-xs text-slate-400">
            Platform Super Admin & SaaS Engine Governance Console
          </p>
        </div>

        {/* Card */}
        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-2xl space-y-5">
          {/* Quick Demo CTA */}
          {isDemoLoginEnabled() && (
          <>
          <div className="p-3.5 rounded-2xl bg-gradient-to-r from-blue-900/40 via-indigo-900/40 to-slate-900 border border-blue-500/30 space-y-2">
            <div className="flex items-center justify-between text-xs font-semibold text-blue-300">
              <span className="flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-yellow-300" />
                <span>Instant Demo Access</span>
              </span>
              <span className="text-[10px] text-slate-400 font-mono">1-Click</span>
            </div>
            <button
              type="button"
              onClick={handleDemoSignIn}
              disabled={demoLoading || loading}
              className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-xs font-bold text-white bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 shadow-md shadow-blue-500/30 transition-all active:scale-[0.98] disabled:opacity-60"
            >
              <ShieldCheck className="w-4 h-4 text-emerald-300" />
              <span>{demoLoading ? 'Authenticating Admin...' : '1-Click Demo Super Admin Sign-In'}</span>
            </button>
          </div>

          <div className="relative flex py-1 items-center">
            <div className="flex-grow border-t border-slate-800" />
            <span className="flex-shrink mx-3 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
              Or Sign In with Email
            </span>
            <div className="flex-grow border-t border-slate-800" />
          </div>
          </>
          )}

          {error && (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                Admin Email Address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@apnaspace.example"
                  className="w-full pl-10 pr-3 py-2.5 bg-slate-800/80 border border-slate-700 rounded-xl text-xs text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500/40 focus:border-blue-500 transition"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-10 pr-10 py-2.5 bg-slate-800/80 border border-slate-700 rounded-xl text-xs text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500/40 focus:border-blue-500 transition"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading || demoLoading}
              className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-xs font-bold text-white bg-blue-600 hover:bg-blue-500 shadow-md shadow-blue-600/30 transition active:scale-[0.98] disabled:opacity-60"
            >
              <span>{loading ? 'Verifying Admin...' : 'Sign In as Super Admin'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <div className="pt-2 text-center text-xs text-slate-400">
            <Link
              href="/login"
              className="hover:text-blue-400 transition"
            >
              Looking for Resident or Owner portal? <span className="text-blue-400 underline font-semibold">Switch Portal</span>
            </Link>
          </div>
        </div>

        {/* Security watermark */}
        <div className="text-center text-[11px] text-slate-500">
          <span>Protected by ApnaSpace Enterprise JWT • Role Enforcement • Tamper Auditing</span>
        </div>
      </div>
    </div>
  );
}

export default function AdminLoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#101B35]" />}>
      <AdminLoginForm />
    </Suspense>
  );
}
