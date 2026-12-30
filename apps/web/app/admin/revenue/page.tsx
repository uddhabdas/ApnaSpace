'use client';

import { useEffect, useState, useMemo } from 'react';
import { apiFetch } from '@/lib/api';
import {
  Download,
  Calendar,
  ArrowUpRight,
  Search,
  ChevronLeft,
  ChevronRight,
  MoreVertical,
  FileText,
  CheckCircle2,
  Eye,
  Receipt,
  X,
} from 'lucide-react';

type PaymentItem = {
  id: string;
  date: string;
  tenant: string;
  type: 'Subscription' | 'Commission' | 'Payout';
  amount: string;
  status: 'Paid' | 'Pending' | 'Failed';
};

const DEFAULT_PAYMENTS: PaymentItem[] = [
  {
    id: 'pay-1',
    date: '01 Oct 2026',
    tenant: 'Sunrise Stays',
    type: 'Subscription',
    amount: '₹49,999',
    status: 'Paid',
  },
  {
    id: 'pay-2',
    date: '01 Oct 2026',
    tenant: 'UrbanNest Living',
    type: 'Subscription',
    amount: '₹19,999',
    status: 'Paid',
  },
  {
    id: 'pay-3',
    date: '01 Oct 2026',
    tenant: 'Campus Homes',
    type: 'Subscription',
    amount: '₹19,999',
    status: 'Paid',
  },
  {
    id: 'pay-4',
    date: '30 Sep 2026',
    tenant: 'Metro PG Suites',
    type: 'Subscription',
    amount: '₹99,999',
    status: 'Pending',
  },
  {
    id: 'pay-5',
    date: '30 Sep 2026',
    tenant: 'CoLive Spaces',
    type: 'Subscription',
    amount: '₹49,999',
    status: 'Paid',
  },
  {
    id: 'pay-6',
    date: '28 Sep 2026',
    tenant: 'Sunrise Stays',
    type: 'Commission',
    amount: '₹8,450',
    status: 'Paid',
  },
  {
    id: 'pay-7',
    date: '25 Sep 2026',
    tenant: 'Zenith Living PG',
    type: 'Payout',
    amount: '₹1,24,000',
    status: 'Paid',
  },
];

export default function AdminRevenuePage() {
  const [activeTab, setActiveTab] = useState<'All' | 'Subscription' | 'Commission' | 'Payouts'>('All');
  const [dateRange, setDateRange] = useState('Oct 2026');
  const [searchQuery, setSearchQuery] = useState('');
  const [payments, setPayments] = useState<PaymentItem[]>(DEFAULT_PAYMENTS);
  const [actionMenuOpen, setActionMenuOpen] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [receiptModal, setReceiptModal] = useState<PaymentItem | null>(null);

  useEffect(() => {
    apiFetch<{ success: boolean; data: { items: Array<any> } }>('/platform/revenue').then((res) => {
      const items = res.data?.data?.items;
      if (res.success && Array.isArray(items) && items.length > 0) {
        setPayments(
          items.map((p: any) => ({
            id: p.id,
            date: new Date(p.paidAt || p.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }),
            tenant: p.tenantName || 'Operator',
            type: 'Subscription',
            amount: `₹${Math.round((p.amountPaise || 0) / 100).toLocaleString('en-IN')}`,
            status: p.status === 'SUCCESS' ? 'Paid' : p.status === 'FAILED' ? 'Failed' : 'Pending',
          }))
        );
      }
    }).catch(() => {});
  }, []);

  const filtered = useMemo(() => {
    return payments.filter((item) => {
      if (activeTab === 'Subscription' && item.type !== 'Subscription') return false;
      if (activeTab === 'Commission' && item.type !== 'Commission') return false;
      if (activeTab === 'Payouts' && item.type !== 'Payout') return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return item.tenant.toLowerCase().includes(q) || item.amount.toLowerCase().includes(q);
      }
      return true;
    });
  }, [payments, activeTab, searchQuery]);

  return (
    <div className="space-y-6">
      {/* Top Header & Date / Export */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl md:text-2xl font-bold text-slate-900 tracking-tight">Payments & Revenue</h1>
          <p className="text-xs text-slate-500 mt-0.5">Track real-time SaaS subscription revenue, platform commission, and settlement payouts</p>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="flex items-center gap-2 px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-medium text-slate-700 shadow-xs">
            <Calendar className="w-3.5 h-3.5 text-slate-400" />
            <span>{dateRange}</span>
          </div>

          <button
            type="button"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-medium text-slate-700 hover:bg-slate-50 shadow-xs transition"
          >
            <Download className="w-3.5 h-3.5 text-slate-500" />
            <span>Export</span>
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 border-b border-slate-200">
        {[
          { id: 'All', label: 'All Payments' },
          { id: 'Subscription', label: 'Subscription Payments' },
          { id: 'Commission', label: 'Commission' },
          { id: 'Payouts', label: 'Payouts' },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id as any)}
            className={`px-4 py-2 rounded-lg text-xs font-medium transition whitespace-nowrap ${
              activeTab === tab.id
                ? 'bg-blue-600 text-white font-semibold shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Payments */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
          <span className="text-xs text-slate-500 font-medium block">Total Payments</span>
          <div className="flex items-baseline justify-between mt-2">
            <span className="text-2xl md:text-3xl font-bold text-slate-900">₹28.4L</span>
            <span className="inline-flex items-center gap-0.5 text-xs font-semibold text-emerald-600">
              <ArrowUpRight className="w-3.5 h-3.5" />
              <span>+22%</span>
            </span>
          </div>
        </div>

        {/* Subscription Revenue */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
          <span className="text-xs text-slate-500 font-medium block">Subscription Revenue</span>
          <div className="flex items-baseline justify-between mt-2">
            <span className="text-2xl md:text-3xl font-bold text-slate-900">₹24.1L</span>
            <span className="inline-flex items-center gap-0.5 text-xs font-semibold text-emerald-600">
              <ArrowUpRight className="w-3.5 h-3.5" />
              <span>+18%</span>
            </span>
          </div>
        </div>

        {/* Platform Commission */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
          <span className="text-xs text-slate-500 font-medium block">Platform Commission</span>
          <div className="flex items-baseline justify-between mt-2">
            <span className="text-2xl md:text-3xl font-bold text-slate-900">₹2.8L</span>
            <span className="inline-flex items-center gap-0.5 text-xs font-semibold text-emerald-600">
              <ArrowUpRight className="w-3.5 h-3.5" />
              <span>+26%</span>
            </span>
          </div>
        </div>

        {/* Pending Amount */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
          <span className="text-xs text-slate-500 font-medium block">Pending Amount</span>
          <div className="flex items-baseline justify-between mt-2">
            <span className="text-2xl md:text-3xl font-bold text-slate-900">₹1.2L</span>
            <span className="inline-flex items-center gap-0.5 text-xs font-semibold text-rose-600">
              <ArrowUpRight className="w-3.5 h-3.5" />
              <span>+12%</span>
            </span>
          </div>
        </div>
      </div>

      {/* Search Input */}
      <div className="bg-white p-3 rounded-xl border border-slate-200 shadow-xs flex items-center gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search transactions by tenant or amount..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-blue-500 focus:bg-white"
          />
        </div>
      </div>

      {/* Transactions Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs min-h-[320px]">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/75 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                <th className="py-3 px-4 w-12 text-center">#</th>
                <th className="py-3 px-4">Date</th>
                <th className="py-3 px-4">Tenant</th>
                <th className="py-3 px-4">Type</th>
                <th className="py-3 px-4">Amount</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {filtered.map((item, idx) => (
                <tr key={item.id} className="hover:bg-slate-50/80 transition">
                  <td className="py-3.5 px-4 text-center text-slate-400 font-mono text-[11px]">{idx + 1}</td>
                  <td className="py-3.5 px-4 text-slate-600 font-mono text-[11px]">{item.date}</td>
                  <td className="py-3.5 px-4 font-semibold text-slate-900">{item.tenant}</td>
                  <td className="py-3.5 px-4">
                    <span className="px-2 py-0.5 rounded text-[10px] font-medium bg-slate-100 text-slate-700">
                      {item.type}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 font-semibold text-slate-900">{item.amount}</td>
                  <td className="py-3.5 px-4">
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-semibold ${
                        item.status === 'Paid'
                          ? 'bg-emerald-50 text-emerald-600'
                          : 'bg-amber-50 text-amber-600'
                      }`}
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          item.status === 'Paid' ? 'bg-emerald-500' : 'bg-amber-500'
                        }`}
                      />
                      {item.status}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-right relative">
                    <button
                      type="button"
                      onClick={() => setActionMenuOpen(actionMenuOpen === item.id ? null : item.id)}
                      className={`p-1 rounded-md transition ${
                        actionMenuOpen === item.id
                          ? 'text-blue-600 bg-blue-50'
                          : 'text-slate-400 hover:text-slate-700 hover:bg-slate-100'
                      }`}
                      title="More options"
                    >
                      <MoreVertical className="w-4 h-4" />
                    </button>

                    {actionMenuOpen === item.id && (
                      <>
                        <div
                          className="fixed inset-0 z-20 cursor-default"
                          onClick={() => setActionMenuOpen(null)}
                        />
                        <div
                          className={`absolute right-4 z-30 w-44 bg-white border border-slate-200 rounded-xl shadow-xl py-1 text-left text-xs divide-y divide-slate-100 animate-in fade-in zoom-in-95 duration-100 ${
                            idx >= filtered.length - 2 && filtered.length > 2
                              ? 'bottom-8'
                              : 'top-9'
                          }`}
                        >
                          <div className="py-1">
                            <button
                              type="button"
                              onClick={() => {
                                setReceiptModal(item);
                                setActionMenuOpen(null);
                              }}
                              className="w-full flex items-center gap-2.5 px-3 py-2 text-slate-700 hover:bg-blue-50 hover:text-blue-600 transition"
                            >
                              <Receipt className="w-3.5 h-3.5 text-slate-400" />
                              <span className="font-medium">View Receipt</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setToastMessage(`Downloaded tax invoice for ${item.tenant} (${item.amount})`);
                                setTimeout(() => setToastMessage(null), 3000);
                                setActionMenuOpen(null);
                              }}
                              className="w-full flex items-center gap-2.5 px-3 py-2 text-slate-700 hover:bg-blue-50 hover:text-blue-600 transition"
                            >
                              <Download className="w-3.5 h-3.5 text-slate-400" />
                              <span className="font-medium">Download PDF</span>
                            </button>
                          </div>
                          <div className="py-1">
                            <button
                              type="button"
                              onClick={() => {
                                setPayments(prev =>
                                  prev.map(p =>
                                    p.id === item.id
                                      ? { ...p, status: p.status === 'Paid' ? 'Pending' : 'Paid' }
                                      : p
                                  )
                                );
                                setActionMenuOpen(null);
                              }}
                              className={`w-full flex items-center gap-2.5 px-3 py-2 text-left font-medium transition ${
                                item.status === 'Paid'
                                  ? 'text-amber-600 hover:bg-amber-50'
                                  : 'text-emerald-600 hover:bg-emerald-50'
                              }`}
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>{item.status === 'Paid' ? 'Mark Pending' : 'Mark as Paid'}</span>
                            </button>
                          </div>
                        </div>
                      </>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="p-3 border-t border-slate-200 bg-slate-50/50 flex items-center justify-between text-xs text-slate-500">
          <span>Showing {filtered.length} of {payments.length} transactions</span>
          <div className="flex items-center gap-1">
            <button type="button" className="p-1.5 rounded border border-slate-200 bg-white text-slate-400 disabled:opacity-40" disabled>
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <button type="button" className="px-2.5 py-1 rounded bg-blue-600 text-white font-medium text-xs">1</button>
            <button type="button" className="p-1.5 rounded border border-slate-200 bg-white text-slate-500 hover:bg-slate-50">
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-slate-900 text-white px-4 py-2.5 rounded-xl shadow-2xl flex items-center gap-2 text-xs font-semibold animate-in fade-in slide-in-from-bottom-2 duration-200">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Receipt Modal */}
      {receiptModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-sm w-full p-6 space-y-4 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold">
                  <Receipt className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-sm">Payment Receipt</h3>
                  <p className="text-[10px] text-slate-500">{receiptModal.id}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setReceiptModal(null)}
                className="p-1 text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2 text-xs bg-slate-50 p-3.5 rounded-xl border border-slate-100">
              <div className="flex justify-between">
                <span className="text-slate-500">Tenant:</span>
                <strong className="text-slate-900">{receiptModal.tenant}</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Payment Type:</span>
                <span className="text-slate-700 font-medium">{receiptModal.type}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Date:</span>
                <span className="text-slate-700 font-mono">{receiptModal.date}</span>
              </div>
              <div className="flex justify-between pt-2 border-t border-slate-200 font-bold">
                <span className="text-slate-900">Total Paid:</span>
                <span className="text-emerald-600 text-sm">{receiptModal.amount}</span>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setReceiptModal(null)}
                className="w-full px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-semibold text-xs shadow-xs transition"
              >
                Close Receipt
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
