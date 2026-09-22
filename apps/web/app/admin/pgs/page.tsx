'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import {
  Building2,
  Search,
  Plus,
  ExternalLink,
  ShieldAlert,
  CheckCircle2,
  XCircle,
  MoreVertical,
  X,
  Filter,
} from 'lucide-react';
import { apiFetch } from '@/lib/api';

type TenantItem = {
  id: string;
  slug: string;
  name: string;
  status: 'ACTIVE' | 'SUSPENDED' | 'DEACTIVATED';
  createdAt: string;
  publicProfile?: {
    visibility: 'PUBLIC' | 'UNLISTED' | 'SUSPENDED';
    city?: string;
    startingPricePaise?: number;
  } | null;
  owner?: {
    id: string;
    email: string;
    fullName: string;
    mobile: string;
  } | null;
  counts: {
    properties: number;
    beds: number;
  };
};

export default function AdminPgsPage() {
  const [tenants, setTenants] = useState<TenantItem[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filters
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);

  // Onboard modal
  const [modalOpen, setModalOpen] = useState(false);
  const [formName, setFormName] = useState('');
  const [formSlug, setFormSlug] = useState('');
  const [formOwnerName, setFormOwnerName] = useState('');
  const [formOwnerEmail, setFormOwnerEmail] = useState('');
  const [formOwnerMobile, setFormOwnerMobile] = useState('');
  const [formOwnerPassword, setFormOwnerPassword] = useState('');
  const [formCity, setFormCity] = useState('');
  const [formSubmitting, setFormSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const token = () => (typeof window !== 'undefined' ? localStorage.getItem('apnaspace_access_token') ?? undefined : undefined);

  const fetchTenants = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const q = new URLSearchParams({
        page: String(page),
        limit: '15',
      });
      if (search) q.set('search', search);
      if (status) q.set('status', status);

      const res = await apiFetch<TenantItem[]>(`/platform/tenants?${q}`, { token: token() });
      if (!res.success) {
        setError(res.error?.message || 'Failed to fetch PGs');
        return;
      }
      setTenants(res.data);
      if (res.meta) setTotal(res.meta.total);
    } catch {
      setError('Platform API connection error');
    } finally {
      setLoading(false);
    }
  }, [search, status, page]);

  useEffect(() => {
    fetchTenants();
  }, [fetchTenants]);

  const handleCreateTenant = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormSubmitting(true);
    setFormError(null);

    try {
      const res = await apiFetch<TenantItem>('/platform/tenants', {
        method: 'POST',
        token: token(),
        body: JSON.stringify({
          name: formName,
          slug: formSlug.toLowerCase().replace(/[^a-z0-9-]/g, '-'),
          owner: {
            email: formOwnerEmail,
            password: formOwnerPassword || 'Password123!',
            fullName: formOwnerName,
            mobile: formOwnerMobile || '9999999999',
          },
          city: formCity || undefined,
        }),
      });

      if (!res.success) {
        setFormError(res.error?.message || 'Failed to onboard PG');
        return;
      }

      setModalOpen(false);
      // Reset form
      setFormName('');
      setFormSlug('');
      setFormOwnerName('');
      setFormOwnerEmail('');
      setFormOwnerMobile('');
      setFormOwnerPassword('');
      setFormCity('');
      fetchTenants();
    } catch {
      setFormError('Submission failed. Check network connection.');
    } finally {
      setFormSubmitting(false);
    }
  };

  return (
    <div className="p-6 md:p-10 space-y-6 max-w-7xl mx-auto">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-brand">Tenants</span>
          <h1 className="text-2xl font-extrabold text-white tracking-tight">PG Fleet Directory</h1>
          <p className="text-xs text-slate-400 mt-1">
            Manage all onboarded customer paying guest accounts, view inventory, and enforce lifecycle status.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center gap-2 rounded-xl bg-brand px-4 py-2.5 text-xs font-semibold text-white shadow-md shadow-brand/20 hover:bg-brand/90 transition"
        >
          <Plus className="h-4 w-4" />
          <span>Onboard New PG</span>
        </button>
      </div>

      {/* Filters Bar */}
      <div className="rounded-2xl border border-slate-800 bg-slate-950 p-4 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-3 h-4 w-4 text-slate-500" />
          <input
            type="text"
            placeholder="Search by PG name or slug..."
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            className="w-full rounded-xl border border-slate-800 bg-slate-900 pl-9 pr-3 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:border-brand focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-2">
          <Filter className="h-4 w-4 text-slate-500" />
          <select
            value={status}
            onChange={(e) => { setStatus(e.target.value); setPage(1); }}
            className="rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-xs text-slate-200 focus:outline-none"
          >
            <option value="">All Statuses</option>
            <option value="ACTIVE">Active Only</option>
            <option value="SUSPENDED">Suspended Only</option>
            <option value="DEACTIVATED">Deactivated Only</option>
          </select>
        </div>
      </div>

      {/* Error notification */}
      {error && (
        <div className="rounded-xl border border-rose-500/20 bg-rose-500/10 p-4 text-xs text-rose-300">
          {error}
        </div>
      )}

      {/* Table */}
      <div className="rounded-2xl border border-slate-800 bg-slate-950 overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-300">
            <thead className="bg-slate-900/80 text-[11px] uppercase tracking-wider text-slate-400 border-b border-slate-800">
              <tr>
                <th className="px-5 py-3.5 font-semibold">PG Name & Slug</th>
                <th className="px-5 py-3.5 font-semibold">Lifecycle Status</th>
                <th className="px-5 py-3.5 font-semibold">Visibility</th>
                <th className="px-5 py-3.5 font-semibold">Owner Contact</th>
                <th className="px-5 py-3.5 font-semibold text-center">Properties</th>
                <th className="px-5 py-3.5 font-semibold text-center">Beds</th>
                <th className="px-5 py-3.5 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-5 py-12 text-center text-slate-500">
                    Loading PG directory...
                  </td>
                </tr>
              ) : tenants.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-5 py-12 text-center text-slate-500">
                    No PGs found. Click &quot;Onboard New PG&quot; to provision a customer account.
                  </td>
                </tr>
              ) : (
                tenants.map((t) => (
                  <tr key={t.id} className="hover:bg-slate-900/50 transition">
                    <td className="px-5 py-4">
                      <div className="font-semibold text-white">{t.name}</div>
                      <div className="text-[11px] font-mono text-slate-500">{t.slug}</div>
                    </td>
                    <td className="px-5 py-4">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                          t.status === 'ACTIVE'
                            ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                            : t.status === 'SUSPENDED'
                            ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                            : 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                        }`}
                      >
                        {t.status === 'ACTIVE' && <CheckCircle2 className="h-3 w-3" />}
                        {t.status === 'SUSPENDED' && <ShieldAlert className="h-3 w-3" />}
                        {t.status === 'DEACTIVATED' && <XCircle className="h-3 w-3" />}
                        {t.status}
                      </span>
                    </td>
                    <td className="px-5 py-4">
                      <span className="rounded bg-slate-900 px-2 py-0.5 text-[10px] font-medium text-slate-400 border border-slate-800">
                        {t.publicProfile?.visibility || 'PUBLIC'}
                      </span>
                    </td>
                    <td className="px-5 py-4">
                      {t.owner ? (
                        <div>
                          <div className="font-medium text-slate-200">{t.owner.fullName || 'Owner'}</div>
                          <div className="text-[11px] text-slate-500">{t.owner.email}</div>
                        </div>
                      ) : (
                        <span className="text-slate-600 italic">No owner assigned</span>
                      )}
                    </td>
                    <td className="px-5 py-4 text-center font-medium text-slate-200">
                      {t.counts.properties}
                    </td>
                    <td className="px-5 py-4 text-center font-medium text-slate-200">
                      {t.counts.beds}
                    </td>
                    <td className="px-5 py-4 text-right space-x-2">
                      <Link
                        href={`/pg/${t.slug}`}
                        target="_blank"
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-1 text-[11px] font-medium text-slate-300 hover:bg-slate-800 transition"
                      >
                        <span>Public</span>
                        <ExternalLink className="h-3 w-3" />
                      </Link>
                      <Link
                        href={`/admin/pgs/${t.id}`}
                        className="inline-flex items-center gap-1 rounded-lg bg-brand px-3 py-1 text-[11px] font-semibold text-white hover:bg-brand/90 transition"
                      >
                        Manage
                      </Link>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Onboard PG Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-4">
          <div className="w-full max-w-lg rounded-2xl border border-slate-800 bg-slate-950 p-6 shadow-2xl space-y-5">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <Building2 className="h-5 w-5 text-brand" />
                <h3 className="font-bold text-white text-base">Provision New Customer PG</h3>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="text-slate-500 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {formError && (
              <div className="rounded-xl border border-rose-500/20 bg-rose-500/10 p-3 text-xs text-rose-300">
                {formError}
              </div>
            )}

            <form onSubmit={handleCreateTenant} className="space-y-4 text-xs">
              <div>
                <label className="block text-slate-400 font-medium mb-1">PG Business Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Zen Coliving Spaces"
                  value={formName}
                  onChange={(e) => {
                    setFormName(e.target.value);
                    if (!formSlug) {
                      setFormSlug(e.target.value.toLowerCase().replace(/[^a-z0-9]/g, '-'));
                    }
                  }}
                  className="w-full rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-white placeholder:text-slate-600 focus:border-brand focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-400 font-medium mb-1">Slug (URL Path) *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. zen-coliving"
                    value={formSlug}
                    onChange={(e) => setFormSlug(e.target.value)}
                    className="w-full rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 font-mono text-white placeholder:text-slate-600 focus:border-brand focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 font-medium mb-1">City</label>
                  <input
                    type="text"
                    placeholder="e.g. Bengaluru"
                    value={formCity}
                    onChange={(e) => setFormCity(e.target.value)}
                    className="w-full rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-white placeholder:text-slate-600 focus:border-brand focus:outline-none"
                  />
                </div>
              </div>

              <div className="pt-2 border-t border-slate-800">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block mb-2">
                  Owner Account Provisioning
                </span>

                <div className="space-y-3">
                  <div>
                    <label className="block text-slate-400 font-medium mb-1">Owner Full Name *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Ananya Rao"
                      value={formOwnerName}
                      onChange={(e) => setFormOwnerName(e.target.value)}
                      className="w-full rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-white placeholder:text-slate-600 focus:border-brand focus:outline-none"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-slate-400 font-medium mb-1">Owner Email *</label>
                      <input
                        type="email"
                        required
                        placeholder="owner@domain.com"
                        value={formOwnerEmail}
                        onChange={(e) => setFormOwnerEmail(e.target.value)}
                        className="w-full rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-white placeholder:text-slate-600 focus:border-brand focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-400 font-medium mb-1">Owner Mobile</label>
                      <input
                        type="tel"
                        placeholder="9876543210"
                        value={formOwnerMobile}
                        onChange={(e) => setFormOwnerMobile(e.target.value)}
                        className="w-full rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-white placeholder:text-slate-600 focus:border-brand focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-slate-400 font-medium mb-1">Initial Password *</label>
                    <input
                      type="password"
                      required
                      placeholder="Minimum 8 characters"
                      value={formOwnerPassword}
                      onChange={(e) => setFormOwnerPassword(e.target.value)}
                      className="w-full rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-white placeholder:text-slate-600 focus:border-brand focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-xl border border-slate-800 px-4 py-2 text-xs font-semibold text-slate-300 hover:bg-slate-900"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={formSubmitting}
                  className="rounded-xl bg-brand px-5 py-2 text-xs font-semibold text-white hover:bg-brand/90 disabled:opacity-50"
                >
                  {formSubmitting ? 'Provisioning...' : 'Provision Tenant'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
