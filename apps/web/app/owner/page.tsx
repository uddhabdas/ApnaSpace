'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import Link from 'next/link';
import {
  Bed,
  CheckCircle2,
  DoorOpen,
  IndianRupee,
  Plus,
  RefreshCw,
  AlertCircle,
} from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { isDemoLoginEnabled } from '@/lib/demo';
import { PageHeader } from '@/components/ui/PageHeader';
import { Button } from '@/components/ui/Button';
import { Select } from '@/components/ui/Select';
import { LoadingState } from '@/components/ui/LoadingState';
import { DashboardStatCard } from '@/components/owner/DashboardStatCard';
import { OccupancyOverview } from '@/components/owner/OccupancyOverview';
import { RecentActivity, type ActivityItem } from '@/components/owner/RecentActivity';
import { RecentResidents, type RecentResidentRow } from '@/components/owner/RecentResidents';
import {
  UpcomingCheckouts,
  type UpcomingCheckoutItem,
} from '@/components/owner/UpcomingCheckouts';

type PropertyItem = {
  id: string;
  name: string;
  displayName: string;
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
    residentId?: string;
    resident?: {
      id?: string;
      profile?: { fullName: string | null };
      mobile?: string;
    };
  };
};

type CheckoutItem = {
  id: string;
  status: string;
  requestedDate?: string | null;
  expectedCheckoutDate?: string | null;
  stay?: {
    propertyId?: string;
    resident?: {
      profile?: { fullName?: string | null };
      mobile?: string;
    };
    bed?: {
      label?: string;
      room?: { number?: string };
    };
  };
};

export default function OwnerDashboardPage() {
  const [properties, setProperties] = useState<PropertyItem[]>([]);
  const [occupancy, setOccupancy] = useState<OccupancyData | null>(null);
  const [residents, setResidents] = useState<ResidentItem[]>([]);
  const [invoices, setInvoices] = useState<InvoiceItem[]>([]);
  const [checkouts, setCheckouts] = useState<CheckoutItem[]>([]);

  const [selectedProperty, setSelectedProperty] = useState<string>('all');
  const [selectedCycle, setSelectedCycle] = useState<'current' | 'last' | 'all'>('current');
  const [loading, setLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [demoSigningIn, setDemoSigningIn] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [hasToken, setHasToken] = useState(true);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem('apnaspace_active_property_id');
      if (stored) setSelectedProperty(stored);
    }
    const handlePropChange = (e: Event) => {
      const detail = (e as CustomEvent).detail;
      if (detail?.id) setSelectedProperty(detail.id);
    };
    window.addEventListener('apnaspace_property_change', handlePropChange);
    return () => window.removeEventListener('apnaspace_property_change', handlePropChange);
  }, []);

  const fetchDashboardData = useCallback(async (propertyFilter = selectedProperty) => {
    setLoading(true);
    setErrorMessage(null);

    const token =
      typeof window !== 'undefined'
        ? localStorage.getItem('apnaspace_access_token') || undefined
        : undefined;

    if (!token) {
      setHasToken(false);
      setLoading(false);
      return;
    }
    setHasToken(true);

    try {
      const occUrl =
        propertyFilter && propertyFilter !== 'all'
          ? `/occupancy?propertyId=${encodeURIComponent(propertyFilter)}`
          : '/occupancy';

      const resUrl =
        propertyFilter && propertyFilter !== 'all'
          ? `/residents?propertyId=${encodeURIComponent(propertyFilter)}&limit=100`
          : '/residents?limit=100';

      const [resProps, resOcc, resRes, resInv, resCo] = await Promise.all([
        apiFetch<PropertyItem[]>('/properties?limit=50', { token, redirectOn401: false }),
        apiFetch<OccupancyData>(occUrl, { token, redirectOn401: false }),
        apiFetch<ResidentItem[]>(resUrl, { token, redirectOn401: false }),
        apiFetch<InvoiceItem[]>('/invoices?limit=100', { token, redirectOn401: false }),
        apiFetch<CheckoutItem[]>('/checkouts?limit=25', { token, redirectOn401: false }),
      ]);

      if (resProps.success && resProps.data) setProperties(resProps.data);
      if (resOcc.success && resOcc.data) setOccupancy(resOcc.data);
      if (resRes.success && resRes.data) setResidents(resRes.data);
      if (resInv.success && resInv.data) setInvoices(resInv.data);
      if (resCo.success && Array.isArray(resCo.data)) setCheckouts(resCo.data);
    } catch {
      setErrorMessage('Unable to load live dashboard statistics.');
    } finally {
      setLoading(false);
      setIsRefreshing(false);
    }
  }, [selectedProperty]);

  useEffect(() => {
    void fetchDashboardData(selectedProperty);
    const handleAuth = () => void fetchDashboardData(selectedProperty);
    window.addEventListener('storage', handleAuth);
    window.addEventListener('apnaspace_auth_change', handleAuth);
    return () => {
      window.removeEventListener('storage', handleAuth);
      window.removeEventListener('apnaspace_auth_change', handleAuth);
    };
  }, [fetchDashboardData, selectedProperty]);

  const handleDemoSignIn = async () => {
    setDemoSigningIn(true);
    setErrorMessage(null);
    try {
      const res = await apiFetch<{ accessToken: string; user: any; roles?: string[] }>('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ identifier: 'owner@demo-a.example', password: 'Password123!' }),
        redirectOn401: false,
      });
      if (res.success && res.data?.accessToken) {
        localStorage.setItem('apnaspace_access_token', res.data.accessToken);
        localStorage.setItem('apnaspace_user', JSON.stringify(res.data.user));
        if (res.data.roles) localStorage.setItem('apnaspace_roles', JSON.stringify(res.data.roles));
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

  const greeting = useMemo(() => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 17) return 'Good afternoon';
    return 'Good evening';
  }, []);

  const currentProperty = useMemo(
    () => (selectedProperty === 'all' ? null : properties.find((p) => p.id === selectedProperty) || null),
    [properties, selectedProperty],
  );

  const filteredInvoices = useMemo(() => {
    let list = invoices;
    if (selectedProperty !== 'all') {
      list = list.filter((inv) => inv.stay?.propertyId === selectedProperty);
    }
    if (selectedCycle === 'current') {
      const now = new Date();
      const ym = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
      list = list.filter((inv) => {
        const d = inv.dueDate || inv.createdAt;
        return d ? d.startsWith(ym) : true;
      });
    } else if (selectedCycle === 'last') {
      const now = new Date();
      now.setMonth(now.getMonth() - 1);
      const ym = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
      list = list.filter((inv) => {
        const d = inv.dueDate || inv.createdAt;
        return d ? d.startsWith(ym) : true;
      });
    }
    return list;
  }, [invoices, selectedProperty, selectedCycle]);

  const pendingInvoices = filteredInvoices.filter(
    (inv) => inv.status !== 'PAID' && inv.status !== 'CANCELLED',
  );
  const pendingRentPaise = pendingInvoices.reduce(
    (sum, inv) => sum + Math.max(0, (inv.totalPaise || 0) - (inv.paidPaise || 0)),
    0,
  );

  const totalBeds =
    occupancy?.totalBeds ??
    (currentProperty ? currentProperty.bedCount : properties.reduce((acc, p) => acc + p.bedCount, 0));
  const occupiedBeds =
    occupancy?.occupied ??
    (currentProperty
      ? currentProperty.occupiedBedCount
      : properties.reduce((acc, p) => acc + p.occupiedBedCount, 0));
  const maintenanceBeds = occupancy?.maintenance ?? 0;
  const availableBeds =
    occupancy?.available ?? Math.max(0, totalBeds - occupiedBeds - maintenanceBeds);
  const occupancyPct = totalBeds > 0 ? Math.round((occupiedBeds / totalBeds) * 100) : 0;

  // Build Recent Activity from real invoices, residents, checkouts
  const activityItems: ActivityItem[] = useMemo(() => {
    const list: ActivityItem[] = [];
    filteredInvoices
      .filter((i) => i.status === 'PAID')
      .slice(0, 2)
      .forEach((inv) => {
        const rName = inv.stay?.resident?.profile?.fullName || 'Resident';
        list.push({
          id: `inv-${inv.id}`,
          type: 'payment',
          title: 'Rent payment received',
          subtitle: `${rName} • ₹${Math.round((inv.paidPaise || inv.totalPaise) / 100).toLocaleString('en-IN')}`,
          timestamp: inv.createdAt ? new Date(inv.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }) : undefined,
        });
      });

    residents.slice(0, 2).forEach((res) => {
      list.push({
        id: `res-${res.id}`,
        type: 'resident',
        title: 'New resident added',
        subtitle: `${res.fullName || res.mobile} • ${res.propertyName || 'PG Property'}${res.roomNumber ? ` / R${res.roomNumber}` : ''}`,
        timestamp: res.createdAt ? new Date(res.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }) : undefined,
      });
    });

    checkouts.slice(0, 1).forEach((co) => {
      const rName = co.stay?.resident?.profile?.fullName || 'Resident';
      list.push({
        id: `co-${co.id}`,
        type: 'checkout',
        title: 'Checkout activity',
        subtitle: `${rName} • Room ${co.stay?.bed?.room?.number || '—'}`,
      });
    });

    return list.slice(0, 4);
  }, [filteredInvoices, residents, checkouts]);

  // Build Recent Residents table rows
  const recentResidentRows: RecentResidentRow[] = useMemo(() => {
    const invoiceByResident = new Map<string, InvoiceItem>();
    filteredInvoices.forEach((inv) => {
      const rid = inv.stay?.residentId || inv.stay?.resident?.id;
      if (rid && !invoiceByResident.has(rid)) {
        invoiceByResident.set(rid, inv);
      }
    });

    return residents.slice(0, 5).map((r) => {
      const inv = invoiceByResident.get(r.id);
      return {
        id: r.id,
        name: r.fullName || r.mobile || 'Resident',
        propertyRoom: `${r.propertyName || 'Property'}${r.roomNumber ? ` / R${r.roomNumber}` : ''}`,
        monthlyRent: inv ? `₹${Math.round(inv.totalPaise / 100).toLocaleString('en-IN')}` : undefined,
        paymentStatus: inv?.status || (r.lifecycleStatus === 'ACTIVE' ? 'PAID' : 'PENDING'),
      };
    });
  }, [residents, filteredInvoices]);

  // Build Upcoming Checkouts
  const upcomingCheckoutItems: UpcomingCheckoutItem[] = useMemo(() => {
    return checkouts
      .filter((c) => c.status !== 'COMPLETED' && c.status !== 'CANCELLED')
      .filter((c) => selectedProperty === 'all' || c.stay?.propertyId === selectedProperty)
      .slice(0, 4)
      .map((c) => ({
        id: c.id,
        residentName: c.stay?.resident?.profile?.fullName || c.stay?.resident?.mobile || 'Resident',
        roomLabel: `Room ${c.stay?.bed?.room?.number || '—'}`,
        checkoutDate: c.expectedCheckoutDate || c.requestedDate
          ? new Date(c.expectedCheckoutDate || c.requestedDate || '').toLocaleDateString('en-IN', {
              day: 'numeric',
              month: 'short',
              year: 'numeric',
            })
          : 'Pending',
      }));
  }, [checkouts, selectedProperty]);

  if (!hasToken && !loading) {
    return (
      <div className="max-w-lg mx-auto py-12">
        <div className="bg-white rounded-3xl border border-surface-border/90 p-8 text-center space-y-5 shadow-card-hover relative overflow-hidden">
          <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-brand via-blue-500 to-indigo-500" />
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-brand-50 to-blue-100 text-brand border border-brand-100 flex items-center justify-center mx-auto shadow-subtle">
            <Bed className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-xl font-extrabold text-ink tracking-tight">Sign in to Owner Portal</h2>
            <p className="text-xs sm:text-sm text-ink-muted mt-1.5 leading-relaxed">
              Authenticate with your PG Owner account to view live occupancy, residents, and rent collections.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
            <Link href="/login?role=owner">
              <Button>Sign In</Button>
            </Link>
            {isDemoLoginEnabled() && (
              <Button variant="secondary" loading={demoSigningIn} onClick={handleDemoSignIn}>
                1-Click Demo Owner Sign-In
              </Button>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Owner Dashboard"
        subtitle={`${greeting}, here's your ${currentProperty ? currentProperty.name : 'property portfolio'} overview.`}
        actions={
          <>
            <div className="w-40">
              <Select
                aria-label="Billing cycle"
                value={selectedCycle}
                onChange={(e) => setSelectedCycle(e.target.value as 'current' | 'last' | 'all')}
              >
                <option value="current">This Month</option>
                <option value="last">Last Month</option>
                <option value="all">All Time</option>
              </Select>
            </div>
            <Button
              variant="outline"
              size="icon"
              onClick={() => {
                setIsRefreshing(true);
                void fetchDashboardData(selectedProperty);
              }}
              aria-label="Refresh dashboard"
              title="Refresh"
            >
              <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`} />
            </Button>
            <Link href="/owner/residents?action=add">
              <Button leftIcon={<Plus className="w-4 h-4" />}>Add Resident</Button>
            </Link>
          </>
        }
      />

      {errorMessage && (
        <div className="flex items-center gap-2.5 p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      {loading ? (
        <LoadingState label="Loading Owner Dashboard..." />
      ) : (
        <>
          {/* Portfolio Summary Strip */}
          <div className="rounded-2xl bg-navy p-5 sm:p-6 text-white shadow-card border border-navy-800">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div className="space-y-1">
                <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-md bg-white/10 text-[11px] font-medium text-blue-100">
                  <span className="w-1.5 h-1.5 rounded-full bg-status-available" />
                  <span>{currentProperty ? currentProperty.name : `${properties.length} Active Properties`}</span>
                </div>
                <h2 className="text-lg sm:text-xl font-bold tracking-tight">
                  {occupancyPct}% Portfolio Occupancy
                </h2>
                <p className="text-xs text-slate-300">
                  {occupiedBeds} of {totalBeds} beds occupied • {availableBeds} ready for move-in
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <Link
                  href="/owner/occupancy"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[10px] bg-white/10 hover:bg-white/15 border border-white/15 text-xs font-semibold text-white transition"
                >
                  <span>Live Bed Map</span>
                </Link>
                <Link
                  href="/owner/invoices"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[10px] bg-brand hover:bg-brand-dark text-white text-xs font-semibold shadow-subtle transition"
                >
                  <span>Collect Rent</span>
                </Link>
              </div>
            </div>
          </div>

          {/* 4 Summary KPI Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <DashboardStatCard
              label="Total Beds"
              value={totalBeds}
              subtext={`Across ${currentProperty ? '1 property' : `${properties.length} properties`}`}
              icon={Bed}
              tone="brand"
              href="/owner/rooms"
            />
            <DashboardStatCard
              label="Occupied"
              value={occupiedBeds}
              subtext={`${occupancyPct}% occupancy`}
              icon={CheckCircle2}
              tone="info"
              href="/owner/occupancy"
            />
            <DashboardStatCard
              label="Available"
              value={availableBeds}
              subtext="Ready for allocation"
              icon={DoorOpen}
              tone="success"
              href="/owner/occupancy"
            />
            <DashboardStatCard
              label="Pending Rent"
              value={`₹${Math.round(pendingRentPaise / 100).toLocaleString('en-IN')}`}
              subtext={`From ${pendingInvoices.length} invoice${pendingInvoices.length === 1 ? '' : 's'}`}
              icon={IndianRupee}
              tone="warning"
              href="/owner/invoices"
            />
          </div>

          {/* Occupancy Overview & Recent Activity */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-7">
              <OccupancyOverview
                totalBeds={totalBeds}
                occupied={occupiedBeds}
                available={availableBeds}
                maintenance={maintenanceBeds}
              />
            </div>
            <div className="lg:col-span-5">
              <RecentActivity items={activityItems} />
            </div>
          </div>

          {/* Recent Residents & Upcoming Check-outs */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-7">
              <RecentResidents residents={recentResidentRows} />
            </div>
            <div className="lg:col-span-5">
              <UpcomingCheckouts items={upcomingCheckoutItems} />
            </div>
          </div>
        </>
      )}
    </div>
  );
}
