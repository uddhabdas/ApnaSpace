'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowLeft, Check } from 'lucide-react';
import { Logo } from '@/components/ui/Logo';

interface AuthLayoutProps {
  children: React.ReactNode;
  title: string;
  subtitle: string;
  backHref?: string;
  backLabel?: string;
}

const TRUST_POINTS = [
  'Residents pay rent by UPI and keep receipts in one place.',
  'Owners track beds, dues, and move-ins without spreadsheets.',
  'KYC and stay details stay with the PG—not buried in WhatsApp.',
];

export function AuthLayout({
  children,
  title,
  subtitle,
  backHref = '/',
  backLabel = 'Back',
}: AuthLayoutProps) {
  return (
    <div className="flex min-h-screen flex-col bg-slate-50 lg:flex-row">
      <aside className="hidden border-r border-slate-800 bg-slate-900 px-10 py-12 text-white lg:flex lg:w-[42%] xl:w-[40%] lg:flex-col">
        <div className="flex items-center justify-between">
          <Link href="/">
            <Logo theme="dark" height={36} priority />
          </Link>
          <Link
            href={backHref}
            className="inline-flex items-center gap-1.5 text-sm text-slate-400 transition hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" />
            {backLabel}
          </Link>
        </div>

        <div className="my-auto max-w-md py-16">
          <h2 className="text-2xl font-semibold leading-snug tracking-tight xl:text-[1.75rem]">
            PG living runs smoother when rent, rooms, and records match.
          </h2>
          <p className="mt-4 text-sm leading-relaxed text-slate-400">
            ApnaSpace is built for paying-guest and hostel operators in India—and the people who
            stay with them.
          </p>
          <ul className="mt-8 space-y-4 border-t border-slate-800 pt-8">
            {TRUST_POINTS.map((line) => (
              <li key={line} className="flex gap-3 text-sm text-slate-300">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-brand-300" strokeWidth={2.5} />
                <span>{line}</span>
              </li>
            ))}
          </ul>
        </div>

        <p className="text-xs text-slate-500">© {new Date().getFullYear()} ApnaSpace</p>
      </aside>

      <div className="flex flex-1 flex-col px-4 py-6 sm:px-8 md:py-10">
        <div className="flex items-center justify-between border-b border-slate-200 pb-5 lg:hidden">
          <Link href="/">
            <Logo height={32} priority />
          </Link>
          <Link
            href={backHref}
            className="flex items-center gap-1 text-sm font-medium text-slate-600 hover:text-brand"
          >
            <ArrowLeft className="h-4 w-4" />
            {backLabel}
          </Link>
        </div>

        <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-6">
          <header className="mb-8">
            <h1 className="text-2xl font-semibold tracking-tight text-ink sm:text-[1.65rem]">
              {title}
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">{subtitle}</p>
          </header>
          {children}
        </div>

        <footer className="mx-auto w-full max-w-md pb-2 text-center text-xs text-slate-500">
          <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1">
            <Link href="/terms" className="hover:text-brand">
              Terms
            </Link>
            <Link href="/privacy" className="hover:text-brand">
              Privacy
            </Link>
            <Link href="/pricing" className="hover:text-brand">
              Pricing
            </Link>
          </div>
        </footer>
      </div>
    </div>
  );
}