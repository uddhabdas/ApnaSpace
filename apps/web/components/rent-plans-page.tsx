'use client';

import { useCallback, useEffect, useState, useMemo } from 'react';
import {
  Receipt,
  Plus,
  IndianRupee,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  Calendar,
  Layers,
  ArrowRight,
  Sparkles,
  Loader2,
  X,
  RefreshCw,
} from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { DemoOnly } from '@/components/demo-only';

type RentPlan = {
  id: string;
  name: string;
  rentPaise: number;
  depositPaise: number;
  cycle: string;
};

export function RentPlansPage() {
  const [items, setItems] = useState<RentPlan[]>([]);
  const [name, setName] = useState('');
  const [rentRupees, setRentRupees] = useState('8000');
  const [depositRupees, setDepositRupees] = useState('8000');
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isReauthing, setIsReauthing] = useState(false);

  const token = () =>
    typeof window !== 'undefined'
      ? localStorage.getItem('apnaspace_access_token') ?? undefined
      : undefined;

  const handleDemoSignIn = async () => {
    setIsReauthing(true);
    setError(null);
    try {
      const res = await apiFetch<{
        accessToken: string;
        refreshToken?: string;
        tenantId?: string;
        user: any;
      }>('/auth/login', {
        method: 'POST',
        body: JSON.stringify({
          identifier: 'owner@demo-a.example',
          password: 'Password123!',
        }),
        redirectOn401: false,
      });

      if (res.success && res.data?.accessToken) {
        localStorage.setItem('apnaspace_access_token', res.data.accessToken);
        if (res.data.refreshToken) {
          localStorage.setItem('apnaspace_refresh_token', res.data.refreshToken);
        }
        if (res.data.tenantId) {
          localStorage.setItem('apnaspace_active_tenant_id', res.data.tenantId);
        }
        localStorage.setItem('apnaspace_user', JSON.stringify(res.data.user));
        try {
          document.cookie = `apnaspace_access_token=${res.data.accessToken}; path=/; max-age=604800; SameSite=Lax`;
        } catch {}
        window.dispatchEvent(new Event('apnaspace_auth_change'));
        await load();
      } else {
        setError(res.error?.message || 'Demo owner sign-in failed');
      }
    } catch {
      setError('Unable to reach server. Please ensure backend is running.');
    } finally {
      setIsReauthing(false);
    }
  };

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiFetch<RentPlan[]>('/rent-plans', { token: token() });
      if (!res.success) {
        setError(res.error?.message ?? 'Failed to load rent plans');
        return;
      }
      setItems(res.data);
      setError(null);
    } catch {
      setError('API unreachable. Please ensure the server is running.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function createPlan(e: React.FormEvent) {
    e.preventDefault();
    const rentPaise = Math.round(Number(rentRupees) * 100);
    const depositPaise = Math.round(Number(depositRupees) * 100);
    if (!name.trim() || Number.isNaN(rentPaise) || Number.isNaN(depositPaise)) {
      setError('Please enter a valid plan name and amounts.');
      return;
    }
    setIsSubmitting(true);
    setError(null);
    setSuccess(null);
    const res = await apiFetch('/rent-plans', {
      method: 'POST',
      token: token(),
      body: JSON.stringify({ name: name.trim(), rentPaise, depositPaise, cycle: 'MONTHLY' }),
    });
    setIsSubmitting(false);
    if (!res.success) {
      setError(res.error?.message ?? 'Failed to create rent plan');
      return;
    }
    setSuccess(`Rent plan "${name.trim()}" created successfully!`);
    setName('');
    await load();
  }

  const avgRentRupees = useMemo(() => {
    if (items.length === 0) return 0;
    const total = items.reduce((sum, p) => sum + p.rentPaise, 0);
    return Math.round(total / items.length / 100);
  }, [items]);

  return (
    <main className="space-y-6 font-sans">
      {/* Header bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">Rent Plans</h1>
          <p className="mt-0.5 text-xs sm:text-sm text-slate-500">
            Standard pricing templates for monthly stay rent and security deposit amounts.
          </p>
        </div>
      </div>

      {/* Summary KPI row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-2xs space-y-1">
          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
            Active Rent Plans
          </p>
          <p className="text-2xl font-black text-slate-900">{items.length}</p>
          <p className="text-[11px] text-slate-500">Pre-configured pricing templates</p>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-2xs space-y-1">
          <p className="text-[10px] font-bold text-blue-600 uppercase tracking-wider">
            Average Monthly Rent
          </p>
          <p className="text-2xl font-black text-blue-600">₹{avgRentRupees.toLocaleString('en-IN')}</p>
          <p className="text-[11px] text-slate-500">Across configured tiers</p>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-2xs space-y-1">
          <p className="text-[10px] font-bold text-emerald-600 uppercase tracking-wider">
            Billing Frequency
          </p>
          <p className="text-2xl font-black text-emerald-600">Monthly Cycle</p>
          <p className="text-[11px] text-slate-500">Auto-recurring rent invoice generation</p>
        </div>
      </div>

      {/* Create Plan Section */}
      <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
        <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
          <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center font-bold">
            <Plus className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900">Create New Rent Plan</h2>
            <p className="text-xs text-slate-500">Define stay pricing template</p>
          </div>
        </div>

        {success && (
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-900 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{success}</span>
            </div>
            <button
              type="button"
              onClick={() => setSuccess(null)}
              className="p-1 text-emerald-600 hover:text-emerald-800 transition"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {error && (
          <div className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
              <span>{error}</span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <DemoOnly>
                <button
                  type="button"
                  onClick={handleDemoSignIn}
                  disabled={isReauthing}
                  className="px-3 py-1 bg-white border border-amber-300 hover:bg-amber-100 rounded-lg text-amber-900 font-bold transition flex items-center gap-1.5 shadow-2xs text-[11px]"
                >
                  {isReauthing ? <Loader2 className="w-3 h-3 animate-spin" /> : <Sparkles className="w-3 h-3 text-amber-600" />}
                  <span>{isReauthing ? 'Connecting...' : 'Sign in as Demo Owner'}</span>
                </button>
              </DemoOnly>
              <button
                type="button"
                onClick={() => setError(null)}
                className="p-1 text-amber-600 hover:text-amber-800 transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        <form onSubmit={createPlan} className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
          <div>
            <label className="block font-bold text-slate-700 mb-1">Plan Name *</label>
            <input
              required
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
              placeholder="e.g. Double Sharing AC"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">Monthly Rent (₹) *</label>
            <input
              type="number"
              required
              min={1}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
              placeholder="8000"
              value={rentRupees}
              onChange={(e) => setRentRupees(e.target.value)}
            />
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">Security Deposit (₹) *</label>
            <input
              type="number"
              required
              min={0}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
              placeholder="8000"
              value={depositRupees}
              onChange={(e) => setDepositRupees(e.target.value)}
            />
          </div>

          <div className="flex items-end">
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-2.5 px-4 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl shadow-xs transition disabled:opacity-60 flex items-center justify-center gap-1.5"
            >
              {isSubmitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>{isSubmitting ? 'Saving...' : 'Add Plan'}</span>
            </button>
          </div>
        </form>
      </section>

      {/* Rent Plans List Cards */}
      <div className="space-y-3">
        <h2 className="text-sm font-extrabold text-slate-800 uppercase tracking-wider">
          Configured Plans ({items.length})
        </h2>

        {loading ? (
          <div className="p-12 text-center text-xs text-slate-400 bg-white rounded-3xl border border-slate-200">
            Loading rent plans...
          </div>
        ) : items.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-400 bg-white rounded-3xl border border-dashed border-slate-200">
            No rent plans created yet. Add a plan above.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {items.map((plan) => (
              <div
                key={plan.id}
                className="p-5 rounded-3xl border border-slate-200 bg-white shadow-2xs hover:shadow-xs transition space-y-4"
              >
                <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center font-bold">
                      <Receipt className="w-4 h-4" />
                    </div>
                    <span className="font-black text-sm text-slate-900">{plan.name}</span>
                  </div>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 uppercase tracking-wider">
                    {plan.cycle}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="p-3 rounded-2xl bg-slate-50 border border-slate-100">
                    <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">
                      Monthly Rent
                    </span>
                    <span className="text-base font-black text-slate-900 mt-0.5 block">
                      ₹{(plan.rentPaise / 100).toLocaleString('en-IN')}
                    </span>
                  </div>

                  <div className="p-3 rounded-2xl bg-slate-50 border border-slate-100">
                    <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">
                      Security Deposit
                    </span>
                    <span className="text-base font-black text-slate-900 mt-0.5 block">
                      ₹{(plan.depositPaise / 100).toLocaleString('en-IN')}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
