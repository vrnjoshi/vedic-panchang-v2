'use client';

import React from 'react';
import { Sparkles, X } from 'lucide-react';
import { VEDIC_NAKSHATRAS } from '../data/nakshatras';
import { useLanguage } from '../context/LanguageContext';

interface NakshatraSpotlightCardProps {
  nakshatraIndex: number | null;
  activeNakshatraIndex: number;
  onClose: () => void;
}

export const NakshatraSpotlightCard: React.FC<NakshatraSpotlightCardProps> = ({
  nakshatraIndex,
  activeNakshatraIndex,
  onClose,
}) => {
  const { language } = useLanguage();
  if (nakshatraIndex === null) return null;

  const data = VEDIC_NAKSHATRAS[nakshatraIndex];
  if (!data) return null;

  const isCurrentMoon = nakshatraIndex === activeNakshatraIndex;

  return (
    <div className="animate-celestial-modal pointer-events-auto absolute top-16 right-2 sm:right-4 md:right-5 z-25 w-72 sm:w-80 rounded-2xl bg-white/88 dark:bg-slate-950/90 backdrop-blur-xl border border-slate-900/12 dark:border-white/15 shadow-2xl shadow-slate-900/15 dark:shadow-black/80 p-3.5 text-slate-900 dark:text-slate-100 transition-colors duration-300">
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="text-3xl select-none shrink-0">{data.emoji}</span>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              <h2 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                {language === 'hi' ? data.name : data.transliteration}
              </h2>
              <span className="px-1.5 py-0.5 rounded text-[10px] font-mono font-bold bg-amber-500/15 text-amber-800 dark:text-amber-300 border border-amber-600/25 dark:border-amber-400/30">
                #{data.index + 1}
              </span>
              {isCurrentMoon && (
                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-semibold bg-sky-500/15 text-sky-700 dark:text-sky-300 border border-sky-600/25 dark:border-sky-400/30">
                  <Sparkles className="w-2.5 h-2.5" />
                  {language === 'hi' ? 'चन्द्र स्थित' : 'Moon Here'}
                </span>
              )}
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
              {data.degrees}
            </p>
          </div>
        </div>
        <button
          id="btn-close-nakshatra-card"
          onClick={onClose}
          className="p-1 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-900/10 dark:text-slate-400 dark:hover:text-white dark:hover:bg-white/10 transition-colors shrink-0"
          aria-label="Close"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-1.5 text-[11px]">
        <div className="rounded-xl bg-slate-900/[0.04] dark:bg-white/5 border border-slate-900/8 dark:border-white/8 p-2">
          <span className="text-slate-500 dark:text-slate-400 block">
            {language === 'hi' ? 'प्रतीक' : 'Symbol'}
          </span>
          <span className="font-semibold text-slate-900 dark:text-white line-clamp-1">
            {data.symbolName}
          </span>
        </div>
        <div className="rounded-xl bg-slate-900/[0.04] dark:bg-white/5 border border-slate-900/8 dark:border-white/8 p-2">
          <span className="text-slate-500 dark:text-slate-400 block">
            {language === 'hi' ? 'स्वामी ग्रह' : 'Ruling Planet'}
          </span>
          <span className="font-semibold text-slate-900 dark:text-white line-clamp-1">
            {data.rulingPlanet}
          </span>
        </div>
        <div className="rounded-xl bg-slate-900/[0.04] dark:bg-white/5 border border-slate-900/8 dark:border-white/8 p-2">
          <span className="text-slate-500 dark:text-slate-400 block">
            {language === 'hi' ? 'देवता' : 'Deity'}
          </span>
          <span className="font-semibold text-slate-900 dark:text-white line-clamp-1">
            {data.deity}
          </span>
        </div>
        <div className="rounded-xl bg-slate-900/[0.04] dark:bg-white/5 border border-slate-900/8 dark:border-white/8 p-2">
          <span className="text-slate-500 dark:text-slate-400 block">
            {language === 'hi' ? 'प्रकृति' : 'Nature'}
          </span>
          <span className="font-semibold text-slate-900 dark:text-white line-clamp-1">
            {data.nature}
          </span>
        </div>
      </div>

      <p className="mt-2.5 text-[11px] leading-relaxed text-slate-600 dark:text-slate-300">
        {data.description}
      </p>
    </div>
  );
};
