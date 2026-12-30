'use client';

import { useCallback, useEffect, useState, useMemo } from 'react';
import { Receipt, Download, CheckCircle2, AlertCircle, Send, XCircle } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { PageHeader } from '@/components/ui/PageHeader';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { SearchInput } from '@/components/ui/SearchInput';
import { DataTable, type DataTableColumn } from '@/components/ui/DataTable';
import { EmptyState } from '@/components/ui/EmptyState';
import { LoadingState } from '@/components/ui/LoadingState';
import { PaymentStatusBadge } from '@/components/owner/PaymentStatusBadge';

type InvoiceRow = {
  id: string;
  number: string;
  status: string;
  totalPaise: number;
  paidPaise: number;
  dueDate: string | null;
  stay?: {
    property?: { name: string } | null;
    resident?: {
      mobile?: string;
      profile?: { fullName: string | null } | null;
    } | null;
  } | null;
};

type FilterTab = 'ALL' | 'PAID' | 'ISSUED' | 'OVERDUE';

export function InvoicesPage() {
  const [items, setItems] = useState<InvoiceRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<FilterTab>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [page, setPage] = useState(1);
  const limit = 10;

  const token = () =>
    typeof window !== 'undefined'
      ? localStorage.getItem('apnaspace_access_token') ?? undefined
      : undefined;

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch<InvoiceRow[]>('/invoices?limit=100', { token: token() });
      if (!res.success) {
        setError(res.error?.message ?? 'Failed to load invoices');
      } else {
        setItems(Array.isArray(res.data) ? res.data : []);
      }
    } catch {
      setError('Unable to reach API.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const filtered = useMemo(() => {
    return items.filter((inv) => {
      const name = inv.stay?.resident?.profile?.fullName || inv.stay?.resident?.mobile || '';
      const q = searchQuery.toLowerCase();
      const matchesSearch =
        !q || inv.number.toLowerCase().includes(q) || name.toLowerCase().includes(q);
      const matchesTab =
        activeTab === 'ALL' ||
        (activeTab === 'ISSUED'
          ? inv.status === 'ISSUED' || inv.status === 'PENDING' || inv.status === 'DRAFT'
          : inv.status === activeTab);
      return matchesSearch && matchesTab;
    });
  }, [items, activeTab, searchQuery]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / limit));
  const paginated = useMemo(() => {
    const start = (page - 1) * limit;
    return filtered.slice(start, start + limit);
  }, [filtered, page]);

  async function issueInvoice(id: string) {
    const res = await apiFetch(`/invoices/${id}/issue`, { method: 'POST', token: token() });
    if (!res.success) {
      setError(res.error?.message ?? 'Issue failed');
      return;
    }
    setSuccess('Invoice issued.');
    await load();
  }

  async function cancelInvoice(id: string) {
    const res = await apiFetch(`/invoices/${id}/cancel`, {
      method: 'POST',
      token: token(),
      body: JSON.stringify({ reason: 'Cancelled by owner' }),
    });
    if (!res.success) {
      setError(res.error?.message ?? 'Cancel failed');
      return;
    }
    setSuccess('Invoice cancelled.');
    await load();
  }

  function downloadCsv() {
    const header = 'Invoice #,Resident,Property,Amount (INR),Due Date,Status\n';
    const rows = filtered
      .map((i) => {
        const resName = i.stay?.resident?.profile?.fullName || i.stay?.resident?.mobile || 'Resident';
        const propName = i.stay?.property?.name || 'Property';
        const amt = Math.round((i.totalPaise || 0) / 100);
        const due = i.dueDate ? new Date(i.dueDate).toLocaleDateString('en-IN') : '';
        return `"${i.number}","${resName}","${propName}",${amt},"${due}","${i.status}"`;
      })
      .join('\n');
    const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `invoices-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const columns: DataTableColumn<InvoiceRow>[] = [
    {
      key: 'number',
      header: 'Invoice #',
      render: (inv) => <span className="font-semibold text-[#0F172A]">{inv.number}</span>,
    },
    {
      key: 'resident',
      header: 'Resident',
      render: (inv) => (
        <span className="text-xs font-medium text-[#0F172A]">
          {inv.stay?.resident?.profile?.fullName || inv.stay?.resident?.mobile || 'Resident'}
        </span>
      ),
    },
    {
      key: 'property',
      header: 'Property',
      render: (inv) => (
        <span className="text-xs text-[#64748B]">{inv.stay?.property?.name || '—'}</span>
      ),
    },
    {
      key: 'amount',
      header: 'Amount',
      render: (inv) => (
        <span className="font-semibold text-[#0F172A]">
          ₹{Math.round((inv.totalPaise || 0) / 100).toLocaleString('en-IN')}
        </span>
      ),
    },
    {
      key: 'due',
      header: 'Due Date',
      render: (inv) =>
        inv.dueDate
          ? new Date(inv.dueDate).toLocaleDateString('en-IN', {
              day: 'numeric',
              month: 'short',
              year: 'numeric',
            })
          : '—',
    },
    {
      key: 'status',
      header: 'Status',
      render: (inv) => <PaymentStatusBadge status={inv.status} />,
    },
    {
      key: 'actions',
      header: 'Action',
      headerClassName: 'text-right',
      className: 'text-right whitespace-nowrap',
      render: (inv) => (
        <div className="inline-flex items-center gap-1.5">
          {inv.status === 'DRAFT' && (
            <Button
              variant="secondary"
              size="sm"
              leftIcon={<Send className="w-3.5 h-3.5" />}
              onClick={() => void issueInvoice(inv.id)}
            >
              Issue
            </Button>
          )}
          {inv.status !== 'PAID' && inv.status !== 'CANCELLED' && (
            <Button
              variant="ghost"
              size="sm"
              leftIcon={<XCircle className="w-3.5 h-3.5 text-[#EF4444]" />}
              onClick={() => void cancelInvoice(inv.id)}
            >
              Cancel
            </Button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Invoices & Billing"
        subtitle="View, issue, and export resident rent invoices."
        actions={
          <Button leftIcon={<Download className="w-4 h-4" />} onClick={downloadCsv}>
            Download Report
          </Button>
        }
      />

      {success && (
        <div className="flex items-center gap-2 p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-700">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{success}</span>
        </div>
      )}

      {error && (
        <div className="flex items-center gap-2 p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <Card padding="none" className="overflow-hidden">
        <div className="p-4 border-b border-[#E2E8F0] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-center gap-1.5 overflow-x-auto">
            {(
              [
                { id: 'ALL', label: 'All' },
                { id: 'PAID', label: 'Paid' },
                { id: 'ISSUED', label: 'Pending' },
                { id: 'OVERDUE', label: 'Overdue' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setActiveTab(tab.id);
                  setPage(1);
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors ${
                  activeTab === tab.id
                    ? 'bg-[#EFF6FF] text-[#0064F6]'
                    : 'text-[#64748B] hover:text-[#0F172A] hover:bg-slate-100'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
          <div className="sm:w-64">
            <SearchInput
              value={searchQuery}
              onChange={(v) => {
                setSearchQuery(v);
                setPage(1);
              }}
              placeholder="Search invoice # or resident..."
            />
          </div>
        </div>

        {loading ? (
          <div className="p-5">
            <LoadingState label="Loading invoices..." />
          </div>
        ) : (
          <DataTable
            columns={columns}
            data={paginated}
            keyExtractor={(i) => i.id}
            pagination={{
              page,
              totalPages,
              total: filtered.length,
              limit,
              onPageChange: setPage,
            }}
            emptyState={
              <div className="p-6">
                <EmptyState
                  icon={<Receipt className="w-5 h-5" />}
                  title="No invoices found"
                  description="Invoices generated for resident stays will appear here."
                />
              </div>
            }
          />
        )}
      </Card>
    </div>
  );
}
