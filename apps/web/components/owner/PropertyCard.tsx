import React from 'react';
import Link from 'next/link';
import { Building2, MapPin } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';

export type PropertyCardItem = {
  id: string;
  name: string;
  displayName?: string | null;
  city: string | null;
  address?: string | null;
  status: string;
  imageUrl?: string | null;
  buildingCount: number;
  roomCount: number;
  bedCount: number;
  occupiedBedCount: number;
  occupancyPercent: number;
};

export function PropertyCard({ property }: { property: PropertyCardItem }) {
  const statusUpper = (property.status || 'ACTIVE').toUpperCase();
  const badgeVariant =
    statusUpper === 'ACTIVE'
      ? 'success'
      : statusUpper === 'MAINTENANCE'
        ? 'warning'
        : 'neutral';

  const available = Math.max(0, (property.bedCount || 0) - (property.occupiedBedCount || 0));

  return (
    <div className="group bg-white rounded-2xl border border-surface-border/90 shadow-card hover:-translate-y-0.5 hover:shadow-card-hover hover:border-slate-300/80 transition-all duration-200 overflow-hidden flex flex-col">
      {/* Image Header */}
      <div className="relative h-40 bg-surface-soft overflow-hidden">
        {property.imageUrl ? (
          <img
            src={property.imageUrl}
            alt={property.displayName || property.name}
            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-[#FAF8F4] via-[#F0EBE3] to-[#EDF3FF] text-navy/40">
            <Building2 className="w-12 h-12 transition-transform duration-300 group-hover:scale-110" />
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-slate-900/20 via-transparent to-transparent pointer-events-none" />
        <div className="absolute top-3 right-3">
          <Badge variant={badgeVariant} dot className="shadow-subtle backdrop-blur-sm">
            {property.status || 'Active'}
          </Badge>
        </div>
        <div className="absolute bottom-2.5 left-3">
          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-white/90 backdrop-blur-sm text-ink shadow-subtle">
            {property.occupancyPercent ?? 0}% Occupied
          </span>
        </div>
      </div>

      {/* Body */}
      <div className="p-4 flex-1 flex flex-col justify-between gap-4">
        <div>
          <h3 className="text-base font-bold text-ink truncate">
            {property.displayName || property.name}
          </h3>
          <p className="mt-1 flex items-center gap-1 text-xs text-ink-muted truncate">
            <MapPin className="w-3.5 h-3.5 text-ink-light shrink-0" />
            <span>{[property.address, property.city].filter(Boolean).join(', ') || 'Location not set'}</span>
          </p>
        </div>

        {/* Metrics */}
        <div className="grid grid-cols-4 gap-2 pt-3 border-t border-surface-border text-center">
          <div>
            <p className="text-sm font-bold text-ink">{property.roomCount || 0}</p>
            <p className="text-[10px] text-ink-muted">Rooms</p>
          </div>
          <div>
            <p className="text-sm font-bold text-ink">{property.bedCount || 0}</p>
            <p className="text-[10px] text-ink-muted">Beds</p>
          </div>
          <div>
            <p className="text-sm font-bold text-status-occupied">{property.occupiedBedCount || 0}</p>
            <p className="text-[10px] text-ink-muted">Occupied</p>
          </div>
          <div>
            <p className="text-sm font-bold text-status-available">{available}</p>
            <p className="text-[10px] text-ink-muted">Available</p>
          </div>
        </div>

        {/* Actions */}
        <div className="grid grid-cols-2 gap-2 pt-1">
          <Link href={`/owner/properties/${property.id}`} className="w-full">
            <Button variant="outline" size="sm" className="w-full">
              View Details
            </Button>
          </Link>
          <Link href={`/owner/rooms?propertyId=${property.id}`} className="w-full">
            <Button variant="secondary" size="sm" className="w-full">
              Manage Rooms
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
