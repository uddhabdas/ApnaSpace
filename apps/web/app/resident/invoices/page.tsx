'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  CreditCard,
  Receipt,
  Download,
  AlertCircle,
  CheckCircle2,
  Clock,
  ChevronRight,
  ArrowRight,
  X,
  FileText,
  Building2,
  RefreshCw,
  Send,
  HelpCircle,
} from 'lucide-react';
import { apiFetch } from '@/lib/api';

type InvoiceItemRow = {
  description: string;
  amountPaise: number;
  kind?: string;
};

type InvoiceRow = {
  id: string;
  number: string;
  status: 'ISSUED' | 'PARTIALLY_PAID' | 'PAID' | 'OVERDUE' | 'CANCELLED';
  totalPaise: number;
  paidPaise: number;
  dueDate: string | null;
  periodStart: string | null;
  periodEnd: string | null;
  items?: InvoiceItemRow[];
};

type PaymentRow = {
  id: string;
  amountPaise: number;
  status: string;
  method: string | null;
  provider: string | null;
  reference: string | null;
  utr?: string | null;
  createdAt: string;
  receivedAt: string | null;
  notes?: string | null;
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
  const [filter, setFilter] = useState<'ALL' | 'DUE' | 'PAID' | 'OVERDUE'>('ALL');
  const [selected, setSelected] = useState<InvoiceRow | null>(null);
  const [payments, setPayments] = useState<PaymentRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingPayments, setLoadingPayments] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Online Payment flow state
  const [paymentMode, setPaymentMode] = useState<'ONLINE' | 'OFFLINE'>('ONLINE');
  const [initiating, setInitiating] = useState(false);
  const [activeOnlinePayment, setActiveOnlinePayment] = useState<PaymentRow | null>(null);
  const [customAmount, setCustomAmount] = useState<string>('');
  const [isCustom, setIsCustom] = useState(false);
  const [simulating, setSimulating] = useState(false);

  // Offline Payment form state
  const [offlineMethod, setOfflineMethod] = useState<'UPI' | 'BANK_TRANSFER' | 'CASH'>('UPI');
  const [offlineUtr, setOfflineUtr] = useState('');
  const [offlineAmount, setOfflineAmount] = useState('');
  const [offlineNotes, setOfflineNotes] = useState('');
  const [submittingOffline, setSubmittingOffline] = useState(false);

  // Receipt modal
  const [viewingReceipt, setViewingReceipt] = useState<ReceiptData | null>(null);
  const [receiptLoading, setReceiptLoading] = useState(false);

  const token = () =>
    typeof window !== 'undefined'
      ? localStorage.getItem('apnaspace_access_token') ?? undefined
      : undefined;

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
      setError('Failed to fetch invoices from ApnaSpace API');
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
        setActiveOnlinePayment(pending ?? null);
      } else {
        setPayments([]);
        setActiveOnlinePayment(null);
      }
    } catch {
      setPayments([]);
      setActiveOnlinePayment(null);
    } finally {
      setLoadingPayments(false);
    }
  }, []);

  function openDetail(inv: InvoiceRow) {
    setSelected(inv);
    setError(null);
    setSuccessMessage(null);
    setIsCustom(false);
    setCustomAmount('');
    setOfflineUtr('');
    setOfflineAmount('');
    setOfflineNotes('');
    void loadInvoicePayments(inv.id);
  }

  // Handle Online Gateway Payment
  async function handleInitiateOnline(amountPaise: number) {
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
        setError(res.error?.message ?? 'Failed to initiate online payment');
        return;
      }

      setActiveOnlinePayment(res.data);
      await loadInvoicePayments(selected.id);
    } catch {
      setError('Payment gateway error');
    } finally {
      setInitiating(false);
    }
  }

  // Handle Offline UTR Submission
  async function handleSubmitOffline() {
    if (!selected) return;
    if (!offlineUtr.trim()) {
      setError('Please provide the transaction UTR or Bank Reference number.');
      return;
    }

    const remainingPaise = selected.totalPaise - (selected.paidPaise || 0);
    const amountToSubmitPaise = offlineAmount
      ? Math.round(parseFloat(offlineAmount) * 100)
      : remainingPaise;

    if (isNaN(amountToSubmitPaise) || amountToSubmitPaise <= 0) {
      setError('Please enter a valid amount.');
      return;
    }

    if (amountToSubmitPaise > remainingPaise) {
      setError(`Amount cannot exceed remaining balance of ₹${(remainingPaise / 100).toFixed(2)}.`);
      return;
    }

    setSubmittingOffline(true);
    setError(null);
    setSuccessMessage(null);

    try {
      const res = await apiFetch<PaymentRow>(
        `/residents/me/invoices/${selected.id}/offline-payment`,
        {
          method: 'POST',
          token: token(),
          body: JSON.stringify({
            amountPaise: amountToSubmitPaise,
            method: offlineMethod,
            reference: offlineUtr.trim(),
            notes: offlineNotes.trim() || undefined,
          }),
        },
      );

      if (!res.success) {
        setError(res.error?.message ?? 'Failed to submit offline payment');
        return;
      }

      setSuccessMessage(
        'Offline payment submitted successfully! It is marked as PENDING and will be credited once verified by property staff.',
      );
      setOfflineUtr('');
      setOfflineAmount('');
      setOfflineNotes('');
      await loadInvoicePayments(selected.id);
      await loadInvoices();
    } catch {
      setError('Failed to submit offline payment details');
    } finally {
      setSubmittingOffline(false);
    }
  }

  // Simulate Stub Outcome (dev environment)
  async function handleSimulate(outcome: 'SUCCESS' | 'FAILED' | 'EXPIRED') {
    if (!activeOnlinePayment || !selected) return;
    setSimulating(true);
    setError(null);

    try {
      const res = await apiFetch(
        `/residents/me/payments/${activeOnlinePayment.id}/simulate-stub`,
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

      await loadInvoices();
      await loadInvoicePayments(selected.id);
      const updated = items.find((i) => i.id === selected.id);
      if (updated) setSelected(updated);
    } catch {
      setError('Simulation failed');
    } finally {
      setSimulating(false);
    }
  }

  // View Receipt
  async function openReceipt(paymentId: string) {
    setReceiptLoading(true);
    try {
      const res = await apiFetch<ReceiptData>(
        `/residents/me/payments/${paymentId}/receipt`,
        { token: token() },
      );
      if (res.success && res.data) {
        setViewingReceipt(res.data);
      } else {
        setError(res.error?.message ?? 'Receipt not found yet');
      }
    } catch {
      setError('Unable to load receipt');
    } finally {
      setReceiptLoading(false);
    }
  }

  // Filter invoices
  const filteredItems = items.filter((inv) => {
    if (filter === 'PAID') return inv.status === 'PAID';
    if (filter === 'DUE') return inv.status === 'ISSUED' || inv.status === 'PARTIALLY_PAID';
    if (filter === 'OVERDUE') return inv.status === 'OVERDUE';
    return true;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#0F172A]">Invoices & Rent</h1>
          <p className="text-xs sm:text-sm text-[#64748B]">
            View itemized rent, electricity, deposits, and submit payments
          </p>
        </div>
        <button
          onClick={loadInvoices}
          className="inline-flex items-center gap-2 px-3 py-2 rounded-xl border border-[#E2E8F0] hover:bg-slate-50 text-xs font-semibold text-[#0F172A] self-start sm:self-auto transition-colors"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Refresh</span>
        </button>
      </div>

      {/* Filter Tabs */}
      <div className="flex gap-2 border-b border-[#E2E8F0] pb-3 overflow-x-auto">
        {(['ALL', 'DUE', 'PAID', 'OVERDUE'] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => setFilter(tab)}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-colors ${
              filter === tab
                ? 'bg-[#1F4B99] text-white shadow-sm'
                : 'bg-white border border-[#E2E8F0] text-[#64748B] hover:text-[#0F172A]'
            }`}
          >
            {tab === 'ALL'
              ? `All (${items.length})`
              : tab === 'DUE'
              ? `Due (${items.filter((i) => i.status === 'ISSUED' || i.status === 'PARTIALLY_PAID').length})`
              : tab === 'PAID'
              ? `Paid (${items.filter((i) => i.status === 'PAID').length})`
              : `Overdue (${items.filter((i) => i.status === 'OVERDUE').length})`}
          </button>
        ))}
      </div>

      {/* Invoices List */}
      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-20 bg-white rounded-2xl border border-[#E2E8F0] animate-pulse"
            />
          ))}
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#E2E8F0] p-10 text-center shadow-subtle">
          <Receipt className="w-10 h-10 text-slate-300 mx-auto mb-3" />
          <h3 className="text-sm font-bold text-[#0F172A]">No Invoices Found</h3>
          <p className="text-xs text-[#64748B] mt-1">
            {filter === 'ALL'
              ? 'No invoices have been billed for your stay yet.'
              : `No invoices match the filter "${filter}".`}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredItems.map((inv) => {
            const remaining = inv.totalPaise - (inv.paidPaise || 0);
            return (
              <div
                key={inv.id}
                onClick={() => openDetail(inv)}
                className={`p-4 sm:p-5 rounded-2xl border bg-white shadow-subtle hover:border-[#1F4B99]/40 transition-all cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                  selected?.id === inv.id ? 'ring-2 ring-[#1F4B99] border-[#1F4B99]' : 'border-[#E2E8F0]'
                }`}
              >
                <div className="flex items-start gap-3.5">
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 mt-0.5 ${
                      inv.status === 'PAID'
                        ? 'bg-emerald-50 text-emerald-600'
                        : inv.status === 'OVERDUE'
                        ? 'bg-rose-50 text-rose-600'
                        : 'bg-amber-50 text-amber-600'
                    }`}
                  >
                    <Receipt className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-[#0F172A]">
                        Invoice #{inv.number}
                      </span>
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                          inv.status === 'PAID'
                            ? 'bg-emerald-50 text-emerald-700'
                            : inv.status === 'OVERDUE'
                            ? 'bg-rose-50 text-rose-700'
                            : 'bg-amber-50 text-amber-700'
                        }`}
                      >
                        {inv.status}
                      </span>
                    </div>
                    <p className="text-xs text-[#64748B] mt-1">
                      {inv.periodStart && inv.periodEnd
                        ? `Billing Period: ${new Date(inv.periodStart).toLocaleDateString('en-IN', {
                            month: 'short',
                            day: 'numeric',
                          })} - ${new Date(inv.periodEnd).toLocaleDateString('en-IN', {
                            month: 'short',
                            day: 'numeric',
                            year: 'numeric',
                          })}`
                        : 'Rent and amenities invoice'}
                    </p>
                    {inv.dueDate && (
                      <p className="text-[11px] text-[#64748B] mt-0.5">
                        Due Date:{' '}
                        <span className="font-semibold text-[#0F172A]">
                          {new Date(inv.dueDate).toLocaleDateString('en-IN', {
                            day: 'numeric',
                            month: 'short',
                            year: 'numeric',
                          })}
                        </span>
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex sm:flex-col items-center sm:items-end justify-between sm:justify-center border-t sm:border-t-0 pt-2 sm:pt-0 border-slate-100">
                  <p className="text-base font-extrabold text-[#0F172A]">
                    ₹{(inv.totalPaise / 100).toLocaleString('en-IN')}
                  </p>
                  {remaining > 0 ? (
                    <span className="text-xs font-semibold text-amber-700">
                      Balance: ₹{(remaining / 100).toLocaleString('en-IN')}
                    </span>
                  ) : (
                    <span className="text-xs font-semibold text-emerald-700 flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Paid in full
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Invoice Detail & Payment Drawer / Modal */}
      {selected && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl border border-[#E2E8F0] shadow-float max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 sm:p-8 animate-in fade-in zoom-in-95 duration-200">
            {/* Modal Header */}
            <div className="flex items-center justify-between pb-4 border-b border-[#E2E8F0]">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#EEF4FF] text-[#1F4B99] flex items-center justify-center">
                  <Receipt className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-[#0F172A]">
                    Invoice #{selected.number}
                  </h2>
                  <p className="text-xs text-[#64748B]">Itemized charges and payment details</p>
                </div>
              </div>
              <button
                onClick={() => setSelected(null)}
                className="p-1.5 rounded-lg text-[#64748B] hover:text-[#0F172A] hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Error or Success feedback */}
            {error && (
              <div className="mt-4 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                <span>{error}</span>
              </div>
            )}
            {successMessage && (
              <div className="mt-4 p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
                <span>{successMessage}</span>
              </div>
            )}

            {/* Financial Summary */}
            <div className="mt-5 grid grid-cols-2 sm:grid-cols-3 gap-3 bg-slate-50 p-4 rounded-2xl border border-slate-100">
              <div>
                <p className="text-[11px] font-semibold text-[#64748B] uppercase">Total Billed</p>
                <p className="text-base font-bold text-[#0F172A] mt-0.5">
                  ₹{(selected.totalPaise / 100).toLocaleString('en-IN')}
                </p>
              </div>
              <div>
                <p className="text-[11px] font-semibold text-[#64748B] uppercase">Amount Paid</p>
                <p className="text-base font-bold text-emerald-600 mt-0.5">
                  ₹{((selected.paidPaise || 0) / 100).toLocaleString('en-IN')}
                </p>
              </div>
              <div className="col-span-2 sm:col-span-1">
                <p className="text-[11px] font-semibold text-[#64748B] uppercase">Balance Due</p>
                <p className="text-base font-bold text-[#1F4B99] mt-0.5">
                  ₹{((selected.totalPaise - (selected.paidPaise || 0)) / 100).toLocaleString('en-IN')}
                </p>
              </div>
            </div>

            {/* Itemized Line Items */}
            {selected.items && selected.items.length > 0 && (
              <div className="mt-5">
                <h3 className="text-xs font-bold text-[#0F172A] uppercase tracking-wider mb-2">
                  Line Items
                </h3>
                <div className="border border-[#E2E8F0] rounded-xl overflow-hidden divide-y divide-[#E2E8F0]">
                  {selected.items.map((item, idx) => (
                    <div key={idx} className="p-3 flex items-center justify-between text-xs">
                      <div>
                        <p className="font-semibold text-[#0F172A]">{item.description}</p>
                        {item.kind && (
                          <span className="text-[10px] text-[#64748B] uppercase">{item.kind}</span>
                        )}
                      </div>
                      <p className="font-bold text-[#0F172A]">
                        ₹{(item.amountPaise / 100).toLocaleString('en-IN')}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Payment Section (if balance remains) */}
            {selected.totalPaise - (selected.paidPaise || 0) > 0 && (
              <div className="mt-6 pt-5 border-t border-[#E2E8F0]">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-sm font-bold text-[#0F172A]">Pay Invoice</h3>
                  <div className="flex bg-slate-100 p-0.5 rounded-xl text-xs font-semibold">
                    <button
                      onClick={() => setPaymentMode('ONLINE')}
                      className={`px-3 py-1 rounded-lg transition-colors ${
                        paymentMode === 'ONLINE'
                          ? 'bg-white text-[#1F4B99] shadow-sm'
                          : 'text-[#64748B]'
                      }`}
                    >
                      Online Gateway
                    </button>
                    <button
                      onClick={() => setPaymentMode('OFFLINE')}
                      className={`px-3 py-1 rounded-lg transition-colors ${
                        paymentMode === 'OFFLINE'
                          ? 'bg-white text-[#1F4B99] shadow-sm'
                          : 'text-[#64748B]'
                      }`}
                    >
                      Bank Transfer / UTR
                    </button>
                  </div>
                </div>

                {paymentMode === 'ONLINE' ? (
                  <div className="space-y-4 bg-slate-50 p-4 rounded-2xl border border-slate-100">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-[#64748B]">Amount to Pay:</span>
                      <strong className="text-sm text-[#0F172A]">
                        ₹
                        {(
                          (selected.totalPaise - (selected.paidPaise || 0)) /
                          100
                        ).toLocaleString('en-IN')}
                      </strong>
                    </div>

                    {!activeOnlinePayment ? (
                      <button
                        onClick={() =>
                          handleInitiateOnline(selected.totalPaise - (selected.paidPaise || 0))
                        }
                        disabled={initiating}
                        className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-[#1F4B99] hover:bg-[#163875] text-white text-xs sm:text-sm font-bold shadow-sm transition-colors disabled:opacity-50"
                      >
                        <CreditCard className="w-4 h-4" />
                        <span>{initiating ? 'Opening Gateway...' : 'Pay Online Now'}</span>
                      </button>
                    ) : (
                      <div className="p-4 rounded-xl bg-white border border-[#E2E8F0] space-y-3">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-semibold text-[#0F172A]">Payment Session Active</span>
                          <span className="px-2 py-0.5 rounded bg-blue-50 text-[#1F4B99] text-[10px] font-bold">
                            {activeOnlinePayment.status}
                          </span>
                        </div>
                        <p className="text-[11px] text-[#64748B]">
                          Test stub active: You can simulate the gateway outcome below.
                        </p>
                        <div className="grid grid-cols-2 gap-2">
                          <button
                            onClick={() => handleSimulate('SUCCESS')}
                            disabled={simulating}
                            className="py-2 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition-colors disabled:opacity-50"
                          >
                            Simulate Success
                          </button>
                          <button
                            onClick={() => handleSimulate('FAILED')}
                            disabled={simulating}
                            className="py-2 px-3 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold transition-colors disabled:opacity-50"
                          >
                            Simulate Failure
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  /* Offline Payment Form */
                  <div className="space-y-4 bg-slate-50 p-4 rounded-2xl border border-slate-100">
                    <p className="text-xs text-[#64748B] leading-relaxed">
                      Submit details after making a UPI or Bank Transfer. An admin will verify the
                      UTR before marking it paid.
                    </p>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-bold text-[#0F172A] uppercase mb-1">
                          Payment Method
                        </label>
                        <select
                          value={offlineMethod}
                          onChange={(e: any) => setOfflineMethod(e.target.value)}
                          className="w-full p-2.5 rounded-xl border border-[#E2E8F0] text-xs bg-white text-[#0F172A]"
                        >
                          <option value="UPI">UPI Transfer (Google Pay / PhonePe / Paytm)</option>
                          <option value="BANK_TRANSFER">Direct Bank NEFT / IMPS</option>
                          <option value="CASH">Cash deposited at PG Desk</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold text-[#0F172A] uppercase mb-1">
                          UTR / Reference Number *
                        </label>
                        <input
                          type="text"
                          placeholder="e.g. 428719283741"
                          value={offlineUtr}
                          onChange={(e) => setOfflineUtr(e.target.value)}
                          className="w-full p-2.5 rounded-xl border border-[#E2E8F0] text-xs bg-white text-[#0F172A]"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-bold text-[#0F172A] uppercase mb-1">
                          Amount Paid (₹)
                        </label>
                        <input
                          type="number"
                          placeholder={`Default: ₹${(
                            (selected.totalPaise - (selected.paidPaise || 0)) /
                            100
                          ).toFixed(2)}`}
                          value={offlineAmount}
                          onChange={(e) => setOfflineAmount(e.target.value)}
                          className="w-full p-2.5 rounded-xl border border-[#E2E8F0] text-xs bg-white text-[#0F172A]"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold text-[#0F172A] uppercase mb-1">
                          Notes / Remarks (Optional)
                        </label>
                        <input
                          type="text"
                          placeholder="e.g. Paid from HDFC account"
                          value={offlineNotes}
                          onChange={(e) => setOfflineNotes(e.target.value)}
                          className="w-full p-2.5 rounded-xl border border-[#E2E8F0] text-xs bg-white text-[#0F172A]"
                        />
                      </div>
                    </div>

                    <button
                      onClick={handleSubmitOffline}
                      disabled={submittingOffline}
                      className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-[#1F4B99] hover:bg-[#163875] text-white text-xs sm:text-sm font-bold shadow-sm transition-colors disabled:opacity-50"
                    >
                      <Send className="w-4 h-4" />
                      <span>{submittingOffline ? 'Submitting Details...' : 'Submit UTR for Verification'}</span>
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Payment History for this Invoice */}
            <div className="mt-6 pt-5 border-t border-[#E2E8F0]">
              <h3 className="text-xs font-bold text-[#0F172A] uppercase tracking-wider mb-3">
                Payment Transactions & Receipts
              </h3>
              {loadingPayments ? (
                <div className="h-16 bg-slate-50 rounded-xl animate-pulse" />
              ) : payments.length === 0 ? (
                <p className="text-xs text-[#64748B]">No transactions recorded for this invoice.</p>
              ) : (
                <div className="space-y-2">
                  {payments.map((p) => (
                    <div
                      key={p.id}
                      className="p-3 rounded-xl border border-[#E2E8F0] bg-white flex items-center justify-between text-xs"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-[#0F172A]">
                            ₹{(p.amountPaise / 100).toLocaleString('en-IN')}
                          </span>
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                              p.status === 'SUCCESS'
                                ? 'bg-emerald-50 text-emerald-700'
                                : p.status === 'PENDING'
                                ? 'bg-amber-50 text-amber-700'
                                : 'bg-slate-100 text-[#64748B]'
                            }`}
                          >
                            {p.status}
                          </span>
                        </div>
                        <p className="text-[11px] text-[#64748B] mt-0.5">
                          Method: {p.method || 'ONLINE'} {p.reference ? `• Ref: ${p.reference}` : ''}
                        </p>
                      </div>

                      {p.status === 'SUCCESS' && (
                        <button
                          onClick={() => openReceipt(p.id)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E2E8F0] text-[11px] font-semibold text-[#1F4B99] hover:bg-[#EEF4FF] transition-colors"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>Receipt</span>
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Official Receipt Modal */}
      {viewingReceipt && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl border border-[#E2E8F0] shadow-float max-w-lg w-full p-6 sm:p-8 animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between pb-4 border-b border-[#E2E8F0]">
              <div className="flex items-center gap-2">
                <Receipt className="w-5 h-5 text-[#1F4B99]" />
                <h3 className="text-base font-bold text-[#0F172A]">Official Rent Receipt</h3>
              </div>
              <button
                onClick={() => setViewingReceipt(null)}
                className="p-1 rounded-lg text-[#64748B] hover:text-[#0F172A]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="mt-5 space-y-4 text-xs">
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 flex items-center justify-between">
                <div>
                  <p className="text-[11px] text-[#64748B] uppercase font-semibold">Receipt Number</p>
                  <p className="text-sm font-bold text-[#0F172A] mt-0.5">{viewingReceipt.number}</p>
                </div>
                <div className="text-right">
                  <p className="text-[11px] text-[#64748B] uppercase font-semibold">Amount Paid</p>
                  <p className="text-base font-extrabold text-emerald-600 mt-0.5">
                    ₹{(viewingReceipt.amountPaise / 100).toLocaleString('en-IN')}
                  </p>
                </div>
              </div>

              <div className="space-y-2 border-t border-b border-[#E2E8F0] py-3">
                <div className="flex justify-between">
                  <span className="text-[#64748B]">Resident Name:</span>
                  <span className="font-semibold text-[#0F172A]">
                    {viewingReceipt.residentName || 'Resident'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#64748B]">Property Name:</span>
                  <span className="font-semibold text-[#0F172A]">
                    {viewingReceipt.propertyName || 'ApnaSpace Residence'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#64748B]">Invoice Number:</span>
                  <span className="font-semibold text-[#0F172A]">
                    {viewingReceipt.invoiceNumber || 'N/A'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#64748B]">Payment Date:</span>
                  <span className="font-semibold text-[#0F172A]">
                    {new Date(viewingReceipt.paymentDate).toLocaleDateString('en-IN', {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric',
                    })}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#64748B]">Payment Mode:</span>
                  <span className="font-semibold text-[#0F172A]">
                    {viewingReceipt.method || 'ONLINE'}
                  </span>
                </div>
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-3">
              <button
                onClick={() => window.print()}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#1F4B99] hover:bg-[#163875] text-white text-xs font-bold transition-colors"
              >
                <Download className="w-4 h-4" />
                <span>Print / Download PDF</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
