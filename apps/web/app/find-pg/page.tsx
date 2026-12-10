'use client';

import { useEffect, useState, useCallback, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  Search,
  MapPin,
  Star,
  ShieldCheck,
  Building2,
  SlidersHorizontal,
  ChevronDown,
  Navigation,
  Sparkles,
  Wifi,
  Utensils,
  Wind,
  Check,
  Plus,
  Minus,
  RefreshCw,
} from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { usePlatformCities } from '@/hooks/use-platform-cities';
import { Logo } from '@/components/ui/Logo';

type PublicPgCard = {
  id: string;
  slug: string;
  name: string;
  shortDescription?: string;
  coverImageUrl?: string;
  city?: string;
  locality?: string;
  genderPolicy: string;
  foodIncluded: boolean;
  startingPricePaise: number;
  amenities: string[];
  rating?: number;
  reviewCount?: number;
  coords?: { x: number; y: number; price: string };
};

const DEFAULT_PGS: PublicPgCard[] = [
  {
    id: 'pg-1',
    slug: 'sunrise-pg-hostel',
    name: 'Sunrise PG & Hostel',
    locality: 'HSR Layout',
    city: 'Bengaluru',
    genderPolicy: 'COED',
    foodIncluded: true,
    startingPricePaise: 850000,
    coverImageUrl: 'https://images.unsplash.com/photo-1555854877-bab0e564b8d5?auto=format&fit=crop&w=700&q=80',
    amenities: ['AC', 'Food', 'WiFi', 'Washing Machine', '24/7 Security'],
    rating: 4.7,
    reviewCount: 236,
    coords: { x: 38, y: 35, price: '₹8.5K' },
  },
  {
    id: 'pg-2',
    slug: 'green-valley-pg',
    name: 'Green Valley PG',
    locality: 'Koramangala',
    city: 'Bengaluru',
    genderPolicy: 'MALE',
    foodIncluded: true,
    startingPricePaise: 650000,
    coverImageUrl: 'https://images.unsplash.com/photo-1595526114035-0d45ed16cfbf?auto=format&fit=crop&w=700&q=80',
    amenities: ['Non-AC', 'Food', 'WiFi', 'Daily Housekeeping'],
    rating: 4.5,
    reviewCount: 189,
    coords: { x: 55, y: 48, price: '₹6.5K' },
  },
  {
    id: 'pg-3',
    slug: 'elite-coliving',
    name: 'Elite CoLiving',
    locality: 'Marathahalli',
    city: 'Bengaluru',
    genderPolicy: 'COED',
    foodIncluded: false,
    startingPricePaise: 1000000,
    coverImageUrl: 'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=700&q=80',
    amenities: ['AC', 'Food', 'Gym', 'Parking', 'High-Speed WiFi'],
    rating: 4.6,
    reviewCount: 321,
    coords: { x: 70, y: 30, price: '₹10K' },
  },
  {
    id: 'pg-4',
    slug: 'urban-nest-pg',
    name: 'Urban Nest PG',
    locality: 'Whitefield',
    city: 'Bengaluru',
    genderPolicy: 'FEMALE',
    foodIncluded: true,
    startingPricePaise: 900000,
    coverImageUrl: 'https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=700&q=80',
    amenities: ['AC', 'Food', 'WiFi', 'Power Backup'],
    rating: 4.4,
    reviewCount: 178,
    coords: { x: 80, y: 62, price: '₹9K' },
  },
  {
    id: 'pg-5',
    slug: 'maple-residency',
    name: 'Maple Residency & Suites',
    locality: 'Indiranagar',
    city: 'Bengaluru',
    genderPolicy: 'COED',
    foodIncluded: true,
    startingPricePaise: 1150000,
    coverImageUrl: 'https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=700&q=80',
    amenities: ['AC', 'Food', 'WiFi', 'Attached Bathroom', 'Balcony'],
    rating: 4.8,
    reviewCount: 295,
    coords: { x: 45, y: 22, price: '₹11.5K' },
  },
  {
    id: 'pg-6',
    slug: 'skyline-comforts',
    name: 'Skyline Comforts',
    locality: 'Electronic City',
    city: 'Bengaluru',
    genderPolicy: 'MALE',
    foodIncluded: true,
    startingPricePaise: 750000,
    coverImageUrl: 'https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?auto=format&fit=crop&w=700&q=80',
    amenities: ['Food', 'WiFi', 'Geyser', 'Laundry'],
    rating: 4.3,
    reviewCount: 112,
    coords: { x: 30, y: 70, price: '₹7.5K' },
  },
];

const FILTER_PILLS = [
  { id: 'all', label: 'All' },
  { id: 'pg', label: 'PG' },
  { id: 'hostel', label: 'Hostel' },
  { id: 'coliving', label: 'Coliving' },
  { id: 'boys', label: 'Boys' },
  { id: 'girls', label: 'Girls' },
  { id: 'ac', label: 'AC' },
  { id: 'non-ac', label: 'Non-AC' },
  { id: 'food', label: 'Food Included' },
];

function FindPgContent() {
  const searchParams = useSearchParams();
  const initialCity = searchParams.get('city') || 'Bengaluru';
  const initialQ = searchParams.get('q') || '';

  const [city, setCity] = useState(initialCity);
  const [searchQuery, setSearchQuery] = useState(initialQ);
  const [activePill, setActivePill] = useState('all');
  const [sortBy, setSortBy] = useState('relevance');
  const [selectedPgId, setSelectedPgId] = useState<string | null>('pg-1');
  const [pgs, setPgs] = useState<PublicPgCard[]>(DEFAULT_PGS);
  const [loading, setLoading] = useState(false);
  const { cities: platformCities } = usePlatformCities();

  useEffect(() => {
    if (!platformCities.length) return;
    if (!platformCities.some((c) => c.name === city)) {
      setCity(platformCities[0]!.name);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- sync once catalog loads
  }, [platformCities]);

  // Fetch from API or fallback to mock
  useEffect(() => {
    let isMounted = true;
    async function load() {
      setLoading(true);
      try {
        const queryParams = new URLSearchParams();
        if (city) queryParams.set('city', city);
        if (searchQuery) queryParams.set('q', searchQuery);
        const res = await apiFetch<PublicPgCard[]>(`/public/pgs?${queryParams.toString()}`);
        if (isMounted) {
          if (res.success && res.data && res.data.length > 0) {
            setPgs(res.data);
          } else {
            setPgs(DEFAULT_PGS);
          }
        }
      } catch {
        if (isMounted) setPgs(DEFAULT_PGS);
      } finally {
        if (isMounted) setLoading(false);
      }
    }
    load();
    return () => {
      isMounted = false;
    };
  }, [city, searchQuery]);

  // Filter local results based on active pill
  const filteredPgs = pgs.filter((p) => {
    if (activePill === 'all') return true;
    if (activePill === 'boys') return p.genderPolicy === 'MALE';
    if (activePill === 'girls') return p.genderPolicy === 'FEMALE';
    if (activePill === 'coliving') return p.genderPolicy === 'COED';
    if (activePill === 'food') return p.foodIncluded;
    if (activePill === 'ac') return p.amenities?.some((a) => a.toLowerCase().includes('ac'));
    if (activePill === 'non-ac') return p.amenities?.some((a) => a.toLowerCase().includes('non-ac'));
    return true;
  });

  return (
    <div className="min-h-screen bg-slate-50 text-ink selection:bg-brand selection:text-white flex flex-col">
      {/* 1. Top Navbar */}
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 sm:px-6 py-3 gap-4">
          {/* Logo */}
          <Link href="/" className="flex items-center shrink-0 group">
            <Logo height={36} priority />
          </Link>

          {/* Search bar with city badge */}
          <div className="flex-1 max-w-2xl flex items-center rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 focus-within:border-brand focus-within:bg-white transition shadow-xs">
            {/* City dropdown */}
            <div className="flex items-center gap-1.5 border-r border-slate-200 pr-3 mr-3 text-xs font-semibold text-slate-700 shrink-0">
              <MapPin className="h-3.5 w-3.5 text-brand" />
              <select
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="bg-transparent focus:outline-none cursor-pointer max-w-[8rem] truncate"
              >
                {(platformCities.length ? platformCities : [{ id: 'fb', name: city }]).map((c) => (
                  <option key={c.id} value={c.name}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Keyword input */}
            <Search className="h-4 w-4 text-slate-400 shrink-0 mr-2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by area, college or landmark..."
              className="w-full bg-transparent text-xs sm:text-sm text-ink placeholder:text-slate-400 focus:outline-none"
            />
          </div>

          {/* Right Links */}
          <div className="flex items-center gap-3 shrink-0">
            <Link
              href="/login"
              className="hidden md:inline-flex text-xs font-semibold text-slate-700 hover:text-brand px-2.5 py-1.5"
            >
              Sign In
            </Link>
            <Link
              href="/owner"
              className="hidden sm:inline-flex rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition shadow-xs"
            >
              List Property
            </Link>
            <Link
              href="/resident"
              className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-50 text-brand font-bold text-xs border border-brand/20"
            >
              AD
            </Link>
          </div>
        </div>

        {/* Quick Filter Chips Bar */}
        <div className="border-t border-slate-100 bg-white px-4 sm:px-6 py-2.5">
          <div className="mx-auto max-w-7xl flex items-center gap-2 overflow-x-auto scrollbar-none">
            {FILTER_PILLS.map((pill) => (
              <button
                key={pill.id}
                type="button"
                onClick={() => setActivePill(pill.id)}
                className={`rounded-full px-3.5 py-1 text-xs font-medium whitespace-nowrap transition ${
                  activePill === pill.id
                    ? 'bg-brand text-white shadow-xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-900'
                }`}
              >
                {pill.label}
              </button>
            ))}
            <button
              type="button"
              className="ml-auto inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50 shrink-0"
            >
              <SlidersHorizontal className="h-3 w-3" />
              <span>More Filters</span>
            </button>
          </div>
        </div>
      </header>

      {/* 2. Main Two-Column Split Layout (List + Map) */}
      <div className="flex-1 mx-auto max-w-7xl w-full px-4 sm:px-6 py-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Listings */}
        <div className="lg:col-span-7 space-y-4">
          {/* Header Row */}
          <div className="flex items-center justify-between pb-2">
            <div>
              <h1 className="text-lg font-bold text-ink">
                {filteredPgs.length} PGs found in {city}
              </h1>
              <p className="text-xs text-muted">Showing verified paying guest &amp; hostel accommodations</p>
            </div>

            {/* Sort Dropdown */}
            <div className="flex items-center gap-1.5 text-xs text-slate-600 bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 shadow-xs">
              <span className="text-muted font-normal">Sort by:</span>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="bg-transparent font-semibold text-ink focus:outline-none cursor-pointer"
              >
                <option value="relevance">Relevance</option>
                <option value="price-low">Price: Low to High</option>
                <option value="price-high">Price: High to Low</option>
                <option value="rating">Highest Rated</option>
              </select>
            </div>
          </div>

          {/* Cards List */}
          <div className="space-y-4">
            {filteredPgs.map((pg) => {
              const rent = Math.round(pg.startingPricePaise / 100);
              const isSelected = selectedPgId === pg.id;
              return (
                <div
                  key={pg.id}
                  onMouseEnter={() => setSelectedPgId(pg.id)}
                  className={`group rounded-2xl border bg-white p-3 sm:p-4 shadow-subtle hover:shadow-card-hover transition duration-200 flex flex-col sm:flex-row gap-4 ${
                    isSelected ? 'border-brand ring-1 ring-brand/30' : 'border-slate-200'
                  }`}
                >
                  {/* Property Image */}
                  <div className="relative sm:w-56 h-48 sm:h-auto rounded-xl overflow-hidden bg-slate-100 shrink-0">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={pg.coverImageUrl}
                      alt={pg.name}
                      className="h-full w-full object-cover group-hover:scale-105 transition duration-300"
                    />
                    <div className="absolute top-2.5 left-2.5">
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-600/90 backdrop-blur-sm px-2.5 py-0.5 text-[10px] font-semibold text-white shadow-xs">
                        <ShieldCheck className="h-3 w-3" />
                        Verified
                      </span>
                    </div>
                  </div>

                  {/* Property Details */}
                  <div className="flex-1 flex flex-col justify-between space-y-3">
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h2 className="text-base font-bold text-ink group-hover:text-brand transition">
                            <Link href={`/pg/${pg.slug}`}>{pg.name}</Link>
                          </h2>
                          <p className="flex items-center gap-1 text-xs text-muted mt-0.5">
                            <MapPin className="h-3 w-3 text-slate-400 shrink-0" />
                            <span>{pg.locality}, {pg.city}</span>
                          </p>
                        </div>

                        {/* Star Rating */}
                        {pg.rating && (
                          <div className="flex items-center gap-1 rounded-md bg-amber-50 px-2 py-0.5 text-xs font-bold text-amber-700 shrink-0 border border-amber-200/60">
                            <Star className="h-3.5 w-3.5 fill-amber-500 text-amber-500" />
                            <span>{pg.rating}</span>
                            <span className="text-[10px] text-muted font-normal">({pg.reviewCount})</span>
                          </div>
                        )}
                      </div>

                      {/* Amenity tags */}
                      <div className="flex flex-wrap items-center gap-1.5 mt-3">
                        {pg.amenities.slice(0, 4).map((a) => (
                          <span
                            key={a}
                            className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600"
                          >
                            {a}
                          </span>
                        ))}
                      </div>
                    </div>

                    {/* Bottom Pricing & Action */}
                    <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                      <div>
                        <div className="flex items-baseline gap-1">
                          <span className="text-lg font-extrabold text-ink">
                            ₹{rent.toLocaleString('en-IN')}
                          </span>
                          <span className="text-xs text-muted font-normal">/ month</span>
                        </div>
                      </div>

                      <Link
                        href={`/pg/${pg.slug}`}
                        className="inline-flex items-center justify-center rounded-xl bg-brand px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-brand-600 transition"
                      >
                        View Details
                      </Link>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Column: Interactive Map Preview */}
        <div className="hidden lg:block lg:col-span-5 relative">
          <div className="sticky top-28 h-[calc(100vh-130px)] rounded-2xl border border-slate-200 bg-slate-100 overflow-hidden shadow-subtle flex flex-col">
            {/* Map Canvas with simulated interactive pins */}
            <div className="relative flex-1 bg-[#E8ECEF] overflow-hidden">
              {/* Subtle Road Grid Background */}
              <svg className="absolute inset-0 w-full h-full opacity-40" xmlns="http://www.w3.org/2000/svg">
                <defs>
                  <pattern id="grid" width="80" height="80" patternUnits="userSpaceOnUse">
                    <path d="M 80 0 L 0 0 0 80" fill="none" stroke="#CBD5E1" strokeWidth="1.5" />
                  </pattern>
                </defs>
                <rect width="100%" height="100%" fill="url(#grid)" />
                <path d="M 0 100 Q 200 150 400 80 T 800 200" fill="none" stroke="#94A3B8" strokeWidth="4" />
                <path d="M 120 0 Q 180 300 220 600" fill="none" stroke="#94A3B8" strokeWidth="5" />
                <path d="M 300 0 L 320 600" fill="none" stroke="#CBD5E1" strokeWidth="3" />
                <circle cx="280" cy="220" r="45" fill="#BFDBFE" opacity="0.6" />
                <circle cx="480" cy="380" r="60" fill="#BBF7D0" opacity="0.5" />
              </svg>

              {/* Map Floating Header Action */}
              <div className="absolute top-4 left-1/2 -translate-x-1/2 z-20">
                <button
                  type="button"
                  className="inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-xs font-semibold text-slate-800 shadow-md hover:bg-slate-50 transition border border-slate-200"
                >
                  <RefreshCw className="h-3 w-3 text-brand" />
                  <span>Search this area</span>
                </button>
              </div>

              {/* Map Zoom Controls */}
              <div className="absolute bottom-6 right-4 z-20 flex flex-col gap-1 rounded-xl bg-white p-1 shadow-md border border-slate-200">
                <button
                  type="button"
                  className="flex h-7 w-7 items-center justify-center rounded-lg hover:bg-slate-100 text-slate-700 font-bold"
                >
                  <Plus className="h-4 w-4" />
                </button>
                <div className="h-px bg-slate-200" />
                <button
                  type="button"
                  className="flex h-7 w-7 items-center justify-center rounded-lg hover:bg-slate-100 text-slate-700 font-bold"
                >
                  <Minus className="h-4 w-4" />
                </button>
              </div>

              {/* Interactive Price Pins */}
              {filteredPgs.map((pg) => {
                const isSelected = selectedPgId === pg.id;
                const coords = pg.coords || { x: 50, y: 50, price: '₹8.5K' };
                return (
                  <button
                    key={pg.id}
                    type="button"
                    onClick={() => setSelectedPgId(pg.id)}
                    style={{ left: `${coords.x}%`, top: `${coords.y}%` }}
                    className={`absolute -translate-x-1/2 -translate-y-1/2 z-10 rounded-full px-2.5 py-1 text-xs font-extrabold shadow-md transition transform duration-150 hover:scale-110 cursor-pointer ${
                      isSelected
                        ? 'bg-slate-900 text-white ring-2 ring-brand scale-110'
                        : 'bg-white text-slate-900 border border-slate-300 hover:border-brand'
                    }`}
                  >
                    {coords.price}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Mobile Fixed Bottom Navigation (Section 1 Mobile) */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 px-6 py-2 shadow-lg flex items-center justify-between text-[11px] font-semibold text-slate-500">
        <Link href="/" className="flex flex-col items-center hover:text-blue-600 transition">
          <Building2 className="w-5 h-5 mb-0.5" />
          <span>Home</span>
        </Link>
        <Link href="/find-pg" className="flex flex-col items-center text-blue-600 font-bold">
          <Search className="w-5 h-5 mb-0.5" />
          <span>Search</span>
        </Link>
        <Link href="/cities" className="flex flex-col items-center hover:text-blue-600 transition">
          <MapPin className="w-5 h-5 mb-0.5" />
          <span>About</span>
        </Link>
        <Link href="/login" className="flex flex-col items-center hover:text-blue-600 transition">
          <ShieldCheck className="w-5 h-5 mb-0.5" />
          <span>Profile</span>
        </Link>
      </nav>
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
