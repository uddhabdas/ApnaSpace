'use client';

import React from 'react';
import Link from 'next/link';
import {
  Building2,
  ShieldCheck,
  CheckCircle2,
  Users,
  Key,
  Star,
  Sparkles,
  ArrowLeft,
} from 'lucide-react';
import { Logo } from '@/components/ui/Logo';

interface AuthLayoutProps {
  children: React.ReactNode;
  title: string;
  subtitle: string;
  backHref?: string;
  backLabel?: string;
}

export function AuthLayout({
  children,
  title,
  subtitle,
  backHref = '/',
  backLabel = 'Back to Home',
}: AuthLayoutProps) {
  return (
    <div className="min-h-screen bg-surface flex flex-col lg:flex-row font-sans selection:bg-brand selection:text-white">
      {/* Subtle Glassmorphism Branding Panel (Desktop) */}
      <aside className="hidden lg:flex lg:w-[42%] xl:w-[40%] bg-navy text-white p-10 xl:p-12 flex-col justify-between shrink-0">
        <div>
          <Link href="/" className="inline-flex items-center">
            <Logo theme="dark" height={34} priority />
          </Link>
        </div>

        <div className="space-y-6 max-w-md">
          <div className="rounded-2xl bg-white/10 backdrop-blur-md border border-white/15 p-6 shadow-float space-y-4">
            <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-white/10 text-[11px] font-semibold text-blue-100">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-300" />
              <span>Multi-Tenant PG &amp; Co-Living OS</span>
            </div>
            <h2 className="font-serif text-3xl font-normal tracking-[-0.02em] leading-snug text-white">
              Structured operations for <em className="italic text-[#DBEAFE]">owners, managers,</em> and residents.
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              Manage beds, automated rent billing, KYC verification, and live occupancy from one unified workspace.
            </p>
            <div className="grid grid-cols-2 gap-3 pt-2 border-t border-white/10 text-xs">
              <div className="flex items-center gap-2 text-slate-200">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>Automated Invoicing</span>
              </div>
              <div className="flex items-center gap-2 text-slate-200">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>Tenant Isolation</span>
              </div>
            </div>
          </div>
        </div>

        <div className="text-xs text-slate-400">
          ApnaSpace Technologies Pvt Ltd • Enterprise SaaS
        </div>
      </aside>

      {/* Main Form Column */}
      <div className="flex-1 flex flex-col justify-between p-4 sm:p-8 md:p-12 overflow-y-auto">
        {/* Top Header */}
        <div className="w-full max-w-md mx-auto flex items-center justify-between pb-6 mb-4 border-b border-surface-border">
          <Link href="/" className="flex items-center lg:hidden">
            <Logo theme="light" height={32} priority />
          </Link>
          <span className="hidden lg:inline-block text-xs font-semibold text-ink-muted">
            Secure Portal Access
          </span>
          <Link
            href={backHref}
            className="text-xs font-semibold text-ink-muted hover:text-brand flex items-center gap-1 transition"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>{backLabel}</span>
          </Link>
        </div>

        {/* Centered Auth Card Container */}
        <div className="w-full max-w-md mx-auto my-auto py-4">
          <div className="mb-6 text-center sm:text-left">
            <h1 className="font-serif text-3xl sm:text-4xl font-normal tracking-[-0.02em] text-ink">
              {title}
            </h1>
            <p className="text-xs sm:text-sm text-ink-muted mt-1.5">{subtitle}</p>
          </div>

          {/* Form Content */}
          {children}
        </div>

        {/* Mobile / Shared Footer */}
        <div className="pt-8 text-center text-xs text-slate-400">
          <div className="flex items-center justify-center gap-4 text-slate-500 mb-2">
            <Link href="/terms" className="hover:text-brand transition">Terms</Link>
            <span>•</span>
            <Link href="/privacy" className="hover:text-brand transition">Privacy</Link>
            <span>•</span>
            <Link href="/pricing" className="hover:text-brand transition">Pricing</Link>
            <span>•</span>
            <a href={`mailto:${process.env.NEXT_PUBLIC_SUPPORT_EMAIL || 'support@apnaspace.app'}`} className="hover:text-brand transition">Support</a>
          </div>
          <p>© 2026 ApnaSpace Technologies Pvt Ltd. All rights reserved.</p>
        </div>
      </div>
    </div>
  );
}
