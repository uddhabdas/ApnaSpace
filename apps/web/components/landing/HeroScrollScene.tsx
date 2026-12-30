'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { AnimatePresence, motion } from 'framer-motion';
import {
  MapPin,
  Calendar,
  Users,
  Search,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ArrowRight,
} from 'lucide-react';
import { CITIES, HERO_IMAGE, MOSAIC_TILES } from '@/lib/landing-data';

gsap.registerPlugin(ScrollTrigger);

interface HeroScrollSceneProps {
  onHeaderState: (state: { scrolled: boolean; showCompactSearch: boolean }) => void;
}

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const invLerp = (v: number, a: number, b: number) => clamp01((v - a) / (b - a));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const easeInOutQuad = (t: number) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3);
const easeInOutCubic = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const wrapDist = (diff: number, n: number) => ((((diff + n / 2) % n) + n) % n) - n / 2;

export function HeroScrollScene({ onHeaderState }: HeroScrollSceneProps) {
  const router = useRouter();
  const [location, setLocation] = useState('');
  const [moveIn, setMoveIn] = useState('');
  const [sharing, setSharing] = useState('Any');
  const [activeCity, setActiveCity] = useState(0);
  const [isDesktopAnimated, setIsDesktopAnimated] = useState(true);

  const sceneRef = useRef<HTMLElement>(null);
  const heroOverlayRef = useRef<HTMLDivElement>(null);
  const heroContentRef = useRef<HTMLDivElement>(null);
  const scrollCueRef = useRef<HTMLDivElement>(null);
  const midHeadlineRef = useRef<HTMLDivElement>(null);
  const galHeadlineRef = useRef<HTMLHeadingElement>(null);
  const galFooterRef = useRef<HTMLDivElement>(null);
  const locationInputRef = useRef<HTMLInputElement>(null);

  const tileRefs = useRef<(HTMLDivElement | null)[]>([]);
  const tileRoomImgRefs = useRef<(HTMLImageElement | null)[]>([]);
  const tileCityImgRefs = useRef<(HTMLImageElement | null)[]>([]);

  const progressRef = useRef(0);
  const arcOffsetRef = useRef(0);
  const arcTweenRef = useRef<gsap.core.Tween | null>(null);
  const dragRef = useRef<{ x0: number; startOffset: number; id: number; moved: boolean } | null>(
    null,
  );
  const justDraggedRef = useRef(false);
  const headerStateRef = useRef({ scrolled: false, showCompactSearch: false });

  // Pure deterministic scene renderer — ZERO jumps between stages
  const renderScene = useCallback(() => {
    const p = progressRef.current;
    const W = window.innerWidth;
    const H = window.innerHeight;
    const arcOffset = arcOffsetRef.current;

    const nextScrolled = p > 0.08;
    const nextCompact = p > 0.16;
    if (
      nextScrolled !== headerStateRef.current.scrolled ||
      nextCompact !== headerStateRef.current.showCompactSearch
    ) {
      headerStateRef.current = { scrolled: nextScrolled, showCompactSearch: nextCompact };
      onHeaderState(headerStateRef.current);
    }

    // Stage 1: Hero fades out while hero image shrinks inward
    const heroFade = easeInOutQuad(invLerp(p, 0.0, 0.18));
    const heroShrink = easeInOutCubic(invLerp(p, 0.02, 0.28));

    // Stage 3: Grid spreads apart & tilts slightly; center headline appears
    const spreadT = easeInOutCubic(invLerp(p, 0.40, 0.58));
    const midIn = easeInOutQuad(invLerp(p, 0.45, 0.56));
    const midOut = easeInOutQuad(invLerp(p, 0.60, 0.70));
    const midOpacity = midIn * (1 - midOut);

    // Stage 4: Tiles cross-fade and glide into curved 8-city arc (ends fully visible at p=0.92!)
    const cityMorph = easeInOutCubic(invLerp(p, 0.62, 0.90));
    const crossFade = easeInOutQuad(invLerp(p, 0.66, 0.84));
    const galHeadIn = easeInOutQuad(invLerp(p, 0.70, 0.86));
    const galFooterIn = easeInOutQuad(invLerp(p, 0.76, 0.92));

    // Hero foreground UI
    if (heroContentRef.current) {
      heroContentRef.current.style.opacity = String(1 - heroFade);
      heroContentRef.current.style.transform = `translate3d(0, ${-heroFade * 40}px, 0)`;
      heroContentRef.current.style.pointerEvents = heroFade > 0.55 ? 'none' : 'auto';
    }
    if (scrollCueRef.current) {
      scrollCueRef.current.style.opacity = String(1 - clamp01(p / 0.08));
    }

    // 4x3 Bento Mosaic Grid Geometry (~48px margin at 1710px viewport)
    const cols = 4;
    const rows = 3;
    const padX = Math.max(24, Math.min(56, W * 0.03));
    const navH = 80;
    const gap = Math.max(14, Math.min(22, W * 0.014));
    const availW = W - padX * 2 - gap * (cols - 1);
    const tileW = availW / cols;
    const tileH = Math.min(tileW * 0.66, (H - navH - 44 - gap * 2) / rows);
    const gridTotalW = cols * tileW + (cols - 1) * gap;
    const gridTotalH = rows * tileH + (rows - 1) * gap;
    const gridLeft = (W - gridTotalW) / 2;
    const gridTop = navH + (H - navH - gridTotalH) / 2;

    // Curved 8-City Carousel Geometry — sized against BOTH W and H so cards + heading + arrows ALWAYS stay inside viewport!
    const cityCount = CITIES.length;
    const topReserve = navH + 86;
    const bottomReserve = 178;
    const maxCardH = Math.max(210, H - topReserve - bottomReserve);
    const cityW = Math.min(290, Math.max(185, W * 0.185), maxCardH / 1.3);
    const cityH = cityW * 1.3;
    const arcCenterY = topReserve + maxCardH * 0.46;

    for (let i = 0; i < MOSAIC_TILES.length; i++) {
      const tile = MOSAIC_TILES[i];
      const el = tileRefs.current[i];
      if (!el) continue;

      const gx = gridLeft + tile.col * (tileW + gap) + tileW / 2;
      const gy = gridTop + tile.row * (tileH + gap) + tileH / 2;

      const dxNorm = (tile.col - 1.5) / 1.5;
      const dyNorm = (tile.row - 1) / 1;
      const spreadX = dxNorm * W * 0.05 * spreadT;
      const spreadY = dyNorm * H * 0.08 * spreadT;
      const spreadRot = tile.tilt * spreadT * (1 - cityMorph);

      let x = gx + spreadX;
      let y = gy + spreadY;
      let w = tileW;
      let h = tileH;
      let rot = spreadRot;
      let tiltY = 0;
      let radius = 16;
      let op = 1;
      let zIndex = tile.isHero ? 5 : 2;
      let roomOp = 1;
      let cityOp = 0;

      if (tile.isHero) {
        x = lerp(W / 2, gx + spreadX, heroShrink);
        y = lerp(H / 2, gy + spreadY, heroShrink);
        w = lerp(W, tileW, heroShrink);
        h = lerp(H, tileH, heroShrink);
        radius = lerp(0, 16, heroShrink);
        if (heroOverlayRef.current) {
          heroOverlayRef.current.style.opacity = String(1 - easeInOutQuad(invLerp(p, 0.0, 0.2)));
        }
      } else {
        const flyDistX = dxNorm * W * 0.4 + (tile.col < 2 ? -160 : 160);
        const flyDistY = dyNorm * H * 0.44 + (tile.row === 0 ? -110 : tile.row === 2 ? 110 : 0);
        const stagger = 0.02 * (Math.abs(tile.col - 1.5) + Math.abs(tile.row - 1));
        const flyT = easeOutCubic(invLerp(p, 0.08 + stagger, 0.38 + stagger * 0.5));
        x = lerp(gx + flyDistX, gx + spreadX, flyT);
        y = lerp(gy + flyDistY, gy + spreadY, flyT);
        rot = lerp(tile.tilt * 1.7, spreadRot, flyT);
        op = invLerp(p, 0.06 + stagger, 0.22 + stagger);

        if (tile.cityIndex === undefined) {
          const exitT = easeInOutQuad(invLerp(p, 0.60, 0.80));
          x += dxNorm * 140 * exitT;
          y += dyNorm * 110 * exitT;
          op *= 1 - exitT;
        }
      }

      if (tile.cityIndex !== undefined) {
        const r = wrapDist(tile.cityIndex - arcOffset, cityCount);
        const absR = Math.abs(r);
        const cx = W / 2 + r * cityW * 1.09;
        // Centre card is upright and highest; side cards tilt and sit lower
        const cy = arcCenterY + r * r * cityW * 0.075;
        const cRot = r * 4;
        const cTiltY = -r * 12;
        const cScale = Math.max(0.7, 1 - absR * 0.085);
        // Inner 5 cards end at solid opacity 1; outer cards softly fade at edges
        const cOp = absR <= 2.1 ? 1 : Math.max(0, 1 - invLerp(absR, 2.1, 3.0));

        x = lerp(x, cx, cityMorph);
        y = lerp(y, cy, cityMorph);
        w = lerp(w, cityW * cScale, cityMorph);
        h = lerp(h, cityH * cScale, cityMorph);
        rot = lerp(rot, cRot, cityMorph);
        tiltY = cTiltY * cityMorph;
        radius = lerp(radius, 20, cityMorph);
        op = lerp(op, cOp, cityMorph);
        zIndex = cityMorph > 0.25 ? 20 - Math.round(absR * 2) : zIndex;
        roomOp = 1 - crossFade;
        cityOp = crossFade;
      }

      el.style.width = `${w}px`;
      el.style.height = `${h}px`;
      el.style.left = `${x - w / 2}px`;
      el.style.top = `${y - h / 2}px`;
      el.style.borderRadius = `${radius}px`;
      el.style.opacity = String(op);
      el.style.zIndex = String(zIndex);
      el.style.transform = `perspective(1200px) rotateY(${tiltY}deg) rotate(${rot}deg)`;
      el.style.boxShadow =
        p > 0.05
          ? `0 ${lerp(12, 22, cityMorph)}px ${lerp(30, 52, cityMorph)}px rgba(17, 26, 46, ${lerp(0.12, 0.2, cityMorph)})`
          : 'none';
      el.style.pointerEvents =
        tile.cityIndex !== undefined && p > 0.8 && op > 0.35 ? 'auto' : 'none';

      const roomEl = tileRoomImgRefs.current[i];
      const cityEl = tileCityImgRefs.current[i];
      if (roomEl) roomEl.style.opacity = String(roomOp);
      if (cityEl) cityEl.style.opacity = String(cityOp);
    }

    if (midHeadlineRef.current) {
      midHeadlineRef.current.style.opacity = String(midOpacity);
      midHeadlineRef.current.style.transform = `translate3d(0, ${lerp(18, 0, midIn) - midOut * 18}px, 0) scale(${lerp(0.96, 1, midIn)})`;
    }

    if (galHeadlineRef.current) {
      galHeadlineRef.current.style.opacity = String(galHeadIn);
      galHeadlineRef.current.style.transform = `translate3d(0, ${lerp(16, 0, galHeadIn)}px, 0)`;
    }

    if (galFooterRef.current) {
      galFooterRef.current.style.opacity = String(galFooterIn);
      galFooterRef.current.style.transform = `translate3d(0, ${lerp(14, 0, galFooterIn)}px, 0)`;
      galFooterRef.current.style.pointerEvents = galFooterIn > 0.5 ? 'auto' : 'none';
    }
  }, [onHeaderState]);

  const stepArc = useCallback(
    (delta: number) => {
      const target = Math.round(arcOffsetRef.current) + delta;
      const wrapped = ((target % CITIES.length) + CITIES.length) % CITIES.length;
      setActiveCity(wrapped);
      arcTweenRef.current?.kill();
      arcTweenRef.current = gsap.to(arcOffsetRef, {
        current: target,
        duration: 0.65,
        ease: 'power3.out',
        onUpdate: renderScene,
      });
    },
    [renderScene],
  );

  // Lenis + GSAP ScrollTrigger inside gsap.context() with ctx.revert() cleanup
  useEffect(() => {
    const mm = gsap.matchMedia();

    mm.add('(min-width: 900px) and (prefers-reduced-motion: no-preference)', () => {
      setIsDesktopAnimated(true);

      const lenis = new Lenis({
        lerp: 0.085,
        smoothWheel: true,
      });
      lenis.on('scroll', ScrollTrigger.update);
      const onTick = (time: number) => {
        lenis.raf(time * 1000);
      };
      gsap.ticker.add(onTick);
      gsap.ticker.lagSmoothing(0);

      const ctx = gsap.context(() => {
        const proxy = { p: 0 };
        ScrollTrigger.create({
          trigger: sceneRef.current,
          start: 'top top',
          end: '+=340%',
          pin: true,
          pinSpacing: true,
          scrub: 0.55,
          anticipatePin: 1,
          invalidateOnRefresh: true,
          onUpdate: (self) => {
            progressRef.current = self.progress;
            renderScene();
          },
          animation: gsap.to(proxy, { p: 1, ease: 'none' }),
        });
      }, sceneRef);

      renderScene();

      // Refresh ScrollTrigger after fonts and images finish loading so positions stay exact
      const refreshAll = () => {
        ScrollTrigger.refresh();
        renderScene();
      };
      window.addEventListener('resize', refreshAll);
      window.addEventListener('load', refreshAll);
      if (typeof document !== 'undefined' && document.fonts?.ready) {
        document.fonts.ready.then(refreshAll).catch(() => {});
      }

      return () => {
        window.removeEventListener('resize', refreshAll);
        window.removeEventListener('load', refreshAll);
        arcTweenRef.current?.kill();
        ctx.revert();
        gsap.ticker.remove(onTick);
        lenis.destroy();
      };
    });

    mm.add('(max-width: 899px), (prefers-reduced-motion: reduce)', () => {
      setIsDesktopAnimated(false);
      const onScroll = () => {
        const y = window.scrollY;
        const next = { scrolled: y > 32, showCompactSearch: y > 260 };
        if (
          next.scrolled !== headerStateRef.current.scrolled ||
          next.showCompactSearch !== headerStateRef.current.showCompactSearch
        ) {
          headerStateRef.current = next;
          onHeaderState(next);
        }
      };
      onScroll();
      window.addEventListener('scroll', onScroll, { passive: true });
      return () => window.removeEventListener('scroll', onScroll);
    });

    return () => mm.revert();
  }, [renderScene, onHeaderState]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (location.trim()) params.set('city', location.trim());
    if (sharing !== 'Any') params.set('roomType', sharing);
    if (moveIn) params.set('moveIn', moveIn);
    router.push(`/find-pg?${params.toString()}`);
  };

  const handleTileClick = (cityIndex: number) => {
    if (justDraggedRef.current) {
      justDraggedRef.current = false;
      return;
    }
    const d = wrapDist(cityIndex - arcOffsetRef.current, CITIES.length);
    if (Math.abs(d) > 0.3) {
      stepArc(Math.round(d));
    } else {
      router.push(`/find-pg?city=${encodeURIComponent(CITIES[cityIndex].name)}`);
    }
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLElement>) => {
    if (!isDesktopAnimated || e.button !== 0 || progressRef.current < 0.8) return;
    if ((e.target as HTMLElement | null)?.closest('button, input, select, a')) return;
    justDraggedRef.current = false;
    arcTweenRef.current?.kill();
    dragRef.current = {
      x0: e.clientX,
      startOffset: arcOffsetRef.current,
      id: e.pointerId,
      moved: false,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLElement>) => {
    const d = dragRef.current;
    if (!d || d.id !== e.pointerId) return;
    const dx = e.clientX - d.x0;
    if (!d.moved && Math.abs(dx) > 6) {
      d.moved = true;
      e.currentTarget.setPointerCapture(e.pointerId);
    }
    if (!d.moved) return;
    arcOffsetRef.current = d.startOffset - dx / 280;
    renderScene();
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLElement>) => {
    const d = dragRef.current;
    if (!d || d.id !== e.pointerId) return;
    dragRef.current = null;
    if (d.moved) {
      justDraggedRef.current = true;
      const snapped = Math.round(arcOffsetRef.current);
      setActiveCity(((snapped % CITIES.length) + CITIES.length) % CITIES.length);
      arcTweenRef.current = gsap.to(arcOffsetRef, {
        current: snapped,
        duration: 0.5,
        ease: 'power3.out',
        onUpdate: renderScene,
      });
    }
  };

  const activeCityData = CITIES[activeCity];

  if (!isDesktopAnimated) {
    return (
      <div className="bg-[#FAF8F4]">
        <section className="relative min-h-[100svh] bg-[#111A2E] flex flex-col justify-end pb-14 pt-28 px-5 sm:px-8 overflow-hidden">
          <img
            src={HERO_IMAGE}
            alt="Bright PG room with panelled wall and large window"
            className="absolute inset-0 w-full h-full object-cover"
          />
          <div
            className="absolute inset-0"
            style={{
              background:
                'linear-gradient(180deg, rgba(17,26,46,0.72) 0%, rgba(17,26,46,0.38) 38%, rgba(17,26,46,0.86) 100%)',
            }}
          />
          <div className="relative z-10 max-w-xl space-y-5">
            <h1 className="font-serif text-white text-[48px] sm:text-[64px] font-normal leading-[0.98] tracking-[-0.02em]">
              <span className="block">Home away</span>
              <span className="block">from home,</span>
              <em className="italic block">without the hassle.</em>
            </h1>
            <p className="text-base text-white/90 leading-relaxed">
              Find a PG near your college or workplace, with the space and facilities you need.
            </p>
            <form
              onSubmit={handleSearch}
              className="bg-white/92 backdrop-blur-md rounded-[20px] p-2.5 shadow-[0_24px_64px_rgba(17,26,46,0.28)] space-y-2"
            >
              <div className="flex items-center gap-3 h-12 px-3 rounded-[12px] bg-[#FAF8F4]">
                <MapPin className="w-4 h-4 text-[#566174] shrink-0" />
                <input
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="Where are you moving?"
                  className="w-full bg-transparent text-sm text-[#111A2E] placeholder:text-[#566174] focus:outline-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div className="flex items-center gap-2 h-12 px-3 rounded-[12px] bg-[#FAF8F4]">
                  <Calendar className="w-4 h-4 text-[#566174] shrink-0" />
                  <input
                    type="date"
                    value={moveIn}
                    onChange={(e) => setMoveIn(e.target.value)}
                    className="w-full bg-transparent text-xs text-[#111A2E] focus:outline-none"
                  />
                </div>
                <div className="flex items-center gap-2 h-12 px-3 rounded-[12px] bg-[#FAF8F4]">
                  <Users className="w-4 h-4 text-[#566174] shrink-0" />
                  <select
                    value={sharing}
                    onChange={(e) => setSharing(e.target.value)}
                    className="w-full bg-transparent text-xs font-medium text-[#111A2E] focus:outline-none"
                  >
                    <option value="Any">Any sharing</option>
                    <option value="Single">Single</option>
                    <option value="Double">Double</option>
                    <option value="Triple">Triple</option>
                  </select>
                </div>
              </div>
              <button
                type="submit"
                className="w-full h-12 rounded-[12px] bg-[#2152E0] hover:bg-[#1942BD] text-white text-sm font-semibold inline-flex items-center justify-center gap-2"
              >
                <Search className="w-4 h-4" />
                Search PGs
              </button>
            </form>
          </div>
        </section>

        <section id="cities" className="py-16 px-5 sm:px-8 space-y-6">
          <h2 className="font-serif text-[40px] sm:text-[52px] font-normal leading-[1.06] text-center text-[#111A2E]">
            Where are you <em className="italic">headed?</em>
          </h2>
          <div className="flex gap-4 overflow-x-auto pb-3 snap-x snap-mandatory scroll-smooth">
            {CITIES.map((city) => (
              <Link
                key={city.id}
                href={`/find-pg?city=${encodeURIComponent(city.name)}`}
                className="snap-center shrink-0 w-[250px] aspect-[3/4] rounded-[20px] overflow-hidden relative bg-[#F0EBE3] shadow-[0_12px_32px_rgba(17,26,46,0.14)]"
              >
                <img src={city.img} alt={city.alt} className="w-full h-full object-cover" />
                <div className="absolute inset-0 bg-gradient-to-t from-[#111A2E]/90 via-[#111A2E]/20 to-transparent" />
                <div className="absolute bottom-4 left-4 right-4 text-white">
                  <p className="font-heading text-lg font-semibold">{city.name}</p>
                  <p className="text-xs text-white/80 mt-0.5">{city.areas.join(' · ')}</p>
                  <span className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-[#93C5FD]">
                    Explore PGs <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
          <div className="text-center">
            <Link href="/cities" className="inline-flex items-center gap-1 text-sm font-semibold text-[#2152E0]">
              View all cities <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </section>
      </div>
    );
  }

  return (
    <section
      ref={sceneRef}
      aria-label="Introduction and city explorer"
      tabIndex={0}
      onKeyDown={(e) => {
        if (progressRef.current < 0.8) return;
        if (e.key === 'ArrowRight') {
          e.preventDefault();
          stepArc(1);
        } else if (e.key === 'ArrowLeft') {
          e.preventDefault();
          stepArc(-1);
        }
      }}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={() => {
        dragRef.current = null;
      }}
      className="relative h-[100svh] w-full overflow-hidden bg-[#FAF8F4] focus:outline-none"
    >
      {/* 12 Continuous Animated Tiles */}
      {MOSAIC_TILES.map((tile, i) => {
        const city = tile.cityIndex !== undefined ? CITIES[tile.cityIndex] : null;
        return (
          <div
            key={tile.id}
            ref={(el) => {
              tileRefs.current[i] = el;
            }}
            onClick={city ? () => handleTileClick(tile.cityIndex!) : undefined}
            role={city ? 'button' : undefined}
            tabIndex={city ? 0 : undefined}
            aria-label={city ? `Explore PGs in ${city.name}` : undefined}
            style={
              tile.isHero
                ? { left: 0, top: 0, width: '100vw', height: '100svh', zIndex: 5 }
                : { left: 0, top: 0, opacity: 0, pointerEvents: 'none' }
            }
            className={`absolute overflow-hidden bg-[#F0EBE3] will-change-transform ${
              city ? 'cursor-pointer select-none' : 'pointer-events-none'
            }`}
          >
            <img
              ref={(el) => {
                tileRoomImgRefs.current[i] = el;
              }}
              src={tile.src}
              alt={tile.alt}
              draggable={false}
              className="absolute inset-0 w-full h-full object-cover"
            />

            {tile.isHero && (
              <div
                ref={heroOverlayRef}
                className="absolute inset-0 pointer-events-none"
                style={{
                  background:
                    'linear-gradient(180deg, rgba(17,26,46,0.72) 0%, rgba(17,26,46,0.18) 28%, rgba(17,26,46,0.52) 100%), linear-gradient(90deg, rgba(17,26,46,0.88) 0%, rgba(17,26,46,0.62) 40%, rgba(17,26,46,0.14) 72%, rgba(17,26,46,0) 100%)',
                }}
              />
            )}

            {/* Eager-loaded city landmark photo so it is decoded before Stage 4 cross-fade */}
            {city && (
              <img
                ref={(el) => {
                  tileCityImgRefs.current[i] = el;
                }}
                src={city.img}
                alt={city.alt}
                draggable={false}
                decoding="sync"
                style={{ opacity: 0 }}
                className="absolute inset-0 w-full h-full object-cover"
              />
            )}
          </div>
        );
      })}

      {/* Stage 3 Center Headline */}
      <div
        ref={midHeadlineRef}
        style={{ opacity: 0 }}
        className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center text-center px-6"
      >
        <h2 className="font-serif text-[#111A2E] text-[56px] xl:text-[84px] font-normal leading-[0.98] tracking-[-0.02em] bg-[#FAF8F4]/90 backdrop-blur-sm px-10 py-6 rounded-[28px] shadow-[0_16px_48px_rgba(17,26,46,0.08)]">
          <span className="block">A space for every</span>
          <em className="italic block">version of you.</em>
        </h2>
      </div>

      {/* Stage 4 Heading */}
      <h2
        ref={galHeadlineRef}
        style={{ opacity: 0 }}
        className="pointer-events-none absolute inset-x-0 top-[92px] z-30 text-center px-6 font-serif text-[#111A2E] text-[44px] xl:text-[56px] font-normal leading-[1.06] tracking-[-0.015em]"
      >
        Where are you <em className="italic">headed?</em>
      </h2>

      {/* Stage 4 City Details & Controls */}
      <div
        ref={galFooterRef}
        style={{ opacity: 0, pointerEvents: 'none' }}
        className="absolute bottom-[22px] inset-x-0 z-30 flex flex-col items-center text-center px-6 gap-1.5"
      >
        <AnimatePresence mode="wait">
          <motion.div
            key={activeCityData.id}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            className="flex flex-col items-center gap-0.5"
          >
            <p className="font-heading text-[24px] xl:text-[26px] font-semibold text-[#111A2E] leading-tight">
              {activeCityData.name}
            </p>
            <p className="text-xs xl:text-sm text-[#566174]">{activeCityData.areas.join(' · ')}</p>
            <Link
              href={`/find-pg?city=${encodeURIComponent(activeCityData.name)}`}
              className="mt-0.5 inline-flex items-center gap-1 text-sm font-semibold text-[#2152E0] hover:underline underline-offset-4"
            >
              Explore PGs <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </motion.div>
        </AnimatePresence>

        <div className="mt-1.5 flex items-center gap-4">
          <button
            type="button"
            onClick={() => stepArc(-1)}
            aria-label="Previous city"
            className="w-10 h-10 rounded-full bg-white border border-[#111A2E]/25 text-[#111A2E] grid place-items-center hover:bg-[#F0EBE3] transition-colors shadow-[0_4px_12px_rgba(17,26,46,0.06)]"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="text-sm font-medium text-[#566174] tabular-nums min-w-[40px]">
            {activeCity + 1} / {CITIES.length}
          </span>
          <button
            type="button"
            onClick={() => stepArc(1)}
            aria-label="Next city"
            className="w-10 h-10 rounded-full bg-white border border-[#111A2E]/25 text-[#111A2E] grid place-items-center hover:bg-[#F0EBE3] transition-colors shadow-[0_4px_12px_rgba(17,26,46,0.06)]"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        <Link
          href="/cities"
          className="inline-flex items-center gap-1 text-xs font-semibold text-[#2152E0] hover:underline underline-offset-4"
        >
          View all cities <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      {/* Stage 0 Hero Copy + Frosted Search Bar */}
      <div
        ref={heroContentRef}
        className="relative z-20 mx-auto w-full max-w-[1614px] h-full px-5 sm:px-8 lg:px-12 flex flex-col justify-center pt-14 pb-16"
      >
        <div className="max-w-2xl">
          <h1 className="font-serif text-white text-[64px] xl:text-[92px] font-normal leading-[0.98] tracking-[-0.02em]">
            <span className="block">Home away</span>
            <span className="block">from home,</span>
            <em className="italic block">without the hassle.</em>
          </h1>
          <p className="mt-5 text-[17px] text-white/90 max-w-sm leading-[1.55]">
            Find a PG near your college or workplace, with the space and facilities you need.
          </p>
        </div>

        <form
          onSubmit={handleSearch}
          className="mt-8 bg-white/88 backdrop-blur-xl border border-white/60 rounded-[20px] p-2 shadow-[0_24px_64px_rgba(17,26,46,0.28)] grid grid-cols-[1.35fr_1fr_0.95fr_auto] gap-1 items-center max-w-[820px]"
        >
          <div className="flex items-center gap-3 h-14 px-4 rounded-[12px] hover:bg-white/80 transition-colors">
            <MapPin className="w-4 h-4 text-[#566174] shrink-0" />
            <div className="min-w-0 flex-1">
              <label className="block text-[10px] font-semibold uppercase tracking-[0.06em] text-[#566174]">
                Location
              </label>
              <input
                ref={locationInputRef}
                type="text"
                list="landing-cities"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="Where are you moving?"
                className="w-full bg-transparent text-sm font-medium text-[#111A2E] placeholder:text-[#566174] focus:outline-none"
              />
              <datalist id="landing-cities">
                {CITIES.map((c) => (
                  <option key={c.id} value={c.name} />
                ))}
              </datalist>
            </div>
          </div>

          <div className="flex items-center gap-3 h-14 px-4 rounded-[12px] hover:bg-white/80 transition-colors border-l border-[#111A2E]/10">
            <Calendar className="w-4 h-4 text-[#566174] shrink-0" />
            <div className="min-w-0 flex-1">
              <label className="block text-[10px] font-semibold uppercase tracking-[0.06em] text-[#566174]">
                Move-in
              </label>
              <input
                type="date"
                value={moveIn}
                onChange={(e) => setMoveIn(e.target.value)}
                className="w-full bg-transparent text-sm font-medium text-[#111A2E] focus:outline-none"
              />
            </div>
          </div>

          <div className="flex items-center gap-3 h-14 px-4 rounded-[12px] hover:bg-white/80 transition-colors border-l border-[#111A2E]/10">
            <Users className="w-4 h-4 text-[#566174] shrink-0" />
            <div className="min-w-0 flex-1">
              <label className="block text-[10px] font-semibold uppercase tracking-[0.06em] text-[#566174]">
                Sharing
              </label>
              <select
                value={sharing}
                onChange={(e) => setSharing(e.target.value)}
                className="w-full bg-transparent text-sm font-medium text-[#111A2E] focus:outline-none cursor-pointer"
              >
                <option value="Any">Any sharing</option>
                <option value="Single">Single</option>
                <option value="Double">Double</option>
                <option value="Triple">Triple</option>
              </select>
            </div>
          </div>

          <button
            type="submit"
            className="h-14 px-6 rounded-[12px] bg-[#2152E0] hover:bg-[#1942BD] text-white text-[15px] font-semibold inline-flex items-center justify-center gap-2 transition-colors active:scale-[0.98] whitespace-nowrap"
          >
            <Search className="w-4 h-4" />
            <span>Search PGs</span>
          </button>
        </form>
      </div>

      {/* Scroll cue */}
      <div
        ref={scrollCueRef}
        className="pointer-events-none absolute bottom-5 inset-x-0 z-20 flex flex-col items-center gap-0.5 text-[11px] font-medium text-white/85"
      >
        <span>Scroll to explore</span>
        <ChevronDown className="w-3.5 h-3.5 animate-bounce" />
      </div>
    </section>
  );
}
