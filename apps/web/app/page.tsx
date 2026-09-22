import Link from 'next/link';
import { Search, Building2, ShieldCheck, MapPin, Users, Sparkles, ArrowRight } from 'lucide-react';

const POPULAR_CITIES = [
  { name: 'Bengaluru', count: '120+ PGs' },
  { name: 'Hyderabad', count: '85+ PGs' },
  { name: 'Pune', count: '70+ PGs' },
  { name: 'Gurugram', count: '65+ PGs' },
  { name: 'Noida', count: '45+ PGs' },
  { name: 'Mumbai', count: '90+ PGs' },
  { name: 'Chennai', count: '40+ PGs' },
  { name: 'Delhi', count: '55+ PGs' },
];

export default function HomePage() {
  return (
    <div className="min-h-screen bg-slate-50 text-ink selection:bg-brand selection:text-white">
      {/* Navigation Header */}
      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/80 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
          <Link href="/" className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand text-white shadow-sm font-bold text-lg">
              A
            </div>
            <span className="text-xl font-bold tracking-tight text-ink">ApnaSpace</span>
          </Link>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
            <Link href="/find-pg" className="hover:text-brand transition">Find a PG</Link>
            <Link href="/cities" className="hover:text-brand transition">Browse Cities</Link>
            <Link href="/resident" className="hover:text-brand transition">Resident Portal</Link>
            <Link href="/owner" className="hover:text-brand transition">Owner Portal</Link>
          </nav>

          <div className="flex items-center gap-3">
            <Link
              href="/find-pg"
              className="inline-flex items-center gap-2 rounded-lg bg-brand px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-brand/90 transition"
            >
              <Search className="h-4 w-4" />
              Explore PGs
            </Link>
            <Link
              href="/admin"
              className="hidden sm:inline-flex rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
            >
              Platform
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-slate-200 bg-gradient-to-b from-white to-slate-50/50 py-20 px-6">
        <div className="mx-auto max-w-5xl text-center space-y-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-brand/20 bg-brand/5 px-3 py-1 text-xs font-semibold text-brand">
            <Sparkles className="h-3.5 w-3.5" />
            <span>Discover Verified, Managed PGs Across India</span>
          </div>

          <h1 className="text-4xl font-extrabold tracking-tight text-ink sm:text-5xl md:text-6xl max-w-4xl mx-auto leading-tight">
            Find your ideal home away from home with <span className="text-brand">ApnaSpace</span>.
          </h1>

          <p className="mx-auto max-w-2xl text-base sm:text-lg text-muted">
            Explore premium paying guest accommodations with verified amenities, transparent pricing,
            digital KYC, and seamless monthly rent management.
          </p>

          {/* Quick Search Form */}
          <div className="mx-auto mt-8 max-w-3xl rounded-2xl border border-slate-200 bg-white p-3 shadow-lg shadow-slate-200/50">
            <form action="/find-pg" method="GET" className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
              <div className="flex-1 flex items-center gap-2 px-3 py-2 border-b sm:border-b-0 sm:border-r border-slate-200">
                <MapPin className="h-5 w-5 text-brand shrink-0" />
                <input
                  type="text"
                  name="city"
                  placeholder="Enter City (e.g. Bengaluru, Pune)..."
                  className="w-full bg-transparent text-sm text-ink placeholder:text-slate-400 focus:outline-none font-medium"
                />
              </div>

              <div className="flex-1 flex items-center gap-2 px-3 py-2">
                <Building2 className="h-5 w-5 text-slate-400 shrink-0" />
                <input
                  type="text"
                  name="q"
                  placeholder="Locality or PG Name (e.g. Koramangala)..."
                  className="w-full bg-transparent text-sm text-ink placeholder:text-slate-400 focus:outline-none"
                />
              </div>

              <button
                type="submit"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand px-6 py-3 text-sm font-semibold text-white hover:bg-brand/90 transition shadow-sm"
              >
                <Search className="h-4 w-4" />
                Search
              </button>
            </form>
          </div>

          {/* Popular Cities Pills */}
          <div className="pt-6 flex flex-wrap items-center justify-center gap-2 text-xs">
            <span className="text-slate-500 font-medium mr-1">Popular hubs:</span>
            {POPULAR_CITIES.map((c) => (
              <Link
                key={c.name}
                href={`/find-pg?city=${encodeURIComponent(c.name)}`}
                className="rounded-full border border-slate-200 bg-white px-3 py-1 font-medium text-slate-700 hover:border-brand hover:text-brand transition shadow-xs"
              >
                {c.name}
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Feature Value Props */}
      <section className="mx-auto max-w-7xl px-6 py-20">
        <div className="text-center max-w-2xl mx-auto mb-14">
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-ink">
            A trusted ecosystem for residents and PG operators
          </h2>
          <p className="mt-3 text-sm text-muted">
            Built from the ground up to eradicate paperwork, unexpected surprises, and operational chaos.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm hover:shadow-md transition">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-brand/10 text-brand mb-5">
              <ShieldCheck className="h-6 w-6" />
            </div>
            <h3 className="text-lg font-bold text-ink">Verified Amenities & Pricing</h3>
            <p className="mt-2 text-sm text-muted leading-relaxed">
              Every public listing features accurate pricing, room types, gender policies, and real photos verified by PG owners.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm hover:shadow-md transition">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-brand/10 text-brand mb-5">
              <Users className="h-6 w-6" />
            </div>
            <h3 className="text-lg font-bold text-ink">Zero Paperwork Onboarding</h3>
            <p className="mt-2 text-sm text-muted leading-relaxed">
              Complete digital Aadhaar/Passport KYC, digital agreements, and check-in workflows right from your smartphone.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm hover:shadow-md transition">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-brand/10 text-brand mb-5">
              <Building2 className="h-6 w-6" />
            </div>
            <h3 className="text-lg font-bold text-ink">Multi-Property Management</h3>
            <p className="mt-2 text-sm text-muted leading-relaxed">
              For owners: Manage multiple buildings, floors, rooms, beds, rent collection, and automated notifications effortlessly.
            </p>
          </div>
        </div>
      </section>

      {/* Role Portal Launchpad */}
      <section className="border-t border-slate-200 bg-white py-16 px-6">
        <div className="mx-auto max-w-7xl">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
            <div>
              <h3 className="text-xl font-bold text-ink">Access ApnaSpace Portals</h3>
              <p className="text-sm text-muted">Log in to your respective portal to manage properties or stay details.</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <Link
              href="/owner"
              className="group rounded-xl border border-slate-200 p-5 hover:border-brand hover:shadow-sm transition bg-slate-50/50"
            >
              <div className="flex items-center justify-between mb-3">
                <span className="font-semibold text-ink group-hover:text-brand transition">PG Owner</span>
                <ArrowRight className="h-4 w-4 text-slate-400 group-hover:text-brand group-hover:translate-x-1 transition" />
              </div>
              <p className="text-xs text-muted">
                Manage properties, rooms, beds, residents, rent plans, invoices, and public PG page.
              </p>
            </Link>

            <Link
              href="/manager"
              className="group rounded-xl border border-slate-200 p-5 hover:border-brand hover:shadow-sm transition bg-slate-50/50"
            >
              <div className="flex items-center justify-between mb-3">
                <span className="font-semibold text-ink group-hover:text-brand transition">Property Manager</span>
                <ArrowRight className="h-4 w-4 text-slate-400 group-hover:text-brand group-hover:translate-x-1 transition" />
              </div>
              <p className="text-xs text-muted">
                Daily check-ins, check-outs, KYC verifications, room maintenance, and resident support.
              </p>
            </Link>

            <Link
              href="/resident"
              className="group rounded-xl border border-slate-200 p-5 hover:border-brand hover:shadow-sm transition bg-slate-50/50"
            >
              <div className="flex items-center justify-between mb-3">
                <span className="font-semibold text-ink group-hover:text-brand transition">Resident Portal</span>
                <ArrowRight className="h-4 w-4 text-slate-400 group-hover:text-brand group-hover:translate-x-1 transition" />
              </div>
              <p className="text-xs text-muted">
                View stay details, pay monthly rent, submit KYC, raise maintenance requests, and notice requests.
              </p>
            </Link>

            <Link
              href="/admin"
              className="group rounded-xl border border-slate-200 p-5 hover:border-brand hover:shadow-sm transition bg-slate-50/50"
            >
              <div className="flex items-center justify-between mb-3">
                <span className="font-semibold text-ink group-hover:text-brand transition">Platform Super Admin</span>
                <ArrowRight className="h-4 w-4 text-slate-400 group-hover:text-brand group-hover:translate-x-1 transition" />
              </div>
              <p className="text-xs text-muted">
                Tenant provisioning, global bed analytics, audit trails, and platform-wide telemetry.
              </p>
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-slate-100 py-10 px-6 text-xs text-muted">
        <div className="mx-auto max-w-7xl flex flex-col sm:flex-row items-center justify-between gap-4">
          <p>© {new Date().getFullYear()} ApnaSpace Technologies. All rights reserved.</p>
          <div className="flex items-center gap-6">
            <Link href="/find-pg" className="hover:text-brand transition">Browse PGs</Link>
            <Link href="/cities" className="hover:text-brand transition">Cities</Link>
            <Link href="/admin" className="hover:text-brand transition">Control Plane</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
