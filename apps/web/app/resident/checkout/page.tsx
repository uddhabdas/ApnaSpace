'use client';

import React, { useEffect, useState, useCallback, useMemo } from 'react';
import Link from 'next/link';
import {
  DoorOpen,
  Calendar,
  CreditCard,
  CheckCircle2,
  AlertCircle,
  Clock,
  ShieldCheck,
  FileText,
  ChevronRight,
  Info,
  RefreshCw,
  Send,
  Building2,
  Bed,
  ArrowRight,
  HelpCircle,
  Receipt,
  BadgeAlert,
  Wallet,
} from 'lucide-react';
import { apiFetch } from '@/lib/api';

type CheckoutRequestData = {
  id: string;
  status: 'REQUESTED' | 'APPROVED' | 'REJECTED' | 'CHANGES_REQUESTED' | 'SETTLED' | 'COMPLETED';
  expectedCheckoutDate: string;
  requestedDate: string;
  reason?: string | null;
  comment?: string | null;
  notes?: string | null;
  rejectReason?: string | null;
  approvedAt?: string | null;
  completedAt?: string | null;
  stay?: {
    id: string;
    property?: { name: string; address?: string } | null;
    bed?: {
      label: string;
      room?: {
        number: string;
        roomKind?: string;
        floor?: { name: string } | null;
      } | null;
    } | null;
  } | null;
};

type SettlementData = {
  totalRentDuePaise: number;
  totalOtherChargesPaise: number;
  totalInvoicePaise: number;
  totalPaymentsPaise: number;
  depositAmountPaise: number;
  depositHeldPaise: number;
  depositRefundablePaise: number;
  depositRefundedPaise: number;
  outstandingAmountPaise: number;
  refundDueAmountPaise: number;
  netPayableByResidentPaise: number;
  netRefundableToResidentPaise: number;
  notes?: string | null;
  createdAt?: string | null;
};

type SettlementApiResponse = {
  settlement: SettlementData | null;
  preview: SettlementData | null;
  settled: boolean;
};

type StayInfo = {
  id: string;
  status: string;
  checkInDate: string | null;
  expectedCheckout: string | null;
  rentPaise: number;
  depositPaise: number;
  property?: { name: string; address: string } | null;
  bed?: {
    label: string;
    room?: {
      number: string;
      roomKind?: string;
      floor?: { name: string } | null;
    } | null;
  } | null;
};

export default function ResidentCheckoutPage() {
  const [request, setRequest] = useState<CheckoutRequestData | null>(null);
  const [settlementResponse, setSettlementResponse] = useState<SettlementApiResponse | null>(null);
  const [stay, setStay] = useState<StayInfo | null>(null);

  // Form state
  const [expectedDate, setExpectedDate] = useState('');
  const [reason, setReason] = useState('Job relocation');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const token = () =>
    typeof window !== 'undefined'
      ? localStorage.getItem('apnaspace_access_token') ?? undefined
      : undefined;

  const loadCheckout = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const authToken = token();
      const [resReq, resSet, resStay] = await Promise.all([
        apiFetch<CheckoutRequestData>('/residents/me/checkout-request', { token: authToken }),
        apiFetch<SettlementApiResponse>('/residents/me/stay/settlement', { token: authToken }),
        apiFetch<StayInfo>('/residents/me/stay', { token: authToken }),
      ]);

      if (resReq.success && resReq.data) {
        setRequest(resReq.data);
      } else {
        setRequest(null);
      }

      if (resSet.success && resSet.data) {
        setSettlementResponse(resSet.data);
      } else {
        setSettlementResponse(null);
      }

      if (resStay.success && resStay.data) {
        setStay(resStay.data);
      }
    } catch {
      setError('Unable to load move-out and settlement details');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCheckout();
  }, [loadCheckout]);

  const handleSubmitNotice = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!expectedDate) {
      setError('Please select an expected move-out date.');
      return;
    }

    setSubmitting(true);
    setError(null);
    setSuccessMessage(null);

    try {
      const res = await apiFetch<CheckoutRequestData>('/residents/me/checkout-request', {
        method: 'POST',
        token: token(),
        body: JSON.stringify({
          expectedCheckoutDate: new Date(expectedDate).toISOString(),
          reason: reason || undefined,
          notes: notes.trim() || undefined,
        }),
      });

      if (res.success && res.data) {
        setRequest(res.data);
        setSuccessMessage('Move-out notice submitted successfully! Property management will review.');
        await loadCheckout();
      } else {
        setError(res.error?.message || 'Failed to submit move-out notice');
      }
    } catch {
      setError('Network error submitting request');
    } finally {
      setSubmitting(false);
    }
  };

  // Active settlement figures (either official finalized record or live ledger calculation)
  const isFinalSettled = Boolean(settlementResponse?.settled && settlementResponse?.settlement);
  const activeSettlement: SettlementData | null =
    settlementResponse?.settlement ?? settlementResponse?.preview ?? null;

  // Determine current step index (0 to 3)
  const currentStep = useMemo(() => {
    if (isFinalSettled || request?.status === 'COMPLETED' || request?.status === 'SETTLED') return 3;
    if (request?.status === 'APPROVED') return 2;
    if (request?.status === 'REQUESTED') return 1;
    return 0;
  }, [isFinalSettled, request?.status]);

  const formatRupees = (paise?: number | null) => {
    if (paise === undefined || paise === null || isNaN(paise)) return '₹0';
    return `₹${(Math.abs(paise) / 100).toLocaleString('en-IN', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`;
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 font-sans">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-xl sm:text-2xl font-bold text-[#0F172A]">
              Move-Out &amp; Deposit Settlement
            </h1>
            {request && (
              <span
                className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${
                  request.status === 'APPROVED'
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    : request.status === 'REJECTED'
                    ? 'bg-rose-50 text-rose-700 border-rose-200'
                    : request.status === 'COMPLETED' || request.status === 'SETTLED'
                    ? 'bg-purple-50 text-purple-700 border-purple-200'
                    : 'bg-amber-50 text-amber-700 border-amber-200'
                }`}
              >
                {request.status === 'REQUESTED' ? 'Under Review' : request.status}
              </span>
            )}
          </div>
          <p className="text-xs sm:text-sm text-[#64748B] mt-0.5">
            Submit departure notice, review room inspection status, and track your security deposit refund
          </p>
        </div>
        <button
          onClick={loadCheckout}
          disabled={loading}
          className="inline-flex items-center gap-2 px-3 py-2 rounded-xl border border-[#E2E8F0] hover:bg-slate-50 text-xs font-semibold text-[#0F172A] self-start sm:self-auto transition-colors disabled:opacity-50"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-[#1F4B99]' : ''}`} />
          <span>Refresh</span>
        </button>
      </div>

      {error && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2.5 shadow-xs">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}
      {successMessage && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs flex items-center gap-2.5 shadow-xs">
          <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
          <span>{successMessage}</span>
        </div>
      )}

      {/* 4-Step Interactive Stepper */}
      <div className="bg-white rounded-3xl border border-[#E2E8F0] p-5 sm:p-6 shadow-subtle">
        <div className="grid grid-cols-4 gap-2 text-center text-xs">
          <div className="space-y-1.5">
            <div
              className={`w-8 h-8 rounded-full flex items-center justify-center mx-auto font-bold text-xs transition-colors ${
                currentStep >= 0
                  ? 'bg-[#1F4B99] text-white shadow-xs'
                  : 'bg-slate-100 text-[#64748B]'
              }`}
            >
              1
            </div>
            <p className="font-bold text-[#0F172A] hidden sm:block">Notice Policy</p>
            <p className="text-[10px] text-[#64748B] hidden sm:block">30-day notice</p>
          </div>

          <div className="space-y-1.5">
            <div
              className={`w-8 h-8 rounded-full flex items-center justify-center mx-auto font-bold text-xs transition-colors ${
                currentStep >= 1
                  ? 'bg-[#1F4B99] text-white shadow-xs'
                  : 'bg-slate-100 text-[#64748B]'
              }`}
            >
              2
            </div>
            <p className="font-bold text-[#0F172A] hidden sm:block">Notice Submitted</p>
            <p className="text-[10px] text-[#64748B] hidden sm:block">
              {request ? 'Requested' : 'Pending'}
            </p>
          </div>

          <div className="space-y-1.5">
            <div
              className={`w-8 h-8 rounded-full flex items-center justify-center mx-auto font-bold text-xs transition-colors ${
                currentStep >= 2
                  ? 'bg-[#1F4B99] text-white shadow-xs'
                  : 'bg-slate-100 text-[#64748B]'
              }`}
            >
              3
            </div>
            <p className="font-bold text-[#0F172A] hidden sm:block">Room Inspection</p>
            <p className="text-[10px] text-[#64748B] hidden sm:block">
              {request?.status === 'APPROVED' ? 'Approved' : 'Manager check'}
            </p>
          </div>

          <div className="space-y-1.5">
            <div
              className={`w-8 h-8 rounded-full flex items-center justify-center mx-auto font-bold text-xs transition-colors ${
                currentStep >= 3
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'bg-slate-100 text-[#64748B]'
              }`}
            >
              4
            </div>
            <p className="font-bold text-[#0F172A] hidden sm:block">Final Settlement</p>
            <p className="text-[10px] text-[#64748B] hidden sm:block">
              {isFinalSettled ? 'Settled' : 'Deposit refund'}
            </p>
          </div>
        </div>
      </div>

      {/* Stay & Room Context Pill */}
      {stay && (
        <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-white border border-slate-200 flex items-center justify-center text-[#1F4B99] shrink-0">
              <Building2 className="w-4 h-4" />
            </div>
            <div>
              <p className="font-bold text-[#0F172A]">
                {stay.property?.name ?? 'Assigned Accommodation'}
              </p>
              <p className="text-[11px] text-[#64748B]">
                Room {stay.bed?.room?.number ?? '—'} • Bed {stay.bed?.label ?? '—'}
                {stay.bed?.room?.roomKind ? ` (${stay.bed.room.roomKind})` : ''}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-4 text-[11px] border-t sm:border-t-0 pt-2 sm:pt-0 border-slate-200">
            <div>
              <span className="text-slate-500">Monthly Rent: </span>
              <span className="font-bold text-[#0F172A]">{formatRupees(stay.rentPaise)}</span>
            </div>
            <div>
              <span className="text-slate-500">Security Deposit: </span>
              <span className="font-bold text-[#0F172A]">{formatRupees(stay.depositPaise)}</span>
            </div>
          </div>
        </div>
      )}

      {/* Active Departure Notice Card */}
      {request && (
        <div className="bg-white rounded-3xl border border-[#E2E8F0] p-6 sm:p-8 shadow-subtle space-y-4">
          <div className="flex items-center justify-between pb-4 border-b border-[#E2E8F0]">
            <div className="flex items-center gap-3">
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                  request.status === 'APPROVED'
                    ? 'bg-emerald-50 text-emerald-600'
                    : request.status === 'REJECTED'
                    ? 'bg-rose-50 text-rose-600'
                    : request.status === 'COMPLETED'
                    ? 'bg-purple-50 text-purple-600'
                    : 'bg-amber-50 text-amber-600'
                }`}
              >
                <Clock className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-[#0F172A]">Active Move-Out Request</h2>
                <p className="text-xs text-[#64748B]">Reference: #{request.id.slice(0, 8)}</p>
              </div>
            </div>
            <span
              className={`text-xs font-bold px-3 py-1 rounded-full border ${
                request.status === 'APPROVED'
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  : request.status === 'REJECTED'
                  ? 'bg-rose-50 text-rose-700 border-rose-200'
                  : request.status === 'COMPLETED'
                  ? 'bg-purple-50 text-purple-700 border-purple-200'
                  : 'bg-amber-50 text-amber-700 border-amber-200'
              }`}
            >
              {request.status === 'REQUESTED' ? 'PENDING APPROVAL' : request.status}
            </span>
          </div>

          {/* Status Advisory Banner */}
          {request.status === 'REQUESTED' && (
            <div className="p-3.5 rounded-2xl bg-amber-50/70 border border-amber-200 text-xs text-amber-900 flex items-start gap-2.5">
              <Info className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold">Notice Submitted — Awaiting Review</p>
                <p className="text-[11px] text-amber-800 mt-0.5">
                  Your property manager has received your notice. They will conduct a room condition inspection before clearing final checkout.
                </p>
              </div>
            </div>
          )}

          {request.status === 'APPROVED' && (
            <div className="p-3.5 rounded-2xl bg-emerald-50/70 border border-emerald-200 text-xs text-emerald-900 flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold">Departure Approved by Property Management</p>
                <p className="text-[11px] text-emerald-800 mt-0.5">
                  Your move-out request has been approved. On your scheduled checkout day, please hand over your keys to management for final room clearance.
                </p>
              </div>
            </div>
          )}

          {request.status === 'REJECTED' && (
            <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-xs text-rose-900 space-y-1">
              <p className="font-bold flex items-center gap-1.5 text-rose-700">
                <AlertCircle className="w-4 h-4" />
                <span>Notice Declined by Property Manager</span>
              </p>
              <p className="text-[11px] text-rose-800">
                <strong>Feedback:</strong> {request.rejectReason || 'Please speak with your PG manager regarding notice policy requirements.'}
              </p>
            </div>
          )}

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 bg-slate-50 p-4 rounded-2xl border border-slate-100 text-xs">
            <div>
              <p className="text-[11px] font-semibold text-[#64748B] uppercase tracking-wider">Notice Date</p>
              <p className="font-bold text-[#0F172A] mt-0.5">
                {request.requestedDate ? new Date(request.requestedDate).toLocaleDateString('en-IN') : '—'}
              </p>
            </div>
            <div>
              <p className="text-[11px] font-semibold text-[#64748B] uppercase tracking-wider">Target Move-Out Date</p>
              <p className="font-bold text-[#0F172A] mt-0.5">
                {request.expectedCheckoutDate
                  ? new Date(request.expectedCheckoutDate).toLocaleDateString('en-IN', {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric',
                    })
                  : '—'}
              </p>
            </div>
            <div className="col-span-2 sm:col-span-1">
              <p className="text-[11px] font-semibold text-[#64748B] uppercase tracking-wider">Reason for Leaving</p>
              <p className="font-bold text-[#0F172A] mt-0.5">{request.reason || 'General relocation'}</p>
            </div>
          </div>

          {(request.comment || request.notes) && (
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700">
              <strong className="font-bold text-[#0F172A]">Remarks / Refund Details:</strong>{' '}
              <span>{request.comment || request.notes}</span>
            </div>
          )}
        </div>
      )}

      {/* Authoritative / Live Settlement Breakdown Card */}
      {activeSettlement && (
        <div className="bg-white rounded-3xl border border-[#E2E8F0] p-6 sm:p-8 shadow-subtle space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#E2E8F0]">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                <CreditCard className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-[#0F172A]">
                  {isFinalSettled ? 'Official Final Settlement Statement' : 'Deposit Settlement Preview'}
                </h2>
                <p className="text-xs text-[#64748B]">
                  {isFinalSettled
                    ? 'Finalized accounting record processed by property management'
                    : 'Live ledger calculation based on your security deposit, invoices, and payment history'}
                </p>
              </div>
            </div>
            <span
              className={`text-[11px] font-bold px-3 py-1 rounded-full self-start sm:self-auto border ${
                isFinalSettled
                  ? 'bg-purple-50 text-purple-700 border-purple-200'
                  : 'bg-blue-50 text-[#1F4B99] border-blue-200'
              }`}
            >
              {isFinalSettled ? 'Finalized Voucher' : 'Live Ledger Preview'}
            </span>
          </div>

          {/* Three Headline Metrics */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200">
              <p className="text-[11px] font-bold text-[#64748B] uppercase tracking-wider">
                Security Deposit Held
              </p>
              <p className="text-xl sm:text-2xl font-extrabold text-[#0F172A] mt-1">
                {formatRupees(activeSettlement.depositAmountPaise)}
              </p>
              <p className="text-[10px] text-slate-500 mt-1">Total deposit collected</p>
            </div>

            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200">
              <p className="text-[11px] font-bold text-[#64748B] uppercase tracking-wider">
                Unpaid Dues / Deductions
              </p>
              <p
                className={`text-xl sm:text-2xl font-extrabold mt-1 ${
                  activeSettlement.outstandingAmountPaise > 0 ? 'text-rose-600' : 'text-[#0F172A]'
                }`}
              >
                {activeSettlement.outstandingAmountPaise > 0 ? '-' : ''}
                {formatRupees(activeSettlement.outstandingAmountPaise)}
              </p>
              <p className="text-[10px] text-slate-500 mt-1">Pending rent or charges</p>
            </div>

            <div className="p-4 rounded-2xl bg-emerald-50/70 border border-emerald-200">
              <p className="text-[11px] font-bold text-emerald-800 uppercase tracking-wider">
                Net Refund Amount
              </p>
              <p className="text-xl sm:text-2xl font-extrabold text-emerald-700 mt-1">
                {formatRupees(activeSettlement.netRefundableToResidentPaise)}
              </p>
              <p className="text-[10px] text-emerald-700 font-medium mt-1">
                Payable to your bank / UPI
              </p>
            </div>
          </div>

          {/* Detailed Financial Ledger Breakdown */}
          <div className="rounded-2xl border border-slate-200 bg-slate-50/60 p-4 text-xs space-y-2.5">
            <h3 className="font-bold text-[#0F172A] text-xs uppercase tracking-wider">
              Settlement Accounting Ledger
            </h3>
            <div className="space-y-1.5 text-slate-600">
              <div className="flex justify-between py-1 border-b border-slate-200/60">
                <span>Total Invoiced Rent &amp; Charges:</span>
                <span className="font-semibold text-slate-900">{formatRupees(activeSettlement.totalInvoicePaise)}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-200/60">
                <span>Total Payments Received from Resident:</span>
                <span className="font-semibold text-emerald-700">{formatRupees(activeSettlement.totalPaymentsPaise)}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-200/60">
                <span>Net Outstanding Stay Balance:</span>
                <span className={`font-semibold ${activeSettlement.outstandingAmountPaise > 0 ? 'text-rose-600' : 'text-slate-900'}`}>
                  {formatRupees(activeSettlement.outstandingAmountPaise)}
                </span>
              </div>
              {activeSettlement.refundDueAmountPaise > 0 && (
                <div className="flex justify-between py-1 border-b border-slate-200/60">
                  <span>Advance / Overpayment Credit:</span>
                  <span className="font-semibold text-emerald-700">+{formatRupees(activeSettlement.refundDueAmountPaise)}</span>
                </div>
              )}
              <div className="flex justify-between py-1.5 font-bold text-sm text-[#0F172A]">
                <span>Net Refund Payable to Resident:</span>
                <span className="text-emerald-700 font-extrabold">
                  {formatRupees(activeSettlement.netRefundableToResidentPaise)}
                </span>
              </div>
            </div>

            {activeSettlement.notes && (
              <div className="pt-2 text-[11px] text-slate-500 border-t border-slate-200">
                <strong>Settlement Notes:</strong> {activeSettlement.notes}
              </div>
            )}
          </div>
        </div>
      )}

      {/* New Departure Notice Form (if no active request or if previous was rejected) */}
      {(!request || request.status === 'REJECTED') && (
        <div className="bg-white rounded-3xl border border-[#E2E8F0] p-6 sm:p-8 shadow-subtle">
          <div className="flex items-center gap-3 pb-5 border-b border-[#E2E8F0]">
            <div className="w-10 h-10 rounded-xl bg-[#EEF4FF] text-[#1F4B99] flex items-center justify-center">
              <DoorOpen className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[#0F172A]">Submit Move-Out Notice</h2>
              <p className="text-xs text-[#64748B]">
                Initiate formal departure notice, room inspection, and deposit clearance
              </p>
            </div>
          </div>

          {/* Notice Policy Alert */}
          <div className="mt-5 p-4 rounded-2xl bg-amber-50/60 border border-amber-200/80 text-xs text-amber-900 flex items-start gap-3">
            <Info className="w-4 h-4 flex-shrink-0 text-amber-700 mt-0.5" />
            <div className="space-y-1">
              <p className="font-bold">Standard Notice Policy</p>
              <p className="text-amber-800 leading-relaxed">
                Most PG properties require a 30-day notice period before departure. Please submit your intended departure date so the property manager can schedule room inspection and prepare your deposit refund.
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmitNotice} className="mt-6 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-[#0F172A] uppercase tracking-wider mb-1.5">
                  Proposed Move-Out Date *
                </label>
                <input
                  type="date"
                  value={expectedDate}
                  min={new Date().toISOString().split('T')[0]}
                  onChange={(e) => setExpectedDate(e.target.value)}
                  className="w-full p-3 rounded-xl border border-[#E2E8F0] text-sm bg-white text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#1F4B99]/20 focus:border-[#1F4B99]"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#0F172A] uppercase tracking-wider mb-1.5">
                  Primary Reason for Leaving
                </label>
                <select
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  className="w-full p-3 rounded-xl border border-[#E2E8F0] text-sm bg-white text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#1F4B99]/20 focus:border-[#1F4B99]"
                >
                  <option value="Job relocation">Job relocation / New office</option>
                  <option value="Moving to independent flat">Moving to independent flat</option>
                  <option value="College semester ended">College semester ended</option>
                  <option value="Family / Personal reasons">Family / Personal reasons</option>
                  <option value="Cost / Financial reasons">Cost / Financial reasons</option>
                  <option value="Other">Other</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#0F172A] uppercase tracking-wider mb-1.5">
                Remarks &amp; Refund Account Details (UPI ID / Bank IFSC)
              </label>
              <textarea
                rows={3}
                placeholder="e.g. Please refund my security deposit to UPI: resident@okhdfc or Bank Account: 1234567890 (HDFC0001234)..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full p-3 rounded-xl border border-[#E2E8F0] text-sm bg-white text-[#0F172A] resize-none focus:outline-none focus:ring-2 focus:ring-[#1F4B99]/20 focus:border-[#1F4B99]"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-[#1F4B99] hover:bg-[#163875] text-white text-sm font-bold shadow-sm transition-colors disabled:opacity-50"
            >
              <Send className="w-4 h-4" />
              <span>{submitting ? 'Submitting Move-Out Notice...' : 'Submit Departure Request'}</span>
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
