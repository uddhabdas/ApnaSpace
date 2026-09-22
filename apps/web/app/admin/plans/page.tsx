'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import {
  Tag,
  Plus,
  CheckCircle2,
  XCircle,
  Building,
  BedDouble,
  Users,
  ShieldCheck,
  X,
  Sparkles,
  Edit2,
  AlertCircle,
} from 'lucide-react';
import { apiFetch } from '@/lib/api';

type PlanItem = {
  id: string;
  code: string;
  name: string;
  description: string | null;
  priceMonthlyPaise: number;
  priceAnnualPaise: number;
  trialDays: number;
  isActive: boolean;
  isCustom: boolean;
  entitlements: Array<{
    featureKey: string;
    valueType: string;
    stringValue: string | null;
    numericValue: number | null;
    booleanValue: boolean | null;
  }>;
};

export default function AdminPlansPage() {
  const [plans, setPlans] = useState<PlanItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Modal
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

  const token = () => (typeof window !== 'undefined' ? localStorage.getItem('apnaspace_access_token') ?? undefined : undefined);

  const fetchPlans = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch<PlanItem[]>('/platform/plans', { token: token() });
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

  const handleToggleActive = async (plan: PlanItem) => {
    try {
      const res = await apiFetch<any>(`/platform/plans/${plan.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ isActive: !plan.isActive }),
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

    const entitlements = [
      { featureKey: 'MAX_PROPERTIES', valueType: 'NUMERIC', numericValue: Number(formMaxProperties) },
      { featureKey: 'MAX_BEDS', valueType: 'NUMERIC', numericValue: Number(formMaxBeds) },
      { featureKey: 'MAX_RESIDENTS', valueType: 'NUMERIC', numericValue: Number(formMaxResidents) },
      { featureKey: 'WHATSAPP_NOTIFICATIONS', valueType: 'BOOLEAN', booleanValue: formWhatsapp },
      { featureKey: 'CUSTOM_ROLES', valueType: 'BOOLEAN', booleanValue: formCustomRoles },
      { featureKey: 'PRIORITY_SUPPORT', valueType: 'BOOLEAN', booleanValue: formPrioritySupport },
    ];

    try {
      const res = await apiFetch<any>('/platform/plans', {
        method: 'POST',
        body: JSON.stringify({
          code: formCode.trim().toUpperCase(),
          name: formName.trim(),
          description: formDescription.trim() || undefined,
          priceMonthlyPaise: Math.round(Number(formPriceMonthly) * 100),
          priceAnnualPaise: Math.round(Number(formPriceAnnual) * 100),
          trialDays: Number(formTrialDays) || 14,
          isCustom: true,
          entitlements,
        }),
        token: token(),
      });

      if (res.success) {
        setModalOpen(false);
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

  const getEntitlementVal = (plan: PlanItem, key: string) => {
    const ent = plan.entitlements.find(e => e.featureKey === key);
    if (!ent) return null;
    if (ent.valueType === 'NUMERIC') return ent.numericValue === -1 ? 'Unlimited' : ent.numericValue;
    if (ent.valueType === 'BOOLEAN') return ent.booleanValue ? 'Yes' : 'No';
    return ent.stringValue;
  };

  return (
    <div className="p-6 md:p-10 space-y-8 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-brand">Pricing Engine</span>
          <h1 className="text-2xl md:text-3xl font-extrabold text-white tracking-tight">Plans & Entitlements</h1>
          <p className="mt-1 text-xs text-slate-400">
            Define software tiers, resource quotas, feature flags, and multi-tenancy commercial packaging.
          </p>
        </div>
        <button
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center gap-2 rounded-xl bg-brand px-4 py-2.5 text-xs font-semibold text-white shadow-md shadow-brand/20 hover:bg-brand/90 transition"
        >
          <Plus className="w-4 h-4" />
          <span>New Custom Plan</span>
        </button>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-800 bg-rose-950/40 p-4 text-xs font-medium text-rose-300 flex items-center gap-3">
          <AlertCircle className="w-5 h-5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Plans Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {loading ? (
          [...Array(4)].map((_, i) => (
            <div key={i} className="h-80 rounded-2xl border border-slate-800 bg-slate-950/50 animate-pulse" />
          ))
        ) : (
          plans.map((plan) => (
            <div
              key={plan.id}
              className="rounded-2xl border border-slate-800 bg-slate-950 p-6 flex flex-col justify-between shadow-xs"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="rounded-md bg-slate-900 border border-slate-800 px-2 py-0.5 text-[10px] font-mono text-slate-400">
                    {plan.code}
                  </span>
                  <button
                    onClick={() => handleToggleActive(plan)}
                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      plan.isActive
                        ? 'bg-emerald-950/60 text-emerald-400 border border-emerald-800'
                        : 'bg-slate-800 text-slate-400'
                    }`}
                  >
                    {plan.isActive ? 'Active' : 'Inactive'}
                  </button>
                </div>

                <h3 className="text-xl font-bold text-white mt-3">{plan.name}</h3>
                <p className="text-xs text-slate-400 mt-1 min-h-[32px]">{plan.description || 'Standard plan tier'}</p>

                <div className="mt-4 pt-4 border-t border-slate-800/80">
                  <div className="flex items-baseline gap-1">
                    <span className="text-2xl font-black text-white">
                      ₹{(plan.priceMonthlyPaise / 100).toLocaleString('en-IN')}
                    </span>
                    <span className="text-xs text-slate-500">/mo</span>
                  </div>
                  <span className="text-[11px] text-slate-500 block mt-0.5">
                    ₹{(plan.priceAnnualPaise / 100).toLocaleString('en-IN')}/year
                  </span>
                </div>

                {/* Quotas */}
                <div className="mt-4 pt-4 border-t border-slate-800/80 space-y-2 text-xs">
                  <div className="flex justify-between text-slate-300">
                    <span className="text-slate-500">Properties:</span>
                    <span className="font-semibold text-white">{getEntitlementVal(plan, 'MAX_PROPERTIES')}</span>
                  </div>
                  <div className="flex justify-between text-slate-300">
                    <span className="text-slate-500">Beds:</span>
                    <span className="font-semibold text-white">{getEntitlementVal(plan, 'MAX_BEDS')}</span>
                  </div>
                  <div className="flex justify-between text-slate-300">
                    <span className="text-slate-500">Residents:</span>
                    <span className="font-semibold text-white">{getEntitlementVal(plan, 'MAX_RESIDENTS')}</span>
                  </div>
                  <div className="flex justify-between text-slate-300">
                    <span className="text-slate-500">WhatsApp Alerts:</span>
                    <span className="font-semibold text-white">{getEntitlementVal(plan, 'WHATSAPP_NOTIFICATIONS')}</span>
                  </div>
                  <div className="flex justify-between text-slate-300">
                    <span className="text-slate-500">Custom Roles:</span>
                    <span className="font-semibold text-white">{getEntitlementVal(plan, 'CUSTOM_ROLES')}</span>
                  </div>
                </div>
              </div>

              <div className="pt-6 border-t border-slate-800/80 mt-4 flex items-center justify-between text-[11px] text-slate-500">
                <span>{plan.trialDays}-day trial</span>
                <span>{plan.isCustom ? 'Custom Tier' : 'System Default'}</span>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Create Custom Plan Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-4">
          <div className="w-full max-w-lg rounded-2xl bg-slate-900 border border-slate-800 p-6 shadow-2xl text-slate-100 animate-in fade-in zoom-in-95 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-slate-800">
              <div className="flex items-center gap-2 font-bold text-white">
                <Sparkles className="w-5 h-5 text-brand" />
                <span>Create New SaaS Plan</span>
              </div>
              <button
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:text-white hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreatePlan} className="pt-4 space-y-4 text-xs">
              {formError && (
                <div className="rounded-xl border border-rose-800 bg-rose-950/60 p-3 text-rose-300">
                  {formError}
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-semibold text-slate-300">Plan Code (Unique)</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. VIP_SCALE"
                    value={formCode}
                    onChange={(e) => setFormCode(e.target.value.toUpperCase())}
                    className="w-full rounded-xl border border-slate-800 bg-slate-950 px-3 py-2 text-slate-200 focus:border-brand focus:outline-hidden"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-semibold text-slate-300">Display Name</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. VIP Scale Tier"
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    className="w-full rounded-xl border border-slate-800 bg-slate-950 px-3 py-2 text-slate-200 focus:border-brand focus:outline-hidden"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-slate-300">Description</label>
                <input
                  type="text"
                  placeholder="e.g. Custom packaging for multi-city PG franchise"
                  value={formDescription}
                  onChange={(e) => setFormDescription(e.target.value)}
                  className="w-full rounded-xl border border-slate-800 bg-slate-950 px-3 py-2 text-slate-200 focus:border-brand focus:outline-hidden"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div className="space-y-1">
                  <label className="font-semibold text-slate-300">Monthly Price (₹)</label>
                  <input
                    type="number"
                    required
                    min="0"
                    value={formPriceMonthly}
                    onChange={(e) => setFormPriceMonthly(e.target.value)}
                    className="w-full rounded-xl border border-slate-800 bg-slate-950 px-3 py-2 text-slate-200 focus:border-brand focus:outline-hidden"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-semibold text-slate-300">Annual Price (₹)</label>
                  <input
                    type="number"
                    required
                    min="0"
                    value={formPriceAnnual}
                    onChange={(e) => setFormPriceAnnual(e.target.value)}
                    className="w-full rounded-xl border border-slate-800 bg-slate-950 px-3 py-2 text-slate-200 focus:border-brand focus:outline-hidden"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-semibold text-slate-300">Trial Days</label>
                  <input
                    type="number"
                    min="0"
                    value={formTrialDays}
                    onChange={(e) => setFormTrialDays(e.target.value)}
                    className="w-full rounded-xl border border-slate-800 bg-slate-950 px-3 py-2 text-slate-200 focus:border-brand focus:outline-hidden"
                  />
                </div>
              </div>

              <div className="pt-2 border-t border-slate-800 space-y-3">
                <h4 className="font-bold text-slate-200 uppercase tracking-wider text-[10px]">Resource Entitlements</h4>
                <div className="grid grid-cols-3 gap-3">
                  <div className="space-y-1">
                    <label className="text-slate-400">Max Properties</label>
                    <input
                      type="number"
                      value={formMaxProperties}
                      onChange={(e) => setFormMaxProperties(e.target.value)}
                      className="w-full rounded-xl border border-slate-800 bg-slate-950 px-3 py-1.5 text-slate-200"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-slate-400">Max Beds</label>
                    <input
                      type="number"
                      value={formMaxBeds}
                      onChange={(e) => setFormMaxBeds(e.target.value)}
                      className="w-full rounded-xl border border-slate-800 bg-slate-950 px-3 py-1.5 text-slate-200"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-slate-400">Max Residents</label>
                    <input
                      type="number"
                      value={formMaxResidents}
                      onChange={(e) => setFormMaxResidents(e.target.value)}
                      className="w-full rounded-xl border border-slate-800 bg-slate-950 px-3 py-1.5 text-slate-200"
                    />
                  </div>
                </div>

                <div className="space-y-2 pt-1">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formWhatsapp}
                      onChange={(e) => setFormWhatsapp(e.target.checked)}
                      className="rounded border-slate-700 bg-slate-950 text-brand"
                    />
                    <span className="text-slate-300">Enable WhatsApp Notifications</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formCustomRoles}
                      onChange={(e) => setFormCustomRoles(e.target.checked)}
                      className="rounded border-slate-700 bg-slate-950 text-brand"
                    />
                    <span className="text-slate-300">Enable Custom Staff Roles & RBAC</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formPrioritySupport}
                      onChange={(e) => setFormPrioritySupport(e.target.checked)}
                      className="rounded border-slate-700 bg-slate-950 text-brand"
                    />
                    <span className="text-slate-300">Enable Priority 24/7 Phone Support</span>
                  </label>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-800 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-xl px-4 py-2 text-slate-400 hover:text-white hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={formSubmitting}
                  className="rounded-xl bg-brand px-5 py-2 font-semibold text-white shadow-md hover:bg-brand/90 transition disabled:opacity-50"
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
