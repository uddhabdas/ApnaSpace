'use client';

import { useEffect, useState, useCallback, use } from 'react';
import Link from 'next/link';
import {
  Building2,
  CheckCircle2,
  ShieldAlert,
  XCircle,
  ExternalLink,
  ChevronLeft,
  UserCheck,
  DoorOpen,
  BedDouble,
  Layers,
  Home,
  AlertTriangle,
} from 'lucide-react';
import { apiFetch } from '@/lib/api';

type TenantDetail = {
  id: string;
  name: string;
  slug: string;
  status: 'ACTIVE' | 'SUSPENDED' | 'DEACTIVATED';
  createdAt: string;
  updatedAt: string;
  owner: {
    id: string;
    email: string;
    fullName: string;
    mobile: string;
  } | null;
  publicProfile: {
    visibility: 'PUBLIC' | 'UNLISTED' | 'SUSPENDED';
    city?: string;
    startingPricePaise?: number;
    customUrl?: string;
  } | null;
  counts: {
    properties: number;
    rooms: number;
    beds: number;
    residents: number;
  };
  recentAudit: Array<{
    id: string;
    action: string;
    createdAt: string;
    actorUserId?: string;
  }>;
};

type HierarchyBed = {
  id: string;
  label: string;
  status: string;
  resident: {
    id: string;
    maskedName: string;
    status: string;
  } | null;
};

type HierarchyRoom = {
  id: string;
  number: string;
  tier: string;
  beds: HierarchyBed[];
};

type HierarchyFloor = {
  id: string;
  number: number;
  rooms: HierarchyRoom[];
};

type HierarchyBuilding = {
  id: string;
  name: string;
  floors: HierarchyFloor[];
};

type HierarchyProperty = {
  id: string;
  name: string;
  address?: string;
  buildings: HierarchyBuilding[];
};

export default function TenantDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);

  const [tenant, setTenant] = useState<TenantDetail | null>(null);
  const [hierarchy, setHierarchy] = useState<HierarchyProperty[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Status update
  const [statusUpdating, setStatusUpdating] = useState(false);
  const [statusSuccess, setStatusSuccess] = useState<string | null>(null);

  // Reassign owner
  const [reassignOpen, setReassignOpen] = useState(false);
  const [newOwnerEmail, setNewOwnerEmail] = useState('');
  const [newOwnerName, setNewOwnerName] = useState('');
  const [newOwnerMobile, setNewOwnerMobile] = useState('');
  const [reassignSubmitting, setReassignSubmitting] = useState(false);

  const token = () => (typeof window !== 'undefined' ? localStorage.getItem('apnaspace_access_token') ?? undefined : undefined);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [tRes, hRes] = await Promise.all([
        apiFetch<TenantDetail>(`/platform/tenants/${id}`, { token: token() }),
        apiFetch<{ properties: HierarchyProperty[] }>(`/platform/tenants/${id}/hierarchy`, { token: token() }),
      ]);

      if (!tRes.success) {
        setError(tRes.error?.message || 'Failed to load PG details');
        return;
      }
      setTenant(tRes.data);

      if (hRes.success && hRes.data?.properties) {
        setHierarchy(hRes.data.properties);
      }
    } catch {
      setError('Platform API connection error');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleStatusChange = async (newStatus: 'ACTIVE' | 'SUSPENDED' | 'DEACTIVATED') => {
    if (!confirm(`Are you sure you want to transition this PG to ${newStatus}?`)) return;

    setStatusUpdating(true);
    try {
      const res = await apiFetch<TenantDetail>(`/platform/tenants/${id}`, {
        method: 'PATCH',
        token: token(),
        body: JSON.stringify({ status: newStatus }),
      });

      if (!res.success) {
        setError(res.error?.message || 'Failed to update status');
        return;
      }

      setTenant((prev) => (prev ? { ...prev, status: newStatus } : null));
      setStatusSuccess(`PG status updated to ${newStatus}`);
      setTimeout(() => setStatusSuccess(null), 3000);
    } catch {
      setError('Status update request failed');
    } finally {
      setStatusUpdating(false);
    }
  };

  const handleReassignOwner = async (e: React.FormEvent) => {
    e.preventDefault();
    setReassignSubmitting(true);
    try {
      const res = await apiFetch<{ owner: TenantDetail['owner'] }>(`/platform/tenants/${id}/owner`, {
        method: 'POST',
        token: token(),
        body: JSON.stringify({
          email: newOwnerEmail,
          fullName: newOwnerName,
          mobile: newOwnerMobile || '9999999999',
        }),
      });

      if (!res.success) {
        setError(res.error?.message || 'Failed to assign owner');
        return;
      }

      setTenant((prev) => (prev ? { ...prev, owner: res.data.owner } : null));
      setReassignOpen(false);
      setNewOwnerEmail('');
      setNewOwnerName('');
      setNewOwnerMobile('');
      setStatusSuccess('Owner reassigned successfully');
      setTimeout(() => setStatusSuccess(null), 3000);
    } catch {
      setError('Owner assignment failed');
    } finally {
      setReassignSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="p-10 text-center text-slate-500 text-xs">
        Loading tenant details & property hierarchy...
      </div>
    );
  }

  if (!tenant) {
    return (
      <div className="p-10 text-center space-y-4">
        <p className="text-slate-400 text-sm">Tenant not found or deleted.</p>
        <Link href="/admin/pgs" className="text-brand text-xs hover:underline">
          Return to directory
        </Link>
      </div>
    );
  }

  return (
    <div className="p-6 md:p-10 space-y-8 max-w-7xl mx-auto">
      {/* Back button & Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <Link
            href="/admin/pgs"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-400 hover:text-white transition mb-1"
          >
            <ChevronLeft className="h-4 w-4" />
            <span>All PGs</span>
          </Link>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-extrabold text-white tracking-tight">{tenant.name}</h1>
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                tenant.status === 'ACTIVE'
                  ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                  : tenant.status === 'SUSPENDED'
                  ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                  : 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
              }`}
            >
              {tenant.status}
            </span>
          </div>
          <p className="text-xs font-mono text-slate-400">Slug: /{tenant.slug} • Tenant ID: {tenant.id}</p>
        </div>

        <div className="flex items-center gap-2">
          <Link
            href={`/pg/${tenant.slug}`}
            target="_blank"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-800 bg-slate-950 px-3.5 py-2 text-xs font-medium text-slate-300 hover:bg-slate-900 transition"
          >
            <span>Public Profile</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>

      {statusSuccess && (
        <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-3 text-xs text-emerald-300">
          {statusSuccess}
        </div>
      )}
      {error && (
        <div className="rounded-xl border border-rose-500/20 bg-rose-500/10 p-3 text-xs text-rose-300">
          {error}
        </div>
      )}

      {/* Control Actions & Status */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Lifecycle Status Management */}
        <div className="rounded-2xl border border-slate-800 bg-slate-950 p-5 space-y-4">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-400 block">
            Lifecycle Controls
          </span>

          <p className="text-xs text-slate-400">
            Changing status updates operational access and synchronizes public discovery listing.
          </p>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={tenant.status === 'ACTIVE' || statusUpdating}
              onClick={() => handleStatusChange('ACTIVE')}
              className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-500 disabled:opacity-40 transition"
            >
              Set Active
            </button>
            <button
              type="button"
              disabled={tenant.status === 'SUSPENDED' || statusUpdating}
              onClick={() => handleStatusChange('SUSPENDED')}
              className="rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-500 disabled:opacity-40 transition"
            >
              Suspend PG
            </button>
            <button
              type="button"
              disabled={tenant.status === 'DEACTIVATED' || statusUpdating}
              onClick={() => handleStatusChange('DEACTIVATED')}
              className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-500 disabled:opacity-40 transition"
            >
              Deactivate
            </button>
          </div>
        </div>

        {/* Owner Account */}
        <div className="rounded-2xl border border-slate-800 bg-slate-950 p-5 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
              PG Owner Contact
            </span>
            <button
              type="button"
              onClick={() => setReassignOpen(true)}
              className="text-[11px] text-brand hover:underline font-semibold"
            >
              Reassign Owner
            </button>
          </div>

          {tenant.owner ? (
            <div className="text-xs space-y-1">
              <p className="font-semibold text-white text-sm">{tenant.owner.fullName || 'Owner'}</p>
              <p className="text-slate-400">{tenant.owner.email}</p>
              <p className="text-slate-500">{tenant.owner.mobile || 'No mobile listed'}</p>
            </div>
          ) : (
            <p className="text-xs text-slate-500">No owner assigned yet.</p>
          )}
        </div>

        {/* Inventory Counts */}
        <div className="rounded-2xl border border-slate-800 bg-slate-950 p-5 space-y-3">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-400 block">
            Inventory Totals
          </span>
          <div className="grid grid-cols-2 gap-3 text-center">
            <div className="rounded-xl bg-slate-900 p-2.5">
              <span className="text-lg font-bold text-white block">{tenant.counts.properties}</span>
              <span className="text-[10px] text-slate-400 uppercase">Properties</span>
            </div>
            <div className="rounded-xl bg-slate-900 p-2.5">
              <span className="text-lg font-bold text-white block">{tenant.counts.beds}</span>
              <span className="text-[10px] text-slate-400 uppercase">Total Beds</span>
            </div>
            <div className="rounded-xl bg-slate-900 p-2.5">
              <span className="text-lg font-bold text-white block">{tenant.counts.rooms}</span>
              <span className="text-[10px] text-slate-400 uppercase">Rooms</span>
            </div>
            <div className="rounded-xl bg-slate-900 p-2.5">
              <span className="text-lg font-bold text-white block">{tenant.counts.residents}</span>
              <span className="text-[10px] text-slate-400 uppercase">Residents</span>
            </div>
          </div>
        </div>
      </div>

      {/* Property Hierarchy Tree */}
      <div className="rounded-2xl border border-slate-800 bg-slate-950 p-6 space-y-6">
        <div>
          <h2 className="text-base font-bold text-white">Full Property & Room Hierarchy</h2>
          <p className="text-xs text-slate-400 mt-1">
            Drill down through Properties, Buildings, Floors, Rooms, and Individual Beds.
          </p>
        </div>

        {hierarchy.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-800 p-8 text-center text-xs text-slate-500">
            No properties or rooms created for this PG yet.
          </div>
        ) : (
          <div className="space-y-6">
            {hierarchy.map((prop) => (
              <div key={prop.id} className="rounded-xl border border-slate-800 bg-slate-900/60 p-5 space-y-4">
                <div className="flex items-center gap-2">
                  <Home className="h-5 w-5 text-brand" />
                  <h3 className="font-bold text-white text-sm">{prop.name}</h3>
                  {prop.address && <span className="text-xs text-slate-500">• {prop.address}</span>}
                </div>

                {prop.buildings.map((bldg) => (
                  <div key={bldg.id} className="ml-4 pl-4 border-l border-slate-800 space-y-3">
                    <div className="flex items-center gap-2 text-xs font-semibold text-slate-300">
                      <Building2 className="h-4 w-4 text-slate-400" />
                      <span>Building: {bldg.name}</span>
                    </div>

                    {bldg.floors.map((floor) => (
                      <div key={floor.id} className="ml-4 pl-4 border-l border-slate-800/60 space-y-2">
                        <div className="flex items-center gap-2 text-[11px] font-medium text-slate-400">
                          <Layers className="h-3.5 w-3.5" />
                          <span>Floor {floor.number}</span>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 pt-1">
                          {floor.rooms.map((room) => (
                            <div key={room.id} className="rounded-lg border border-slate-800 bg-slate-950 p-3 text-xs space-y-2">
                              <div className="flex items-center justify-between">
                                <div className="flex items-center gap-1.5 font-bold text-slate-200">
                                  <DoorOpen className="h-4 w-4 text-slate-400" />
                                  <span>Room {room.number}</span>
                                </div>
                                <span className="text-[10px] text-slate-500">{room.tier}</span>
                              </div>

                              {/* Beds list */}
                              <div className="space-y-1 pt-1 border-t border-slate-900">
                                {room.beds.map((bed) => (
                                  <div
                                    key={bed.id}
                                    className="flex items-center justify-between rounded bg-slate-900/80 px-2 py-1 text-[11px]"
                                  >
                                    <div className="flex items-center gap-1 text-slate-300">
                                      <BedDouble className="h-3 w-3 text-slate-500" />
                                      <span>Bed {bed.label}</span>
                                    </div>
                                    <div className="flex items-center gap-1.5">
                                      {bed.resident && (
                                        <span className="text-[10px] text-sky-400 font-medium truncate max-w-[80px]">
                                          {bed.resident.maskedName}
                                        </span>
                                      )}
                                      <span
                                        className={`rounded px-1.5 py-0.2 text-[9px] font-bold uppercase ${
                                          bed.status === 'AVAILABLE'
                                            ? 'bg-emerald-500/20 text-emerald-400'
                                            : bed.status === 'OCCUPIED'
                                            ? 'bg-sky-500/20 text-sky-400'
                                            : 'bg-amber-500/20 text-amber-400'
                                        }`}
                                      >
                                        {bed.status}
                                      </span>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Reassign Owner Modal */}
      {reassignOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-4">
          <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-950 p-6 shadow-2xl space-y-4">
            <h3 className="text-base font-bold text-white">Reassign PG Owner</h3>
            <p className="text-xs text-slate-400">
              Provide owner email and details. If an account already exists with this email, the user will be added as PG Owner.
            </p>

            <form onSubmit={handleReassignOwner} className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-400 font-medium mb-1">Owner Email *</label>
                <input
                  type="email"
                  required
                  placeholder="newowner@example.com"
                  value={newOwnerEmail}
                  onChange={(e) => setNewOwnerEmail(e.target.value)}
                  className="w-full rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-white focus:border-brand focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-slate-400 font-medium mb-1">Owner Full Name</label>
                <input
                  type="text"
                  placeholder="e.g. Ramesh Kumar"
                  value={newOwnerName}
                  onChange={(e) => setNewOwnerName(e.target.value)}
                  className="w-full rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-white focus:border-brand focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-slate-400 font-medium mb-1">Mobile</label>
                <input
                  type="tel"
                  placeholder="9876543210"
                  value={newOwnerMobile}
                  onChange={(e) => setNewOwnerMobile(e.target.value)}
                  className="w-full rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-white focus:border-brand focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setReassignOpen(false)}
                  className="rounded-xl border border-slate-800 px-4 py-2 text-xs font-semibold text-slate-300 hover:bg-slate-900"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={reassignSubmitting}
                  className="rounded-xl bg-brand px-4 py-2 text-xs font-semibold text-white hover:bg-brand/90 disabled:opacity-50"
                >
                  {reassignSubmitting ? 'Saving...' : 'Save Owner'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
