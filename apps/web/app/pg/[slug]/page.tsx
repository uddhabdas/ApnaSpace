import Link from 'next/link';
import { notFound } from 'next/navigation';
import {
  MapPin,
  Phone,
  Mail,
  ShieldCheck,
  CheckCircle2,
  Utensils,
  Users,
  Building,
  ExternalLink,
  ChevronLeft,
} from 'lucide-react';
import { apiFetch } from '@/lib/api';

type RoomType = {
  name: string;
  pricePaise: number;
  description?: string;
};

type PublicPgDetail = {
  id: string;
  slug: string;
  name: string;
  shortDescription?: string;
  description?: string;
  customUrl?: string;
  genderPolicy: string;
  foodIncluded: boolean;
  foodType?: string;
  startingPricePaise: number;
  minPricePaise?: number;
  maxPricePaise?: number;
  roomTypes: RoomType[];
  amenities: string[];
  rules: string[];
  photos: string[];
  coverImageUrl?: string;
  logoUrl?: string;
  contactPhone?: string;
  contactEmail?: string;
  address?: string;
  locality?: string;
  city?: string;
  state?: string;
  pincode?: string;
  latitude?: number;
  longitude?: number;
  publishedAt?: string;
};

// Safe external URL helper to prevent open redirect attacks
function getSafeExternalUrl(url?: string): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  if (trimmed.startsWith('https://') || trimmed.startsWith('http://')) {
    try {
      const parsed = new URL(trimmed);
      if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
        return parsed.toString();
      }
    } catch {
      return null;
    }
  }
  return null;
}

export default async function PgPublicPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  let pg: PublicPgDetail | null = null;
  try {
    const res = await apiFetch<PublicPgDetail>(`/public/pgs/${encodeURIComponent(slug)}`);
    if (res.success && res.data) {
      pg = res.data;
    }
  } catch {
    pg = null;
  }

  if (!pg) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-6 text-center">
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-200 text-slate-500 mb-4">
          <Building className="h-8 w-8" />
        </div>
        <h1 className="text-2xl font-bold text-ink">Property Not Found</h1>
        <p className="mt-2 text-sm text-muted max-w-md">
          The PG with link <span className="font-mono text-ink font-semibold">/{slug}</span> does not exist,
          is unlisted, or suspended by the platform administrator.
        </p>
        <Link
          href="/find-pg"
          className="mt-6 rounded-xl bg-brand px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-brand/90 transition"
        >
          Explore All PGs
        </Link>
      </div>
    );
  }

  const startingPrice = pg.startingPricePaise ? Math.round(pg.startingPricePaise / 100) : null;
  const safeCustomUrl = getSafeExternalUrl(pg.customUrl);

  const hasCoords = pg.latitude !== undefined && pg.latitude !== null && pg.longitude !== undefined && pg.longitude !== null;
  const bbox = hasCoords
    ? `${pg.longitude! - 0.008},${pg.latitude! - 0.008},${pg.longitude! + 0.008},${pg.latitude! + 0.008}`
    : null;

  return (
    <div className="min-h-screen bg-slate-50 text-ink pb-20">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-4">
            <Link
              href="/find-pg"
              className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 hover:text-brand transition"
            >
              <ChevronLeft className="h-4 w-4" />
              Back to search
            </Link>
            <div className="h-4 w-px bg-slate-200" />
            <Link href="/" className="text-sm font-bold text-ink">
              ApnaSpace
            </Link>
          </div>

          <div className="flex items-center gap-3">
            {pg.contactPhone && (
              <a
                href={`tel:${pg.contactPhone}`}
                className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 transition"
              >
                <Phone className="h-3.5 w-3.5 text-emerald-600" />
                <span>Call Owner</span>
              </a>
            )}
            <Link
              href="/resident"
              className="rounded-lg bg-brand px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-brand/90 transition"
            >
              Resident Portal
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Banner / Cover */}
      <div className="relative h-64 sm:h-96 w-full bg-slate-800 overflow-hidden">
        {pg.coverImageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={pg.coverImageUrl}
            alt={pg.name}
            className="h-full w-full object-cover opacity-90"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-gradient-to-r from-slate-900 to-slate-800 text-slate-400">
            <Building className="h-20 w-20 stroke-[1]" />
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-950/20 to-transparent" />

        <div className="absolute bottom-6 left-6 right-6 mx-auto max-w-7xl">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <div className="flex flex-wrap items-center gap-2 mb-2">
                <span className="rounded-md bg-white/20 backdrop-blur-md px-2.5 py-0.5 text-xs font-semibold text-white uppercase tracking-wider">
                  {pg.genderPolicy === 'MALE' ? 'Gents PG' : pg.genderPolicy === 'FEMALE' ? 'Ladies PG' : 'Co-ed PG'}
                </span>
                {pg.foodIncluded && (
                  <span className="rounded-md bg-emerald-600/80 backdrop-blur-md px-2.5 py-0.5 text-xs font-semibold text-white">
                    Food Included {pg.foodType ? `(${pg.foodType})` : ''}
                  </span>
                )}
              </div>
              <h1 className="text-2xl sm:text-4xl font-extrabold text-white tracking-tight drop-shadow-sm">
                {pg.name}
              </h1>
              <p className="flex items-center gap-1.5 text-xs sm:text-sm text-slate-200 mt-2">
                <MapPin className="h-4 w-4 text-rose-400 shrink-0" />
                <span>{[pg.address, pg.locality, pg.city, pg.state, pg.pincode].filter(Boolean).join(', ') || 'Address listed'}</span>
              </p>
            </div>

            {startingPrice && (
              <div className="rounded-xl bg-white/95 backdrop-blur-md p-4 text-ink shadow-lg shrink-0">
                <span className="text-[10px] font-bold uppercase tracking-wider text-muted block">Starting From</span>
                <div className="flex items-baseline gap-1 mt-0.5">
                  <span className="text-base font-semibold">₹</span>
                  <span className="text-2xl font-extrabold">{startingPrice.toLocaleString('en-IN')}</span>
                  <span className="text-xs text-muted">/month</span>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Main Content Layout */}
      <main className="mx-auto max-w-7xl px-4 sm:px-6 mt-8 grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Column: Details */}
        <div className="lg:col-span-2 space-y-8">
          {/* Custom domain / external URL banner */}
          {safeCustomUrl && (
            <div className="flex items-center justify-between rounded-xl border border-sky-200 bg-sky-50 p-4 text-sky-900">
              <div className="flex items-center gap-2">
                <ExternalLink className="h-5 w-5 text-sky-600 shrink-0" />
                <div>
                  <p className="text-xs font-semibold">Official Property Website</p>
                  <p className="text-xs text-sky-700">This PG operates an external website at {safeCustomUrl}</p>
                </div>
              </div>
              <a
                href={safeCustomUrl}
                target="_blank"
                rel="noreferrer noopener"
                className="rounded-lg bg-sky-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-sky-700 transition"
              >
                Visit Website
              </a>
            </div>
          )}

          {/* Overview / Description */}
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-3">
            <h2 className="text-lg font-bold text-ink">About {pg.name}</h2>
            <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">
              {pg.description || pg.shortDescription || 'A clean, secure, and modern PG accommodation with premium living standards.'}
            </p>
          </section>

          {/* Room Types & Pricing */}
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
            <h2 className="text-lg font-bold text-ink">Room Options & Pricing</h2>
            {pg.roomTypes && pg.roomTypes.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {pg.roomTypes.map((room, idx) => (
                  <div
                    key={idx}
                    className="rounded-xl border border-slate-200 p-4 hover:border-brand/40 transition bg-slate-50/50"
                  >
                    <h3 className="font-semibold text-ink text-sm">{room.name}</h3>
                    {room.description && (
                      <p className="text-xs text-muted mt-1">{room.description}</p>
                    )}
                    <div className="mt-3 flex items-baseline gap-1">
                      <span className="text-xs font-semibold text-ink">₹</span>
                      <span className="text-lg font-bold text-ink">
                        {Math.round(room.pricePaise / 100).toLocaleString('en-IN')}
                      </span>
                      <span className="text-xs text-muted">/month</span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-muted">Contact the property manager for current room sharing availability.</p>
            )}
          </section>

          {/* Amenities */}
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
            <h2 className="text-lg font-bold text-ink">Amenities & Facilities</h2>
            {pg.amenities && pg.amenities.length > 0 ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {pg.amenities.map((amenity, idx) => (
                  <div key={idx} className="flex items-center gap-2 rounded-lg bg-slate-50 p-2.5 text-xs text-slate-700 font-medium">
                    <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                    <span>{amenity}</span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-muted">Standard amenities provided.</p>
            )}
          </section>

          {/* House Rules */}
          {pg.rules && pg.rules.length > 0 && (
            <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
              <h2 className="text-lg font-bold text-ink">House Rules & Policies</h2>
              <ul className="space-y-2">
                {pg.rules.map((rule, idx) => (
                  <li key={idx} className="flex items-start gap-2 text-xs text-slate-700">
                    <span className="font-bold text-slate-400 mt-0.5">•</span>
                    <span>{rule}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {/* Location & Map Preview */}
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
            <h2 className="text-lg font-bold text-ink">Location</h2>
            <p className="text-xs text-slate-600">
              {[pg.address, pg.locality, pg.city, pg.state, pg.pincode].filter(Boolean).join(', ')}
            </p>

            {hasCoords && bbox ? (
              <div className="relative rounded-xl border border-slate-200 overflow-hidden">
                <iframe
                  title="PG Location Map"
                  width="100%"
                  height="260"
                  frameBorder="0"
                  scrolling="no"
                  src={`https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${pg.latitude}%2C${pg.longitude}`}
                  className="w-full h-64 border-0"
                />
                <div className="p-3 bg-white flex items-center justify-between text-xs text-slate-600 border-t border-slate-200">
                  <span>GPS: {pg.latitude?.toFixed(5)}, {pg.longitude?.toFixed(5)}</span>
                  <a
                    href={`https://www.openstreetmap.org/?mlat=${pg.latitude}&mlon=${pg.longitude}#map=16/${pg.latitude}/${pg.longitude}`}
                    target="_blank"
                    rel="noreferrer noopener"
                    className="inline-flex items-center gap-1 text-brand font-semibold hover:underline"
                  >
                    Open in Maps <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              </div>
            ) : null}
          </section>
        </div>

        {/* Right Column: Contact & Booking Inquiry */}
        <div className="space-y-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-6 sticky top-24">
            <div>
              <h3 className="text-base font-bold text-ink">Interested in this PG?</h3>
              <p className="text-xs text-muted mt-1">
                Reach out to the property owner directly for room availability and booking.
              </p>
            </div>

            <div className="space-y-3">
              {pg.contactPhone && (
                <a
                  href={`tel:${pg.contactPhone}`}
                  className="flex items-center gap-3 rounded-xl border border-slate-200 p-3 hover:bg-slate-50 transition"
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
                    <Phone className="h-5 w-5" />
                  </div>
                  <div>
                    <span className="text-[10px] uppercase font-bold text-muted block">Direct Phone</span>
                    <span className="text-sm font-semibold text-ink">{pg.contactPhone}</span>
                  </div>
                </a>
              )}

              {pg.contactEmail && (
                <a
                  href={`mailto:${pg.contactEmail}`}
                  className="flex items-center gap-3 rounded-xl border border-slate-200 p-3 hover:bg-slate-50 transition"
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-sky-50 text-sky-600">
                    <Mail className="h-5 w-5" />
                  </div>
                  <div>
                    <span className="text-[10px] uppercase font-bold text-muted block">Email Inquiry</span>
                    <span className="text-sm font-semibold text-ink truncate block max-w-[200px]">{pg.contactEmail}</span>
                  </div>
                </a>
              )}
            </div>

            <div className="rounded-xl bg-slate-50 p-4 border border-slate-100 text-xs text-muted space-y-2">
              <div className="flex items-center gap-2 text-ink font-semibold">
                <ShieldCheck className="h-4 w-4 text-brand" />
                <span>ApnaSpace Verified Standard</span>
              </div>
              <p className="text-[11px] leading-relaxed">
                Stay agreements and monthly rent payments for this property are managed digitally on the ApnaSpace Resident portal.
              </p>
            </div>

            <Link
              href="/resident"
              className="block w-full text-center rounded-xl bg-brand py-3 text-xs font-semibold text-white shadow-sm hover:bg-brand/90 transition"
            >
              Sign In to Resident Portal
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
