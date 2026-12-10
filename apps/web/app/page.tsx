'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Search,
  MapPin,
  ArrowRight,
  Calendar,
  ChevronRight,
  Utensils,
  Wifi,
  Snowflake,
  Users,
  Home,
} from 'lucide-react';
import { MarketingShell } from '@/components/layout/MarketingShell';
import { usePlatformCities } from '@/hooks/use-platform-cities';

const FALLBACK_CITIES = ['Bengaluru', 'Pune', 'Hyderabad', 'Mumbai', 'Gurugram', 'Chennai'];

const FILTER_CHIPS: { id: string; label: string; icon?: typeof Home }[] = [
  { id: 'pg', label: 'All listings', icon: Home },
  { id: 'hostel', label: 'Hostels', icon: Users },
  { id: 'meals', label: 'Meals included', icon: Utensils },
  { id: 'ac', label: 'AC rooms', icon: Snowflake },
];

/** Sample cards until live discovery data is default on homepage. */
const SAMPLE_LISTINGS = [
  {
    name: 'Shree Balaji PG',
    area: 'Koramangala 5th Block',
    city: 'Bengaluru',
    price: '₹9,800',
    note: 'Double sharing · Wi‑Fi · Veg meals',
    image:
      'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=800&q=80',
  },
  {
    name: 'Meenakshi Ladies Hostel',
    area: 'HSR Layout',
    city: 'Bengaluru',
    price: '₹8,200',
    note: 'Women only · Laundry · Housekeeping',
    image:
      'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=800&q=80',
  },
  {
    name: 'Urban Nest Co‑living',
    area: 'Gachibowli',
    city: 'Hyderabad',
    price: '₹10,500',
    note: 'Single & twin · Attached bath',
    image:
      'https://images.unsplash.com/photo-1555854877-bab0e564b8d5?auto=format&fit=crop&w=800&q=80',
  },
];

const CITY_DIRECTORY = [
  { name: 'Bengaluru', areas: 'Koramangala, HSR, Indiranagar, Whitefield' },
  { name: 'Pune', areas: 'Viman Nagar, Hinjewadi, Kothrud' },
  { name: 'Hyderabad', areas: 'Gachibowli, Madhapur, Kondapur' },
  { name: 'Mumbai', areas: 'Andheri East, Powai, Thane' },
  { name: 'Gurugram', areas: 'Sector 45, DLF Phase 3, Udyog Vihar' },
  { name: 'Chennai', areas: 'OMR, Velachery, Anna Nagar' },
];

export default function HomePage() {
  const router = useRouter();
  const { cities } = usePlatformCities();
  const cityNames =
    cities.length > 0 ? cities.map((c) => c.name) : FALLBACK_CITIES;

  const [selectedCity, setSelectedCity] = useState(cityNames[0] ?? 'Bengaluru');
  const [moveInDate, setMoveInDate] = useState('');
  const [roomType, setRoomType] = useState('any');
  const [activeFilter, setActiveFilter] = useState('pg');

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (selectedCity) params.set('city', selectedCity);
    if (roomType !== 'any') params.set('roomType', roomType);
    if (activeFilter !== 'pg') params.set('type', activeFilter);
    router.push(`/find-pg?${params.toString()}`);
  };

  return (
    <MarketingShell activeNav="home">
      <div className="pb-20 md:pb-0">
        {/* Hero */}
        <section className="border-b border-slate-200 bg-white">
          <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20">
            <div className="max-w-2xl">
              <p className="text-sm font-medium text-slate-600">
                No brokerage · Owner-listed photos · Rent receipts on UPI
              </p>
              <h1 className="mt-3 text-3xl font-semibold leading-tight tracking-tight text-ink sm:text-4xl lg:text-[2.75rem]">
                Find a PG that matches your budget and locality.
              </h1>
              <p className="mt-4 text-base leading-relaxed text-slate-600">
                Search by city and move-in date. When you book through a partner PG, KYC and monthly
                rent stay digital—less back-and-forth on phone.
              </p>
            </div>

            <form
              onSubmit={handleSearch}
              className="mt-10 rounded-2xl border border-slate-200 bg-slate-50/80 p-4 shadow-subtle sm:p-5"
            >
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-12 lg:items-end">
                <div className="lg:col-span-4">
                  <label className="text-xs font-medium text-slate-500">City</label>
                  <div className="mt-1.5 flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2.5">
                    <MapPin className="h-4 w-4 text-slate-400" />
                    <select
                      value={selectedCity}
                      onChange={(e) => setSelectedCity(e.target.value)}
                      className="w-full bg-transparent text-sm font-medium text-ink focus:outline-none"
                    >
                      {cityNames.map((name) => (
                        <option key={name} value={name}>
                          {name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="lg:col-span-3">
                  <label className="text-xs font-medium text-slate-500">Move-in (optional)</label>
                  <div className="mt-1.5 flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2.5">
                    <Calendar className="h-4 w-4 text-slate-400" />
                    <input
                      type="date"
                      value={moveInDate}
                      onChange={(e) => setMoveInDate(e.target.value)}
                      className="w-full bg-transparent text-sm text-ink focus:outline-none"
                    />
                  </div>
                </div>
                <div className="lg:col-span-3">
                  <label className="text-xs font-medium text-slate-500">Room type</label>
                  <div className="mt-1.5 flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2.5">
                    <select
                      value={roomType}
                      onChange={(e) => setRoomType(e.target.value)}
                      className="w-full bg-transparent text-sm font-medium text-ink focus:outline-none"
                    >
                      <option value="any">Any sharing</option>
                      <option value="single">Single room</option>
                      <option value="double">Double sharing</option>
                      <option value="triple">Triple sharing</option>
                    </select>
                  </div>
                </div>
                <div className="lg:col-span-2">
                  <button type="submit" className="btn-primary w-full justify-center gap-2 !rounded-lg">
                    <Search className="h-4 w-4" />
                    Search
                  </button>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap gap-2 border-t border-slate-200/80 pt-4">
                {FILTER_CHIPS.map((chip) => {
                  const Icon = chip.icon;
                  const on = activeFilter === chip.id;
                  return (
                    <button
                      key={chip.id}
                      type="button"
                      onClick={() => setActiveFilter(chip.id)}
                      className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                        on
                          ? 'border-brand bg-brand text-white'
                          : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                      }`}
                    >
                      {Icon ? <Icon className="h-3.5 w-3.5" /> : null}
                      {chip.label}
                    </button>
                  );
                })}
              </div>
            </form>
          </div>
        </section>

        {/* Listings preview */}
        <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
          <div className="flex items-end justify-between gap-4">
            <div>
              <h2 className="text-xl font-semibold text-ink sm:text-2xl">Listings to start with</h2>
              <p className="mt-1 text-sm text-slate-600">
                Illustrative properties—use search for live availability in your city.
              </p>
            </div>
            <Link
              href="/find-pg"
              className="hidden items-center gap-1 text-sm font-medium text-brand hover:text-brand-dark sm:inline-flex"
            >
              Open full search
              <ChevronRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="mt-8 grid gap-6 md:grid-cols-3">
            {SAMPLE_LISTINGS.map((stay) => (
              <Link
                key={stay.name}
                href={`/find-pg?city=${encodeURIComponent(stay.city)}`}
                className="group overflow-hidden rounded-xl border border-slate-200 bg-white transition hover:border-slate-300"
              >
                <div className="relative aspect-[4/3] overflow-hidden bg-slate-100">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={stay.image}
                    alt=""
                    className="h-full w-full object-cover transition duration-300 group-hover:brightness-[0.97]"
                  />
                </div>
                <div className="p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="font-semibold text-ink">{stay.name}</h3>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {stay.area}, {stay.city}
                      </p>
                    </div>
                    <p className="text-right text-sm font-semibold text-ink">
                      {stay.price}
                      <span className="block text-[10px] font-normal text-slate-400">/ month</span>
                    </p>
                  </div>
                  <p className="mt-3 flex items-center gap-1.5 border-t border-slate-100 pt-3 text-xs text-slate-600">
                    <Wifi className="h-3.5 w-3.5 text-slate-400" />
                    {stay.note}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </section>

        {/* Cities */}
        <section className="border-y border-slate-200 bg-white">
          <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
            <h2 className="text-xl font-semibold text-ink sm:text-2xl">Cities we cover</h2>
            <p className="mt-1 max-w-xl text-sm text-slate-600">
              Pick a city to see PGs and hostels in common work and college neighbourhoods.
            </p>
            <ul className="mt-8 divide-y divide-slate-200 rounded-xl border border-slate-200 bg-slate-50/50">
              {CITY_DIRECTORY.map((city) => (
                <li key={city.name}>
                  <Link
                    href={`/find-pg?city=${encodeURIComponent(city.name)}`}
                    className="flex flex-col gap-1 px-4 py-4 transition hover:bg-white sm:flex-row sm:items-center sm:justify-between sm:px-5"
                  >
                    <span className="font-medium text-ink">{city.name}</span>
                    <span className="text-sm text-slate-500">{city.areas}</span>
                  </Link>
                </li>
              ))}
            </ul>
            <Link
              href="/cities"
              className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-brand"
            >
              All cities
              <ChevronRight className="h-4 w-4" />
            </Link>
          </div>
        </section>

        {/* How it works + owners */}
        <section id="how-it-works" className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
          <div className="grid gap-12 lg:grid-cols-2 lg:gap-16">
            <div>
              <h2 className="text-xl font-semibold text-ink">How it works for residents</h2>
              <ol className="mt-6 space-y-6">
                {[
                  {
                    title: 'Shortlist in your locality',
                    body: 'Filter by budget, sharing, and meals. Photos and rent are listed upfront.',
                  },
                  {
                    title: 'Complete KYC before move-in',
                    body: 'Upload ID on your phone. The PG gets a clear record—no repeated photocopies.',
                  },
                  {
                    title: 'Pay rent and keep receipts',
                    body: 'Monthly invoices and UPI payments stay in your resident account.',
                  },
                ].map((step, i) => (
                  <li key={step.title} className="flex gap-4">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-sm font-semibold text-slate-500">
                      {i + 1}
                    </span>
                    <div>
                      <h3 className="font-medium text-ink">{step.title}</h3>
                      <p className="mt-1 text-sm leading-relaxed text-slate-600">{step.body}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-slate-900 p-8 text-white">
              <p className="text-sm font-medium text-slate-400">For PG owners</p>
              <h2 className="mt-2 text-xl font-semibold leading-snug">
                Beds, rent, and reminders on one dashboard.
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-slate-400">
                Stop chasing rent on WhatsApp. See who is due, who moved in, and which room is empty.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link href="/register" className="btn-primary !rounded-lg gap-2">
                  List your PG
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/pricing"
                  className="inline-flex items-center justify-center rounded-lg border border-slate-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-slate-800"
                >
                  See pricing
                </Link>
              </div>
            </div>
          </div>
        </section>
      </div>
    </MarketingShell>
  );
}