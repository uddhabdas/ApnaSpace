'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { apiFetch } from '@/lib/api';

type InvoiceRow = {
  id: string;
  number: string;
  status: string;
  totalPaise: number;
  paidPaise: number;
  dueDate: string | null;
  periodStart: string | null;
  periodEnd: string | null;
  items?: Array<{ description: string; amountPaise: number; kind: string }>;
};

type PaymentRow = {
  id: string;
  amountPaise: number;
  status: string;
  method: string | null;
  provider: string | null;
  reference: string | null;
  createdAt: string;
  receivedAt: string | null;
  expiresAt: string | null;
};

type ReceiptData = {
  id: string;
  number: string;
  amountPaise: number;
  method: string | null;
  paymentDate: string;
  status: string;
  invoiceNumber: string | null;
  residentName: string | null;
  propertyName: string | null;
  paymentId: string | null;
};

export default function ResidentInvoicesPage() {
  const [items, setItems] = useState<InvoiceRow[]>([]);
  const [selected, setSelected] = useState<InvoiceRow | null>(null);
  const [payments, setPayments] = useState<PaymentRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingPayments, setLoadingPayments] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Payment flow state
  const [initiating, setInitiating] = useState(false);
  const [activePayment, setActivePayment] = useState<PaymentRow | null>(null);
  const [customAmount, setCustomAmount] = useState<string>('');
  const [isCustom, setIsCustom] = useState(false);
  const [simulating, setSimulating] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Receipt modal state
  const [viewingReceipt, setViewingReceipt] = useState<ReceiptData | null>(null);
  const [receiptLoading, setReceiptLoading] = useState(false);

  const token = () => localStorage.getItem('apnaspace_access_token') ?? undefined;

  const loadInvoices = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiFetch<InvoiceRow[]>('/residents/me/invoices?limit=50', {
        token: token(),
      });
      if (!res.success) {
        setError(res.error?.message ?? 'Failed to load invoices');
        return;
      }
      setItems(res.data);
      setError(null);
    } catch {
      setError('API unreachable');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadInvoices();
  }, [loadInvoices]);

  const loadInvoicePayments = useCallback(async (invoiceId: string) => {
    setLoadingPayments(true);
    try {
      const res = await apiFetch<PaymentRow[]>(
        `/residents/me/invoices/${invoiceId}/payments`,
        { token: token() },
      );
      if (res.success && Array.isArray(res.data)) {
        setPayments(res.data);
        const pending = res.data.find(
          (p) => p.status === 'PENDING' || p.status === 'INITIATED',
        );
        setActivePayment(pending ?? null);
      } else {
        setPayments([]);
        setActivePayment(null);
      }
    } catch {
      setPayments([]);
      setActivePayment(null);
    } finally {
      setLoadingPayments(false);
    }
  }, []);

  async function openDetail(inv: InvoiceRow) {
    setSelected(inv);
    setError(null);
    setSuccessMessage(null);
    setIsCustom(false);
    setCustomAmount('');
    void loadInvoicePayments(inv.id);
  }

  async function handleInitiatePayment(amountPaise: number) {
    if (!selected) return;
    setInitiating(true);
    setError(null);
    setSuccessMessage(null);

    try {
      const res = await apiFetch<PaymentRow>(
        `/residents/me/invoices/${selected.id}/payments`,
        {
          method: 'POST',
          token: token(),
          body: JSON.stringify({ amountPaise }),
        },
      );

      if (!res.success) {
        setError(res.error?.message ?? 'Failed to initiate payment');
        return;
      }

      setActivePayment(res.data);
      await loadInvoicePayments(selected.id);
    } catch {
      setError('Failed to contact payment gateway');
    } finally {
      setInitiating(false);
    }
  }

  async function handleSimulate(outcome: 'SUCCESS' | 'FAILED' | 'EXPIRED') {
    if (!activePayment || !selected) return;
    setSimulating(true);
    setError(null);

    try {
      const res = await apiFetch(
        `/residents/me/payments/${activePayment.id}/simulate-stub`,
        {
          method: 'POST',
          token: token(),
          body: JSON.stringify({ outcome }),
        },
      );

      if (!res.success) {
        setError(res.error?.message ?? 'Simulation failed');
        return;
      }

      if (outcome === 'SUCCESS') {
        setSuccessMessage('Payment successful! Your invoice balance has been updated.');
      } else if (outcome === 'FAILED') {
        setError('Payment was declined or failed.');
      } else {
        setError('Payment link has expired.');
      }

      // Reload invoice details & payments
      const invRes = await apiFetch<InvoiceRow>(`/invoices/${selected.id}`, {
        token: token(),
      });
      if (invRes.success) {
        setSelected(invRes.data);
      }
      await loadInvoices();
      await loadInvoicePayments(selected.id);
    } catch {
      setError('Simulation error');
    } finally {
      setSimulating(false);
    }
  }

  async function handleViewReceipt(paymentId: string) {
    setReceiptLoading(true);
    try {
      const res = await apiFetch<ReceiptData>(
        `/residents/me/payments/${paymentId}/receipt`,
        { token: token() },
      );
      if (res.success) {
        setViewingReceipt(res.data);
      } else {
        setError(res.error?.message ?? 'Receipt not found');
      }
    } catch {
      setError('Failed to fetch receipt');
    } finally {
      setReceiptLoading(false);
    }
  }

  const remainingPaise = selected
    ? Math.max(0, selected.totalPaise - selected.paidPaise)
    : 0;

  const canPay =
    selected &&
    ['ISSUED', 'PARTIALLY_PAID', 'OVERDUE'].includes(selected.status) &&
    remainingPaise > 0;

  return (
    <main className="mx-auto min-h-screen max-w-lg space-y-4 bg-slate-50 px-4 pb-24 pt-6 text-slate-900">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">My Invoices</h1>
          <p className="text-xs text-slate-500">View charges, make online payments, and download receipts</p>
        </div>
        <Link
          href="/resident"
          className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 shadow-sm hover:bg-slate-50"
        >
          Home
        </Link>
      </div>

      {loading && <p className="text-sm text-slate-500">Loading invoices…</p>}
      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800">
          {error}
        </div>
      )}
      {successMessage && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800">
          {successMessage}
        </div>
      )}

      {/* Invoice List */}
      <ul className="space-y-2">
        {items.map((inv) => {
          const rem = Math.max(0, inv.totalPaise - inv.paidPaise);
          const isSelected = selected?.id === inv.id;
          return (
            <li key={inv.id}>
              <button
                type="button"
                className={`w-full rounded-xl border p-4 text-left text-sm transition-all shadow-sm ${
                  isSelected
                    ? 'border-indigo-600 bg-indigo-50/40 ring-2 ring-indigo-500/20'
                    : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/80'
                }`}
                onClick={() => void openDetail(inv)}
              >
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-slate-800">{inv.number}</span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                      inv.status === 'PAID'
                        ? 'bg-emerald-100 text-emerald-800'
                        : inv.status === 'PARTIALLY_PAID'
                        ? 'bg-amber-100 text-amber-800'
                        : inv.status === 'OVERDUE'
                        ? 'bg-rose-100 text-rose-800'
                        : 'bg-slate-100 text-slate-800'
                    }`}
                  >
                    {inv.status.replace('_', ' ')}
                  </span>
                </div>

                <div className="mt-2 grid grid-cols-3 gap-1 text-xs">
                  <div>
                    <span className="text-slate-400">Total</span>
                    <p className="font-medium text-slate-700">₹{(inv.totalPaise / 100).toFixed(2)}</p>
                  </div>
                  <div>
                    <span className="text-slate-400">Paid</span>
                    <p className="font-medium text-emerald-600">₹{(inv.paidPaise / 100).toFixed(2)}</p>
                  </div>
                  <div>
                    <span className="text-slate-400">Remaining</span>
                    <p className="font-semibold text-indigo-700">₹{(rem / 100).toFixed(2)}</p>
                  </div>
                </div>

                {inv.dueDate && (
                  <p className="mt-2 text-[11px] text-slate-500">
                    Due by {new Date(inv.dueDate).toLocaleDateString()}
                  </p>
                )}
              </button>
            </li>
          );
        })}
        {!loading && items.length === 0 && (
          <li className="rounded-xl border border-dashed border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
            No invoices found for your account.
          </li>
        )}
      </ul>

      {/* Selected Invoice Detail */}
      {selected && (
        <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 text-sm shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h2 className="font-bold text-slate-900">{selected.number}</h2>
              <span
                className={`inline-block rounded-full px-2 py-0.5 text-[11px] font-medium ${
                  selected.status === 'PAID'
                    ? 'bg-emerald-100 text-emerald-800'
                    : selected.status === 'PARTIALLY_PAID'
                    ? 'bg-amber-100 text-amber-800'
                    : selected.status === 'OVERDUE'
                    ? 'bg-rose-100 text-rose-800'
                    : 'bg-slate-100 text-slate-700'
                }`}
              >
                {selected.status.replace('_', ' ')}
              </span>
            </div>
            <button
              type="button"
              className="text-xs text-slate-500 hover:text-slate-700"
              onClick={() => setSelected(null)}
            >
              Close
            </button>
          </div>

          {/* Amount Summary Cards */}
          <div className="grid grid-cols-3 gap-2 rounded-lg bg-slate-50 p-3 text-center">
            <div>
              <p className="text-[11px] text-slate-500">Total</p>
              <p className="text-sm font-semibold text-slate-900">
                ₹{(selected.totalPaise / 100).toFixed(2)}
              </p>
            </div>
            <div>
              <p className="text-[11px] text-slate-500">Paid</p>
              <p className="text-sm font-semibold text-emerald-600">
                ₹{(selected.paidPaise / 100).toFixed(2)}
              </p>
            </div>
            <div>
              <p className="text-[11px] text-slate-500">Remaining</p>
              <p className="text-sm font-bold text-indigo-600">
                ₹{(remainingPaise / 100).toFixed(2)}
              </p>
            </div>
          </div>

          {/* Line items */}
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Invoice Items
            </h3>
            <ul className="mt-2 divide-y divide-slate-100 text-xs">
              {(selected.items ?? []).map((line, i) => (
                <li key={i} className="flex justify-between py-1.5">
                  <span className="text-slate-700">
                    {line.description}
                    <span className="ml-1.5 text-[10px] text-slate-400">({line.kind})</span>
                  </span>
                  <span className="font-medium text-slate-900">
                    ₹{(line.amountPaise / 100).toFixed(2)}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          {/* Payment Section */}
          {canPay && (
            <div className="rounded-xl border border-indigo-100 bg-indigo-50/50 p-4 space-y-3">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-indigo-900">
                Make Payment
              </h3>

              {!activePayment ? (
                <div className="space-y-2">
                  {!isCustom ? (
                    <div className="flex gap-2">
                      <button
                        type="button"
                        disabled={initiating}
                        onClick={() => void handleInitiatePayment(remainingPaise)}
                        className="flex-1 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-medium text-white shadow-sm hover:bg-indigo-700 disabled:opacity-50"
                      >
                        {initiating ? 'Initiating…' : `Pay ₹${(remainingPaise / 100).toFixed(2)}`}
                      </button>
                      <button
                        type="button"
                        onClick={() => setIsCustom(true)}
                        className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-700 hover:bg-slate-50"
                      >
                        Custom amount
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-slate-600">₹</span>
                        <input
                          type="number"
                          placeholder={`Max ${(remainingPaise / 100).toFixed(2)}`}
                          value={customAmount}
                          onChange={(e) => setCustomAmount(e.target.value)}
                          className="flex-1 rounded-md border border-slate-300 px-3 py-1.5 text-xs text-slate-900"
                        />
                        <button
                          type="button"
                          onClick={() => setIsCustom(false)}
                          className="text-xs text-slate-500"
                        >
                          Cancel
                        </button>
                      </div>
                      <button
                        type="button"
                        disabled={
                          initiating ||
                          !customAmount ||
                          Number(customAmount) <= 0 ||
                          Number(customAmount) * 100 > remainingPaise
                        }
                        onClick={() =>
                          void handleInitiatePayment(Math.round(Number(customAmount) * 100))
                        }
                        className="w-full rounded-lg bg-indigo-600 px-4 py-2 text-xs font-medium text-white shadow-sm hover:bg-indigo-700 disabled:opacity-50"
                      >
                        {initiating ? 'Initiating…' : `Pay ₹${customAmount || '0.00'}`}
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                /* Stub Payment Gateway Simulation Simulator */
                <div className="rounded-lg border border-indigo-200 bg-white p-3 space-y-2 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-indigo-900">
                      Payment Session: ₹{(activePayment.amountPaise / 100).toFixed(2)}
                    </span>
                    <span className="rounded bg-amber-100 px-2 py-0.5 text-[10px] text-amber-800">
                      {activePayment.status}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500">
                    In development mode with Stub Gateway. Choose simulation outcome:
                  </p>
                  <div className="grid grid-cols-3 gap-2 pt-1">
                    <button
                      type="button"
                      disabled={simulating}
                      onClick={() => void handleSimulate('SUCCESS')}
                      className="rounded bg-emerald-600 py-1.5 text-[11px] font-medium text-white shadow-sm hover:bg-emerald-700 disabled:opacity-50"
                    >
                      {simulating ? 'Processing…' : 'Simulate Success'}
                    </button>
                    <button
                      type="button"
                      disabled={simulating}
                      onClick={() => void handleSimulate('FAILED')}
                      className="rounded bg-rose-600 py-1.5 text-[11px] font-medium text-white shadow-sm hover:bg-rose-700 disabled:opacity-50"
                    >
                      Simulate Fail
                    </button>
                    <button
                      type="button"
                      disabled={simulating}
                      onClick={() => void handleSimulate('EXPIRED')}
                      className="rounded bg-slate-600 py-1.5 text-[11px] font-medium text-white shadow-sm hover:bg-slate-700 disabled:opacity-50"
                    >
                      Expire
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Payment History */}
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Payment History
            </h3>
            {loadingPayments && <p className="mt-2 text-xs text-slate-400">Loading history…</p>}
            {!loadingPayments && payments.length === 0 && (
              <p className="mt-2 text-xs text-slate-400">No payments recorded for this invoice yet.</p>
            )}
            <ul className="mt-2 space-y-2">
              {payments.map((p) => (
                <li
                  key={p.id}
                  className="flex items-center justify-between rounded-lg border border-slate-100 bg-slate-50 p-2.5 text-xs"
                >
                  <div>
                    <div className="flex items-center gap-1.5">
                      <span className="font-semibold text-slate-900">
                        ₹{(p.amountPaise / 100).toFixed(2)}
                      </span>
                      <span className="text-[10px] text-slate-500">via {p.method ?? 'ONLINE'}</span>
                    </div>
                    <span className="text-[11px] text-slate-400">
                      {new Date(p.createdAt).toLocaleDateString()}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <span
                      className={`rounded px-2 py-0.5 text-[10px] font-medium ${
                        p.status === 'SUCCESS'
                          ? 'bg-emerald-100 text-emerald-800'
                          : p.status === 'FAILED'
                          ? 'bg-red-100 text-red-800'
                          : p.status === 'EXPIRED'
                          ? 'bg-slate-200 text-slate-700'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {p.status}
                    </span>
                    {p.status === 'SUCCESS' && (
                      <button
                        type="button"
                        disabled={receiptLoading}
                        onClick={() => void handleViewReceipt(p.id)}
                        className="rounded border border-indigo-200 bg-white px-2 py-0.5 text-[11px] font-medium text-indigo-600 hover:bg-indigo-50"
                      >
                        View Receipt
                      </button>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      {/* Receipt Modal */}
      {viewingReceipt && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 shadow-xl space-y-4">
            <div className="text-center border-b border-slate-100 pb-3">
              <span className="text-[10px] font-bold tracking-widest text-indigo-600 uppercase">
                Payment Receipt
              </span>
              <h2 className="text-lg font-bold text-slate-900 mt-1">
                {viewingReceipt.propertyName ?? 'ApnaSpace Hostel'}
              </h2>
              <p className="text-xs text-slate-500">Receipt #{viewingReceipt.number}</p>
            </div>

            <div className="space-y-2 text-xs">
              <div className="flex justify-between py-1 border-b border-slate-100">
                <span className="text-slate-500">Resident</span>
                <span className="font-medium text-slate-800">
                  {viewingReceipt.residentName ?? 'Resident'}
                </span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-100">
                <span className="text-slate-500">Invoice</span>
                <span className="font-medium text-slate-800">{viewingReceipt.invoiceNumber}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-100">
                <span className="text-slate-500">Payment Date</span>
                <span className="text-slate-800">
                  {new Date(viewingReceipt.paymentDate).toLocaleString()}
                </span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-100">
                <span className="text-slate-500">Payment Method</span>
                <span className="text-slate-800">{viewingReceipt.method ?? 'ONLINE'}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-100">
                <span className="text-slate-500">Status</span>
                <span className="rounded bg-emerald-100 px-2 py-0.5 text-[10px] font-medium text-emerald-800">
                  {viewingReceipt.status}
                </span>
              </div>
              <div className="flex justify-between py-2 bg-slate-50 px-2 rounded-lg mt-2">
                <span className="font-semibold text-slate-700">Amount Paid</span>
                <span className="text-sm font-bold text-emerald-700">
                  ₹{(viewingReceipt.amountPaise / 100).toFixed(2)}
                </span>
              </div>
            </div>

            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => window.print()}
                className="flex-1 rounded-lg border border-slate-300 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                Print / Save
              </button>
              <button
                type="button"
                onClick={() => setViewingReceipt(null)}
                className="flex-1 rounded-lg bg-indigo-600 py-2 text-xs font-medium text-white shadow-sm hover:bg-indigo-700"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Bottom Bar */}
      <nav className="fixed bottom-0 left-0 right-0 flex justify-around border-t border-slate-200 bg-white py-3 text-xs shadow-lg">
        <Link href="/resident" className="text-slate-600 hover:text-indigo-600">
          Home
        </Link>
        <Link href="/resident/invoices" className="font-semibold text-indigo-600">
          Payments
        </Link>
        <span className="text-slate-300 cursor-not-allowed">Complaints</span>
        <span className="text-slate-300 cursor-not-allowed">Notices</span>
        <Link href="/resident" className="text-slate-600 hover:text-indigo-600">
          Profile
        </Link>
      </nav>
    </main>
  );
}
