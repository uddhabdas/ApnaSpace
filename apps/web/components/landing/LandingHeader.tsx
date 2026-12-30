'use client';

import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import { Heart, Search } from 'lucide-react';
import { Logo } from '@/components/ui/Logo';

interface LandingHeaderProps {
  scrolled: boolean;
  showCompactSearch: boolean;
  onCompactSearchClick: () => void;
}

export function LandingHeader({
  scrolled,
  showCompactSearch,
  onCompactSearchClick,
}: LandingHeaderProps) {
  return (
    <header
      className={`fixed top-0 inset-x-0 z-50 transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
        scrolled
          ? 'bg-[#FAF8F4]/95 backdrop-blur-md border-b border-[#111A2E]/10 shadow-[0_6px_24px_rgba(17,26,46,0.06)]'
          : 'bg-transparent border-b border-transparent'
      }`}
    >
      <div className="mx-auto flex max-w-[1614px] items-center justify-between px-5 sm:px-8 lg:px-12 h-16 md:h-20 gap-4">
        {/* Left: Logo chip + animated "Find your stay" pill */}
        <div className="flex items-center gap-4 min-w-0">
          <Link
            href="/"
            className={`inline-flex items-center rounded-[12px] px-3 py-1.5 transition-all duration-300 shrink-0 ${
              scrolled
                ? 'bg-transparent'
                : 'bg-white/92 backdrop-blur-md shadow-[0_6px_20px_rgba(17,26,46,0.16)]'
            }`}
          >
            <Logo height={28} priority />
          </Link>

          <AnimatePresence>
            {showCompactSearch && (
              <motion.button
                key="compact-search-pill"
                type="button"
                onClick={onCompactSearchClick}
                initial={{ opacity: 0, y: -6, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -6, scale: 0.96 }}
                transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                className="hidden md:flex items-center justify-between gap-3 w-[236px] h-11 pl-4 pr-1 bg-white border border-[#111A2E]/12 rounded-full text-left shadow-[0_4px_16px_rgba(17,26,46,0.08)] hover:border-[#2152E0]/40 transition-colors"
                aria-label="Find your stay"
              >
                <span className="text-[14px] font-medium text-[#566174] truncate">
                  Find your stay
                </span>
                <span className="w-9 h-9 rounded-full bg-[#2152E0] text-white grid place-items-center shrink-0">
                  <Search className="w-4 h-4" />
                </span>
              </motion.button>
            )}
          </AnimatePresence>
        </div>

        {/* Right: Links, heart, List Your PG, Sign In */}
        <div className="flex items-center gap-6 shrink-0">
          <nav
            className={`hidden lg:flex items-center gap-7 text-[15px] font-medium transition-colors duration-300 ${
              scrolled ? 'text-[#111A2E]' : 'text-white/95'
            }`}
          >
            <Link href="/find-pg" className="hover:underline underline-offset-[6px]">
              Find PG
            </Link>
            <Link href="/cities" className="hover:underline underline-offset-[6px]">
              Explore Cities
            </Link>
            <a href="#how" className="hover:underline underline-offset-[6px]">
              How It Works
            </a>
          </nav>

          <Link
            href="/find-pg"
            aria-label="Saved PGs"
            className={`hidden sm:inline-flex items-center transition-colors duration-300 hover:opacity-75 ${
              scrolled ? 'text-[#111A2E]' : 'text-white/95'
            }`}
          >
            <Heart className="w-[18px] h-[18px]" />
          </Link>

          <Link
            href="/owner"
            className={`hidden sm:inline-flex items-center text-[15px] font-medium transition-colors duration-300 hover:underline underline-offset-[6px] ${
              scrolled ? 'text-[#111A2E]' : 'text-white/95'
            }`}
          >
            List Your PG
          </Link>

          <Link
            href="/login"
            className="inline-flex items-center justify-center h-10 px-4 rounded-[12px] bg-white text-[#111A2E] text-[14px] font-semibold border border-[#111A2E]/12 shadow-[0_4px_14px_rgba(17,26,46,0.08)] hover:bg-[#F0EBE3] transition-colors"
          >
            Sign In
          </Link>
        </div>
      </div>
    </header>
  );
}
