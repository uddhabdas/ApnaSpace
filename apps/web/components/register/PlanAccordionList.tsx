'use client';

import React from 'react';
import {
  Rocket,
  TrendingUp,
  Briefcase,
  Crown,
  ChevronDown,
  ChevronUp,
  CheckCircle2,
  XCircle,
  Star,
  Building2,
  Bed,
  Users,
} from 'lucide-react';

export type PlanEntitlement = {
  featureKey: string;
  valueType: 'BOOLEAN' | 'INTEGER';
  intValue?: number | null;
  boolValue?: boolean | null;
  numericValue?: number | null;
  booleanValue?: boolean | null;
};

export type SubscriptionPlanItem = {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
  monthlyPricePaise: number;
  yearlyPricePaise: number;
  currency?: string;
  trialDays?: number;
  entitlements: PlanEntitlement[];
};

function getIntEntitlement(plan: SubscriptionPlanItem, key: string): number | null {
  const ent = plan.entitlements?.find((e) => e.featureKey === key);
  if (!ent) return null;
  return ent.intValue ?? ent.numericValue ?? null;
}

function getBoolEntitlement(plan: SubscriptionPlanItem, key: string): boolean | null {
  const ent = plan.entitlements?.find((e) => e.featureKey === key);
  if (!ent) return null;
  return ent.boolValue ?? ent.booleanValue ?? null;
}

function getPlanIcon(slug: string) {
  const s = slug.toLowerCase();
  if (s.includes('starter')) return { Icon: Rocket, bg: 'bg-blue-50 text-[#0064F6]' };
  if (s.includes('growth')) return { Icon: TrendingUp, bg: 'bg-sky-50 text-[#0064F6]' };
  if (s.includes('professional') || s.includes('pro')) {
    return { Icon: Briefcase, bg: 'bg-indigo-50 text-indigo-600' };
  }
  return { Icon: Crown, bg: 'bg-amber-50 text-amber-600' };
}

function formatLimit(val: number | null, singular: string, plural: string): string {
  if (val === null) return `Custom ${plural}`;
  if (val >= 5000) return `Unlimited ${plural}`;
  return val === 1 ? `1 ${singular}` : `Up to ${val} ${plural}`;
}

export function PlanAccordionList({
  plans,
  billingCycle,
  selectedPlanId,
  expandedPlanId,
  onSelectPlan,
}: {
  plans: SubscriptionPlanItem[];
  billingCycle: 'MONTHLY' | 'YEARLY';
  selectedPlanId: string;
  expandedPlanId: string | null;
  onSelectPlan: (planId: string) => void;
}) {
  return (
    <div className="space-y-3">
      {plans.map((plan) => {
        const isSelected = plan.id === selectedPlanId;
        const isExpanded = plan.id === expandedPlanId;
        const isPopular = plan.slug.toLowerCase() === 'growth';
        const pricePaise =
          billingCycle === 'YEARLY' ? plan.yearlyPricePaise : plan.monthlyPricePaise;
        const { Icon, bg } = getPlanIcon(plan.slug);

        const maxProperties = getIntEntitlement(plan, 'MAX_PROPERTIES');
        const maxBeds = getIntEntitlement(plan, 'MAX_BEDS');
        const maxResidents = getIntEntitlement(plan, 'MAX_RESIDENTS');
        const maxManagers = getIntEntitlement(plan, 'MAX_MANAGERS');
        const maxStaff = getIntEntitlement(plan, 'MAX_STAFF');

        const whatsIncluded: Array<{ label: string; enabled: boolean }> = [
          {
            label: formatLimit(maxProperties, 'Property', 'Properties'),
            enabled: true,
          },
          {
            label: formatLimit(maxBeds, 'Bed', 'Beds'),
            enabled: true,
          },
          {
            label: formatLimit(maxResidents, 'Resident', 'Residents'),
            enabled: true,
          },
          {
            label:
              maxManagers !== null
                ? `${maxManagers} ${maxManagers === 1 ? 'Manager' : 'Managers'} & ${maxStaff ?? 0} Staff`
                : 'Multi-role Staff Access',
            enabled: true,
          },
          {
            label: 'Public PG Discovery Listing',
            enabled: getBoolEntitlement(plan, 'PUBLIC_PG_DISCOVERY') ?? true,
          },
        ];

        const additionalFeatures: Array<{ label: string; enabled: boolean }> = [
          {
            label: 'Online UPI / Card Payments',
            enabled: Boolean(getBoolEntitlement(plan, 'ONLINE_PAYMENTS')),
          },
          {
            label: 'Digital KYC Verification',
            enabled: Boolean(getBoolEntitlement(plan, 'KYC')),
          },
          {
            label: 'WhatsApp Notifications',
            enabled: Boolean(getBoolEntitlement(plan, 'WHATSAPP_NOTIFICATIONS')),
          },
          {
            label: 'SMS & Email Alerts',
            enabled:
              Boolean(getBoolEntitlement(plan, 'SMS_NOTIFICATIONS')) ||
              Boolean(getBoolEntitlement(plan, 'EMAIL_NOTIFICATIONS')),
          },
          {
            label: 'Custom PG Domain URL',
            enabled:
              plan.slug.toLowerCase() !== 'growth' &&
              Boolean(getBoolEntitlement(plan, 'CUSTOM_PG_URL')),
          },
          {
            label: 'Advanced Analytics & Exports',
            enabled:
              Boolean(getBoolEntitlement(plan, 'ADVANCED_ANALYTICS')) ||
              Boolean(getBoolEntitlement(plan, 'EXPORT_REPORTS')),
          },
        ];

        const slugLower = plan.slug.toLowerCase();
        const supportItems: Array<{ label: string; enabled: boolean }> = [
          {
            label:
              slugLower === 'enterprise'
                ? '24/7 Priority SLA Support'
                : slugLower === 'professional' || slugLower === 'growth'
                  ? 'Priority Email & Chat Support'
                  : 'Standard Email Support',
            enabled: true,
          },
          {
            label: 'Dedicated Account Manager',
            enabled: slugLower === 'enterprise' || slugLower === 'professional',
          },
          {
            label: `${plan.trialDays ?? 14}-Day Trial Window`,
            enabled: true,
          },
        ];

        return (
          <div
            key={plan.id}
            className={`relative rounded-2xl border transition-all ${
              isSelected
                ? 'border-[#0064F6] bg-[#EFF6FF]/60 ring-2 ring-[#0064F6]/15 shadow-xs'
                : 'border-slate-200 bg-white hover:border-slate-300'
            }`}
          >
            {isPopular && (
              <div className="absolute -top-2.5 left-4 inline-flex items-center gap-1 rounded-full bg-[#0064F6] px-2.5 py-0.5 text-[10px] font-bold text-white shadow-xs">
                <Star className="w-2.5 h-2.5 fill-amber-300 text-amber-300" />
                <span>Most Popular</span>
              </div>
            )}

            <button
              type="button"
              onClick={() => onSelectPlan(plan.id)}
              aria-expanded={isExpanded}
              className="w-full text-left p-4 flex items-center justify-between gap-3"
            >
              <div className="flex items-start gap-3 min-w-0">
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${bg}`}
                >
                  <Icon className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm sm:text-base font-bold text-[#0F172A]">
                      {plan.name}
                    </span>
                    {isSelected && (
                      <span className="px-2 py-0.5 rounded-full bg-blue-100 text-[#0064F6] text-[10px] font-bold">
                        Selected
                      </span>
                    )}
                  </div>
                  {plan.description && (
                    <p className="text-xs text-slate-500 mt-0.5 line-clamp-1">
                      {plan.description}
                    </p>
                  )}
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1.5 text-[11px] font-medium text-slate-600">
                    <span className="inline-flex items-center gap-1">
                      <Building2 className="w-3 h-3 text-slate-400" />
                      {formatLimit(maxProperties, 'Property', 'Properties')}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Bed className="w-3 h-3 text-slate-400" />
                      {formatLimit(maxBeds, 'Bed', 'Beds')}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Users className="w-3 h-3 text-slate-400" />
                      {formatLimit(maxResidents, 'Resident', 'Residents')}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-3 shrink-0">
                <div className="text-right">
                  <p className="text-base sm:text-lg font-extrabold text-[#0F172A]">
                    ₹{Math.round(pricePaise / 100).toLocaleString('en-IN')}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    /{billingCycle === 'YEARLY' ? 'year' : 'month'}
                  </p>
                </div>
                {isExpanded ? (
                  <ChevronUp className="w-4 h-4 text-slate-500" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-slate-400" />
                )}
              </div>
            </button>

            {isExpanded && (
              <div className="px-4 pb-4 pt-3 border-t border-slate-200/80 bg-white/90 rounded-b-2xl">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {/* Column 1: What's Included */}
                  <div className="space-y-2">
                    <p className="text-xs font-bold text-[#0F172A]">What&apos;s Included</p>
                    <ul className="space-y-1.5">
                      {whatsIncluded.map((item) => (
                        <li
                          key={item.label}
                          className={`flex items-start gap-2 text-xs ${
                            item.enabled ? 'text-slate-700' : 'text-slate-400 line-through'
                          }`}
                        >
                          {item.enabled ? (
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                          ) : (
                            <XCircle className="w-3.5 h-3.5 text-slate-300 shrink-0 mt-0.5" />
                          )}
                          <span>{item.label}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Column 2: Additional Features */}
                  <div className="space-y-2">
                    <p className="text-xs font-bold text-[#0F172A]">Additional Features</p>
                    <ul className="space-y-1.5">
                      {additionalFeatures.map((item) => (
                        <li
                          key={item.label}
                          className={`flex items-start gap-2 text-xs ${
                            item.enabled ? 'text-slate-700' : 'text-slate-400'
                          }`}
                        >
                          {item.enabled ? (
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                          ) : (
                            <XCircle className="w-3.5 h-3.5 text-slate-300 shrink-0 mt-0.5" />
                          )}
                          <span>{item.label}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Column 3: Support */}
                  <div className="space-y-2">
                    <p className="text-xs font-bold text-[#0F172A]">Support</p>
                    <ul className="space-y-1.5">
                      {supportItems.map((item) => (
                        <li
                          key={item.label}
                          className={`flex items-start gap-2 text-xs ${
                            item.enabled ? 'text-slate-700' : 'text-slate-400'
                          }`}
                        >
                          {item.enabled ? (
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                          ) : (
                            <XCircle className="w-3.5 h-3.5 text-slate-300 shrink-0 mt-0.5" />
                          )}
                          <span>{item.label}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
