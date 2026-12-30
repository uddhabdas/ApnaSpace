'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import Link from 'next/link';
import { Bed, Building2, CheckCircle2, AlertTriangle, User, ArrowRight } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { PageHeader } from '@/components/ui/PageHeader';
import { Card, CardHeader } from '@/components/ui/Card';
import { Select } from '@/components/ui/Select';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Avatar } from '@/components/ui/Avatar';
import { EmptyState } from '@/components/ui/EmptyState';
import { LoadingState } from '@/components/ui/LoadingState';

type PropertySummary = {
  id: string;
  name: string;
  displayName?: string | null;
};

type BedItem = {
  id: string;
  label: string;
  status: string;
};

type RoomItem = {
  id: string;
  number: string;
  capacity: number;
  roomType?: string | null;
  beds: BedItem[];
};

type FloorItem = {
  id: string;
  name: string;
  number: number;
  rooms: RoomItem[];
};

type PropertyDetail = {
  id: string;
  name: string;
  displayName?: string | null;
  buildings: Array<{
    id: string;
    name: string;
    floors: FloorItem[];
  }>;
};

type ResidentSummary = {
  id: string;
  fullName: string | null;
  mobile: string;
  roomNumber: string | null;
  bedLabel: string | null;
};

export default function OccupancyPage() {
  const [properties, setProperties] = useState<PropertySummary[]>([]);
  const [selectedPropertyId, setSelectedPropertyId] = useState<string>('');
  const [propertyDetail, setPropertyDetail] = useState<PropertyDetail | null>(null);
  const [residents, setResidents] = useState<ResidentSummary[]>([]);

  const [selectedFloor, setSelectedFloor] = useState<string>('ALL');
  const [selectedRoomType, setSelectedRoomType] = useState<string>('ALL');
  const [selectedStatus, setSelectedStatus] = useState<string>('ALL');
  const [selectedRoom, setSelectedRoom] = useState<{ floorName: string; room: RoomItem } | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadProperties = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch<PropertySummary[]>('/properties?limit=50');
      if (res.success && Array.isArray(res.data) && res.data.length > 0) {
        setProperties(res.data);
        const storedProp =
          typeof window !== 'undefined' ? localStorage.getItem('apnaspace_active_property_id') : null;
        const initial =
          storedProp && storedProp !== 'all' && res.data.some((p) => p.id === storedProp)
            ? storedProp
            : res.data[0].id;
        setSelectedPropertyId(initial);
      } else {
        setProperties([]);
        setLoading(false);
      }
    } catch {
      setError('Unable to load properties.');
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadProperties();
    const handlePropChange = (e: Event) => {
      const id = (e as CustomEvent).detail?.id;
      if (id && id !== 'all') setSelectedPropertyId(id);
    };
    window.addEventListener('apnaspace_property_change', handlePropChange);
    return () => window.removeEventListener('apnaspace_property_change', handlePropChange);
  }, [loadProperties]);

  useEffect(() => {
    if (!selectedPropertyId) return;
    let cancelled = false;
    void (async () => {
      setLoading(true);
      try {
        const [propRes, resRes] = await Promise.all([
          apiFetch<PropertyDetail>(`/properties/${selectedPropertyId}`),
          apiFetch<ResidentSummary[]>(`/residents?propertyId=${encodeURIComponent(selectedPropertyId)}&limit=100`),
        ]);
        if (cancelled) return;
        if (propRes.success && propRes.data) {
          setPropertyDetail(propRes.data);
          const firstFloor = propRes.data.buildings?.[0]?.floors?.[0];
          const firstRoom = firstFloor?.rooms?.[0];
          setSelectedRoom(firstRoom ? { floorName: firstFloor.name, room: firstRoom } : null);
        }
        if (resRes.success && Array.isArray(resRes.data)) {
          setResidents(resRes.data);
        }
      } catch {
        if (!cancelled) setError('Unable to load room occupancy.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [selectedPropertyId]);

  const floors = useMemo(() => {
    if (!propertyDetail) return [];
    return propertyDetail.buildings.flatMap((b) => b.floors);
  }, [propertyDetail]);

  const roomTypes = useMemo(() => {
    const set = new Set<string>();
    floors.forEach((f) =>
      f.rooms.forEach((r) => {
        if (r.roomType) set.add(r.roomType);
      }),
    );
    return Array.from(set);
  }, [floors]);

  const filteredFloors = useMemo(() => {
    return floors
      .filter((f) => selectedFloor === 'ALL' || String(f.number) === selectedFloor)
      .map((f) => ({
        ...f,
        rooms: f.rooms.filter((r) => {
          const matchesType = selectedRoomType === 'ALL' || r.roomType === selectedRoomType;
          const matchesStatus =
            selectedStatus === 'ALL' ||
            r.beds.some((b) => b.status.toUpperCase() === selectedStatus);
          return matchesType && matchesStatus;
        }),
      }))
      .filter((f) => f.rooms.length > 0);
  }, [floors, selectedFloor, selectedRoomType, selectedStatus]);

  const bedColorClass = (status: string) => {
    const s = status.toUpperCase();
    if (s === 'OCCUPIED') return 'bg-blue-50 text-status-occupied border-blue-200';
    if (s === 'AVAILABLE') return 'bg-emerald-50 text-status-available border-emerald-200';
    return 'bg-amber-50 text-status-maintenance border-amber-200';
  };

  const selectedRoomResidents = useMemo(() => {
    if (!selectedRoom) return [];
    return residents.filter((r) => r.roomNumber === selectedRoom.room.number);
  }, [residents, selectedRoom]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Rooms & Occupancy"
        subtitle="Monitor real-time room availability and bed allocations."
        actions={
          <Link href="/owner/rooms">
            <Button variant="outline" size="sm">
              Manage Rooms &amp; Beds
            </Button>
          </Link>
        }
      />

      {error && (
        <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
          {error}
        </div>
      )}

      {/* Filter Bar */}
      <Card padding="sm">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <Select
            aria-label="Select property"
            value={selectedPropertyId}
            onChange={(e) => setSelectedPropertyId(e.target.value)}
          >
            {properties.map((p) => (
              <option key={p.id} value={p.id}>
                {p.displayName || p.name}
              </option>
            ))}
          </Select>

          <Select
            aria-label="Filter by floor"
            value={selectedFloor}
            onChange={(e) => setSelectedFloor(e.target.value)}
          >
            <option value="ALL">All Floors</option>
            {floors.map((f) => (
              <option key={f.id} value={String(f.number)}>
                {f.name} (Floor {f.number})
              </option>
            ))}
          </Select>

          <Select
            aria-label="Filter by room type"
            value={selectedRoomType}
            onChange={(e) => setSelectedRoomType(e.target.value)}
          >
            <option value="ALL">All Room Types</option>
            {roomTypes.map((rt) => (
              <option key={rt} value={rt}>
                {rt}
              </option>
            ))}
          </Select>

          <Select
            aria-label="Filter by bed status"
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
          >
            <option value="ALL">All Status</option>
            <option value="AVAILABLE">Available</option>
            <option value="OCCUPIED">Occupied</option>
            <option value="MAINTENANCE">Maintenance</option>
          </Select>
        </div>

        {/* Status Legend */}
        <div className="flex flex-wrap items-center gap-4 mt-3 pt-3 border-t border-surface-border text-xs text-ink-muted">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-status-occupied" /> Occupied
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-status-available" /> Available
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-status-maintenance" /> Maintenance
          </span>
        </div>
      </Card>

      {loading ? (
        <LoadingState label="Loading occupancy map..." />
      ) : filteredFloors.length === 0 ? (
        <EmptyState
          icon={<Building2 className="w-5 h-5" />}
          title="No rooms match your filters"
          description="Try selecting a different floor, status, or add rooms from Rooms & Beds."
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left: Floor & Room Grid */}
          <div className="lg:col-span-8 space-y-5">
            {filteredFloors.map((floor) => (
              <Card key={floor.id}>
                <CardHeader title={floor.name} subtitle={`Floor ${floor.number} • ${floor.rooms.length} room(s)`} />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {floor.rooms.map((room) => {
                    const isSelected = selectedRoom?.room.id === room.id;
                    return (
                      <button
                        key={room.id}
                        type="button"
                        onClick={() => setSelectedRoom({ floorName: floor.name, room })}
                        className={`text-left rounded-xl border p-3.5 transition-all ${
                          isSelected
                            ? 'border-brand bg-brand-light/40 ring-2 ring-brand/15'
                            : 'border-surface-border bg-white hover:bg-surface'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-2.5">
                          <div>
                            <p className="text-sm font-bold text-ink">Room {room.number}</p>
                            <p className="text-[11px] text-ink-muted">
                              {room.beds.length || room.capacity} Beds
                            </p>
                          </div>
                          <div className="flex flex-wrap gap-1.5 justify-end">
                            {room.beds.map((bed) => (
                              <span
                                key={bed.id}
                                title={`${bed.label}: ${bed.status}`}
                                className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg border text-[11px] font-semibold ${bedColorClass(bed.status)}`}
                              >
                                <Bed className="w-3.5 h-3.5" />
                                {bed.label}
                              </span>
                            ))}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </Card>
            ))}
          </div>

          {/* Right: Selected Room Details Panel */}
          <div className="lg:col-span-4 lg:sticky lg:top-20">
            <Card>
              {selectedRoom ? (
                <div className="space-y-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-base font-bold text-ink">
                        Room {selectedRoom.room.number}
                      </h3>
                      <p className="text-xs text-ink-muted mt-0.5">
                        {selectedRoom.room.beds.length || selectedRoom.room.capacity} Beds • {selectedRoom.floorName}
                      </p>
                    </div>
                    <Badge
                      variant={
                        selectedRoom.room.beds.every((b) => b.status === 'OCCUPIED')
                          ? 'info'
                          : selectedRoom.room.beds.some((b) => b.status === 'AVAILABLE')
                          ? 'success'
                          : 'warning'
                      }
                    >
                      {selectedRoom.room.beds.every((b) => b.status === 'OCCUPIED')
                        ? 'Occupied'
                        : 'Available'}
                    </Badge>
                  </div>

                  <div className="space-y-2.5 pt-2 border-t border-surface-border">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-ink-light">
                      Beds in Room
                    </p>
                    {selectedRoom.room.beds.map((bed) => {
                      const occupant = selectedRoomResidents.find((r) => r.bedLabel === bed.label);
                      return (
                        <Link
                          key={bed.id}
                          href={`/owner/beds/${bed.id}`}
                          className="flex items-center justify-between gap-3 p-2.5 rounded-xl border border-surface-border hover:bg-surface transition-colors"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            {occupant ? (
                              <Avatar name={occupant.fullName || occupant.mobile} size="sm" />
                            ) : (
                              <div className="w-7 h-7 rounded-full bg-slate-100 flex items-center justify-center text-ink-muted">
                                {bed.status === 'AVAILABLE' ? (
                                  <CheckCircle2 className="w-4 h-4 text-status-available" />
                                ) : bed.status === 'MAINTENANCE' ? (
                                  <AlertTriangle className="w-4 h-4 text-status-maintenance" />
                                ) : (
                                  <User className="w-4 h-4 text-status-occupied" />
                                )}
                              </div>
                            )}
                            <div className="min-w-0">
                              <p className="text-xs font-semibold text-ink truncate">
                                {occupant ? occupant.fullName || occupant.mobile : `Bed ${bed.label}`}
                              </p>
                              <p className="text-[11px] text-ink-muted">
                                Room {selectedRoom.room.number} • {bed.label}
                              </p>
                            </div>
                          </div>
                          <Badge
                            variant={
                              bed.status === 'AVAILABLE'
                                ? 'success'
                                : bed.status === 'OCCUPIED'
                                ? 'info'
                                : 'warning'
                            }
                          >
                            {bed.status}
                          </Badge>
                        </Link>
                      );
                    })}
                  </div>

                  <Link href={`/owner/rooms?propertyId=${selectedPropertyId}`} className="block pt-1">
                    <Button className="w-full" rightIcon={<ArrowRight className="w-4 h-4" />}>
                      View Room Details
                    </Button>
                  </Link>
                </div>
              ) : (
                <p className="text-xs text-ink-muted text-center py-6">
                  Select a room to inspect its beds and occupants.
                </p>
              )}
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}
