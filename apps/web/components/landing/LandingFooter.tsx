import Link from 'next/link';
import { Logo } from '@/components/ui/Logo';

export function LandingFooter() {
  return (
    <footer className="relative z-10 bg-[#111A2E] text-white overflow-hidden">
      <div className="mx-auto max-w-[1614px] px-5 sm:px-8 lg:px-12 pt-14 pb-10 grid grid-cols-2 md:grid-cols-6 gap-8 text-xs">
        <div className="col-span-2 space-y-3">
          <Logo theme="dark" height={28} />
          <p className="text-white/70 max-w-xs leading-relaxed">
            Find PGs, hostels and co-living spaces that fit your life.
          </p>
        </div>

        <div className="space-y-2.5">
          <p className="font-semibold text-white">Explore</p>
          <div className="flex flex-col gap-2 text-white/70">
            <Link href="/find-pg" className="hover:text-white transition-colors">Find PG</Link>
            <Link href="/cities" className="hover:text-white transition-colors">Explore Cities</Link>
            <a href="#how" className="hover:text-white transition-colors">How It Works</a>
          </div>
        </div>

        <div className="space-y-2.5 col-span-2 md:col-span-1">
          <p className="font-semibold text-white">Cities</p>
          <div className="grid grid-cols-2 md:grid-cols-1 gap-2 text-white/70">
            <Link href="/find-pg?city=Bengaluru" className="hover:text-white transition-colors">PGs in Bengaluru</Link>
            <Link href="/find-pg?city=Pune" className="hover:text-white transition-colors">PGs in Pune</Link>
            <Link href="/find-pg?city=Hyderabad" className="hover:text-white transition-colors">PGs in Hyderabad</Link>
            <Link href="/find-pg?city=Mumbai" className="hover:text-white transition-colors">PGs in Mumbai</Link>
            <Link href="/find-pg?city=Delhi" className="hover:text-white transition-colors">PGs in Delhi</Link>
            <Link href="/find-pg?city=Gurugram" className="hover:text-white transition-colors">PGs in Gurugram</Link>
            <Link href="/find-pg?city=Noida" className="hover:text-white transition-colors">PGs in Noida</Link>
            <Link href="/find-pg?city=Chennai" className="hover:text-white transition-colors">PGs in Chennai</Link>
          </div>
        </div>

        <div className="space-y-2.5">
          <p className="font-semibold text-white">Property owners</p>
          <div className="flex flex-col gap-2 text-white/70">
            <Link href="/register" className="hover:text-white transition-colors">List Your PG</Link>
            <Link href="/pricing" className="hover:text-white transition-colors">Plans</Link>
            <Link href="/owner" className="hover:text-white transition-colors">Owner Portal</Link>
            <Link href="/login" className="hover:text-white transition-colors">Sign In</Link>
          </div>
        </div>

        <div className="space-y-2.5">
          <p className="font-semibold text-white">Help</p>
          <div className="flex flex-col gap-2 text-white/70">
            <Link href="/resident" className="hover:text-white transition-colors">Resident Portal</Link>
            <Link href="/terms" className="hover:text-white transition-colors">Terms</Link>
            <Link href="/privacy" className="hover:text-white transition-colors">Privacy</Link>
          </div>
        </div>
      </div>

      {/* Divider + Copyright */}
      <div className="mx-auto max-w-[1614px] px-5 sm:px-8 lg:px-12 border-t border-white/10 py-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-white/55">
        <span>© 2026 ApnaSpace</span>
        <span>Multi-tenant PG &amp; Co-Living OS</span>
      </div>

      {/* Huge faint "ApnaSpace" wordmark */}
      <div
        aria-hidden="true"
        className="select-none pointer-events-none text-center font-serif leading-[0.82] tracking-[-0.04em] text-white/[0.045] -mb-4 sm:-mb-7 lg:-mb-10"
        style={{ fontSize: 'clamp(76px, 18vw, 280px)' }}
      >
        ApnaSpace
      </div>
    </footer>
  );
}
