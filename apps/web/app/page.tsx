'use client';

import { useState, useCallback } from 'react';
import { LandingHeader } from '@/components/landing/LandingHeader';
import { HeroScrollScene } from '@/components/landing/HeroScrollScene';
import { LandingSections } from '@/components/landing/LandingSections';
import { LandingFooter } from '@/components/landing/LandingFooter';

export default function HomePage() {
  const [headerState, setHeaderState] = useState({
    scrolled: false,
    showCompactSearch: false,
  });

  const handleHeaderState = useCallback(
    (next: { scrolled: boolean; showCompactSearch: boolean }) => {
      setHeaderState(next);
    },
    [],
  );

  const handleCompactSearchClick = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-[#FAF8F4] text-[#111A2E] selection:bg-[#2152E0] selection:text-white overflow-x-clip">
      <LandingHeader
        scrolled={headerState.scrolled}
        showCompactSearch={headerState.showCompactSearch}
        onCompactSearchClick={handleCompactSearchClick}
      />
      <main id="main">
        {/* Pinned scroll scene lives strictly in its own container; pinSpacing keeps flow intact */}
        <HeroScrollScene onHeaderState={handleHeaderState} />

        {/* Later sections live strictly in normal page flow AFTER the pinned container */}
        <LandingSections />
      </main>
      <LandingFooter />
    </div>
  );
}
