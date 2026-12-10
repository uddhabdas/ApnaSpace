'use client';

import Link from 'next/link';
import { useEffect, useState, useCallback, useMemo } from 'react';
import {
  Building2,
  Plus,
  X,
  Search,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  Sparkles,
  ArrowRight,
  MapPin,
  Bed,
  Layers,
  LayoutGrid,
  List,
  DoorClosed,
  ChevronRight,
  ShieldCheck,
} from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { CitySelect } from '@/components/city-select';
import { usePlatformCities } from '@/hooks/use-platform-cities';
import { DemoOnly } from '@/components/demo-only';

type PropertyRow = {
  id: string;
  name: string;
  displayName?: string | null;
  city: string | null;
  status: string;
  buildingCount: number;
  roomCount: number;
  bedCount: number;
  occupiedBedCount: number;
  occupancyPercent: number;
};

export default function PropertiesPage() {
  const [items, setItems] = useState<PropertyRow[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [isAuth, setIsAuth] = useState(false);
  const [demoSigningIn, setDemoSigningIn] = useState(false);

  // Filters & View State
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCity, setSelectedCity] = useState('ALL');
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');

  // Modal State
  const [showModal, setShowModal] = useState(false);
  const [name, setName] = useState('');
  const [city, setCity] = useState('');
  const [address, setAddress] = useState('');
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);
  const [createSuccess, setCreateSuccess] = useState(false);
  const { cities: platformCities } = usePlatformCities();

  const loadProperties = useCallback(async () => {
    setLoading(true);
    const token =
      typeof window !== 'undefined'
        ? localStorage.getItem('apnaspace_access_token') || undefined
        : undefined;

    if (!token) {
      setIsAuth(false);
      setItems([]);
      setLoading(false);
      return;
    }

    setIsAuth(true);
    try {
      const res = await apiFetch<PropertyRow[]>('/properties?limit=50', {
        token,
        redirectOn401: false,
      });
      if (!res.success) {
        setError(res.error?.message ?? 'Failed to load properties');
        return;
      }
      setItems(res.data);
      setError(null);
    } catch {
      setError('Unable to load properties from API.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProperties();

    const handleAuthChange = () => {
      loadProperties();
    };

    window.addEventListener('storage', handleAuthChange);
    window.addEventListener('apnaspace_auth_change', handleAuthChange);

    return () => {
      window.removeEventListener('storage', handleAuthChange);
      window.removeEventListener('apnaspace_auth_change', handleAuthChange);
    };
  }, [loadProperties]);

  const handleDemoSignIn = async () => {
    setDemoSigningIn(true);
    setError(null);
    try {
      const res = await apiFetch<{
        accessToken: string;
        user: any;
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
        if ((res.data as any).tenantId) {
          localStorage.setItem('apnaspace_active_tenant_id', (res.data as any).tenantId);
        }
        localStorage.setItem('apnaspace_user', JSON.stringify(res.data.user));
        window.dispatchEvent(new Event('apnaspace_auth_change'));
        await loadProperties();
      } else {
        setError(res.error?.message || 'Demo owner login failed');
      }
    } catch (e: any) {
      setError(e.message || 'Network error during login');
    } finally {
      setDemoSigningIn(false);
    }
  };

  const handleCreateProperty = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    setCreateError(null);
    setCreateSuccess(false);

    const token =
      typeof window !== 'undefined'
        ? localStorage.getItem('apnaspace_access_token') || undefined
        : undefined;

    const slug = name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');

    try {
      const res = await apiFetch<PropertyRow>('/properties', {
        method: 'POST',
        token,
        body: JSON.stringify({
          name,
          displayName: name,
          slug: slug || 'branch-' + Date.now(),
          city,
          address: address || 'Main Road',
        }),
        redirectOn401: false,
      });

      if (res.success && res.data) {
        setCreateSuccess(true);
        setName('');
        setCity('');
        setAddress('');
        setTimeout(() => {
          setShowModal(false);
          setCreateSuccess(false);
          loadProperties();
        }, 1000);
      } else {
        setCreateError(res.error?.message || 'Failed to create property');
      }
    } catch (err: any) {
      setCreateError(err.message || 'API unreachable');
    } finally {
      setCreating(false);
    }
  };

  // Filtered Properties & Cities
  const cities = useMemo(() => {
    const set = new Set<string>();
    items.forEach((p) => {
      if (p.city) set.add(p.city);
    });
    return Array.from(set);
  }, [items]);

  const filteredItems = useMemo(() => {
    return items.filter((p) => {
      const matchesSearch =
        p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (p.city && p.city.toLowerCase().includes(searchQuery.toLowerCase()));
      const matchesCity = selectedCity === 'ALL' || p.city === selectedCity;
      return matchesSearch && matchesCity;
    });
  }, [items, searchQuery, selectedCity]);

  // KPI Calculations
  const totalBuildings = items.reduce((sum, p) => sum + (p.buildingCount || 0), 0);
  const totalRooms = items.reduce((sum, p) => sum + (p.roomCount || 0), 0);
  const totalBeds = items.reduce((sum, p) => sum + (p.bedCount || 0), 0);
  const totalOccupied = items.reduce((sum, p) => sum + (p.occupiedBedCount || 0), 0);
  const portfolioOccupancy = totalBeds > 0 ? Math.round((totalOccupied / totalBeds) * 100) : 0;

  return (
    <main className="space-y-6 font-sans">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Properties &amp; Branches</h1>
            <span className="rounded-full bg-blue-50 text-blue-700 border border-blue-200/60 px-2.5 py-0.5 text-[11px] font-bold">
              {items.length} {items.length === 1 ? 'Branch' : 'Branches'}
            </span>
          </div>
          <p className="mt-1 text-xs sm:text-sm text-slate-500">
            Tenant-scoped hostel properties, multi-building structures, and inventory distribution
          </p>
        </div>

        {isAuth && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => loadProperties()}
              className="p-2 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-xl transition border border-slate-200 bg-white"
              title="Refresh properties"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-blue-600' : ''}`} />
            </button>
            <button
              type="button"
              className="inline-flex items-center gap-2 rounded-xl bg-blue-600 hover:bg-blue-500 px-4 py-2.5 text-xs sm:text-sm font-bold text-white shadow-sm transition"
              onClick={() => setShowModal(true)}
            >
              <Plus className="w-4 h-4" />
              <span>Add Property</span>
            </button>
          </div>
        )}
      </div>

      {/* Owner Sign-In Notice if unauthenticated */}
      {!isAuth && (
        <div className="bg-white rounded-3xl border border-slate-200 p-8 text-center max-w-md mx-auto my-12 shadow-card space-y-4">
          <div className="w-12 h-12 bg-blue-50 text-blue-600 rounded-2xl flex items-center justify-center mx-auto">
            <Building2 className="w-6 h-6" />
          </div>
          <h2 className="text-lg font-bold text-slate-900">Owner Sign-In Required</h2>
          <p className="text-xs text-slate-500">
            Sign in as a PG owner to manage branches, buildings, floor layouts, and bed allocations.
          </p>
          <div className="flex flex-col sm:flex-row justify-center gap-3 pt-2">
            <DemoOnly>
              <button
                onClick={handleDemoSignIn}
                disabled={demoSigningIn}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 text-white text-xs font-bold hover:bg-blue-500 transition shadow-sm"
              >
                <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                <span>{demoSigningIn ? 'Logging in...' : '1-Click Demo Owner'}</span>
              </button>
            </DemoOnly>
            <Link
              href="/login?role=owner"
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 text-slate-700 text-xs font-semibold hover:bg-slate-50 transition"
            >
              Sign In with Password
            </Link>
          </div>
        </div>
      )}

      {/* KPI Stat Cards */}
      {isAuth && items.length > 0 && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-subtle hover:border-blue-300 transition group">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Total Branches</span>
              <div className="w-7 h-7 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center group-hover:scale-110 transition-transform">
                <Building2 className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-2xl font-black text-slate-900">{items.length}</span>
              <span className="text-xs text-slate-400 font-medium">properties</span>
            </div>
            <div className="mt-2 text-[11px] text-slate-500">Across {cities.length || 1} distinct {cities.length === 1 ? 'city' : 'cities'}</div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-subtle hover:border-indigo-300 transition group">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Buildings &amp; Blocks</span>
              <div className="w-7 h-7 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center group-hover:scale-110 transition-transform">
                <Layers className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-2xl font-black text-slate-900">{totalBuildings}</span>
              <span className="text-xs text-slate-400 font-medium">buildings</span>
            </div>
            <div className="mt-2 text-[11px] text-slate-500">{totalRooms} managed rooms</div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-subtle hover:border-purple-300 transition group">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Total Inventory</span>
              <div className="w-7 h-7 rounded-lg bg-purple-50 text-purple-600 flex items-center justify-center group-hover:scale-110 transition-transform">
                <Bed className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-2xl font-black text-slate-900">{totalBeds}</span>
              <span className="text-xs text-slate-400 font-medium">total beds</span>
            </div>
            <div className="mt-2 text-[11px] text-slate-500">
              <span className="font-semibold text-emerald-600">{totalOccupied} occupied</span> · {totalBeds - totalOccupied} vacant
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-subtle hover:border-emerald-300 transition group">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Portfolio Occupancy</span>
              <div className="w-7 h-7 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center group-hover:scale-110 transition-transform">
                <ShieldCheck className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-2xl font-black text-emerald-600">{portfolioOccupancy}%</span>
              <span className="text-xs text-slate-400 font-medium">utilization</span>
            </div>
            <div className="mt-2 w-full bg-slate-100 rounded-full h-1.5 overflow-hidden">
              <div
                className="bg-emerald-500 h-full rounded-full transition-all duration-500"
                style={{ width: `${Math.min(portfolioOccupancy, 100)}%` }}
              />
            </div>
          </div>
        </div>
      )}

      {/* Toolbar: Search, City Filter, View Switcher */}
      {isAuth && items.length > 0 && (
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-white p-3 rounded-2xl border border-slate-200 shadow-subtle">
          <div className="flex flex-1 items-center gap-2 w-full sm:w-auto">
            <div className="relative flex-1 max-w-sm">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search branch name or city..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
              />
            </div>

            {cities.length > 0 && (
              <select
                value={selectedCity}
                onChange={(e) => setSelectedCity(e.target.value)}
                className="px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
              >
                <option value="ALL">All Cities</option>
                {cities.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            )}
          </div>

          <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl self-end sm:self-auto">
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              className={`p-1.5 rounded-lg text-xs font-semibold transition ${
                viewMode === 'grid' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500 hover:text-slate-900'
              }`}
              title="Grid Cards View"
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={`p-1.5 rounded-lg text-xs font-semibold transition ${
                viewMode === 'table' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500 hover:text-slate-900'
              }`}
              title="Table View"
            >
              <List className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {isAuth && loading && (
        <div className="p-12 text-center text-xs font-medium text-slate-400 bg-white rounded-3xl border border-slate-200">
          <RefreshCw className="w-5 h-5 animate-spin mx-auto mb-2 text-blue-600" />
          Loading your properties and building inventory…
        </div>
      )}

      {isAuth && error && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 text-amber-600" />
          <span>{error}</span>
        </div>
      )}

      {/* Empty State */}
      {isAuth && !loading && !error && items.length === 0 && (
        <div className="rounded-3xl border border-dashed border-slate-200 bg-white px-6 py-16 text-center text-sm text-slate-500">
          <div className="w-14 h-14 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mx-auto mb-3">
            <Building2 className="w-7 h-7" />
          </div>
          <p className="font-bold text-slate-800 text-base">No properties created yet</p>
          <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
            Create your first PG hostel branch to start setting up buildings, floors, rooms, and assigning residents.
          </p>
          <button
            onClick={() => setShowModal(true)}
            className="mt-5 inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 text-white text-xs font-bold shadow-sm hover:bg-blue-500 transition"
          >
            <Plus className="w-4 h-4" />
            <span>Create First Property</span>
          </button>
        </div>
      )}

      {/* Grid Cards View */}
      {isAuth && !loading && filteredItems.length > 0 && viewMode === 'grid' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredItems.map((p) => {
            const occColor =
              p.occupancyPercent >= 80
                ? 'bg-emerald-500'
                : p.occupancyPercent >= 50
                ? 'bg-blue-500'
                : 'bg-amber-500';

            return (
              <div
                key={p.id}
                className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-subtle hover:shadow-card hover:border-blue-300 transition-all duration-300 flex flex-col justify-between"
              >
                <div>
                  {/* Card Header Banner */}
                  <div className="p-5 border-b border-slate-100 bg-gradient-to-r from-slate-50 to-white">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white flex items-center justify-center font-black shadow-xs">
                          <Building2 className="w-5 h-5" />
                        </div>
                        <div>
                          <Link
                            href={`/owner/properties/${p.id}`}
                            className="font-bold text-slate-900 hover:text-blue-600 transition text-sm flex items-center gap-1 group"
                          >
                            <span>{p.name}</span>
                            <ChevronRight className="w-3.5 h-3.5 text-slate-400 group-hover:translate-x-0.5 transition-transform" />
                          </Link>
                          {p.city && (
                            <div className="flex items-center gap-1 text-[11px] text-slate-500 mt-0.5">
                              <MapPin className="w-3 h-3 text-slate-400" />
                              <span>{p.city}</span>
                            </div>
                          )}
                        </div>
                      </div>
                      <span className="rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 px-2.5 py-0.5 text-[10px] font-bold shrink-0">
                        {p.status}
                      </span>
                    </div>
                  </div>

                  {/* Metrics Row */}
                  <div className="p-5 space-y-4">
                    <div className="grid grid-cols-3 gap-2 text-center">
                      <div className="p-2.5 rounded-2xl bg-slate-50 border border-slate-100">
                        <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">Buildings</span>
                        <p className="text-sm font-bold text-slate-800 mt-0.5">{p.buildingCount}</p>
                      </div>
                      <div className="p-2.5 rounded-2xl bg-slate-50 border border-slate-100">
                        <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">Rooms</span>
                        <p className="text-sm font-bold text-slate-800 mt-0.5">{p.roomCount}</p>
                      </div>
                      <div className="p-2.5 rounded-2xl bg-slate-50 border border-slate-100">
                        <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">Beds</span>
                        <p className="text-sm font-bold text-slate-800 mt-0.5">{p.bedCount}</p>
                      </div>
                    </div>

                    {/* Occupancy Bar */}
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-slate-500 font-medium">Occupancy</span>
                        <span className="font-bold text-slate-900">
                          {p.occupancyPercent}% ({p.occupiedBedCount}/{p.bedCount})
                        </span>
                      </div>
                      <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                        <div
                          className={`${occColor} h-full rounded-full transition-all duration-500`}
                          style={{ width: `${Math.min(p.occupancyPercent, 100)}%` }}
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Card Action Footer */}
                <div className="px-5 py-3.5 bg-slate-50/70 border-t border-slate-100 flex items-center justify-between gap-2">
                  <Link
                    href={`/owner/rooms?propertyId=${p.id}`}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-600 hover:text-blue-800 transition"
                  >
                    <DoorClosed className="w-3.5 h-3.5" />
                    <span>Manage Rooms</span>
                  </Link>

                  <Link
                    href={`/owner/occupancy`}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-600 hover:text-slate-900 transition"
                  >
                    <span>Occupancy</span>
                    <ArrowRight className="w-3 h-3" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Table View */}
      {isAuth && !loading && filteredItems.length > 0 && viewMode === 'table' && (
        <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-subtle">
          <table className="min-w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
              <tr>
                <th className="px-5 py-3.5 font-bold">Property Name</th>
                <th className="px-4 py-3.5 font-bold">City</th>
                <th className="px-4 py-3.5 font-bold">Status</th>
                <th className="px-4 py-3.5 font-bold text-center">Buildings</th>
                <th className="px-4 py-3.5 font-bold text-center">Rooms</th>
                <th className="px-4 py-3.5 font-bold text-center">Beds</th>
                <th className="px-5 py-3.5 font-bold">Occupancy</th>
                <th className="px-5 py-3.5 font-bold text-right">Quick Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredItems.map((p) => (
                <tr key={p.id} className="hover:bg-slate-50/70 transition">
                  <td className="px-5 py-4">
                    <Link
                      className="font-bold text-blue-600 hover:text-blue-800 flex items-center gap-2"
                      href={`/owner/properties/${p.id}`}
                    >
                      <div className="w-7 h-7 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                        <Building2 className="w-4 h-4" />
                      </div>
                      <span>{p.name}</span>
                    </Link>
                  </td>
                  <td className="px-4 py-4 text-slate-600 font-medium">{p.city ?? '—'}</td>
                  <td className="px-4 py-4">
                    <span className="rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 px-2.5 py-0.5 text-[10px] font-bold">
                      {p.status}
                    </span>
                  </td>
                  <td className="px-4 py-4 text-center font-semibold text-slate-700">{p.buildingCount}</td>
                  <td className="px-4 py-4 text-center font-semibold text-slate-700">{p.roomCount}</td>
                  <td className="px-4 py-4 text-center font-semibold text-slate-700">{p.bedCount}</td>
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-2">
                      <div className="w-20 bg-slate-100 rounded-full h-2 overflow-hidden">
                        <div
                          className="bg-emerald-500 h-full rounded-full"
                          style={{ width: `${Math.min(p.occupancyPercent, 100)}%` }}
                        />
                      </div>
                      <span className="text-[11px] font-bold text-slate-800">
                        {p.occupancyPercent}% ({p.occupiedBedCount}/{p.bedCount})
                      </span>
                    </div>
                  </td>
                  <td className="px-5 py-4 text-right">
                    <Link
                      href={`/owner/rooms?propertyId=${p.id}`}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50 hover:text-blue-600 transition shadow-2xs"
                    >
                      Manage
                      <ArrowRight className="w-3 h-3" />
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Create Property Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs" onClick={() => setShowModal(false)} />
          <div className="relative w-full max-w-md bg-white rounded-3xl border border-slate-200 p-6 shadow-2xl z-10 space-y-4 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center font-bold">
                  <Building2 className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">Add New Property</h3>
                  <p className="text-[11px] text-slate-500">Create a new PG hostel branch or campus</p>
                </div>
              </div>
              <button
                onClick={() => setShowModal(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {createSuccess && (
              <div className="p-3 bg-emerald-50 text-emerald-800 rounded-xl text-xs font-semibold flex items-center gap-2 border border-emerald-200">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>Property created successfully!</span>
              </div>
            )}

            {createError && (
              <div className="p-3 bg-rose-50 text-rose-800 rounded-xl text-xs font-semibold flex items-center gap-2 border border-rose-200">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                <span>{createError}</span>
              </div>
            )}

            <form onSubmit={handleCreateProperty} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Property / Branch Name</label>
                <input
                  type="text"
                  placeholder="e.g. Green Valley Residency"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">City</label>
                <CitySelect
                  required
                  value={city}
                  onChange={setCity}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Street Address</label>
                <input
                  type="text"
                  placeholder="e.g. Plot 42, Hitech City Main Road, Madhapur"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="px-4 py-2 text-xs font-bold text-white bg-blue-600 hover:bg-blue-500 rounded-xl transition shadow-sm disabled:opacity-75"
                >
                  {creating ? 'Creating...' : 'Create Property'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}
