'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { LeftPanel } from '../src/components/LeftPanel';
import { CinematicGuideBar } from '../src/components/CinematicGuideBar';
import { FormulaGuideModal } from '../src/components/FormulaGuideModal';
import { OrbitalControlDock } from '../src/components/OrbitalControlDock';
import { NakshatraSpotlightCard } from '../src/components/NakshatraSpotlightCard';
import { TourWelcomePrompt } from '../src/components/TourWelcomePrompt';
import { TourOverlayCard } from '../src/components/TourOverlayCard';
import { calculatePanchang, findNextLunarPhaseOffset } from '../src/utils/panchang';
import { cosmicAudio } from '../src/utils/cosmicAudio';
import { TOUR_CHAPTERS } from '../src/data/tourChapters';
import { LanguageProvider, useLanguage } from '../src/context/LanguageContext';
import { ThemeProvider } from '../src/context/ThemeContext';
import { CameraViewPreset } from '../src/types';
import type { TourVisualState } from '../src/components/CelestialCanvas';

// Dynamically import CelestialCanvas with SSR disabled to prevent server-side WebGL errors
const CelestialCanvas = dynamic(
  () => import('../src/components/CelestialCanvas').then((mod) => mod.CelestialCanvas),
  { ssr: false }
);

function HomeInner() {
  const { language } = useLanguage();
  const [baseDate] = useState<Date>(() => new Date());
  const [offsetDays, setOffsetDays] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [playSpeed, setPlaySpeed] = useState<number>(4);
  const [cameraPreset, setCameraPreset] = useState<CameraViewPreset>('free');
  const [selectedNakshatraIndex, setSelectedNakshatraIndex] = useState<number | null>(null);
  const [isAudioEnabled, setIsAudioEnabled] = useState<boolean>(false);

  // 60s Golden Vimana Guided Tour state
  const [showWelcomePrompt, setShowWelcomePrompt] = useState<boolean>(true);
  const [tourActive, setTourActive] = useState<boolean>(false);
  const [tourChapterIndex, setTourChapterIndex] = useState<number>(0);
  const [tourProgress, setTourProgress] = useState<number>(0);
  const [tourPaused, setTourPaused] = useState<boolean>(false);
  const [tourVoiceEnabled, setTourVoiceEnabled] = useState<boolean>(false);

  // Panel is hidden by default — 3D canvas is the hero
  const [isLeftPanelOpen, setIsLeftPanelOpen] = useState<boolean>(false);
  const [isMathGuideOpen, setIsMathGuideOpen] = useState<boolean>(false);

  // Anchor Amavasya offset + start angles for Chapter 3 (Tithi) & Chapter 4 (Cosmic Chase)
  const chaseAnchor = useMemo(() => {
    const amavasyaOffset = findNextLunarPhaseOffset(0, baseDate, -14);
    const startDate = new Date(baseDate.getTime() + amavasyaOffset * 86400000);
    const startPanchang = calculatePanchang(startDate);
    return {
      offset: amavasyaOffset,
      moonDeg: startPanchang.angles.moonSidereal,
      sunDeg: startPanchang.angles.sunSidereal,
    };
  }, [baseDate]);

  // Compute simulated orbital offset for either Tour Mode or Free Explorer Mode
  const effectiveOffsetDays = useMemo(() => {
    if (!tourActive) return offsetDays;
    const ch = TOUR_CHAPTERS[tourChapterIndex] || TOUR_CHAPTERS[0];
    if (ch.id === 'sightline') {
      return 0;
    }
    if (ch.id === 'nakshatras') {
      return tourProgress * 7.2;
    }
    if (ch.id === 'tithi') {
      return chaseAnchor.offset + tourProgress * 14.8;
    }
    if (ch.id === 'chase') {
      if (tourProgress <= 0.55) {
        return chaseAnchor.offset + (tourProgress / 0.55) * 27.32;
      }
      if (tourProgress <= 0.72) {
        return chaseAnchor.offset + 27.32;
      }
      return chaseAnchor.offset + 27.32 + ((tourProgress - 0.72) / 0.28) * 2.21;
    }
    // adhika
    return tourProgress * 28;
  }, [tourActive, tourChapterIndex, tourProgress, offsetDays, chaseAnchor.offset]);

  const simulatedDate = useMemo(() => {
    const timeMs = baseDate.getTime() + effectiveOffsetDays * 86400000;
    return new Date(timeMs);
  }, [baseDate, effectiveOffsetDays]);

  const panchang = useMemo(() => {
    return calculatePanchang(simulatedDate);
  }, [simulatedDate]);

  const tourState: TourVisualState = useMemo(() => {
    const ch = TOUR_CHAPTERS[tourChapterIndex] || TOUR_CHAPTERS[0];
    return {
      active: tourActive,
      chapterId: ch.id,
      chapterIndex: tourChapterIndex,
      chapterProgress: tourProgress,
      chaseStartMoonDeg: chaseAnchor.moonDeg,
      chaseStartSunDeg: chaseAnchor.sunDeg,
    };
  }, [tourActive, tourChapterIndex, tourProgress, chaseAnchor.moonDeg, chaseAnchor.sunDeg]);

  // Tour playback loop (~60s total across 5 chapters)
  const celebrationPlayedRef = useRef<boolean>(false);
  const tourProgressRef = useRef<number>(tourProgress);

  useEffect(() => {
    tourProgressRef.current = tourProgress;
  }, [tourProgress]);

  useEffect(() => {
    if (!tourActive || tourPaused) return;
    let lastTime = performance.now();
    let frameId: number;
    let currentProgress = tourProgressRef.current;

    const tick = (now: number) => {
      const dtSec = Math.min((now - lastTime) / 1000, 0.1);
      lastTime = now;
      const chapter = TOUR_CHAPTERS[tourChapterIndex] || TOUR_CHAPTERS[0];
      currentProgress += dtSec / chapter.durationSec;

      if (chapter.id === 'chase' && currentProgress >= 0.94 && !celebrationPlayedRef.current) {
        celebrationPlayedRef.current = true;
        cosmicAudio.playCelebrationChord();
      }

      if (currentProgress >= 1) {
        if (tourChapterIndex < TOUR_CHAPTERS.length - 1) {
          celebrationPlayedRef.current = false;
          tourProgressRef.current = 0;
          setTourProgress(0);
          setTourChapterIndex((i) => i + 1);
          return;
        }
        tourProgressRef.current = 1;
        setTourProgress(1);
        setTourPaused(true);
        return;
      }

      tourProgressRef.current = currentProgress;
      setTourProgress(currentProgress);
      frameId = requestAnimationFrame(tick);
    };

    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, [tourActive, tourPaused, tourChapterIndex]);

  // Free explorer time-lapse playback
  useEffect(() => {
    if (!isPlaying || tourActive) return;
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
  }, [isPlaying, playSpeed, tourActive]);

  // Trigger boundary chimes in free playback & warp/chapter SFX in Tour mode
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
    if (!tourActive) return;
    const ch = TOUR_CHAPTERS[tourChapterIndex] || TOUR_CHAPTERS[0];
    if (isAudioEnabled) {
      cosmicAudio.playWarpWhoosh();
      cosmicAudio.playChapterNote(tourChapterIndex);
    }
    if (tourVoiceEnabled && !tourPaused) {
      cosmicAudio.speakNarration(language === 'hi' ? ch.kidStoryHi : ch.kidStoryEn, language);
    }
  }, [tourActive, tourChapterIndex, isAudioEnabled, tourVoiceEnabled, tourPaused, language]);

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

  const startTour = useCallback(() => {
    setShowWelcomePrompt(false);
    setIsLeftPanelOpen(false);
    setSelectedNakshatraIndex(null);
    setIsPlaying(false);
    setTourChapterIndex(0);
    setTourProgress(0);
    setTourPaused(false);
    celebrationPlayedRef.current = false;
    setTourActive(true);
    if (!isAudioEnabled) {
      cosmicAudio.start();
      setIsAudioEnabled(true);
    }
  }, [isAudioEnabled]);

  const exitTour = useCallback(() => {
    setTourActive(false);
    setTourPaused(false);
    cosmicAudio.stopNarration();
    setCameraPreset('free');
  }, []);

  return (
    <main className="relative w-screen h-[100dvh] overflow-hidden bg-[#dce9f8] dark:bg-[#070b16] text-slate-900 dark:text-slate-100 select-none transition-colors duration-500">
      {/* 3D WebGL Canvas — full-screen hero */}
      <CelestialCanvas
        panchang={panchang}
        offsetDays={effectiveOffsetDays}
        cameraPreset={cameraPreset}
        onCameraPresetChange={setCameraPreset}
        selectedNakshatraIndex={selectedNakshatraIndex}
        onSelectNakshatra={setSelectedNakshatraIndex}
        tourState={tourState}
      />

      {/* Top controls */}
      <CinematicGuideBar
        onTogglePanel={() => {
          if (tourActive) exitTour();
          setIsLeftPanelOpen((prev) => !prev);
        }}
        isPanelOpen={isLeftPanelOpen}
        onOpenMathGuide={() => setIsMathGuideOpen(true)}
        isAudioEnabled={isAudioEnabled}
        onToggleAudio={handleToggleAudio}
        isTourActive={tourActive}
        onToggleTour={() => (tourActive ? exitTour() : startTour())}
      />

      {/* Welcome Tour Prompt (first-visit invitation) */}
      <TourWelcomePrompt
        visible={showWelcomePrompt && !tourActive && !isLeftPanelOpen}
        onStartTour={startTour}
        onDismiss={() => setShowWelcomePrompt(false)}
      />

      {/* Data drawer — slides in from the left, hidden by default */}
      {isLeftPanelOpen && (
        <div className="pointer-events-none absolute inset-0 z-20 flex items-start justify-start pt-14 sm:pt-16 px-2 sm:px-4 md:px-5 pb-24 overflow-hidden">
          <LeftPanel
            panchang={panchang}
            baseDate={baseDate}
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

      {/* Guided 60s Cosmic Tour HUD OR Free-Explorer Orbital Dock */}
      {tourActive ? (
        <TourOverlayCard
          chapterIndex={tourChapterIndex}
          chapterProgress={tourProgress}
          isPaused={tourPaused}
          panchang={panchang}
          isVoiceEnabled={tourVoiceEnabled}
          onToggleVoice={() => {
            setTourVoiceEnabled((prev) => {
              const next = !prev;
              if (!next) {
                cosmicAudio.stopNarration();
              } else {
                const ch = TOUR_CHAPTERS[tourChapterIndex] || TOUR_CHAPTERS[0];
                cosmicAudio.speakNarration(language === 'hi' ? ch.kidStoryHi : ch.kidStoryEn, language);
              }
              return next;
            });
          }}
          onTogglePause={() => {
            setTourPaused((prev) => {
              const next = !prev;
              if (next) cosmicAudio.stopNarration();
              return next;
            });
          }}
          onSelectChapter={(idx) => {
            celebrationPlayedRef.current = false;
            setTourChapterIndex(idx);
            setTourProgress(0);
            setTourPaused(false);
          }}
          onPrev={() => {
            celebrationPlayedRef.current = false;
            setTourChapterIndex((i) => Math.max(0, i - 1));
            setTourProgress(0);
            setTourPaused(false);
          }}
          onNext={() => {
            if (tourChapterIndex >= TOUR_CHAPTERS.length - 1) {
              exitTour();
            } else {
              celebrationPlayedRef.current = false;
              setTourChapterIndex((i) => i + 1);
              setTourProgress(0);
              setTourPaused(false);
            }
          }}
          onRestart={startTour}
          onExit={exitTour}
        />
      ) : (
        <OrbitalControlDock
          panchang={panchang}
          offsetDays={offsetDays}
          onOffsetChange={(days) => {
            setShowWelcomePrompt(false);
            setIsPlaying(false);
            setOffsetDays(days);
          }}
          isPlaying={isPlaying}
          onTogglePlay={() => {
            setShowWelcomePrompt(false);
            setIsPlaying((prev) => !prev);
          }}
          playSpeed={playSpeed}
          onSpeedChange={setPlaySpeed}
          cameraPreset={cameraPreset}
          onCameraPresetChange={(preset) => {
            setShowWelcomePrompt(false);
            setCameraPreset(preset);
          }}
        />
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
    <ThemeProvider defaultTheme="dark">
      <LanguageProvider defaultLanguage="hi">
        <HomeInner />
      </LanguageProvider>
    </ThemeProvider>
  );
}
