'use client';

import React, { useState, useMemo } from 'react';
import dynamic from 'next/dynamic';
import { LeftPanel } from '../src/components/LeftPanel';
import { CinematicGuideBar } from '../src/components/CinematicGuideBar';
import { FormulaGuideModal } from '../src/components/FormulaGuideModal';
import { calculatePanchang } from '../src/utils/panchang';
import { LanguageProvider } from '../src/context/LanguageContext';

// Dynamically import CelestialCanvas with SSR disabled to prevent server-side WebGL errors
const CelestialCanvas = dynamic(
  () => import('../src/components/CelestialCanvas').then((mod) => mod.CelestialCanvas),
  { ssr: false }
);

function HomeInner() {
  const [baseDate] = useState<Date>(() => new Date());
  const [offsetDays, setOffsetDays] = useState<number>(0);

  // Panel is hidden by default — 3D canvas is the hero
  const [isLeftPanelOpen, setIsLeftPanelOpen] = useState<boolean>(false);
  const [isMathGuideOpen, setIsMathGuideOpen] = useState<boolean>(false);

  const simulatedDate = useMemo(() => {
    const timeMs = baseDate.getTime() + offsetDays * 86400000;
    return new Date(timeMs);
  }, [baseDate, offsetDays]);

  const panchang = useMemo(() => {
    return calculatePanchang(simulatedDate);
  }, [simulatedDate]);

  return (
    <main className="relative w-screen h-[100dvh] overflow-hidden bg-[#070b16] text-slate-100 select-none">
      {/* 3D WebGL Canvas — full-screen hero */}
      <CelestialCanvas
        panchang={panchang}
        offsetDays={offsetDays}
      />

      {/* Top controls: Panchang drawer toggle + language switcher */}
      <CinematicGuideBar
        onTogglePanel={() => setIsLeftPanelOpen((prev) => !prev)}
        isPanelOpen={isLeftPanelOpen}
      />

      {/* Data drawer — slides in from the left, hidden by default */}
      {isLeftPanelOpen && (
        <div className="pointer-events-none absolute inset-0 z-20 flex items-start justify-start p-2 sm:p-4 md:p-5 overflow-hidden">
          <LeftPanel
            panchang={panchang}
            baseDate={baseDate}
            isMinimized={false}
            onToggleMinimize={() => setIsLeftPanelOpen(false)}
            offsetDays={offsetDays}
            onOffsetChange={(days) => setOffsetDays(days)}
          />
        </div>
      )}

      {/* Math Guide Modal */}
      <FormulaGuideModal
        isOpen={isMathGuideOpen}
        onClose={() => setIsMathGuideOpen(false)}
      />
    </main>
  );
}

export default function Home() {
  return (
    <LanguageProvider defaultLanguage="hi">
      <HomeInner />
    </LanguageProvider>
  );
}