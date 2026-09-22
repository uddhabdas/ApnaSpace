'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { apiFetch } from '@/lib/api';

type PropertyDetail = {
  id: string;
  name: string;
  displayName: string | null;
  address: string | null;
  city: string | null;
  status: string;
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

  useEffect(() => {
    void (async () => {
      try {
        const token = localStorage.getItem('apnaspace_access_token') ?? undefined;
        const res = await apiFetch<PropertyDetail>(`/properties/${params.id}`, { token });
        if (!res.success) {
          setError(res.error?.message ?? 'Not found');
          return;
        }
        setProperty(res.data);
      } catch {
        setError('API unreachable');
      }
    })();
  }, [params.id]);

  if (error) {
    return <p className="text-sm text-amber-800">{error}</p>;
  }
  if (!property) {
    return <p className="text-sm text-muted">Loading property…</p>;
  }

  return (
    <main className="space-y-6">
      <div>
        <Link href="/owner/properties" className="text-sm text-brand hover:underline">
          ← Properties
        </Link>
        <h1 className="mt-2 text-2xl font-semibold">{property.displayName ?? property.name}</h1>
        <p className="mt-1 text-sm text-muted">
          {[property.address, property.city].filter(Boolean).join(', ') || 'No address set'}
        </p>
        <span className="mt-2 inline-block rounded-full bg-slate-100 px-2 py-0.5 text-xs">
          {property.status}
        </span>
      </div>

      {property.buildings.map((building) => (
        <section key={building.id} className="rounded-lg border border-slate-200 bg-white p-5">
          <h2 className="font-medium">
            {building.name} {building.code ? `(${building.code})` : ''}
          </h2>
          <div className="mt-4 space-y-4">
            {building.floors.map((floor) => (
              <div key={floor.id}>
                <h3 className="text-sm font-medium text-muted">
                  {floor.name} · Floor {floor.number}
                </h3>
                <div className="mt-2 grid gap-3 md:grid-cols-2">
                  {floor.rooms.map((room) => {
                    const occupied = room.beds.filter((b) => b.status === 'OCCUPIED').length;
                    return (
                      <div key={room.id} className="rounded-lg border border-slate-100 p-3">
                        <div className="flex items-center justify-between">
                          <p className="font-medium">Room {room.number}</p>
                          <p className="text-xs text-muted">
                            {occupied} / {room.beds.length || room.capacity}
                          </p>
                        </div>
                        <div className="mt-2 flex flex-wrap gap-2">
                          {room.beds.map((bed) => (
                            <span
                              key={bed.id}
                              className={`rounded-md px-2 py-1 text-xs ${
                                bed.status === 'AVAILABLE'
                                  ? 'bg-emerald-50 text-emerald-800'
                                  : bed.status === 'OCCUPIED'
                                    ? 'bg-slate-800 text-white'
                                    : 'bg-amber-50 text-amber-900'
                              }`}
                            >
                              [{bed.label}] {bed.status}
                            </span>
                          ))}
                          {room.beds.length === 0 && (
                            <span className="text-xs text-muted">No beds yet</span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </section>
      ))}
    </main>
  );
}
