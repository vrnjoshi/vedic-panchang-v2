'use client';

import React from 'react';
import { BookOpen, LayoutDashboardIcon, Rocket, Volume2, VolumeX, X } from 'lucide-react';
import { useLanguage, LanguageToggle } from '../context/LanguageContext';
import { ThemeToggle } from '../context/ThemeContext';

interface CinematicGuideBarProps {
  onTogglePanel: () => void;
  isPanelOpen: boolean;
  onOpenMathGuide: () => void;
  isAudioEnabled?: boolean;
  onToggleAudio?: () => void;
  isTourActive?: boolean;
  onToggleTour?: () => void;
}

export const CinematicGuideBar: React.FC<CinematicGuideBarProps> = ({
  onTogglePanel,
  isPanelOpen,
  onOpenMathGuide,
  isAudioEnabled = false,
  onToggleAudio,
  isTourActive = false,
  onToggleTour,
}) => {
  const { language } = useLanguage();

  return (
    <div className="pointer-events-none absolute inset-x-0 top-0 z-30 flex flex-row items-start justify-between p-2 sm:p-4 md:p-5 gap-2">
      {/* Top-left: Panchang drawer toggle + 60s Cosmic Tour button */}
      <div className="pointer-events-auto flex items-center gap-1.5 sm:gap-2">
        <button
          id="btn-toggle-panchang"
          onClick={onTogglePanel}
          className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl bg-white/80 hover:bg-white/95 dark:bg-slate-950/80 dark:hover:bg-slate-900/95 border border-slate-900/12 dark:border-white/10 text-slate-800 hover:text-slate-950 dark:text-slate-200 dark:hover:text-white text-xs font-semibold shadow-lg shadow-slate-900/10 dark:shadow-black/60 backdrop-blur-xl transition-all duration-200 hover:scale-[1.02] active:scale-[0.98]"
          title={language === 'hi' ? 'पंचांग डेटा देखें' : 'View Panchang Data'}
        >
          {isPanelOpen ? (
            <X className="w-3.5 h-3.5 shrink-0" />
          ) : (
            <LayoutDashboardIcon className="w-3.5 h-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
          )}
          <span className="whitespace-nowrap">
            {isPanelOpen
              ? language === 'hi' ? 'बंद करें' : 'Close'
              : language === 'hi' ? 'पंचांग' : 'Panchang'}
          </span>
        </button>

        {onToggleTour && (
          <button
            id="btn-launch-tour"
            onClick={onToggleTour}
            className={`flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl border text-xs font-bold shadow-lg backdrop-blur-xl transition-all duration-200 hover:scale-[1.02] active:scale-[0.98] ${
              isTourActive
                ? 'bg-amber-500 text-slate-950 border-amber-400 shadow-amber-500/25'
                : 'bg-white/80 hover:bg-white/95 dark:bg-slate-950/80 dark:hover:bg-slate-900/95 border-amber-600/30 dark:border-amber-400/35 text-amber-800 dark:text-amber-300'
            }`}
            title={language === 'hi' ? '60 सेकंड की स्वर्ण विमान यात्रा' : '60s Golden Vimana Guided Tour'}
          >
            <Rocket className="w-3.5 h-3.5 shrink-0" />
            <span className="whitespace-nowrap">
              {isTourActive
                ? language === 'hi' ? 'यात्रा जारी' : 'Tour On'
                : language === 'hi' ? '60s यात्रा' : '60s Tour'}
            </span>
          </button>
        )}
      </div>

      {/* Top-right: Math Guide + Ambient Sound + Theme toggle + Language toggle */}
      <div
        id="top-right-controls"
        className="pointer-events-auto flex items-center gap-1.5 sm:gap-2 bg-white/80 dark:bg-slate-950/85 backdrop-blur-xl p-1 sm:p-1.5 rounded-2xl border border-slate-900/12 dark:border-white/10 shadow-xl shadow-slate-900/10 dark:shadow-black/70 shrink-0 transition-colors duration-300"
      >
        <button
          id="btn-open-math-guide"
          onClick={onOpenMathGuide}
          className="flex items-center gap-1 sm:gap-1.5 px-2 sm:px-2.5 py-1 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-600/25 dark:border-amber-500/30 text-amber-800 dark:text-amber-300 hover:text-amber-950 dark:hover:text-amber-200 text-[11px] sm:text-xs font-semibold transition-all duration-200 hover:scale-[1.02] active:scale-[0.98] shrink-0"
          title={language === 'hi' ? 'सूत्र व्याख्या (खगोलीय रहस्य सीखें)' : 'Learn Astronomical Formulas & Architecture'}
        >
          <BookOpen className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
          <span className="whitespace-nowrap">
            {language === 'hi' ? 'सूत्र' : 'Math'}
            <span className="hidden md:inline"> {language === 'hi' ? 'सीखें' : 'Guide'}</span>
          </span>
        </button>

        {onToggleAudio && (
          <button
            id="btn-toggle-audio"
            onClick={onToggleAudio}
            className={`p-1.5 rounded-xl border transition-all duration-200 shrink-0 ${
              isAudioEnabled
                ? 'bg-sky-500/20 border-sky-500/40 text-sky-700 dark:text-sky-300 shadow-sm'
                : 'bg-slate-900/5 dark:bg-white/5 border-slate-900/10 dark:border-white/10 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
            title={
              language === 'hi'
                ? isAudioEnabled ? 'ब्रह्माण्ड ध्वनि बंद करें' : 'ब्रह्माण्ड ध्वनि चालू करें'
                : isAudioEnabled ? 'Mute Cosmic Soundscape' : 'Enable Cosmic Soundscape'
            }
            aria-pressed={isAudioEnabled}
          >
            {isAudioEnabled ? (
              <Volume2 className="w-3.5 h-3.5" />
            ) : (
              <VolumeX className="w-3.5 h-3.5" />
            )}
          </button>
        )}

        <ThemeToggle size="sm" />
        <LanguageToggle size="sm" />
      </div>
    </div>
  );
};
