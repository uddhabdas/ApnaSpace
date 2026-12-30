'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { ArrowLeft, Building2, MapPin, Bed, Users, Settings, Sparkles } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { PageHeader } from '@/components/ui/PageHeader';
import { Card, CardHeader } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { LoadingState } from '@/components/ui/LoadingState';
import { DashboardStatCard } from '@/components/owner/DashboardStatCard';

type PropertyDetail = {
  id: string;
  name: string;
  displayName: string | null;
  address: string | null;
  city: string | null;
  status: string;
  amenities?: string[];
  buildings: Array<{
    id: string;
    name: string;
    code: string | null;
    status: string;
    floors: Array<{
      id: string;
      name: string;
      number: number;
      rooms: Array<{
        id: string;
        number: string;
        capacity: number;
        beds: Array<{ id: string; label: string; status: string }>;
      }>;
    }>;
  }>;
};

export default function PropertyDetailPage() {
  const params = useParams<{ id: string }>();
  const [property, setProperty] = useState<PropertyDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'overview' | 'rooms' | 'settings'>('overview');

  useEffect(() => {
    void (async () => {
      try {
        const token = localStorage.getItem('apnaspace_access_token') ?? undefined;
        const res = await apiFetch<PropertyDetail>(`/properties/${params.id}`, { token });
        if (!res.success) {
          setError(res.error?.message ?? 'Property not found');
          return;
        }
        setProperty(res.data);
      } catch {
        setError('Unable to reach API');
      }
    })();
  }, [params.id]);

  if (error) {
    return (
      <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
        {error}
      </div>
    );
  }

  if (!property) {
    return <LoadingState label="Loading property details..." />;
  }

  const allRooms = property.buildings.flatMap((b) => b.floors.flatMap((f) => f.rooms));
  const allBeds = allRooms.flatMap((r) => r.beds);
  const occupiedCount = allBeds.filter((b) => b.status === 'OCCUPIED').length;
  const availableCount = allBeds.filter((b) => b.status === 'AVAILABLE').length;
  const occupancyPct = allBeds.length > 0 ? Math.round((occupiedCount / allBeds.length) * 100) : 0;

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumb={
          <Link
            href="/owner/properties"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand hover:text-brand-dark"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Properties</span>
          </Link>
        }
        title={property.displayName ?? property.name}
        subtitle={
          <span className="inline-flex items-center gap-1.5">
            <MapPin className="w-3.5 h-3.5 text-ink-light" />
            {[property.address, property.city].filter(Boolean).join(', ') || 'No address set'}
          </span>
        }
        actions={
          <>
            <Badge variant={property.status === 'ACTIVE' ? 'success' : 'warning'}>
              {property.status}
            </Badge>
            <Link href={`/owner/rooms?propertyId=${property.id}`}>
              <Button variant="secondary" size="sm">
                Manage Rooms
              </Button>
            </Link>
            <Link href={`/owner/residents?propertyId=${property.id}`}>
              <Button size="sm">View Residents</Button>
            </Link>
          </>
        }
      />

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-surface-border pb-2">
        {(
          [
            { id: 'overview', label: 'Overview' },
            { id: 'rooms', label: `Rooms & Beds (${allRooms.length})` },
            { id: 'settings', label: 'Property Settings' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-colors ${
              activeTab === tab.id
                ? 'bg-brand-light text-brand'
                : 'text-ink-muted hover:text-ink hover:bg-slate-100'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <DashboardStatCard label="Buildings" value={property.buildings.length} icon={Building2} tone="brand" />
            <DashboardStatCard label="Total Rooms" value={allRooms.length} icon={Bed} tone="info" />
            <DashboardStatCard label="Occupied Beds" value={occupiedCount} subtext={`${occupancyPct}% occupied`} icon={Users} tone="success" />
            <DashboardStatCard label="Available Beds" value={availableCount} icon={Bed} tone="warning" />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <Card>
              <CardHeader title="Property Information" />
              <dl className="grid grid-cols-2 gap-4 text-xs">
                <div>
                  <dt className="text-ink-muted">Property Name</dt>
                  <dd className="font-semibold text-ink mt-0.5">{property.name}</dd>
                </div>
                <div>
                  <dt className="text-ink-muted">City</dt>
                  <dd className="font-semibold text-ink mt-0.5">{property.city || '—'}</dd>
                </div>
                <div className="col-span-2">
                  <dt className="text-ink-muted">Address</dt>
                  <dd className="font-semibold text-ink mt-0.5">{property.address || '—'}</dd>
                </div>
              </dl>
            </Card>

            <Card>
              <CardHeader title="Facilities & Amenities" />
              {property.amenities && property.amenities.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {property.amenities.map((a) => (
                    <Badge key={a} variant="brand">
                      <Sparkles className="w-3 h-3" />
                      {a}
                    </Badge>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-ink-muted">
                  Configure property facilities from Public Profile or Settings.
                </p>
              )}
            </Card>
          </div>
        </div>
      )}

      {activeTab === 'rooms' && (
        <div className="space-y-5">
          {property.buildings.map((building) => (
            <Card key={building.id}>
              <CardHeader
                title={`${building.name}${building.code ? ` (${building.code})` : ''}`}
                subtitle={`${building.floors.length} floor(s)`}
              />
              <div className="space-y-5">
                {building.floors.map((floor) => (
                  <div key={floor.id}>
                    <h4 className="text-xs font-bold uppercase tracking-wider text-ink-muted mb-2.5">
                      {floor.name} • Floor {floor.number}
                    </h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                      {floor.rooms.map((room) => {
                        const occ = room.beds.filter((b) => b.status === 'OCCUPIED').length;
                        return (
                          <div
                            key={room.id}
                            className="rounded-xl border border-surface-border p-3.5 bg-surface/60"
                          >
                            <div className="flex items-center justify-between mb-2.5">
                              <span className="text-sm font-bold text-ink">
                                Room {room.number}
                              </span>
                              <span className="text-xs font-medium text-ink-muted">
                                {occ} / {room.beds.length || room.capacity} occupied
                              </span>
                            </div>
                            <div className="flex flex-wrap gap-1.5">
                              {room.beds.map((bed) => (
                                <Link key={bed.id} href={`/owner/beds/${bed.id}`}>
                                  <Badge
                                    variant={
                                      bed.status === 'AVAILABLE'
                                        ? 'success'
                                        : bed.status === 'OCCUPIED'
                                        ? 'info'
                                        : 'warning'
                                    }
                                  >
                                    {bed.label} • {bed.status}
                                  </Badge>
                                </Link>
                              ))}
                              {room.beds.length === 0 && (
                                <span className="text-xs text-ink-light">No beds configured</span>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          ))}
        </div>
      )}

      {activeTab === 'settings' && (
        <Card>
          <CardHeader
            title="Property Settings"
            subtitle="Manage house rules, public listing, and operational preferences."
            action={
              <Link href="/owner/settings">
                <Button leftIcon={<Settings className="w-4 h-4" />} size="sm">
                  Open Global Settings
                </Button>
              </Link>
            }
          />
          <p className="text-xs text-ink-muted">
            Update curfew hours, billing cycle rules, and public profile visibility in Settings or Public Profile.
          </p>
        </Card>
      )}
    </div>
  );
}
