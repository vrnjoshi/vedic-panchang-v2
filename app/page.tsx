'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { LeftPanel } from '../src/components/LeftPanel';
import { CinematicGuideBar } from '../src/components/CinematicGuideBar';
import { FormulaGuideModal } from '../src/components/FormulaGuideModal';
import { OrbitalControlDock } from '../src/components/OrbitalControlDock';
import { NakshatraSpotlightCard } from '../src/components/NakshatraSpotlightCard';
import { calculatePanchang } from '../src/utils/panchang';
import { cosmicAudio } from '../src/utils/cosmicAudio';
import { LanguageProvider } from '../src/context/LanguageContext';
import { ThemeProvider } from '../src/context/ThemeContext';
import { CameraViewPreset } from '../src/types';

// Dynamically import CelestialCanvas with SSR disabled to prevent server-side WebGL errors
const CelestialCanvas = dynamic(
  () => import('../src/components/CelestialCanvas').then((mod) => mod.CelestialCanvas),
  { ssr: false }
);

function HomeInner() {
  const [baseDate] = useState<Date>(() => new Date());
  const [offsetDays, setOffsetDays] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [playSpeed, setPlaySpeed] = useState<number>(5);
  const [cameraPreset, setCameraPreset] = useState<CameraViewPreset>('free');
  const [selectedNakshatraIndex, setSelectedNakshatraIndex] = useState<number | null>(null);
  const [isAudioEnabled, setIsAudioEnabled] = useState<boolean>(false);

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

  // Smooth orbital time-lapse playback
  useEffect(() => {
    if (!isPlaying) return;
    let lastTime = performance.now();
    let frameId: number;

    const tick = (now: number) => {
      const dtSec = Math.min((now - lastTime) / 1000, 0.1);
      lastTime = now;
      setOffsetDays((prev) => prev + dtSec * playSpeed);
      frameId = requestAnimationFrame(tick);
    };

    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, [isPlaying, playSpeed]);

  // Trigger subtle chime when crossing Tithi or Nakshatra boundaries while audio is enabled
  const prevIndicesRef = useRef<{ tithi: number; nakshatra: number }>({
    tithi: panchang.tithi.index,
    nakshatra: panchang.nakshatra.index,
  });

  useEffect(() => {
    const prev = prevIndicesRef.current;
    if (isAudioEnabled) {
      if (panchang.nakshatra.index !== prev.nakshatra) {
        cosmicAudio.playBoundaryChime('nakshatra');
      } else if (panchang.tithi.index !== prev.tithi) {
        cosmicAudio.playBoundaryChime('tithi');
      }
    }
    prevIndicesRef.current = {
      tithi: panchang.tithi.index,
      nakshatra: panchang.nakshatra.index,
    };
  }, [panchang.tithi.index, panchang.nakshatra.index, isAudioEnabled]);

  useEffect(() => {
    return () => {
      cosmicAudio.stop();
    };
  }, []);

  const handleToggleAudio = () => {
    if (isAudioEnabled) {
      cosmicAudio.stop();
      setIsAudioEnabled(false);
    } else {
      cosmicAudio.start();
      setIsAudioEnabled(true);
    }
  };

  return (
    <main className="relative w-screen h-[100dvh] overflow-hidden bg-[#dce9f8] dark:bg-[#070b16] text-slate-900 dark:text-slate-100 select-none transition-colors duration-500">
      {/* 3D WebGL Canvas — full-screen hero */}
      <CelestialCanvas
        panchang={panchang}
        offsetDays={offsetDays}
        cameraPreset={cameraPreset}
        onCameraPresetChange={setCameraPreset}
        selectedNakshatraIndex={selectedNakshatraIndex}
        onSelectNakshatra={setSelectedNakshatraIndex}
      />

      {/* Top controls: Panchang drawer toggle + Math Guide + Audio + Theme + Language */}
      <CinematicGuideBar
        onTogglePanel={() => setIsLeftPanelOpen((prev) => !prev)}
        isPanelOpen={isLeftPanelOpen}
        onOpenMathGuide={() => setIsMathGuideOpen(true)}
        isAudioEnabled={isAudioEnabled}
        onToggleAudio={handleToggleAudio}
      />

      {/* Data drawer — slides in from the left, hidden by default */}
      {isLeftPanelOpen && (
        <div className="pointer-events-none absolute inset-0 z-20 flex items-start justify-start pt-14 sm:pt-16 px-2 sm:px-4 md:px-5 pb-24 overflow-hidden">
          <LeftPanel
            panchang={panchang}
            baseDate={baseDate}
            isMinimized={false}
            onToggleMinimize={() => setIsLeftPanelOpen(false)}
            offsetDays={offsetDays}
            onOffsetChange={(days) => {
              setIsPlaying(false);
              setOffsetDays(days);
            }}
          />
        </div>
      )}

      {/* Click-a-Nakshatra Spotlight Card */}
      <NakshatraSpotlightCard
        nakshatraIndex={selectedNakshatraIndex}
        activeNakshatraIndex={panchang.nakshatra.index}
        onClose={() => setSelectedNakshatraIndex(null)}
      />

      {/* Bottom Orbital Time-Lapse & Camera Preset Dock */}
      <OrbitalControlDock
        panchang={panchang}
        offsetDays={offsetDays}
        onOffsetChange={(days) => {
          setIsPlaying(false);
          setOffsetDays(days);
        }}
        isPlaying={isPlaying}
        onTogglePlay={() => setIsPlaying((prev) => !prev)}
        playSpeed={playSpeed}
        onSpeedChange={setPlaySpeed}
        cameraPreset={cameraPreset}
        onCameraPresetChange={setCameraPreset}
      />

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
    <ThemeProvider defaultTheme="dark">
      <LanguageProvider defaultLanguage="hi">
        <HomeInner />
      </LanguageProvider>
    </ThemeProvider>
  );
}
