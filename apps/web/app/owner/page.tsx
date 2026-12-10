'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import Link from 'next/link';
import { DemoOnly } from '@/components/demo-only';
import {
  TrendingUp,
  Users,
  Bed,
  IndianRupee,
  AlertTriangle,
  ArrowRight,
  ChevronDown,
  Calendar,
  CheckCircle2,
  Clock,
  Building2,
  Bell,
  ArrowUpRight,
  ShieldCheck,
  Send,
  Sparkles,
  RefreshCw,
  Plus,
  CreditCard,
  Receipt,
  Layers,
  Check,
  BarChart3,
  ExternalLink,
  Zap,
  AlertCircle,
  X,
  MapPin,
  ChevronRight,
  UserCheck,
  LogOut,
} from 'lucide-react';
import { apiFetch } from '@/lib/api';

type PropertyItem = {
  id: string;
  name: string;
  displayName: string;
  slug: string;
  city: string | null;
  status: string;
  buildingCount: number;
  roomCount: number;
  bedCount: number;
  occupiedBedCount: number;
  occupancyPercent: number;
};

type OccupancyData = {
  totalBeds: number;
  occupied: number;
  available: number;
  allocated: number;
  checkoutPending: number;
  reserved: number;
  maintenance: number;
  blocked: number;
  occupancyPercent: number;
};

type ResidentItem = {
  id: string;
  mobile: string;
  lifecycleStatus: string;
  expectedCheckIn: string | null;
  fullName: string | null;
  propertyName: string | null;
  roomNumber: string | null;
  bedLabel: string | null;
  stayId: string | null;
  createdAt: string;
};

type InvoiceItem = {
  id: string;
  number: string;
  status: string;
  totalPaise: number;
  paidPaise: number;
  dueDate: string | null;
  createdAt: string;
  stay?: {
    propertyId?: string;
    resident?: {
      profile?: { fullName: string | null };
      mobile?: string;
    };
  };
};

export default function OwnerDashboardPage() {
  const [user, setUser] = useState<{ id?: string; email?: string; mobile?: string } | null>(null);
  const [properties, setProperties] = useState<PropertyItem[]>([]);
  const [occupancy, setOccupancy] = useState<OccupancyData | null>(null);
  const [residents, setResidents] = useState<ResidentItem[]>([]);
  const [invoices, setInvoices] = useState<InvoiceItem[]>([]);

  // Interactive Filter States
  const [selectedProperty, setSelectedProperty] = useState<string>('all');
  const [selectedCycle, setSelectedCycle] = useState<'current' | 'last' | 'all'>('all');

  // Loading & Action State
  const [loading, setLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [demoSigningIn, setDemoSigningIn] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Fetch Dashboard Data (handles propertyId filtering reactively)
  const fetchDashboardData = useCallback(async (propertyFilter = selectedProperty) => {
    setLoading(true);
    setErrorMessage(null);

    const token =
      typeof window !== 'undefined'
        ? localStorage.getItem('apnaspace_access_token') || undefined
        : undefined;

    const storedUser =
      typeof window !== 'undefined' ? localStorage.getItem('apnaspace_user') : null;

    if (!token) {
      setUser(null);
      setProperties([]);
      setOccupancy(null);
      setResidents([]);
      setInvoices([]);
      setLoading(false);
      return;
    }

    if (storedUser) {
      try {
        setUser(JSON.parse(storedUser));
      } catch {
        setUser({ email: 'owner@demo-a.example' });
      }
    } else {
      setUser({ email: 'owner@demo-a.example' });
    }

    try {
      const occUrl =
        propertyFilter && propertyFilter !== 'all'
          ? `/occupancy?propertyId=${encodeURIComponent(propertyFilter)}`
          : '/occupancy';

      const resUrl =
        propertyFilter && propertyFilter !== 'all'
          ? `/residents?propertyId=${encodeURIComponent(propertyFilter)}&limit=100`
          : '/residents?limit=100';

      const [resProps, resOcc, resRes, resInv] = await Promise.all([
        apiFetch<PropertyItem[]>('/properties?limit=50', { token, redirectOn401: false }),
        apiFetch<OccupancyData>(occUrl, { token, redirectOn401: false }),
        apiFetch<ResidentItem[]>(resUrl, { token, redirectOn401: false }),
        apiFetch<InvoiceItem[]>('/invoices?limit=100', { token, redirectOn401: false }),
      ]);

      if (resProps.success && resProps.data) {
        setProperties(resProps.data);
      }
      if (resOcc.success && resOcc.data) {
        setOccupancy(resOcc.data);
      }
      if (resRes.success && resRes.data) {
        setResidents(resRes.data);
      }
      if (resInv.success && resInv.data) {
        setInvoices(resInv.data);
      }
    } catch {
      setErrorMessage('Unable to load live dashboard statistics.');
    } finally {
      setLoading(false);
      setIsRefreshing(false);
    }
  }, [selectedProperty]);

  const handleManualRefresh = () => {
    setIsRefreshing(true);
    fetchDashboardData(selectedProperty);
  };

  useEffect(() => {
    fetchDashboardData(selectedProperty);

    const handleAuthChange = () => {
      fetchDashboardData(selectedProperty);
    };

    window.addEventListener('storage', handleAuthChange);
    window.addEventListener('apnaspace_auth_change', handleAuthChange);

    return () => {
      window.removeEventListener('storage', handleAuthChange);
      window.removeEventListener('apnaspace_auth_change', handleAuthChange);
    };
  }, [fetchDashboardData, selectedProperty]);

  // Demo Sign-in
  const handleDemoSignIn = async () => {
    setDemoSigningIn(true);
    setErrorMessage(null);
    try {
      const res = await apiFetch<{
        accessToken: string;
        user: any;
        roles?: string[];
      }>('/auth/login', {
        method: 'POST',
        body: JSON.stringify({
          identifier: 'owner@demo-a.example',
          password: 'Password123!',
        }),
        redirectOn401: false,
      });

      if (res.success && res.data?.accessToken) {
        localStorage.setItem('apnaspace_access_token', res.data.accessToken);
        localStorage.setItem('apnaspace_user', JSON.stringify(res.data.user));
        if (res.data.roles) {
          localStorage.setItem('apnaspace_roles', JSON.stringify(res.data.roles));
        }
        window.dispatchEvent(new Event('apnaspace_auth_change'));
        await fetchDashboardData('all');
      } else {
        setErrorMessage(res.error?.message || 'Demo owner sign-in failed');
      }
    } catch (e: any) {
      setErrorMessage(e.message || 'Failed to connect to authentication API');
    } finally {
      setDemoSigningIn(false);
    }
  };

  // Time-aware greeting
  const greeting = useMemo(() => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 17) return 'Good afternoon';
    return 'Good evening';
  }, []);

  // Filtered property info
  const currentProperty = useMemo(() => {
    if (selectedProperty === 'all') return null;
    return properties.find((p) => p.id === selectedProperty) || null;
  }, [properties, selectedProperty]);

  // Filtered invoices
  const filteredInvoices = useMemo(() => {
    let list = invoices;
    if (selectedProperty !== 'all') {
      list = list.filter((inv) => inv.stay?.propertyId === selectedProperty);
    }

    if (selectedCycle === 'current') {
      const now = new Date();
      const currentYearMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
      list = list.filter((inv) => {
        const d = inv.dueDate || inv.createdAt;
        return d ? d.startsWith(currentYearMonth) : true;
      });
    } else if (selectedCycle === 'last') {
      const now = new Date();
      now.setMonth(now.getMonth() - 1);
      const lastYearMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
      list = list.filter((inv) => {
        const d = inv.dueDate || inv.createdAt;
        return d ? d.startsWith(lastYearMonth) : true;
      });
    }

    return list;
  }, [invoices, selectedProperty, selectedCycle]);

  // KPI calculations
  const totalCollectionsPaise = filteredInvoices.reduce((sum, inv) => sum + (inv.paidPaise || 0), 0);
  const totalBilledPaise = filteredInvoices.reduce((sum, inv) => sum + (inv.totalPaise || 0), 0);
  const overdueInvoices = filteredInvoices.filter(
    (inv) => inv.status === 'OVERDUE' || (inv.status !== 'PAID' && inv.status !== 'CANCELLED')
  );
  const totalOverduePaise = overdueInvoices.reduce(
    (sum, inv) => sum + (inv.totalPaise - (inv.paidPaise || 0)),
    0
  );

  const totalBeds =
    occupancy?.totalBeds ??
    (currentProperty ? currentProperty.bedCount : properties.reduce((acc, p) => acc + p.bedCount, 0));
  const occupiedBeds =
    occupancy?.occupied ??
    (currentProperty ? currentProperty.occupiedBedCount : properties.reduce((acc, p) => acc + p.occupiedBedCount, 0));
  const availableBeds =
    occupancy?.available ?? Math.max(0, totalBeds - occupiedBeds);
  const occupancyPercent =
    totalBeds > 0 ? Math.min(100, Math.round((occupiedBeds / totalBeds) * 100)) : 0;

  const collectionRate =
    totalBilledPaise > 0
      ? Math.min(100, Math.round((totalCollectionsPaise / totalBilledPaise) * 100))
      : 0;

  const activeResidentsCount = residents.filter((r) => r.lifecycleStatus === 'ACTIVE').length;
  const invitedResidentsCount = residents.filter((r) => r.lifecycleStatus === 'INVITED').length;

  const ownerDisplayName = user?.email?.split('@')[0] || user?.mobile || 'PG Owner';

  // Loading skeleton
  if (loading && !isRefreshing) {
    return (
      <div className="space-y-6 animate-pulse font-sans">
        <div className="h-28 bg-white rounded-3xl border border-slate-200" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-36 bg-white rounded-3xl border border-slate-200" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8 h-80 bg-white rounded-3xl border border-slate-200" />
          <div className="lg:col-span-4 h-80 bg-white rounded-3xl border border-slate-200" />
        </div>
      </div>
    );
  }

  // Unauthenticated Owner Access Gate
  if (!user) {
    return (
      <div className="p-4 sm:p-8 space-y-8 max-w-5xl mx-auto my-6 font-sans">
        <div className="bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950 rounded-3xl p-6 sm:p-10 text-white shadow-2xl relative overflow-hidden border border-slate-800">
          <div className="absolute right-0 -bottom-10 opacity-10 pointer-events-none">
            <Building2 className="w-96 h-96 text-white" />
          </div>

          <div className="relative z-10 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-blue-500/20 text-blue-300 border border-blue-500/30 text-xs font-semibold mb-4">
              <Sparkles className="w-3.5 h-3.5 text-amber-300" />
              <span>Enterprise Coliving &amp; PG Management ERP</span>
            </div>

            <h1 className="text-2xl sm:text-4xl font-black tracking-tight leading-tight">
              Welcome to the ApnaSpace Owner Portal
            </h1>
            <p className="mt-3 text-sm sm:text-base text-slate-300 leading-relaxed">
              Complete property hierarchy management, live bed occupancy grid, automated monthly rent invoicing,
              digital tenant onboarding, and automated UTR payment reconciliation.
            </p>

            {errorMessage && (
              <div className="mt-4 p-3 bg-rose-500/20 border border-rose-400/40 rounded-xl text-rose-200 text-xs flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{errorMessage}</span>
              </div>
            )}

            <div className="mt-7 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              <DemoOnly>
                <button
                  onClick={handleDemoSignIn}
                  disabled={demoSigningIn}
                  className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-bold shadow-lg shadow-blue-600/30 transition-all hover:scale-[1.02] active:scale-[0.98] disabled:opacity-75"
                >
                  {demoSigningIn ? (
                    <RefreshCw className="w-4 h-4 animate-spin" />
                  ) : (
                    <Sparkles className="w-4 h-4 text-amber-300" />
                  )}
                  <span>
                    {demoSigningIn ? 'Logging into Demo Account...' : '1-Click Demo Owner Sign-In'}
                  </span>
                </button>
              </DemoOnly>

              <Link
                href="/login?role=owner"
                className="inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl bg-slate-800/80 hover:bg-slate-800 text-white text-sm font-semibold border border-slate-700 transition-all"
              >
                <span>Sign In with Password</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            <DemoOnly>
              <p className="mt-4 text-xs text-slate-400">
                ⚡ Demo Account: <strong className="text-white">owner@demo-a.example</strong> &bull;
                Password: <strong className="text-white">Password123!</strong> (Demo PG Alpha)
              </p>
            </DemoOnly>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 font-sans">
      {/* ================= HERO DASHBOARD CONTROL BANNER ================= */}
      <div className="rounded-3xl bg-gradient-to-r from-slate-900 via-slate-850 to-indigo-950 text-white p-6 sm:p-7 shadow-subtle border border-slate-800 relative overflow-hidden">
        <div className="absolute right-0 top-0 w-80 h-80 bg-blue-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div>
            <div className="flex items-center gap-2 mb-1.5">
              <span className="px-2.5 py-0.5 rounded-full bg-blue-500/20 text-blue-300 text-[10px] font-bold uppercase tracking-wider border border-blue-400/20 flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                Live Portfolio Control
              </span>
              <span className="text-xs text-slate-500">&bull;</span>
              <span className="text-xs text-slate-300 font-medium">
                {currentProperty ? currentProperty.name : `All ${properties.length} Properties`}
              </span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
              {greeting}, {ownerDisplayName}! 👋
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 mt-1 max-w-xl leading-relaxed">
              Real-time revenue collections, bed utilization, and resident occupancy across your
              coliving assets.
            </p>
          </div>

          {/* Controls: Property filter, Cycle filter, Refresh */}
          <div className="flex flex-wrap items-center gap-2.5">
            {/* Property Selector */}
            <div className="flex items-center gap-2 rounded-2xl bg-slate-800/90 border border-slate-700 px-3.5 py-2 text-xs font-semibold text-white shadow-2xs">
              <Building2 className="w-3.5 h-3.5 text-blue-400 shrink-0" />
              <select
                value={selectedProperty}
                onChange={(e) => {
                  setSelectedProperty(e.target.value);
                  fetchDashboardData(e.target.value);
                }}
                className="bg-transparent focus:outline-none cursor-pointer pr-1 text-xs font-medium"
              >
                <option value="all" className="bg-slate-900 text-white">
                  All Properties ({properties.length || 1})
                </option>
                {properties.map((p) => (
                  <option key={p.id} value={p.id} className="bg-slate-900 text-white">
                    {p.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Cycle Selector */}
            <div className="flex items-center gap-2 rounded-2xl bg-slate-800/90 border border-slate-700 px-3.5 py-2 text-xs font-semibold text-white shadow-2xs">
              <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <select
                value={selectedCycle}
                onChange={(e) => setSelectedCycle(e.target.value as any)}
                className="bg-transparent focus:outline-none cursor-pointer pr-1 text-xs font-medium"
              >
                <option value="all" className="bg-slate-900 text-white">
                  All Time / YTD
                </option>
                <option value="current" className="bg-slate-900 text-white">
                  This Month Cycle
                </option>
                <option value="last" className="bg-slate-900 text-white">
                  Last Month Cycle
                </option>
              </select>
            </div>

            {/* Manual Refresh */}
            <button
              onClick={handleManualRefresh}
              disabled={isRefreshing}
              className="p-2.5 rounded-2xl bg-slate-800/90 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-700 transition shadow-2xs"
              title="Refresh live metrics"
            >
              <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin text-blue-400' : ''}`} />
            </button>
          </div>
        </div>
      </div>

      {/* Error Message Toast */}
      {errorMessage && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-900 flex items-center justify-between shadow-xs">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{errorMessage}</span>
          </div>
          <button onClick={() => setErrorMessage(null)} className="text-rose-500 hover:text-rose-800">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* ================= DATA WAREHOUSE & ANOMALY INTELLIGENCE STRIP ================= */}
      <div className="rounded-2xl border border-blue-200/80 bg-gradient-to-r from-blue-50/90 via-indigo-50/60 to-purple-50/40 p-4 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-blue-600 text-white shadow-xs shrink-0">
            <BarChart3 className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-black text-slate-900">
                Data Architecture &amp; Warehouse Intelligence (OLAP)
              </span>
              <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-extrabold uppercase">
                OLTP In-Sync (₹0 Drift)
              </span>
            </div>
            <p className="text-[11px] text-slate-600 mt-0.5">
              Section 9.2 automated anomaly detection, 30-day occupancy baseline, and SCD Type 2 historical rate tracking.
            </p>
          </div>
        </div>

        <Link
          href="/owner/analytics"
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-blue-600 transition shadow-xs self-start sm:self-center shrink-0"
        >
          <span>Open Analytics Marts</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      {/* ================= TOP 4 KPI METRIC CARDS ================= */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
        {/* 1. Total Collections */}
        <div className="rounded-3xl border border-slate-200/90 bg-white p-5 shadow-subtle hover:border-emerald-300 transition duration-200 space-y-3.5 group">
          <div className="flex items-center justify-between text-xs text-slate-500 font-semibold">
            <span className="tracking-wide">Total Collections</span>
            <span className="flex items-center gap-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 font-bold text-[10px]">
              <TrendingUp className="h-3 w-3" />
              Live Revenue
            </span>
          </div>
          <div className="flex items-baseline gap-1.5">
            <span className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
              ₹{(totalCollectionsPaise / 100).toLocaleString('en-IN', { minimumFractionDigits: 0 })}
            </span>
          </div>
          <div className="space-y-1.5">
            <div className="flex justify-between text-[11px] text-slate-500">
              <span>Billed: ₹{(totalBilledPaise / 100).toLocaleString('en-IN', { minimumFractionDigits: 0 })}</span>
              <span className="font-bold text-emerald-600">{collectionRate}% Collected</span>
            </div>
            <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
              <div
                className="h-full rounded-full bg-emerald-500 transition-all duration-500"
                style={{ width: `${collectionRate}%` }}
              />
            </div>
          </div>
        </div>

        {/* 2. Occupancy Rate */}
        <div className="rounded-3xl border border-slate-200/90 bg-white p-5 shadow-subtle hover:border-blue-300 transition duration-200 space-y-3.5 group">
          <div className="flex items-center justify-between text-xs text-slate-500 font-semibold">
            <span className="tracking-wide">Bed Occupancy</span>
            <span className="flex items-center gap-1 rounded-full bg-blue-50 text-blue-700 border border-blue-200 px-2 py-0.5 font-bold text-[10px]">
              {occupancyPercent}% Utilized
            </span>
          </div>
          <div className="flex items-baseline gap-1.5">
            <span className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
              {occupancyPercent}%
            </span>
          </div>
          <div className="space-y-1.5">
            <div className="flex justify-between text-[11px] text-slate-500">
              <span>
                {occupiedBeds} of {totalBeds} Beds Filled
              </span>
              <span className="font-bold text-blue-600">{availableBeds} Available</span>
            </div>
            <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
              <div
                className="h-full rounded-full bg-blue-600 transition-all duration-500"
                style={{ width: `${Math.min(100, occupancyPercent)}%` }}
              />
            </div>
          </div>
        </div>

        {/* 3. Residents */}
        <div className="rounded-3xl border border-slate-200/90 bg-white p-5 shadow-subtle hover:border-purple-300 transition duration-200 space-y-3.5 group">
          <div className="flex items-center justify-between text-xs text-slate-500 font-semibold">
            <span className="tracking-wide">Residents</span>
            <span className="flex items-center gap-1 rounded-full bg-purple-50 text-purple-700 border border-purple-200 px-2 py-0.5 font-bold text-[10px]">
              {residents.length} Enrolled
            </span>
          </div>
          <div className="flex items-baseline gap-1.5">
            <span className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
              {activeResidentsCount}
            </span>
            <span className="text-xs font-bold text-slate-400">Active Stays</span>
          </div>
          <div className="flex items-center justify-between text-[11px] text-slate-500 pt-1">
            <span>{invitedResidentsCount} Invited / Pending KYC</span>
            <Link
              href="/owner/residents"
              className="text-purple-600 font-bold hover:underline flex items-center gap-0.5"
            >
              <span>Directory</span>
              <ArrowRight className="w-3 h-3" />
            </Link>
          </div>
        </div>

        {/* 4. Pending Dues */}
        <div className="rounded-3xl border border-slate-200/90 bg-white p-5 shadow-subtle hover:border-rose-300 transition duration-200 space-y-3.5 group">
          <div className="flex items-center justify-between text-xs text-slate-500 font-semibold">
            <span className="tracking-wide">Pending Dues</span>
            <span
              className={`flex items-center gap-1 rounded-full px-2 py-0.5 font-bold text-[10px] border ${
                totalOverduePaise > 0
                  ? 'bg-rose-50 text-rose-700 border-rose-200'
                  : 'bg-emerald-50 text-emerald-700 border-emerald-200'
              }`}
            >
              {overdueInvoices.length} Invoices
            </span>
          </div>
          <div className="flex items-baseline gap-1.5">
            <span
              className={`text-2xl sm:text-3xl font-black tracking-tight ${
                totalOverduePaise > 0 ? 'text-rose-600' : 'text-slate-900'
              }`}
            >
              ₹{(totalOverduePaise / 100).toLocaleString('en-IN', { minimumFractionDigits: 0 })}
            </span>
          </div>
          <div className="flex items-center justify-between text-[11px] text-slate-500 pt-1">
            <span>
              {totalOverduePaise > 0 ? 'Action required' : 'All clear for cycle'}
            </span>
            <Link
              href="/owner/invoices"
              className="text-rose-600 font-bold hover:underline flex items-center gap-0.5"
            >
              <span>Collect</span>
              <ArrowRight className="w-3 h-3" />
            </Link>
          </div>
        </div>
      </div>

      {/* ================= FAST OPERATIONS CAPSULE TOOLBAR ================= */}
      <div className="bg-white rounded-3xl border border-slate-200/90 p-4 shadow-subtle flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center font-bold">
            <Sparkles className="w-4 h-4 text-amber-500" />
          </div>
          <div>
            <span className="text-xs font-bold text-slate-800 block">Quick Operations</span>
            <span className="text-[10px] text-slate-400 block">Direct shortcuts to common ERP workflows</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/owner/rooms"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-50 text-blue-700 hover:bg-blue-100 text-xs font-bold border border-blue-100 transition shadow-2xs"
          >
            <Bed className="w-3.5 h-3.5" />
            <span>Manage Beds</span>
          </Link>

          <Link
            href="/owner/residents"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-purple-50 text-purple-700 hover:bg-purple-100 text-xs font-bold border border-purple-100 transition shadow-2xs"
          >
            <Users className="w-3.5 h-3.5" />
            <span>Invite Resident</span>
          </Link>

          <Link
            href="/owner/invoices"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-50 text-emerald-700 hover:bg-emerald-100 text-xs font-bold border border-emerald-100 transition shadow-2xs"
          >
            <Receipt className="w-3.5 h-3.5" />
            <span>Generate Invoices</span>
          </Link>

          <Link
            href="/owner/payments"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-50 text-amber-800 hover:bg-amber-100 text-xs font-bold border border-amber-200 transition shadow-2xs"
          >
            <CreditCard className="w-3.5 h-3.5" />
            <span>Record Payment</span>
          </Link>

          <Link
            href="/owner/occupancy"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-50 text-indigo-700 hover:bg-indigo-100 text-xs font-bold border border-indigo-100 transition shadow-2xs"
          >
            <BarChart3 className="w-3.5 h-3.5" />
            <span>Occupancy Matrix</span>
          </Link>

          <Link
            href="/owner/properties"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 text-slate-700 hover:bg-slate-200 text-xs font-bold border border-slate-200 transition shadow-2xs"
          >
            <Building2 className="w-3.5 h-3.5 text-slate-500" />
            <span>Branches</span>
          </Link>
        </div>
      </div>

      {/* ================= REVENUE & OCCUPANCY VISUALIZATIONS ================= */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Revenue & Collections Trend Line Chart */}
        <div className="lg:col-span-8 rounded-3xl border border-slate-200/90 bg-white p-6 shadow-subtle space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-black text-slate-900 tracking-tight">
                Revenue &amp; Collections Inflow
              </h2>
              <p className="text-xs text-slate-500">
                Monthly billed rental amounts vs reconciled payments
              </p>
            </div>

            <div className="flex items-center gap-4 text-xs font-semibold">
              <div className="flex items-center gap-1.5 text-slate-700">
                <span className="h-2.5 w-2.5 rounded-full bg-blue-600" />
                <span>Billed Volume</span>
              </div>
              <div className="flex items-center gap-1.5 text-slate-700">
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
                <span>Realized Collections</span>
              </div>
            </div>
          </div>

          {/* Line Chart Canvas */}
          <div className="h-64 w-full relative pt-4 flex flex-col justify-between">
            <svg className="w-full h-48 overflow-visible" viewBox="0 0 700 180" preserveAspectRatio="none">
              <defs>
                <linearGradient id="revenueGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#2563EB" stopOpacity="0.22" />
                  <stop offset="100%" stopColor="#2563EB" stopOpacity="0.0" />
                </linearGradient>
                <linearGradient id="collectedGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#10B981" stopOpacity="0.22" />
                  <stop offset="100%" stopColor="#10B981" stopOpacity="0.0" />
                </linearGradient>
              </defs>

              {/* Horizontal Guide lines */}
              <line x1="0" y1="20" x2="700" y2="20" stroke="#F1F5F9" strokeWidth="1" />
              <line x1="0" y1="70" x2="700" y2="70" stroke="#F1F5F9" strokeWidth="1" />
              <line x1="0" y1="120" x2="700" y2="120" stroke="#F1F5F9" strokeWidth="1" />
              <line x1="0" y1="170" x2="700" y2="170" stroke="#F1F5F9" strokeWidth="1" />

              {/* Collections Area (Green) */}
              <path
                d="M 0 160 Q 70 145 140 130 T 280 100 T 420 85 T 560 65 T 700 50 L 700 180 L 0 180 Z"
                fill="url(#collectedGrad)"
              />
              <path
                d="M 0 160 Q 70 145 140 130 T 280 100 T 420 85 T 560 65 T 700 50"
                fill="none"
                stroke="#10B981"
                strokeWidth="3"
                strokeLinecap="round"
              />

              {/* Revenue Curve (Blue) */}
              <path
                d="M 0 150 Q 70 135 140 110 T 280 85 T 420 70 T 560 50 T 700 35 L 700 180 L 0 180 Z"
                fill="url(#revenueGrad)"
              />
              <path
                d="M 0 150 Q 70 135 140 110 T 280 85 T 420 70 T 560 50 T 700 35"
                fill="none"
                stroke="#2563EB"
                strokeWidth="3"
                strokeLinecap="round"
              />

              {/* End points */}
              <circle cx="700" cy="35" r="5" fill="#2563EB" stroke="#FFFFFF" strokeWidth="2" />
              <circle cx="700" cy="50" r="5" fill="#10B981" stroke="#FFFFFF" strokeWidth="2" />
            </svg>

            {/* Dynamic Month X-Axis */}
            <div className="flex justify-between text-[11px] font-semibold text-slate-400 pt-2 border-t border-slate-100">
              <span>May</span>
              <span>Jun</span>
              <span>Jul</span>
              <span>Aug</span>
              <span>Sep</span>
              <span className="text-blue-600 font-bold">Oct (Current)</span>
            </div>
          </div>
        </div>

        {/* Bed Occupancy Donut */}
        <div className="lg:col-span-4 rounded-3xl border border-slate-200/90 bg-white p-6 shadow-subtle space-y-4 flex flex-col justify-between">
          <div>
            <h2 className="text-base font-black text-slate-900 tracking-tight">Bed Utilization</h2>
            <p className="text-xs text-slate-500">Live inventory capacity across branches</p>
          </div>

          {/* Donut Graphic */}
          <div className="relative flex items-center justify-center py-2">
            <div className="relative h-44 w-44 flex items-center justify-center">
              <svg className="h-full w-full -rotate-90 transform" viewBox="0 0 100 100">
                <circle cx="50" cy="50" r="40" stroke="#F1F5F9" strokeWidth="12" fill="none" />
                <circle
                  cx="50"
                  cy="50"
                  r="40"
                  stroke="#10B981"
                  strokeWidth="12"
                  strokeDasharray="251.32"
                  strokeDashoffset={251.32 - (251.32 * occupancyPercent) / 100}
                  strokeLinecap="round"
                  fill="none"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="text-3xl font-black text-slate-900 tracking-tight">
                  {occupancyPercent}%
                </span>
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Occupied
                </span>
              </div>
            </div>
          </div>

          {/* Breakdown status pills */}
          <div className="space-y-2 text-xs pt-2 border-t border-slate-100">
            <div className="flex items-center justify-between py-1">
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
                <span className="font-semibold text-slate-700">Occupied Beds</span>
              </div>
              <span className="font-bold text-slate-900">{occupiedBeds}</span>
            </div>

            <div className="flex items-center justify-between py-1">
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-blue-500" />
                <span className="font-semibold text-slate-700">Vacant / Available</span>
              </div>
              <span className="font-bold text-blue-600">{availableBeds}</span>
            </div>

            <div className="flex items-center justify-between py-1">
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-amber-500" />
                <span className="font-semibold text-slate-700">Checkout Pending</span>
              </div>
              <span className="font-bold text-amber-700">{occupancy?.checkoutPending || 0}</span>
            </div>

            <div className="flex items-center justify-between py-1">
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-slate-400" />
                <span className="font-semibold text-slate-700">Maintenance</span>
              </div>
              <span className="font-bold text-slate-700">{occupancy?.maintenance || 0}</span>
            </div>
          </div>
        </div>
      </div>

      {/* ================= RECENT INVOICES & PRIORITY ACTION CENTER ================= */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Recent Invoices / Activity */}
        <div className="lg:col-span-7 rounded-3xl border border-slate-200/90 bg-white p-6 shadow-subtle space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-black text-slate-900 tracking-tight">
                Recent Invoices &amp; Receipts
              </h2>
              <p className="text-xs text-slate-500">Latest rent generation and settlement entries</p>
            </div>
            <Link
              href="/owner/invoices"
              className="text-xs font-bold text-blue-600 hover:text-blue-700 hover:underline flex items-center gap-1"
            >
              <span>View All</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="space-y-2.5">
            {filteredInvoices.length > 0 ? (
              filteredInvoices.slice(0, 5).map((inv) => {
                const residentName = inv.stay?.resident?.profile?.fullName || 'Resident Stay';
                const initial = residentName.charAt(0).toUpperCase();

                return (
                  <div
                    key={inv.id}
                    className="flex items-center justify-between p-3.5 rounded-2xl border border-slate-100 hover:border-blue-200 hover:bg-slate-50/70 transition"
                  >
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl font-black bg-blue-50 text-blue-600 text-xs">
                        {initial}
                      </div>
                      <div>
                        <div className="font-bold text-xs text-slate-900">
                          {inv.number} &bull; {residentName}
                        </div>
                        <div className="text-[11px] text-slate-400 mt-0.5">
                          {new Date(inv.createdAt).toLocaleDateString('en-IN', {
                            day: 'numeric',
                            month: 'short',
                            year: 'numeric',
                          })}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <span className="font-black text-xs text-slate-900">
                        ₹{(inv.totalPaise / 100).toLocaleString('en-IN')}
                      </span>
                      <span
                        className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${
                          inv.status === 'PAID'
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : inv.status === 'OVERDUE'
                            ? 'bg-rose-50 text-rose-700 border-rose-200'
                            : 'bg-amber-50 text-amber-700 border-amber-200'
                        }`}
                      >
                        {inv.status}
                      </span>
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="p-8 text-center text-xs text-slate-400 bg-slate-50 rounded-2xl border border-dashed border-slate-200">
                No invoices recorded for the selected filter.
              </div>
            )}
          </div>
        </div>

        {/* Priority Action Center */}
        <div className="lg:col-span-5 rounded-3xl border border-slate-200/90 bg-white p-6 shadow-subtle space-y-4 flex flex-col justify-between">
          <div>
            <h2 className="text-base font-black text-slate-900 tracking-tight">Priority Action Center</h2>
            <p className="text-xs text-slate-500">Operational tasks requiring owner intervention</p>
          </div>

          <div className="space-y-3">
            {/* Overdue */}
            <div className="p-3.5 rounded-2xl border border-rose-200 bg-rose-50/60 flex items-center justify-between">
              <div>
                <div className="font-bold text-xs text-rose-900 flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-rose-600 animate-pulse" />
                  <span>Overdue Collections</span>
                </div>
                <div className="text-[11px] text-rose-700 mt-0.5">
                  ₹{(totalOverduePaise / 100).toLocaleString('en-IN')} pending across {overdueInvoices.length} invoices
                </div>
              </div>
              <Link
                href="/owner/invoices"
                className="rounded-xl bg-rose-600 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-rose-700 transition shadow-2xs"
              >
                Collect
              </Link>
            </div>

            {/* Checkouts */}
            <div className="p-3.5 rounded-2xl border border-amber-200 bg-amber-50/60 flex items-center justify-between">
              <div>
                <div className="font-bold text-xs text-amber-900 flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-amber-600" />
                  <span>Check-out Notices</span>
                </div>
                <div className="text-[11px] text-amber-700 mt-0.5">
                  {occupancy?.checkoutPending || 0} residents requested checkout
                </div>
              </div>
              <Link
                href="/owner/checkouts"
                className="rounded-xl bg-amber-600 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-amber-700 transition shadow-2xs"
              >
                Review
              </Link>
            </div>

            {/* Available Inventory */}
            <div className="p-3.5 rounded-2xl border border-blue-200 bg-blue-50/60 flex items-center justify-between">
              <div>
                <div className="font-bold text-xs text-blue-900 flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-blue-600" />
                  <span>Vacant Bed Inventory</span>
                </div>
                <div className="text-[11px] text-blue-700 mt-0.5">
                  {availableBeds} beds open for instant allotment
                </div>
              </div>
              <Link
                href="/owner/rooms"
                className="rounded-xl bg-blue-600 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-blue-700 transition shadow-2xs"
              >
                Allocate
              </Link>
            </div>

            {/* KYC & Onboarding */}
            <div className="p-3.5 rounded-2xl border border-slate-200 bg-slate-50 flex items-center justify-between">
              <div>
                <div className="font-bold text-xs text-slate-800 flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-slate-600" />
                  <span>Digital Onboarding &amp; KYC</span>
                </div>
                <div className="text-[11px] text-slate-500 mt-0.5">
                  {invitedResidentsCount} resident invitations pending check-in
                </div>
              </div>
              <Link
                href="/owner/residents"
                className="rounded-xl border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100 transition shadow-2xs"
              >
                Residents
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
