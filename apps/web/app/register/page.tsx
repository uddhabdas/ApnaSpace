'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Building2,
  Users,
  CheckCircle2,
  Sparkles,
  ArrowRight,
  ShieldCheck,
  Mail,
  Phone,
  User,
  MapPin,
  Bed,
} from 'lucide-react';
import { AuthLayout } from '@/components/auth/AuthLayout';
import { AuthCard } from '@/components/auth/AuthCard';
import { FormField } from '@/components/auth/FormField';
import { MobileNumberInput } from '@/components/auth/MobileNumberInput';
import { AuthSubmitButton } from '@/components/auth/AuthSubmitButton';
import { AuthErrorMessage } from '@/components/auth/AuthErrorMessage';
import { AuthSuccessMessage } from '@/components/auth/AuthSuccessMessage';

export default function RegisterPage() {
  const router = useRouter();
  const [accountType, setAccountType] = useState<'owner' | 'resident'>('owner');

  // PG Owner onboarding inquiry state
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [mobileNumber, setMobileNumber] = useState('');
  const [propertyName, setPropertyName] = useState('');
  const [city, setCity] = useState('Bengaluru');
  const [approxBeds, setApproxBeds] = useState('50');
  const [agreeTerms, setAgreeTerms] = useState(false);

  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const handleSubmitOwnerInquiry = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    if (!fullName.trim()) {
      setErrorMessage('Please enter your full name');
      return;
    }
    if (!email.trim() || !email.includes('@')) {
      setErrorMessage('Please enter a valid business email');
      return;
    }
    if (mobileNumber.length < 10) {
      setErrorMessage('Please enter a valid 10-digit mobile number');
      return;
    }
    if (!propertyName.trim()) {
      setErrorMessage('Please enter your PG or Hostel name');
      return;
    }
    if (!agreeTerms) {
      setErrorMessage('Please agree to the Terms of Service and Privacy Policy');
      return;
    }

    setLoading(true);
    // Simulate tenant onboarding registration
    setTimeout(() => {
      setLoading(false);
      setSuccessMessage(
        `Thank you ${fullName}! Your PG onboarding request for "${propertyName}" has been registered. Our onboarding team will contact you at +91 ${mobileNumber} within 2 business hours.`
      );
    }, 700);
  };

  return (
    <AuthLayout
      title="Register"
      subtitle="Owners: tell us about your PG. Residents: use the invite link from your property—we’ll add self-sign-up soon."
      backHref="/login"
      backLabel="Back to Sign In"
    >
      <AuthCard>
        <div className="space-y-6">
          {/* Account Type Tabs */}
          <div className="p-1 bg-slate-100 rounded-2xl flex items-center gap-1 border border-slate-200/80">
            <button
              type="button"
              onClick={() => {
                setAccountType('owner');
                setErrorMessage(null);
              }}
              className={`flex-1 py-2.5 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 ${
                accountType === 'owner'
                  ? 'bg-white text-[#1F4B99] shadow-xs'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <Building2 className="w-3.5 h-3.5" />
              <span>PG Owner / Operator</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setAccountType('resident');
                setErrorMessage(null);
              }}
              className={`flex-1 py-2.5 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 ${
                accountType === 'resident'
                  ? 'bg-white text-[#1F4B99] shadow-xs'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              <span>I am a Resident</span>
            </button>
          </div>

          <AuthErrorMessage message={errorMessage} onDismiss={() => setErrorMessage(null)} />
          <AuthSuccessMessage message={successMessage} onDismiss={() => setSuccessMessage(null)} />

          {/* RESIDENT FLOW */}
          {accountType === 'resident' ? (
            <div className="space-y-4 animate-fadeIn">
              <div className="p-5 rounded-2xl bg-blue-50/70 border border-blue-200 space-y-3">
                <div className="w-9 h-9 rounded-xl bg-[#1F4B99] text-white flex items-center justify-center font-bold text-sm">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <h3 className="font-bold text-sm text-[#0F172A]">
                  Resident Accounts are Invite-Only
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  If you are moving into an ApnaSpace-enabled PG or hostel, your property manager will send an invitation to your mobile number. You do not need to register a separate username or password.
                </p>
                <div className="pt-1">
                  <p className="text-xs font-bold text-[#1F4B99]">
                    Already invited or checked in?
                  </p>
                  <p className="text-[11px] text-slate-500">
                    Sign in directly using your registered 10-digit mobile number and instant OTP.
                  </p>
                </div>
              </div>

              <Link
                href="/login?role=resident"
                className="w-full py-3 px-4 rounded-xl bg-[#1F4B99] hover:bg-[#163875] text-white font-bold text-xs sm:text-sm shadow-md shadow-blue-900/15 flex items-center justify-center gap-2 transition"
              >
                <span>Continue to Resident OTP Login</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          ) : (
            /* PG OWNER REGISTRATION INQUIRY FORM */
            <form onSubmit={handleSubmitOwnerInquiry} className="space-y-4 animate-fadeIn">
              {successMessage ? (
                <div className="space-y-4">
                  <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 leading-relaxed">
                    A verification link has been sent to your email. You can also explore our demo platform immediately.
                  </div>
                  <Link
                    href="/login?role=owner"
                    className="w-full py-3 px-4 rounded-xl bg-[#1F4B99] hover:bg-[#163875] text-white font-bold text-xs text-center block transition"
                  >
                    Enter Owner Demo Portal
                  </Link>
                </div>
              ) : (
                <>
                  <FormField id="owner-name" label="Full Name" required>
                    <div className="relative flex items-center rounded-xl border border-[#E2E8F0] focus-within:border-[#1F4B99] focus-within:ring-2 focus-within:ring-[#1F4B99]/15 overflow-hidden transition-all bg-white">
                      <div className="pl-3.5 text-slate-400 shrink-0">
                        <User className="w-4 h-4" />
                      </div>
                      <input
                        id="owner-name"
                        type="text"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="e.g. Ramesh Reddy"
                        disabled={loading}
                        className="w-full px-3 py-2.5 text-xs sm:text-sm font-medium text-[#0F172A] placeholder-slate-400 bg-transparent focus:outline-hidden"
                      />
                    </div>
                  </FormField>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <FormField id="owner-email" label="Email Address" required>
                      <div className="relative flex items-center rounded-xl border border-[#E2E8F0] focus-within:border-[#1F4B99] focus-within:ring-2 focus-within:ring-[#1F4B99]/15 overflow-hidden transition-all bg-white">
                        <div className="pl-3 text-slate-400 shrink-0">
                          <Mail className="w-4 h-4" />
                        </div>
                        <input
                          id="owner-email"
                          type="email"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="ramesh@pg.com"
                          disabled={loading}
                          className="w-full px-2.5 py-2.5 text-xs sm:text-sm font-medium text-[#0F172A] placeholder-slate-400 bg-transparent focus:outline-hidden"
                        />
                      </div>
                    </FormField>

                    <FormField id="owner-mobile" label="Mobile Number" required>
                      <MobileNumberInput
                        id="owner-mobile"
                        value={mobileNumber}
                        onChange={setMobileNumber}
                        disabled={loading}
                      />
                    </FormField>
                  </div>

                  <FormField id="property-name" label="PG / Hostel Name" required>
                    <div className="relative flex items-center rounded-xl border border-[#E2E8F0] focus-within:border-[#1F4B99] focus-within:ring-2 focus-within:ring-[#1F4B99]/15 overflow-hidden transition-all bg-white">
                      <div className="pl-3.5 text-slate-400 shrink-0">
                        <Building2 className="w-4 h-4" />
                      </div>
                      <input
                        id="property-name"
                        type="text"
                        value={propertyName}
                        onChange={(e) => setPropertyName(e.target.value)}
                        placeholder="e.g. Sri Balaji Luxury Co-Living"
                        disabled={loading}
                        className="w-full px-3 py-2.5 text-xs sm:text-sm font-medium text-[#0F172A] placeholder-slate-400 bg-transparent focus:outline-hidden"
                      />
                    </div>
                  </FormField>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <FormField id="property-city" label="City" required>
                      <div className="relative flex items-center rounded-xl border border-[#E2E8F0] focus-within:border-[#1F4B99] focus-within:ring-2 focus-within:ring-[#1F4B99]/15 overflow-hidden transition-all bg-white">
                        <div className="pl-3 text-slate-400 shrink-0">
                          <MapPin className="w-4 h-4" />
                        </div>
                        <select
                          id="property-city"
                          value={city}
                          onChange={(e) => setCity(e.target.value)}
                          disabled={loading}
                          className="w-full px-2.5 py-2.5 text-xs sm:text-sm font-medium text-[#0F172A] bg-transparent focus:outline-hidden"
                        >
                          <option value="Bengaluru">Bengaluru</option>
                          <option value="Hyderabad">Hyderabad</option>
                          <option value="Pune">Pune</option>
                          <option value="Mumbai">Mumbai</option>
                          <option value="Delhi NCR">Delhi NCR</option>
                          <option value="Chennai">Chennai</option>
                        </select>
                      </div>
                    </FormField>

                    <FormField id="bed-capacity" label="Total Beds" required>
                      <div className="relative flex items-center rounded-xl border border-[#E2E8F0] focus-within:border-[#1F4B99] focus-within:ring-2 focus-within:ring-[#1F4B99]/15 overflow-hidden transition-all bg-white">
                        <div className="pl-3 text-slate-400 shrink-0">
                          <Bed className="w-4 h-4" />
                        </div>
                        <select
                          id="bed-capacity"
                          value={approxBeds}
                          onChange={(e) => setApproxBeds(e.target.value)}
                          disabled={loading}
                          className="w-full px-2.5 py-2.5 text-xs sm:text-sm font-medium text-[#0F172A] bg-transparent focus:outline-hidden"
                        >
                          <option value="Under 30">Under 30 Beds</option>
                          <option value="30-100">30 – 100 Beds</option>
                          <option value="100-250">100 – 250 Beds</option>
                          <option value="250+">250+ Beds (Multi-branch)</option>
                        </select>
                      </div>
                    </FormField>
                  </div>

                  <label className="flex items-start gap-2.5 text-xs text-slate-600 font-medium cursor-pointer pt-1">
                    <input
                      type="checkbox"
                      checked={agreeTerms}
                      onChange={(e) => setAgreeTerms(e.target.checked)}
                      className="w-4 h-4 mt-0.5 rounded text-[#1F4B99] border-slate-300 focus:ring-[#1F4B99]"
                    />
                    <span>
                      I agree to the{' '}
                      <Link href="/terms" target="_blank" className="font-bold text-[#1F4B99] hover:underline">
                        Terms of Service
                      </Link>{' '}
                      and{' '}
                      <Link href="/privacy" target="_blank" className="font-bold text-[#1F4B99] hover:underline">
                        Privacy Policy
                      </Link>
                      .
                    </span>
                  </label>

                  <AuthSubmitButton
                    label="Register PG &amp; Start Free Trial"
                    loading={loading}
                    className="mt-2"
                  />
                </>
              )}
            </form>
          )}

          <div className="pt-2 text-center text-xs text-slate-500 border-t border-slate-100">
            <span>Already have an account? </span>
            <Link
              href="/login"
              className="font-bold text-[#1F4B99] hover:text-[#163875] transition"
            >
              Sign In
            </Link>
          </div>
        </div>
      </AuthCard>
    </AuthLayout>
  );
}
