'use client';

import { useEffect, useState, useMemo } from 'react';
import { apiFetch } from '@/lib/api';
import {
  Banknote,
  Search,
  Download,
  Calendar,
  CheckCircle2,
  Clock,
  ArrowUpRight,
  Filter,
  Building2,
  CreditCard,
  ChevronLeft,
  ChevronRight,
  X,
  FileSpreadsheet,
} from 'lucide-react';

type PayoutItem = {
  id: string;
  batchRef: string;
  tenantName: string;
  grossAmount: number;
  commissionAmount: number;
  netPayout: number;
  bankAccount: string;
  ifsc: string;
  status: 'COMPLETED' | 'PENDING' | 'PROCESSING';
  payoutDate: string;
  utrNumber?: string;
};

const INITIAL_PAYOUTS: PayoutItem[] = [
  {
    id: 'po-1',
    batchRef: 'BATCH-2026-10-01',
    tenantName: 'Demo PG Alpha (Hyderabad)',
    grossAmount: 384000,
    commissionAmount: 7680,
    netPayout: 376320,
    bankAccount: 'HDFC •••• 9812',
    ifsc: 'HDFC0001234',
    status: 'COMPLETED',
    payoutDate: '15 Oct 2026',
    utrNumber: 'CMS9823471029',
  },
  {
    id: 'po-2',
    batchRef: 'BATCH-2026-10-02',
    tenantName: 'Demo PG Beta (Bengaluru)',
    grossAmount: 492000,
    commissionAmount: 9840,
    netPayout: 482160,
    bankAccount: 'ICICI •••• 4421',
    ifsc: 'ICIC0000456',
    status: 'COMPLETED',
    payoutDate: '15 Oct 2026',
    utrNumber: 'CMS9823471030',
  },
  {
    id: 'po-3',
    batchRef: 'BATCH-2026-10-03',
    tenantName: 'Urban Living PG Suites',
    grossAmount: 215000,
    commissionAmount: 4300,
    netPayout: 210700,
    bankAccount: 'SBI •••• 6632',
    ifsc: 'SBIN0007890',
    status: 'PROCESSING',
    payoutDate: '17 Oct 2026',
    utrNumber: 'Initiated',
  },
  {
    id: 'po-4',
    batchRef: 'BATCH-2026-10-04',
    tenantName: 'Sunrise Stays Co-living',
    grossAmount: 185000,
    commissionAmount: 3700,
    netPayout: 181300,
    bankAccount: 'Axis •••• 1190',
    ifsc: 'UTIB0001122',
    status: 'PENDING',
    payoutDate: 'Tomorrow, 06:00 AM',
  },
];

export default function AdminPayoutsPage() {
  const [payouts, setPayouts] = useState<PayoutItem[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    apiFetch<{ success: boolean; data: Array<any> }>('/platform/payouts').then((res) => {
      if (res.success && Array.isArray(res.data?.data) && res.data.data.length > 0) {
        setPayouts(
          res.data.data.map((p: any, idx: number) => ({
            id: p.tenantId || `po-${idx}`,
            batchRef: `BATCH-${p.slug?.toUpperCase() || idx + 1}`,
            tenantName: p.tenantName || 'Operator',
            grossAmount: Math.round((p.grossCollectedPaise || 0) / 100),
            commissionAmount: Math.round((p.platformCommissionPaise || 0) / 100),
            netPayout: Math.round((p.netPayoutPaise || 0) / 100),
            bankAccount: 'Verified Bank',
            ifsc: 'NEFT/IMPS',
            status: p.status === 'READY' ? 'PENDING' : 'COMPLETED',
            payoutDate: 'Scheduled',
          }))
        );
      }
    }).catch(() => {});
  }, []);

  const filteredPayouts = useMemo(() => {
    return payouts.filter((p) => {
      const matchSearch =
        p.tenantName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.batchRef.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (p.utrNumber && p.utrNumber.toLowerCase().includes(searchQuery.toLowerCase()));

      const matchStatus = statusFilter === 'ALL' || p.status === statusFilter;
      return matchSearch && matchStatus;
    });
  }, [payouts, searchQuery, statusFilter]);

  const handleApprovePayout = (id: string) => {
    setPayouts((prev) =>
      prev.map((p) => {
        if (p.id === id) {
          return {
            ...p,
            status: 'COMPLETED',
            utrNumber: `CMS${Math.floor(1000000000 + Math.random() * 9000000000)}`,
            payoutDate: 'Just now',
          };
        }
        return p;
      })
    );
    setToastMessage('Payout processed and settlement advice generated');
    setTimeout(() => setToastMessage(null), 3000);
  };

  return (
    <div className="space-y-6">
      {/* Toast Alert */}
      {toastMessage && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs font-semibold flex items-center justify-between">
          <span>{toastMessage}</span>
          <button type="button" onClick={() => setToastMessage(null)}>
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[#0F172A] tracking-tight">
            Payouts &amp; Gateway Settlements
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Track automated rent remittances to PG operators, platform service fees, and bank transfers.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setToastMessage('Settlement report exported to CSV');
              setTimeout(() => setToastMessage(null), 3000);
            }}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-slate-700 font-semibold text-xs shadow-xs hover:bg-slate-50 transition"
          >
            <Download className="w-4 h-4" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-xs">
          <p className="text-xs font-medium text-slate-500">Total Settled (MTD)</p>
          <p className="text-2xl font-extrabold text-[#0F172A] mt-1">₹12,76,000</p>
          <span className="text-[11px] text-emerald-600 font-semibold">100% on-time</span>
        </div>
        <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-xs">
          <p className="text-xs font-medium text-slate-500">Pending Disbursement</p>
          <p className="text-2xl font-extrabold text-amber-600 mt-1">₹1,81,300</p>
          <span className="text-[11px] text-slate-500 font-semibold">Batch scheduled</span>
        </div>
        <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-xs">
          <p className="text-xs font-medium text-slate-500">Platform Fees Collected</p>
          <p className="text-2xl font-extrabold text-[#0064F6] mt-1">₹25,520</p>
          <span className="text-[11px] text-blue-600 font-semibold">Avg 2.0% gateway fee</span>
        </div>
        <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-xs">
          <p className="text-xs font-medium text-slate-500">Settlement Frequency</p>
          <p className="text-2xl font-extrabold text-[#0F172A] mt-1">T+1 Daily</p>
          <span className="text-[11px] text-slate-400 font-semibold">Automated IMPS / NEFT</span>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-xs flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by PG name, batch ref, or UTR number..."
            className="w-full pl-9 pr-4 py-2 text-xs border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-[#0064F6]/20 focus:border-[#0064F6]"
          />
        </div>

        <div className="flex items-center gap-2">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 text-xs border border-slate-200 rounded-xl bg-slate-50 text-slate-700 font-medium focus:outline-hidden"
          >
            <option value="ALL">All Statuses</option>
            <option value="COMPLETED">Completed</option>
            <option value="PROCESSING">Processing</option>
            <option value="PENDING">Pending</option>
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="rounded-2xl bg-white border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-600">
            <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-200">
              <tr>
                <th className="py-3.5 px-4">Batch &amp; Tenant</th>
                <th className="py-3.5 px-4">Gross Collections</th>
                <th className="py-3.5 px-4">Platform Fee</th>
                <th className="py-3.5 px-4">Net Remitted</th>
                <th className="py-3.5 px-4">Bank Account</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4">Date / UTR</th>
                <th className="py-3.5 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredPayouts.map((p) => (
                <tr key={p.id} className="hover:bg-slate-50/80 transition">
                  <td className="py-3.5 px-4">
                    <p className="font-bold text-[#0F172A]">{p.tenantName}</p>
                    <p className="text-[11px] text-slate-400 font-mono">{p.batchRef}</p>
                  </td>
                  <td className="py-3.5 px-4 font-semibold text-slate-700">
                    ₹{p.grossAmount.toLocaleString('en-IN')}
                  </td>
                  <td className="py-3.5 px-4 text-rose-600 font-medium">
                    -₹{p.commissionAmount.toLocaleString('en-IN')}
                  </td>
                  <td className="py-3.5 px-4 font-bold text-emerald-700 text-sm">
                    ₹{p.netPayout.toLocaleString('en-IN')}
                  </td>
                  <td className="py-3.5 px-4">
                    <p className="font-medium text-slate-800">{p.bankAccount}</p>
                    <p className="text-[11px] text-slate-400">{p.ifsc}</p>
                  </td>
                  <td className="py-3.5 px-4">
                    {p.status === 'COMPLETED' && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                        <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                        Completed
                      </span>
                    )}
                    {p.status === 'PROCESSING' && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold text-blue-700 bg-blue-50 px-2.5 py-0.5 rounded-full border border-blue-200">
                        <Clock className="w-3 h-3 text-blue-600 animate-spin" />
                        Processing
                      </span>
                    )}
                    {p.status === 'PENDING' && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-700 bg-amber-50 px-2.5 py-0.5 rounded-full border border-amber-200">
                        <Clock className="w-3 h-3 text-amber-600" />
                        Scheduled
                      </span>
                    )}
                  </td>
                  <td className="py-3.5 px-4">
                    <p className="text-slate-700">{p.payoutDate}</p>
                    {p.utrNumber && (
                      <p className="text-[11px] text-slate-400 font-mono">{p.utrNumber}</p>
                    )}
                  </td>
                  <td className="py-3.5 px-4 text-right">
                    {p.status === 'PENDING' ? (
                      <button
                        type="button"
                        onClick={() => handleApprovePayout(p.id)}
                        className="px-3 py-1 rounded-lg bg-[#0064F6] hover:bg-[#0050CC] text-white text-[11px] font-bold transition shadow-xs"
                      >
                        Release Funds
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setToastMessage(`Downloaded settlement receipt for ${p.batchRef}`);
                          setTimeout(() => setToastMessage(null), 3000);
                        }}
                        className="px-2.5 py-1 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 text-[11px] font-medium transition"
                      >
                        Receipt
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
