'use client';

import { useState, useMemo } from 'react';
import Link from 'next/link';
import {
  CreditCard,
  Search,
  ChevronLeft,
  ChevronRight,
  X,
} from 'lucide-react';

type SubscriptionRow = {
  id: string;
  tenantName: string;
  tenantCity: string;
  propertiesCount: number;
  plan: 'Basic' | 'Pro' | 'Enterprise';
  startDate: string;
  endDate: string;
  amount: string;
  status: 'Active' | 'Pending' | 'Expired';
};

const DEFAULT_SUBSCRIPTIONS: SubscriptionRow[] = [
  {
    id: 'sub-1',
    tenantName: 'Sunrise Stays',
    tenantCity: 'Bengaluru',
    propertiesCount: 5,
    plan: 'Pro',
    startDate: '01 Oct 2026',
    endDate: '01 Oct 2027',
    amount: '₹49,999',
    status: 'Active',
  },
  {
    id: 'sub-2',
    tenantName: 'UrbanNest Living',
    tenantCity: 'Hyderabad',
    propertiesCount: 3,
    plan: 'Basic',
    startDate: '01 Oct 2026',
    endDate: '01 Oct 2027',
    amount: '₹19,999',
    status: 'Active',
  },
  {
    id: 'sub-3',
    tenantName: 'Campus Homes',
    tenantCity: 'Pune',
    propertiesCount: 2,
    plan: 'Basic',
    startDate: '01 Oct 2026',
    endDate: '01 Oct 2027',
    amount: '₹19,999',
    status: 'Active',
  },
  {
    id: 'sub-4',
    tenantName: 'Metro PG Suites',
    tenantCity: 'Mumbai',
    propertiesCount: 2,
    plan: 'Enterprise',
    startDate: '01 Oct 2026',
    endDate: '01 Oct 2027',
    amount: '₹99,999',
    status: 'Pending',
  },
  {
    id: 'sub-5',
    tenantName: 'CoLive Spaces',
    tenantCity: 'Delhi NCR',
    propertiesCount: 4,
    plan: 'Pro',
    startDate: '01 Oct 2026',
    endDate: '01 Oct 2027',
    amount: '₹49,999',
    status: 'Active',
  },
  {
    id: 'sub-6',
    tenantName: 'Zenith Living PG',
    tenantCity: 'Bengaluru',
    propertiesCount: 3,
    plan: 'Pro',
    startDate: '15 Sep 2026',
    endDate: '15 Sep 2027',
    amount: '₹49,999',
    status: 'Active',
  },
  {
    id: 'sub-7',
    tenantName: 'Old City Hostels',
    tenantCity: 'Kolkata',
    propertiesCount: 1,
    plan: 'Basic',
    startDate: '01 Aug 2025',
    endDate: '01 Aug 2026',
    amount: '₹19,999',
    status: 'Expired',
  },
];

export default function AdminSubscriptionsPage() {
  const [activeTab, setActiveTab] = useState<'all' | 'active' | 'pending' | 'expired'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [subscriptions, setSubscriptions] = useState<SubscriptionRow[]>(DEFAULT_SUBSCRIPTIONS);
  const [selectedSub, setSelectedSub] = useState<SubscriptionRow | null>(null);

  const counts = useMemo(() => ({
    all: 48,
    active: 42,
    pending: 4,
    expired: 2,
  }), []);

  const filtered = useMemo(() => {
    return subscriptions.filter((s) => {
      if (activeTab === 'active' && s.status !== 'Active') return false;
      if (activeTab === 'pending' && s.status !== 'Pending') return false;
      if (activeTab === 'expired' && s.status !== 'Expired') return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return s.tenantName.toLowerCase().includes(q) || s.tenantCity.toLowerCase().includes(q);
      }
      return true;
    });
  }, [subscriptions, activeTab, searchQuery]);

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl md:text-2xl font-bold text-slate-900 tracking-tight">Subscriptions & Plans</h1>
          <p className="text-xs text-slate-500 mt-0.5">Manage operator subscription terms, tier entitlements, and renewal billing</p>
        </div>

        <Link
          href="/admin/revenue"
          className="inline-flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 rounded-lg text-xs font-semibold shadow-xs transition"
        >
          <CreditCard className="w-4 h-4 text-emerald-600" />
          <span>Payments & Revenue</span>
        </Link>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 border-b border-slate-200">
        <button
          type="button"
          onClick={() => setActiveTab('all')}
          className={`px-4 py-2 rounded-lg text-xs font-medium transition whitespace-nowrap ${
            activeTab === 'all'
              ? 'bg-blue-600 text-white font-semibold shadow-xs'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          All ({counts.all})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('active')}
          className={`px-4 py-2 rounded-lg text-xs font-medium transition whitespace-nowrap ${
            activeTab === 'active'
              ? 'bg-blue-600 text-white font-semibold shadow-xs'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          Active ({counts.active})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('pending')}
          className={`px-4 py-2 rounded-lg text-xs font-medium transition whitespace-nowrap ${
            activeTab === 'pending'
              ? 'bg-blue-600 text-white font-semibold shadow-xs'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          Pending ({counts.pending})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('expired')}
          className={`px-4 py-2 rounded-lg text-xs font-medium transition whitespace-nowrap ${
            activeTab === 'expired'
              ? 'bg-blue-600 text-white font-semibold shadow-xs'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          Expired ({counts.expired})
        </button>
      </div>

      {/* Search Input */}
      <div className="bg-white p-3 rounded-xl border border-slate-200 shadow-xs flex items-center gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search by tenant name, city..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-blue-500 focus:bg-white"
          />
        </div>
      </div>

      {/* Subscriptions Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/75 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                <th className="py-3 px-4 w-12 text-center">#</th>
                <th className="py-3 px-4">Tenant</th>
                <th className="py-3 px-4">Plan</th>
                <th className="py-3 px-4">Start Date</th>
                <th className="py-3 px-4">End Date</th>
                <th className="py-3 px-4">Amount</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {filtered.map((item, idx) => (
                <tr key={item.id} className="hover:bg-slate-50/80 transition">
                  <td className="py-3.5 px-4 text-center text-slate-400 font-mono text-[11px]">{idx + 1}</td>
                  <td className="py-3.5 px-4">
                    <span className="font-semibold text-slate-900 block">{item.tenantName}</span>
                    <span className="text-[11px] text-slate-400">
                      {item.tenantCity} • {item.propertiesCount} Properties
                    </span>
                  </td>
                  <td className="py-3.5 px-4">
                    <span
                      className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-semibold ${
                        item.plan === 'Enterprise'
                          ? 'bg-purple-50 text-purple-700 border border-purple-200'
                          : item.plan === 'Pro'
                          ? 'bg-blue-50 text-blue-700 border border-blue-200'
                          : 'bg-slate-100 text-slate-700 border border-slate-200'
                      }`}
                    >
                      {item.plan}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-slate-600 font-mono text-[11px]">{item.startDate}</td>
                  <td className="py-3.5 px-4 text-slate-600 font-mono text-[11px]">{item.endDate}</td>
                  <td className="py-3.5 px-4 font-semibold text-slate-900">{item.amount}</td>
                  <td className="py-3.5 px-4">
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-semibold ${
                        item.status === 'Active'
                          ? 'bg-emerald-50 text-emerald-600'
                          : item.status === 'Pending'
                          ? 'bg-amber-50 text-amber-600'
                          : 'bg-rose-50 text-rose-600'
                      }`}
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          item.status === 'Active'
                            ? 'bg-emerald-500'
                            : item.status === 'Pending'
                            ? 'bg-amber-500'
                            : 'bg-rose-500'
                        }`}
                      />
                      {item.status}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-right">
                    <button
                      type="button"
                      onClick={() => setSelectedSub(item)}
                      className="px-2.5 py-1 text-xs font-medium text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-md transition"
                    >
                      Manage
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="p-3 border-t border-slate-200 bg-slate-50/50 flex items-center justify-between text-xs text-slate-500">
          <span>Showing {filtered.length} of {counts.all} subscriptions</span>
          <div className="flex items-center gap-1">
            <button type="button" className="p-1.5 rounded border border-slate-200 bg-white text-slate-400 disabled:opacity-40" disabled>
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <button type="button" className="px-2.5 py-1 rounded bg-blue-600 text-white font-medium text-xs">1</button>
            <button type="button" className="px-2.5 py-1 rounded border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 text-xs">2</button>
            <button type="button" className="p-1.5 rounded border border-slate-200 bg-white text-slate-500 hover:bg-slate-50">
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Manage Subscription Modal */}
      {selectedSub && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <CreditCard className="w-5 h-5 text-blue-600" />
                <h3 className="font-bold text-slate-900 text-sm">Manage Subscription</h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedSub(null)}
                className="p-1 text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="bg-slate-50 p-3 rounded-xl border border-slate-100 space-y-1 text-xs">
              <div className="text-slate-700 font-semibold">{selectedSub.tenantName}</div>
              <div className="text-slate-500 text-[11px]">
                Plan: <strong className="text-slate-800">{selectedSub.plan}</strong> ({selectedSub.amount}/yr)
              </div>
              <div className="text-slate-500 text-[11px]">
                Valid: {selectedSub.startDate} to {selectedSub.endDate}
              </div>
            </div>

            <div className="space-y-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  setSubscriptions(prev =>
                    prev.map(s => s.id === selectedSub.id ? { ...s, status: s.status === 'Active' ? 'Pending' : 'Active' } : s)
                  );
                  setSelectedSub(null);
                }}
                className="w-full py-2 px-3 text-xs font-semibold rounded-lg bg-blue-600 hover:bg-blue-700 text-white transition"
              >
                Toggle Status ({selectedSub.status === 'Active' ? 'Set Pending' : 'Set Active'})
              </button>

              <button
                type="button"
                onClick={() => setSelectedSub(null)}
                className="w-full py-2 px-3 text-xs font-medium rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 transition"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
