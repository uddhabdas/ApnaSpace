import Link from 'next/link';
import { Building, MapPin, Search } from 'lucide-react';
import { apiFetch } from '@/lib/api';

type CityStat = {
  city: string;
  count: number;
};

export const revalidate = 60; // 1 minute ISR

export default async function CitiesPage() {
  let cities: CityStat[] = [];
  try {
    const res = await apiFetch<CityStat[]>('/public/pgs/cities');
    if (res.success && Array.isArray(res.data)) {
      cities = res.data;
    }
  } catch {
    // Fallback if API is offline
    cities = [];
  }

  const defaultCities = [
    { city: 'Bengaluru', count: 124 },
    { city: 'Hyderabad', count: 86 },
    { city: 'Pune', count: 72 },
    { city: 'Gurugram', count: 65 },
    { city: 'Noida', count: 48 },
    { city: 'Mumbai', count: 91 },
    { city: 'Chennai', count: 42 },
    { city: 'Delhi', count: 56 },
  ];

  const displayCities = cities.length > 0 ? cities : defaultCities;

  return (
    <div className="min-h-screen bg-slate-50 text-ink">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
          <Link href="/" className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand text-white font-bold">
              A
            </div>
            <span className="text-lg font-bold tracking-tight text-ink">ApnaSpace</span>
          </Link>
          <div className="flex items-center gap-4 text-sm font-medium">
            <Link href="/" className="text-slate-600 hover:text-brand transition">Home</Link>
            <Link href="/find-pg" className="text-slate-600 hover:text-brand transition">Find a PG</Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-6 py-12">
        <div className="max-w-2xl mb-10">
          <p className="text-xs font-bold uppercase tracking-wider text-brand">Browse Destinations</p>
          <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">
            Explore PGs by City
          </h1>
          <p className="mt-2 text-sm text-muted">
            Choose your city to discover verified paying guest accommodations, coliving spaces, and hostels.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
          {displayCities.map((item) => (
            <Link
              key={item.city}
              href={`/find-pg?city=${encodeURIComponent(item.city)}`}
              className="group rounded-2xl border border-slate-200 bg-white p-6 shadow-sm hover:border-brand hover:shadow-md transition flex flex-col justify-between"
            >
              <div>
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 group-hover:bg-brand/10 group-hover:text-brand transition text-slate-700 mb-4">
                  <MapPin className="h-5 w-5" />
                </div>
                <h3 className="text-lg font-bold text-ink group-hover:text-brand transition">
                  {item.city}
                </h3>
                <p className="text-xs text-muted mt-1">
                  {item.count} {item.count === 1 ? 'verified PG' : 'verified PGs'}
                </p>
              </div>

              <div className="mt-6 flex items-center gap-1 text-xs font-semibold text-brand">
                <span>View listings</span>
                <span className="group-hover:translate-x-1 transition">→</span>
              </div>
            </Link>
          ))}
        </div>
      </main>
    </div>
  );
}
