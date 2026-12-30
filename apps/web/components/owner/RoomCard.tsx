import React from 'react';
import Link from 'next/link';
import { Bed, Edit, Trash2, Plus } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';

export type RoomBedSummary = {
  id: string;
  label: string;
  status: string;
  residentName?: string;
};

export type RoomCardData = {
  id: string;
  number: string;
  roomKind: string;
  floorNumber: number;
  propertyName?: string;
  capacity: number;
  monthlyRentPaise: number;
  status: string;
  beds: RoomBedSummary[];
};

interface RoomCardProps {
  room: RoomCardData;
  onEdit: (room: RoomCardData) => void;
  onDelete: (room: RoomCardData) => void;
  onAddBed: (room: RoomCardData) => void;
}

export function RoomCard({ room, onEdit, onDelete, onAddBed }: RoomCardProps) {
  const occupiedCount = room.beds.filter((b) => b.status === 'OCCUPIED').length;
  const totalCount = room.beds.length || room.capacity;
  const isMaintenance = room.status === 'MAINTENANCE' || room.status === 'BLOCKED';
  const statusBadge = isMaintenance
    ? { label: 'Maintenance', variant: 'warning' as const }
    : occupiedCount >= totalCount && totalCount > 0
    ? { label: 'Occupied', variant: 'info' as const }
    : occupiedCount > 0
    ? { label: 'Partial', variant: 'brand' as const }
    : { label: 'Available', variant: 'success' as const };

  return (
    <div className="bg-white rounded-2xl border border-surface-border p-4 shadow-card hover:shadow-card-hover transition-shadow duration-150 flex flex-col justify-between gap-4">
      <div>
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="text-base font-bold text-ink">Room {room.number}</h3>
            <p className="text-xs text-ink-muted mt-0.5">
              {room.roomKind} • Floor {room.floorNumber}
              {room.propertyName ? ` • ${room.propertyName}` : ''}
            </p>
          </div>
          <Badge variant={statusBadge.variant}>{statusBadge.label}</Badge>
        </div>

        <div className="mt-3 flex items-center justify-between text-xs text-ink-muted">
          <span>
            Occupancy:{' '}
            <strong className="text-ink">
              {occupiedCount}/{totalCount}
            </strong>
          </span>
          <span className="font-semibold text-ink">
            ₹{Math.round((room.monthlyRentPaise || 0) / 100).toLocaleString('en-IN')}/mo
          </span>
        </div>

        {/* Beds */}
        <div className="mt-3 flex flex-wrap gap-1.5">
          {room.beds.map((bed) => (
            <Link key={bed.id} href={`/owner/beds/${bed.id}`}>
              <span
                className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg border text-[11px] font-semibold transition-colors ${
                  bed.status === 'AVAILABLE'
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                    : bed.status === 'OCCUPIED'
                    ? 'bg-blue-50 text-blue-700 border-blue-200 hover:bg-blue-100'
                    : 'bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-100'
                }`}
              >
                <Bed className="w-3 h-3" />
                {bed.label}
              </span>
            </Link>
          ))}
          {room.beds.length === 0 && (
            <span className="text-[11px] text-ink-light">No beds added yet</span>
          )}
        </div>
      </div>

      {/* Actions */}
      <div className="flex items-center justify-between gap-2 pt-3 border-t border-surface-border">
        <Button variant="secondary" size="sm" leftIcon={<Plus className="w-3.5 h-3.5" />} onClick={() => onAddBed(room)}>
          Add Bed
        </Button>
        <div className="flex items-center gap-1">
          <Button variant="ghost" size="icon" onClick={() => onEdit(room)} aria-label="Edit room">
            <Edit className="w-4 h-4" />
          </Button>
          <Button variant="ghost" size="icon" onClick={() => onDelete(room)} aria-label="Delete room">
            <Trash2 className="w-4 h-4 text-status-overdue" />
          </Button>
        </div>
      </div>
    </div>
  );
}
