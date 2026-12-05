'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Search,
  Building2,
  ShieldCheck,
  MapPin,
  Sparkles,
  ArrowRight,
  Calendar,
  Home,
  Star,
  CheckCircle2,
  ChevronRight,
  UserCheck,
  FileCheck2,
  Wallet,
  Utensils,
  Wifi,
  Snowflake,
  Users,
} from 'lucide-react';
import { Logo } from '@/components/ui/Logo';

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
    <div className="min-h-screen bg-white text-stone-900 selection:bg-[#C2410C] selection:text-white pb-16 md:pb-0">
      {/* 1. Clean Warm-White Header */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-stone-200/70">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 sm:px-6 h-16">
          <Link href="/" className="flex items-center">
            <Logo height={34} priority />
          </Link>

          <nav className="hidden lg:flex items-center gap-7 text-[13px] font-medium text-stone-600">
            <Link href="/" className="text-stone-900 font-semibold">
              Stays
            </Link>
            <Link href="/find-pg" className="hover:text-stone-900 transition">
              Find PG
            </Link>
            <Link href="/cities" className="hover:text-stone-900 transition">
              Cities
            </Link>
            <a href="#how-it-works" className="hover:text-stone-900 transition">
              How It Works
            </a>
            <Link href="/owner" className="hover:text-stone-900 transition">
              List Your PG
            </Link>
            <Link href="/pricing" className="hover:text-stone-900 transition">
              Pricing
            </Link>
          </nav>

          <div className="flex items-center gap-2.5 sm:gap-3">
            <Link
              href="/login"
              className="text-xs sm:text-sm font-semibold text-stone-700 hover:text-stone-900 px-3 py-2 rounded-full hover:bg-stone-100 transition"
            >
              Sign In
            </Link>
            <Link
              href="/find-pg"
              className="inline-flex items-center gap-1.5 rounded-full bg-[#C2410C] px-4 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-[#9A3412] transition shadow-xs"
            >
              <span>Explore Stays</span>
            </Link>
          </div>
        </div>
      </header>

      {/* 2. Centered Warm-Hospitality Hero + Pill Search Bar */}
      <section className="bg-gradient-to-b from-[#FAF7F2] via-[#FDFBF7] to-white pt-12 pb-10 sm:pt-16 sm:pb-12 px-4 sm:px-6 border-b border-stone-200/60">
        <div className="mx-auto max-w-4xl text-center space-y-6">
          <div className="inline-flex items-center gap-2 rounded-full bg-[#F5EFE6] border border-[#E7DCCB] px-4 py-1.5 text-xs font-semibold text-[#7C2D12]">
            <ShieldCheck className="h-3.5 w-3.5 text-[#C2410C]" />
            <span>Zero Brokerage • Verified PGs &amp; Co-Living Across India</span>
          </div>

          <h1 className="text-4xl sm:text-5xl lg:text-[3.5rem] font-extrabold tracking-tight text-stone-900 leading-[1.1]">
            Home away from home,{' '}
            <span className="text-[#C2410C]">without the hassle.</span>
          </h1>

          <p className="mx-auto max-w-2xl text-base sm:text-lg text-stone-600 leading-relaxed">
            Discover verified rooms with real photos, homestyle meals, digital KYC, and transparent
            monthly UPI rent receipts.
          </p>

          {/* Centered Airbnb-Style Pill Search Bar */}
          <form
            onSubmit={handleSearch}
            className="mx-auto max-w-3xl rounded-3xl sm:rounded-full border border-stone-200 bg-white p-2 shadow-[0_12px_32px_-8px_rgba(28,25,23,0.10)]"
          >
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center text-left">
              <div className="sm:col-span-4 px-4 py-2 rounded-2xl sm:rounded-full hover:bg-stone-50 transition">
                <label className="block text-[10px] font-bold uppercase tracking-wider text-stone-400">
                  Where
                </label>
                <div className="flex items-center gap-2 mt-0.5">
                  <MapPin className="w-4 h-4 text-[#C2410C] shrink-0" />
                  <select
                    value={selectedCity}
                    onChange={(e) => setSelectedCity(e.target.value)}
                    className="w-full bg-transparent text-sm font-semibold text-stone-900 focus:outline-none cursor-pointer"
                  >
                    <option value="Bengaluru">Bengaluru</option>
                    <option value="Pune">Pune</option>
                    <option value="Hyderabad">Hyderabad</option>
                    <option value="Mumbai">Mumbai</option>
                    <option value="Delhi NCR">Delhi NCR</option>
                  </select>
                </div>
              </div>

              <div className="sm:col-span-3 px-4 py-2 rounded-2xl sm:rounded-full hover:bg-stone-50 transition sm:border-l sm:border-stone-200/80">
                <label className="block text-[10px] font-bold uppercase tracking-wider text-stone-400">
                  Move-in
                </label>
                <div className="flex items-center gap-2 mt-0.5">
                  <Calendar className="w-4 h-4 text-stone-400 shrink-0" />
                  <input
                    type="date"
                    value={moveInDate}
                    onChange={(e) => setMoveInDate(e.target.value)}
                    className="w-full bg-transparent text-xs font-medium text-stone-900 focus:outline-none"
                  />
                </div>
              </div>

              <div className="sm:col-span-3 px-4 py-2 rounded-2xl sm:rounded-full hover:bg-stone-50 transition sm:border-l sm:border-stone-200/80">
                <label className="block text-[10px] font-bold uppercase tracking-wider text-stone-400">
                  Sharing
                </label>
                <div className="flex items-center gap-2 mt-0.5">
                  <Home className="w-4 h-4 text-stone-400 shrink-0" />
                  <select
                    value={roomType}
                    onChange={(e) => setRoomType(e.target.value)}
                    className="w-full bg-transparent text-sm font-semibold text-stone-900 focus:outline-none cursor-pointer"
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
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-2xl sm:rounded-full bg-[#C2410C] px-5 py-3.5 text-sm font-bold text-white hover:bg-[#9A3412] transition shadow-sm"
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
                      ? 'bg-stone-900 text-white border-stone-900 shadow-xs'
                      : 'bg-white text-stone-600 border-stone-200 hover:border-stone-300 hover:text-stone-900'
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
            <span className="text-xs font-bold uppercase tracking-wider text-[#C2410C]">
              Handpicked Stays
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-stone-900 mt-1">
              Featured Verified PGs
            </h2>
          </div>
          <Link
            href="/find-pg"
            className="inline-flex items-center gap-1 text-sm font-semibold text-[#C2410C] hover:text-[#9A3412] transition shrink-0"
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
              className="group rounded-3xl border border-stone-200/80 bg-white overflow-hidden shadow-subtle hover:shadow-card-hover transition duration-200"
            >
              <div className="relative h-60 w-full overflow-hidden bg-stone-100">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={stay.image}
                  alt={stay.name}
                  className="h-full w-full object-cover group-hover:scale-105 transition duration-300"
                />
                <div className="absolute top-3.5 left-3.5 inline-flex items-center gap-1 rounded-full bg-white/95 backdrop-blur-xs px-3 py-1 text-[11px] font-bold text-stone-900 shadow-xs">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Verified</span>
                </div>
                <div className="absolute top-3.5 right-3.5 inline-flex items-center gap-1 rounded-full bg-stone-900/80 backdrop-blur-xs px-2.5 py-1 text-[11px] font-bold text-white">
                  <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                  <span>{stay.rating}</span>
                </div>
              </div>

              <div className="p-5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-bold text-base text-stone-900 group-hover:text-[#C2410C] transition">
                      {stay.name}
                    </h3>
                    <p className="text-xs text-stone-500 mt-0.5">
                      {stay.area}, {stay.city}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-base font-extrabold text-stone-900">{stay.price}</div>
                    <div className="text-[10px] text-stone-400 font-medium">per month</div>
                  </div>
                </div>

                <div className="mt-4 pt-3.5 border-t border-stone-100 flex items-center justify-between text-xs text-stone-500">
                  <span className="font-medium text-stone-600">{stay.tag}</span>
                  <span className="inline-flex items-center gap-1 text-stone-400">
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
      <section className="bg-[#FAF7F2] border-y border-stone-200/70 py-14 px-4 sm:px-6">
        <div className="mx-auto max-w-7xl">
          <div className="flex items-end justify-between gap-4 mb-8">
            <div>
              <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-stone-900">
                Popular Cities
              </h2>
              <p className="text-sm text-stone-600 mt-1">
                Explore verified hostels and co-living hubs across India&apos;s top student &amp; IT hubs.
              </p>
            </div>
            <Link
              href="/cities"
              className="inline-flex items-center gap-1 text-sm font-semibold text-[#C2410C] hover:text-[#9A3412] transition shrink-0"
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
                className="group relative overflow-hidden rounded-2xl border border-stone-200/80 bg-white shadow-subtle hover:shadow-card-hover transition"
              >
                <div className="relative h-48 w-full overflow-hidden">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={city.image}
                    alt={city.name}
                    className="h-full w-full object-cover group-hover:scale-105 transition duration-300"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-stone-950/85 via-stone-950/20 to-transparent" />
                  <div className="absolute bottom-3.5 left-3.5 right-3.5 text-white">
                    <div className="text-[11px] font-semibold text-amber-300">{city.count}</div>
                    <h3 className="font-bold text-base leading-tight">{city.name}</h3>
                    <p className="text-[11px] text-stone-300 mt-0.5 truncate">{city.popular}</p>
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
          <span className="text-xs font-bold uppercase tracking-wider text-[#C2410C]">
            How ApnaSpace Works
          </span>
          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-stone-900 mt-1">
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
              color: 'bg-orange-50 text-[#C2410C]',
            },
            {
              icon: FileCheck2,
              step: '02',
              title: 'Instant Digital KYC',
              desc: 'Complete Aadhaar KYC and review your stay terms digitally from your phone before move-in.',
              color: 'bg-emerald-50 text-emerald-700',
            },
            {
              icon: Wallet,
              step: '03',
              title: 'UPI Rent & Clean Exit',
              desc: 'Pay monthly invoices via UPI, download receipts anytime, and track deposit settlement.',
              color: 'bg-amber-50 text-amber-700',
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.step}
                className="rounded-3xl bg-[#FAF7F2] border border-stone-200/80 p-7 hover:bg-white hover:shadow-card transition"
              >
                <div className="flex items-center justify-between mb-5">
                  <div className={`w-11 h-11 rounded-2xl flex items-center justify-center ${item.color}`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <span className="text-xs font-extrabold text-stone-300">{item.step}</span>
                </div>
                <h3 className="text-base font-bold text-stone-900">{item.title}</h3>
                <p className="mt-2 text-sm text-stone-600 leading-relaxed">{item.desc}</p>
              </div>
            );
          })}
        </div>

        {/* Espresso Contrast Banner for PG Operators */}
        <div className="rounded-3xl bg-[#1C1917] p-8 sm:p-10 text-white flex flex-col lg:flex-row lg:items-center justify-between gap-6 shadow-card">
          <div className="max-w-2xl space-y-2">
            <span className="inline-block rounded-full bg-white/10 px-3 py-1 text-[11px] font-semibold text-amber-300">
              For PG Owners &amp; Co-Living Operators
            </span>
            <h3 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Run your PG effortlessly — from bed matrix to rent collection.
            </h3>
            <p className="text-sm text-stone-300">
              Automate monthly invoicing, verify resident KYC, and monitor real-time occupancy &amp; anomaly alerts.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <Link
              href="/owner"
              className="inline-flex items-center gap-2 rounded-full bg-[#C2410C] px-6 py-3 text-sm font-bold text-white hover:bg-[#9A3412] transition"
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

      {/* 6. Clean Footer */}
      <footer className="border-t border-stone-200 bg-white py-12 px-4 sm:px-6 text-xs text-stone-500">
        <div className="mx-auto max-w-7xl">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-8 mb-10">
            <div>
              <div className="mb-4">
                <Link href="/" className="inline-block">
                  <Logo height={30} />
                </Link>
              </div>
              <p className="text-xs text-stone-500 leading-relaxed">
                India&apos;s modern platform for paying guests, student hostels, and co-living operations.
              </p>
            </div>
            <div>
              <div className="font-bold text-stone-900 mb-3">Discovery</div>
              <ul className="space-y-2">
                <li>
                  <Link href="/find-pg" className="hover:text-[#C2410C] transition">
                    Browse PGs
                  </Link>
                </li>
                <li>
                  <Link href="/cities" className="hover:text-[#C2410C] transition">
                    Popular Cities
                  </Link>
                </li>
                <li>
                  <Link href="/find-pg?city=Bengaluru" className="hover:text-[#C2410C] transition">
                    PGs in Bengaluru
                  </Link>
                </li>
                <li>
                  <Link href="/find-pg?city=Pune" className="hover:text-[#C2410C] transition">
                    PGs in Pune
                  </Link>
                </li>
              </ul>
            </div>
            <div>
              <div className="font-bold text-stone-900 mb-3">Portals</div>
              <ul className="space-y-2">
                <li>
                  <Link href="/resident" className="hover:text-[#C2410C] transition">
                    Resident Portal
                  </Link>
                </li>
                <li>
                  <Link href="/owner" className="hover:text-[#C2410C] transition">
                    Owner Management
                  </Link>
                </li>
                <li>
                  <Link href="/manager" className="hover:text-[#C2410C] transition">
                    Manager Desk
                  </Link>
                </li>
                <li>
                  <Link href="/admin" className="hover:text-[#C2410C] transition">
                    Super Admin
                  </Link>
                </li>
              </ul>
            </div>
            <div>
              <div className="font-bold text-stone-900 mb-3">Company</div>
              <ul className="space-y-2">
                <li>
                  <Link href="/pricing" className="hover:text-[#C2410C] transition">
                    Pricing
                  </Link>
                </li>
                <li>
                  <Link href="/login" className="hover:text-[#C2410C] transition">
                    Sign In
                  </Link>
                </li>
                <li>
                  <Link href="/register" className="hover:text-[#C2410C] transition">
                    List Your PG
                  </Link>
                </li>
              </ul>
            </div>
          </div>
          <div className="border-t border-stone-200/70 pt-6 flex flex-col sm:flex-row items-center justify-between gap-4">
            <p>© {new Date().getFullYear()} ApnaSpace Technologies Pvt Ltd. All rights reserved.</p>
            <div className="flex items-center gap-6">
              <Link href="/terms" className="hover:text-[#C2410C] transition">
                Terms of Service
              </Link>
              <Link href="/privacy" className="hover:text-[#C2410C] transition">
                Privacy Policy
              </Link>
            </div>
          </div>
        </div>
      </footer>

      {/* Mobile Fixed Bottom Navigation */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-stone-200 px-6 py-2 shadow-lg flex items-center justify-between text-[11px] font-semibold text-stone-500">
        <Link href="/" className="flex flex-col items-center text-[#C2410C] font-bold">
          <Home className="w-5 h-5 mb-0.5" />
          <span>Stays</span>
        </Link>
        <Link href="/find-pg" className="flex flex-col items-center hover:text-[#C2410C] transition">
          <Search className="w-5 h-5 mb-0.5" />
          <span>Search</span>
        </Link>
        <Link href="/cities" className="flex flex-col items-center hover:text-[#C2410C] transition">
          <Building2 className="w-5 h-5 mb-0.5" />
          <span>Cities</span>
        </Link>
        <Link href="/login" className="flex flex-col items-center hover:text-[#C2410C] transition">
          <UserCheck className="w-5 h-5 mb-0.5" />
          <span>Account</span>
        </Link>
      </nav>
    </div>
  );
}
