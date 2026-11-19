'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Check,
  X,
  ArrowLeft,
  Sparkles,
  Zap,
  Building,
  BedDouble,
  Users,
  ShieldCheck,
  AlertCircle,
  Clock,
  HelpCircle,
} from 'lucide-react';
import { apiFetch } from '@/lib/api';

type PlanItem = {
  id: string;
  slug?: string;
  code?: string;
  name: string;
  description: string | null;
  monthlyPricePaise?: number;
  yearlyPricePaise?: number;
  priceMonthlyPaise?: number;
  priceAnnualPaise?: number;
  active?: boolean;
  isActive?: boolean;
  isCustom?: boolean;
  entitlements: Array<{
    featureKey: string;
    valueType: string;
    stringValue?: string | null;
    intValue?: number | null;
    numericValue?: number | null;
    boolValue?: boolean | null;
    booleanValue?: boolean | null;
  }>;
};

type CurrentBilling = {
  subscription: {
    id: string;
    planId: string;
    billingCycle: 'MONTHLY' | 'ANNUAL';
    status: string;
    plan: {
      id: string;
      code: string;
      name: string;
    };
  } | null;
};

export default function OwnerBillingPlansPage() {
  const router = useRouter();
  const [plans, setPlans] = useState<PlanItem[]>([]);
  const [currentSub, setCurrentSub] = useState<CurrentBilling['subscription'] | null>(null);
  const [billingCycle, setBillingCycle] = useState<'MONTHLY' | 'ANNUAL'>('MONTHLY');
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const token = () => (typeof window !== 'undefined' ? localStorage.getItem('apnaspace_access_token') ?? undefined : undefined);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      let plansRes = await apiFetch<PlanItem[]>('/owner/billing/plans', { token: token() });
      if (!plansRes.success) {
        plansRes = await apiFetch<PlanItem[]>('/subscriptions/plans');
      }
      const billingRes = await apiFetch<CurrentBilling>('/owner/billing', { token: token() });

      if (plansRes.success) {
        setPlans(plansRes.data);
      }
      if (billingRes.success && billingRes.data.subscription) {
        setCurrentSub(billingRes.data.subscription);
        setBillingCycle(billingRes.data.subscription.billingCycle || 'MONTHLY');
      }
    } catch {
      setError('Unable to load subscription plans.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSelectPlan = async (plan: PlanItem) => {
    if (plan.id === currentSub?.planId) return;

    // Check if it's an upgrade or downgrade
    const planPrice = plan.monthlyPricePaise ?? plan.priceMonthlyPaise ?? 0;
    const currentPrice = currentSub?.plan ? ((plans.find(p => p.id === currentSub?.planId)?.monthlyPricePaise ?? plans.find(p => p.id === currentSub?.planId)?.priceMonthlyPaise) || 0) : 0;
    const isUpgrade = planPrice >= currentPrice;

    setActionLoading(plan.id);
    setError(null);

    try {
      if (isUpgrade) {
        const res = await apiFetch<any>('/owner/billing/upgrade', {
          method: 'POST',
          body: JSON.stringify({
            newPlanId: plan.id,
            billingCycle,
          }),
          token: token(),
        });
        if (res.success) {
          router.push('/owner/billing');
        } else {
          setError(res.error?.message || 'Upgrade request could not be completed.');
        }
      } else {
        // Downgrade
        const confirm = window.confirm(
          `Are you sure you want to downgrade to ${plan.name}? Your limits will be reduced.`,
        );
        if (!confirm) {
          setActionLoading(null);
          return;
        }

        const res = await apiFetch<any>('/owner/billing/downgrade', {
          method: 'POST',
          body: JSON.stringify({
            newPlanId: plan.id,
          }),
          token: token(),
        });
        if (res.success) {
          router.push('/owner/billing');
        } else {
          if (res.error?.code === 'PLAN_LIMIT_REACHED' || (res.error as any)?.details?.code === 'PLAN_LIMIT_REACHED') {
            setError('Cannot downgrade: your current property, bed, or resident count exceeds this plan\'s quota. Please remove excess inventory first.');
          } else {
            setError(res.error?.message || 'Downgrade request failed.');
          }
        }
      }
    } catch {
      setError('Network error while processing plan transition.');
    } finally {
      setActionLoading(null);
    }
  };

  const getEntitlementValue = (plan: PlanItem, key: string) => {
    const ent = plan.entitlements?.find((e) => e.featureKey === key);
    if (!ent) return null;
    if (ent.valueType === 'NUMERIC' || ent.valueType === 'INTEGER') {
      return ent.intValue ?? ent.numericValue;
    }
    if (ent.valueType === 'BOOLEAN') {
      return ent.boolValue ?? ent.booleanValue;
    }
    return ent.stringValue;
  };

  if (loading) {
    return (
      <div className="space-y-6 max-w-6xl pb-16">
        <div className="h-8 w-40 bg-slate-200 rounded animate-pulse" />
        <div className="h-96 bg-slate-100 rounded-2xl animate-pulse" />
      </div>
    );
  }

  return (
    <div className="space-y-8 max-w-6xl pb-16">
      {/* Back & Breadcrumb */}
      <div>
        <Link
          href="/owner/billing"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-900 transition mb-3"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Billing & Invoices</span>
        </Link>
        <span className="text-xs font-bold uppercase tracking-wider text-brand block">Pricing Tiers</span>
        <h1 className="text-3xl font-extrabold text-slate-900">Choose the Right Plan for Your PG Fleet</h1>
        <p className="text-sm text-slate-500 mt-1 max-w-2xl">
          Scale effortlessly from a single standalone hostel to a multi-city PG enterprise. Transparent pricing with no hidden charges.
        </p>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-xs font-medium text-rose-700 flex items-center gap-3">
          <AlertCircle className="w-5 h-5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Billing Cycle Switcher */}
      <div className="flex items-center justify-center pt-2">
        <div className="inline-flex items-center rounded-2xl bg-slate-200/80 p-1.5 text-xs font-semibold shadow-inner">
          <button
            onClick={() => setBillingCycle('MONTHLY')}
            className={`rounded-xl px-5 py-2 transition ${
              billingCycle === 'MONTHLY' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Monthly Billing
          </button>
          <button
            onClick={() => setBillingCycle('ANNUAL')}
            className={`rounded-xl px-5 py-2 flex items-center gap-2 transition ${
              billingCycle === 'ANNUAL' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <span>Annual Billing</span>
            <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
              Save ~17%
            </span>
          </button>
        </div>
      </div>

      {/* Plan Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 items-stretch">
        {plans.map((plan) => {
          const isCurrent = plan.id === currentSub?.planId;
          const planCode = (plan.code || plan.slug || '').toUpperCase();
          const isPopular = planCode === 'GROWTH' || planCode === 'PROFESSIONAL';
          const maxProps = getEntitlementValue(plan, 'MAX_PROPERTIES');
          const maxBeds = getEntitlementValue(plan, 'MAX_BEDS');
          const maxResidents = getEntitlementValue(plan, 'MAX_RESIDENTS');
          const hasWhatsapp = getEntitlementValue(plan, 'WHATSAPP_NOTIFICATIONS') === true;
          const hasCustomRoles = getEntitlementValue(plan, 'CUSTOM_ROLES') === true;
          const hasPrioritySupport = getEntitlementValue(plan, 'PRIORITY_SUPPORT') === true;
          const hasApiAccess = getEntitlementValue(plan, 'API_ACCESS') === true;

          const priceMonthly = plan.monthlyPricePaise ?? plan.priceMonthlyPaise ?? 0;
          const priceAnnual = plan.yearlyPricePaise ?? plan.priceAnnualPaise ?? 0;
          const pricePaise = billingCycle === 'ANNUAL' ? priceAnnual : priceMonthly;
          const monthlyEquivalent = billingCycle === 'ANNUAL' ? Math.round(priceAnnual / 12) : priceMonthly;

          return (
            <div
              key={plan.id}
              className={`rounded-3xl p-6 flex flex-col justify-between transition-all relative ${
                isPopular
                  ? 'border-2 border-brand bg-white shadow-lg shadow-brand/10'
                  : 'border border-slate-200 bg-white hover:border-slate-300 shadow-xs'
              }`}
            >
              {isPopular && (
                <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 rounded-full bg-brand px-3 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-white shadow-xs">
                  Most Popular
                </div>
              )}

              <div>
                <div className="flex items-center justify-between">
                  <h3 className="text-xl font-extrabold text-slate-900">{plan.name}</h3>
                  {isCurrent && (
                    <span className="rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 px-2.5 py-0.5 text-[10px] font-bold">
                      Current
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-500 mt-2 min-h-[36px]">{plan.description}</p>

                {/* Price */}
                <div className="mt-5 pb-6 border-b border-slate-100">
                  <div className="flex items-baseline gap-1">
                    <span className="text-3xl font-black text-slate-900">
                      ₹{(monthlyEquivalent / 100).toLocaleString('en-IN')}
                    </span>
                    <span className="text-xs text-slate-400 font-medium">/mo</span>
                  </div>
                  {billingCycle === 'ANNUAL' && (
                    <span className="text-[11px] text-slate-400 block mt-1">
                      Billed annually at ₹{(pricePaise / 100).toLocaleString('en-IN')}/year
                    </span>
                  )}
                </div>

                {/* Quotas & Features */}
                <div className="py-6 space-y-3.5 text-xs text-slate-700">
                  <div className="flex items-center gap-2.5 font-semibold text-slate-900">
                    <Building className="w-4 h-4 text-brand shrink-0" />
                    <span>{maxProps === -1 ? 'Unlimited Properties' : `Up to ${maxProps} Property`}</span>
                  </div>
                  <div className="flex items-center gap-2.5 font-semibold text-slate-900">
                    <BedDouble className="w-4 h-4 text-sky-500 shrink-0" />
                    <span>{maxBeds === -1 ? 'Unlimited Beds' : `Up to ${maxBeds} Beds`}</span>
                  </div>
                  <div className="flex items-center gap-2.5 font-semibold text-slate-900">
                    <Users className="w-4 h-4 text-violet-500 shrink-0" />
                    <span>{maxResidents === -1 ? 'Unlimited Residents' : `Up to ${maxResidents} Residents`}</span>
                  </div>

                  <div className="pt-2 border-t border-slate-100 space-y-2.5">
                    <div className="flex items-center gap-2">
                      {hasWhatsapp ? (
                        <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                      ) : (
                        <X className="w-4 h-4 text-slate-300 shrink-0" />
                      )}
                      <span className={hasWhatsapp ? 'text-slate-800' : 'text-slate-400'}>
                        WhatsApp rent reminders
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      {hasCustomRoles ? (
                        <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                      ) : (
                        <X className="w-4 h-4 text-slate-300 shrink-0" />
                      )}
                      <span className={hasCustomRoles ? 'text-slate-800' : 'text-slate-400'}>
                        Custom staff roles & RBAC
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      {hasPrioritySupport ? (
                        <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                      ) : (
                        <X className="w-4 h-4 text-slate-300 shrink-0" />
                      )}
                      <span className={hasPrioritySupport ? 'text-slate-800' : 'text-slate-400'}>
                        Priority 24/7 Phone Support
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      {hasApiAccess ? (
                        <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                      ) : (
                        <X className="w-4 h-4 text-slate-300 shrink-0" />
                      )}
                      <span className={hasApiAccess ? 'text-slate-800' : 'text-slate-400'}>
                        Webhooks & Public API
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Action CTA */}
              <div className="pt-4">
                {isCurrent ? (
                  <button
                    disabled
                    className="w-full rounded-2xl bg-slate-100 py-3 text-xs font-bold text-slate-400 cursor-default"
                  >
                    Current Plan
                  </button>
                ) : (
                  <button
                    onClick={() => handleSelectPlan(plan)}
                    disabled={actionLoading === plan.id}
                    className={`w-full rounded-2xl py-3 text-xs font-bold shadow-md transition disabled:opacity-50 ${
                      isPopular
                        ? 'bg-brand text-white shadow-brand/20 hover:bg-brand/90'
                        : 'bg-slate-900 text-white hover:bg-slate-800'
                    }`}
                  >
                    {actionLoading === plan.id ? 'Processing...' : `Switch to ${plan.name}`}
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* FAQ Section */}
      <div className="rounded-3xl border border-slate-200 bg-white p-8 shadow-xs mt-12 space-y-6">
        <div className="flex items-center gap-2 text-slate-900 font-bold text-lg">
          <HelpCircle className="w-5 h-5 text-brand" />
          <span>Frequently Asked Questions</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs text-slate-600">
          <div className="space-y-1.5">
            <h4 className="font-bold text-slate-900">How does upgrade billing work?</h4>
            <p className="leading-relaxed">
              When upgrading, a pro-rated invoice is generated immediately for the remainder of your cycle, unlocking higher bed and property limits instantly upon settlement.
            </p>
          </div>

          <div className="space-y-1.5">
            <h4 className="font-bold text-slate-900">Can I downgrade my plan anytime?</h4>
            <p className="leading-relaxed">
              Yes, provided your current active properties, beds, and residents are within the limits of the target tier. If you have more beds than the lower tier allows, you must reduce inventory first.
            </p>
          </div>

          <div className="space-y-1.5">
            <h4 className="font-bold text-slate-900">What payment methods are supported?</h4>
            <p className="leading-relaxed">
              We accept UPI (Google Pay, PhonePe, Paytm), NetBanking across 50+ banks, corporate cards, and debit/credit cards with automated GST invoicing.
            </p>
          </div>

          <div className="space-y-1.5">
            <h4 className="font-bold text-slate-900">What happens if a subscription payment fails?</h4>
            <p className="leading-relaxed">
              Your account enters a 7-day grace period. During grace period, all management functions stay online while we send automated reminder alerts. After 7 days without settlement, the account is suspended.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
