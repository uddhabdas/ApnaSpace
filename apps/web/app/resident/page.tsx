'use client';

import React, { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { isDemoLoginEnabled } from '@/lib/demo';
import {
  Bed,
  Receipt,
  Wrench,
  ShieldCheck,
  Bell,
  ArrowRight,
  CreditCard,
  Building2,
  Calendar,
  AlertCircle,
  CheckCircle2,
  Clock,
  Phone,
  FileText,
  DoorOpen,
  ChevronRight,
  RefreshCw,
  Sparkles,
  ExternalLink,
} from 'lucide-react';
import { apiFetch } from '@/lib/api';

type ResidentData = {
  id: string;
  lifecycleStatus: string;
  expectedCheckIn: string | null;
  profile?: {
    fullName: string | null;
    gender: string | null;
  } | null;
  onboarding?: {
    profileComplete: boolean;
    emergencyContactComplete: boolean;
    kycPending: boolean;
    kycVerified: boolean;
    bedAllocated: boolean;
    waitingForBed: boolean;
    kyc: string;
  };
  stays?: Array<any>;
};

type StayData = {
  id: string;
  status: string;
  checkInDate: string | null;
  expectedCheckOutDate?: string | null;
  expectedCheckout?: string | null;
  monthlyRentPaise?: number;
  rentPaise?: number;
  securityDepositPaise?: number;
  depositPaise?: number;
  property?: {
    id: string;
    name: string;
    address: string;
    city: string;
    contactMobile?: string | null;
    contactEmail?: string | null;
  };
  bed?: {
    id: string;
    label: string;
    room?: {
      id: string;
      number: string;
      floor?: { number: number };
    };
  };
  invoices?: Array<any>;
  checkoutRequests?: Array<any>;
};

type InvoiceItem = {
  id: string;
  number: string;
  status: string;
  totalPaise: number;
  paidPaise: number;
  dueDate: string | null;
  periodStart: string | null;
  periodEnd: string | null;
};

type ComplaintItem = {
  id: string;
  category: string;
  title: string;
  status: string;
  createdAt: string;
};

type NoticeItem = {
  id: string;
  title: string;
  body: string;
  category: string;
  createdAt: string;
};

export default function ResidentDashboardPage() {
  const [resident, setResident] = useState<ResidentData | null>(null);
  const [stay, setStay] = useState<StayData | null>(null);
  const [invoices, setInvoices] = useState<InvoiceItem[]>([]);
  const [complaints, setComplaints] = useState<ComplaintItem[]>([]);
  const [notices, setNotices] = useState<NoticeItem[]>([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [demoSigningIn, setDemoSigningIn] = useState(false);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);

    const token =
      typeof window !== 'undefined'
        ? localStorage.getItem('apnaspace_access_token') || undefined
        : undefined;

    if (!token) {
      setResident(null);
      setStay(null);
      setLoading(false);
      return;
    }

    try {
      const [resMe, resStay, resInv, resComp, resNotices] = await Promise.all([
        apiFetch<ResidentData>('/residents/me', { token, redirectOn401: false }),
        apiFetch<StayData>('/residents/me/stay', { token, redirectOn401: false }),
        apiFetch<InvoiceItem[]>('/residents/me/invoices', { token, redirectOn401: false }),
        apiFetch<ComplaintItem[]>('/residents/me/complaints', { token, redirectOn401: false }),
        apiFetch<NoticeItem[]>('/residents/me/notices', { token, redirectOn401: false }),
      ]);

      if (resMe.success && resMe.data) {
        setResident(resMe.data);
      } else if (resMe.error) {
        // Only clear credentials if backend explicitly rejects authentication
        if (resMe.error.code === 'UNAUTHORIZED' && typeof window !== 'undefined') {
          localStorage.removeItem('apnaspace_access_token');
          localStorage.removeItem('apnaspace_user');
          localStorage.removeItem('apnaspace_roles');
        }
        setResident(null);
        setError(resMe.error.message);
      }

      if (resStay.success && resStay.data) {
        setStay(resStay.data);
      }

      if (resInv.success && Array.isArray(resInv.data)) {
        setInvoices(resInv.data);
      }

      if (resComp.success && Array.isArray(resComp.data)) {
        setComplaints(resComp.data);
      }

      if (resNotices.success && Array.isArray(resNotices.data)) {
        setNotices(resNotices.data);
      }
    } catch (e: any) {
      setError(e.message || 'Failed to load resident dashboard');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();

    const handleAuthChange = () => {
      fetchData();
    };

    window.addEventListener('storage', handleAuthChange);
    window.addEventListener('apnaspace_auth_change', handleAuthChange);

    return () => {
      window.removeEventListener('storage', handleAuthChange);
      window.removeEventListener('apnaspace_auth_change', handleAuthChange);
    };
  }, [fetchData]);

  const handleDemoSignIn = async () => {
    setDemoSigningIn(true);
    setError(null);
    try {
      // 1. Issue OTP for demo resident mobile
      await apiFetch('/auth/resident/send-otp', {
        method: 'POST',
        body: JSON.stringify({ mobile: '+910000000012' }),
        redirectOn401: false,
      });

      // 2. Verify with dev bypass code 123456
      const res = await apiFetch<{
        accessToken: string;
        user: any;
        role: string;
        roles: string[];
      }>('/auth/resident/verify-otp', {
        method: 'POST',
        body: JSON.stringify({ mobile: '+910000000012', code: '123456' }),
        redirectOn401: false,
      });

      if (res.success && res.data?.accessToken) {
        const residentUser = {
          ...res.data.user,
          role: 'RESIDENT',
        };
        localStorage.setItem('apnaspace_access_token', res.data.accessToken);
        localStorage.setItem('apnaspace_user', JSON.stringify(residentUser));
        localStorage.setItem('apnaspace_roles', JSON.stringify(['RESIDENT']));
        try {
          document.cookie = `apnaspace_access_token=${res.data.accessToken}; path=/; max-age=604800; SameSite=Lax`;
        } catch {}
        window.dispatchEvent(new Event('apnaspace_auth_change'));
        await fetchData();
      } else {
        setError(res.error?.message || 'Demo resident sign-in failed. Please verify credentials.');
      }
    } catch (e: any) {
      setError(e.message || 'Network error during demo sign-in');
    } finally {
      setDemoSigningIn(false);
    }
  };

  // Loading skeleton
  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-20 bg-white rounded-2xl border border-[#E2E8F0] p-4 flex items-center justify-between">
          <div className="space-y-2">
            <div className="h-5 w-48 bg-slate-200 rounded" />
            <div className="h-3 w-32 bg-slate-100 rounded" />
          </div>
          <div className="h-8 w-24 bg-slate-200 rounded-xl" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="h-64 bg-white rounded-2xl border border-[#E2E8F0] md:col-span-2" />
          <div className="h-64 bg-white rounded-2xl border border-[#E2E8F0]" />
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 bg-white rounded-2xl border border-[#E2E8F0]" />
          ))}
        </div>
      </div>
    );
  }

  // Unauthenticated Welcome & Demo Gate
  if (!resident) {
    return (
      <div className="space-y-8 max-w-4xl mx-auto py-4">
        {/* Hero Gate Banner */}
        <div className="bg-gradient-to-br from-[#0064F6] via-[#0050CC] to-[#0F172A] rounded-3xl p-6 sm:p-10 text-white shadow-xl relative overflow-hidden">
          <div className="absolute right-0 -bottom-10 opacity-10 pointer-events-none">
            <Building2 className="w-80 h-80 text-white" />
          </div>

          <div className="relative z-10 max-w-xl">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/15 backdrop-blur-md text-xs font-semibold mb-4 text-white/95 border border-white/10">
              <Sparkles className="w-4 h-4 text-amber-300" />
              <span>Resident Self-Service Experience</span>
            </div>

            <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight leading-tight">
              Welcome to the ApnaSpace Resident Portal
            </h1>
            <p className="mt-3 text-sm sm:text-base text-blue-100/90 leading-relaxed">
              Track your PG stay, pay rent with 1-click UPI, view automated receipts, raise instant
              maintenance requests, and manage your digital move-out settlement.
            </p>

            {error && (
              <div className="mt-4 p-3 bg-rose-500/20 border border-rose-400/40 rounded-xl text-rose-200 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {/* CTA Buttons */}
            <div className="mt-6 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              {isDemoLoginEnabled() && (
                <button
                  onClick={handleDemoSignIn}
                  disabled={demoSigningIn}
                  className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-white text-[#0064F6] text-sm font-bold shadow-lg hover:bg-blue-50 transition-all hover:scale-[1.02] active:scale-[0.98] disabled:opacity-75"
                >
                  {demoSigningIn ? (
                    <RefreshCw className="w-4 h-4 animate-spin" />
                  ) : (
                    <Sparkles className="w-4 h-4 text-amber-500" />
                  )}
                  <span>{demoSigningIn ? 'Accessing Demo Account...' : '1-Click Demo Resident Sign-In'}</span>
                </button>
              )}

              <Link
                href="/login?role=resident"
                className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-white/15 hover:bg-white/20 text-white text-sm font-semibold border border-white/20 backdrop-blur-sm transition-all"
              >
                <span>Sign In with OTP</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            {isDemoLoginEnabled() && (
              <p className="mt-3 text-[11px] text-blue-200/70">
                ⚡ Demo Resident: Rahul Sharma • Mobile: +910000000012 • Room 401, Demo PG Alpha
              </p>
            )}
          </div>
        </div>

        {/* Feature Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="p-5 rounded-2xl bg-white border border-[#E2E8F0] shadow-subtle hover:border-[#0064F6]/40 transition-colors">
            <div className="w-10 h-10 rounded-xl bg-[#EFF6FF] text-[#0064F6] flex items-center justify-center mb-3">
              <CreditCard className="w-5 h-5" />
            </div>
            <h3 className="text-sm font-bold text-[#0F172A]">Transparent Rent & Receipts</h3>
            <p className="text-xs text-[#64748B] mt-1 leading-relaxed">
              Auto-generated monthly rent invoices, instant UPI payments, offline UTR submission,
              and verifiable digital GST receipts.
            </p>
          </div>

          <div className="p-5 rounded-2xl bg-white border border-[#E2E8F0] shadow-subtle hover:border-[#0064F6]/40 transition-colors">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center mb-3">
              <Bed className="w-5 h-5" />
            </div>
            <h3 className="text-sm font-bold text-[#0F172A]">Room Allocation & Stays</h3>
            <p className="text-xs text-[#64748B] mt-1 leading-relaxed">
              Real-time room number, floor assignment, bed tag, Wi-Fi credentials, gate curfew
              timings, and direct property manager contacts.
            </p>
          </div>

          <div className="p-5 rounded-2xl bg-white border border-[#E2E8F0] shadow-subtle hover:border-[#0064F6]/40 transition-colors">
            <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center mb-3">
              <Wrench className="w-5 h-5" />
            </div>
            <h3 className="text-sm font-bold text-[#0F172A]">Rapid Maintenance Tracker</h3>
            <p className="text-xs text-[#64748B] mt-1 leading-relaxed">
              Lodge tickets for AC, electrical, plumbing, or cleaning issues with live status updates
              and technician assignment notifications.
            </p>
          </div>

          <div className="p-5 rounded-2xl bg-white border border-[#E2E8F0] shadow-subtle hover:border-[#0064F6]/40 transition-colors">
            <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center mb-3">
              <DoorOpen className="w-5 h-5" />
            </div>
            <h3 className="text-sm font-bold text-[#0F172A]">Notice & Deposit Settlement</h3>
            <p className="text-xs text-[#64748B] mt-1 leading-relaxed">
              Transparent 30-day move-out notice management, room condition inspections, and
              automated security deposit refund tracking.
            </p>
          </div>
        </div>

        {/* Quick Help Card */}
        <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-5 flex flex-col sm:flex-row items-center justify-between gap-4 text-center sm:text-left">
          <div>
            <h4 className="text-xs font-bold text-[#0F172A]">Need help logging into your room?</h4>
            <p className="text-[11px] text-[#64748B] mt-0.5">
              Contact your property manager or ApnaSpace support desk anytime.
            </p>
          </div>
          <Link
            href="/resident/support"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0064F6] hover:text-[#0050CC]"
          >
            <span>Visit Help & Support</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>
    );
  }

  const residentName = resident?.profile?.fullName || 'Resident';
  const property = stay?.property || resident?.stays?.[0]?.property;
  const bedInfo = stay?.bed || resident?.stays?.[0]?.bed;
  const roomNumber = bedInfo?.room?.number;
  const bedLabel = bedInfo?.label;
  const floorNumber = bedInfo?.room?.floor?.number;

  // Unpaid invoices calculation
  const unpaidInvoices = invoices.filter(
    (inv) => inv.status !== 'PAID' && inv.status !== 'CANCELLED',
  );
  const totalDuePaise = unpaidInvoices.reduce(
    (sum, inv) => sum + (inv.totalPaise - (inv.paidPaise || 0)),
    0,
  );
  const oldestDueInvoice = unpaidInvoices[0];

  // Open tickets
  const openComplaints = complaints.filter(
    (c) => c.status === 'OPEN' || c.status === 'ASSIGNED' || c.status === 'IN_PROGRESS',
  );

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <div className="bg-navy rounded-2xl p-6 sm:p-7 text-white shadow-card border border-navy-800 relative overflow-hidden">
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="max-w-xl">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-white/10 text-xs font-medium mb-2.5 text-blue-100">
              <span>Resident Portal</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
              Hi, {residentName}
            </h1>
            <p className="mt-1.5 text-sm text-slate-300 leading-relaxed">
              {property?.name ? (
                <>
                  Staying at <span className="font-semibold text-white">{property.name}</span>
                  {roomNumber && (
                    <>
                      {' '}
                      — Room <span className="font-semibold text-white">{roomNumber}</span>, Bed{' '}
                      <span className="font-semibold text-white">{bedLabel || '1'}</span>
                    </>
                  )}
                </>
              ) : (
                'Manage your stay, invoices, maintenance, and verification in one place.'
              )}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <Link
              href="/resident/invoices"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-[10px] bg-brand hover:bg-brand-dark text-white text-xs font-semibold shadow-subtle transition"
            >
              <CreditCard className="w-3.5 h-3.5" />
              <span>Invoices &amp; Rent</span>
            </Link>
            <Link
              href="/resident/maintenance"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-[10px] bg-white/10 hover:bg-white/15 border border-white/15 text-xs font-semibold text-white transition"
            >
              <Wrench className="w-3.5 h-3.5" />
              <span>Raise Request</span>
            </Link>
          </div>
        </div>
      </div>

      {/* Main Grid: Stay Card & Rent Due Card */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Stay Card (2 cols) */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-surface-border/90 p-6 shadow-card hover:shadow-card-hover transition-all duration-200 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-4 border-b border-[#E2E8F0]">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-[#EFF6FF] text-[#0064F6] flex items-center justify-center">
                  <Bed className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-[#0F172A]">My Current Stay</h2>
                  <p className="text-xs text-[#64748B]">Property and room allocation</p>
                </div>
              </div>
              <span
                className={`px-3 py-1 rounded-full text-xs font-semibold ${
                  stay?.status === 'ACTIVE' || stay?.status === 'CHECKED_IN'
                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                    : 'bg-blue-50 text-[#0064F6] border border-blue-200'
                }`}
              >
                {stay?.status || resident?.lifecycleStatus || 'ACTIVE'}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 mt-5">
              <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-100">
                <p className="text-[11px] font-semibold text-[#64748B] uppercase tracking-wider">
                  Property
                </p>
                <p className="text-sm font-bold text-[#0F172A] mt-1 truncate">
                  {property?.name || 'Not assigned'}
                </p>
                <p className="text-xs text-[#64748B] truncate mt-0.5">
                  {property?.city || 'Bangalore'}
                </p>
              </div>

              <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-100">
                <p className="text-[11px] font-semibold text-[#64748B] uppercase tracking-wider">
                  Room & Bed
                </p>
                <p className="text-sm font-bold text-[#0F172A] mt-1">
                  {roomNumber ? `Room ${roomNumber}` : 'Pending allocation'}
                </p>
                <p className="text-xs text-[#64748B] mt-0.5">
                  {bedLabel ? `Bed ${bedLabel}` : 'Bed pending'}
                  {floorNumber !== undefined ? ` • Floor ${floorNumber}` : ''}
                </p>
              </div>

              <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-100 col-span-2 sm:col-span-1">
                <p className="text-[11px] font-semibold text-[#64748B] uppercase tracking-wider">
                  Check-in Date
                </p>
                <p className="text-sm font-bold text-[#0F172A] mt-1">
                  {stay?.checkInDate
                    ? new Date(stay.checkInDate).toLocaleDateString('en-IN', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })
                    : resident?.expectedCheckIn
                    ? new Date(resident.expectedCheckIn).toLocaleDateString('en-IN', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })
                    : 'Flexible'}
                </p>
                <p className="text-xs text-[#64748B] mt-0.5">Authorized resident</p>
              </div>
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-[#E2E8F0] flex items-center justify-between">
            <span className="text-xs text-[#64748B]">
              Monthly rent:{' '}
              <strong className="text-[#0F172A]">
                ₹{(((stay?.monthlyRentPaise ?? stay?.rentPaise ?? (resident?.stays?.[0] as any)?.rentPaise) || 0) / 100).toLocaleString('en-IN')}
              </strong>
            </span>
            <Link
              href="/resident/stay"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0064F6] hover:text-[#0050CC] transition-colors"
            >
              <span>View Full Stay Details</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>

        {/* Rent Due Card (1 col) */}
        <div className="bg-white rounded-2xl border border-[#E2E8F0] p-6 shadow-subtle flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-4 border-b border-[#E2E8F0]">
              <div className="flex items-center gap-2.5">
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                    totalDuePaise > 0
                      ? 'bg-amber-50 text-amber-600'
                      : 'bg-emerald-50 text-emerald-600'
                  }`}
                >
                  <CreditCard className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-[#0F172A]">Rent & Payments</h2>
                  <p className="text-xs text-[#64748B]">Current billing balance</p>
                </div>
              </div>
            </div>

            <div className="mt-5">
              <p className="text-xs text-[#64748B] uppercase font-semibold tracking-wider">
                Total Outstanding
              </p>
              <div className="mt-1 flex items-baseline gap-2">
                <span className="text-3xl font-extrabold text-[#0F172A]">
                  ₹{(totalDuePaise / 100).toLocaleString('en-IN')}
                </span>
                {totalDuePaise > 0 ? (
                  <span className="text-xs font-semibold px-2 py-0.5 rounded bg-rose-50 text-rose-700 border border-rose-200">
                    Payment Due
                  </span>
                ) : (
                  <span className="text-xs font-semibold px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200">
                    Paid up
                  </span>
                )}
              </div>

              {oldestDueInvoice ? (
                <div className="mt-3 bg-amber-50/60 border border-amber-200/80 rounded-xl p-3 text-xs text-amber-900 space-y-1">
                  <div className="flex justify-between">
                    <span>Invoice #{oldestDueInvoice.number}</span>
                    <span className="font-semibold">
                      ₹
                      {(
                        (oldestDueInvoice.totalPaise - (oldestDueInvoice.paidPaise || 0)) /
                        100
                      ).toLocaleString('en-IN')}
                    </span>
                  </div>
                  {oldestDueInvoice.dueDate && (
                    <p className="text-[11px] text-amber-700">
                      Due by{' '}
                      {new Date(oldestDueInvoice.dueDate).toLocaleDateString('en-IN', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </p>
                  )}
                </div>
              ) : (
                <p className="mt-3 text-xs text-emerald-700 bg-emerald-50/70 border border-emerald-200/80 rounded-xl p-3 flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 flex-shrink-0 text-emerald-600" />
                  <span>No outstanding dues. Thank you for paying on time!</span>
                </p>
              )}
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-[#E2E8F0]">
            {totalDuePaise > 0 ? (
              <Link
                href="/resident/invoices"
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-[#0064F6] hover:bg-[#0050CC] text-white text-xs sm:text-sm font-bold shadow-sm transition-colors"
              >
                <CreditCard className="w-4 h-4" />
                <span>Pay Rent Online / Submit UTR</span>
              </Link>
            ) : (
              <Link
                href="/resident/invoices"
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-[#0F172A] text-xs sm:text-sm font-semibold transition-colors"
              >
                <Receipt className="w-4 h-4" />
                <span>View Invoices & Receipts</span>
              </Link>
            )}
          </div>
        </div>
      </div>

      {/* KPI Counters */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Open Complaints */}
        <Link
          href="/resident/maintenance"
          className="bg-white p-4 sm:p-5 rounded-2xl border border-[#E2E8F0] shadow-subtle hover:border-[#0064F6]/40 transition-all group"
        >
          <div className="flex items-center justify-between">
            <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center group-hover:scale-105 transition-transform">
              <Wrench className="w-4 h-4" />
            </div>
            <span className="text-2xl font-bold text-[#0F172A]">{openComplaints.length}</span>
          </div>
          <p className="text-xs font-semibold text-[#0F172A] mt-3">Open Requests</p>
          <p className="text-[11px] text-[#64748B] mt-0.5">Maintenance & repairs</p>
        </Link>

        {/* Notices */}
        <Link
          href="/resident/notices"
          className="bg-white p-4 sm:p-5 rounded-2xl border border-[#E2E8F0] shadow-subtle hover:border-[#0064F6]/40 transition-all group"
        >
          <div className="flex items-center justify-between">
            <div className="w-9 h-9 rounded-xl bg-blue-50 text-[#0064F6] flex items-center justify-center group-hover:scale-105 transition-transform">
              <Bell className="w-4 h-4" />
            </div>
            <span className="text-2xl font-bold text-[#0F172A]">{notices.length}</span>
          </div>
          <p className="text-xs font-semibold text-[#0F172A] mt-3">Announcements</p>
          <p className="text-[11px] text-[#64748B] mt-0.5">Property notices</p>
        </Link>

        {/* KYC Status */}
        <Link
          href="/resident/kyc"
          className="bg-white p-4 sm:p-5 rounded-2xl border border-[#E2E8F0] shadow-subtle hover:border-[#0064F6]/40 transition-all group"
        >
          <div className="flex items-center justify-between">
            <div
              className={`w-9 h-9 rounded-xl flex items-center justify-center group-hover:scale-105 transition-transform ${
                resident?.onboarding?.kycVerified
                  ? 'bg-emerald-50 text-emerald-600'
                  : 'bg-amber-50 text-amber-600'
              }`}
            >
              <ShieldCheck className="w-4 h-4" />
            </div>
            <span
              className={`text-xs font-bold px-2 py-0.5 rounded ${
                resident?.onboarding?.kycVerified
                  ? 'bg-emerald-50 text-emerald-700'
                  : 'bg-amber-50 text-amber-700'
              }`}
            >
              {resident?.onboarding?.kycVerified ? 'VERIFIED' : 'PENDING'}
            </span>
          </div>
          <p className="text-xs font-semibold text-[#0F172A] mt-3">KYC Verification</p>
          <p className="text-[11px] text-[#64748B] mt-0.5">Government ID check</p>
        </Link>

        {/* Move-out status */}
        {(() => {
          const activeCo = stay?.checkoutRequests?.[0];
          return (
            <Link
              href="/resident/checkout"
              className="bg-white p-4 sm:p-5 rounded-2xl border border-[#E2E8F0] shadow-subtle hover:border-[#0064F6]/40 transition-all group"
            >
              <div className="flex items-center justify-between">
                <div className="w-9 h-9 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center group-hover:scale-105 transition-transform">
                  <DoorOpen className="w-4 h-4" />
                </div>
                {activeCo ? (
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                      activeCo.status === 'APPROVED'
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        : activeCo.status === 'REJECTED'
                        ? 'bg-rose-50 text-rose-700 border-rose-200'
                        : activeCo.status === 'COMPLETED'
                        ? 'bg-purple-50 text-purple-700 border-purple-200'
                        : 'bg-amber-50 text-amber-700 border-amber-200'
                    }`}
                  >
                    {activeCo.status === 'REQUESTED' ? 'Under Review' : activeCo.status}
                  </span>
                ) : (
                  <span className="text-xs font-semibold text-[#64748B]">Notice Policy</span>
                )}
              </div>
              <p className="text-xs font-semibold text-[#0F172A] mt-3">Move-Out / Settlement</p>
              <p className="text-[11px] text-[#64748B] mt-0.5">
                {activeCo?.expectedCheckoutDate
                  ? `Departure: ${new Date(activeCo.expectedCheckoutDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}`
                  : 'Manage departure & deposit'}
              </p>
            </Link>
          );
        })()}
      </div>

      {/* Quick Action Shortcuts */}
      <div className="bg-white rounded-2xl border border-[#E2E8F0] p-6 shadow-subtle">
        <h2 className="text-base font-bold text-[#0F172A] mb-4">Quick Actions</h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          <Link
            href="/resident/invoices"
            className="flex flex-col items-center text-center p-3.5 rounded-xl border border-[#E2E8F0] hover:border-[#0064F6] hover:bg-[#EFF6FF]/50 transition-all group"
          >
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-[#0064F6] flex items-center justify-center mb-2 group-hover:scale-110 transition-transform">
              <Receipt className="w-5 h-5" />
            </div>
            <span className="text-xs font-bold text-[#0F172A]">Pay Rent</span>
            <span className="text-[10px] text-[#64748B]">Invoices & UTR</span>
          </Link>

          <Link
            href="/resident/maintenance/new"
            className="flex flex-col items-center text-center p-3.5 rounded-xl border border-[#E2E8F0] hover:border-[#0064F6] hover:bg-[#EFF6FF]/50 transition-all group"
          >
            <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center mb-2 group-hover:scale-110 transition-transform">
              <Wrench className="w-5 h-5" />
            </div>
            <span className="text-xs font-bold text-[#0F172A]">Raise Ticket</span>
            <span className="text-[10px] text-[#64748B]">Repairs & AC</span>
          </Link>

          <Link
            href="/resident/kyc"
            className="flex flex-col items-center text-center p-3.5 rounded-xl border border-[#E2E8F0] hover:border-[#0064F6] hover:bg-[#EFF6FF]/50 transition-all group"
          >
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center mb-2 group-hover:scale-110 transition-transform">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <span className="text-xs font-bold text-[#0F172A]">Complete KYC</span>
            <span className="text-[10px] text-[#64748B]">Aadhaar / ID</span>
          </Link>

          <Link
            href="/resident/stay"
            className="flex flex-col items-center text-center p-3.5 rounded-xl border border-[#E2E8F0] hover:border-[#0064F6] hover:bg-[#EFF6FF]/50 transition-all group"
          >
            <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center mb-2 group-hover:scale-110 transition-transform">
              <FileText className="w-5 h-5" />
            </div>
            <span className="text-xs font-bold text-[#0F172A]">My Agreement</span>
            <span className="text-[10px] text-[#64748B]">Stay details</span>
          </Link>

          <Link
            href="/resident/checkout"
            className="flex flex-col items-center text-center p-3.5 rounded-xl border border-[#E2E8F0] hover:border-[#0064F6] hover:bg-[#EFF6FF]/50 transition-all group"
          >
            <div className="w-10 h-10 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center mb-2 group-hover:scale-110 transition-transform">
              <DoorOpen className="w-5 h-5" />
            </div>
            <span className="text-xs font-bold text-[#0F172A]">Request Move-Out</span>
            <span className="text-[10px] text-[#64748B]">Notice & deposit</span>
          </Link>

          <Link
            href="/resident/support"
            className="flex flex-col items-center text-center p-3.5 rounded-xl border border-[#E2E8F0] hover:border-[#0064F6] hover:bg-[#EFF6FF]/50 transition-all group"
          >
            <div className="w-10 h-10 rounded-xl bg-slate-100 text-[#0F172A] flex items-center justify-center mb-2 group-hover:scale-110 transition-transform">
              <Phone className="w-5 h-5" />
            </div>
            <span className="text-xs font-bold text-[#0F172A]">Manager Help</span>
            <span className="text-[10px] text-[#64748B]">Contacts & FAQ</span>
          </Link>
        </div>
      </div>

      {/* Two Columns: Recent Invoices & Recent Maintenance Requests */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Invoices */}
        <div className="bg-white rounded-2xl border border-[#E2E8F0] p-6 shadow-subtle">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-bold text-[#0F172A]">Recent Invoices</h2>
            <Link
              href="/resident/invoices"
              className="text-xs font-bold text-[#0064F6] hover:text-[#0050CC] flex items-center gap-1"
            >
              <span>View All</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {invoices.length === 0 ? (
            <div className="text-center py-8 text-xs text-[#64748B]">
              <Receipt className="w-8 h-8 text-slate-300 mx-auto mb-2" />
              <p>No invoices generated yet</p>
            </div>
          ) : (
            <div className="space-y-3">
              {invoices.slice(0, 3).map((inv) => (
                <div
                  key={inv.id}
                  className="p-3.5 rounded-xl border border-[#E2E8F0] flex items-center justify-between hover:bg-slate-50 transition-colors"
                >
                  <div>
                    <p className="text-xs font-bold text-[#0F172A]">Invoice #{inv.number}</p>
                    <p className="text-[11px] text-[#64748B]">
                      {inv.dueDate
                        ? `Due: ${new Date(inv.dueDate).toLocaleDateString('en-IN')}`
                        : 'Rent charge'}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs font-bold text-[#0F172A]">
                      ₹{(inv.totalPaise / 100).toLocaleString('en-IN')}
                    </p>
                    <span
                      className={`inline-block text-[10px] font-semibold px-2 py-0.5 rounded mt-0.5 ${
                        inv.status === 'PAID'
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-amber-50 text-amber-700'
                      }`}
                    >
                      {inv.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent Maintenance Requests */}
        <div className="bg-white rounded-2xl border border-[#E2E8F0] p-6 shadow-subtle">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-bold text-[#0F172A]">Maintenance Requests</h2>
            <Link
              href="/resident/maintenance"
              className="text-xs font-bold text-[#0064F6] hover:text-[#0050CC] flex items-center gap-1"
            >
              <span>View All</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {complaints.length === 0 ? (
            <div className="text-center py-8 text-xs text-[#64748B]">
              <Wrench className="w-8 h-8 text-slate-300 mx-auto mb-2" />
              <p>No maintenance tickets raised</p>
              <Link
                href="/resident/maintenance/new"
                className="mt-3 inline-block font-semibold text-[#0064F6] hover:underline"
              >
                + Raise New Request
              </Link>
            </div>
          ) : (
            <div className="space-y-3">
              {complaints.slice(0, 3).map((comp) => (
                <div
                  key={comp.id}
                  className="p-3.5 rounded-xl border border-[#E2E8F0] flex items-center justify-between hover:bg-slate-50 transition-colors"
                >
                  <div className="min-w-0 pr-3">
                    <p className="text-xs font-bold text-[#0F172A] truncate">{comp.title}</p>
                    <p className="text-[11px] text-[#64748B]">
                      {comp.category} • {new Date(comp.createdAt).toLocaleDateString('en-IN')}
                    </p>
                  </div>
                  <span
                    className={`flex-shrink-0 text-[10px] font-semibold px-2 py-0.5 rounded ${
                      comp.status === 'RESOLVED' || comp.status === 'CLOSED'
                        ? 'bg-emerald-50 text-emerald-700'
                        : comp.status === 'IN_PROGRESS'
                        ? 'bg-blue-50 text-blue-700'
                        : 'bg-amber-50 text-amber-700'
                    }`}
                  >
                    {comp.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
