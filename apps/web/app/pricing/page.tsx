'use client';

import { useState } from 'react';
import Link from 'next/link';
import { MarketingShell } from '@/components/layout/MarketingShell';
import {
  Building2,
  Check,
  HelpCircle,
  ShieldCheck,
  Zap,
  ArrowRight,
  ChevronDown,
  ChevronUp,
  CreditCard,
  Lock,
} from 'lucide-react';

const PLANS = [
  {
    name: 'Starter',
    tagline: 'One property, up to 30 beds',
    monthlyPrice: 999,
    annualPrice: 799,
    badge: null,
    beds: 'Up to 30 Beds',
    popular: false,
    features: [
      'Digital Resident Directory',
      'Automated Rent Due Reminders (SMS/WhatsApp)',
      'UPI & Bank QR Code Receipts',
      'Room & Bed Allocation Grid',
      'Basic Maintenance Ticket Tracking',
      'Export Invoices to Excel/PDF',
      'Standard Email Support',
    ],
    ctaText: 'Start 14-day trial',
    ctaLink: '/login?role=owner',
  },
  {
    name: 'Growth',
    tagline: 'Full operations for a busy PG or hostel',
    monthlyPrice: 2499,
    annualPrice: 1999,
    badge: 'Common choice',
    beds: 'Up to 150 Beds',
    popular: true,
    features: [
      'Everything in Starter, plus:',
      'Paperless Aadhaar / Passport KYC Verification',
      'Digital eSign Tenancy Agreements',
      'Automated Payment Gateway Integration',
      'Real-Time Occupancy Analytics & Revenue Reports',
      'Mess, Meal Attendance & Inventory Management',
      'Staff Role Management (Manager & Caretakers)',
      'Custom Branded Resident Portal',
      'Priority WhatsApp & Phone Support',
    ],
    ctaText: 'Start with Growth',
    ctaLink: '/login?role=owner',
  },
  {
    name: 'Enterprise',
    tagline: 'Multiple properties or 150+ beds',
    monthlyPrice: 5999,
    annualPrice: 4799,
    badge: null,
    beds: 'Unlimited Beds & Branches',
    popular: false,
    features: [
      'Everything in Growth, plus:',
      'Multi-Property Central Super Admin Console',
      'Custom Subdomain / Custom Domain with SSL',
      'Biometric & Smart Lock Hardware Integration',
      'Dedicated Relationship Manager',
      'Custom Accounting & Tally/ERP Webhooks',
      '99.9% Uptime SLA & Custom Data Backup',
      'Onboarding Support & On-site Staff Training',
    ],
    ctaText: 'Talk to us',
    ctaLink: '/login?role=owner',
  },
];

const FAQS = [
  {
    q: 'Can I try ApnaSpace for free before subscribing?',
    a: 'Yes! Every new PG or hostel operator gets a full 14-day free trial with access to all Growth plan features. No credit card required.',
  },
  {
    q: 'How does payment collection work?',
    a: 'Residents can pay their rent, electricity bills, and security deposits directly through the resident portal using UPI (Google Pay, PhonePe, Paytm), Net Banking, or Debit/Credit cards. Funds settle automatically into your registered bank account.',
  },
  {
    q: 'What happens if our bed capacity increases during the year?',
    a: 'You can upgrade your plan or add additional bed blocks at any time. Billing will be prorated automatically based on your billing cycle.',
  },
  {
    q: 'Do residents need to pay anything to use ApnaSpace?',
    a: 'No, the resident portal and mobile experience is 100% free for all your registered residents.',
  },
  {
    q: 'Can I import existing residents from Excel or another software?',
    a: 'Absolutely. We provide a one-click CSV/Excel importer that loads all your active residents, room numbers, security deposits, and pending dues in minutes.',
  },
];

export default function PricingPage() {
  const [annualBilling, setAnnualBilling] = useState(true);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  return (
    <MarketingShell activeNav="pricing">
      {/* Hero Header */}
      <section className="mx-auto max-w-3xl px-6 pb-12 pt-14 text-center">
        <h1 className="text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
          Pricing for PG owners
        </h1>
        <p className="text-lead mx-auto mt-4 max-w-xl">
          Monthly subscription by bed count. Residents use the app at no cost. No commission on rent
          you collect offline.
        </p>

        {/* Monthly / Annual Toggle */}
        <div className="mt-8 inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-100 p-1">
          <button
            type="button"
            onClick={() => setAnnualBilling(false)}
            className={`rounded-md px-4 py-2 text-sm font-medium transition ${
              !annualBilling ? 'bg-white text-ink shadow-subtle' : 'text-slate-600 hover:text-ink'
            }`}
          >
            Monthly
          </button>
          <button
            type="button"
            onClick={() => setAnnualBilling(true)}
            className={`flex items-center gap-2 rounded-md px-4 py-2 text-sm font-medium transition ${
              annualBilling ? 'bg-brand text-white' : 'text-slate-600 hover:text-ink'
            }`}
          >
            <span>Annual</span>
            <span className="rounded-md bg-white/20 px-1.5 py-0.5 text-[10px] font-medium">
              −20%
            </span>
          </button>
        </div>
      </section>

      {/* Pricing Cards Grid */}
      <section className="max-w-7xl mx-auto px-6 pb-20">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 items-stretch">
          {PLANS.map((plan) => {
            const price = annualBilling ? plan.annualPrice : plan.monthlyPrice;
            return (
              <div
                key={plan.name}
                className={`relative flex flex-col justify-between rounded-2xl border p-8 transition ${
                  plan.popular
                    ? 'border-brand bg-white shadow-card'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                {plan.badge && (
                  <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 bg-[#1F4B99] text-white text-[11px] font-bold px-3 py-1 rounded-full uppercase tracking-wider shadow-sm">
                    {plan.badge}
                  </div>
                )}

                <div>
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="text-xl font-bold text-[#0F172A]">{plan.name}</h3>
                    <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-slate-100 text-slate-700">
                      {plan.beds}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 min-h-[36px] mb-6">{plan.tagline}</p>

                  <div className="flex items-baseline gap-1 mb-6">
                    <span className="text-4xl font-extrabold text-[#0F172A]">₹{price.toLocaleString('en-IN')}</span>
                    <span className="text-sm font-medium text-slate-500">/ month</span>
                  </div>

                  <Link
                    href={plan.ctaLink}
                    className={`w-full py-3 px-4 rounded-xl text-center text-sm font-semibold transition flex items-center justify-center gap-2 mb-8 ${
                      plan.popular
                        ? 'bg-[#1F4B99] text-white hover:bg-[#163875] shadow-md shadow-blue-900/10'
                        : 'bg-slate-100 text-[#0F172A] hover:bg-slate-200'
                    }`}
                  >
                    <span>{plan.ctaText}</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>

                  <div className="border-t border-slate-100 pt-6">
                    <p className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-4">
                      What&apos;s Included:
                    </p>
                    <ul className="space-y-3">
                      {plan.features.map((feat) => (
                        <li key={feat} className="flex items-start gap-2.5 text-xs text-slate-600">
                          <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="mt-8 pt-4 border-t border-slate-100 text-center">
                  <span className="text-[11px] text-slate-400">Cancel or switch plans anytime</span>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Trust & Security Banner */}
      <section className="bg-white border-y border-slate-200 py-12 px-6 mb-20">
        <div className="max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-4 gap-6 text-center">
          <div className="p-4">
            <div className="w-12 h-12 rounded-2xl bg-[#EEF4FF] text-[#1F4B99] flex items-center justify-center mx-auto mb-3">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <h4 className="font-bold text-sm text-[#0F172A] mb-1">Bank-Grade Encryption</h4>
            <p className="text-xs text-slate-500">All payment records &amp; tenant documents are AES-256 encrypted.</p>
          </div>
          <div className="p-4">
            <div className="w-12 h-12 rounded-2xl bg-[#EEF4FF] text-[#1F4B99] flex items-center justify-center mx-auto mb-3">
              <Zap className="w-6 h-6" />
            </div>
            <h4 className="font-bold text-sm text-[#0F172A] mb-1">Instant Onboarding</h4>
            <p className="text-xs text-slate-500">Upload your existing resident list and go live within 15 minutes.</p>
          </div>
          <div className="p-4">
            <div className="w-12 h-12 rounded-2xl bg-[#EEF4FF] text-[#1F4B99] flex items-center justify-center mx-auto mb-3">
              <CreditCard className="w-6 h-6" />
            </div>
            <h4 className="font-bold text-sm text-[#0F172A] mb-1">Zero Hidden Fees</h4>
            <p className="text-xs text-slate-500">Fixed software subscription. No surprise percentage cuts on cash rent.</p>
          </div>
          <div className="p-4">
            <div className="w-12 h-12 rounded-2xl bg-[#EEF4FF] text-[#1F4B99] flex items-center justify-center mx-auto mb-3">
              <Lock className="w-6 h-6" />
            </div>
            <h4 className="font-bold text-sm text-[#0F172A] mb-1">Role-Based Security</h4>
            <p className="text-xs text-slate-500">Strict separation between Owner, Manager, Staff, and Resident portals.</p>
          </div>
        </div>
      </section>

      {/* FAQ Accordion */}
      <section className="max-w-4xl mx-auto px-6 pb-24">
        <div className="text-center mb-12">
          <h2 className="text-3xl font-bold text-[#0F172A] mb-3">Frequently Asked Questions</h2>
          <p className="text-sm text-slate-500">Everything you need to know about ApnaSpace subscriptions and billing</p>
        </div>

        <div className="space-y-4">
          {FAQS.map((faq, i) => (
            <div
              key={faq.q}
              className="bg-white border border-slate-200 rounded-2xl overflow-hidden transition"
            >
              <button
                type="button"
                onClick={() => setOpenFaq(openFaq === i ? null : i)}
                className="w-full flex items-center justify-between p-5 text-left font-semibold text-sm text-[#0F172A] hover:bg-slate-50 transition"
              >
                <span>{faq.q}</span>
                {openFaq === i ? (
                  <ChevronUp className="w-4 h-4 text-slate-400 shrink-0 ml-4" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-slate-400 shrink-0 ml-4" />
                )}
              </button>
              {openFaq === i && (
                <div className="px-5 pb-5 text-xs sm:text-sm text-slate-600 border-t border-slate-100 pt-3 leading-relaxed">
                  {faq.a}
                </div>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* CTA Footer Card */}
      <section className="max-w-6xl mx-auto px-6 pb-20">
        <div className="rounded-2xl border border-slate-200 bg-slate-900 p-10 text-center text-white sm:p-12">
          <h2 className="text-2xl font-semibold sm:text-3xl">Try it on your property first.</h2>
          <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-slate-400">
            14-day trial on Growth features. You can switch plans or cancel before billing starts.
          </p>
          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link href="/register" className="btn-primary w-full sm:w-auto !bg-white !text-brand hover:!bg-slate-100">
              List your PG
            </Link>
            <Link
              href="/login?role=owner"
              className="w-full rounded-lg border border-slate-600 px-6 py-2.5 text-sm font-medium text-white hover:bg-slate-800 sm:w-auto"
            >
              Owner sign in
            </Link>
          </div>
        </div>
      </section>

    </MarketingShell>
  );
}
