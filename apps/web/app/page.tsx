'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Search,
  ShieldCheck,
  MapPin,
  Sparkles,
  ArrowRight,
  Calendar,
  Home,
  Star,
  CheckCircle2,
  ChevronRight,
  FileCheck2,
  Wallet,
  Utensils,
  Wifi,
  Snowflake,
  Users,
} from 'lucide-react';
import { MarketingShell } from '@/components/layout/MarketingShell';

const CATEGORY_TABS = [
  { id: 'PG', label: 'All PGs', icon: Home },
  { id: 'Hostel', label: 'Student Hostels', icon: Users },
  { id: 'Coliving', label: 'Co-Living', icon: Sparkles },
  { id: 'Fully Furnished', label: 'AC & Furnished', icon: Snowflake },
  { id: 'Food Included', label: 'Meals Included', icon: Utensils },
];

const FEATURED_STAYS = [
  {
    name: 'The Banyan Residency',
    area: 'Koramangala 4th Block',
    city: 'Bengaluru',
    price: '₹11,500',
    rating: '4.9',
    reviews: '128',
    tag: 'Co-Living • Meals Included',
    image:
      'https://images.unsplash.com/photo-1555854877-bab0e564b8d5?auto=format&fit=crop&w=800&q=85',
  },
  {
    name: 'Oakwood Student Suites',
    area: 'Viman Nagar',
    city: 'Pune',
    price: '₹8,900',
    rating: '4.8',
    reviews: '94',
    tag: 'Single & Double • High-Speed Wi-Fi',
    image:
      'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=800&q=85',
  },
  {
    name: 'Saffron Crest PG',
    area: 'Gachibowli',
    city: 'Hyderabad',
    price: '₹9,500',
    rating: '4.8',
    reviews: '76',
    tag: 'Verified • Zero Brokerage',
    image:
      'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=800&q=85',
  },
];

const POPULAR_CITIES = [
  {
    name: 'Bengaluru',
    count: '1,200+ stays',
    image:
      'https://images.unsplash.com/photo-1596176530529-78163a4f7af2?auto=format&fit=crop&w=600&q=80',
    popular: 'Koramangala, HSR, Indiranagar',
  },
  {
    name: 'Pune',
    count: '800+ stays',
    image:
      'https://images.unsplash.com/photo-1605649487212-47bdab064df8?auto=format&fit=crop&w=600&q=80',
    popular: 'Viman Nagar, Hinjewadi',
  },
  {
    name: 'Hyderabad',
    count: '650+ stays',
    image:
      'https://images.unsplash.com/photo-1605007493699-ce65834f8a00?auto=format&fit=crop&w=600&q=80',
    popular: 'Gachibowli, Madhapur',
  },
  {
    name: 'Mumbai',
    count: '900+ stays',
    image:
      'https://images.unsplash.com/photo-1570168007204-dfb528c6958f?auto=format&fit=crop&w=600&q=80',
    popular: 'Andheri, Powai, Bandra',
  },
  {
    name: 'Delhi NCR',
    count: '750+ stays',
    image:
      'https://images.unsplash.com/photo-1587474260584-136574528ed5?auto=format&fit=crop&w=600&q=80',
    popular: 'Gurugram, Noida Sec 62',
  },
];

export default function HomePage() {
  const router = useRouter();
  const [selectedCity, setSelectedCity] = useState('Bengaluru');
  const [moveInDate, setMoveInDate] = useState('');
  const [roomType, setRoomType] = useState('Any');
  const [activeFilter, setActiveFilter] = useState('PG');

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (selectedCity) params.set('city', selectedCity);
    if (roomType !== 'Any') params.set('roomType', roomType);
    if (activeFilter) params.set('type', activeFilter.toLowerCase());
    router.push(`/find-pg?${params.toString()}`);
  };

  return (
    <MarketingShell activeNav="home">
      <div className="pb-16 md:pb-0">
      <section className="border-b border-slate-200/80 bg-gradient-to-b from-brand-50 via-white to-slate-50 px-4 pb-10 pt-12 sm:px-6 sm:pb-12 sm:pt-16">
        <div className="mx-auto max-w-4xl text-center space-y-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-brand-200 bg-brand-50 px-4 py-1.5 text-xs font-semibold text-brand-dark">
            <ShieldCheck className="h-3.5 w-3.5 text-brand" />
            <span>Zero Brokerage • Verified PGs &amp; Co-Living Across India</span>
          </div>

          <h1 className="text-4xl font-extrabold leading-[1.1] tracking-tight text-ink sm:text-5xl lg:text-[3.5rem]">
            Home away from home,{' '}
            <span className="text-brand">without the hassle.</span>
          </h1>

          <p className="mx-auto max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg">
            Discover verified rooms with real photos, homestyle meals, digital KYC, and transparent
            monthly UPI rent receipts.
          </p>

          {/* Centered Airbnb-Style Pill Search Bar */}
          <form
            onSubmit={handleSearch}
            className="mx-auto max-w-3xl rounded-3xl border border-slate-200 bg-white p-2 shadow-float sm:rounded-full"
          >
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center text-left">
              <div className="rounded-2xl px-4 py-2 transition hover:bg-slate-50 sm:col-span-4 sm:rounded-full">
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Where
                </label>
                <div className="flex items-center gap-2 mt-0.5">
                  <MapPin className="h-4 w-4 shrink-0 text-brand" />
                  <select
                    value={selectedCity}
                    onChange={(e) => setSelectedCity(e.target.value)}
                    className="w-full cursor-pointer bg-transparent text-sm font-semibold text-ink focus:outline-none"
                  >
                    <option value="Bengaluru">Bengaluru</option>
                    <option value="Pune">Pune</option>
                    <option value="Hyderabad">Hyderabad</option>
                    <option value="Mumbai">Mumbai</option>
                    <option value="Delhi NCR">Delhi NCR</option>
                  </select>
                </div>
              </div>

              <div className="sm:col-span-3 px-4 py-2 rounded-2xl sm:rounded-full hover:bg-slate-50 transition sm:border-l sm:border-slate-200/80">
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Move-in
                </label>
                <div className="flex items-center gap-2 mt-0.5">
                  <Calendar className="w-4 h-4 text-slate-400 shrink-0" />
                  <input
                    type="date"
                    value={moveInDate}
                    onChange={(e) => setMoveInDate(e.target.value)}
                    className="w-full bg-transparent text-xs font-medium text-slate-900 focus:outline-none"
                  />
                </div>
              </div>

              <div className="sm:col-span-3 px-4 py-2 rounded-2xl sm:rounded-full hover:bg-slate-50 transition sm:border-l sm:border-slate-200/80">
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Sharing
                </label>
                <div className="flex items-center gap-2 mt-0.5">
                  <Home className="w-4 h-4 text-slate-400 shrink-0" />
                  <select
                    value={roomType}
                    onChange={(e) => setRoomType(e.target.value)}
                    className="w-full cursor-pointer bg-transparent text-sm font-semibold text-ink focus:outline-none"
                  >
                    <option value="Any">Any Sharing</option>
                    <option value="Single">Single Room</option>
                    <option value="Double">Double Sharing</option>
                    <option value="Triple">Triple Sharing</option>
                  </select>
                </div>
              </div>

              <div className="sm:col-span-2 flex justify-end">
                <button
                  type="submit"
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-2xl sm:rounded-full bg-brand px-5 py-3.5 text-sm font-bold text-white hover:bg-brand-dark transition shadow-sm"
                >
                  <Search className="w-4 h-4" />
                  <span className="sm:hidden lg:inline">Search</span>
                </button>
              </div>
            </div>
          </form>

          {/* Category Icon Strip */}
          <div className="pt-4 flex items-center justify-center gap-2 sm:gap-4 flex-wrap">
            {CATEGORY_TABS.map((cat) => {
              const Icon = cat.icon;
              const active = activeFilter === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setActiveFilter(cat.id)}
                  className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-semibold transition border ${
                    active
                      ? 'border-brand bg-brand text-white shadow-xs'
                      : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300 hover:text-slate-900'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{cat.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* 3. Featured Verified Stays (Large Hospitality Cards) */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 py-14">
        <div className="flex items-end justify-between gap-4 mb-8">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-brand">
              Handpicked Stays
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 mt-1">
              Featured Verified PGs
            </h2>
          </div>
          <Link
            href="/find-pg"
            className="inline-flex items-center gap-1 text-sm font-semibold text-brand hover:text-brand-dark transition shrink-0"
          >
            <span>Browse all stays</span>
            <ChevronRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {FEATURED_STAYS.map((stay) => (
            <Link
              key={stay.name}
              href={`/find-pg?city=${encodeURIComponent(stay.city)}`}
              className="group rounded-3xl border border-slate-200/80 bg-white overflow-hidden shadow-subtle hover:shadow-card-hover transition duration-200"
            >
              <div className="relative h-60 w-full overflow-hidden bg-slate-100">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={stay.image}
                  alt={stay.name}
                  className="h-full w-full object-cover group-hover:scale-105 transition duration-300"
                />
                <div className="absolute top-3.5 left-3.5 inline-flex items-center gap-1 rounded-full bg-white/95 backdrop-blur-xs px-3 py-1 text-[11px] font-bold text-slate-900 shadow-xs">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Verified</span>
                </div>
                <div className="absolute top-3.5 right-3.5 inline-flex items-center gap-1 rounded-full bg-slate-900/80 backdrop-blur-xs px-2.5 py-1 text-[11px] font-bold text-white">
                  <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                  <span>{stay.rating}</span>
                </div>
              </div>

              <div className="p-5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-bold text-base text-slate-900 group-hover:text-brand transition">
                      {stay.name}
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {stay.area}, {stay.city}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-base font-extrabold text-slate-900">{stay.price}</div>
                    <div className="text-[10px] text-slate-400 font-medium">per month</div>
                  </div>
                </div>

                <div className="mt-4 pt-3.5 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                  <span className="font-medium text-slate-600">{stay.tag}</span>
                  <span className="inline-flex items-center gap-1 text-slate-400">
                    <Wifi className="w-3.5 h-3.5" />
                    <span>{stay.reviews} reviews</span>
                  </span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* 4. Explore by City (Warm Sand Band) */}
      <section className="bg-brand-50 border-y border-slate-200/70 py-14 px-4 sm:px-6">
        <div className="mx-auto max-w-7xl">
          <div className="flex items-end justify-between gap-4 mb-8">
            <div>
              <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
                Popular Cities
              </h2>
              <p className="text-sm text-slate-600 mt-1">
                Explore verified hostels and co-living hubs across India&apos;s top student &amp; IT hubs.
              </p>
            </div>
            <Link
              href="/cities"
              className="inline-flex items-center gap-1 text-sm font-semibold text-brand hover:text-brand-dark transition shrink-0"
            >
              <span>All cities</span>
              <ChevronRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
            {POPULAR_CITIES.map((city) => (
              <Link
                key={city.name}
                href={`/find-pg?city=${encodeURIComponent(city.name)}`}
                className="group relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-subtle hover:shadow-card-hover transition"
              >
                <div className="relative h-48 w-full overflow-hidden">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={city.image}
                    alt={city.name}
                    className="h-full w-full object-cover group-hover:scale-105 transition duration-300"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/20 to-transparent" />
                  <div className="absolute bottom-3.5 left-3.5 right-3.5 text-white">
                    <div className="text-[11px] font-semibold text-amber-300">{city.count}</div>
                    <h3 className="font-bold text-base leading-tight">{city.name}</h3>
                    <p className="text-[11px] text-slate-300 mt-0.5 truncate">{city.popular}</p>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 5. How It Works & Operator Banner */}
      <section id="how-it-works" className="mx-auto max-w-7xl px-4 sm:px-6 py-16 space-y-12">
        <div className="text-center max-w-2xl mx-auto">
          <span className="text-xs font-bold uppercase tracking-wider text-brand">
            How ApnaSpace Works
          </span>
          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 mt-1">
            Move in with zero paperwork
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            {
              icon: CheckCircle2,
              step: '01',
              title: 'Compare Verified Stays',
              desc: 'Browse real photos, transparent monthly rent, food menus, and room layouts with zero brokerage.',
              color: 'bg-brand-50 text-brand',
            },
            {
              icon: FileCheck2,
              step: '02',
              title: 'Instant Digital KYC',
              desc: 'Complete Aadhaar KYC and review your stay terms digitally from your phone before move-in.',
              color: 'bg-brand-50 text-brand-dark',
            },
            {
              icon: Wallet,
              step: '03',
              title: 'UPI Rent & Clean Exit',
              desc: 'Pay monthly invoices via UPI, download receipts anytime, and track deposit settlement.',
              color: 'bg-slate-100 text-slate-700',
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.step}
                className="rounded-3xl bg-brand-50 border border-slate-200/80 p-7 hover:bg-white hover:shadow-card transition"
              >
                <div className="flex items-center justify-between mb-5">
                  <div className={`w-11 h-11 rounded-2xl flex items-center justify-center ${item.color}`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <span className="text-xs font-extrabold text-slate-300">{item.step}</span>
                </div>
                <h3 className="text-base font-bold text-slate-900">{item.title}</h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">{item.desc}</p>
              </div>
            );
          })}
        </div>

        {/* Espresso Contrast Banner for PG Operators */}
        <div className="flex flex-col justify-between gap-6 rounded-3xl bg-gradient-to-br from-navy via-navy-800 to-brand-dark p-8 text-white shadow-card sm:p-10 lg:flex-row lg:items-center">
          <div className="max-w-2xl space-y-2">
            <span className="inline-block rounded-full bg-white/10 px-3 py-1 text-[11px] font-semibold text-amber-300">
              For PG Owners &amp; Co-Living Operators
            </span>
            <h3 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Run your PG effortlessly — from bed matrix to rent collection.
            </h3>
            <p className="text-sm text-slate-300">
              Automate monthly invoicing, verify resident KYC, and monitor real-time occupancy &amp; anomaly alerts.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <Link
              href="/owner"
              className="inline-flex items-center gap-2 rounded-full bg-brand px-6 py-3 text-sm font-bold text-white hover:bg-brand-dark transition"
            >
              <span>Open Owner Dashboard</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              href="/pricing"
              className="inline-flex items-center gap-2 rounded-full border border-white/20 px-5 py-3 text-sm font-semibold text-white hover:bg-white/10 transition"
            >
              <span>View Pricing</span>
            </Link>
          </div>
        </div>
      </section>
      </div>
    </MarketingShell>
  );
}
