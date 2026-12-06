'use client';

import React from 'react';
import { LayoutDashboardIcon, X } from 'lucide-react';
import { useLanguage, LanguageToggle } from '../context/LanguageContext';

interface CinematicGuideBarProps {
  onTogglePanel: () => void;
  isPanelOpen: boolean;
}

export const CinematicGuideBar: React.FC<CinematicGuideBarProps> = ({
  onTogglePanel,
  isPanelOpen,
}) => {
  const { language } = useLanguage();

  return (
    <div className="pointer-events-none absolute inset-0 z-30 flex flex-col justify-between p-2 sm:p-4 md:p-5 overflow-hidden">
      <div className="flex flex-row items-start justify-between w-full">
        {/* Top-left: Panchang drawer toggle */}
        <button
          onClick={onTogglePanel}
          className="pointer-events-auto flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-slate-950/80 hover:bg-slate-900/95 border border-white/10 text-slate-300 hover:text-white text-xs font-semibold shadow-lg backdrop-blur-md transition-all duration-200 hover:scale-[1.02] active:scale-[0.98]"
          title={language === 'hi' ? 'पंचांग डेटा देखें' : 'View Panchang Data'}
        >
          {isPanelOpen ? (
            <X className="w-3.5 h-3.5 shrink-0" />
          ) : (
            <LayoutDashboardIcon className="w-3.5 h-3.5 shrink-0" />
          )}
          <span className="whitespace-nowrap">
            {isPanelOpen
              ? language === 'hi' ? 'बंद करें' : 'Close'
              : language === 'hi' ? 'पंचांग' : 'Panchang'}
          </span>
        </button>

        {/* Top-right: language toggle */}
        <div
          id="top-right-controls"
          className="pointer-events-auto flex items-center bg-slate-950/85 backdrop-blur-xl p-1 sm:p-1.5 rounded-2xl border border-white/10 shadow-2xl shadow-black/70 shrink-0"
        >
          <LanguageToggle size="sm" />
        </div>
      </div>
    </div>
  );
};
