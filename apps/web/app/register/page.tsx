'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  ArrowRight,
  Bed,
  Building2,
  Check,
  Clock,
  CreditCard,
  Mail,
  MapPin,
  Receipt,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Star,
  User,
  Users,
  CheckCircle2,
  XCircle,
} from 'lucide-react';
import { Logo } from '@/components/ui/Logo';
import { FormField } from '@/components/auth/FormField';
import { MobileNumberInput } from '@/components/auth/MobileNumberInput';
import { PasswordInput } from '@/components/auth/PasswordInput';
import { AuthSubmitButton } from '@/components/auth/AuthSubmitButton';
import { AuthErrorMessage } from '@/components/auth/AuthErrorMessage';
import { AuthSuccessMessage } from '@/components/auth/AuthSuccessMessage';
import {
  PlanAccordionList,
  type SubscriptionPlanItem,
} from '@/components/register/PlanAccordionList';
import { apiFetch } from '@/lib/api';

type RegistrationResult = {
  tenantId: string;
  plan: {
    id: string;
    name: string;
    billingCycle: string;
    subtotalPaise: number;
    taxPaise: number;
    totalPaise: number;
  };
  invoice: { id: string; invoiceNumber: string; totalPaise: number };
  payment: { providerPaymentId: string };
  gateway?: {
    providerPaymentId?: string;
    providerOrderId?: string;
    gatewayPayload?: {
      provider?: string;
      keyId?: string;
      orderId?: string;
      amountPaise?: number;
      currency?: string;
      name?: string;
      description?: string;
      prefill?: { name?: string; email?: string; contact?: string };
    };
  };
};

const DRAFT_STORAGE_KEY = 'apnaspace_register_draft';

function loadRazorpayScript(): Promise<boolean> {
  if (typeof window === 'undefined') return Promise.resolve(false);
  if ((window as unknown as { Razorpay?: unknown }).Razorpay) return Promise.resolve(true);
  return new Promise((resolve) => {
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export default function RegisterPage() {
  const [accountType, setAccountType] = useState<'owner' | 'resident'>('owner');
  const [step, setStep] = useState<1 | 2 | 3>(1);

  // Step 1: Owner & PG details
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [mobileNumber, setMobileNumber] = useState('');
  const [password, setPassword] = useState('');
  const [propertyName, setPropertyName] = useState('');
  const [city, setCity] = useState('Bengaluru');
  const [approxBeds, setApproxBeds] = useState('50');
  const [agreeTerms, setAgreeTerms] = useState(false);

  // Step 2: Plans from GET /subscriptions/plans
  const [plans, setPlans] = useState<SubscriptionPlanItem[]>([]);
  const [plansLoading, setPlansLoading] = useState(true);
  const [plansError, setPlansError] = useState<string | null>(null);
  const [selectedPlanId, setSelectedPlanId] = useState<string>('');
  const [expandedPlanId, setExpandedPlanId] = useState<string | null>(null);
  const [billingCycle, setBillingCycle] = useState<'MONTHLY' | 'YEARLY'>('MONTHLY');

  // Step 3: Payment & verification state
  const [registration, setRegistration] = useState<RegistrationResult | null>(null);
  const [paymentStatus, setPaymentStatus] = useState<
    'PENDING' | 'SUCCESS' | 'FAILED' | 'CANCELLED' | 'APPROVAL_REQUESTED'
  >('PENDING');

  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Restore non-sensitive draft state from sessionStorage
  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      const raw = sessionStorage.getItem(DRAFT_STORAGE_KEY);
      if (!raw) return;
      const draft = JSON.parse(raw) as Record<string, unknown>;
      if (typeof draft.fullName === 'string') setFullName(draft.fullName);
      if (typeof draft.email === 'string') setEmail(draft.email);
      if (typeof draft.mobileNumber === 'string') setMobileNumber(draft.mobileNumber);
      if (typeof draft.propertyName === 'string') setPropertyName(draft.propertyName);
      if (typeof draft.city === 'string') setCity(draft.city);
      if (typeof draft.approxBeds === 'string') setApproxBeds(draft.approxBeds);
      if (draft.billingCycle === 'MONTHLY' || draft.billingCycle === 'YEARLY') {
        setBillingCycle(draft.billingCycle);
      }
      if (typeof draft.selectedPlanId === 'string') {
        setSelectedPlanId(draft.selectedPlanId);
        setExpandedPlanId(draft.selectedPlanId);
      }
      if (draft.step === 2) setStep(2);
    } catch {
      // ignore invalid draft
    }
  }, []);

  // Persist draft state
  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      sessionStorage.setItem(
        DRAFT_STORAGE_KEY,
        JSON.stringify({
          fullName,
          email,
          mobileNumber,
          propertyName,
          city,
          approxBeds,
          selectedPlanId,
          billingCycle,
          step: step === 3 ? 2 : step,
        }),
      );
    } catch {
      // ignore storage errors
    }
  }, [fullName, email, mobileNumber, propertyName, city, approxBeds, selectedPlanId, billingCycle, step]);

  const fetchPlans = useCallback(async () => {
    setPlansLoading(true);
    setPlansError(null);
    const res = await apiFetch<SubscriptionPlanItem[]>('/subscriptions/plans');
    const list = Array.isArray(res.data)
      ? res.data
      : Array.isArray((res.data as unknown as { data?: SubscriptionPlanItem[] })?.data)
        ? (res.data as unknown as { data: SubscriptionPlanItem[] }).data
        : null;

    if (res.success && list && list.length > 0) {
      setPlans(list);
      setSelectedPlanId((prev) => {
        if (prev && list.some((p) => p.id === prev)) return prev;
        const growth = list.find((p) => p.slug.toLowerCase() === 'growth');
        return growth ? growth.id : list[0].id;
      });
      setExpandedPlanId((prev) => {
        if (prev && list.some((p) => p.id === prev)) return prev;
        const growth = list.find((p) => p.slug.toLowerCase() === 'growth');
        return growth ? growth.id : list[0].id;
      });
    } else {
      setPlansError(res.error?.message || 'Unable to load subscription plans from the server.');
    }
    setPlansLoading(false);
  }, []);

  useEffect(() => {
    fetchPlans();
  }, [fetchPlans]);

  const selectedPlan = useMemo(
    () => plans.find((p) => p.id === selectedPlanId) ?? null,
    [plans, selectedPlanId],
  );

  const subtotalPaise = selectedPlan
    ? billingCycle === 'YEARLY'
      ? selectedPlan.yearlyPricePaise
      : selectedPlan.monthlyPricePaise
    : 0;
  const gstPaise = Math.round(subtotalPaise * 0.18);
  const totalPaise = subtotalPaise + gstPaise;

  // Compute real savings % only if yearlyPricePaise < monthlyPricePaise * 12
  const maxAnnualSavingsPct = useMemo(() => {
    let best = 0;
    for (const p of plans) {
      const annualAtMonthly = p.monthlyPricePaise * 12;
      if (annualAtMonthly > 0 && p.yearlyPricePaise < annualAtMonthly) {
        const pct = Math.round(((annualAtMonthly - p.yearlyPricePaise) / annualAtMonthly) * 100);
        if (pct > best) best = pct;
      }
    }
    return best;
  }, [plans]);

  const handleSelectPlan = (planId: string) => {
    setSelectedPlanId(planId);
    setExpandedPlanId((prev) => (prev === planId ? null : planId));
    setErrorMessage(null);
  };

  const handleDetailsNext = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!fullName.trim()) return setErrorMessage('Please enter your full name.');
    if (!email.trim() || !email.includes('@')) return setErrorMessage('Please enter a valid business email.');
    if (mobileNumber.replace(/\D/g, '').length < 10) {
      return setErrorMessage('Please enter a valid 10-digit mobile number.');
    }
    if (password.length < 8) return setErrorMessage('Password must be at least 8 characters.');
    if (!propertyName.trim()) return setErrorMessage('Please enter your PG or Hostel name.');
    if (!agreeTerms) return setErrorMessage('Please agree to the Terms of Service and Privacy Policy.');

    setStep(2);
  };

  const verifyPaymentOnBackend = async (params: {
    tenantId: string;
    providerPaymentId: string;
    providerSignature?: string;
    outcome: 'SUCCESS' | 'FAILED';
    failureReason?: string;
  }) => {
    const res = await apiFetch<{ activated: boolean; canLogin: boolean; status?: string }>(
      '/public/pgs/register-owner/complete-payment',
      {
        method: 'POST',
        body: JSON.stringify(params),
      },
    );
    const payload = (res.data as unknown as { data?: { activated?: boolean } })?.data ?? res.data;
    if (res.success && payload?.activated) {
      setPaymentStatus('SUCCESS');
      setSuccessMessage('Payment verified! Your PG Owner account is now active.');
      if (typeof window !== 'undefined') {
        sessionStorage.removeItem(DRAFT_STORAGE_KEY);
      }
      return true;
    }
    return false;
  };

  const handleProceedToPayment = async () => {
    setErrorMessage(null);
    if (!fullName.trim() || !email.trim() || mobileNumber.replace(/\D/g, '').length < 10 || password.length < 8 || !propertyName.trim()) {
      setErrorMessage('Please complete your account details first.');
      setStep(1);
      return;
    }
    if (!selectedPlan) {
      setErrorMessage('Please select a subscription plan.');
      return;
    }

    setLoading(true);
    try {
      const res = await apiFetch<RegistrationResult>('/public/pgs/register-owner', {
        method: 'POST',
        body: JSON.stringify({
          fullName: fullName.trim(),
          email: email.trim(),
          mobile: mobileNumber.trim(),
          password,
          pgName: propertyName.trim(),
          city: city.trim() || 'Bengaluru',
          approxBeds: approxBeds ? parseInt(approxBeds, 10) : undefined,
          planId: selectedPlan.id,
          billingCycle,
        }),
      });

      const regData =
        (res.data as unknown as { data?: RegistrationResult })?.data ?? res.data;

      if (!res.success || !regData?.tenantId) {
        setErrorMessage(res.error?.message || 'Unable to create registration order.');
        setLoading(false);
        return;
      }

      setRegistration(regData);
      setPaymentStatus('PENDING');
      setStep(3);

      // If Razorpay gateway is active, open Razorpay Checkout immediately
      const gwPayload = regData.gateway?.gatewayPayload;
      if (gwPayload?.provider === 'RAZORPAY' && gwPayload.keyId && gwPayload.orderId) {
        const loaded = await loadRazorpayScript();
        if (loaded && (window as unknown as { Razorpay?: new (opts: Record<string, unknown>) => { open: () => void; on: (evt: string, cb: (r: unknown) => void) => void } }).Razorpay) {
          const Rzp = (window as unknown as { Razorpay: new (opts: Record<string, unknown>) => { open: () => void; on: (evt: string, cb: (r: unknown) => void) => void } }).Razorpay;
          const rzp = new Rzp({
            key: gwPayload.keyId,
            amount: gwPayload.amountPaise,
            currency: gwPayload.currency || 'INR',
            name: gwPayload.name || 'ApnaSpace',
            description: gwPayload.description || `${selectedPlan.name} Subscription`,
            order_id: gwPayload.orderId,
            prefill: gwPayload.prefill,
            handler: async (response: { razorpay_payment_id: string; razorpay_signature: string }) => {
              setLoading(true);
              const ok = await verifyPaymentOnBackend({
                tenantId: regData.tenantId,
                providerPaymentId: regData.payment.providerPaymentId,
                providerSignature: response.razorpay_signature,
                outcome: 'SUCCESS',
              });
              if (!ok) {
                setPaymentStatus('FAILED');
                setErrorMessage('Payment signature verification failed.');
              }
              setLoading(false);
            },
            modal: {
              ondismiss: () => {
                setPaymentStatus('CANCELLED');
                setErrorMessage('Payment was cancelled. You can retry payment or request Super Admin approval.');
              },
            },
          });
          rzp.on('payment.failed', async () => {
            await verifyPaymentOnBackend({
              tenantId: regData.tenantId,
              providerPaymentId: regData.payment.providerPaymentId,
              outcome: 'FAILED',
              failureReason: 'Payment failed at gateway',
            });
            setPaymentStatus('FAILED');
            setErrorMessage('Payment failed. Please try again.');
          });
          rzp.open();
        }
      }
    } catch {
      setErrorMessage('Network error while initiating payment.');
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmPayment = async () => {
    if (!registration) return;
    setLoading(true);
    setErrorMessage(null);
    try {
      const ok = await verifyPaymentOnBackend({
        tenantId: registration.tenantId,
        providerPaymentId: registration.payment.providerPaymentId,
        outcome: 'SUCCESS',
      });
      if (!ok) {
        setPaymentStatus('FAILED');
        setErrorMessage('Payment verification failed. Please retry or contact support.');
      }
    } catch {
      setErrorMessage('Network error during payment verification.');
    } finally {
      setLoading(false);
    }
  };

  const handleCancelPayment = async () => {
    if (!registration) return;
    setLoading(true);
    await verifyPaymentOnBackend({
      tenantId: registration.tenantId,
      providerPaymentId: registration.payment.providerPaymentId,
      outcome: 'FAILED',
      failureReason: 'Cancelled by user',
    }).catch(() => {});
    setPaymentStatus('CANCELLED');
    setErrorMessage('Payment cancelled. Your account remains pending until payment or Super Admin approval.');
    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col font-sans selection:bg-[#0064F6] selection:text-white overflow-x-hidden">
      {/* Main Registration Wizard */}
      <main className="flex-1 flex flex-col justify-between p-4 sm:p-8 lg:p-10 overflow-y-auto">
        {/* Top Header */}
        <div className="w-full max-w-2xl mx-auto flex items-center justify-between pb-4 mb-6 border-b border-slate-200">
          <Link href="/" className="flex items-center">
            <Logo height={34} priority />
          </Link>
          <Link
            href="/login"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-[#0064F6] px-3.5 py-1.5 rounded-full border border-slate-200 bg-white shadow-2xs transition"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Sign In</span>
          </Link>
        </div>

        <div className="w-full max-w-2xl mx-auto my-auto space-y-6">
          {/* 3-Step Progress Indicator */}
          {accountType === 'owner' && (
            <nav aria-label="Registration steps" className="flex items-center justify-between px-2">
              {[
                { num: 1 as const, label: 'Account Details' },
                { num: 2 as const, label: 'Select Plan' },
                { num: 3 as const, label: 'Payment' },
              ].map((s, idx) => {
                const isDone = step > s.num || (s.num === 3 && paymentStatus === 'SUCCESS');
                const isCurrent = step === s.num && paymentStatus !== 'SUCCESS';
                return (
                  <React.Fragment key={s.num}>
                    <button
                      type="button"
                      disabled={s.num >= step || paymentStatus === 'SUCCESS'}
                      onClick={() => {
                        if (s.num < step && paymentStatus !== 'SUCCESS') setStep(s.num);
                      }}
                      className="flex flex-col items-center gap-1.5 group disabled:cursor-default"
                    >
                      <span
                        className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition ${
                          isDone
                            ? 'bg-[#0064F6] text-white'
                            : isCurrent
                              ? 'bg-[#0064F6] text-white ring-4 ring-blue-100'
                              : 'bg-slate-200 text-slate-500'
                        }`}
                      >
                        {isDone ? <Check className="w-4 h-4" /> : s.num}
                      </span>
                      <span
                        className={`text-[11px] font-semibold ${
                          isCurrent || isDone ? 'text-[#0064F6]' : 'text-slate-500'
                        }`}
                      >
                        {s.label}
                      </span>
                    </button>
                    {idx < 2 && (
                      <div
                        className={`flex-1 h-0.5 mx-2 sm:mx-4 -mt-5 rounded ${
                          step > s.num ? 'bg-[#0064F6]' : 'bg-slate-200'
                        }`}
                      />
                    )}
                  </React.Fragment>
                );
              })}
            </nav>
          )}

          {/* Heading */}
          <div className="text-center space-y-1">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0F172A] tracking-tight">
              Create Your Account
            </h1>
            <p className="text-xs sm:text-sm text-slate-500">
              {step === 2 && accountType === 'owner'
                ? 'Choose a plan that fits your business needs'
                : 'Join ApnaSpace to manage your properties or sign in as a resident'}
            </p>
          </div>

          {/* Account Type Switcher */}
          <div className="p-1 bg-slate-100 rounded-2xl flex items-center gap-1 border border-slate-200/80 max-w-md mx-auto">
            <button
              type="button"
              onClick={() => {
                setAccountType('owner');
                setErrorMessage(null);
              }}
              className={`flex-1 py-2.5 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 ${
                accountType === 'owner'
                  ? 'bg-white text-[#0064F6] shadow-xs'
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
                  ? 'bg-white text-[#0064F6] shadow-xs'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              <span>I am a Resident</span>
            </button>
          </div>

          <AuthErrorMessage message={errorMessage} onDismiss={() => setErrorMessage(null)} />
          <AuthSuccessMessage message={successMessage} onDismiss={() => setSuccessMessage(null)} />

          {accountType === 'resident' ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
              <div className="p-5 rounded-2xl bg-blue-50/70 border border-blue-200 space-y-3">
                <div className="w-9 h-9 rounded-xl bg-[#0064F6] text-white flex items-center justify-center">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <h3 className="font-bold text-sm text-[#0F172A]">Resident Accounts are Invite-Only</h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Your property manager sends an invitation to your mobile number. First-time residents sign in with OTP and set a password.
                </p>
              </div>
              <Link
                href="/login?role=resident"
                className="w-full py-3 px-4 rounded-xl bg-[#0064F6] hover:bg-[#0050CC] text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-2 transition"
              >
                <span>Continue to Resident OTP Login</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          ) : step === 1 ? (
            <form
              onSubmit={handleDetailsNext}
              className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-xs space-y-4"
            >
              <FormField id="owner-name" label="Full Name" required>
                <div className="relative flex items-center rounded-xl border border-[#E2E8F0] focus-within:border-[#0064F6] bg-white">
                  <div className="pl-3.5 text-slate-400 shrink-0"><User className="w-4 h-4" /></div>
                  <input
                    id="owner-name"
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g. Ramesh Reddy"
                    className="w-full px-3 py-2.5 text-xs sm:text-sm font-medium text-[#0F172A] bg-transparent focus:outline-hidden"
                  />
                </div>
              </FormField>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <FormField id="owner-email" label="Email Address" required>
                  <div className="relative flex items-center rounded-xl border border-[#E2E8F0] focus-within:border-[#0064F6] bg-white">
                    <div className="pl-3 text-slate-400 shrink-0"><Mail className="w-4 h-4" /></div>
                    <input
                      id="owner-email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="ramesh@pg.com"
                      className="w-full px-2.5 py-2.5 text-xs sm:text-sm font-medium text-[#0F172A] bg-transparent focus:outline-hidden"
                    />
                  </div>
                </FormField>

                <FormField id="owner-mobile" label="Mobile Number" required>
                  <MobileNumberInput id="owner-mobile" value={mobileNumber} onChange={setMobileNumber} />
                </FormField>
              </div>

              <FormField id="owner-password" label="Account Password" required>
                <PasswordInput
                  id="owner-password"
                  value={password}
                  onChange={setPassword}
                  placeholder="Min 8 characters"
                />
              </FormField>

              <FormField id="property-name" label="PG / Hostel Name" required>
                <div className="relative flex items-center rounded-xl border border-[#E2E8F0] focus-within:border-[#0064F6] bg-white">
                  <div className="pl-3.5 text-slate-400 shrink-0"><Building2 className="w-4 h-4" /></div>
                  <input
                    id="property-name"
                    type="text"
                    value={propertyName}
                    onChange={(e) => setPropertyName(e.target.value)}
                    placeholder="e.g. Sri Balaji Luxury Co-Living"
                    className="w-full px-3 py-2.5 text-xs sm:text-sm font-medium text-[#0F172A] bg-transparent focus:outline-hidden"
                  />
                </div>
              </FormField>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <FormField id="property-city" label="City" required>
                  <div className="relative flex items-center rounded-xl border border-[#E2E8F0] focus-within:border-[#0064F6] bg-white">
                    <div className="pl-3 text-slate-400 shrink-0"><MapPin className="w-4 h-4" /></div>
                    <input
                      id="property-city"
                      type="text"
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      className="w-full px-2.5 py-2.5 text-xs sm:text-sm font-medium text-[#0F172A] bg-transparent focus:outline-hidden"
                    />
                  </div>
                </FormField>
                <FormField id="approx-beds" label="Approx. Beds">
                  <div className="relative flex items-center rounded-xl border border-[#E2E8F0] focus-within:border-[#0064F6] bg-white">
                    <div className="pl-3 text-slate-400 shrink-0"><Bed className="w-4 h-4" /></div>
                    <input
                      id="approx-beds"
                      type="number"
                      min={1}
                      value={approxBeds}
                      onChange={(e) => setApproxBeds(e.target.value)}
                      className="w-full px-2.5 py-2.5 text-xs sm:text-sm font-medium text-[#0F172A] bg-transparent focus:outline-hidden"
                    />
                  </div>
                </FormField>
              </div>

              <label className="flex items-start gap-2 text-xs text-slate-600 cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={agreeTerms}
                  onChange={(e) => setAgreeTerms(e.target.checked)}
                  className="mt-0.5 w-4 h-4 rounded text-[#0064F6]"
                />
                <span>
                  I agree to the{' '}
                  <Link href="/terms" className="font-bold text-[#0064F6]">Terms of Service</Link> and{' '}
                  <Link href="/privacy" className="font-bold text-[#0064F6]">Privacy Policy</Link>.
                </span>
              </label>

              <AuthSubmitButton label="Continue to Plan Selection" loading={loading} />
            </form>
          ) : step === 2 ? (
            <div className="space-y-4">
              {/* Billing Cycle Segmented Control */}
              <div className="flex justify-center">
                <div className="inline-flex items-center rounded-full bg-white border border-slate-200 p-1 shadow-xs">
                  <button
                    type="button"
                    onClick={() => setBillingCycle('MONTHLY')}
                    className={`px-5 py-1.5 rounded-full text-xs font-bold transition ${
                      billingCycle === 'MONTHLY'
                        ? 'bg-[#0064F6] text-white'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Monthly
                  </button>
                  <button
                    type="button"
                    onClick={() => setBillingCycle('YEARLY')}
                    className={`px-5 py-1.5 rounded-full text-xs font-bold transition inline-flex items-center gap-1.5 ${
                      billingCycle === 'YEARLY'
                        ? 'bg-[#0064F6] text-white'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <span>Yearly</span>
                    {maxAnnualSavingsPct > 0 && (
                      <span
                        className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold ${
                          billingCycle === 'YEARLY'
                            ? 'bg-emerald-400 text-slate-900'
                            : 'bg-emerald-100 text-emerald-700'
                        }`}
                      >
                        Save {maxAnnualSavingsPct}%
                      </span>
                    )}
                  </button>
                </div>
              </div>

              {/* Dynamic Plans Accordion */}
              {plansLoading ? (
                <div className="space-y-3">
                  {[1, 2, 3, 4].map((i) => (
                    <div
                      key={i}
                      className="h-20 rounded-2xl border border-slate-200 bg-white animate-pulse"
                    />
                  ))}
                </div>
              ) : plansError ? (
                <div className="rounded-2xl border border-red-200 bg-red-50 p-5 text-center space-y-3">
                  <p className="text-xs font-medium text-red-700">{plansError}</p>
                  <button
                    type="button"
                    onClick={fetchPlans}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white border border-red-200 text-xs font-bold text-red-700 hover:bg-red-100"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Retry Loading Plans</span>
                  </button>
                </div>
              ) : (
                <PlanAccordionList
                  plans={plans}
                  billingCycle={billingCycle}
                  selectedPlanId={selectedPlanId}
                  expandedPlanId={expandedPlanId}
                  onSelectPlan={handleSelectPlan}
                />
              )}

              {/* Payment Summary Card */}
              {selectedPlan && (
                <div className="rounded-2xl bg-white border border-slate-200 p-4 sm:p-5 shadow-xs">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
                    <div className="space-y-2 sm:border-r sm:border-slate-200 sm:pr-4">
                      <div className="flex items-center gap-2 text-xs font-bold text-[#0F172A]">
                        <Receipt className="w-4 h-4 text-[#0064F6]" />
                        <span>Payment Summary</span>
                      </div>
                      <div className="flex justify-between text-xs text-slate-600">
                        <span>Selected Plan</span>
                        <span className="font-bold text-[#0F172A]">{selectedPlan.name}</span>
                      </div>
                      <div className="flex justify-between text-xs text-slate-600">
                        <span>Billing Cycle</span>
                        <span className="font-bold text-[#0F172A]">
                          {billingCycle === 'YEARLY' ? 'Yearly' : 'Monthly'}
                        </span>
                      </div>
                    </div>

                    <div className="space-y-1.5 text-xs">
                      <div className="flex justify-between text-slate-600">
                        <span>Subtotal</span>
                        <span className="font-semibold text-[#0F172A]">
                          ₹{Math.round(subtotalPaise / 100).toLocaleString('en-IN')}
                        </span>
                      </div>
                      <div className="flex justify-between text-slate-600">
                        <span>GST (18%)</span>
                        <span className="font-semibold text-[#0F172A]">
                          ₹{Math.round(gstPaise / 100).toLocaleString('en-IN')}
                        </span>
                      </div>
                      <div className="flex justify-between items-baseline pt-2 border-t border-slate-200">
                        <span className="font-bold text-[#0F172A] text-sm">Total Payable</span>
                        <span className="font-extrabold text-[#0064F6] text-lg">
                          ₹{Math.round(totalPaise / 100).toLocaleString('en-IN')}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Actions */}
              <div className="flex flex-col-reverse sm:flex-row gap-2.5">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="sm:w-32 py-3 px-4 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Back
                </button>
                <button
                  type="button"
                  onClick={handleProceedToPayment}
                  disabled={loading || !selectedPlan}
                  className="flex-1 py-3 px-5 rounded-xl bg-[#0064F6] hover:bg-[#0050CC] text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-2 transition disabled:opacity-50"
                >
                  <span>{loading ? 'Creating Order...' : 'Proceed to Payment'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          ) : (
            /* Step 3: Payment Verification / Super Admin Approval */
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-5">
              {paymentStatus === 'SUCCESS' ? (
                <div className="space-y-4">
                  <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 space-y-2">
                    <div className="flex items-center gap-2 font-bold text-emerald-800 text-sm">
                      <CheckCircle2 className="w-5 h-5" />
                      <span>Subscription Active &amp; Account Verified</span>
                    </div>
                    <p>
                      Your payment for <strong>{registration?.plan.name}</strong> has been verified. You can now sign in to your PG Owner Portal.
                    </p>
                  </div>
                  <Link
                    href="/login?role=owner"
                    className="w-full py-3 px-4 rounded-xl bg-[#0064F6] hover:bg-[#0050CC] text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-2 transition"
                  >
                    <span>Sign In to Owner Portal</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
              ) : paymentStatus === 'APPROVAL_REQUESTED' ? (
                <div className="space-y-4">
                  <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-900 space-y-2">
                    <div className="flex items-center gap-2 font-bold text-amber-800 text-sm">
                      <Clock className="w-5 h-5" />
                      <span>Pending Super Admin Approval</span>
                    </div>
                    <p>
                      Your PG <strong>{propertyName}</strong> is registered and awaiting Super Admin approval. Once approved (or once payment is completed), you can sign in with <strong>{email}</strong>.
                    </p>
                  </div>
                  <Link
                    href="/login"
                    className="w-full py-3 px-4 rounded-xl border border-slate-200 text-slate-700 font-bold text-xs text-center block hover:bg-slate-50"
                  >
                    Back to Sign In
                  </Link>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h2 className="text-base font-bold text-[#0F172A]">Complete Subscription Payment</h2>
                      <p className="text-xs text-slate-500">
                        Invoice #{registration?.invoice.invoiceNumber}
                      </p>
                    </div>
                    <span className="text-lg font-extrabold text-[#0064F6]">
                      ₹{Math.round((registration?.plan.totalPaise || 0) / 100).toLocaleString('en-IN')}
                    </span>
                  </div>

                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1.5">
                    <div className="flex justify-between text-slate-600">
                      <span>Plan</span>
                      <span className="font-bold text-slate-900">
                        {registration?.plan.name} ({registration?.plan.billingCycle})
                      </span>
                    </div>
                    <div className="flex justify-between text-slate-600">
                      <span>Subtotal</span>
                      <span>₹{Math.round((registration?.plan.subtotalPaise || 0) / 100).toLocaleString('en-IN')}</span>
                    </div>
                    <div className="flex justify-between text-slate-600">
                      <span>GST (18%)</span>
                      <span>₹{Math.round((registration?.plan.taxPaise || 0) / 100).toLocaleString('en-IN')}</span>
                    </div>
                  </div>

                  {(paymentStatus === 'FAILED' || paymentStatus === 'CANCELLED') && (
                    <div className="flex items-center gap-2 p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
                      <XCircle className="w-4 h-4 shrink-0" />
                      <span>
                        {paymentStatus === 'CANCELLED'
                          ? 'Checkout was cancelled. You can retry payment or request Super Admin approval.'
                          : 'Payment failed. Please retry.'}
                      </span>
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={handleConfirmPayment}
                    disabled={loading}
                    className="w-full py-3 px-4 rounded-xl bg-[#0064F6] hover:bg-[#0050CC] text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-2 transition disabled:opacity-60"
                  >
                    <CreditCard className="w-4 h-4" />
                    <span>{loading ? 'Verifying Payment...' : 'Complete & Verify Payment'}</span>
                  </button>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={handleCancelPayment}
                      disabled={loading}
                      className="py-2.5 px-4 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-600 font-semibold text-xs"
                    >
                      Cancel Payment
                    </button>
                    <button
                      type="button"
                      onClick={() => setPaymentStatus('APPROVAL_REQUESTED')}
                      disabled={loading}
                      className="py-2.5 px-4 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 font-semibold text-xs flex items-center justify-center gap-1.5"
                    >
                      <Clock className="w-3.5 h-3.5 text-amber-600" />
                      <span>Request Super Admin Approval</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer links */}
        <div className="pt-6 text-center text-[11px] text-slate-400 space-x-3">
          <Link href="/terms" className="hover:text-slate-600">Terms</Link>
          <span>&bull;</span>
          <Link href="/privacy" className="hover:text-slate-600">Privacy</Link>
          <span>&bull;</span>
          <Link href="/pricing" className="hover:text-slate-600">Pricing</Link>
        </div>
      </main>
    </div>
  );
}
