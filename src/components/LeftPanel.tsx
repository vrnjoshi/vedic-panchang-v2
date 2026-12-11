'use client';
import React, { useState } from 'react';
import {
  Calendar,
  RotateCcw,
  Compass,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { PanchangData } from '../types';
import { findNextLunarPhaseOffset, STATIC_FESTIVALS } from '../utils/panchang';
import { VEDIC_NAKSHATRAS } from '../data/nakshatras';
import { useLanguage } from '../context/LanguageContext';

interface LeftPanelProps {
  panchang: PanchangData;
  baseDate: Date;
  offsetDays: number;
  onOffsetChange: (days: number) => void;
}

function splitBilingual(str: string): { hi: string; en: string } {
  if (!str) return { hi: '', en: '' };
  const match = str.match(/^(.*?)\s*\((.*?)\)$/);
  if (match) {
    return { hi: match[1].trim(), en: match[2].trim() };
  }
  return { hi: str.trim(), en: str.trim() };
}

export const LeftPanel: React.FC<LeftPanelProps> = ({
  panchang,
  baseDate,
  offsetDays,
  onOffsetChange,
}) => {
  const { language } = useLanguage();
  const [isAnglesOpen, setIsAnglesOpen] = useState(false);

  const currentNakshatraData = VEDIC_NAKSHATRAS[panchang.nakshatra.index] || VEDIC_NAKSHATRAS[0];
  const deitySplit = splitBilingual(currentNakshatraData.deity);
  const rulingPlanetSplit = splitBilingual(currentNakshatraData.rulingPlanet);

  const formattedDate = new Intl.DateTimeFormat(language === 'hi' ? 'hi-IN' : 'en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(panchang.date);

  const pad = (n: number) => String(n).padStart(2, '0');
  const baseDateKey = `${baseDate.getFullYear()}-${pad(baseDate.getMonth() + 1)}-${pad(baseDate.getDate())}`;
  const currentDateKey = `${panchang.date.getFullYear()}-${pad(panchang.date.getMonth() + 1)}-${pad(panchang.date.getDate())}`;
  const activeFestival = STATIC_FESTIVALS[baseDateKey] || STATIC_FESTIVALS[currentDateKey] || null;

  return (
    <aside
      id="left-panel"
      className="animate-celestial-panel pointer-events-auto w-full sm:w-[360px] md:w-[380px] max-w-[calc(100vw-1rem)] flex flex-col rounded-2xl bg-white/88 dark:bg-slate-950/92 backdrop-blur-xl border border-slate-900/12 dark:border-white/12 shadow-2xl shadow-slate-900/15 dark:shadow-black/90 max-h-[calc(100dvh-5.5rem)] sm:max-h-[82vh] overflow-hidden transition-colors duration-300"
    >
      {/* Compact Scrollable Body */}
      <div className="flex-1 min-h-0 p-3 sm:p-3.5 space-y-2.5 overflow-y-auto overscroll-contain custom-scrollbar text-sm">
        {/* Active Festival Banner */}
        {activeFestival && (
          <div
            id="festival-banner"
            className="rounded-xl px-3 py-2 bg-amber-50 dark:bg-amber-950/40 border border-amber-500/40 flex items-center gap-2.5"
          >
            <span className="text-2xl select-none shrink-0">{activeFestival.icon}</span>
            <div className="min-w-0">
              <div className="text-[10px] font-bold text-amber-700 dark:text-amber-400 uppercase tracking-wider">
                {language === 'hi' ? 'शुभ पर्व' : 'Festival'}
              </div>
              <div className="text-sm font-bold text-slate-900 dark:text-white truncate">
                {language === 'hi' ? activeFestival.hindiName : activeFestival.name}
              </div>
            </div>
          </div>
        )}

        {/* Date Bar + Single Reset / Today Indicator */}
        <div className="flex items-center justify-between gap-2 bg-slate-900/[0.04] dark:bg-white/5 px-3 py-2 rounded-xl border border-slate-900/10 dark:border-white/10">
          <div className="flex items-center gap-2 min-w-0">
            <Calendar className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
            <span className="text-xs font-semibold text-slate-800 dark:text-slate-100 truncate">
              {formattedDate}
            </span>
          </div>

          {offsetDays !== 0 ? (
            <button
              id="btn-reset-date"
              onClick={() => onOffsetChange(0)}
              className="px-2 py-0.5 text-[11px] rounded-lg bg-amber-500/15 hover:bg-amber-500/25 text-amber-800 dark:text-amber-300 font-semibold inline-flex items-center gap-1 border border-amber-600/25 dark:border-amber-500/30 transition-colors shrink-0"
              title={language === 'hi' ? 'आज पर रीसेट करें' : 'Reset to today'}
            >
              <RotateCcw className="w-3 h-3" />
              <span>{offsetDays > 0 ? `+${offsetDays.toFixed(0)}d` : `${offsetDays.toFixed(0)}d`}</span>
            </button>
          ) : (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-600/25 dark:border-emerald-500/30 text-[10px] font-semibold text-emerald-700 dark:text-emerald-300 shrink-0">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 dark:bg-emerald-400 animate-pulse" />
              {language === 'hi' ? 'आज' : 'Today'}
            </span>
          )}
        </div>

        {/* Core 2x2 Panchang Grid */}
        <div className="grid grid-cols-2 gap-2">
          {/* Tithi */}
          <div className="bg-slate-900/[0.04] dark:bg-white/5 p-2.5 rounded-xl border border-slate-900/10 dark:border-white/10">
            <div className="flex items-center justify-between text-[10px] uppercase font-semibold text-slate-500 dark:text-slate-400 tracking-wider">
              <span>{language === 'hi' ? 'तिथि' : 'Tithi'}</span>
              <span className="font-mono text-slate-600 dark:text-slate-300">{panchang.tithi.number}/15</span>
            </div>
            <div className="text-sm font-bold text-slate-900 dark:text-white mt-0.5 truncate">
              {language === 'hi' ? panchang.tithi.name : panchang.tithi.nameEn}
            </div>
            <div className="text-[11px] text-slate-600 dark:text-slate-300 truncate mt-0.5">
              {language === 'hi' ? panchang.paksha : panchang.pakshaEn}
            </div>
          </div>

          {/* Month */}
          <div className="bg-slate-900/[0.04] dark:bg-white/5 p-2.5 rounded-xl border border-slate-900/10 dark:border-white/10">
            <span className="text-[10px] uppercase font-semibold text-slate-500 dark:text-slate-400 tracking-wider block">
              {language === 'hi' ? 'मास' : 'Month'}
            </span>
            <div className="text-sm font-bold text-slate-900 dark:text-white mt-0.5 truncate">
              {language === 'hi' ? panchang.maas : panchang.maasEn}
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
              {panchang.isSameMaas
                ? language === 'hi' ? 'पूर्णिमान्त एवं अमान्त' : 'Purnimanta & Amanta'
                : language === 'hi' ? `अमान्त: ${panchang.maasAmanta}` : `Amanta: ${panchang.maasAmantaEn}`}
            </div>
          </div>

          {/* Moon Sign */}
          <div className="bg-slate-900/[0.04] dark:bg-white/5 p-2.5 rounded-xl border border-slate-900/10 dark:border-white/10">
            <span className="text-[10px] uppercase font-semibold text-slate-500 dark:text-slate-400 tracking-wider block">
              {language === 'hi' ? 'चन्द्र राशि' : 'Moon Sign'}
            </span>
            <div className="text-sm font-bold text-slate-900 dark:text-white mt-0.5 truncate">
              {language === 'hi' ? panchang.moonRashi : panchang.moonRashiEn}
            </div>
          </div>

          {/* Sun Sign */}
          <div className="bg-slate-900/[0.04] dark:bg-white/5 p-2.5 rounded-xl border border-slate-900/10 dark:border-white/10">
            <span className="text-[10px] uppercase font-semibold text-slate-500 dark:text-slate-400 tracking-wider block">
              {language === 'hi' ? 'सूर्य राशि' : 'Sun Sign'}
            </span>
            <div className="text-sm font-bold text-slate-900 dark:text-white mt-0.5 truncate">
              {language === 'hi' ? panchang.sunRashi : panchang.sunRashiEn}
            </div>
          </div>
        </div>

        {/* Active Nakshatra Spotlight (Compact) */}
        <div className="bg-slate-900/[0.04] dark:bg-white/5 p-2.5 rounded-xl border border-slate-900/10 dark:border-white/10 flex items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="text-2xl select-none shrink-0">{currentNakshatraData.emoji}</span>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="text-sm font-bold text-slate-900 dark:text-white truncate">
                  {language === 'hi' ? currentNakshatraData.name : currentNakshatraData.transliteration}
                </span>
                <span className="px-1.5 py-0.2 rounded text-[10px] font-mono font-bold bg-amber-500/15 text-amber-800 dark:text-amber-300 border border-amber-600/20 dark:border-amber-400/30">
                  #{panchang.nakshatra.index + 1} · {language === 'hi' ? `चरण ${panchang.nakshatra.pada}` : `P${panchang.nakshatra.pada}`}
                </span>
              </div>
              <div className="text-[11px] text-slate-600 dark:text-slate-300 truncate mt-0.5">
                {language === 'hi' ? deitySplit.hi : deitySplit.en || deitySplit.hi} •{' '}
                {language === 'hi' ? rulingPlanetSplit.hi : rulingPlanetSplit.en || rulingPlanetSplit.hi}
              </div>
            </div>
          </div>
        </div>

        {/* Single-line Samvat & Manvantara Strip */}
        <div className="flex items-center justify-between bg-slate-900/[0.04] dark:bg-white/5 px-3 py-1.5 rounded-xl border border-slate-900/10 dark:border-white/10 text-[11px]">
          <span className="text-slate-600 dark:text-slate-300">
            {language === 'hi' ? 'संवत्सर' : 'Samvat'}:{' '}
            <strong className="font-mono text-slate-900 dark:text-white">{panchang.samvatsar}</strong>
          </span>
          <span className="text-slate-400">•</span>
          <span className="text-slate-600 dark:text-slate-300">
            <strong className="text-slate-900 dark:text-white">
              {language === 'hi' ? 'वैवस्वत मन्वन्तर' : '7th Vaivasvata'}
            </strong>
          </span>
        </div>

        {/* Lunar Phase Jumps */}
        <div className="grid grid-cols-2 gap-2">
          <button
            id="btn-next-purnima"
            onClick={() => onOffsetChange(findNextLunarPhaseOffset(180, baseDate, offsetDays))}
            className="px-2.5 py-2 rounded-xl bg-slate-900/[0.04] hover:bg-slate-900/[0.09] dark:bg-white/5 dark:hover:bg-white/10 border border-slate-900/10 dark:border-white/10 transition-all flex items-center gap-2 active:scale-95 text-left"
          >
            <span className="text-lg shrink-0 select-none">🌕</span>
            <div className="min-w-0">
              <div className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                {language === 'hi' ? 'अगली पूर्णिमा' : 'Next Purnima'}
              </div>
              <div className="text-[10px] text-slate-500 dark:text-slate-400">Δθ = 180°</div>
            </div>
          </button>

          <button
            id="btn-next-amavasya"
            onClick={() => onOffsetChange(findNextLunarPhaseOffset(0, baseDate, offsetDays))}
            className="px-2.5 py-2 rounded-xl bg-slate-900/[0.04] hover:bg-slate-900/[0.09] dark:bg-white/5 dark:hover:bg-white/10 border border-slate-900/10 dark:border-white/10 transition-all flex items-center gap-2 active:scale-95 text-left"
          >
            <span className="text-lg shrink-0 select-none">🌑</span>
            <div className="min-w-0">
              <div className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                {language === 'hi' ? 'अगली अमावस्या' : 'Next Amavasya'}
              </div>
              <div className="text-[10px] text-slate-500 dark:text-slate-400">Δθ = 0°</div>
            </div>
          </button>
        </div>

        {/* Collapsible Live Celestial Angles (collapsed by default for minimalism) */}
        <div className="pt-1 border-t border-slate-900/10 dark:border-white/10">
          <button
            id="btn-toggle-angles"
            onClick={() => setIsAnglesOpen((prev) => !prev)}
            className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-900/5 dark:hover:bg-white/5 transition-colors"
          >
            <span className="inline-flex items-center gap-1.5">
              <Compass className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
              {language === 'hi' ? 'खगोलीय रेखांश व कोण' : 'Live Sidereal Angles'}
            </span>
            {isAnglesOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>

          {isAnglesOpen && (
            <div className="mt-1.5 grid grid-cols-3 gap-1.5 text-center font-mono text-xs">
              <div className="bg-slate-900/[0.04] dark:bg-black/25 p-2 rounded-lg border border-slate-900/8 dark:border-white/8">
                <span className="block font-sans text-[10px] text-slate-500 dark:text-slate-400">
                  {language === 'hi' ? 'चन्द्र' : 'Moon'}
                </span>
                <span id="ui-moon-long" className="font-bold text-slate-900 dark:text-white">
                  {panchang.angles.moonSidereal.toFixed(1)}°
                </span>
              </div>
              <div className="bg-slate-900/[0.04] dark:bg-black/25 p-2 rounded-lg border border-slate-900/8 dark:border-white/8">
                <span className="block font-sans text-[10px] text-slate-500 dark:text-slate-400">
                  {language === 'hi' ? 'सूर्य' : 'Sun'}
                </span>
                <span id="ui-sun-long" className="font-bold text-slate-900 dark:text-white">
                  {panchang.angles.sunSidereal.toFixed(1)}°
                </span>
              </div>
              <div className="bg-amber-500/10 p-2 rounded-lg border border-amber-600/20 dark:border-amber-400/25">
                <span className="block font-sans text-[10px] text-amber-700 dark:text-amber-300">
                  Δθ ({Math.floor(panchang.angles.relative / 12)}×12°)
                </span>
                <span id="ui-rel-angle" className="font-bold text-amber-800 dark:text-amber-300">
                  {panchang.angles.relative.toFixed(1)}°
                </span>
              </div>
            </div>
          )}
        </div>
      </div>
    </aside>
  );
};
