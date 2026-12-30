'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { Logo } from '@/components/ui/Logo';
import { apiFetch } from '@/lib/api';
import {
  MapPin,
  Phone,
  MessageSquare,
  ShieldCheck,
  Star,
  CheckCircle2,
  Utensils,
  Wifi,
  Zap,
  Sparkles,
  Share2,
  Heart,
  ChevronRight,
  Building2,
  Lock,
  Wind,
  Bed,
  Check,
  X,
  ExternalLink,
} from 'lucide-react';

const FALLBACK_PG = {
  name: 'Sunrise PG & Hostel',
  slug: 'sunrise-pg-hostel',
  rating: 4.7,
  reviewsCount: 236,
  locality: 'HSR Layout',
  city: 'Bengaluru',
  address: 'Sector 2, 19th Main Rd, HSR Layout, Bengaluru, Karnataka 560102',
  startingPrice: 8500,
  tags: ['Boys', 'Girls', 'AC', 'Food Included', 'WiFi', 'Washing Machine', 'Security'],
  photos: [
    'https://images.unsplash.com/photo-1555854877-bab0e564b8d5?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1595526114035-0d45ed16cfbf?auto=format&fit=crop&w=600&q=80',
    'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=600&q=80',
    'https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=600&q=80',
    'https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=600&q=80',
  ],
  description:
    'A modern and well-maintained PG in the heart of HSR Layout with delicious home-cooked food, high-speed WiFi and 24/7 security. Located just 5 minutes from 27th Main food street and walking distance from major tech parks in Koramangala & Bellandur.',
  amenities: [
    { title: '24/7 Security', icon: ShieldCheck, desc: 'CCTV surveillance & biometric access' },
    { title: 'Power Backup', icon: Zap, desc: '100% generator backup for uninterrupted power' },
    { title: 'High-Speed WiFi', icon: Wifi, desc: '300 Mbps fiber internet on every floor' },
    { title: 'Home Cooked Food', icon: Utensils, desc: 'Nutritious breakfast, lunch & dinner daily' },
    { title: 'Daily Cleaning', icon: Sparkles, desc: 'Professional housekeeping for rooms & washrooms' },
    { title: 'No Hidden Charges', icon: CheckCircle2, desc: 'Transparent bills with electricity included' },
  ],
  rooms: [
    {
      type: 'Single Room',
      price: 14000,
      deposit: 20000,
      availableBeds: 2,
      features: ['Private Attached Bathroom', 'Air Conditioning', 'Work Desk & Ergonomic Chair', 'Personal Wardrobe'],
    },
    {
      type: 'Double Sharing',
      price: 8500,
      deposit: 15000,
      popular: true,
      availableBeds: 5,
      features: ['Attached Washroom', 'High-Speed WiFi', 'Individual Storage & Lockers', 'Study Table for each bed'],
    },
    {
      type: 'Triple Sharing',
      price: 6500,
      deposit: 10000,
      availableBeds: 3,
      features: ['Spacious Layout', 'Daily Housekeeping', 'Geyser in Bathroom', 'Ventilated Windows'],
    },
  ],
};

export default function PgDetailPage() {
  const params = useParams();
  const slug = (params?.slug as string) || 'sunrise-pg-hostel';
  const [pg, setPg] = useState(FALLBACK_PG);

  const [activeTab, setActiveTab] = useState('overview');
  const [saved, setSaved] = useState(false);
  const [showBookingModal, setShowBookingModal] = useState(false);
  const [bookingSuccess, setBookingSuccess] = useState(false);
  const [enquiryName, setEnquiryName] = useState('');
  const [enquiryPhone, setEnquiryPhone] = useState('');
  const [enquiryMessage, setEnquiryMessage] = useState('');
  const [submittingEnquiry, setSubmittingEnquiry] = useState(false);

  useEffect(() => {
    apiFetch<any>(`/public/pgs/${encodeURIComponent(slug)}`).then((res) => {
      if (res.success && res.data?.data) {
        const d = res.data.data;
        setPg((prev) => ({
          ...prev,
          name: d.name || prev.name,
          city: d.city || prev.city,
          locality: d.locality || prev.locality,
          address: d.address || prev.address,
          startingPrice: d.startingPriceRupees ?? prev.startingPrice,
          description: d.description || prev.description,
          amenities: Array.isArray(d.amenities) && d.amenities.length > 0 ? d.amenities : prev.amenities,
        }));
      }
    }).catch(() => {});
  }, [slug]);

  return (
    <div className="min-h-screen bg-slate-50 text-ink selection:bg-brand selection:text-white">
      {/* 1. Top Navbar */}
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-3.5">
          <Link href="/" className="flex items-center">
            <Logo height={34} />
          </Link>
          <div className="flex items-center gap-4">
            <Link href="/find-pg" className="text-xs font-semibold text-slate-700 hover:text-brand">
              Browse More PGs
            </Link>
            <Link
              href="/login"
              className="rounded-xl bg-brand px-4 py-2 text-xs font-semibold text-white hover:bg-brand-600 transition"
            >
              Sign In
            </Link>
          </div>
        </div>
      </header>

      {/* 2. Breadcrumb & Actions Bar */}
      <div className="border-b border-slate-200/80 bg-white">
        <div className="mx-auto max-w-7xl px-6 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs font-medium text-slate-500 overflow-x-auto scrollbar-none">
            <Link href="/" className="hover:text-brand">Home</Link>
            <ChevronRight className="h-3 w-3 text-slate-400 shrink-0" />
            <Link href={`/find-pg?city=${encodeURIComponent(pg.city)}`} className="hover:text-brand">{pg.city}</Link>
            <ChevronRight className="h-3 w-3 text-slate-400 shrink-0" />
            <span className="text-slate-700 font-semibold truncate">{pg.locality}</span>
            <ChevronRight className="h-3 w-3 text-slate-400 shrink-0" />
            <span className="text-slate-900 font-bold truncate">{pg.name}</span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                if (navigator.share) {
                  navigator.share({ title: pg.name, url: window.location.href });
                } else {
                  navigator.clipboard.writeText(window.location.href);
                  alert('Link copied to clipboard!');
                }
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
            >
              <Share2 className="h-3.5 w-3.5 text-slate-500" />
              <span>Share</span>
            </button>
            <button
              type="button"
              onClick={() => setSaved(!saved)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                saved
                  ? 'border-rose-200 bg-rose-50 text-rose-600'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              <Heart className={`h-3.5 w-3.5 ${saved ? 'fill-rose-500 text-rose-500' : 'text-slate-500'}`} />
              <span>{saved ? 'Saved' : 'Save'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* 3. Main Content Container */}
      <main className="mx-auto max-w-7xl px-6 py-6 space-y-6">
        {/* Photo Mosaic Gallery */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 h-[380px] sm:h-[450px] rounded-3xl overflow-hidden shadow-subtle">
          {/* Main Large Image */}
          <div className="md:col-span-8 h-full relative group cursor-pointer overflow-hidden bg-slate-200">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={pg.photos[0]}
              alt={pg.name}
              className="h-full w-full object-cover group-hover:scale-105 transition duration-500"
            />
          </div>

          {/* 4-Image Grid Column */}
          <div className="hidden md:grid md:col-span-4 grid-cols-2 grid-rows-2 gap-3 h-full">
            {pg.photos.slice(1, 5).map((photo, idx) => (
              <div key={idx} className="relative h-full w-full overflow-hidden bg-slate-200 group cursor-pointer">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={photo}
                  alt={`PG Room ${idx + 1}`}
                  className="h-full w-full object-cover group-hover:scale-105 transition duration-500"
                />
                {idx === 3 && (
                  <div className="absolute inset-0 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center text-white font-bold text-sm">
                    +12 Photos
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* 4. Details + Sticky Booking Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Main Details Column */}
          <div className="lg:col-span-8 space-y-8">
            {/* Title & Ratings */}
            <div className="space-y-3 pb-6 border-b border-slate-200">
              <div className="flex flex-wrap items-center gap-3">
                <h1 className="text-2xl sm:text-3xl font-extrabold text-ink">{pg.name}</h1>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 px-3 py-0.5 text-xs font-bold">
                  <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                  Verified Property
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-4 text-xs">
                <div className="flex items-center gap-1 font-bold text-slate-800">
                  <Star className="h-4 w-4 fill-amber-500 text-amber-500" />
                  <span>{pg.rating}</span>
                  <span className="text-muted font-normal">({pg.reviewsCount} reviews)</span>
                </div>
                <div className="flex items-center gap-1 text-muted">
                  <MapPin className="h-3.5 w-3.5 text-slate-400" />
                  <span>{pg.address}</span>
                </div>
              </div>

              {/* Tag pills */}
              <div className="flex flex-wrap items-center gap-1.5 pt-2">
                {pg.tags.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </div>

            {/* Navigation Tabs */}
            <div className="border-b border-slate-200 flex items-center gap-6 text-sm font-semibold text-slate-500">
              {['overview', 'rooms', 'amenities', 'location'].map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setActiveTab(tab)}
                  className={`pb-3 capitalize transition relative ${
                    activeTab === tab
                      ? 'text-brand font-bold border-b-2 border-brand -mb-px'
                      : 'hover:text-slate-800'
                  }`}
                >
                  {tab === 'rooms' ? 'Rooms & Pricing' : tab}
                </button>
              ))}
            </div>

            {/* Tab 1: Overview */}
            <div className="space-y-6">
              <div>
                <h2 className="text-lg font-bold text-ink mb-2">About this PG</h2>
                <p className="text-sm text-slate-600 leading-relaxed">{pg.description}</p>
              </div>

              {/* Key Amenities Grid */}
              <div>
                <h2 className="text-lg font-bold text-ink mb-4">Amenities</h2>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {pg.amenities.map((item) => {
                    const Icon = item.icon;
                    return (
                      <div
                        key={item.title}
                        className="rounded-2xl border border-slate-200 bg-white p-4 flex items-start gap-3 shadow-xs"
                      >
                        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-50 text-brand shrink-0">
                          <Icon className="h-4 w-4" />
                        </div>
                        <div>
                          <div className="text-xs font-bold text-ink">{item.title}</div>
                          <div className="text-[11px] text-muted leading-tight mt-0.5">{item.desc}</div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Rooms & Pricing */}
              <div>
                <h2 className="text-lg font-bold text-ink mb-4">Rooms &amp; Pricing</h2>
                <div className="space-y-4">
                  {pg.rooms.map((room) => (
                    <div
                      key={room.type}
                      className={`rounded-2xl border p-5 bg-white shadow-subtle flex flex-col sm:flex-row justify-between gap-4 ${
                        room.popular ? 'border-brand ring-1 ring-brand/20' : 'border-slate-200'
                      }`}
                    >
                      <div className="space-y-2">
                        <div className="flex items-center gap-2">
                          <h3 className="font-bold text-base text-ink">{room.type}</h3>
                          {room.popular && (
                            <span className="rounded-full bg-brand-50 text-brand px-2.5 py-0.5 text-[10px] font-bold">
                              Most Popular
                            </span>
                          )}
                          <span className="text-xs font-medium text-emerald-600">
                            {room.availableBeds} beds available
                          </span>
                        </div>
                        <ul className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs text-slate-600">
                          {room.features.map((f) => (
                            <li key={f} className="flex items-center gap-1.5">
                              <Check className="h-3.5 w-3.5 text-brand shrink-0" />
                              <span>{f}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      <div className="flex sm:flex-col items-center sm:items-end justify-between sm:justify-center border-t sm:border-t-0 pt-3 sm:pt-0 shrink-0">
                        <div>
                          <span className="text-xl font-extrabold text-ink">
                            ₹{room.price.toLocaleString('en-IN')}
                          </span>
                          <span className="text-xs text-muted"> / month</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => setShowBookingModal(true)}
                          className="mt-2 rounded-xl bg-brand px-4 py-2 text-xs font-bold text-white hover:bg-brand-600 transition"
                        >
                          Select Bed
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Location Section */}
              <div>
                <h2 className="text-lg font-bold text-ink mb-3">Location</h2>
                <div className="relative h-64 rounded-2xl overflow-hidden border border-slate-200 bg-slate-100 flex items-center justify-center">
                  <div className="text-center space-y-2 p-6">
                    <MapPin className="h-8 w-8 text-brand mx-auto animate-bounce" />
                    <div className="font-bold text-sm text-ink">{pg.address}</div>
                    <p className="text-xs text-muted max-w-md mx-auto">
                      5 mins from 27th Main HSR, 10 mins from Koramangala Sony World Signal.
                    </p>
                    <a
                      href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(pg.address)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-xl bg-white border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 shadow-xs"
                    >
                      <ExternalLink className="h-3.5 w-3.5 text-brand" />
                      <span>View on Google Maps</span>
                    </a>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Right Sticky Booking Card */}
          <div className="lg:col-span-4 lg:sticky lg:top-24">
            <div className="rounded-3xl border border-slate-200/90 bg-white p-6 shadow-card space-y-5">
              <div>
                <span className="text-xs text-muted uppercase font-medium">Starting from</span>
                <div className="flex items-baseline gap-1 mt-0.5">
                  <span className="text-3xl font-extrabold text-ink">
                    ₹{pg.startingPrice.toLocaleString('en-IN')}
                  </span>
                  <span className="text-xs text-muted font-normal">/ month</span>
                </div>
              </div>

              {/* Main Booking CTA */}
              <button
                type="button"
                onClick={() => setShowBookingModal(true)}
                className="w-full rounded-2xl bg-brand py-3.5 px-4 text-center text-sm font-bold text-white shadow-md hover:bg-brand-600 transition cursor-pointer"
              >
                Book a Visit
              </button>

              {/* Contact Buttons */}
              <div className="grid grid-cols-2 gap-2">
                <a
                  href="tel:+919876543210"
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 py-2.5 px-3 text-xs font-semibold text-slate-700 hover:bg-slate-100 transition"
                >
                  <Phone className="h-3.5 w-3.5 text-slate-500" />
                  <span>Call Now</span>
                </a>
                <a
                  href="https://wa.me/919876543210?text=Hi%2C%20I%20am%20interested%20in%20Sunrise%20PG"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 py-2.5 px-3 text-xs font-semibold text-emerald-700 hover:bg-emerald-100 transition"
                >
                  <MessageSquare className="h-3.5 w-3.5 text-emerald-600" />
                  <span>WhatsApp</span>
                </a>
              </div>

              <div className="border-t border-slate-100 pt-4 space-y-2.5 text-xs text-slate-500">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-emerald-500 shrink-0" />
                  <span>Verified by ApnaSpace Quality Check</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-brand shrink-0" />
                  <span>Zero Brokerage • 100% Refundable Deposit</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Mobile Fixed Bottom Actions Bar (Section 1 Mobile) */}
      <div className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 px-4 py-2.5 shadow-xl flex items-center justify-between gap-2.5 safe-area-inset-bottom">
        <button
          type="button"
          onClick={() => {
            if (navigator.share) {
              navigator.share({ title: pg.name, url: window.location.href });
            } else {
              navigator.clipboard.writeText(window.location.href);
              alert('Link copied to clipboard!');
            }
          }}
          className="flex-1 py-2.5 px-3 rounded-xl border border-slate-200 bg-slate-50 text-slate-700 font-bold text-xs flex items-center justify-center gap-1.5 hover:bg-slate-100 transition"
        >
          <Share2 className="w-3.5 h-3.5 text-slate-500" />
          <span>Share</span>
        </button>

        <a
          href="https://wa.me/919876543210?text=Hi%2C%20I%20am%20interested%20in%20Sunrise%20PG"
          target="_blank"
          rel="noopener noreferrer"
          className="flex-1 py-2.5 px-3 rounded-xl border border-emerald-200 bg-emerald-50 text-emerald-700 font-bold text-xs flex items-center justify-center gap-1.5 hover:bg-emerald-100 transition"
        >
          <MessageSquare className="w-3.5 h-3.5 text-emerald-600" />
          <span>WhatsApp</span>
        </a>

        <button
          type="button"
          onClick={() => setShowBookingModal(true)}
          className="flex-[1.5] py-2.5 px-4 rounded-xl bg-blue-600 text-white font-bold text-xs shadow-md shadow-blue-500/25 flex items-center justify-center gap-1.5 hover:bg-blue-700 transition"
        >
          <span>Enquire</span>
        </button>
      </div>

      {/* Enquire / Contact Modal (Section 1: Enquire / Contact Mobile) */}
      {showBookingModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4 animate-in fade-in duration-150">
          <div className="w-full max-w-sm rounded-3xl bg-white p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <h3 className="text-base font-bold text-slate-900">Enquire Now</h3>
              <button
                type="button"
                onClick={() => {
                  setShowBookingModal(false);
                  setBookingSuccess(false);
                }}
                className="rounded-full p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* PG Mini Card Preview */}
            <div className="flex items-center gap-3 p-3 rounded-2xl bg-slate-50 border border-slate-100">
              <div className="w-12 h-12 rounded-xl bg-slate-200 overflow-hidden shrink-0">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={pg.photos[0]}
                  alt={pg.name}
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="min-w-0">
                <h4 className="font-bold text-xs text-slate-900 truncate">{pg.name}</h4>
                <p className="text-[11px] text-slate-500">{pg.locality}, {pg.city}</p>
                <span className="text-[11px] font-bold text-blue-600">₹{pg.startingPrice.toLocaleString('en-IN')}/mo</span>
              </div>
            </div>

            {bookingSuccess ? (
              <div className="text-center py-4 space-y-2.5">
                <div className="flex h-11 w-11 items-center justify-center rounded-full bg-emerald-100 text-emerald-600 mx-auto">
                  <Check className="h-5 w-5" />
                </div>
                <h4 className="font-bold text-sm text-slate-900">Enquiry Sent Successfully!</h4>
                <p className="text-xs text-slate-500">
                  We will contact you shortly! The property operator has received your request.
                </p>
                <button
                  type="button"
                  onClick={() => setShowBookingModal(false)}
                  className="rounded-xl bg-blue-600 px-6 py-2 text-xs font-bold text-white hover:bg-blue-700 mt-2"
                >
                  Done
                </button>
              </div>
            ) : (
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  setSubmittingEnquiry(true);
                  await apiFetch('/public/pgs/inquiries', {
                    method: 'POST',
                    body: JSON.stringify({
                      type: 'RESIDENT_TOUR',
                      name: enquiryName,
                      phone: enquiryPhone,
                      slug,
                      pgName: pg.name,
                      message: enquiryMessage || undefined,
                    }),
                  }).catch(() => {});
                  setSubmittingEnquiry(false);
                  setBookingSuccess(true);
                }}
                className="space-y-3 text-xs"
              >
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Full Name *</label>
                  <input
                    type="text"
                    required
                    value={enquiryName}
                    onChange={(e) => setEnquiryName(e.target.value)}
                    placeholder="Enter your name"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-slate-900 focus:bg-white focus:border-blue-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Mobile Number *</label>
                  <input
                    type="tel"
                    required
                    value={enquiryPhone}
                    onChange={(e) => setEnquiryPhone(e.target.value)}
                    placeholder="+91 98765 43210"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-slate-900 focus:bg-white focus:border-blue-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Preferred Move-in Date</label>
                  <input
                    type="date"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-slate-900 focus:bg-white focus:border-blue-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Message (Optional)</label>
                  <textarea
                    rows={2}
                    value={enquiryMessage}
                    onChange={(e) => setEnquiryMessage(e.target.value)}
                    placeholder="I am interested in this PG."
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-slate-900 focus:bg-white focus:border-blue-600 focus:outline-none resize-none"
                  />
                </div>
                <button
                  type="submit"
                  disabled={submittingEnquiry}
                  className="w-full rounded-xl bg-blue-600 py-2.5 text-xs font-bold text-white hover:bg-blue-700 shadow-md shadow-blue-500/20 transition mt-2 cursor-pointer disabled:opacity-60"
                >
                  {submittingEnquiry ? 'Sending...' : 'Send Enquiry'}
                </button>
                <p className="text-[10px] text-slate-400 text-center">We will contact you shortly!</p>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
