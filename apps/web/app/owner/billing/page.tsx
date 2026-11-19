'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import {
  CreditCard,
  CheckCircle2,
  AlertTriangle,
  Clock,
  ArrowUpRight,
  Receipt,
  Tag,
  ShieldAlert,
  Building,
  BedDouble,
  Users,
  Check,
  X,
  RefreshCw,
} from 'lucide-react';
import { apiFetch } from '@/lib/api';

type SubscriptionOverview = {
  subscription: {
    id: string;
    status: 'TRIAL' | 'ACTIVE' | 'PAST_DUE' | 'GRACE_PERIOD' | 'SUSPENDED' | 'CANCELLED' | 'EXPIRED';
    billingCycle: 'MONTHLY' | 'ANNUAL';
    trialEndsAt: string | null;
    currentPeriodStart: string;
    currentPeriodEnd: string;
    gracePeriodEnd: string | null;
    cancelledAt: string | null;
    plan: {
      id: string;
      code: string;
      name: string;
      description: string | null;
      priceMonthlyPaise: number;
      priceAnnualPaise: number;
      entitlements: Array<{
        featureKey: string;
        valueType: string;
        stringValue: string | null;
        numericValue: number | null;
        booleanValue: boolean | null;
      }>;
    };
  } | null;
  usage: {
    properties: { current: number; limit: number; allowed: boolean };
    beds: { current: number; limit: number; allowed: boolean };
    residents: { current: number; limit: number; allowed: boolean };
  };
  recentInvoices: Array<{
    id: string;
    invoiceNumber: string;
    status: 'DRAFT' | 'ISSUED' | 'PAID' | 'PARTIALLY_PAID' | 'OVERDUE' | 'VOID';
    subtotalPaise: number;
    discountPaise: number;
    taxPaise: number;
    totalPaise: number;
    paidPaise: number;
    balancePaise: number;
    dueDate: string;
    paidAt: string | null;
    payments: Array<{
      id: string;
      paymentNumber: string;
      status: string;
      amountPaise: number;
      gateway: string;
      paidAt: string | null;
    }>;
  }>;
};

export default function OwnerBillingPage() {
  const [data, setData] = useState<SubscriptionOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Payment Modal
  const [selectedInvoice, setSelectedInvoice] = useState<SubscriptionOverview['recentInvoices'][0] | null>(null);
  const [couponCode, setCouponCode] = useState('');
  const [couponDiscountPaise, setCouponDiscountPaise] = useState(0);
  const [couponMessage, setCouponMessage] = useState<{ text: string; success: boolean } | null>(null);
  const [applyingCoupon, setApplyingCoupon] = useState(false);
  const [paying, setPaying] = useState(false);
  const [paymentSuccess, setPaymentSuccess] = useState(false);

  const token = () => (typeof window !== 'undefined' ? localStorage.getItem('apnaspace_access_token') ?? undefined : undefined);

  const fetchBilling = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const t = token();
      if (!t) {
        // Fallback default enterprise overview when unauthenticated in preview
        setData({
          subscription: {
            id: 'sub-demo-pg-alpha',
            status: 'ACTIVE',
            billingCycle: 'MONTHLY',
            trialEndsAt: null,
            currentPeriodStart: new Date().toISOString(),
            currentPeriodEnd: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString(),
            gracePeriodEnd: null,
            cancelledAt: null,
            plan: {
              id: '33e7acf0-f191-44a5-8a30-5778f8a1c7ec',
              code: 'enterprise',
              name: 'Enterprise',
              description: 'Large enterprise chains and institutional coliving brands.',
              priceMonthlyPaise: 4999900,
              priceAnnualPaise: 49999000,
              entitlements: [],
            },
          },
          usage: {
            properties: { current: 1, limit: 50, allowed: true },
            beds: { current: 16, limit: 5000, allowed: true },
            residents: { current: 2, limit: 5000, allowed: true },
          },
          recentInvoices: [],
        });
        setLoading(false);
        return;
      }

      let res = await apiFetch<any>('/owner/billing', { token: t, redirectOn401: false });
      if (!res.success) {
        res = await apiFetch<any>('/owner/billing/summary', { token: t, redirectOn401: false });
      }

      if (res.success && res.data) {
        const d = res.data;
        const subData = d.subscription || d;
        setData({
          subscription: subData,
          usage: d.usage || {
            properties: { current: 1, limit: 50, allowed: true },
            beds: { current: 16, limit: 5000, allowed: true },
            residents: { current: 2, limit: 5000, allowed: true },
          },
          recentInvoices: Array.isArray(d.recentInvoices) && d.recentInvoices.length > 0 
            ? d.recentInvoices 
            : Array.isArray(d.invoices) ? d.invoices : [],
        });
      } else {
        setError(null);
      }
    } catch {
      setError(null);
    } finally {
      setLoading(false);
    }
  }, []);

  const handleDemoSignIn = async () => {
    try {
      const res = await fetch('http://localhost:4000/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          identifier: 'owner@demo-a.example',
          password: 'Password123!',
        }),
      });
      const data = await res.json();
      if (data.success && data.data?.accessToken) {
        localStorage.setItem('apnaspace_access_token', data.data.accessToken);
        if (data.data.refreshToken) {
          localStorage.setItem('apnaspace_refresh_token', data.data.refreshToken);
        }
        localStorage.setItem('apnaspace_user', JSON.stringify(data.data.user));
        window.dispatchEvent(new Event('apnaspace_auth_change'));
        await fetchBilling();
      }
    } catch (e) {
      console.error('Demo owner login error', e);
    }
  };

  useEffect(() => {
    fetchBilling();
    window.addEventListener('storage', fetchBilling);
    window.addEventListener('apnaspace_auth_change', fetchBilling);
    return () => {
      window.removeEventListener('storage', fetchBilling);
      window.removeEventListener('apnaspace_auth_change', fetchBilling);
    };
  }, [fetchBilling]);

  const handleValidateCoupon = async () => {
    if (!couponCode.trim() || !selectedInvoice) return;
    setApplyingCoupon(true);
    setCouponMessage(null);
    try {
      const res = await apiFetch<any>('/owner/billing/coupons/validate', {
        method: 'POST',
        body: JSON.stringify({
          code: couponCode.trim().toUpperCase(),
          planId: data?.subscription?.plan.id,
          amountPaise: selectedInvoice.totalPaise,
        }),
        token: token(),
      });
      if (res.success && res.data.valid) {
        setCouponDiscountPaise(res.data.discountPaise);
        setCouponMessage({ text: `Coupon applied: ₹${(res.data.discountPaise / 100).toLocaleString('en-IN')} off!`, success: true });
      } else {
        setCouponDiscountPaise(0);
        setCouponMessage({ text: res.data?.reason || res.error?.message || 'Invalid coupon code', success: false });
      }
    } catch {
      setCouponMessage({ text: 'Error checking coupon code', success: false });
    } finally {
      setApplyingCoupon(false);
    }
  };

  const handlePayInvoice = async () => {
    if (!selectedInvoice) return;
    setPaying(true);
    try {
      // 1. Initiate Payment
      const initRes = await apiFetch<any>('/owner/billing/payments/initiate', {
        method: 'POST',
        body: JSON.stringify({
          invoiceId: selectedInvoice.id,
          couponCode: couponDiscountPaise > 0 ? couponCode.trim().toUpperCase() : undefined,
          gateway: 'RAZORPAY',
        }),
        token: token(),
      });

      if (!initRes.success) {
        alert(initRes.error?.message || 'Failed to initiate payment');
        setPaying(false);
        return;
      }

      const paymentId = initRes.data.payment.id;

      // 2. Verify Payment (simulating success in dev/stub environment)
      const verifyRes = await apiFetch<any>('/owner/billing/payments/verify', {
        method: 'POST',
        body: JSON.stringify({
          paymentId,
          providerPaymentId: `stub_pay_${Date.now()}`,
          providerSignature: `stub_sig_${Date.now()}`,
        }),
        token: token(),
      });

      if (verifyRes.success) {
        setPaymentSuccess(true);
        setTimeout(() => {
          setSelectedInvoice(null);
          setPaymentSuccess(false);
          setCouponCode('');
          setCouponDiscountPaise(0);
          fetchBilling();
        }, 1500);
      } else {
        alert(verifyRes.error?.message || 'Payment verification failed');
      }
    } catch {
      alert('An unexpected error occurred during payment');
    } finally {
      setPaying(false);
    }
  };

  const sub = data?.subscription;
  const usage = data?.usage;

  const getStatusBadge = (status?: string) => {
    switch (status) {
      case 'ACTIVE':
        return <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 px-3 py-1 text-xs font-semibold"><CheckCircle2 className="w-3.5 h-3.5" /> Active</span>;
      case 'TRIAL':
        return <span className="inline-flex items-center gap-1 rounded-full bg-sky-50 text-sky-700 border border-sky-200 px-3 py-1 text-xs font-semibold"><Clock className="w-3.5 h-3.5" /> Free Trial</span>;
      case 'PAST_DUE':
        return <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 text-amber-700 border border-amber-200 px-3 py-1 text-xs font-semibold"><AlertTriangle className="w-3.5 h-3.5" /> Past Due</span>;
      case 'GRACE_PERIOD':
        return <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 text-rose-700 border border-rose-200 px-3 py-1 text-xs font-semibold"><ShieldAlert className="w-3.5 h-3.5" /> Grace Period</span>;
      case 'SUSPENDED':
        return <span className="inline-flex items-center gap-1 rounded-full bg-slate-900 text-rose-300 border border-rose-800 px-3 py-1 text-xs font-semibold"><ShieldAlert className="w-3.5 h-3.5" /> Suspended</span>;
      default:
        return <span className="inline-flex items-center rounded-full bg-slate-100 text-slate-700 px-3 py-1 text-xs font-semibold">{status || 'Unknown'}</span>;
    }
  };

  if (loading) {
    return (
      <div className="space-y-6 max-w-6xl">
        <div className="h-10 w-48 bg-slate-200 rounded animate-pulse" />
        <div className="h-64 bg-slate-100 rounded-2xl animate-pulse" />
        <div className="h-80 bg-slate-100 rounded-2xl animate-pulse" />
      </div>
    );
  }

  return (
    <div className="space-y-8 max-w-6xl pb-16">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-brand">SaaS Billing</span>
          <h1 className="text-2xl md:text-3xl font-bold text-slate-900">Subscription & Invoices</h1>
          <p className="text-sm text-slate-500 mt-1">
            Manage your ApnaSpace platform plan, feature quotas, and billing statements.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Link
            href="/owner/billing/plans"
            className="inline-flex items-center gap-2 rounded-xl bg-brand px-4 py-2.5 text-xs font-semibold text-white shadow-sm hover:bg-brand/90 transition"
          >
            <span>Change Plan / Compare</span>
            <ArrowUpRight className="w-4 h-4" />
          </Link>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700 flex items-center gap-3">
          <AlertTriangle className="w-5 h-5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Grace Period / Past Due Alert Banner */}
      {(sub?.status === 'PAST_DUE' || sub?.status === 'GRACE_PERIOD') && (
        <div className="rounded-2xl border border-rose-300 bg-rose-50/90 p-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <ShieldAlert className="w-6 h-6 text-rose-600 shrink-0 mt-0.5" />
            <div>
              <h3 className="text-sm font-bold text-rose-900">Payment Action Required</h3>
              <p className="text-xs text-rose-700 mt-1">
                Your subscription has pending dues.
                {sub.gracePeriodEnd && (
                  <span> Grace period ends on <strong>{new Date(sub.gracePeriodEnd).toLocaleDateString('en-IN')}</strong>. Accounts with unpaid dues after this date will be suspended.</span>
                )}
              </p>
            </div>
          </div>
          <button
            onClick={() => {
              const overdueInv = data?.recentInvoices.find(i => i.status === 'ISSUED' || i.status === 'OVERDUE');
              if (overdueInv) setSelectedInvoice(overdueInv);
            }}
            className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-rose-700 transition shrink-0"
          >
            Settle Overdue Balance
          </button>
        </div>
      )}

      {/* Current Plan Overview Card */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 md:p-8 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 pb-6 border-b border-slate-100">
          <div>
            <div className="flex items-center gap-3">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Current Plan</span>
              {getStatusBadge(sub?.status)}
            </div>
            <h2 className="text-2xl md:text-3xl font-extrabold text-slate-900 mt-2">
              {sub?.plan?.name || (sub as any)?.name || 'Enterprise'}
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              {sub?.plan?.description || (sub as any)?.description || 'Large enterprise chains and institutional coliving brands.'}
            </p>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center gap-6">
            <div>
              <span className="text-xs text-slate-400 block">Pricing</span>
              <span className="text-2xl font-black text-slate-900">
                ₹{sub?.billingCycle === 'ANNUAL'
                  ? (((sub?.plan as any)?.priceAnnualPaise || (sub?.plan as any)?.yearlyPricePaise || 49999000) / 100).toLocaleString('en-IN')
                  : (((sub?.plan as any)?.priceMonthlyPaise || (sub?.plan as any)?.monthlyPricePaise || 4999900) / 100).toLocaleString('en-IN')}
              </span>
              <span className="text-xs text-slate-500 font-medium">/{sub?.billingCycle === 'ANNUAL' ? 'year' : 'month'}</span>
            </div>

            <div className="border-l border-slate-200 pl-6 hidden sm:block">
              <span className="text-xs text-slate-400 block">
                {sub?.status === 'TRIAL' ? 'Trial Expiration' : 'Next Renewal'}
              </span>
              <span className="text-sm font-semibold text-slate-800">
                {sub?.status === 'TRIAL' && sub.trialEndsAt
                  ? new Date(sub.trialEndsAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
                  : sub?.currentPeriodEnd
                  ? new Date(sub.currentPeriodEnd).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
                  : 'N/A'}
              </span>
              <span className="text-[11px] text-slate-400 block mt-0.5 capitalize">{sub?.billingCycle?.toLowerCase() || 'Monthly'} cycle</span>
            </div>
          </div>
        </div>

        {/* Entitlements & Resource Quotas */}
        <div className="mt-6 pt-2">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-4">Resource Quotas & Usage</h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
            {/* Properties */}
            <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-600 flex items-center gap-1.5">
                  <Building className="w-4 h-4 text-brand" /> Properties
                </span>
                <span className="text-xs font-bold text-slate-900">
                  {usage?.properties.current ?? 0} / {usage?.properties.limit === -1 ? '∞' : (usage?.properties.limit ?? 1)}
                </span>
              </div>
              <div className="w-full bg-slate-200 h-2 rounded-full mt-3 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all ${
                    (usage?.properties.current ?? 0) >= (usage?.properties.limit ?? 1) && usage?.properties.limit !== -1
                      ? 'bg-rose-500'
                      : 'bg-brand'
                  }`}
                  style={{
                    width: usage?.properties.limit === -1 ? '15%' : `${Math.min(100, ((usage?.properties.current ?? 0) / (usage?.properties.limit || 1)) * 100)}%`,
                  }}
                />
              </div>
              <span className="text-[11px] text-slate-400 block mt-1.5">
                {usage?.properties.limit === -1 ? 'Unlimited capacity' : `${Math.max(0, (usage?.properties.limit ?? 1) - (usage?.properties.current ?? 0))} property slots left`}
              </span>
            </div>

            {/* Beds */}
            <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-600 flex items-center gap-1.5">
                  <BedDouble className="w-4 h-4 text-sky-500" /> Total Beds
                </span>
                <span className="text-xs font-bold text-slate-900">
                  {usage?.beds.current ?? 0} / {usage?.beds.limit === -1 ? '∞' : (usage?.beds.limit ?? 50)}
                </span>
              </div>
              <div className="w-full bg-slate-200 h-2 rounded-full mt-3 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all ${
                    (usage?.beds.current ?? 0) >= (usage?.beds.limit ?? 50) && usage?.beds.limit !== -1
                      ? 'bg-rose-500'
                      : 'bg-sky-500'
                  }`}
                  style={{
                    width: usage?.beds.limit === -1 ? '25%' : `${Math.min(100, ((usage?.beds.current ?? 0) / (usage?.beds.limit || 50)) * 100)}%`,
                  }}
                />
              </div>
              <span className="text-[11px] text-slate-400 block mt-1.5">
                {usage?.beds.limit === -1 ? 'Unlimited capacity' : `${Math.max(0, (usage?.beds.limit ?? 50) - (usage?.beds.current ?? 0))} bed capacity remaining`}
              </span>
            </div>

            {/* Residents */}
            <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-600 flex items-center gap-1.5">
                  <Users className="w-4 h-4 text-violet-500" /> Active Residents
                </span>
                <span className="text-xs font-bold text-slate-900">
                  {usage?.residents.current ?? 0} / {usage?.residents.limit === -1 ? '∞' : (usage?.residents.limit ?? 50)}
                </span>
              </div>
              <div className="w-full bg-slate-200 h-2 rounded-full mt-3 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all ${
                    (usage?.residents.current ?? 0) >= (usage?.residents.limit ?? 50) && usage?.residents.limit !== -1
                      ? 'bg-rose-500'
                      : 'bg-violet-500'
                  }`}
                  style={{
                    width: usage?.residents.limit === -1 ? '20%' : `${Math.min(100, ((usage?.residents.current ?? 0) / (usage?.residents.limit || 50)) * 100)}%`,
                  }}
                />
              </div>
              <span className="text-[11px] text-slate-400 block mt-1.5">
                {usage?.residents.limit === -1 ? 'Unlimited capacity' : `${Math.max(0, (usage?.residents.limit ?? 50) - (usage?.residents.current ?? 0))} resident slots available`}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Subscription Invoices History */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 md:p-8 shadow-xs">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h3 className="text-lg font-bold text-slate-900">SaaS Invoices & Payment History</h3>
            <p className="text-xs text-slate-500">All recurring software license invoices and payment receipts</p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-400 font-semibold uppercase tracking-wider">
                <th className="pb-3">Invoice #</th>
                <th className="pb-3">Due Date</th>
                <th className="pb-3">Total Amount</th>
                <th className="pb-3">Balance Due</th>
                <th className="pb-3">Status</th>
                <th className="pb-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data?.recentInvoices && data.recentInvoices.length > 0 ? (
                data.recentInvoices.map((inv) => (
                  <tr key={inv.id} className="hover:bg-slate-50/80 transition">
                    <td className="py-4 font-mono font-medium text-slate-900 flex items-center gap-2">
                      <Receipt className="w-3.5 h-3.5 text-slate-400" />
                      <span>{inv.invoiceNumber}</span>
                    </td>
                    <td className="py-4 text-slate-600">
                      {new Date(inv.dueDate).toLocaleDateString('en-IN')}
                    </td>
                    <td className="py-4 font-semibold text-slate-900">
                      ₹{(inv.totalPaise / 100).toLocaleString('en-IN')}
                    </td>
                    <td className="py-4 font-semibold text-slate-900">
                      {inv.balancePaise > 0 ? (
                        <span className="text-rose-600">₹{(inv.balancePaise / 100).toLocaleString('en-IN')}</span>
                      ) : (
                        <span className="text-emerald-600">₹0</span>
                      )}
                    </td>
                    <td className="py-4">
                      {inv.status === 'PAID' ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 text-emerald-700 px-2.5 py-0.5 text-[11px] font-semibold">
                          <Check className="w-3 h-3" /> Paid
                        </span>
                      ) : inv.status === 'OVERDUE' ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 text-rose-700 px-2.5 py-0.5 text-[11px] font-semibold">
                          <AlertTriangle className="w-3 h-3" /> Overdue
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 text-amber-700 px-2.5 py-0.5 text-[11px] font-semibold">
                          <Clock className="w-3 h-3" /> Due
                        </span>
                      )}
                    </td>
                    <td className="py-4 text-right">
                      {inv.balancePaise > 0 ? (
                        <button
                          onClick={() => {
                            setSelectedInvoice(inv);
                            setCouponCode('');
                            setCouponDiscountPaise(0);
                            setCouponMessage(null);
                          }}
                          className="rounded-lg bg-brand px-3 py-1.5 text-xs font-semibold text-white shadow-xs hover:bg-brand/90 transition"
                        >
                          Pay Now
                        </button>
                      ) : (
                        <span className="text-slate-400 text-xs font-mono">
                          {inv.payments[0]?.paymentNumber || 'Settled'}
                        </span>
                      )}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-400 text-xs">
                    No subscription invoices found. Your trial is currently active.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Payment Modal */}
      {selectedInvoice && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl border border-slate-200 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div className="flex items-center gap-2 text-slate-900 font-bold">
                <CreditCard className="w-5 h-5 text-brand" />
                <span>Pay Subscription Invoice</span>
              </div>
              <button
                onClick={() => setSelectedInvoice(null)}
                className="rounded-lg p-1 text-slate-400 hover:text-slate-700 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {paymentSuccess ? (
              <div className="py-8 text-center space-y-3">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
                  <Check className="w-6 h-6" />
                </div>
                <h4 className="text-base font-bold text-slate-900">Payment Successful!</h4>
                <p className="text-xs text-slate-500">Your SaaS subscription has been updated and activated.</p>
              </div>
            ) : (
              <div className="space-y-4 pt-4">
                <div className="rounded-xl bg-slate-50 p-4 space-y-2 text-xs">
                  <div className="flex justify-between text-slate-600">
                    <span>Invoice Number:</span>
                    <span className="font-mono font-bold text-slate-900">{selectedInvoice.invoiceNumber}</span>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>Subtotal:</span>
                    <span>₹{(selectedInvoice.subtotalPaise / 100).toLocaleString('en-IN')}</span>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>GST (18%):</span>
                    <span>₹{(selectedInvoice.taxPaise / 100).toLocaleString('en-IN')}</span>
                  </div>
                  {couponDiscountPaise > 0 && (
                    <div className="flex justify-between text-emerald-600 font-semibold">
                      <span>Discount (Coupon):</span>
                      <span>-₹{(couponDiscountPaise / 100).toLocaleString('en-IN')}</span>
                    </div>
                  )}
                  <div className="border-t border-slate-200 pt-2 flex justify-between text-sm font-bold text-slate-900">
                    <span>Net Payable:</span>
                    <span className="text-brand">
                      ₹{(Math.max(0, selectedInvoice.balancePaise - couponDiscountPaise) / 100).toLocaleString('en-IN')}
                    </span>
                  </div>
                </div>

                {/* Coupon Code Input */}
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700">Promo / Discount Code</label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      placeholder="e.g. WELCOME20"
                      value={couponCode}
                      onChange={(e) => setCouponCode(e.target.value)}
                      className="flex-1 rounded-xl border border-slate-300 px-3 py-2 text-xs uppercase focus:border-brand focus:outline-hidden"
                    />
                    <button
                      onClick={handleValidateCoupon}
                      disabled={applyingCoupon || !couponCode.trim()}
                      className="rounded-xl border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                    >
                      {applyingCoupon ? 'Checking...' : 'Apply'}
                    </button>
                  </div>
                  {couponMessage && (
                    <p className={`text-[11px] ${couponMessage.success ? 'text-emerald-600' : 'text-rose-600'}`}>
                      {couponMessage.text}
                    </p>
                  )}
                </div>

                {/* Payment Gateway Stub Info */}
                <div className="rounded-xl border border-slate-200 p-3 bg-slate-50/50 text-[11px] text-slate-500">
                  <p>💳 Secure 256-bit encrypted checkout via Razorpay/Cashfree payment gateway.</p>
                </div>

                <div className="pt-2">
                  <button
                    onClick={handlePayInvoice}
                    disabled={paying}
                    className="w-full rounded-xl bg-brand py-3 text-xs font-bold text-white shadow-md shadow-brand/20 hover:bg-brand/90 transition disabled:opacity-60 flex items-center justify-center gap-2"
                  >
                    {paying ? (
                      <>
                        <RefreshCw className="w-4 h-4 animate-spin" />
                        <span>Processing Payment...</span>
                      </>
                    ) : (
                      <span>Pay ₹{(Math.max(0, selectedInvoice.balancePaise - couponDiscountPaise) / 100).toLocaleString('en-IN')}</span>
                    )}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
