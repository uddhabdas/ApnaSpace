'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Search,
  Building2,
  ShieldCheck,
  MapPin,
  Users,
  Sparkles,
  ArrowRight,
  Calendar,
  Home,
  Star,
  CheckCircle2,
  Phone,
  Bed,
  Layers,
  Check,
  ChevronRight,
  UserCheck,
  BadgeCheck,
  Lock,
} from 'lucide-react';
import { Logo } from '@/components/ui/Logo';

const POPULAR_CITIES = [
  {
    name: 'Bengaluru',
    count: '1,200+ PGs',
    image: 'https://images.unsplash.com/photo-1596176530529-78163a4f7af2?auto=format&fit=crop&w=600&q=80',
    popular: 'Koramangala, HSR, Indiranagar',
  },
  {
    name: 'Pune',
    count: '800+ PGs',
    image: 'https://images.unsplash.com/photo-1605649487212-47bdab064df8?auto=format&fit=crop&w=600&q=80',
    popular: 'Viman Nagar, Hinjewadi, Wakad',
  },
  {
    name: 'Hyderabad',
    count: '650+ PGs',
    image: 'https://images.unsplash.com/photo-1605007493699-ce65834f8a00?auto=format&fit=crop&w=600&q=80',
    popular: 'Gachibowli, Madhapur, Hitec City',
  },
  {
    name: 'Mumbai',
    count: '900+ PGs',
    image: 'https://images.unsplash.com/photo-1570168007204-dfb528c6958f?auto=format&fit=crop&w=600&q=80',
    popular: 'Andheri, Powai, Bandra',
  },
  {
    name: 'Delhi NCR',
    count: '750+ PGs',
    image: 'https://images.unsplash.com/photo-1587474260584-136574528ed5?auto=format&fit=crop&w=600&q=80',
    popular: 'Gurugram Cyber City, Noida Sec 62',
  },
];

const QUICK_FILTERS = ['PG', 'Hostel', 'Coliving', 'Fully Furnished', 'Food Included'];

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
    <div className="min-h-screen bg-slate-50 text-ink selection:bg-brand-500 selection:text-white">
      {/* 1. Navigation Header */}
      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-3.5">
          {/* Logo */}
          <Link href="/" className="flex items-center group">
            <Logo height={38} priority />
          </Link>

          {/* Center Navigation Links */}
          <nav className="hidden lg:flex items-center gap-7 text-sm font-medium text-slate-600">
            <Link href="/" className="text-brand font-semibold">Home</Link>
            <Link href="/find-pg" className="hover:text-brand transition">Find PG</Link>
            <Link href="/cities" className="hover:text-brand transition">Cities</Link>
            <Link href="/showcase" className="text-blue-600 font-bold hover:text-blue-700 transition flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5" /> UI Showcase
            </Link>
            <a href="#how-it-works" className="hover:text-brand transition">How It Works</a>
            <Link href="/owner" className="hover:text-brand transition">For Owners</Link>
            <Link href="/pricing" className="hover:text-brand transition">Pricing</Link>
          </nav>

          {/* Right Action Buttons */}
          <div className="flex items-center gap-3">
            <Link
              href="/backend"
              className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-semibold hover:bg-emerald-100 transition"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
              API Live
            </Link>
            <Link
              href="/login"
              className="text-sm font-semibold text-slate-700 hover:text-brand px-3 py-2 transition"
            >
              Login
            </Link>
            <Link
              href="/login?role=resident"
              className="inline-flex items-center justify-center rounded-xl bg-brand px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-brand-600 transition"
            >
              Get Started
            </Link>
          </div>
        </div>
      </header>

      {/* 2. Hero Section */}
      <section className="relative overflow-hidden border-b border-slate-200/80 bg-gradient-to-b from-white via-blue-50/20 to-slate-50 py-16 lg:py-20 px-6">
        <div className="mx-auto max-w-7xl">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            {/* Left Content Column */}
            <div className="lg:col-span-7 space-y-6">
              <div className="inline-flex items-center gap-2 rounded-full border border-brand/20 bg-brand/5 px-3.5 py-1 text-xs font-semibold text-brand">
                <ShieldCheck className="h-3.5 w-3.5" />
                <span>India&apos;s Trusted PG &amp; Hostel Platform</span>
              </div>

              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-ink leading-[1.15]">
                Find Your <br />
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-brand via-blue-600 to-indigo-600">
                  Perfect Stay
                </span>{' '}
                <br />
                With ApnaSpace
              </h1>

              <p className="max-w-xl text-base sm:text-lg text-muted leading-relaxed">
                Verified PGs, Hostels &amp; Co-living spaces for students and working professionals across India.
                Zero brokerage, digital KYC, and verified room amenities.
              </p>

              {/* Search Widget Card */}
              <div className="rounded-2xl border border-slate-200/90 bg-white p-4 sm:p-5 shadow-card hover:shadow-card-hover transition duration-200">
                <form onSubmit={handleSearch} className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {/* Select City */}
                    <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-2.5 focus-within:border-brand focus-within:bg-white transition">
                      <label className="block text-[11px] font-semibold uppercase tracking-wider text-muted">
                        Select City
                      </label>
                      <div className="flex items-center gap-2 mt-0.5">
                        <MapPin className="h-4 w-4 text-brand shrink-0" />
                        <select
                          value={selectedCity}
                          onChange={(e) => setSelectedCity(e.target.value)}
                          className="w-full bg-transparent text-sm font-semibold text-ink focus:outline-none cursor-pointer"
                        >
                          <option value="Bengaluru">Bengaluru</option>
                          <option value="Pune">Pune</option>
                          <option value="Hyderabad">Hyderabad</option>
                          <option value="Mumbai">Mumbai</option>
                          <option value="Delhi NCR">Delhi NCR</option>
                        </select>
                      </div>
                    </div>

                    {/* Move-in Date */}
                    <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-2.5 focus-within:border-brand focus-within:bg-white transition">
                      <label className="block text-[11px] font-semibold uppercase tracking-wider text-muted">
                        Move-in Date
                      </label>
                      <div className="flex items-center gap-2 mt-0.5">
                        <Calendar className="h-4 w-4 text-slate-400 shrink-0" />
                        <input
                          type="date"
                          value={moveInDate}
                          onChange={(e) => setMoveInDate(e.target.value)}
                          placeholder="Select Date"
                          className="w-full bg-transparent text-xs sm:text-sm font-medium text-ink focus:outline-none"
                        />
                      </div>
                    </div>

                    {/* Room Type */}
                    <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-2.5 focus-within:border-brand focus-within:bg-white transition">
                      <label className="block text-[11px] font-semibold uppercase tracking-wider text-muted">
                        Room Type
                      </label>
                      <div className="flex items-center gap-2 mt-0.5">
                        <Home className="h-4 w-4 text-slate-400 shrink-0" />
                        <select
                          value={roomType}
                          onChange={(e) => setRoomType(e.target.value)}
                          className="w-full bg-transparent text-sm font-semibold text-ink focus:outline-none cursor-pointer"
                        >
                          <option value="Any">Any Sharing</option>
                          <option value="Single">Single Room</option>
                          <option value="Double">Double Sharing</option>
                          <option value="Triple">Triple Sharing</option>
                        </select>
                      </div>
                    </div>
                  </div>

                  {/* Filter chips & Search button row */}
                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {QUICK_FILTERS.map((f) => (
                        <button
                          key={f}
                          type="button"
                          onClick={() => setActiveFilter(f)}
                          className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                            activeFilter === f
                              ? 'bg-brand text-white shadow-xs'
                              : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                          }`}
                        >
                          {f}
                        </button>
                      ))}
                    </div>

                    <button
                      type="submit"
                      className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand px-6 py-3 text-sm font-bold text-white shadow-md hover:bg-brand-600 transition shrink-0"
                    >
                      <Search className="h-4 w-4" />
                      Search
                    </button>
                  </div>
                </form>
              </div>
            </div>

            {/* Right Hero Image Column */}
            <div className="lg:col-span-5 relative">
              <div className="relative mx-auto max-w-md lg:max-w-none">
                {/* Decorative background glow */}
                <div className="absolute -inset-4 rounded-3xl bg-gradient-to-r from-brand/20 to-blue-400/20 blur-2xl -z-10" />

                {/* Main hero card */}
                <div className="relative overflow-hidden rounded-3xl border border-white/80 bg-white p-3 shadow-float">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="https://images.unsplash.com/photo-1555854877-bab0e564b8d5?auto=format&fit=crop&w=800&q=80"
                    alt="Comfortable modern PG room"
                    className="h-80 sm:h-96 w-full rounded-2xl object-cover"
                  />

                  {/* Trust Pill Overlay */}
                  <div className="absolute bottom-6 left-6 right-6">
                    <div className="flex items-center justify-center gap-2 rounded-xl bg-slate-900/85 backdrop-blur-md px-4 py-2.5 text-xs font-semibold text-white shadow-lg border border-white/10">
                      <ShieldCheck className="h-4 w-4 text-emerald-400 shrink-0" />
                      <span>Safe • Verified • No Hidden Charges</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* 3. Stats Row */}
          <div className="mt-16 grid grid-cols-2 sm:grid-cols-4 gap-4 sm:gap-6 border-t border-slate-200/80 pt-10">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand font-bold">
                <Building2 className="h-5 w-5" />
              </div>
              <div>
                <div className="text-xl sm:text-2xl font-extrabold text-ink">500+</div>
                <div className="text-xs text-muted font-medium">Verified Properties</div>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand font-bold">
                <MapPin className="h-5 w-5" />
              </div>
              <div>
                <div className="text-xl sm:text-2xl font-extrabold text-ink">50+</div>
                <div className="text-xs text-muted font-medium">Cities Across India</div>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand font-bold">
                <Users className="h-5 w-5" />
              </div>
              <div>
                <div className="text-xl sm:text-2xl font-extrabold text-ink">10K+</div>
                <div className="text-xs text-muted font-medium">Happy Residents</div>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-50 text-amber-600 font-bold">
                <Star className="h-5 w-5 fill-amber-500" />
              </div>
              <div>
                <div className="text-xl sm:text-2xl font-extrabold text-ink">4.8/5</div>
                <div className="text-xs text-muted font-medium">Average Rating</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4. Popular Cities Section */}
      <section className="mx-auto max-w-7xl px-6 py-16">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-ink">
              Popular Cities
            </h2>
            <p className="mt-1 text-sm text-muted">
              Explore verified hostels, paying guests, and co-living hubs near major IT parks and colleges.
            </p>
          </div>
          <Link
            href="/cities"
            className="inline-flex items-center gap-1 text-sm font-semibold text-brand hover:text-brand-600 transition"
          >
            <span>View All Cities</span>
            <ChevronRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
          {POPULAR_CITIES.map((city) => (
            <Link
              key={city.name}
              href={`/find-pg?city=${encodeURIComponent(city.name)}`}
              className="group relative overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-subtle hover:shadow-card-hover transition duration-200"
            >
              <div className="relative h-44 w-full overflow-hidden bg-slate-100">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={city.image}
                  alt={city.name}
                  className="h-full w-full object-cover group-hover:scale-105 transition duration-300"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-950/20 to-transparent" />
                <div className="absolute bottom-3 left-3 right-3 text-white">
                  <h3 className="font-bold text-base leading-tight">{city.name}</h3>
                  <p className="text-[11px] font-medium text-slate-300 mt-0.5">{city.count}</p>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* 5. How It Works Section */}
      <section id="how-it-works" className="border-t border-slate-200 bg-white py-16 px-6">
        <div className="mx-auto max-w-7xl">
          <div className="text-center max-w-2xl mx-auto mb-12 space-y-3">
            <span className="text-xs font-bold uppercase tracking-wider text-brand bg-brand-50 px-3 py-1 rounded-full border border-brand/20">
              Zero Hassle Experience
            </span>
            <h2 className="text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">
              How ApnaSpace Works
            </h2>
            <p className="text-sm text-muted">
              From discovering your ideal room to monthly digital rent receipts, everything happens in 3 easy steps.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="rounded-2xl border border-slate-200 bg-slate-50/50 p-6 relative hover:border-brand/40 transition">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-brand text-white font-bold text-lg mb-5 shadow-sm">
                1
              </div>
              <h3 className="text-lg font-bold text-ink">Explore &amp; Filter</h3>
              <p className="mt-2 text-sm text-muted leading-relaxed">
                Search verified PGs with 360° photo galleries, real prices, food menus, Wi-Fi speed, and exact room layouts.
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-slate-50/50 p-6 relative hover:border-brand/40 transition">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-brand text-white font-bold text-lg mb-5 shadow-sm">
                2
              </div>
              <h3 className="text-lg font-bold text-ink">Schedule Visit or Book Instantly</h3>
              <p className="mt-2 text-sm text-muted leading-relaxed">
                Connect with the PG owner via WhatsApp, schedule a physical tour, or reserve your chosen bed slot online.
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-slate-50/50 p-6 relative hover:border-brand/40 transition">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-brand text-white font-bold text-lg mb-5 shadow-sm">
                3
              </div>
              <h3 className="text-lg font-bold text-ink">Move In with Zero Paperwork</h3>
              <p className="mt-2 text-sm text-muted leading-relaxed">
                Complete digital Aadhaar KYC, sign your tenant agreement on your phone, and unlock seamless monthly UPI rent receipts.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 6. Role Portal Access Hub */}
      <section className="border-t border-slate-200 bg-slate-50 py-16 px-6">
        <div className="mx-auto max-w-7xl">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
            <div>
              <h2 className="text-2xl font-extrabold tracking-tight text-ink">
                Access ApnaSpace Portals
              </h2>
              <p className="text-sm text-muted">
                Dedicated purpose-built dashboards designed for tenants, owners, managers, and admins.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <Link
              href="/resident"
              className="group rounded-2xl border border-slate-200 bg-white p-6 hover:border-brand hover:shadow-card transition duration-150"
            >
              <div className="flex items-center justify-between mb-4">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-brand">
                  <Home className="h-5 w-5" />
                </div>
                <ArrowRight className="h-4 w-4 text-slate-400 group-hover:text-brand group-hover:translate-x-1 transition" />
              </div>
              <h3 className="font-bold text-ink group-hover:text-brand transition text-base">Resident Portal</h3>
              <p className="text-xs text-muted mt-1 leading-relaxed">
                Stay overview, one-tap UPI rent payment, maintenance tickets, and deposit settlement.
              </p>
            </Link>

            <Link
              href="/owner"
              className="group rounded-2xl border border-slate-200 bg-white p-6 hover:border-brand hover:shadow-card transition duration-150"
            >
              <div className="flex items-center justify-between mb-4">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                  <Building2 className="h-5 w-5" />
                </div>
                <ArrowRight className="h-4 w-4 text-slate-400 group-hover:text-brand group-hover:translate-x-1 transition" />
              </div>
              <h3 className="font-bold text-ink group-hover:text-brand transition text-base">Owner Dashboard</h3>
              <p className="text-xs text-muted mt-1 leading-relaxed">
                Multi-property topology, bed inventory, revenue analytics, and automated rent collection.
              </p>
            </Link>

            <Link
              href="/manager"
              className="group rounded-2xl border border-slate-200 bg-white p-6 hover:border-brand hover:shadow-card transition duration-150"
            >
              <div className="flex items-center justify-between mb-4">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                  <Bed className="h-5 w-5" />
                </div>
                <ArrowRight className="h-4 w-4 text-slate-400 group-hover:text-brand group-hover:translate-x-1 transition" />
              </div>
              <h3 className="font-bold text-ink group-hover:text-brand transition text-base">Manager Desk</h3>
              <p className="text-xs text-muted mt-1 leading-relaxed">
                Real-time visual room/bed occupancy matrix, daily check-ins, KYC review, and move-out inspections.
              </p>
            </Link>

            <Link
              href="/admin"
              className="group rounded-2xl border border-slate-200 bg-white p-6 hover:border-brand hover:shadow-card transition duration-150"
            >
              <div className="flex items-center justify-between mb-4">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-purple-50 text-purple-600">
                  <Layers className="h-5 w-5" />
                </div>
                <ArrowRight className="h-4 w-4 text-slate-400 group-hover:text-brand group-hover:translate-x-1 transition" />
              </div>
              <h3 className="font-bold text-ink group-hover:text-brand transition text-base">Platform Super Admin</h3>
              <p className="text-xs text-muted mt-1 leading-relaxed">
                Tenant provisioning, SaaS subscription billing, platform revenue, and telemetry control plane.
              </p>
            </Link>
          </div>
        </div>
      </section>

      {/* 8. Global Footer */}
      <footer className="border-t border-slate-200 bg-white py-12 px-6 text-xs text-muted">
        <div className="mx-auto max-w-7xl">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-8 mb-10">
            <div>
              <div className="mb-4">
                <Link href="/" className="inline-block group">
                  <Logo height={32} />
                </Link>
              </div>
              <p className="text-xs text-slate-500 leading-relaxed">
                India&apos;s modern technology platform for paying guests, student hostels, and co-living operations.
              </p>
            </div>
            <div>
              <div className="font-bold text-slate-900 mb-3">Discovery</div>
              <ul className="space-y-2">
                <li><Link href="/find-pg" className="hover:text-brand transition">Browse PGs</Link></li>
                <li><Link href="/cities" className="hover:text-brand transition">Popular Cities</Link></li>
                <li><Link href="/find-pg?city=Bengaluru" className="hover:text-brand transition">PGs in Bengaluru</Link></li>
                <li><Link href="/find-pg?city=Pune" className="hover:text-brand transition">PGs in Pune</Link></li>
              </ul>
            </div>
            <div>
              <div className="font-bold text-slate-900 mb-3">Portals</div>
              <ul className="space-y-2">
                <li><Link href="/resident" className="hover:text-brand transition">Resident Portal</Link></li>
                <li><Link href="/owner" className="hover:text-brand transition">Owner Management</Link></li>
                <li><Link href="/manager" className="hover:text-brand transition">Manager Desk</Link></li>
                <li><Link href="/admin" className="hover:text-brand transition">Super Admin</Link></li>
              </ul>
            </div>
            <div>
              <div className="font-bold text-slate-900 mb-3">Platform</div>
              <ul className="space-y-2">
                <li><Link href="/backend" className="hover:text-brand transition font-medium text-brand">API &amp; Backend Explorer</Link></li>
                <li><Link href="/pricing" className="hover:text-brand transition">SaaS Pricing</Link></li>
                <li><Link href="/login" className="hover:text-brand transition">Account Login</Link></li>
              </ul>
            </div>
          </div>
          <div className="border-t border-slate-100 pt-6 flex flex-col sm:flex-row items-center justify-between gap-4">
            <p>© {new Date().getFullYear()} ApnaSpace Technologies Pvt Ltd. All rights reserved.</p>
            <div className="flex items-center gap-6">
              <Link href="/terms" className="hover:text-brand transition">Terms of Service</Link>
              <Link href="/privacy" className="hover:text-brand transition">Privacy Policy</Link>
            </div>
          </div>
        </div>
      </footer>

      {/* Mobile Fixed Bottom Navigation (Section 1 Mobile) */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 px-6 py-2 shadow-lg flex items-center justify-between text-[11px] font-semibold text-slate-500">
        <Link href="/" className="flex flex-col items-center text-blue-600 font-bold">
          <Home className="w-5 h-5 mb-0.5" />
          <span>Home</span>
        </Link>
        <Link href="/find-pg" className="flex flex-col items-center hover:text-blue-600 transition">
          <Search className="w-5 h-5 mb-0.5" />
          <span>Search</span>
        </Link>
        <Link href="/cities" className="flex flex-col items-center hover:text-blue-600 transition">
          <Building2 className="w-5 h-5 mb-0.5" />
          <span>About</span>
        </Link>
        <Link href="/login" className="flex flex-col items-center hover:text-blue-600 transition">
          <UserCheck className="w-5 h-5 mb-0.5" />
          <span>Profile</span>
        </Link>
      </nav>
    </div>
  );
}
