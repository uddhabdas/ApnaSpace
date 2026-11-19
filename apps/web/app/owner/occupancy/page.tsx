'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import {
  Bed,
  Building2,
  Filter,
  CheckCircle2,
  AlertTriangle,
  User,
  Plus,
  X,
  Check,
  Search,
  ArrowRight,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import { apiFetch } from '@/lib/api';

type BedSlot = {
  id: string;
  label: string;
  status: 'available' | 'occupied' | 'maintenance';
  residentName?: string;
  rent?: number;
};

type Room = {
  number: string;
  floor: number;
  sharing: number;
  type: string;
  beds: BedSlot[];
};

type OccupancyTelemetry = {
  summary: {
    totalBeds: number;
    occupiedBeds: number;
    vacantBeds: number;
    maintenanceBeds: number;
    occupancyRate: number;
  };
  activeSignals: Array<{
    id: string;
    signalType: string;
    severity: string;
    message: string;
    deviationPct: number;
    detectedAt: string;
  }>;
  timeline: Array<{
    date: string;
    occupied: number;
    total: number;
    rate: number;
  }>;
};

const SAMPLE_ROOMS: Room[] = [
  // Floor 1
  {
    number: '101',
    floor: 1,
    sharing: 3,
    type: '3 Sharing (AC)',
    beds: [
      { id: 'b-101-1', label: 'B1', status: 'available' },
      { id: 'b-101-2', label: 'B2', status: 'occupied', residentName: 'Aman Kumar', rent: 8500 },
      { id: 'b-101-3', label: 'B3', status: 'available' },
    ],
  },
  {
    number: '102',
    floor: 1,
    sharing: 2,
    type: '2 Sharing (AC)',
    beds: [
      { id: 'b-102-1', label: 'B1', status: 'available' },
      { id: 'b-102-2', label: 'B2', status: 'occupied', residentName: 'Neha Patel', rent: 9500 },
    ],
  },
  {
    number: '103',
    floor: 1,
    sharing: 3,
    type: '3 Sharing (Non-AC)',
    beds: [
      { id: 'b-103-1', label: 'B1', status: 'available' },
      { id: 'b-103-2', label: 'B2', status: 'maintenance' },
      { id: 'b-103-3', label: 'B3', status: 'available' },
    ],
  },
  {
    number: '104',
    floor: 1,
    sharing: 2,
    type: '2 Sharing (AC)',
    beds: [
      { id: 'b-104-1', label: 'B1', status: 'available' },
      { id: 'b-104-2', label: 'B2', status: 'occupied', residentName: 'Renu Mishra', rent: 9500 },
    ],
  },

  // Floor 2
  {
    number: '201',
    floor: 2,
    sharing: 3,
    type: '3 Sharing (AC)',
    beds: [
      { id: 'b-201-1', label: 'B1', status: 'available' },
      { id: 'b-201-2', label: 'B2', status: 'occupied', residentName: 'Vikram Sharma', rent: 8500 },
      { id: 'b-201-3', label: 'B3', status: 'available' },
    ],
  },
  {
    number: '202',
    floor: 2,
    sharing: 2,
    type: '2 Sharing (AC)',
    beds: [
      { id: 'b-202-1', label: 'B1', status: 'occupied', residentName: 'Sneha Rao', rent: 9500 },
      { id: 'b-202-2', label: 'B2', status: 'occupied', residentName: 'Priya Verma', rent: 9500 },
    ],
  },
  {
    number: '203',
    floor: 2,
    sharing: 3,
    type: '3 Sharing (Non-AC)',
    beds: [
      { id: 'b-203-1', label: 'B1', status: 'available' },
      { id: 'b-203-2', label: 'B2', status: 'occupied', residentName: 'Nikhil Roy', rent: 7500 },
      { id: 'b-203-3', label: 'B3', status: 'available' },
    ],
  },
  {
    number: '204',
    floor: 2,
    sharing: 2,
    type: '2 Sharing (AC)',
    beds: [
      { id: 'b-204-1', label: 'B1', status: 'maintenance' },
      { id: 'b-204-2', label: 'B2', status: 'occupied', residentName: 'Anjali Das', rent: 9500 },
    ],
  },

  // Floor 3
  {
    number: '301',
    floor: 3,
    sharing: 3,
    type: '3 Sharing (AC)',
    beds: [
      { id: 'b-301-1', label: 'B1', status: 'available' },
      { id: 'b-301-2', label: 'B2', status: 'available' },
      { id: 'b-301-3', label: 'B3', status: 'available' },
    ],
  },
  {
    number: '302',
    floor: 3,
    sharing: 2,
    type: '2 Sharing (AC)',
    beds: [
      { id: 'b-302-1', label: 'B1', status: 'occupied', residentName: 'Kunal Kapoor', rent: 9500 },
      { id: 'b-302-2', label: 'B2', status: 'occupied', residentName: 'Harsh Vardhan', rent: 9500 },
    ],
  },
  {
    number: '303',
    floor: 3,
    sharing: 3,
    type: '3 Sharing (Non-AC)',
    beds: [
      { id: 'b-303-1', label: 'B1', status: 'available' },
      { id: 'b-303-2', label: 'B2', status: 'available' },
      { id: 'b-303-3', label: 'B3', status: 'available' },
    ],
  },
];

export default function OccupancyPage() {
  const [rooms, setRooms] = useState<Room[]>(SAMPLE_ROOMS);
  const [selectedFloor, setSelectedFloor] = useState<number>(1);
  const [selectedProperty, setSelectedProperty] = useState('sunrise');
  const [activeBedModal, setActiveBedModal] = useState<BedSlot | null>(null);
  const [toast, setToast] = useState<{ type: 'success' | 'info'; message: string } | null>(null);
  const [telemetry, setTelemetry] = useState<OccupancyTelemetry | null>(null);
  const [loadingTelemetry, setLoadingTelemetry] = useState(false);

  const fetchTelemetry = useCallback(async () => {
    setLoadingTelemetry(true);
    try {
      const res = await apiFetch<OccupancyTelemetry>('/owner/analytics/occupancy');
      if (res.success && res.data) {
        setTelemetry(res.data);
      }
    } catch {
      // Graceful fallback to floorplan state
    } finally {
      setLoadingTelemetry(false);
    }
  }, []);

  useEffect(() => {
    fetchTelemetry();
  }, [fetchTelemetry]);

  const handleResolveAnomaly = async (signalId: string) => {
    try {
      const res = await apiFetch<any>(`/owner/analytics/anomalies/${signalId}/resolve`, {
        method: 'POST',
        body: JSON.stringify({ notes: 'Acknowledged and addressed by PG Operator' }),
      });
      if (res.success) {
        setToast({ type: 'success', message: 'Operational anomaly signal resolved.' });
        fetchTelemetry();
      }
    } catch {
      setToast({ type: 'info', message: 'Unable to resolve anomaly signal' });
    }
  };

  // Auto-dismiss toast after 3s
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3000);
    return () => clearTimeout(t);
  }, [toast]);

  const currentFloorRooms = rooms.filter(
    (r) => selectedFloor === 0 || r.floor === selectedFloor,
  );

  const handleMarkRepaired = (bedId: string) => {
    setRooms((prev) =>
      prev.map((r) => ({
        ...r,
        beds: r.beds.map((b) => (b.id === bedId ? { ...b, status: 'available' } : b)),
      })),
    );
    setToast({
      type: 'success',
      message: `Bed ${activeBedModal?.label} marked as Available and ready for bookings!`,
    });
    setActiveBedModal(null);
  };

  return (
    <div className="flex-1 space-y-6 max-w-7xl mx-auto w-full font-sans">
      {/* Toast Notification */}
      {toast && (
        <div className="fixed top-5 right-5 z-50 flex items-center gap-2.5 px-4 py-3 rounded-2xl bg-slate-900 text-white shadow-2xl border border-slate-700 text-xs font-semibold animate-in fade-in slide-in-from-top-2 duration-150">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toast.message}</span>
          <button
            onClick={() => setToast(null)}
            className="p-1 rounded-md text-slate-400 hover:text-white"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Section 9.2 Operational Anomaly Alerts */}
      {telemetry?.activeSignals && telemetry.activeSignals.length > 0 && (
        <div className="space-y-3">
          {telemetry.activeSignals.map((signal) => (
            <div
              key={signal.id}
              className={`p-4 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs ${
                signal.severity === 'CRITICAL' || signal.severity === 'HIGH'
                  ? 'bg-rose-50 border-rose-200 text-rose-900'
                  : 'bg-amber-50 border-amber-200 text-amber-900'
              }`}
            >
              <div className="flex items-start gap-3">
                <AlertTriangle className={`w-5 h-5 shrink-0 mt-0.5 ${
                  signal.severity === 'CRITICAL' || signal.severity === 'HIGH' ? 'text-rose-600' : 'text-amber-600'
                }`} />
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-extrabold uppercase tracking-wider text-[10px] px-2 py-0.5 rounded-md bg-white border border-current">
                      {signal.signalType.replace(/_/g, ' ')}
                    </span>
                    <span className="font-bold text-[10px] uppercase">
                      Severity: {signal.severity}
                    </span>
                  </div>
                  <p className="mt-1 font-medium">{signal.message}</p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => handleResolveAnomaly(signal.id)}
                className="shrink-0 self-end sm:self-center px-3 py-1.5 rounded-xl bg-white border border-current font-bold text-xs hover:bg-slate-50 transition shadow-2xs"
              >
                Mark Resolved
              </button>
            </div>
          ))}
        </div>
      )}

      {/* 1. Header with Property & Floor Selectors */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">
            Room &amp; Bed Occupancy Grid
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Visual real-time floorplan with live bed allocation and maintenance status.
          </p>
        </div>

        {/* Filter Toolbar */}
        <div className="flex flex-wrap items-center gap-3">
          {/* Property Selector */}
          <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-2xs">
            <Building2 className="h-3.5 w-3.5 text-blue-600" />
            <select
              value={selectedProperty}
              onChange={(e) => setSelectedProperty(e.target.value)}
              className="bg-transparent focus:outline-none cursor-pointer"
            >
              <option value="sunrise">Sunrise PG &amp; Hostel</option>
              <option value="green-valley">Green Valley PG</option>
              <option value="elite">Elite CoLiving</option>
            </select>
          </div>

          {/* Floor Selector */}
          <div className="flex items-center gap-1 bg-slate-200/60 p-1 rounded-xl text-xs font-semibold">
            {[1, 2, 3].map((floorNum) => (
              <button
                key={floorNum}
                type="button"
                onClick={() => setSelectedFloor(floorNum)}
                className={`px-3 py-1 rounded-lg transition ${
                  selectedFloor === floorNum
                    ? 'bg-white text-slate-900 shadow-2xs font-bold'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Floor {floorNum}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setSelectedFloor(0)}
              className={`px-3 py-1 rounded-lg transition ${
                selectedFloor === 0
                  ? 'bg-white text-slate-900 shadow-2xs font-bold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              All Floors
            </button>
          </div>
        </div>
      </div>

      {/* 2. Status Legend Row */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-white border border-slate-200 p-4 shadow-2xs">
        <div className="flex items-center gap-6 text-xs font-semibold">
          <div className="flex items-center gap-2">
            <span className="h-3 w-3 rounded-md bg-emerald-500" />
            <span className="text-slate-700">Available (Vacant)</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="h-3 w-3 rounded-md bg-blue-500" />
            <span className="text-slate-700">Occupied</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="h-3 w-3 rounded-md bg-amber-500" />
            <span className="text-slate-700">Maintenance</span>
          </div>
        </div>

        <div className="text-xs text-slate-500 font-medium flex items-center gap-3">
          {telemetry?.summary ? (
            <div className="flex items-center gap-2">
              <span className="font-semibold text-slate-700">Live Occupancy Rate:</span>
              <span className="px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 font-bold">
                {telemetry.summary.occupancyRate}%
              </span>
              <span className="text-slate-500">
                ({telemetry.summary.occupiedBeds} occupied / {telemetry.summary.totalBeds} total)
              </span>
            </div>
          ) : (
            <div>
              Total Beds on View:{' '}
              <strong className="text-slate-900">
                {currentFloorRooms.reduce((acc, r) => acc + r.beds.length, 0)}
              </strong>{' '}
              (
              <span className="text-emerald-600 font-bold">
                {
                  currentFloorRooms
                    .flatMap((r) => r.beds)
                    .filter((b) => b.status === 'available').length
                }{' '}
                Available
              </span>
              )
            </div>
          )}
        </div>
      </div>

      {/* 3. Rooms Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {currentFloorRooms.map((room) => (
          <div
            key={room.number}
            className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs space-y-3 hover:shadow-xs hover:border-blue-200 transition"
          >
            {/* Room Header */}
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <div>
                <span className="font-extrabold text-sm text-slate-900">Room {room.number}</span>
                <span className="text-[10px] text-slate-500 block">{room.type}</span>
              </div>
              <span className="text-[11px] font-semibold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-md">
                {room.sharing} beds
              </span>
            </div>

            {/* Beds Grid */}
            <div className={`grid gap-2 ${room.sharing === 3 ? 'grid-cols-3' : 'grid-cols-2'}`}>
              {room.beds.map((bed) => {
                const isOccupied = bed.status === 'occupied';
                const isMaint = bed.status === 'maintenance';

                return (
                  <button
                    key={bed.id}
                    type="button"
                    onClick={() => setActiveBedModal(bed)}
                    className={`p-2.5 rounded-xl border text-center transition cursor-pointer flex flex-col justify-between h-20 ${
                      isOccupied
                        ? 'bg-blue-50/80 border-blue-200 text-blue-900 hover:bg-blue-100'
                        : isMaint
                        ? 'bg-amber-50/80 border-amber-200 text-amber-900 hover:bg-amber-100'
                        : 'bg-emerald-50/80 border-emerald-200 text-emerald-900 hover:bg-emerald-100'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-xs">{bed.label}</span>
                      <span
                        className={`h-2 w-2 rounded-full ${
                          isOccupied ? 'bg-blue-500' : isMaint ? 'bg-amber-500' : 'bg-emerald-500'
                        }`}
                      />
                    </div>

                    <div className="text-[10px] font-semibold truncate mt-1">
                      {isOccupied ? (
                        <span className="truncate block font-bold">{bed.residentName}</span>
                      ) : isMaint ? (
                        <span className="text-amber-700">Maintenance</span>
                      ) : (
                        <span className="text-emerald-700">Vacant</span>
                      )}
                    </div>

                    <div className="text-[9px] text-slate-400">
                      {isOccupied ? 'Occupied' : isMaint ? 'Repair' : 'Assign'}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      {/* Bed Detail / Action Modal */}
      {activeBedModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-4"
          onClick={() => setActiveBedModal(null)}
        >
          <div
            className="w-full max-w-sm rounded-3xl bg-white p-6 shadow-2xl border border-slate-200 space-y-4 animate-in fade-in zoom-in-95 duration-150"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center font-bold">
                  <Bed className="w-4 h-4" />
                </div>
                <h3 className="text-base font-bold text-slate-900">
                  Bed Slot {activeBedModal.label}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveBedModal(null)}
                className="rounded-full p-1 text-slate-400 hover:text-slate-600 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-2 text-xs">
              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <span className="text-slate-500">Current Status:</span>
                <span
                  className={`font-bold px-2 py-0.5 rounded-full text-[10px] border ${
                    activeBedModal.status === 'occupied'
                      ? 'bg-blue-50 text-blue-700 border-blue-200'
                      : activeBedModal.status === 'maintenance'
                      ? 'bg-amber-50 text-amber-700 border-amber-200'
                      : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  }`}
                >
                  {activeBedModal.status}
                </span>
              </div>
              {activeBedModal.residentName && (
                <div className="flex justify-between py-1.5 border-b border-slate-100">
                  <span className="text-slate-500">Resident:</span>
                  <span className="font-bold text-slate-900">{activeBedModal.residentName}</span>
                </div>
              )}
              {activeBedModal.rent && (
                <div className="flex justify-between py-1.5 border-b border-slate-100">
                  <span className="text-slate-500">Monthly Rent:</span>
                  <span className="font-bold text-slate-900">
                    ₹{activeBedModal.rent.toLocaleString('en-IN')}
                  </span>
                </div>
              )}
            </div>

            <div className="space-y-2 pt-2">
              {activeBedModal.status === 'available' ? (
                <Link
                  href="/owner/residents"
                  className="w-full flex items-center justify-center gap-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 py-2.5 text-xs font-bold text-white transition shadow-xs"
                >
                  <span>Allocate to Resident</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              ) : activeBedModal.status === 'occupied' ? (
                <Link
                  href="/owner/residents"
                  className="w-full flex items-center justify-center gap-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 py-2.5 text-xs font-bold text-white transition shadow-xs"
                >
                  <span>View Resident Details</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              ) : (
                <button
                  type="button"
                  onClick={() => handleMarkRepaired(activeBedModal.id)}
                  className="w-full rounded-xl bg-emerald-600 hover:bg-emerald-700 py-2.5 text-xs font-bold text-white transition shadow-xs"
                >
                  Mark as Repaired &amp; Available
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

