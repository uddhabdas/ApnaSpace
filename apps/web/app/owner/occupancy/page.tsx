'use client';

import { useCallback, useEffect, useState } from 'react';
import { apiFetch } from '@/lib/api';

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
  filters?: {
    propertyId?: string;
    buildingId?: string;
    floorId?: string;
    roomId?: string;
    status?: string;
  };
};

type PropertyOption = {
  id: string;
  name: string;
};

type BuildingOption = {
  id: string;
  name: string;
  floors?: FloorOption[];
};

type FloorOption = {
  id: string;
  name: string;
  number?: string;
  rooms?: RoomOption[];
};

type RoomOption = {
  id: string;
  number: string;
};

export default function OccupancyPage() {
  const [data, setData] = useState<OccupancyData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Hierarchy filter options
  const [properties, setProperties] = useState<PropertyOption[]>([]);
  const [buildings, setBuildings] = useState<BuildingOption[]>([]);
  const [floors, setFloors] = useState<FloorOption[]>([]);
  const [rooms, setRooms] = useState<RoomOption[]>([]);

  // Selected filter values
  const [selectedPropertyId, setSelectedPropertyId] = useState<string>('');
  const [selectedBuildingId, setSelectedBuildingId] = useState<string>('');
  const [selectedFloorId, setSelectedFloorId] = useState<string>('');
  const [selectedRoomId, setSelectedRoomId] = useState<string>('');
  const [selectedStatus, setSelectedStatus] = useState<string>('');

  const token = () => localStorage.getItem('apnaspace_access_token') ?? undefined;

  // Load properties on initial mount
  useEffect(() => {
    void (async () => {
      try {
        const res = await apiFetch<PropertyOption[]>('/properties?limit=50', { token: token() });
        if (res.success) {
          setProperties(res.data);
        }
      } catch {
        // Ignored, hierarchy dropdowns will stay empty
      }
    })();
  }, []);

  // When property selection changes, load property hierarchy
  useEffect(() => {
    if (!selectedPropertyId) {
      setBuildings([]);
      setFloors([]);
      setRooms([]);
      setSelectedBuildingId('');
      setSelectedFloorId('');
      setSelectedRoomId('');
      return;
    }
    void (async () => {
      try {
        const res = await apiFetch<{
          buildings: Array<BuildingOption & { floors: Array<FloorOption & { rooms: RoomOption[] }> }>;
        }>(`/properties/${selectedPropertyId}`, { token: token() });
        if (res.success && res.data.buildings) {
          setBuildings(res.data.buildings);
        }
      } catch {
        setBuildings([]);
      }
    })();
  }, [selectedPropertyId]);

  // When building changes, update available floors
  useEffect(() => {
    if (!selectedBuildingId) {
      setFloors([]);
      setRooms([]);
      setSelectedFloorId('');
      setSelectedRoomId('');
      return;
    }
    const b = buildings.find((bld) => bld.id === selectedBuildingId);
    setFloors(b?.floors ?? []);
    setSelectedFloorId('');
    setSelectedRoomId('');
  }, [selectedBuildingId, buildings]);

  // When floor changes, update available rooms
  useEffect(() => {
    if (!selectedFloorId) {
      setRooms([]);
      setSelectedRoomId('');
      return;
    }
    const f = floors.find((fl) => fl.id === selectedFloorId);
    setRooms(f?.rooms ?? []);
    setSelectedRoomId('');
  }, [selectedFloorId, floors]);

  // Load occupancy data with current filters
  const loadOccupancy = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const q = new URLSearchParams();
      if (selectedPropertyId) q.set('propertyId', selectedPropertyId);
      if (selectedBuildingId) q.set('buildingId', selectedBuildingId);
      if (selectedFloorId) q.set('floorId', selectedFloorId);
      if (selectedRoomId) q.set('roomId', selectedRoomId);
      if (selectedStatus) q.set('status', selectedStatus);

      const res = await apiFetch<OccupancyData>(`/occupancy?${q.toString()}`, { token: token() });
      if (!res.success) {
        setError(res.error?.message ?? 'Failed to load occupancy data');
        return;
      }
      setData(res.data);
    } catch {
      setError('API unreachable');
    } finally {
      setLoading(false);
    }
  }, [selectedPropertyId, selectedBuildingId, selectedFloorId, selectedRoomId, selectedStatus]);

  useEffect(() => {
    void loadOccupancy();
  }, [loadOccupancy]);

  const cards = [
    { key: 'totalBeds', label: 'Total Beds', color: 'border-slate-200 text-slate-900', bg: 'bg-white' },
    { key: 'occupied', label: 'Occupied', color: 'border-sky-200 text-sky-800', bg: 'bg-sky-50/50' },
    { key: 'available', label: 'Available', color: 'border-emerald-200 text-emerald-800', bg: 'bg-emerald-50/50' },
    { key: 'allocated', label: 'Allocated (Pending Check-in)', color: 'border-indigo-200 text-indigo-800', bg: 'bg-indigo-50/50' },
    { key: 'checkoutPending', label: 'Checkout Pending', color: 'border-amber-200 text-amber-800', bg: 'bg-amber-50/50' },
    { key: 'reserved', label: 'Reserved', color: 'border-purple-200 text-purple-800', bg: 'bg-purple-50/50' },
    { key: 'maintenance', label: 'Maintenance', color: 'border-rose-200 text-rose-800', bg: 'bg-rose-50/50' },
    { key: 'blocked', label: 'Blocked', color: 'border-slate-300 text-slate-700', bg: 'bg-slate-100/50' },
  ] as const;

  return (
    <main className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Occupancy Dashboard</h1>
        <p className="mt-1 text-sm text-muted">
          Real-time bed occupancy, allocations, and pending checkouts across properties
        </p>
      </div>

      {error && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          {error}
        </div>
      )}

      {/* Filter Controls */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <span className="text-sm font-semibold text-slate-800">Filter Occupancy</span>
          {(selectedPropertyId || selectedBuildingId || selectedFloorId || selectedRoomId || selectedStatus) && (
            <button
              type="button"
              className="text-xs text-brand hover:underline font-medium"
              onClick={() => {
                setSelectedPropertyId('');
                setSelectedBuildingId('');
                setSelectedFloorId('');
                setSelectedRoomId('');
                setSelectedStatus('');
              }}
            >
              Reset Filters
            </button>
          )}
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {/* Property Dropdown */}
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Property</label>
            <select
              className="w-full rounded-lg border border-slate-200 bg-white p-2 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-brand/20"
              value={selectedPropertyId}
              onChange={(e) => setSelectedPropertyId(e.target.value)}
            >
              <option value="">All Properties</option>
              {properties.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>

          {/* Building Dropdown */}
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Building</label>
            <select
              className="w-full rounded-lg border border-slate-200 bg-white p-2 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-brand/20 disabled:bg-slate-50 disabled:opacity-60"
              value={selectedBuildingId}
              onChange={(e) => setSelectedBuildingId(e.target.value)}
              disabled={!selectedPropertyId || buildings.length === 0}
            >
              <option value="">All Buildings</option>
              {buildings.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
          </div>

          {/* Floor Dropdown */}
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Floor</label>
            <select
              className="w-full rounded-lg border border-slate-200 bg-white p-2 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-brand/20 disabled:bg-slate-50 disabled:opacity-60"
              value={selectedFloorId}
              onChange={(e) => setSelectedFloorId(e.target.value)}
              disabled={!selectedBuildingId || floors.length === 0}
            >
              <option value="">All Floors</option>
              {floors.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name || `Floor ${f.number}`}
                </option>
              ))}
            </select>
          </div>

          {/* Room Dropdown */}
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Room</label>
            <select
              className="w-full rounded-lg border border-slate-200 bg-white p-2 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-brand/20 disabled:bg-slate-50 disabled:opacity-60"
              value={selectedRoomId}
              onChange={(e) => setSelectedRoomId(e.target.value)}
              disabled={!selectedFloorId || rooms.length === 0}
            >
              <option value="">All Rooms</option>
              {rooms.map((r) => (
                <option key={r.id} value={r.id}>
                  Room {r.number}
                </option>
              ))}
            </select>
          </div>

          {/* Status Dropdown */}
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Bed Status</label>
            <select
              className="w-full rounded-lg border border-slate-200 bg-white p-2 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-brand/20"
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
            >
              <option value="">All Statuses</option>
              <option value="AVAILABLE">Available</option>
              <option value="OCCUPIED">Occupied</option>
              <option value="ALLOCATED">Allocated (Ready for Check-in)</option>
              <option value="CHECKOUT_PENDING">Checkout Pending</option>
              <option value="RESERVED">Reserved</option>
              <option value="MAINTENANCE">Maintenance</option>
              <option value="BLOCKED">Blocked</option>
            </select>
          </div>
        </div>
      </div>

      {loading && !data ? (
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-muted">
          Loading occupancy metrics…
        </div>
      ) : data ? (
        <>
          {/* Rate Banner */}
          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-muted">Overall Occupancy Rate</p>
              <p className="mt-1 text-4xl font-bold tracking-tight text-slate-900">
                {data.occupancyPercent}%
              </p>
              <p className="mt-1 text-xs text-muted">
                {data.occupied} occupied out of {data.totalBeds} total inventory beds
              </p>
            </div>
            <div className="hidden sm:block text-right">
              <div className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800 border border-emerald-200">
                ● {data.available} beds currently available for booking
              </div>
            </div>
          </div>

          {/* Metric Cards Grid */}
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {cards.map((card) => (
              <div
                key={card.key}
                className={`rounded-xl border p-5 shadow-sm transition-all ${card.color} ${card.bg}`}
              >
                <p className="text-xs font-semibold uppercase tracking-wider text-muted">{card.label}</p>
                <p className="mt-2 text-3xl font-bold tracking-tight">{data[card.key] ?? 0}</p>
              </div>
            ))}
          </div>
        </>
      ) : null}
    </main>
  );
}
