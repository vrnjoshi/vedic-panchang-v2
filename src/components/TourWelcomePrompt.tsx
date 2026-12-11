'use client';

import React from 'react';
import { Rocket, Sparkles, X } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

interface TourWelcomePromptProps {
  visible: boolean;
  onStartTour: () => void;
  onDismiss: () => void;
}

export const TourWelcomePrompt: React.FC<TourWelcomePromptProps> = ({
  visible,
  onStartTour,
  onDismiss,
}) => {
  const { language } = useLanguage();
  if (!visible) return null;

  return (
    <div className="pointer-events-none absolute top-14 sm:top-3.5 md:top-4 inset-x-0 z-25 flex justify-center px-3">
      <div className="animate-celestial-modal pointer-events-auto flex items-center gap-2 px-3 py-1.5 rounded-2xl bg-white/92 dark:bg-slate-950/92 backdrop-blur-xl border border-amber-600/30 dark:border-amber-400/35 shadow-xl shadow-slate-900/12 dark:shadow-black/80 max-w-md">
        <Sparkles className="w-3.5 h-3.5 text-amber-600 dark:text-amber-300 shrink-0" />
        <span className="text-[11px] sm:text-xs font-semibold text-slate-800 dark:text-slate-100 leading-tight whitespace-nowrap">
          {language === 'hi'
            ? '60 सेकंड में वैदिक खगोल समझें'
            : 'Learn Vedic astronomy in 60s'}
        </span>

        <button
          id="btn-start-welcome-tour"
          onClick={onStartTour}
          className="flex items-center gap-1 px-2.5 py-1 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs shadow-sm transition-all shrink-0 hover:scale-[1.02] active:scale-[0.98]"
        >
          <Rocket className="w-3.5 h-3.5" />
          <span>{language === 'hi' ? 'यात्रा शुरू करें' : 'Start 60s Tour'}</span>
        </button>

        <button
          id="btn-dismiss-welcome-tour"
          onClick={onDismiss}
          className="p-1 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-900/10 dark:text-slate-400 dark:hover:text-white dark:hover:bg-white/10 transition-colors shrink-0"
          title={language === 'hi' ? 'स्वयं देखें' : 'Dismiss'}
          aria-label={language === 'hi' ? 'बंद करें' : 'Dismiss'}
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};
