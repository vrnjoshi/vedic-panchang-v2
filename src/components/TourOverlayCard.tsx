'use client';

import React from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Mic,
  MicOff,
  Pause,
  Play,
  RotateCcw,
  X,
} from 'lucide-react';
import { TOUR_CHAPTERS, TourChapterId } from '../data/tourChapters';
import { PanchangData } from '../types';
import { useLanguage } from '../context/LanguageContext';

interface TourOverlayCardProps {
  chapterIndex: number;
  chapterProgress: number;
  isPaused: boolean;
  panchang: PanchangData;
  isVoiceEnabled: boolean;
  onToggleVoice: () => void;
  onTogglePause: () => void;
  onSelectChapter: (idx: number) => void;
  onPrev: () => void;
  onNext: () => void;
  onRestart: () => void;
  onExit: () => void;
}

const ChapterMiniVisual: React.FC<{
  chapterId: TourChapterId;
  progress: number;
  panchang: PanchangData;
  language: 'hi' | 'en';
}> = ({ chapterId, progress, panchang, language }) => {
  if (chapterId === 'sightline') {
    return (
      <div className="flex items-center justify-between gap-2 px-3 py-1.5 rounded-xl bg-sky-500/10 dark:bg-sky-500/15 border border-sky-600/20 dark:border-sky-400/25 text-[11px] font-semibold">
        <span className="flex items-center gap-1 text-slate-800 dark:text-slate-100">
          🌍 {language === 'hi' ? 'पृथ्वी' : 'Earth'}
        </span>
        <span className="flex-1 h-0.5 bg-gradient-to-r from-sky-500 via-cyan-400 to-amber-400 rounded-full relative overflow-hidden">
          <span
            className="absolute top-1/2 -translate-y-1/2 w-2.5 h-2.5 rounded-full bg-white shadow"
            style={{ left: `${Math.min(92, progress * 100)}%` }}
          />
        </span>
        <span className="text-slate-800 dark:text-slate-100">🌙</span>
        <span className="text-amber-700 dark:text-amber-300 font-bold truncate max-w-[130px]">
          ⭐ {language === 'hi' ? panchang.nakshatra.name : panchang.nakshatra.nameEn}
        </span>
      </div>
    );
  }

  if (chapterId === 'nakshatras') {
    return (
      <div className="flex items-center justify-between gap-3 px-3 py-1.5 rounded-xl bg-amber-500/10 dark:bg-amber-500/15 border border-amber-600/20 dark:border-amber-400/25 text-[11px]">
        <span className="font-semibold text-amber-800 dark:text-amber-300">
          {language === 'hi'
            ? `सक्रिय नक्षत्र #${panchang.nakshatra.index + 1}/27: ${panchang.nakshatra.name}`
            : `House #${panchang.nakshatra.index + 1}/27: ${panchang.nakshatra.nameEn}`}
        </span>
        <span className="font-mono font-bold text-slate-700 dark:text-slate-200">
          13°20&prime; / {language === 'hi' ? 'रात' : 'night'}
        </span>
      </div>
    );
  }

  if (chapterId === 'tithi') {
    const slices = Math.max(1, Math.floor(panchang.angles.relative / 12));
    return (
      <div className="flex items-center justify-between gap-3 px-3 py-1.5 rounded-xl bg-sky-500/10 dark:bg-sky-500/15 border border-sky-600/20 dark:border-sky-400/25 text-[11px]">
        <span className="font-semibold text-sky-800 dark:text-sky-300">
          🍕 {slices} × 12° = {panchang.angles.relative.toFixed(0)}°
        </span>
        <span className="font-bold text-slate-800 dark:text-white truncate">
          {language === 'hi' ? panchang.tithi.name : panchang.tithi.nameEn}
        </span>
      </div>
    );
  }

  if (chapterId === 'chase') {
    const lapPct = Math.min(100, (progress / 0.55) * 100);
    const catchupPct = progress > 0.55 ? Math.min(100, ((progress - 0.55) / 0.45) * 100) : 0;
    return (
      <div className="space-y-1 px-3 py-1.5 rounded-xl bg-rose-500/10 dark:bg-rose-500/15 border border-rose-600/20 dark:border-rose-400/25 text-[10px] font-semibold">
        <div className="flex items-center justify-between text-slate-800 dark:text-slate-200">
          <span>🏁 {language === 'hi' ? '27.3 दिन (तारा चक्कर)' : '27.3d Star Lap'}</span>
          <span className="text-rose-700 dark:text-rose-300">
            +2.2d {language === 'hi' ? 'सूर्य को पकड़ना = 29.5 दिन' : 'Sun Catch-Up = 29.5d'}
          </span>
        </div>
        <div className="w-full h-2 rounded-full bg-slate-900/10 dark:bg-white/10 overflow-hidden flex">
          <div
            className="h-full bg-amber-500 transition-all duration-100"
            style={{ width: `${lapPct * 0.78}%` }}
          />
          <div
            className="h-full bg-rose-500 transition-all duration-100"
            style={{ width: `${catchupPct * 0.22}%` }}
          />
        </div>
      </div>
    );
  }

  // adhika
  return (
    <div className="space-y-1 px-3 py-1.5 rounded-xl bg-amber-500/10 dark:bg-amber-500/15 border border-amber-600/20 dark:border-amber-400/25 text-[10px] font-semibold">
      <div className="flex items-center justify-between text-slate-800 dark:text-slate-200">
        <span>🌙 12 {language === 'hi' ? 'चांद्र मास' : 'Moon Months'} = 354d</span>
        <span className="text-amber-700 dark:text-amber-300">
          ☀️ 1 {language === 'hi' ? 'सौर वर्ष' : 'Solar Year'} = 365d (+11d)
        </span>
      </div>
      <div className="w-full h-2 rounded-full bg-slate-900/10 dark:bg-white/10 overflow-hidden flex">
        <div className="h-full bg-sky-500" style={{ width: '91%' }} />
        <div className="h-full bg-amber-500 animate-pulse" style={{ width: '9%' }} />
      </div>
    </div>
  );
};

export const TourOverlayCard: React.FC<TourOverlayCardProps> = ({
  chapterIndex,
  chapterProgress,
  isPaused,
  panchang,
  isVoiceEnabled,
  onToggleVoice,
  onTogglePause,
  onSelectChapter,
  onPrev,
  onNext,
  onRestart,
  onExit,
}) => {
  const { language } = useLanguage();
  const chapter = TOUR_CHAPTERS[chapterIndex] || TOUR_CHAPTERS[0];
  const isLast = chapterIndex === TOUR_CHAPTERS.length - 1;
  const isCompleted = isLast && chapterProgress >= 0.99;

  return (
    <div className="pointer-events-none absolute bottom-3 sm:bottom-4 inset-x-0 z-30 flex justify-center px-2.5 sm:px-4 mb-[env(safe-area-inset-bottom,0px)]">
      <div
        id="tour-overlay-card"
        className="animate-celestial-modal pointer-events-auto w-full max-w-xl rounded-2xl bg-white/94 dark:bg-slate-950/92 backdrop-blur-xl border border-slate-900/15 dark:border-white/15 shadow-2xl shadow-slate-900/15 dark:shadow-black/85 p-3.5 sm:p-4 space-y-2.5 transition-colors duration-300"
      >
        {/* Top row: Chapter step pills + math badge + exit */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 min-w-0">
            <span className="text-lg select-none shrink-0">{isCompleted ? '🎉' : chapter.icon}</span>
            <span className="text-[11px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-300 truncate">
              {isCompleted
                ? language === 'hi'
                  ? 'यात्रा पूर्ण! • 5 / 5'
                  : 'Voyage Complete! • 5 / 5'
                : `${language === 'hi' ? chapter.badgeHi : chapter.badgeEn} (${chapterIndex + 1}/${TOUR_CHAPTERS.length})`}
            </span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <span className="hidden sm:inline-block px-2 py-0.5 rounded-full bg-slate-900/5 dark:bg-white/10 text-[10px] font-mono font-semibold text-slate-700 dark:text-slate-200 border border-slate-900/10 dark:border-white/10">
              {language === 'hi' ? chapter.mathTagHi : chapter.mathTagEn}
            </span>
            <button
              id="btn-tour-voice"
              onClick={onToggleVoice}
              className={`p-1.5 rounded-lg border transition-colors ${
                isVoiceEnabled
                  ? 'bg-sky-500/20 border-sky-500/40 text-sky-700 dark:text-sky-300'
                  : 'bg-slate-900/5 dark:bg-white/5 border-slate-900/10 dark:border-white/10 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
              title={
                language === 'hi'
                  ? isVoiceEnabled ? 'वाचन बंद करें' : 'वाचन सुनें (Voiceover)'
                  : isVoiceEnabled ? 'Mute Voiceover' : 'Read Aloud (Voiceover)'
              }
            >
              {isVoiceEnabled ? <Mic className="w-3.5 h-3.5" /> : <MicOff className="w-3.5 h-3.5" />}
            </button>
            <button
              id="btn-exit-tour"
              onClick={onExit}
              className="flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-semibold text-slate-600 hover:text-slate-950 hover:bg-slate-900/10 dark:text-slate-300 dark:hover:text-white dark:hover:bg-white/10 transition-colors"
              title={language === 'hi' ? 'यात्रा समाप्त करें' : 'Exit Tour'}
            >
              <X className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{language === 'hi' ? 'बाहर निकलें' : 'Exit'}</span>
            </button>
          </div>
        </div>

        {/* Kid-Friendly Story Title & Explanation */}
        <div>
          <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white leading-snug">
            {language === 'hi' ? chapter.titleHi : chapter.titleEn}
          </h2>
          <p className="text-xs sm:text-[13px] text-slate-700 dark:text-slate-200 leading-relaxed mt-1">
            {language === 'hi' ? chapter.kidStoryHi : chapter.kidStoryEn}
          </p>
        </div>

        {/* Chapter-specific mini visual */}
        <ChapterMiniVisual
          chapterId={chapter.id}
          progress={chapterProgress}
          panchang={panchang}
          language={language}
        />

        {/* Progress segments & playback controls */}
        <div className="pt-1 flex items-center justify-between gap-2">
          {/* 5 clickable progress bars */}
          <div className="flex-1 grid grid-cols-5 gap-1.5">
            {TOUR_CHAPTERS.map((ch, idx) => {
              const pct =
                idx < chapterIndex ? 100 : idx === chapterIndex ? Math.round(chapterProgress * 100) : 0;
              return (
                <button
                  key={ch.id}
                  id={`btn-tour-step-${idx + 1}`}
                  onClick={() => onSelectChapter(idx)}
                  className="h-2 rounded-full bg-slate-900/10 dark:bg-white/10 overflow-hidden hover:scale-y-125 transition-transform"
                  title={`${idx + 1}. ${language === 'hi' ? ch.titleHi : ch.titleEn}`}
                >
                  <div
                    className={`h-full rounded-full transition-all duration-100 ${
                      idx <= chapterIndex
                        ? 'bg-amber-500 dark:bg-amber-400'
                        : 'bg-transparent'
                    }`}
                    style={{ width: `${pct}%` }}
                  />
                </button>
              );
            })}
          </div>

          {/* Controls */}
          <div className="flex items-center gap-1 shrink-0">
            <button
              id="btn-tour-prev"
              onClick={onPrev}
              disabled={chapterIndex === 0}
              className="p-1.5 rounded-lg text-slate-600 hover:text-slate-950 hover:bg-slate-900/8 disabled:opacity-35 dark:text-slate-300 dark:hover:text-white dark:hover:bg-white/10 transition-colors"
              title={language === 'hi' ? 'पिछला अध्याय' : 'Previous Chapter'}
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            {isCompleted ? (
              <div className="flex items-center gap-1.5">
                <button
                  id="btn-tour-restart"
                  onClick={onRestart}
                  className="flex items-center gap-1 px-2.5 py-1 rounded-xl bg-slate-900/8 hover:bg-slate-900/14 dark:bg-white/10 dark:hover:bg-white/15 text-slate-800 dark:text-slate-100 text-xs font-semibold transition-colors"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>{language === 'hi' ? 'फिर देखें' : 'Replay'}</span>
                </button>
                <button
                  id="btn-tour-finish"
                  onClick={onExit}
                  className="flex items-center gap-1 px-2.5 py-1 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold shadow-sm transition-colors"
                >
                  <span>{language === 'hi' ? 'आज का आकाश देखें' : 'Explore Sky'}</span>
                </button>
              </div>
            ) : (
              <>
                <button
                  id="btn-tour-pause"
                  onClick={onTogglePause}
                  className="flex items-center gap-1 px-2.5 py-1 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold shadow-sm transition-all"
                >
                  {isPaused ? <Play className="w-3 h-3 fill-current" /> : <Pause className="w-3 h-3 fill-current" />}
                  <span>
                    {isPaused
                      ? language === 'hi' ? 'जारी रखें' : 'Resume'
                      : language === 'hi' ? 'रोकें' : 'Pause'}
                  </span>
                </button>

                <button
                  id="btn-tour-next"
                  onClick={onNext}
                  className="flex items-center gap-0.5 px-2 py-1 rounded-lg text-xs font-semibold text-slate-700 hover:text-slate-950 hover:bg-slate-900/8 dark:text-slate-200 dark:hover:text-white dark:hover:bg-white/10 transition-colors"
                  title={isLast ? (language === 'hi' ? 'यात्रा समाप्त' : 'Finish Tour') : (language === 'hi' ? 'अगला अध्याय' : 'Next Chapter')}
                >
                  <span>{isLast ? (language === 'hi' ? 'पूर्ण' : 'Done') : (language === 'hi' ? 'अगला' : 'Next')}</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
