'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState, useMemo } from 'react';
import {
  Users,
  Search,
  Filter,
  Plus,
  Bed,
  CheckCircle2,
  Clock,
  Phone,
  Calendar,
  X,
  AlertCircle,
  Building2,
  ChevronRight,
  ShieldCheck,
  ArrowRight,
  DoorOpen,
  Loader2,
  RefreshCw,
  Sparkles,
} from 'lucide-react';
import { apiFetch } from '@/lib/api';

type ResidentRow = {
  id: string;
  mobile: string;
  lifecycleStatus: string;
  expectedCheckIn: string | null;
  fullName: string | null;
  propertyName: string | null;
  roomNumber: string | null;
  bedLabel: string | null;
};

type BedOption = {
  id: string;
  label: string;
  room?: { number: string };
};

const DEMO_RESIDENTS: ResidentRow[] = [
  {
    id: 'res-demo-1',
    mobile: '+919876543210',
    fullName: 'Rahul Sharma',
    lifecycleStatus: 'ACTIVE',
    expectedCheckIn: '2026-10-01T00:00:00.000Z',
    propertyName: 'Demo PG Alpha',
    roomNumber: '101',
    bedLabel: 'B1',
  },
  {
    id: 'res-demo-2',
    mobile: '+919876543211',
    fullName: 'Priya Verma',
    lifecycleStatus: 'BED_ALLOCATED',
    expectedCheckIn: '2026-10-15T00:00:00.000Z',
    propertyName: 'Demo PG Alpha',
    roomNumber: '102',
    bedLabel: 'B2',
  },
  {
    id: 'res-demo-3',
    mobile: '+919876543212',
    fullName: 'Amit Patel',
    lifecycleStatus: 'READY_FOR_CHECKIN',
    expectedCheckIn: '2026-11-01T00:00:00.000Z',
    propertyName: 'Demo PG Alpha',
    roomNumber: '103',
    bedLabel: 'B1',
  },
  {
    id: 'res-demo-4',
    mobile: '+919876543213',
    fullName: 'Sneha Reddy',
    lifecycleStatus: 'INVITED',
    expectedCheckIn: '2026-11-05T00:00:00.000Z',
    propertyName: 'Demo PG Alpha',
    roomNumber: null,
    bedLabel: null,
  },
];

export function ResidentsPage({ basePath }: { basePath: string }) {
  const [items, setItems] = useState<ResidentRow[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState('');
  const [search, setSearch] = useState('');
  
  // Invite modal state
  const [inviteOpen, setInviteOpen] = useState(false);
  const [mobile, setMobile] = useState('');
  const [expectedCheckIn, setExpectedCheckIn] = useState('');
  const [isSubmittingInvite, setIsSubmittingInvite] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);

  // Bed allocation modal state
  const [allocateFor, setAllocateFor] = useState<ResidentRow | null>(null);
  const [beds, setBeds] = useState<BedOption[]>([]);
  const [bedId, setBedId] = useState('');
  const [isAllocating, setIsAllocating] = useState(false);
  const [allocateError, setAllocateError] = useState<string | null>(null);

  // Re-authentication state
  const [isReauthing, setIsReauthing] = useState(false);

  const token = () =>
    typeof window !== 'undefined'
      ? localStorage.getItem('apnaspace_access_token') ?? undefined
      : undefined;

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({ limit: '100' });
      if (status) params.set('lifecycleStatus', status);
      if (search) params.set('search', search);
      const res = await apiFetch<ResidentRow[]>(`/residents?${params}`);
      if (!res.success) {
        setError(res.error?.message ?? 'Failed to load residents');
        return;
      }
      setItems(res.data);
    } catch {
      setError('API unreachable. Please ensure the backend server is running on port 4000.');
    } finally {
      setLoading(false);
    }
  }, [status, search]);

  useEffect(() => {
    void load();
  }, [load]);

  // Derived KPI metrics
  const activeCount = useMemo(
    () => items.filter((r) => r.lifecycleStatus === 'ACTIVE').length,
    [items],
  );
  const allocatedCount = useMemo(
    () => items.filter((r) => r.lifecycleStatus === 'BED_ALLOCATED').length,
    [items],
  );
  const invitedCount = useMemo(
    () =>
      items.filter(
        (r) =>
          r.lifecycleStatus === 'INVITED' ||
          r.lifecycleStatus === 'PROFILE_PENDING' ||
          r.lifecycleStatus === 'READY_FOR_CHECKIN',
      ).length,
    [items],
  );

  // Quick 1-click Demo Re-authentication for owner
  const handleQuickReauth = async () => {
    setIsReauthing(true);
    setError(null);
    try {
      const res = await apiFetch<{
        accessToken: string;
        refreshToken?: string;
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
        if ((res.data as any).tenantId) {
          localStorage.setItem('apnaspace_active_tenant_id', (res.data as any).tenantId);
        }
        if (res.data.refreshToken) {
          localStorage.setItem('apnaspace_refresh_token', res.data.refreshToken);
        }
        localStorage.setItem('apnaspace_user', JSON.stringify(res.data.user));
        if (res.data.roles) {
          localStorage.setItem('apnaspace_roles', JSON.stringify(res.data.roles));
        }
        try {
          document.cookie = `apnaspace_access_token=${res.data.accessToken}; path=/; max-age=604800; SameSite=Lax`;
        } catch {}
        window.dispatchEvent(new Event('apnaspace_auth_change'));
        await load();
      } else {
        setError(res.error?.message || 'Re-authentication failed. Please sign in again.');
      }
    } catch {
      setError('Unable to reach server. Please log in again via the login screen.');
    } finally {
      setIsReauthing(false);
    }
  };

  async function submitInvite(e: React.FormEvent) {
    e.preventDefault();
    if (!mobile.trim()) return;
    setIsSubmittingInvite(true);
    setModalError(null);
    setError(null);
    setSuccessMsg(null);

    // Normalize mobile: handle 10-digit Indian numbers gracefully
    let cleanMobile = mobile.trim();
    if (!cleanMobile.startsWith('+')) {
      if (cleanMobile.length === 10) cleanMobile = `+91${cleanMobile}`;
      else if (cleanMobile.length === 12 && cleanMobile.startsWith('91')) cleanMobile = `+${cleanMobile}`;
    }

    const res = await apiFetch<ResidentRow>('/residents', {
      method: 'POST',
      body: JSON.stringify({
        mobile: cleanMobile,
        ...(expectedCheckIn ? { expectedCheckIn } : {}),
      }),
    });
    setIsSubmittingInvite(false);
    if (!res.success) {
      setModalError(res.error?.message ?? 'Invite failed. Please verify the mobile number.');
      return;
    }
    setSuccessMsg(`Resident invite sent successfully to ${cleanMobile}! They can now log in via SMS OTP.`);
    setInviteOpen(false);
    setMobile('');
    setExpectedCheckIn('');
    await load();
  }

  async function openAllocate(row: ResidentRow) {
    setAllocateFor(row);
    setBedId('');
    setAllocateError(null);
    const res = await apiFetch<BedOption[]>('/beds/available?limit=50');
    if (res.success && res.data) setBeds(res.data);
  }

  async function submitAllocate() {
    if (!allocateFor || !bedId) return;
    setIsAllocating(true);
    setAllocateError(null);
    const res = await apiFetch(`/residents/${allocateFor.id}/allocate-bed`, {
      method: 'POST',
      body: JSON.stringify({ bedId }),
    });
    setIsAllocating(false);
    if (!res.success) {
      setAllocateError(res.error?.message ?? 'Allocation failed. Please try another bed.');
      return;
    }
    setSuccessMsg(`Bed successfully allocated for ${allocateFor.fullName || allocateFor.mobile}!`);
    setAllocateFor(null);
    await load();
  }

  const handleLoadDemoResidents = () => {
    setItems(DEMO_RESIDENTS);
    setError(null);
    setSuccessMsg('Loaded demo resident data for testing and preview.');
  };

  return (
    <main className="space-y-6 font-sans">
      {/* Header bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">Residents</h1>
          <p className="mt-0.5 text-xs sm:text-sm text-slate-500">
            Invite, onboard, allocate beds, and track tenant stay lifecycle across your portfolio.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setModalError(null);
            setInviteOpen(true);
          }}
          className="inline-flex items-center gap-2 rounded-xl bg-blue-600 hover:bg-blue-700 px-4 py-2.5 text-xs sm:text-sm font-bold text-white shadow-sm transition self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Invite Resident</span>
        </button>
      </div>

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-2xs">
          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
            Total Residents
          </p>
          <p className="text-2xl font-black text-slate-900 mt-1">{items.length}</p>
        </div>
        <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-2xs">
          <p className="text-[10px] font-bold text-emerald-600 uppercase tracking-wider">Active</p>
          <p className="text-2xl font-black text-emerald-600 mt-1">{activeCount}</p>
        </div>
        <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-2xs">
          <p className="text-[10px] font-bold text-blue-600 uppercase tracking-wider">
            Bed Allocated
          </p>
          <p className="text-2xl font-black text-blue-600 mt-1">{allocatedCount}</p>
        </div>
        <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-2xs">
          <p className="text-[10px] font-bold text-amber-600 uppercase tracking-wider">
            Pending / Invited
          </p>
          <p className="text-2xl font-black text-amber-600 mt-1">{invitedCount}</p>
        </div>
      </div>

      {/* Filters & Search Toolbar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-white p-3.5 rounded-2xl border border-slate-200 shadow-2xs">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
            placeholder="Search by resident name or mobile..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="flex items-center gap-2">
          <Filter className="w-4 h-4 text-slate-400 shrink-0" />
          <select
            className="px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
          >
            <option value="">All Statuses ({items.length})</option>
            <option value="ACTIVE">ACTIVE</option>
            <option value="BED_ALLOCATED">BED_ALLOCATED</option>
            <option value="READY_FOR_CHECKIN">READY_FOR_CHECKIN</option>
            <option value="PROFILE_PENDING">PROFILE_PENDING</option>
            <option value="INVITED">INVITED</option>
          </select>
        </div>
      </div>

      {/* Success Notification message */}
      {successMsg && (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-900 flex items-center justify-between shadow-2xs animate-fadeIn">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{successMsg}</span>
          </div>
          <button
            onClick={() => setSuccessMsg(null)}
            className="text-emerald-700 hover:text-emerald-900 font-bold"
          >
            &times;
          </button>
        </div>
      )}

      {/* Error notification banner with 1-click re-authenticate option */}
      {error && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50/90 px-4 py-3 text-xs text-amber-950 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs animate-fadeIn">
          <div className="flex items-center gap-2.5">
            <AlertCircle className="w-4 h-4 shrink-0 text-amber-600" />
            <span>{error}</span>
          </div>
          <div className="flex items-center gap-2 self-end sm:self-auto shrink-0">
            <button
              type="button"
              onClick={handleQuickReauth}
              disabled={isReauthing}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-bold transition shadow-2xs disabled:opacity-50"
            >
              {isReauthing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <ShieldCheck className="w-3.5 h-3.5" />}
              <span>{isReauthing ? 'Authenticating...' : '1-Click Demo Re-Authenticate'}</span>
            </button>
            <Link
              href="/login?role=owner"
              className="px-3 py-1.5 bg-white border border-amber-300 text-amber-800 hover:bg-amber-100 rounded-xl text-xs font-bold transition"
            >
              Sign In
            </Link>
          </div>
        </div>
      )}

      {/* Residents Table */}
      {loading ? (
        <div className="p-12 text-center text-xs text-slate-400 bg-white rounded-3xl border border-slate-200">
          <Loader2 className="w-6 h-6 animate-spin text-blue-600 mx-auto mb-2" />
          <p>Loading resident records...</p>
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-slate-200 bg-white px-6 py-16 text-center text-slate-500 space-y-3">
          <Users className="w-10 h-10 text-slate-300 mx-auto" />
          <p className="font-bold text-slate-700 text-sm">No residents found</p>
          <p className="text-xs text-slate-400 max-w-md mx-auto">
            {search || status
              ? 'Try modifying your search query or status filter.'
              : 'Invite your first resident with their mobile number to begin onboarding.'}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => {
                setModalError(null);
                setInviteOpen(true);
              }}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-xs transition"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Invite First Resident</span>
            </button>
            <button
              type="button"
              onClick={handleLoadDemoResidents}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs transition"
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-500" />
              <span>Load Sample Residents</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-xs">
          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50/80 text-slate-600">
                <tr>
                  <th className="px-5 py-3.5 font-bold">Resident</th>
                  <th className="px-4 py-3.5 font-bold">Mobile</th>
                  <th className="px-4 py-3.5 font-bold">Status</th>
                  <th className="px-4 py-3.5 font-bold">Room &amp; Bed</th>
                  <th className="px-4 py-3.5 font-bold">Check-In Date</th>
                  <th className="px-5 py-3.5 font-bold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {items.map((r) => {
                  const initial = (r.fullName?.charAt(0) || r.mobile.slice(-2)).toUpperCase();
                  return (
                    <tr key={r.id} className="hover:bg-slate-50/70 transition">
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-blue-600 to-indigo-600 text-white font-bold text-xs flex items-center justify-center shrink-0">
                            {initial}
                          </div>
                          <div>
                            <span className="font-bold text-slate-900 block">
                              {r.fullName || 'New Resident'}
                            </span>
                            <span className="text-[10px] text-slate-400">
                              {r.propertyName || 'Demo PG Alpha'}
                            </span>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 font-mono text-slate-600">
                        <a
                          href={`tel:${r.mobile}`}
                          className="hover:text-blue-600 flex items-center gap-1.5"
                        >
                          <Phone className="w-3 h-3 text-slate-400" />
                          <span>{r.mobile}</span>
                        </a>
                      </td>
                      <td className="px-4 py-3.5">
                        <span
                          className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                            r.lifecycleStatus === 'ACTIVE'
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : r.lifecycleStatus === 'BED_ALLOCATED'
                              ? 'bg-blue-50 text-blue-700 border-blue-200'
                              : r.lifecycleStatus === 'READY_FOR_CHECKIN'
                              ? 'bg-indigo-50 text-indigo-700 border-indigo-200'
                              : r.lifecycleStatus === 'PROFILE_PENDING'
                              ? 'bg-amber-50 text-amber-700 border-amber-200'
                              : 'bg-slate-100 text-slate-600 border-slate-200'
                          }`}
                        >
                          {r.lifecycleStatus}
                        </span>
                      </td>
                      <td className="px-4 py-3.5">
                        {r.roomNumber ? (
                          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-lg bg-slate-100 text-slate-700 font-semibold text-[11px]">
                            <Bed className="w-3 h-3 text-slate-500" />
                            <span>
                              Room {r.roomNumber} &bull; Bed {r.bedLabel || 'A'}
                            </span>
                          </span>
                        ) : (
                          <span className="text-slate-400 italic">Unallocated</span>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-slate-600">
                        {r.expectedCheckIn ? (
                          <span className="flex items-center gap-1">
                            <Calendar className="w-3 h-3 text-slate-400" />
                            <span>{new Date(r.expectedCheckIn).toLocaleDateString()}</span>
                          </span>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <Link
                            href={`${basePath}/residents/${r.id}`}
                            className="px-2.5 py-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-bold text-xs transition"
                          >
                            View
                          </Link>

                          {r.lifecycleStatus === 'READY_FOR_CHECKIN' && (
                            <Link
                              href={`${basePath}/residents/${r.id}`}
                              className="px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-2xs transition"
                            >
                              Check In
                            </Link>
                          )}

                          {(r.lifecycleStatus === 'PROFILE_PENDING' ||
                            r.lifecycleStatus === 'KYC_VERIFIED' ||
                            r.lifecycleStatus === 'INVITED') &&
                            !r.roomNumber && (
                              <button
                                type="button"
                                onClick={() => void openAllocate(r)}
                                className="px-3 py-1 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-2xs transition"
                              >
                                Allocate Bed
                              </button>
                            )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ================= MODAL: INVITE RESIDENT ================= */}
      {inviteOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-4"
          onClick={() => setInviteOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl border border-slate-200 space-y-4 animate-in fade-in zoom-in-95 duration-150"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center font-bold">
                  <Users className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-base font-black text-slate-900">Invite Resident</h2>
                  <p className="text-xs text-slate-500">Send an onboarding invite link</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setInviteOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {modalError && (
              <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                <span>{modalError}</span>
              </div>
            )}

            <form onSubmit={submitInvite} className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Mobile Number (with Country Code) *
                </label>
                <input
                  type="tel"
                  required
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 font-mono text-xs focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                  value={mobile}
                  onChange={(e) => setMobile(e.target.value)}
                  placeholder="+919876543210"
                />
                <span className="text-[10px] text-slate-400 mt-1 block">
                  Example: 9876543210 or +919876543210
                </span>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Expected Check-In Date (Optional)
                </label>
                <input
                  type="date"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                  value={expectedCheckIn}
                  onChange={(e) => setExpectedCheckIn(e.target.value)}
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  className="px-4 py-2 rounded-xl border border-slate-200 font-bold text-slate-700 hover:bg-slate-50"
                  onClick={() => setInviteOpen(false)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingInvite}
                  className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 font-bold text-white shadow-xs disabled:opacity-60 flex items-center gap-1.5"
                >
                  {isSubmittingInvite && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>{isSubmittingInvite ? 'Sending...' : 'Send Invite'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================= MODAL: ALLOCATE BED ================= */}
      {allocateFor && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-4"
          onClick={() => setAllocateFor(null)}
        >
          <div
            className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl border border-slate-200 space-y-4 animate-in fade-in zoom-in-95 duration-150"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold">
                  <Bed className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-base font-black text-slate-900">Allocate Bed</h2>
                  <p className="text-xs text-slate-500">
                    Assign a vacant bed to {allocateFor.fullName || allocateFor.mobile}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setAllocateFor(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {allocateError && (
              <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                <span>{allocateError}</span>
              </div>
            )}

            <div className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Select Vacant Bed *
                </label>
                {beds.length === 0 ? (
                  <p className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs">
                    No vacant beds available currently. Please free or create a bed first.
                  </p>
                ) : (
                  <select
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 font-semibold focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                    value={bedId}
                    onChange={(e) => setBedId(e.target.value)}
                  >
                    <option value="">Choose an available bed...</option>
                    {beds.map((b) => (
                      <option key={b.id} value={b.id}>
                        Room {b.room?.number ?? '?'} &bull; Bed {b.label}
                      </option>
                    ))}
                  </select>
                )}
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  className="px-4 py-2 rounded-xl border border-slate-200 font-bold text-slate-700 hover:bg-slate-50"
                  onClick={() => setAllocateFor(null)}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={!bedId || isAllocating}
                  className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 font-bold text-white shadow-xs disabled:opacity-50 flex items-center gap-1.5"
                  onClick={() => void submitAllocate()}
                >
                  {isAllocating && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>{isAllocating ? 'Allocating...' : 'Confirm Allocation'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
