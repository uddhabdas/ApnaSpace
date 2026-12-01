import Link from 'next/link';
import { Building2, ShieldCheck, ArrowLeft } from 'lucide-react';
import { Logo } from '@/components/ui/Logo';

export default function TermsPage() {
  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A] font-sans selection:bg-[#1F4B99] selection:text-white">
      {/* Navigation Header */}
      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-3.5">
          <Link href="/" className="flex items-center">
            <Logo height={34} />
          </Link>

          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-[#1F4B99] transition"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Home</span>
          </Link>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-6 py-12">
        <div className="mb-8">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 text-[#1F4B99] text-xs font-semibold mb-3">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Legal Documentation</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[#0F172A] mb-2">
            Terms of Service
          </h1>
          <p className="text-xs text-slate-500">
            Last updated: October 2026 • Effective Date: January 1, 2026
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-3xl p-8 sm:p-12 shadow-xs space-y-8 text-sm text-slate-600 leading-relaxed">
          <section className="space-y-3">
            <h2 className="text-base font-bold text-[#0F172A]">1. Agreement to Terms</h2>
            <p>
              These Terms of Service (&quot;Terms&quot;) constitute a legally binding agreement between you (&quot;User&quot;, &quot;Operator&quot;, or &quot;Resident&quot;) and ApnaSpace Technologies Pvt Ltd (&quot;ApnaSpace&quot;, &quot;we&quot;, &quot;us&quot;, or &quot;our&quot;), governing your access to and use of the ApnaSpace software-as-a-service platform, resident portal, websites, and associated mobile applications.
            </p>
            <p>
              By accessing or using our platform, you acknowledge that you have read, understood, and agreed to be bound by these Terms. If you do not agree to these Terms, you must not access or use ApnaSpace.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-base font-bold text-[#0F172A]">2. Platform Description &amp; User Roles</h2>
            <p>
              ApnaSpace provides property management software for paying guest (PG) accommodations, hostels, and co-living operators. The platform facilitates room inventory management, digital KYC verification, tenancy agreement generation, invoice distribution, payment processing, and resident ticket tracking.
            </p>
            <ul className="list-disc pl-5 space-y-1.5">
              <li><strong>PG Owners &amp; Operators:</strong> Responsible for verifying property ownership, setting accurate room rates, managing resident safety, and ensuring compliance with local municipal tenancy laws.</li>
              <li><strong>PG Managers &amp; Staff:</strong> Authorized by property owners to perform day-to-day administrative operations including bed allocations, inventory upkeep, and check-out inspections.</li>
              <li><strong>Residents:</strong> Individuals residing in properties operated through ApnaSpace. Residents use the portal to verify identity, pay rent, view digital rent receipts, and submit maintenance tickets.</li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-base font-bold text-[#0F172A]">3. Account Registration &amp; Security</h2>
            <p>
              Users must provide accurate, current, and complete registration information. You are solely responsible for maintaining the confidentiality of your account credentials, passwords, and verification OTPs. Any activity under your account will be deemed authorized by you.
            </p>
            <p>
              ApnaSpace employs multi-factor verification, rate limiting, and session rotation to protect accounts. Notify us immediately at support@apnaspace.app if you suspect unauthorized access.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-base font-bold text-[#0F172A]">4. Billing, Fees &amp; Payments</h2>
            <p>
              Operators agree to pay subscription fees in accordance with their selected plan (Starter, Growth, Enterprise). Subscriptions are billed in advance on a recurring monthly or annual basis. Failure to pay subscription fees may result in suspension of administrative access.
            </p>
            <p>
              For rent and security deposit transactions processed via integrated payment gateways (UPI, cards, net banking), transaction processing fees may apply as communicated during gateway activation. Rent payments flow directly from residents to the designated merchant account of the respective property operator.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-base font-bold text-[#0F172A]">5. Digital KYC &amp; Documentation</h2>
            <p>
              Residents agree to submit valid government-issued identification documents (e.g., Aadhaar card, PAN card, Passport, Voter ID) for KYC verification where mandated by property operators and local law enforcement regulations. ApnaSpace acts solely as a technical intermediary and does not warrant the physical suitability of any accommodation or tenant.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-base font-bold text-[#0F172A]">6. Limitation of Liability</h2>
            <p>
              To the maximum extent permitted by applicable Indian law (including the Information Technology Act, 2000), ApnaSpace shall not be liable for any indirect, incidental, special, consequential, or punitive damages arising out of property condition disputes, tenant-landlord disagreements, theft, damage, or unauthorized entry.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-base font-bold text-[#0F172A]">7. Governing Law &amp; Jurisdiction</h2>
            <p>
              These Terms shall be governed by and construed in accordance with the laws of India. Any disputes arising under or in connection with these Terms shall be subject to the exclusive jurisdiction of the competent courts in Bengaluru, Karnataka, India.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-base font-bold text-[#0F172A]">8. Contact Information</h2>
            <p>
              For any questions, legal notices, or feedback regarding these Terms, please contact our legal counsel at:
            </p>
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1">
              <p className="font-bold text-[#0F172A]">ApnaSpace Legal &amp; Compliance Team</p>
              <p>Email: legal@apnaspace.app</p>
              <p>Registered Office: Tech Park Plaza, Koramangala, Bengaluru, Karnataka 560034</p>
            </div>
          </section>
        </div>
      </main>

      <footer className="border-t border-slate-200 bg-white py-8 px-6 text-xs text-slate-500 text-center">
        <p>© 2026 ApnaSpace Technologies Pvt Ltd. All rights reserved.</p>
      </footer>
    </div>
  );
}
