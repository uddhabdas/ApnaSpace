'use client';

import { useEffect, useState, useCallback, useTransition, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Search, MapPin, Navigation, IndianRupee, Utensils, Users, Building, SlidersHorizontal, ArrowUpDown } from 'lucide-react';
import { apiFetch } from '@/lib/api';

type PublicPgCard = {
  id: string;
  slug: string;
  name: string;
  shortDescription?: string;
  coverImageUrl?: string;
  logoUrl?: string;
  city?: string;
  locality?: string;
  genderPolicy: string;
  foodIncluded: boolean;
  startingPricePaise: number;
  minPricePaise?: number;
  maxPricePaise?: number;
  amenities: string[];
  distanceKm?: number;
};

function FindPgContent() {
  const searchParams = useSearchParams();
  const initialCity = searchParams.get('city') || '';
  const initialQ = searchParams.get('q') || '';

  const [pgs, setPgs] = useState<PublicPgCard[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filters
  const [city, setCity] = useState(initialCity);
  const [locality, setLocality] = useState('');
  const [q, setQ] = useState(initialQ);
  const [genderPolicy, setGenderPolicy] = useState('');
  const [foodIncluded, setFoodIncluded] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [sortBy, setSortBy] = useState('newest');
  const [page, setPage] = useState(1);

  // Geolocation
  const [isNearMe, setIsNearMe] = useState(false);
  const [userCoords, setUserCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [geoLocating, setGeoLocating] = useState(false);

  const fetchPgs = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      if (isNearMe && userCoords) {
        const queryParams = new URLSearchParams({
          lat: String(userCoords.lat),
          lng: String(userCoords.lng),
          radiusKm: '25',
          limit: '20',
        });
        if (genderPolicy) queryParams.set('genderPolicy', genderPolicy);
        const res = await apiFetch<PublicPgCard[]>(`/public/pgs/nearby?${queryParams}`);
        if (!res.success) {
          setError(res.error?.message || 'Failed to fetch nearby PGs');
          return;
        }
        setPgs(res.data);
        setTotal(res.data.length);
      } else {
        const queryParams = new URLSearchParams({
          page: String(page),
          limit: '12',
          sortBy: sortBy === 'price_asc' ? 'price' : sortBy === 'price_desc' ? 'price' : 'createdAt',
          sortOrder: sortBy === 'price_desc' ? 'desc' : sortBy === 'price_asc' ? 'asc' : 'desc',
        });
        if (city) queryParams.set('city', city);
        if (locality) queryParams.set('locality', locality);
        if (q) queryParams.set('q', q);
        if (genderPolicy) queryParams.set('genderPolicy', genderPolicy);
        if (foodIncluded !== '') queryParams.set('foodIncluded', foodIncluded);
        if (maxPrice) queryParams.set('maxPricePaise', String(Number(maxPrice) * 100));

        const res = await apiFetch<PublicPgCard[]>(`/public/pgs?${queryParams}`);
        if (!res.success) {
          setError(res.error?.message || 'Failed to search PGs');
          return;
        }
        setPgs(res.data);
        if (res.meta) {
          setTotal(res.meta.total);
        } else {
          setTotal(res.data.length);
        }
      }
    } catch {
      setError('Unable to connect to discovery service. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [city, locality, q, genderPolicy, foodIncluded, maxPrice, sortBy, page, isNearMe, userCoords]);

  useEffect(() => {
    fetchPgs();
  }, [fetchPgs]);

  const handleNearMeClick = () => {
    if (isNearMe) {
      setIsNearMe(false);
      setUserCoords(null);
      return;
    }

    if (!navigator.geolocation) {
      alert('Geolocation is not supported by your browser');
      return;
    }

    setGeoLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGeoLocating(false);
        setUserCoords({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        });
        setIsNearMe(true);
        setPage(1);
      },
      (err) => {
        setGeoLocating(false);
        alert(`Location access denied or failed: ${err.message}`);
      },
      { timeout: 8000 },
    );
  };

  const handleResetFilters = () => {
    setCity('');
    setLocality('');
    setQ('');
    setGenderPolicy('');
    setFoodIncluded('');
    setMaxPrice('');
    setSortBy('newest');
    setIsNearMe(false);
    setUserCoords(null);
    setPage(1);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-ink">
      {/* Top Header */}
      <header className="border-b border-slate-200 bg-white sticky top-0 z-30">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
          <Link href="/" className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand text-white font-bold">
              A
            </div>
            <span className="text-lg font-bold tracking-tight text-ink">ApnaSpace</span>
          </Link>
          <div className="flex items-center gap-4 text-sm font-medium">
            <Link href="/" className="text-slate-600 hover:text-brand transition">Home</Link>
            <Link href="/cities" className="text-slate-600 hover:text-brand transition">Cities</Link>
            <Link href="/owner" className="rounded-lg bg-brand px-3 py-1.5 text-xs text-white">Owner Login</Link>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="mx-auto max-w-7xl px-4 sm:px-6 py-8">
        {/* Search & Filter Bar */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-4 mb-8">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {/* City */}
            <div className="relative">
              <MapPin className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
              <input
                type="text"
                placeholder="City (e.g. Bengaluru)"
                value={city}
                onChange={(e) => { setCity(e.target.value); setIsNearMe(false); setPage(1); }}
                className="w-full rounded-xl border border-slate-200 pl-9 pr-3 py-2 text-sm text-ink placeholder:text-slate-400 focus:border-brand focus:outline-none"
              />
            </div>

            {/* Locality */}
            <div className="relative">
              <Building className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
              <input
                type="text"
                placeholder="Locality (e.g. Koramangala)"
                value={locality}
                onChange={(e) => { setLocality(e.target.value); setIsNearMe(false); setPage(1); }}
                className="w-full rounded-xl border border-slate-200 pl-9 pr-3 py-2 text-sm text-ink placeholder:text-slate-400 focus:border-brand focus:outline-none"
              />
            </div>

            {/* Search keywords */}
            <div className="relative">
              <Search className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
              <input
                type="text"
                placeholder="Search PG name or keyword..."
                value={q}
                onChange={(e) => { setQ(e.target.value); setPage(1); }}
                className="w-full rounded-xl border border-slate-200 pl-9 pr-3 py-2 text-sm text-ink placeholder:text-slate-400 focus:border-brand focus:outline-none"
              />
            </div>

            {/* Near Me Button */}
            <button
              type="button"
              onClick={handleNearMeClick}
              disabled={geoLocating}
              className={`inline-flex items-center justify-center gap-2 rounded-xl border px-4 py-2 text-sm font-semibold transition shadow-xs ${
                isNearMe
                  ? 'border-brand bg-brand text-white'
                  : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
              }`}
            >
              <Navigation className={`h-4 w-4 ${geoLocating ? 'animate-spin' : ''}`} />
              {geoLocating ? 'Locating...' : isNearMe ? 'Near Me Active (25km)' : 'Find Near Me (GPS)'}
            </button>
          </div>

          {/* Secondary Filters */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-100 text-xs">
            <div className="flex flex-wrap items-center gap-3">
              {/* Gender */}
              <div className="flex items-center gap-1.5">
                <Users className="h-3.5 w-3.5 text-slate-400" />
                <select
                  value={genderPolicy}
                  onChange={(e) => { setGenderPolicy(e.target.value); setPage(1); }}
                  className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-slate-700 focus:outline-none text-xs"
                >
                  <option value="">All Genders</option>
                  <option value="MALE">Gents Only</option>
                  <option value="FEMALE">Ladies Only</option>
                  <option value="COED">Co-ed</option>
                </select>
              </div>

              {/* Food */}
              <div className="flex items-center gap-1.5">
                <Utensils className="h-3.5 w-3.5 text-slate-400" />
                <select
                  value={foodIncluded}
                  onChange={(e) => { setFoodIncluded(e.target.value); setPage(1); }}
                  className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-slate-700 focus:outline-none text-xs"
                >
                  <option value="">Food Preference</option>
                  <option value="true">Food Included</option>
                  <option value="false">Without Food</option>
                </select>
              </div>

              {/* Max Budget */}
              <div className="flex items-center gap-1.5">
                <IndianRupee className="h-3.5 w-3.5 text-slate-400" />
                <input
                  type="number"
                  placeholder="Max Budget (₹/mo)"
                  value={maxPrice}
                  onChange={(e) => { setMaxPrice(e.target.value); setPage(1); }}
                  className="w-32 rounded-lg border border-slate-200 px-2 py-1 text-slate-700 focus:outline-none text-xs"
                />
              </div>

              {/* Reset */}
              <button
                type="button"
                onClick={handleResetFilters}
                className="text-muted hover:text-rose-600 underline text-xs"
              >
                Reset filters
              </button>
            </div>

            {/* Sort Order */}
            <div className="flex items-center gap-2">
              <ArrowUpDown className="h-3.5 w-3.5 text-slate-400" />
              <select
                value={sortBy}
                onChange={(e) => { setSortBy(e.target.value); setPage(1); }}
                className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-slate-700 focus:outline-none text-xs"
              >
                <option value="newest">Newest First</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
              </select>
            </div>
          </div>
        </div>

        {/* Results Info */}
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-bold text-ink">
            {isNearMe ? 'Verified PGs Near Your Location' : 'Discover Paying Guest Accommodations'}
          </h2>
          <span className="text-xs font-semibold text-slate-500 bg-white px-3 py-1 rounded-full border border-slate-200">
            {total} {total === 1 ? 'PG found' : 'PGs found'}
          </span>
        </div>

        {/* Error Notification */}
        {error && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700 mb-6">
            {error}
          </div>
        )}

        {/* Listings Grid */}
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div key={i} className="h-80 rounded-2xl border border-slate-200 bg-white animate-pulse p-4 space-y-4">
                <div className="h-44 bg-slate-200 rounded-xl" />
                <div className="h-5 bg-slate-200 rounded w-3/4" />
                <div className="h-4 bg-slate-200 rounded w-1/2" />
                <div className="h-6 bg-slate-200 rounded w-1/3" />
              </div>
            ))}
          </div>
        ) : pgs.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
            <Building className="mx-auto h-12 w-12 text-slate-300 mb-3" />
            <h3 className="text-base font-semibold text-ink">No PGs found matching your search</h3>
            <p className="mt-1 text-xs text-muted max-w-sm mx-auto">
              Try adjusting your city, budget, or clearing filter criteria to discover more properties.
            </p>
            <button
              type="button"
              onClick={handleResetFilters}
              className="mt-4 rounded-xl bg-brand px-4 py-2 text-xs font-semibold text-white hover:bg-brand/90 transition"
            >
              Clear All Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {pgs.map((pg) => {
              const startingRent = pg.startingPricePaise ? Math.round(pg.startingPricePaise / 100) : null;
              return (
                <Link
                  key={pg.id}
                  href={`/pg/${pg.slug}`}
                  className="group flex flex-col rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-sm hover:shadow-md hover:border-slate-300 transition"
                >
                  {/* Image / Cover banner */}
                  <div className="relative h-48 w-full bg-slate-100 overflow-hidden">
                    {pg.coverImageUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={pg.coverImageUrl}
                        alt={pg.name}
                        className="h-full w-full object-cover group-hover:scale-105 transition duration-300"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-slate-100 to-slate-200 text-slate-400">
                        <Building className="h-12 w-12 stroke-[1.2]" />
                      </div>
                    )}

                    {/* Gender badge */}
                    <div className="absolute top-3 left-3 flex gap-1.5">
                      <span className="rounded-full bg-black/60 backdrop-blur-sm px-2.5 py-0.5 text-[10px] font-semibold tracking-wide text-white uppercase">
                        {pg.genderPolicy === 'MALE' ? 'Gents' : pg.genderPolicy === 'FEMALE' ? 'Ladies' : 'Co-ed'}
                      </span>
                      {pg.foodIncluded && (
                        <span className="rounded-full bg-emerald-600/80 backdrop-blur-sm px-2.5 py-0.5 text-[10px] font-semibold text-white">
                          Food Incl.
                        </span>
                      )}
                    </div>

                    {/* Distance badge if nearby */}
                    {pg.distanceKm !== undefined && (
                      <span className="absolute bottom-3 right-3 rounded-full bg-white/90 backdrop-blur-sm px-2.5 py-0.5 text-[10px] font-bold text-ink shadow-xs">
                        {pg.distanceKm} km away
                      </span>
                    )}
                  </div>

                  {/* Body */}
                  <div className="flex flex-1 flex-col justify-between p-5 space-y-3">
                    <div>
                      <h3 className="font-bold text-ink text-base group-hover:text-brand transition line-clamp-1">
                        {pg.name}
                      </h3>
                      <p className="flex items-center gap-1 text-xs text-muted mt-1">
                        <MapPin className="h-3 w-3 shrink-0 text-slate-400" />
                        <span className="truncate">{[pg.locality, pg.city].filter(Boolean).join(', ') || 'Location listed'}</span>
                      </p>
                      {pg.shortDescription && (
                        <p className="text-xs text-slate-600 mt-2 line-clamp-2 leading-relaxed">
                          {pg.shortDescription}
                        </p>
                      )}
                    </div>

                    {/* Amenities pills */}
                    {pg.amenities && pg.amenities.length > 0 && (
                      <div className="flex flex-wrap gap-1 pt-1">
                        {pg.amenities.slice(0, 3).map((amenity) => (
                          <span
                            key={amenity}
                            className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-600"
                          >
                            {amenity}
                          </span>
                        ))}
                        {pg.amenities.length > 3 && (
                          <span className="text-[10px] text-muted self-center">
                            +{pg.amenities.length - 3} more
                          </span>
                        )}
                      </div>
                    )}

                    {/* Footer / Price */}
                    <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                      <div>
                        <span className="text-[10px] uppercase text-muted font-medium block">Starting from</span>
                        <div className="flex items-baseline gap-0.5">
                          <span className="text-sm font-semibold text-ink">₹</span>
                          <span className="text-lg font-bold text-ink">
                            {startingRent ? startingRent.toLocaleString('en-IN') : 'Contact'}
                          </span>
                          <span className="text-xs text-muted font-normal">/mo</span>
                        </div>
                      </div>

                      <span className="rounded-lg bg-slate-100 group-hover:bg-brand group-hover:text-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition">
                        View Details
                      </span>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}

        {/* Pagination */}
        {!isNearMe && total > 12 && (
          <div className="mt-10 flex items-center justify-center gap-3">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40 transition"
            >
              Previous
            </button>
            <span className="text-xs font-medium text-slate-600">
              Page {page} of {Math.ceil(total / 12)}
            </span>
            <button
              type="button"
              disabled={page >= Math.ceil(total / 12)}
              onClick={() => setPage((p) => p + 1)}
              className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40 transition"
            >
              Next
            </button>
          </div>
        )}
      </main>
    </div>
  );
}

export default function FindPgPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
          <div className="flex flex-col items-center gap-3">
            <div className="h-8 w-8 animate-spin rounded-full border-2 border-brand border-t-transparent" />
            <p className="text-xs font-medium text-slate-500">Loading discovery...</p>
          </div>
        </div>
      }
    >
      <FindPgContent />
    </Suspense>
  );
}
