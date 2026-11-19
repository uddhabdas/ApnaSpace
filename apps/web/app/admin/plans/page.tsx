'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import {
  Plus,
  Building,
  BedDouble,
  Users,
  ShieldCheck,
  X,
  Sparkles,
  AlertCircle,
  CheckCircle2,
  Clock,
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
  trialDays: number;
  active?: boolean;
  isActive?: boolean;
  isCustom?: boolean;
  entitlements: Array<{
    id?: string;
    featureKey: string;
    valueType: string;
    stringValue?: string | null;
    intValue?: number | null;
    numericValue?: number | null;
    boolValue?: boolean | null;
    booleanValue?: boolean | null;
  }>;
};

export default function AdminPlansPage() {
  const [plans, setPlans] = useState<PlanItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Modal State
  const [modalOpen, setModalOpen] = useState(false);
  const [formCode, setFormCode] = useState('');
  const [formName, setFormName] = useState('');
  const [formDescription, setFormDescription] = useState('');
  const [formPriceMonthly, setFormPriceMonthly] = useState('2499');
  const [formPriceAnnual, setFormPriceAnnual] = useState('24990');
  const [formTrialDays, setFormTrialDays] = useState('14');
  const [formMaxProperties, setFormMaxProperties] = useState('2');
  const [formMaxBeds, setFormMaxBeds] = useState('100');
  const [formMaxResidents, setFormMaxResidents] = useState('100');
  const [formWhatsapp, setFormWhatsapp] = useState(true);
  const [formCustomRoles, setFormCustomRoles] = useState(false);
  const [formPrioritySupport, setFormPrioritySupport] = useState(false);
  const [formSubmitting, setFormSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const token = () =>
    typeof window !== 'undefined'
      ? localStorage.getItem('apnaspace_access_token') ?? undefined
      : undefined;

  const fetchPlans = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      // Try platform admin endpoint first, then public fallback
      let res = await apiFetch<PlanItem[]>('/platform/plans', { token: token() });
      if (!res.success) {
        res = await apiFetch<PlanItem[]>('/subscriptions/plans');
      }

      if (!res.success) {
        setError(res.error?.message || 'Failed to fetch platform plans');
      } else {
        setPlans(res.data);
      }
    } catch {
      setError('Unable to load plans');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPlans();
  }, [fetchPlans]);

  const getPlanCode = (plan: PlanItem) => {
    return (plan.code || plan.slug || '').toUpperCase();
  };

  const getMonthlyPrice = (plan: PlanItem) => {
    const raw = plan.monthlyPricePaise ?? plan.priceMonthlyPaise ?? 0;
    const paise = typeof raw === 'string' ? parseInt(raw, 10) : Number(raw);
    return isNaN(paise) ? 0 : Math.round(paise / 100);
  };

  const getAnnualPrice = (plan: PlanItem) => {
    const raw = plan.yearlyPricePaise ?? plan.priceAnnualPaise ?? 0;
    const paise = typeof raw === 'string' ? parseInt(raw, 10) : Number(raw);
    return isNaN(paise) ? 0 : Math.round(paise / 100);
  };

  const isPlanActive = (plan: PlanItem) => {
    if (plan.active !== undefined) return Boolean(plan.active);
    if (plan.isActive !== undefined) return Boolean(plan.isActive);
    return true;
  };

  const getEntitlementVal = (plan: PlanItem, key: string) => {
    const ent = plan.entitlements?.find((e) => e.featureKey === key);
    if (!ent) return '—';
    if (ent.valueType === 'INTEGER' || ent.valueType === 'NUMERIC') {
      const val = ent.intValue ?? ent.numericValue;
      if (val === undefined || val === null) return '—';
      return val === -1 ? 'Unlimited' : val.toLocaleString('en-IN');
    }
    if (ent.valueType === 'BOOLEAN') {
      const val = ent.boolValue ?? ent.booleanValue;
      return val ? 'Yes' : 'No';
    }
    return ent.stringValue ?? '—';
  };

  const getCustomRolesVal = (plan: PlanItem) => {
    const customRoleEnt = plan.entitlements?.find((e) => e.featureKey === 'CUSTOM_ROLES');
    if (customRoleEnt) {
      const val = customRoleEnt.boolValue ?? customRoleEnt.booleanValue;
      return val ? 'Yes' : 'No';
    }
    const managers =
      plan.entitlements?.find((e) => e.featureKey === 'MAX_MANAGERS')?.intValue ??
      plan.entitlements?.find((e) => e.featureKey === 'MAX_MANAGERS')?.numericValue ??
      0;
    return managers > 1 ? 'Yes' : 'No';
  };

  const handleToggleActive = async (plan: PlanItem) => {
    const nextActive = !isPlanActive(plan);
    try {
      const res = await apiFetch<any>(`/platform/plans/${plan.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ active: nextActive }),
        token: token(),
      });
      if (res.success) {
        fetchPlans();
      } else {
        alert(res.error?.message || 'Failed to update plan status');
      }
    } catch {
      alert('Error updating plan');
    }
  };

  const handleCreatePlan = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormSubmitting(true);
    setFormError(null);

    const slug = formCode
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9-]/g, '-');

    if (!slug) {
      setFormError('Please enter a valid plan code/slug');
      setFormSubmitting(false);
      return;
    }

    const entitlements = [
      { featureKey: 'MAX_PROPERTIES', valueType: 'INTEGER' as const, intValue: Number(formMaxProperties) || 1 },
      { featureKey: 'MAX_BEDS', valueType: 'INTEGER' as const, intValue: Number(formMaxBeds) || 100 },
      { featureKey: 'MAX_RESIDENTS', valueType: 'INTEGER' as const, intValue: Number(formMaxResidents) || 100 },
      { featureKey: 'WHATSAPP_NOTIFICATIONS', valueType: 'BOOLEAN' as const, boolValue: Boolean(formWhatsapp) },
      { featureKey: 'CUSTOM_ROLES', valueType: 'BOOLEAN' as const, boolValue: Boolean(formCustomRoles) },
      { featureKey: 'PRIORITY_SUPPORT', valueType: 'BOOLEAN' as const, boolValue: Boolean(formPrioritySupport) },
    ];

    try {
      const res = await apiFetch<any>('/platform/plans', {
        method: 'POST',
        body: JSON.stringify({
          name: formName.trim(),
          slug,
          description: formDescription.trim() || undefined,
          monthlyPricePaise: Math.round(Number(formPriceMonthly) * 100),
          yearlyPricePaise: Math.round(Number(formPriceAnnual) * 100),
          currency: 'INR',
          trialDays: Number(formTrialDays) || 14,
          active: true,
          entitlements,
        }),
        token: token(),
      });

      if (res.success) {
        setModalOpen(false);
        setFormCode('');
        setFormName('');
        setFormDescription('');
        fetchPlans();
      } else {
        setFormError(res.error?.message || 'Failed to create plan');
      }
    } catch {
      setFormError('Network error while creating plan');
    } finally {
      setFormSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-blue-600 block">
            Pricing Engine
          </span>
          <h1 className="text-2xl md:text-3xl font-extrabold text-slate-900 tracking-tight">
            Plans & Entitlements
          </h1>
          <p className="mt-1 text-xs text-slate-500">
            Define software tiers, resource quotas, feature flags, and multi-tenancy commercial packaging.
          </p>
        </div>
        <button
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-semibold text-white shadow-xs hover:bg-blue-700 transition active:scale-[0.98]"
        >
          <Plus className="w-4 h-4" />
          <span>New Custom Plan</span>
        </button>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-xs font-medium text-rose-700 flex items-center gap-3">
          <AlertCircle className="w-5 h-5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Plans Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {loading ? (
          [...Array(4)].map((_, i) => (
            <div key={i} className="h-96 rounded-2xl border border-slate-200 bg-white p-6 animate-pulse" />
          ))
        ) : (
          plans.map((plan) => {
            const active = isPlanActive(plan);
            const monthlyPrice = getMonthlyPrice(plan);
            const annualPrice = getAnnualPrice(plan);
            const isCustom = plan.isCustom ?? false;

            return (
              <div
                key={plan.id}
                className="rounded-2xl border border-slate-200 bg-white p-6 flex flex-col justify-between shadow-xs hover:border-slate-300 hover:shadow-md transition"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="rounded-md bg-slate-100 border border-slate-200 px-2.5 py-0.5 text-[10px] font-mono font-bold text-slate-600 uppercase">
                      {getPlanCode(plan)}
                    </span>
                    <button
                      onClick={() => handleToggleActive(plan)}
                      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[10px] font-bold transition ${
                        active
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100'
                          : 'bg-slate-100 text-slate-500 border border-slate-200 hover:bg-slate-200'
                      }`}
                      title={active ? 'Click to deactivate' : 'Click to activate'}
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          active ? 'bg-emerald-500 animate-pulse' : 'bg-slate-400'
                        }`}
                      />
                      {active ? 'Active' : 'Inactive'}
                    </button>
                  </div>

                  <h3 className="text-xl font-bold text-slate-900 mt-3">{plan.name}</h3>
                  <p className="text-xs text-slate-500 mt-1 min-h-[32px] line-clamp-2">
                    {plan.description || 'Standard platform tier'}
                  </p>

                  <div className="mt-4 pt-4 border-t border-slate-100">
                    <div className="flex items-baseline gap-1">
                      <span className="text-2xl font-black text-slate-900">
                        ₹{monthlyPrice.toLocaleString('en-IN')}
                      </span>
                      <span className="text-xs font-semibold text-slate-500">/mo</span>
                    </div>
                    <span className="text-[11px] text-slate-500 block mt-0.5 font-medium">
                      ₹{annualPrice.toLocaleString('en-IN')}/year
                    </span>
                  </div>

                  {/* Quotas */}
                  <div className="mt-4 pt-4 border-t border-slate-100 space-y-2 text-xs">
                    <div className="flex justify-between items-center text-slate-600">
                      <span className="text-slate-500">Properties:</span>
                      <span className="font-semibold text-slate-900">
                        {getEntitlementVal(plan, 'MAX_PROPERTIES')}
                      </span>
                    </div>
                    <div className="flex justify-between items-center text-slate-600">
                      <span className="text-slate-500">Beds:</span>
                      <span className="font-semibold text-slate-900">
                        {getEntitlementVal(plan, 'MAX_BEDS')}
                      </span>
                    </div>
                    <div className="flex justify-between items-center text-slate-600">
                      <span className="text-slate-500">Residents:</span>
                      <span className="font-semibold text-slate-900">
                        {getEntitlementVal(plan, 'MAX_RESIDENTS')}
                      </span>
                    </div>
                    <div className="flex justify-between items-center text-slate-600">
                      <span className="text-slate-500">WhatsApp Alerts:</span>
                      <span
                        className={`font-semibold ${
                          getEntitlementVal(plan, 'WHATSAPP_NOTIFICATIONS') === 'Yes'
                            ? 'text-emerald-600'
                            : 'text-slate-500'
                        }`}
                      >
                        {getEntitlementVal(plan, 'WHATSAPP_NOTIFICATIONS')}
                      </span>
                    </div>
                    <div className="flex justify-between items-center text-slate-600">
                      <span className="text-slate-500">Custom Roles:</span>
                      <span className="font-semibold text-slate-900">{getCustomRolesVal(plan)}</span>
                    </div>
                  </div>
                </div>

                <div className="pt-6 border-t border-slate-100 mt-4 flex items-center justify-between text-[11px] text-slate-500">
                  <span className="inline-flex items-center gap-1 font-medium">
                    <Clock className="w-3.5 h-3.5 text-slate-400" />
                    {plan.trialDays}-day trial
                  </span>
                  <span className="font-medium text-slate-600">
                    {isCustom ? 'Custom Tier' : 'System Default'}
                  </span>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Create Custom Plan Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white border border-slate-200 p-6 shadow-2xl text-slate-900 animate-in fade-in zoom-in-95 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div className="flex items-center gap-2 font-bold text-slate-900">
                <Sparkles className="w-5 h-5 text-blue-600" />
                <span>Create New SaaS Plan</span>
              </div>
              <button
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreatePlan} className="pt-4 space-y-4 text-xs">
              {formError && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-rose-700 font-medium">
                  {formError}
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-semibold text-slate-700">Plan Slug / Code (Unique)</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. vip-scale"
                    value={formCode}
                    onChange={(e) => setFormCode(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-'))}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-slate-900 focus:bg-white focus:border-blue-500 focus:outline-hidden"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-semibold text-slate-700">Display Name</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. VIP Scale Tier"
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-slate-900 focus:bg-white focus:border-blue-500 focus:outline-hidden"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-slate-700">Description</label>
                <input
                  type="text"
                  placeholder="e.g. Custom packaging for multi-city PG franchise"
                  value={formDescription}
                  onChange={(e) => setFormDescription(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-slate-900 focus:bg-white focus:border-blue-500 focus:outline-hidden"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div className="space-y-1">
                  <label className="font-semibold text-slate-700">Monthly Price (₹)</label>
                  <input
                    type="number"
                    required
                    min="0"
                    value={formPriceMonthly}
                    onChange={(e) => setFormPriceMonthly(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-slate-900 focus:bg-white focus:border-blue-500 focus:outline-hidden"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-semibold text-slate-700">Annual Price (₹)</label>
                  <input
                    type="number"
                    required
                    min="0"
                    value={formPriceAnnual}
                    onChange={(e) => setFormPriceAnnual(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-slate-900 focus:bg-white focus:border-blue-500 focus:outline-hidden"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-semibold text-slate-700">Trial Days</label>
                  <input
                    type="number"
                    min="0"
                    max="90"
                    value={formTrialDays}
                    onChange={(e) => setFormTrialDays(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-slate-900 focus:bg-white focus:border-blue-500 focus:outline-hidden"
                  />
                </div>
              </div>

              <div className="pt-2 border-t border-slate-100 space-y-3">
                <h4 className="font-bold text-slate-900 uppercase tracking-wider text-[10px]">
                  Resource Entitlements
                </h4>
                <div className="grid grid-cols-3 gap-3">
                  <div className="space-y-1">
                    <label className="text-slate-600 font-medium">Max Properties</label>
                    <input
                      type="number"
                      value={formMaxProperties}
                      onChange={(e) => setFormMaxProperties(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-slate-900 focus:bg-white focus:border-blue-500 focus:outline-hidden"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-slate-600 font-medium">Max Beds</label>
                    <input
                      type="number"
                      value={formMaxBeds}
                      onChange={(e) => setFormMaxBeds(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-slate-900 focus:bg-white focus:border-blue-500 focus:outline-hidden"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-slate-600 font-medium">Max Residents</label>
                    <input
                      type="number"
                      value={formMaxResidents}
                      onChange={(e) => setFormMaxResidents(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-slate-900 focus:bg-white focus:border-blue-500 focus:outline-hidden"
                    />
                  </div>
                </div>

                <div className="space-y-2 pt-1">
                  <label className="flex items-center gap-2 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={formWhatsapp}
                      onChange={(e) => setFormWhatsapp(e.target.checked)}
                      className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                    />
                    <span className="text-slate-700 font-medium">Enable WhatsApp Notifications</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={formCustomRoles}
                      onChange={(e) => setFormCustomRoles(e.target.checked)}
                      className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                    />
                    <span className="text-slate-700 font-medium">Enable Custom Staff Roles & RBAC</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={formPrioritySupport}
                      onChange={(e) => setFormPrioritySupport(e.target.checked)}
                      className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                    />
                    <span className="text-slate-700 font-medium">Enable Priority 24/7 Phone Support</span>
                  </label>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-xl px-4 py-2 text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={formSubmitting}
                  className="rounded-xl bg-blue-600 px-5 py-2 font-semibold text-white shadow-xs hover:bg-blue-700 transition disabled:opacity-50"
                >
                  {formSubmitting ? 'Saving Plan...' : 'Save & Publish Plan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
