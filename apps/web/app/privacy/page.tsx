import Link from 'next/link';
import { Building2, ShieldCheck, ArrowLeft, Lock } from 'lucide-react';
import { Logo } from '@/components/ui/Logo';

export default function PrivacyPolicyPage() {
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
            <Lock className="w-3.5 h-3.5" />
            <span>Privacy &amp; Data Protection</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[#0F172A] mb-2">
            Privacy Policy
          </h1>
          <p className="text-xs text-slate-500">
            Last updated: October 2026 • Compliant with Information Technology (Reasonable Security Practices and Procedures and Sensitive Personal Data or Information) Rules
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-3xl p-8 sm:p-12 shadow-xs space-y-8 text-sm text-slate-600 leading-relaxed">
          <section className="space-y-3">
            <h2 className="text-base font-bold text-[#0F172A]">1. Introduction</h2>
            <p>
              ApnaSpace Technologies Pvt Ltd (&quot;ApnaSpace&quot;, &quot;we&quot;, &quot;our&quot;, or &quot;us&quot;) is committed to protecting your privacy and treating your personal information with high standards of security. This Privacy Policy details how we collect, use, process, and protect your information when you visit our website, utilize our SaaS platform, or access our resident portals.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-base font-bold text-[#0F172A]">2. Information We Collect</h2>
            <p>We collect the following categories of data depending on your interaction with the platform:</p>
            <ul className="list-disc pl-5 space-y-2">
              <li>
                <strong>Identity and Contact Data:</strong> Name, verified mobile number, email address, date of birth, emergency contact numbers, and parent/guardian contact information for student residents.
              </li>
              <li>
                <strong>KYC and Verification Data:</strong> Government ID scans (masked Aadhaar, Passport, PAN card, Voter ID), photograph, college or employment verification credentials as submitted for tenancy onboarding.
              </li>
              <li>
                <strong>Financial &amp; Transaction Data:</strong> Rent payment status, transaction reference IDs, security deposit amounts, invoice history, and bank account/UPI identifiers for refund settlements. We do not store raw credit card numbers or UPI MPINs.
              </li>
              <li>
                <strong>Technical &amp; Device Data:</strong> IP addresses, browser user agent, device operating system, session cookies, and login audit logs for intrusion prevention and security monitoring.
              </li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-base font-bold text-[#0F172A]">3. How We Use Your Information</h2>
            <p>Your information is processed strictly for legitimate operational purposes:</p>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>To create and administer your authenticated portal account.</li>
              <li>To issue digital rent invoices and process secure online payments.</li>
              <li>To deliver real-time notifications, rent reminders, and emergency alerts via SMS, WhatsApp, and push notifications.</li>
              <li>To maintain compliance with local police verification requirements for hostel/PG occupants.</li>
              <li>To prevent fraud, token abuse, brute-force login attempts, and unauthorized portal tampering.</li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-base font-bold text-[#0F172A]">4. Data Sharing &amp; Disclosures</h2>
            <p>
              We do not sell, rent, or trade your personal data to third-party advertisers. Data is shared exclusively under the following strict conditions:
            </p>
            <ul className="list-disc pl-5 space-y-1.5">
              <li><strong>With Property Operators:</strong> Your assigned PG owner and managers receive access to your tenancy stay details, payment records, and KYC documents necessary for lease management.</li>
              <li><strong>With Payment Providers:</strong> Regulated payment gateways (such as Razorpay or UPI aggregators) receive required transaction parameters to execute payments safely.</li>
              <li><strong>With Law Enforcement:</strong> We may disclose data if legally required by an official court order or statutory investigative authority under Indian law.</li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-base font-bold text-[#0F172A]">5. Data Security Standards</h2>
            <p>
              ApnaSpace enforces robust technical and physical safeguards:
            </p>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>All web traffic is encrypted in transit using TLS 1.3.</li>
              <li>Sensitive personal identifiers and passwords are cryptographically hashed using Argon2id.</li>
              <li>Session tokens utilize secure, HttpOnly, SameSite cookies with automatic token rotation.</li>
              <li>Database storage resides in secure ISO 27001-certified Indian data centres.</li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-base font-bold text-[#0F172A]">6. Data Retention &amp; Rights</h2>
            <p>
              We retain personal data for the duration of the resident&apos;s active stay and for a statutory period following checkout as mandated by tax, billing, and tenancy regulations. You may request data access, rectification, or profile erasure by contacting our Grievance Officer.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-base font-bold text-[#0F172A]">7. Grievance Redressal</h2>
            <p>
              In accordance with the Information Technology Act 2000 and the rules made thereunder, the contact details of our Grievance Redressal Officer are:
            </p>
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1">
              <p className="font-bold text-[#0F172A]">Grievance Officer: Mr. Rohan Verma</p>
              <p>Email: grievance@apnaspace.app</p>
              <p>Address: ApnaSpace Technologies Pvt Ltd, 4th Floor, Innovation Hub, Koramangala, Bengaluru 560034</p>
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
