'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Logo } from '@/components/ui/Logo';
import {
  Building2,
  Check,
  HelpCircle,
  ShieldCheck,
  Zap,
  Sparkles,
  ArrowRight,
  ChevronDown,
  ChevronUp,
  CreditCard,
  Lock,
} from 'lucide-react';

const PLANS = [
  {
    name: 'Starter',
    tagline: 'Best for single independent PGs and homestays',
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
    ctaText: 'Start 14-Day Free Trial',
    ctaLink: '/login?role=owner',
  },
  {
    name: 'Growth',
    tagline: 'The complete OS for high-occupancy PGs & hostels',
    monthlyPrice: 2499,
    annualPrice: 1999,
    badge: 'Most Popular',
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
    ctaText: 'Get Started with Growth',
    ctaLink: '/login?role=owner',
  },
  {
    name: 'Enterprise / Multi-Branch',
    tagline: 'For co-living chains, student hostels & multi-property owners',
    monthlyPrice: 5999,
    annualPrice: 4799,
    badge: 'Scale Fast',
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
    ctaText: 'Contact Sales',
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
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A] font-sans selection:bg-[#1F4B99] selection:text-white">
      {/* Navigation Header */}
      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-3.5">
          <Link href="/" className="flex items-center">
            <Logo height={36} />
          </Link>

          <nav className="hidden lg:flex items-center gap-7 text-sm font-medium text-slate-600">
            <Link href="/" className="hover:text-[#1F4B99] transition">Home</Link>
            <Link href="/find-pg" className="hover:text-[#1F4B99] transition">Find PG</Link>
            <Link href="/cities" className="hover:text-[#1F4B99] transition">Cities</Link>
            <Link href="/owner" className="hover:text-[#1F4B99] transition">For Owners</Link>
            <Link href="/pricing" className="text-[#1F4B99] font-semibold">Pricing</Link>
          </nav>

          <div className="flex items-center gap-3">
            <Link
              href="/login"
              className="text-sm font-semibold text-slate-700 hover:text-[#1F4B99] px-3 py-2 transition"
            >
              Sign In
            </Link>
            <Link
              href="/login?role=owner"
              className="inline-flex items-center justify-center rounded-xl bg-[#1F4B99] px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-[#163875] transition"
            >
              Get Started
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Header */}
      <section className="pt-16 pb-12 px-6 text-center max-w-4xl mx-auto">
        <div className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-[#EEF4FF] px-4 py-1 text-xs font-semibold text-[#1F4B99] mb-4">
          <Sparkles className="h-3.5 w-3.5" />
          <span>Transparent SaaS Pricing for Modern PG &amp; Hostel Operators</span>
        </div>
        <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight text-[#0F172A] mb-4">
          Simple, Predictable Plans for Every PG Size
        </h1>
        <p className="text-lg text-slate-600 max-w-2xl mx-auto mb-8">
          Manage beds, automate rent collections, verify resident KYC, and streamline operations with zero hidden charges.
        </p>

        {/* Monthly / Annual Toggle */}
        <div className="inline-flex items-center gap-3 p-1.5 bg-slate-200/80 rounded-2xl shadow-inner">
          <button
            type="button"
            onClick={() => setAnnualBilling(false)}
            className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition ${
              !annualBilling
                ? 'bg-white text-[#0F172A] shadow-xs'
                : 'text-slate-600 hover:text-[#0F172A]'
            }`}
          >
            Monthly Billing
          </button>
          <button
            type="button"
            onClick={() => setAnnualBilling(true)}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition ${
              annualBilling
                ? 'bg-[#1F4B99] text-white shadow-xs'
                : 'text-slate-600 hover:text-[#0F172A]'
            }`}
          >
            <span>Annual Billing</span>
            <span className="text-[10px] bg-emerald-500 text-white font-bold px-2 py-0.5 rounded-full uppercase tracking-wider">
              Save 20%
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
                className={`relative flex flex-col justify-between rounded-3xl p-8 transition-all ${
                  plan.popular
                    ? 'bg-white border-2 border-[#1F4B99] shadow-xl shadow-blue-900/5 ring-4 ring-blue-500/10'
                    : 'bg-white border border-slate-200 shadow-sm hover:shadow-md'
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
        <div className="rounded-3xl bg-gradient-to-r from-[#1F4B99] to-[#163875] p-10 sm:p-14 text-white text-center shadow-xl">
          <h2 className="text-3xl sm:text-4xl font-extrabold mb-4">
            Ready to Automate Your PG Operations?
          </h2>
          <p className="text-blue-100 max-w-xl mx-auto text-sm sm:text-base mb-8">
            Join hundreds of PG and hostel owners across Bengaluru, Hyderabad, Pune, and Delhi NCR using ApnaSpace.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link
              href="/login?role=owner"
              className="w-full sm:w-auto px-8 py-3.5 rounded-xl bg-white text-[#1F4B99] font-bold text-sm hover:bg-blue-50 shadow-md transition"
            >
              Start Free Trial Now
            </Link>
            <Link
              href="/find-pg"
              className="w-full sm:w-auto px-8 py-3.5 rounded-xl bg-blue-800/60 text-white font-semibold text-sm hover:bg-blue-800 border border-blue-400/30 transition"
            >
              Explore Public Discovery
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-white py-12 px-6 text-xs text-slate-500">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-3">
            <Logo height={28} />
            <span>— © 2026 ApnaSpace Technologies Pvt Ltd. All rights reserved.</span>
          </div>
          <div className="flex items-center gap-6">
            <Link href="/terms" className="hover:text-[#1F4B99] transition">Terms of Service</Link>
            <Link href="/privacy" className="hover:text-[#1F4B99] transition">Privacy Policy</Link>
            <Link href="/pricing" className="hover:text-[#1F4B99] transition">Pricing</Link>
            <Link href="/login" className="hover:text-[#1F4B99] transition">Sign In</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
