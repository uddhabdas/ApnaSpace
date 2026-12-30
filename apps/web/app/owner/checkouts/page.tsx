'use client';

import { useCallback, useEffect, useState, useMemo } from 'react';
import { LogOut, CheckCircle2, AlertCircle, Check, X } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { PageHeader } from '@/components/ui/PageHeader';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { SearchInput } from '@/components/ui/SearchInput';
import { Badge, type BadgeVariant } from '@/components/ui/Badge';
import { Avatar } from '@/components/ui/Avatar';
import { DataTable, type DataTableColumn } from '@/components/ui/DataTable';
import { Modal } from '@/components/ui/Modal';
import { Input } from '@/components/ui/Input';
import { EmptyState } from '@/components/ui/EmptyState';
import { LoadingState } from '@/components/ui/LoadingState';

type CheckoutRequestItem = {
  id: string;
  status: 'REQUESTED' | 'APPROVED' | 'REJECTED' | 'CHANGES_REQUESTED' | 'SETTLED' | 'COMPLETED';
  requestedDate: string;
  expectedCheckoutDate: string;
  reason: string | null;
  resident: {
    id: string;
    mobile: string;
    profile: { fullName: string | null } | null;
  };
  stay: {
    id: string;
    rentPaise: number;
    depositPaise: number;
    property?: { name: string } | null;
    bed?: {
      id: string;
      label: string;
      room?: { number: string } | null;
    } | null;
  };
};

type SettlementData = {
  outstandingAmountPaise: number;
  depositAmountPaise: number;
  netPayableByResidentPaise: number;
  netRefundableToResidentPaise: number;
};

type FilterTab = 'UPCOMING' | 'PENDING' | 'COMPLETED' | 'ALL';

function checkoutBadgeVariant(status: string): BadgeVariant {
  switch (status) {
    case 'COMPLETED':
    case 'SETTLED':
      return 'success';
    case 'APPROVED':
      return 'info';
    case 'REQUESTED':
    case 'CHANGES_REQUESTED':
      return 'warning';
    case 'REJECTED':
      return 'danger';
    default:
      return 'neutral';
  }
}

export default function CheckoutsManagementPage() {
  const [items, setItems] = useState<CheckoutRequestItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<FilterTab>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  // Modals
  const [approvingItem, setApprovingItem] = useState<CheckoutRequestItem | null>(null);
  const [approveNotes, setApproveNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [rejectingItem, setRejectingItem] = useState<CheckoutRequestItem | null>(null);
  const [rejectReason, setRejectReason] = useState('');

  const [completingItem, setCompletingItem] = useState<CheckoutRequestItem | null>(null);
  const [settlementPreview, setSettlementPreview] = useState<SettlementData | null>(null);

  const token = () => localStorage.getItem('apnaspace_access_token') ?? undefined;

  const loadRequests = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch<CheckoutRequestItem[]>('/checkout-requests?limit=100', {
        token: token(),
      });
      if (!res.success) {
        setError(res.error?.message ?? 'Failed to load checkout requests');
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
    void loadRequests();
  }, [loadRequests]);

  const filtered = useMemo(() => {
    return items.filter((item) => {
      const name = item.resident?.profile?.fullName || item.resident?.mobile || '';
      const room = item.stay?.bed?.room?.number || '';
      const q = searchQuery.toLowerCase();
      const matchesSearch =
        !q || name.toLowerCase().includes(q) || room.toLowerCase().includes(q);

      let matchesTab = true;
      if (activeTab === 'PENDING') matchesTab = item.status === 'REQUESTED';
      else if (activeTab === 'UPCOMING') matchesTab = item.status === 'APPROVED';
      else if (activeTab === 'COMPLETED')
        matchesTab = item.status === 'COMPLETED' || item.status === 'SETTLED';

      return matchesSearch && matchesTab;
    });
  }, [items, activeTab, searchQuery]);

  async function handleApprove() {
    if (!approvingItem) return;
    setSubmitting(true);
    const res = await apiFetch(`/checkout-requests/${approvingItem.id}/approve`, {
      method: 'POST',
      token: token(),
      body: JSON.stringify({ notes: approveNotes }),
    });
    setSubmitting(false);
    if (!res.success) {
      setError(res.error?.message ?? 'Approve failed');
      return;
    }
    setSuccess('Checkout request approved.');
    setApprovingItem(null);
    setApproveNotes('');
    await loadRequests();
  }

  async function handleReject() {
    if (!rejectingItem || !rejectReason.trim()) return;
    setSubmitting(true);
    const res = await apiFetch(`/checkout-requests/${rejectingItem.id}/reject`, {
      method: 'POST',
      token: token(),
      body: JSON.stringify({ reason: rejectReason }),
    });
    setSubmitting(false);
    if (!res.success) {
      setError(res.error?.message ?? 'Reject failed');
      return;
    }
    setSuccess('Checkout request rejected.');
    setRejectingItem(null);
    setRejectReason('');
    await loadRequests();
  }

  async function openCompleteModal(item: CheckoutRequestItem) {
    setCompletingItem(item);
    setSettlementPreview(null);
    const res = await apiFetch<SettlementData>(
      `/checkout-requests/${item.id}/settlement/preview`,
      { token: token() },
    );
    if (res.success && res.data) {
      setSettlementPreview(res.data);
    }
  }

  async function handleComplete() {
    if (!completingItem) return;
    setSubmitting(true);
    const res = await apiFetch(`/checkout-requests/${completingItem.id}/complete`, {
      method: 'POST',
      token: token(),
      body: JSON.stringify({}),
    });
    setSubmitting(false);
    if (!res.success) {
      setError(res.error?.message ?? 'Settlement failed');
      return;
    }
    setSuccess('Checkout completed and settled.');
    setCompletingItem(null);
    await loadRequests();
  }

  const columns: DataTableColumn<CheckoutRequestItem>[] = [
    {
      key: 'resident',
      header: 'Resident',
      render: (item) => {
        const name = item.resident?.profile?.fullName || item.resident?.mobile || 'Resident';
        return (
          <div className="flex items-center gap-2.5">
            <Avatar name={name} size="sm" />
            <span className="font-semibold text-ink">{name}</span>
          </div>
        );
      },
    },
    {
      key: 'propertyRoom',
      header: 'Property / Room',
      render: (item) => (
        <span className="text-xs text-ink-muted">
          {item.stay?.property?.name || 'Property'} • Room {item.stay?.bed?.room?.number || '—'}
        </span>
      ),
    },
    {
      key: 'date',
      header: 'Checkout Date',
      render: (item) =>
        item.expectedCheckoutDate
          ? new Date(item.expectedCheckoutDate).toLocaleDateString('en-IN', {
              day: 'numeric',
              month: 'short',
              year: 'numeric',
            })
          : '—',
    },
    {
      key: 'deposit',
      header: 'Deposit',
      render: (item) => (
        <span className="font-semibold text-ink">
          ₹{Math.round((item.stay?.depositPaise || 0) / 100).toLocaleString('en-IN')}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (item) => (
        <Badge variant={checkoutBadgeVariant(item.status)}>{item.status}</Badge>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      headerClassName: 'text-right',
      className: 'text-right whitespace-nowrap',
      render: (item) => (
        <div className="inline-flex items-center gap-1.5">
          {item.status === 'REQUESTED' && (
            <>
              <Button
                variant="secondary"
                size="sm"
                leftIcon={<Check className="w-3.5 h-3.5" />}
                onClick={() => setApprovingItem(item)}
              >
                Approve
              </Button>
              <Button
                variant="outline"
                size="sm"
                leftIcon={<X className="w-3.5 h-3.5" />}
                onClick={() => setRejectingItem(item)}
              >
                Reject
              </Button>
            </>
          )}
          {item.status === 'APPROVED' && (
            <Button size="sm" onClick={() => void openCompleteModal(item)}>
              Settle &amp; Complete
            </Button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Check-outs"
        subtitle="Manage upcoming move-outs, inspections, and deposit settlements."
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
        <div className="p-4 border-b border-surface-border flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-center gap-1.5 overflow-x-auto">
            {(
              [
                { id: 'ALL', label: 'All' },
                { id: 'UPCOMING', label: 'Upcoming' },
                { id: 'PENDING', label: 'Pending Approval' },
                { id: 'COMPLETED', label: 'Completed' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors ${
                  activeTab === tab.id
                    ? 'bg-brand-light text-brand'
                    : 'text-ink-muted hover:text-ink hover:bg-slate-100'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
          <div className="sm:w-64">
            <SearchInput
              value={searchQuery}
              onChange={setSearchQuery}
              placeholder="Search resident or room..."
            />
          </div>
        </div>

        {loading ? (
          <div className="p-5">
            <LoadingState label="Loading check-outs..." />
          </div>
        ) : (
          <DataTable
            columns={columns}
            data={filtered}
            keyExtractor={(i) => i.id}
            emptyState={
              <div className="p-6">
                <EmptyState
                  icon={<LogOut className="w-5 h-5" />}
                  title="No checkout requests"
                  description="Resident move-out notices will appear here."
                />
              </div>
            }
          />
        )}
      </Card>

      {/* Approve Modal */}
      <Modal
        open={Boolean(approvingItem)}
        onClose={() => setApprovingItem(null)}
        title="Approve Checkout Request"
      >
        <div className="space-y-4">
          <Input
            label="Approval Notes (Optional)"
            value={approveNotes}
            onChange={(e) => setApproveNotes(e.target.value)}
            placeholder="Inspection scheduled..."
          />
          <div className="flex justify-end gap-2.5">
            <Button variant="outline" onClick={() => setApprovingItem(null)}>
              Cancel
            </Button>
            <Button loading={submitting} onClick={handleApprove}>
              Confirm Approval
            </Button>
          </div>
        </div>
      </Modal>

      {/* Reject Modal */}
      <Modal
        open={Boolean(rejectingItem)}
        onClose={() => setRejectingItem(null)}
        title="Reject Checkout Request"
      >
        <div className="space-y-4">
          <Input
            label="Rejection Reason"
            required
            value={rejectReason}
            onChange={(e) => setRejectReason(e.target.value)}
            placeholder="e.g. Notice period not met"
          />
          <div className="flex justify-end gap-2.5">
            <Button variant="outline" onClick={() => setRejectingItem(null)}>
              Cancel
            </Button>
            <Button variant="danger" loading={submitting} onClick={handleReject}>
              Reject Request
            </Button>
          </div>
        </div>
      </Modal>

      {/* Complete Settlement Modal */}
      <Modal
        open={Boolean(completingItem)}
        onClose={() => setCompletingItem(null)}
        title="Complete Checkout & Settlement"
      >
        <div className="space-y-4">
          {settlementPreview ? (
            <div className="grid grid-cols-2 gap-3 p-4 rounded-xl bg-surface border border-surface-border text-xs">
              <div>
                <span className="text-ink-muted">Deposit Held</span>
                <p className="font-bold text-ink mt-0.5">
                  ₹{Math.round(settlementPreview.depositAmountPaise / 100).toLocaleString('en-IN')}
                </p>
              </div>
              <div>
                <span className="text-ink-muted">Outstanding Dues</span>
                <p className="font-bold text-status-overdue mt-0.5">
                  ₹{Math.round(settlementPreview.outstandingAmountPaise / 100).toLocaleString('en-IN')}
                </p>
              </div>
              <div className="col-span-2 pt-2 border-t border-surface-border">
                <span className="text-ink-muted">Net Refundable to Resident</span>
                <p className="text-base font-bold text-status-available mt-0.5">
                  ₹{Math.round(settlementPreview.netRefundableToResidentPaise / 100).toLocaleString('en-IN')}
                </p>
              </div>
            </div>
          ) : (
            <p className="text-xs text-ink-muted">Calculating settlement preview...</p>
          )}
          <div className="flex justify-end gap-2.5">
            <Button variant="outline" onClick={() => setCompletingItem(null)}>
              Cancel
            </Button>
            <Button loading={submitting} onClick={handleComplete}>
              Complete &amp; Settle
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
