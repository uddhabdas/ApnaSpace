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
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col lg:flex-row font-sans selection:bg-[#1F4B99] selection:text-white">
      {/* Left Brand Showcase Column (Desktop Only) */}
      <div className="hidden lg:flex lg:w-5/12 xl:w-1/2 bg-[#0F172A] text-white flex-col justify-between p-12 relative overflow-hidden">
        {/* Background Decorative Mesh Glow */}
        <div className="absolute -top-32 -left-32 w-96 h-96 bg-[#1F4B99]/30 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-32 -right-32 w-96 h-96 bg-blue-600/20 rounded-full blur-3xl pointer-events-none" />

        {/* Top Logo & Back Link */}
        <div className="relative z-10 flex items-center justify-between">
          <Link href="/" className="flex items-center group">
            <Logo theme="dark" height={40} priority />
          </Link>

          <Link
            href={backHref}
            className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-white transition bg-slate-800/60 px-3 py-1.5 rounded-full border border-slate-700/60"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>{backLabel}</span>
          </Link>
        </div>

        {/* Center Marketing Headline & Lifestyle Visual */}
        <div className="relative z-10 my-auto py-10 space-y-8 max-w-lg">
          <div className="inline-flex items-center gap-2 rounded-full border border-blue-400/30 bg-blue-500/10 px-3.5 py-1 text-xs font-semibold text-blue-300">
            <Sparkles className="w-3.5 h-3.5 text-blue-400" />
            <span>Multi-Tenant Co-Living &amp; Hostel Platform</span>
          </div>

          <h2 className="text-3xl xl:text-4xl font-extrabold tracking-tight leading-tight text-white">
            Smart, Secure PG &amp; Hostel Living, <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-indigo-300">Simplified.</span>
          </h2>

          <p className="text-sm text-slate-300 leading-relaxed">
            From seamless mobile OTP resident onboarding to automated rent collections and multi-branch management — ApnaSpace powers modern accommodation living.
          </p>

          {/* Testimonial / Trust Card */}
          <div className="p-5 rounded-2xl bg-slate-800/70 border border-slate-700/80 shadow-lg backdrop-blur-sm space-y-3">
            <div className="flex items-center gap-1 text-amber-400">
              {[...Array(5)].map((_, i) => (
                <Star key={i} className="w-4 h-4 fill-amber-400 text-amber-400" />
              ))}
              <span className="text-xs font-bold text-slate-200 ml-2">4.9 / 5.0 Rating</span>
            </div>
            <p className="text-xs text-slate-300 italic">
              &quot;Switching to ApnaSpace cut down our rent follow-ups to zero. Our residents love paying rent through the portal, and onboarding takes under two minutes.&quot;
            </p>
            <div className="flex items-center gap-2.5 pt-1">
              <div className="w-7 h-7 rounded-full bg-blue-600 text-white flex items-center justify-center font-bold text-xs">
                V
              </div>
              <div>
                <p className="text-xs font-bold text-white leading-none">Vikram Malhotra</p>
                <p className="text-[10px] text-slate-400 mt-0.5">Operator of Demo PG Alpha, Hyderabad</p>
              </div>
            </div>
          </div>

          {/* Value Badges */}
          <div className="grid grid-cols-3 gap-3 pt-2">
            <div className="p-3 rounded-xl bg-slate-800/40 border border-slate-700/50">
              <p className="text-lg font-bold text-white">50k+</p>
              <p className="text-[11px] text-slate-400">Happy Residents</p>
            </div>
            <div className="p-3 rounded-xl bg-slate-800/40 border border-slate-700/50">
              <p className="text-lg font-bold text-white">450+</p>
              <p className="text-[11px] text-slate-400">Verified Properties</p>
            </div>
            <div className="p-3 rounded-xl bg-slate-800/40 border border-slate-700/50">
              <p className="text-lg font-bold text-white">99.9%</p>
              <p className="text-[11px] text-slate-400">Uptime SLA</p>
            </div>
          </div>
        </div>

        {/* Footer info */}
        <div className="relative z-10 flex items-center justify-between text-xs text-slate-400 pt-6 border-t border-slate-800/80">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            <span>256-Bit SSL Encrypted Session</span>
          </div>
          <span>© 2026 ApnaSpace</span>
        </div>
      </div>

      {/* Right Form Column (Desktop & Mobile) */}
      <div className="flex-1 flex flex-col justify-between p-4 sm:p-8 md:p-12 overflow-y-auto">
        {/* Mobile Top Header */}
        <div className="lg:hidden flex items-center justify-between pb-6 mb-4 border-b border-slate-200">
          <Link href="/" className="flex items-center group">
            <Logo theme="light" height={34} priority />
          </Link>
          <Link
            href={backHref}
            className="text-xs font-semibold text-slate-600 hover:text-[#1F4B99] flex items-center gap-1 transition"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>{backLabel}</span>
          </Link>
        </div>

        {/* Centered Auth Card Container */}
        <div className="w-full max-w-md mx-auto my-auto py-4">
          <div className="mb-6 text-center sm:text-left">
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#0F172A]">
              {title}
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-1.5">{subtitle}</p>
          </div>

          {/* Form Content */}
          {children}
        </div>

        {/* Mobile / Shared Footer */}
        <div className="pt-8 text-center text-xs text-slate-400">
          <div className="flex items-center justify-center gap-4 text-slate-500 mb-2">
            <Link href="/terms" className="hover:text-[#1F4B99] transition">Terms</Link>
            <span>•</span>
            <Link href="/privacy" className="hover:text-[#1F4B99] transition">Privacy</Link>
            <span>•</span>
            <Link href="/pricing" className="hover:text-[#1F4B99] transition">Pricing</Link>
            <span>•</span>
            <a href={`mailto:${process.env.NEXT_PUBLIC_SUPPORT_EMAIL || 'support@apnaspace.app'}`} className="hover:text-[#1F4B99] transition">Support</a>
          </div>
          <p>© 2026 ApnaSpace Technologies Pvt Ltd. All rights reserved.</p>
        </div>
      </div>
    </div>
  );
}
