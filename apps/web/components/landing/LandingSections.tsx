'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowRight,
  BedDouble,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Heart,
  Plus,
  Snowflake,
  Utensils,
  Wifi,
  X,
} from 'lucide-react';
import {
  EnquiryLineArt,
  OwnerBuildingLineArt,
  RoomsLineArt,
  SearchLineArt,
} from '@/components/home/LineArt';

gsap.registerPlugin(ScrollTrigger);

const STAYS = [
  {
    slug: 'sunrise-pg-hostel',
    name: 'Sunrise PG & Hostel',
    area: 'HSR Layout, Bengaluru',
    meta: 'Co-ed · Single, double or triple sharing',
    amenities: [
      { icon: Utensils, label: 'Meals included' },
      { icon: Snowflake, label: 'AC' },
      { icon: Wifi, label: 'WiFi' },
    ],
    beds: '10 beds available',
    priceKind: 'From',
    price: '₹6,500',
    photos: [
      'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=900&q=85',
      'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=900&q=85',
      'https://images.unsplash.com/photo-1556911220-bff31c812dba?auto=format&fit=crop&w=900&q=85',
    ],
  },
  {
    slug: 'oakwood-student-suites',
    name: 'Oakwood Student Suites',
    area: 'Viman Nagar, Pune',
    meta: 'Co-living · Study rooms & lounge',
    amenities: [{ icon: Wifi, label: 'WiFi' }],
    beds: null,
    priceKind: 'Listed price',
    price: '₹8,900',
    photos: [
      'https://images.unsplash.com/photo-1522202176988-66273c2fd55f?auto=format&fit=crop&w=900&q=85',
      'https://images.unsplash.com/photo-1518455027359-f3f8164ba6bd?auto=format&fit=crop&w=900&q=85',
      'https://images.unsplash.com/photo-1540518614846-7eded433c457?auto=format&fit=crop&w=900&q=85',
    ],
  },
  {
    slug: 'saffron-crest-pg',
    name: 'Saffron Crest PG',
    area: 'Gachibowli, Hyderabad',
    meta: 'Room and amenity details aren’t listed yet.',
    amenities: [],
    beds: null,
    priceKind: 'Listed price',
    price: '₹9,500',
    photos: [
      'https://images.unsplash.com/photo-1529156069898-49953e39b3ac?auto=format&fit=crop&w=900&q=85',
      'https://images.unsplash.com/photo-1555854877-bab0e564b8d5?auto=format&fit=crop&w=900&q=85',
      'https://images.unsplash.com/photo-1616594039964-ae9021a400a0?auto=format&fit=crop&w=900&q=85',
    ],
  },
];

const MATTERS_ROWS = [
  {
    label: 'Meals included',
    note: 'Rent covers food, as listed by the property',
    href: '/find-pg?food=1',
    img: 'https://images.unsplash.com/photo-1556911220-bff31c812dba?auto=format&fit=crop&w=900&q=80',
  },
  {
    label: 'AC rooms',
    note: 'Air-conditioned rooms',
    href: '/find-pg?ac=1',
    img: 'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=900&q=80',
  },
  {
    label: 'PGs for women',
    note: 'Girls-only properties',
    href: '/find-pg?gender=girls',
    img: 'https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=900&q=80',
  },
  {
    label: 'PGs for men',
    note: 'Boys-only properties',
    href: '/find-pg?gender=boys',
    img: 'https://images.unsplash.com/photo-1518455027359-f3f8164ba6bd?auto=format&fit=crop&w=900&q=80',
  },
  {
    label: 'Co-ed & co-living',
    note: 'Shared homes for everyone',
    href: '/find-pg?gender=coed',
    img: 'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=900&q=80',
  },
];

const LIFE_PANELS = [
  {
    k: 'Bedrooms',
    img: 'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=1080&q=85',
    t: 'Single, double or triple',
    d: 'Every room lists its rent, its deposit and how many beds are free.',
  },
  {
    k: 'Study',
    img: 'https://images.unsplash.com/photo-1518455027359-f3f8164ba6bd?auto=format&fit=crop&w=1080&q=85',
    t: 'A desk of your own',
    d: 'Check for study tables and WiFi in the room features before you visit.',
  },
  {
    k: 'Dining',
    img: 'https://images.unsplash.com/photo-1556911220-bff31c812dba?auto=format&fit=crop&w=1080&q=85',
    t: 'Meals, or a kitchen',
    d: 'See whether food is included in the rent, and ask which meals are served.',
  },
  {
    k: 'Shared spaces',
    img: 'https://images.unsplash.com/photo-1555854877-bab0e564b8d5?auto=format&fit=crop&w=1080&q=85',
    t: 'Room to unwind',
    d: 'Lounges and common rooms differ a lot. Ask to see them if you visit.',
  },
  {
    k: 'Outdoors',
    img: 'https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=1080&q=85',
    t: 'Light and fresh air',
    d: 'Balconies and terraces appear under amenities when a property has them.',
  },
];

const RECEIPT_PLANS = [
  { label: 'Single', rent: 13500, deposit: 25000, food: 'Included', electricity: 'Included' },
  { label: 'Double', rent: 9500, deposit: 15000, food: 'Included', electricity: 'Included' },
  { label: 'Triple', rent: 6500, deposit: 10000, food: 'Included', electricity: 'Included' },
];

const FAQS = [
  {
    q: 'How do I enquire about a PG?',
    a: 'Pick a property, choose your preferred sharing option, and send a visit or booking enquiry directly from the property page.',
  },
  {
    q: 'What is included in monthly rent?',
    a: 'Each listing breaks down rent, food, electricity, and maintenance upfront so you know exactly what is covered before visiting.',
  },
  {
    q: 'Can I visit before deciding?',
    a: 'Yes. Request a visit date with the PG operator, walk through the rooms and shared spaces, and decide only when you feel comfortable.',
  },
  {
    q: 'How does the security deposit work?',
    a: 'Security deposits are listed transparently next to monthly rent and tracked digitally in the Resident Portal until checkout settlement.',
  },
  {
    q: 'Can I select a room-sharing preference?',
    a: 'Yes. Filter by Single, Double, or Triple sharing on the search bar or inside each property listing to compare live bed availability.',
  },
];

const fmtInr = (n: number) => '₹' + new Intl.NumberFormat('en-IN').format(n);

function StayCard({ stay }: { stay: (typeof STAYS)[number] }) {
  const [idx, setIdx] = useState(0);
  const [saved, setSaved] = useState(false);

  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.08 }}
      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      className="group bg-white rounded-[16px] shadow-[0_6px_24px_rgba(17,26,46,0.06)] hover:shadow-[0_18px_42px_rgba(17,26,46,0.12)] hover:-translate-y-1 transition-all duration-200 flex flex-col overflow-hidden"
    >
      <div className="relative aspect-[4/3] bg-[#F0EBE3] overflow-hidden">
        <Link href={`/pg/${stay.slug}`} className="block w-full h-full">
          <img
            src={stay.photos[idx]}
            alt={stay.name}
            loading="lazy"
            className="w-full h-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.03]"
          />
        </Link>

        {/* Heart */}
        <button
          type="button"
          onClick={() => setSaved((s) => !s)}
          aria-label={saved ? 'Remove from saved' : 'Save property'}
          className="absolute top-3 right-3 w-9 h-9 rounded-full bg-white/92 backdrop-blur-sm text-[#111A2E] grid place-items-center shadow-[0_4px_12px_rgba(17,26,46,0.1)] hover:scale-105 transition"
        >
          <Heart className={`w-4 h-4 ${saved ? 'fill-[#B42318] text-[#B42318]' : ''}`} />
        </button>

        {/* Placeholder photo tag */}
        <span className="absolute bottom-3 left-3 px-2.5 py-0.5 rounded-full bg-[#111A2E]/68 backdrop-blur-sm text-white text-[11px] font-medium">
          Placeholder photo
        </span>

        {/* Photo counter */}
        <span className="absolute bottom-3 right-3 px-2 py-0.5 rounded-full bg-[#111A2E]/72 text-white text-[11px] font-medium tabular-nums">
          {idx + 1} / {stay.photos.length}
        </span>

        {/* Arrows appear on hover */}
        <button
          type="button"
          onClick={() => setIdx((i) => (i - 1 + stay.photos.length) % stay.photos.length)}
          aria-label="Previous photo"
          className="absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white/92 text-[#111A2E] grid place-items-center opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity shadow-sm"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => setIdx((i) => (i + 1) % stay.photos.length)}
          aria-label="Next photo"
          className="absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white/92 text-[#111A2E] grid place-items-center opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity shadow-sm"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      <div className="p-5 flex-1 flex flex-col justify-between gap-4">
        <div className="space-y-1.5">
          <Link href={`/pg/${stay.slug}`}>
            <h3 className="font-heading text-lg font-semibold text-[#111A2E] group-hover:text-[#2152E0] transition-colors">
              {stay.name}
            </h3>
          </Link>
          <p className="text-sm text-[#566174]">{stay.area}</p>
          <p className="text-xs text-[#566174]">{stay.meta}</p>

          {stay.amenities.length > 0 && (
            <div className="flex flex-wrap items-center gap-3 pt-1 text-xs text-[#566174]">
              {stay.amenities.map(({ icon: Icon, label }) => (
                <span key={label} className="inline-flex items-center gap-1">
                  <Icon className="w-3.5 h-3.5" />
                  {label}
                </span>
              ))}
            </div>
          )}

          {stay.beds && (
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#087A55] pt-0.5">
              <BedDouble className="w-3.5 h-3.5" />
              {stay.beds}
            </p>
          )}
        </div>

        <div className="pt-3 border-t border-[#111A2E]/10 flex items-center justify-between gap-3">
          <div>
            <span className="block text-[11px] text-[#566174]">{stay.priceKind}</span>
            <span className="text-xl font-bold text-[#111A2E] tabular-nums">{stay.price}</span>
            <span className="text-xs text-[#566174]">/month</span>
          </div>
          <Link
            href={`/pg/${stay.slug}`}
            className="inline-flex items-center gap-1.5 h-10 px-4 rounded-[12px] border border-[#111A2E]/18 text-xs sm:text-sm font-semibold text-[#111A2E] group-hover:bg-[#2152E0] group-hover:border-[#2152E0] group-hover:text-white transition-colors whitespace-nowrap"
          >
            View property <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>
    </motion.div>
  );
}

export function LandingSections() {
  const [mattersIdx, setMattersIdx] = useState(0);
  const [lifeIdx, setLifeIdx] = useState(1);
  const [receiptIdx, setReceiptIdx] = useState(2); // Default Triple (₹6,500 / ₹10,000 / ₹16,500)
  const [faqIdx, setFaqIdx] = useState<number | null>(null);
  const howRef = useRef<HTMLElement>(null);
  const ownerRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const mm = gsap.matchMedia();

    mm.add('(prefers-reduced-motion: no-preference)', () => {
      const ctx = gsap.context(() => {
        // --- HOW IT WORKS (~2s total, start: "top 75%", once: true) ---
        if (howRef.current) {
          const howHead = howRef.current.querySelector('[data-how-head]');
          const howSteps = Array.from(
            howRef.current.querySelectorAll<HTMLElement>('[data-how-step]'),
          );
          const howCta = howRef.current.querySelector('[data-how-cta]');
          const allDraw = howRef.current.querySelectorAll('[data-draw]');
          const allFill = howRef.current.querySelectorAll('[data-fill]');

          gsap.set(allDraw, { strokeDasharray: 1, strokeDashoffset: 1 });
          gsap.set(allFill, { opacity: 0 });
          if (howHead) gsap.set(howHead, { opacity: 0, y: 18 });
          if (howCta) gsap.set(howCta, { opacity: 0, y: 14 });
          howSteps.forEach((step) => {
            const copy = step.querySelector('[data-step-copy]');
            if (copy) gsap.set(copy, { opacity: 0, y: 16 });
          });

          const tlHow = gsap.timeline({
            scrollTrigger: {
              trigger: howRef.current,
              start: 'top 75%',
              once: true,
            },
          });

          // 1. Heading and subtext fade up
          if (howHead) {
            tlHow.to(howHead, { opacity: 1, y: 0, duration: 0.45, ease: 'power2.out' }, 0);
          }

          // 2 & 3. Three illustrations draw left-to-right (0.2s apart, 0.9s each) with copy
          howSteps.forEach((step, idx) => {
            const startAt = 0.2 + idx * 0.2;
            const lines = step.querySelectorAll('[data-draw]');
            const copy = step.querySelector('[data-step-copy]');
            tlHow.to(
              lines,
              { strokeDashoffset: 0, duration: 0.9, ease: 'power2.inOut' },
              startAt,
            );
            if (copy) {
              tlHow.to(
                copy,
                { opacity: 1, y: 0, duration: 0.5, ease: 'power2.out' },
                startAt,
              );
            }
          });

          // 4. After lines finish (~1.5s), fade in pale blue & yellow fills
          tlHow.to(allFill, { opacity: 1, duration: 0.4, ease: 'power2.out' }, 1.45);

          // 5. "Start your search" fades up last (~1.65s -> 2.0s)
          if (howCta) {
            tlHow.to(howCta, { opacity: 1, y: 0, duration: 0.35, ease: 'power2.out' }, 1.65);
          }
        }

        // --- OWNER PANEL (~2s total, start: "top 75%", once: true) ---
        if (ownerRef.current) {
          const ownerCopy = ownerRef.current.querySelectorAll('[data-owner-copy]');
          const roof = ownerRef.current.querySelectorAll('[data-part="roof"]');
          const floors = ownerRef.current.querySelectorAll('[data-part="floors"]');
          const windows = ownerRef.current.querySelectorAll('[data-part="windows"]');
          const door = ownerRef.current.querySelectorAll('[data-part="door"]');
          const tree = ownerRef.current.querySelectorAll('[data-part="tree"]');
          const allParts = ownerRef.current.querySelectorAll('[data-part]');
          const ownerFills = ownerRef.current.querySelectorAll('[data-fill="owner-window"]');
          const bedsCard = ownerRef.current.querySelector('[data-owner-card="beds"]');
          const rentCard = ownerRef.current.querySelector('[data-owner-card="rent"]');

          gsap.set(ownerCopy, { opacity: 0, y: 18 });
          gsap.set(allParts, { strokeDasharray: 1, strokeDashoffset: 1 });
          gsap.set(ownerFills, { opacity: 0 });
          if (bedsCard) gsap.set(bedsCard, { opacity: 0, y: 20 });
          if (rentCard) gsap.set(rentCard, { opacity: 0, y: 20 });

          const tlOwner = gsap.timeline({
            scrollTrigger: {
              trigger: ownerRef.current,
              start: 'top 75%',
              once: true,
            },
          });

          // 1. Text and button fade up (peach panel stays visible)
          tlOwner.to(
            ownerCopy,
            { opacity: 1, y: 0, duration: 0.45, stagger: 0.06, ease: 'power2.out' },
            0,
          );

          // 2. Building draws top-down: roof, floors, windows, door, tree (~1.2s total)
          tlOwner.to(roof, { strokeDashoffset: 0, duration: 0.25, ease: 'power2.inOut' }, 0.15);
          tlOwner.to(floors, { strokeDashoffset: 0, duration: 0.3, ease: 'power2.inOut' }, 0.35);
          tlOwner.to(windows, { strokeDashoffset: 0, duration: 0.35, stagger: 0.03, ease: 'power2.inOut' }, 0.55);
          tlOwner.to(door, { strokeDashoffset: 0, duration: 0.22, ease: 'power2.inOut' }, 0.88);
          tlOwner.to(tree, { strokeDashoffset: 0, duration: 0.3, ease: 'power2.inOut' }, 1.05);

          // 3. "Beds" card slides up & fades in, then "Rent" card 0.3s later
          if (bedsCard) {
            tlOwner.to(bedsCard, { opacity: 1, y: 0, duration: 0.45, ease: 'power2.out' }, 1.15);
          }
          if (rentCard) {
            tlOwner.to(rentCard, { opacity: 1, y: 0, duration: 0.45, ease: 'power2.out' }, 1.45);
          }

          // 4. Two windows fade to yellow
          tlOwner.to(ownerFills, { opacity: 1, duration: 0.45, ease: 'power2.out' }, 1.45);
        }
      });

      const refresh = () => ScrollTrigger.refresh();
      window.addEventListener('load', refresh);
      if (typeof document !== 'undefined' && document.fonts?.ready) {
        document.fonts.ready.then(refresh).catch(() => {});
      }

      return () => {
        window.removeEventListener('load', refresh);
        ctx.revert();
      };
    });

    mm.add('(prefers-reduced-motion: reduce)', () => {
      // Ensure finished drawings, fills, text, and cards are visible immediately
      const roots = [howRef.current, ownerRef.current].filter(Boolean) as HTMLElement[];
      for (const root of roots) {
        gsap.set(root.querySelectorAll('[data-draw], [data-part]'), {
          strokeDasharray: 1,
          strokeDashoffset: 0,
        });
        gsap.set(
          root.querySelectorAll(
            '[data-fill], [data-how-head], [data-step-copy], [data-how-cta], [data-owner-copy], [data-owner-card]',
          ),
          { opacity: 1, y: 0 },
        );
      }
    });

    return () => mm.revert();
  }, []);

  const plan = RECEIPT_PLANS[receiptIdx];

  return (
    <div className="relative z-10 bg-[#FAF8F4] text-[#111A2E]">
      {/* Section 4: "Stays worth a closer look" */}
      <section className="mx-auto max-w-[1614px] px-5 sm:px-8 lg:px-12 py-20 sm:py-28 space-y-10">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="max-w-2xl">
            <h2 className="font-serif text-[40px] sm:text-[56px] font-normal leading-[1.06] tracking-[-0.015em]">
              Stays worth a <em className="italic">closer look</em>
            </h2>
            <p className="mt-2.5 text-sm sm:text-base text-[#566174]">
              “From” is the cheapest room with a free bed. “Listed price” is used when rooms aren’t listed.
            </p>
          </div>
          <Link
            href="/find-pg"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#2152E0] hover:underline underline-offset-4 shrink-0"
          >
            Browse all PGs <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {STAYS.map((stay) => (
            <StayCard key={stay.slug} stay={stay} />
          ))}
        </div>
      </section>

      {/* Section 5: "Start with what matters to you" */}
      <section className="mx-auto max-w-[1614px] px-5 sm:px-8 lg:px-12 py-16 sm:py-24">
        <div className="grid grid-cols-1 lg:grid-cols-[5fr_7fr] gap-12 lg:gap-16 items-start">
          <div className="lg:sticky lg:top-28">
            <h2 className="font-serif text-[40px] sm:text-[56px] font-normal leading-[1.06] tracking-[-0.015em]">
              Start with what <em className="italic">matters to you</em>
            </h2>
            <p className="mt-3 text-base text-[#566174]">
              Browse every city, filtered to the kind of place you want to live in.
            </p>

            <div className="relative mt-8 aspect-[4/3] rounded-[20px] overflow-hidden bg-[#F0EBE3] shadow-[0_24px_64px_rgba(17,26,46,0.14)]">
              {MATTERS_ROWS.map((row, i) => (
                <img
                  key={row.label}
                  src={row.img}
                  alt={row.label}
                  loading="lazy"
                  className={`absolute inset-0 w-full h-full object-cover transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                    i === mattersIdx ? 'opacity-100 scale-100' : 'opacity-0 scale-[1.04]'
                  }`}
                />
              ))}
            </div>
          </div>

          <ul className="border-t border-[#111A2E]/14">
            {MATTERS_ROWS.map((row, i) => {
              const active = i === mattersIdx;
              return (
                <motion.li
                  key={row.label}
                  initial={{ opacity: 0, y: 14 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.08 }}
                  transition={{ duration: 0.35, delay: i * 0.06, ease: [0.22, 1, 0.36, 1] }}
                  className="border-b border-[#111A2E]/14"
                >
                  <Link
                    href={row.href}
                    onMouseEnter={() => setMattersIdx(i)}
                    onFocus={() => setMattersIdx(i)}
                    className={`group flex items-center justify-between gap-4 py-6 px-4 rounded-[14px] transition-all duration-200 ${
                      active
                        ? 'bg-white shadow-[0_10px_30px_rgba(17,26,46,0.08)]'
                        : 'hover:bg-white/60'
                    }`}
                  >
                    <div>
                      <span className="block font-serif text-[28px] sm:text-[34px] font-normal leading-tight text-[#111A2E]">
                        {row.label}
                      </span>
                      <span className="block text-sm text-[#566174] mt-1">{row.note}</span>
                    </div>
                    <ArrowRight className="w-5 h-5 text-[#2152E0] group-hover:translate-x-1 transition-transform shrink-0" />
                  </Link>
                </motion.li>
              );
            })}
          </ul>
        </div>
      </section>

      {/* Section 6: "Life beyond the room" (5-panel horizontal accordion) */}
      <section className="mx-auto max-w-[1614px] px-5 sm:px-8 lg:px-12 py-16 sm:py-24 space-y-6">
        <h2 className="font-serif text-[40px] sm:text-[56px] font-normal leading-[1.06] tracking-[-0.015em]">
          Life <em className="italic">beyond the room</em>
        </h2>

        <div className="life-acc">
          {LIFE_PANELS.map((panel, i) => {
            const open = i === lifeIdx;
            return (
              <div
                key={panel.k}
                className={`life-panel ${open ? 'is-open' : ''}`}
                onMouseEnter={() => {
                  if (typeof window !== 'undefined' && window.innerWidth >= 768) {
                    setLifeIdx(i);
                  }
                }}
              >
                <img
                  src={panel.img}
                  alt={panel.k}
                  loading="lazy"
                  className="w-full h-full object-cover object-center"
                />
                <button
                  type="button"
                  onClick={() => setLifeIdx(i)}
                  aria-expanded={open}
                  className="absolute inset-0 z-10 flex flex-col justify-end p-5 sm:p-6 text-left text-white focus:outline-none"
                >
                  <AnimatePresence>
                    {open && (
                      <motion.div
                        key={panel.k}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: 6 }}
                        transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                        className="mb-4 max-w-md space-y-2"
                      >
                        <span className="block w-10 h-[3px] rounded-full bg-[#F5CB80]" />
                        <p className="font-serif text-3xl sm:text-[42px] font-normal leading-tight">
                          {panel.t}
                        </p>
                        <p className="text-xs sm:text-sm text-white/85 leading-relaxed">
                          {panel.d}
                        </p>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  <div className="flex items-center justify-between gap-2 w-full">
                    <span className="font-heading text-sm sm:text-base font-semibold">
                      {panel.k}
                    </span>
                    {open ? (
                      <X className="w-4 h-4 text-white/90 shrink-0" />
                    ) : (
                      <Plus className="w-4 h-4 text-white/90 shrink-0" />
                    )}
                  </div>
                </button>
              </div>
            );
          })}
        </div>

        <p className="text-xs text-[#566174]">
          Placeholder photography (licensed), not ApnaSpace properties.
        </p>
      </section>

      {/* Section 7: "How it works" */}
      <section
        ref={howRef}
        id="how"
        className="mx-auto max-w-[1614px] px-5 sm:px-8 lg:px-12 py-16 sm:py-24 space-y-12"
      >
        <div data-how-head className="max-w-xl">
          <h2 className="font-serif text-[40px] sm:text-[56px] font-normal leading-[1.06] tracking-[-0.015em]">
            How it <em className="italic">works</em>
          </h2>
          <p className="mt-2 text-base text-[#566174]">
            Three steps. No account needed to look around.
          </p>
        </div>

        <ol className="grid grid-cols-1 md:grid-cols-3 gap-10">
          {[
            {
              k: 'Search',
              d: 'Choose a city or area, a move-in date and how many people you’d share with.',
              Art: SearchLineArt,
            },
            {
              k: 'Explore the rooms',
              d: 'Compare rent, deposit, free beds and facilities where a property lists them.',
              Art: RoomsLineArt,
            },
            {
              k: 'Preview your enquiry',
              d: 'Pick a room and add a visit request if you’d like one before confirming your move-in.',
              Art: EnquiryLineArt,
            },
          ].map(({ k, d, Art }, idx) => (
            <li key={k} data-how-step className="space-y-4">
              <div className="min-h-[168px] flex items-end">
                <Art />
              </div>
              <div data-step-copy className="flex items-start gap-4">
                <span className="font-serif text-[72px] leading-[0.85] text-[#2152E0]/85 select-none">
                  {idx + 1}
                </span>
                <div>
                  <h3 className="font-heading text-lg font-semibold text-[#111A2E]">{k}</h3>
                  <p className="mt-1 text-sm text-[#566174] leading-relaxed">{d}</p>
                </div>
              </div>
            </li>
          ))}
        </ol>

        <div data-how-cta>
          <Link
            href="/find-pg"
            className="inline-flex items-center gap-2 min-h-[48px] px-6 rounded-[12px] bg-[#2152E0] hover:bg-[#1942BD] text-white text-[15px] font-semibold transition-colors"
          >
            Start your search <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </section>

      {/* Section 8: "Know what you're paying for" */}
      <section className="mx-auto max-w-[1614px] px-5 sm:px-8 lg:px-12 py-16 sm:py-24">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-16 items-center">
          <div className="space-y-6">
            <h2 className="font-serif text-[40px] sm:text-[56px] font-normal leading-[1.06] tracking-[-0.015em]">
              Know what you’re <em className="italic">paying for</em>
            </h2>
            <p className="text-base text-[#566174]">
              Compare rent, deposits and available beds where room details are listed.
            </p>
            <ol className="space-y-4 pt-2 border-t border-[#111A2E]/12">
              {[
                [
                  '01',
                  'Prices from rooms with free beds',
                  '“From” is the cheapest room that still has a bed available, never a fixed number.',
                ],
                [
                  '02',
                  'Check the deposit',
                  'Where available, compare the deposit with the room’s rent before you enquire.',
                ],
                [
                  '03',
                  'No account needed to look around',
                  'Search, compare and preview an enquiry without signing up.',
                ],
              ].map(([num, title, desc]) => (
                <li key={num} className="flex gap-4 pt-4 border-b border-[#111A2E]/10 pb-4">
                  <span className="font-mono text-xs font-semibold text-[#2152E0] pt-1">{num}</span>
                  <div>
                    <p className="font-heading text-base font-semibold text-[#111A2E]">{title}</p>
                    <p className="text-sm text-[#566174] mt-0.5">{desc}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>

          <div className="receipt-wrap max-w-[440px] w-full mx-auto">
            <div className="receipt" role="group" aria-label="Example costs for Sunrise PG & Hostel">
              <p className="font-serif text-[32px] leading-tight text-[#111A2E]">
                Sunrise PG &amp; Hostel
              </p>
              <p className="text-xs text-[#566174] mt-1">Example from a sample listing</p>

              {/* Single / Double / Triple switch */}
              <div className="mt-5 p-1 rounded-full bg-[#F0EBE3] grid grid-cols-3 gap-1">
                {RECEIPT_PLANS.map((opt, idx) => (
                  <button
                    key={opt.label}
                    type="button"
                    onClick={() => setReceiptIdx(idx)}
                    className={`py-2 rounded-full text-xs font-semibold transition-all ${
                      idx === receiptIdx
                        ? 'bg-[#111A2E] text-white shadow-sm'
                        : 'text-[#111A2E] hover:bg-white/60'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              <div className="mt-6 space-y-2.5 text-sm">
                <p className="text-xs font-medium text-[#566174]">Every month</p>

                <details className="group border-b border-[#111A2E]/10 pb-2" open>
                  <summary className="flex items-center justify-between cursor-pointer list-none">
                    <span>Rent</span>
                    <span className="flex items-center gap-1.5 font-semibold tabular-nums">
                      {fmtInr(plan.rent)}
                      <Plus className="w-3.5 h-3.5 text-[#566174] group-open:rotate-45 transition-transform" />
                    </span>
                  </summary>
                  <p className="text-xs text-[#566174] mt-1">
                    Monthly bed charge for {plan.label.toLowerCase()} sharing.
                  </p>
                </details>

                <details className="group border-b border-[#111A2E]/10 pb-2">
                  <summary className="flex items-center justify-between cursor-pointer list-none">
                    <span>Food</span>
                    <span className="flex items-center gap-1.5 font-semibold text-[#111A2E]">
                      {plan.food}
                      <Plus className="w-3.5 h-3.5 text-[#566174] group-open:rotate-45 transition-transform" />
                    </span>
                  </summary>
                  <p className="text-xs text-[#566174] mt-1">Meals covered as listed by property.</p>
                </details>

                <details className="group border-b border-[#111A2E]/10 pb-2">
                  <summary className="flex items-center justify-between cursor-pointer list-none">
                    <span>Electricity</span>
                    <span className="flex items-center gap-1.5 font-semibold text-[#111A2E]">
                      {plan.electricity}
                      <Plus className="w-3.5 h-3.5 text-[#566174] group-open:rotate-45 transition-transform" />
                    </span>
                  </summary>
                  <p className="text-xs text-[#566174] mt-1">
                    Standard usage included; AC sub-meter billed if applicable.
                  </p>
                </details>

                <details className="group border-b border-[#111A2E]/10 pb-2">
                  <summary className="flex items-center justify-between cursor-pointer list-none">
                    <span>Maintenance</span>
                    <span className="flex items-center gap-1.5 text-xs font-medium text-[#8A4B00]">
                      Ask the property
                      <Plus className="w-3.5 h-3.5 text-[#566174] group-open:rotate-45 transition-transform" />
                    </span>
                  </summary>
                  <p className="text-xs text-[#566174] mt-1">Confirm common-area upkeep fees.</p>
                </details>

                <details className="group border-b border-[#111A2E]/15 pb-2">
                  <summary className="flex items-center justify-between cursor-pointer list-none">
                    <span className="underline decoration-dotted">Other charges</span>
                    <span className="flex items-center gap-1.5 text-xs font-medium text-[#8A4B00]">
                      Ask the property
                      <Plus className="w-3.5 h-3.5 text-[#566174] group-open:rotate-45 transition-transform" />
                    </span>
                  </summary>
                  <p className="text-xs text-[#566174] mt-1">Laundry, parking, or optional add-ons.</p>
                </details>

                <div className="pt-2 flex items-baseline justify-between">
                  <div>
                    <p className="font-heading text-sm font-bold text-[#111A2E]">Monthly estimate</p>
                    <p className="text-[11px] text-[#566174]">Listed charges only</p>
                  </div>
                  <span className="font-heading text-xl font-bold text-[#111A2E] tabular-nums">
                    {fmtInr(plan.rent)}
                  </span>
                </div>

                <p className="text-xs font-medium text-[#566174] pt-2">One time</p>
                <div className="flex items-center justify-between border-b border-[#111A2E]/10 pb-2">
                  <span>Security deposit</span>
                  <b className="font-semibold tabular-nums">{fmtInr(plan.deposit)}</b>
                </div>

                <div className="pt-2 border-t border-dashed border-[#111A2E]/25 flex items-baseline justify-between">
                  <span className="font-heading text-sm font-bold text-[#111A2E]">
                    First-month total
                  </span>
                  <span className="font-serif text-[32px] leading-none text-[#111A2E] tabular-nums">
                    {fmtInr(plan.rent + plan.deposit)}
                  </span>
                </div>

                <Link
                  href="/pg/sunrise-pg-hostel"
                  className="mt-4 w-full h-11 rounded-[12px] border border-[#111A2E]/20 flex items-center justify-center gap-1.5 text-sm font-semibold text-[#111A2E] hover:bg-[#111A2E] hover:text-white transition-colors"
                >
                  See this room <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Section 9: "Questions, answered" */}
      <section className="mx-auto max-w-[1614px] px-5 sm:px-8 lg:px-12 py-16 sm:py-24">
        <div className="grid grid-cols-1 lg:grid-cols-[4fr_8fr] gap-10 lg:gap-16 items-start">
          <div className="space-y-2">
            <h2 className="font-serif text-[40px] sm:text-[52px] font-normal leading-[1.06] tracking-[-0.015em]">
              Questions, <em className="italic">answered</em>
            </h2>
            <p className="text-sm text-[#566174] leading-relaxed">
              Rules such as deposits and visits are set by each property, so ask about them in your enquiry.
            </p>
          </div>

          <div className="border-t border-[#111A2E]/14">
            {FAQS.map((item, idx) => {
              const open = faqIdx === idx;
              return (
                <div key={item.q} className="border-b border-[#111A2E]/14 py-5">
                  <button
                    type="button"
                    onClick={() => setFaqIdx(open ? null : idx)}
                    aria-expanded={open}
                    className="w-full flex items-center justify-between gap-4 text-left group"
                  >
                    <span
                      className={`font-heading text-base font-semibold transition-colors ${
                        open ? 'text-[#2152E0]' : 'text-[#111A2E] group-hover:text-[#2152E0]'
                      }`}
                    >
                      {item.q}
                    </span>
                    <span
                      className={`w-8 h-8 rounded-full border grid place-items-center shrink-0 transition-all ${
                        open
                          ? 'border-[#2152E0] text-[#2152E0] rotate-45'
                          : 'border-[#111A2E]/20 text-[#111A2E]'
                      }`}
                    >
                      <Plus className="w-4 h-4" />
                    </span>
                  </button>
                  <AnimatePresence initial={false}>
                    {open && (
                      <motion.p
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                        className="overflow-hidden text-sm text-[#566174] leading-relaxed pr-10 pt-3"
                      >
                        {item.a}
                      </motion.p>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Section 10: Owner panel (peach #F3E3CA) */}
      <section ref={ownerRef} className="mx-auto max-w-[1614px] px-5 sm:px-8 lg:px-12 pb-20 sm:pb-24">
        <div className="bg-[#F3E3CA] rounded-[32px] grid grid-cols-1 lg:grid-cols-2 items-end gap-8 px-7 sm:px-14 pt-12 sm:pt-14 pb-0 overflow-hidden relative">
          <div className="space-y-4 self-center pb-12 sm:pb-14 z-10">
            <p data-owner-copy className="font-heading text-sm font-semibold text-[#8A4B00]">
              For property owners
            </p>
            <h2
              data-owner-copy
              className="font-serif text-[42px] sm:text-[58px] font-normal leading-[1.04] tracking-[-0.015em] text-[#111A2E]"
            >
              Own a PG <em className="italic">or hostel?</em>
            </h2>
            <p data-owner-copy className="text-base text-[#434E61] max-w-md">
              Keep track of your beds, residents and rent in one place.
            </p>
            <div data-owner-copy className="pt-2">
              <Link
                href="/register"
                className="inline-flex items-center gap-2 min-h-[48px] px-6 rounded-[12px] bg-[#2152E0] hover:bg-[#1942BD] text-white text-[15px] font-semibold transition-colors"
              >
                List Your PG <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>

          <div className="relative flex justify-center lg:justify-end pt-4">
            <OwnerBuildingLineArt />

            <div
              data-owner-card="beds"
              className="hidden sm:grid absolute left-2 lg:left-4 bottom-12 bg-white rounded-[16px] p-4 shadow-[0_12px_32px_rgba(17,26,46,0.12)] gap-2 w-[184px] text-xs"
            >
              <b className="font-heading text-sm font-semibold text-[#111A2E]">Beds</b>
              {[
                { room: 'Room 101', filled: 2 },
                { room: 'Room 102', filled: 1 },
                { room: 'Room 103', filled: 3 },
              ].map((r) => (
                <div key={r.room} className="flex items-center justify-between gap-2 text-[#566174]">
                  <span>{r.room}</span>
                  <span className="flex items-center gap-1">
                    {[0, 1, 2].map((b) => (
                      <BedDouble
                        key={b}
                        className={`w-3.5 h-3.5 ${b < r.filled ? 'text-[#2152E0]' : 'text-[#CBD5E1]'}`}
                      />
                    ))}
                  </span>
                </div>
              ))}
              <small className="text-[11px] text-[#566174]">Sample view</small>
            </div>

            <div
              data-owner-card="rent"
              className="hidden sm:grid absolute right-1 lg:right-0 bottom-5 bg-white rounded-[16px] px-4 py-3 shadow-[0_12px_32px_rgba(17,26,46,0.12)] gap-1.5 w-[156px] text-xs"
            >
              <b className="font-heading text-sm font-semibold text-[#111A2E]">Rent</b>
              <div className="flex items-center justify-between text-[#566174]">
                <span>Room 101</span>
                <span className="inline-flex items-center gap-1 text-[#087A55] font-semibold">
                  <Check className="w-3 h-3" /> Paid
                </span>
              </div>
              <div className="flex items-center justify-between text-[#566174]">
                <span>Room 102</span>
                <span className="inline-flex items-center gap-1 text-[#8A4B00] font-semibold">
                  <Clock className="w-3 h-3" /> Due
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
