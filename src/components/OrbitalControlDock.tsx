'use client';

import React from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Compass,
  Eye,
  Orbit,
  Pause,
  Play,
  RotateCcw,
  Sun,
} from 'lucide-react';
import { CameraViewPreset, PanchangData } from '../types';
import { useLanguage } from '../context/LanguageContext';

interface OrbitalControlDockProps {
  panchang: PanchangData;
  offsetDays: number;
  onOffsetChange: (days: number) => void;
  isPlaying: boolean;
  onTogglePlay: () => void;
  playSpeed: number;
  onSpeedChange: (speed: number) => void;
  cameraPreset: CameraViewPreset;
  onCameraPresetChange: (preset: CameraViewPreset) => void;
}

const SPEED_OPTIONS = [1, 5, 15];

export const OrbitalControlDock: React.FC<OrbitalControlDockProps> = ({
  panchang,
  offsetDays,
  onOffsetChange,
  isPlaying,
  onTogglePlay,
  playSpeed,
  onSpeedChange,
  cameraPreset,
  onCameraPresetChange,
}) => {
  const { language } = useLanguage();

  const presets: { id: CameraViewPreset; labelHi: string; labelEn: string; icon: React.ReactNode }[] = [
    {
      id: 'free',
      labelHi: 'समग्र',
      labelEn: 'Overview',
      icon: <Orbit className="w-3 h-3" />,
    },
    {
      id: 'top',
      labelHi: 'शीर्ष चक्र',
      labelEn: 'Wheel',
      icon: <Compass className="w-3 h-3" />,
    },
    {
      id: 'earth',
      labelHi: 'दृष्टि रेखा',
      labelEn: 'Sightline',
      icon: <Eye className="w-3 h-3" />,
    },
    {
      id: 'sun',
      labelHi: 'सूर्य कोण',
      labelEn: 'Solar',
      icon: <Sun className="w-3 h-3" />,
    },
  ];

  const compactDate = new Intl.DateTimeFormat(language === 'hi' ? 'hi-IN' : 'en-US', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(panchang.date);

  return (
    <div className="pointer-events-none absolute bottom-2.5 sm:bottom-4 inset-x-0 z-20 flex flex-col items-center gap-2 px-2 mb-[env(safe-area-inset-bottom,0px)]">
      {/* Interactive Time-Lapse & Camera Control Bar */}
      <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-1.5 sm:gap-2 px-2.5 py-1.5 rounded-2xl bg-white/82 dark:bg-slate-950/88 backdrop-blur-xl border border-slate-900/12 dark:border-white/10 shadow-xl shadow-slate-900/10 dark:shadow-black/70 max-w-full transition-colors duration-300">
        {/* Time-lapse controls */}
        <div className="flex items-center gap-1">
          <button
            id="btn-step-prev-day"
            onClick={() => onOffsetChange(parseFloat((offsetDays - 1).toFixed(1)))}
            className="p-1.5 rounded-lg text-slate-600 hover:text-slate-950 hover:bg-slate-900/8 dark:text-slate-300 dark:hover:text-white dark:hover:bg-white/10 transition-colors"
            title={language === 'hi' ? '-1 दिन' : 'Step back 1 day'}
          >
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>

          <button
            id="btn-toggle-playback"
            onClick={onTogglePlay}
            className={`flex items-center gap-1 px-2.5 py-1 rounded-xl text-xs font-semibold border transition-all duration-200 ${
              isPlaying
                ? 'bg-amber-500/20 border-amber-600/35 dark:border-amber-400/40 text-amber-800 dark:text-amber-300 shadow-sm'
                : 'bg-sky-500/15 hover:bg-sky-500/25 border-sky-600/25 dark:border-sky-400/30 text-sky-800 dark:text-sky-300'
            }`}
            title={language === 'hi' ? (isPlaying ? 'विराम' : 'चक्र चलाएं') : isPlaying ? 'Pause Orbit' : 'Play Time-Lapse'}
          >
            {isPlaying ? <Pause className="w-3 h-3 fill-current" /> : <Play className="w-3 h-3 fill-current" />}
            <span className="whitespace-nowrap">
              {isPlaying
                ? language === 'hi' ? 'विराम' : 'Pause'
                : language === 'hi' ? 'चलाएं' : 'Play'}
            </span>
          </button>

          <button
            id="btn-step-next-day"
            onClick={() => onOffsetChange(parseFloat((offsetDays + 1).toFixed(1)))}
            className="p-1.5 rounded-lg text-slate-600 hover:text-slate-950 hover:bg-slate-900/8 dark:text-slate-300 dark:hover:text-white dark:hover:bg-white/10 transition-colors"
            title={language === 'hi' ? '+1 दिन' : 'Step forward 1 day'}
          >
            <ChevronRight className="w-3.5 h-3.5" />
          </button>

          {/* Speed Selector */}
          <div className="hidden sm:flex items-center rounded-lg bg-slate-900/5 dark:bg-black/35 p-0.5 border border-slate-900/10 dark:border-white/10">
            {SPEED_OPTIONS.map((spd) => (
              <button
                key={spd}
                onClick={() => onSpeedChange(spd)}
                className={`px-1.5 py-0.5 rounded-md text-[10px] font-mono font-semibold transition-all ${
                  playSpeed === spd
                    ? 'bg-amber-500/25 text-amber-800 dark:text-amber-300 border border-amber-500/35'
                    : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                }`}
                title={`${spd} days/sec`}
              >
                {spd}d/s
              </button>
            ))}
          </div>

          {offsetDays !== 0 && (
            <button
              id="btn-dock-reset"
              onClick={() => onOffsetChange(0)}
              className="p-1.5 rounded-lg text-amber-700 hover:text-amber-900 bg-amber-500/10 hover:bg-amber-500/20 dark:text-amber-300 dark:hover:text-amber-200 border border-amber-600/20 dark:border-amber-500/25 transition-colors"
              title={language === 'hi' ? 'आज पर लौटें' : 'Reset to Today'}
            >
              <RotateCcw className="w-3 h-3" />
            </button>
          )}
        </div>

        <div className="hidden sm:block h-4 w-px bg-slate-900/12 dark:bg-white/12" />

        {/* Camera Presets */}
        <div className="flex items-center gap-1" role="group" aria-label="Camera Presets">
          {presets.map((preset) => {
            const active = cameraPreset === preset.id;
            return (
              <button
                key={preset.id}
                id={`btn-cam-${preset.id}`}
                onClick={() => onCameraPresetChange(preset.id)}
                className={`flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-semibold transition-all ${
                  active
                    ? 'bg-slate-900 text-white dark:bg-white/15 dark:text-amber-300 border border-slate-900/20 dark:border-amber-400/35 shadow-sm'
                    : 'text-slate-600 hover:text-slate-950 hover:bg-slate-900/8 dark:text-slate-400 dark:hover:text-white dark:hover:bg-white/10'
                }`}
              >
                {preset.icon}
                <span className="hidden md:inline">
                  {language === 'hi' ? preset.labelHi : preset.labelEn}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Sightline & Date Readout Pill */}
      <div className="inline-flex items-center gap-2 sm:gap-2.5 px-3.5 sm:px-5 py-1.5 sm:py-2 rounded-full bg-white/85 dark:bg-slate-950/90 backdrop-blur-md border border-sky-600/25 dark:border-cyan-500/30 text-[11px] sm:text-xs font-semibold shadow-lg text-slate-800 dark:text-slate-200 max-w-[95vw] transition-colors duration-300">
        <span className="w-2 h-2 rounded-full bg-sky-500 dark:bg-cyan-400 shrink-0 animate-ping" />
        <span className="leading-snug truncate">
          {language === 'hi' ? (
            <>
              <strong className="text-sky-700 dark:text-cyan-300 font-bold">दृष्टि रेखा:</strong>{' '}
              <strong className="text-amber-700 dark:text-amber-300 font-bold">{panchang.nakshatra.name}</strong>{' '}
              ({panchang.nakshatra.index + 1}/27) • {panchang.tithi.name} • {compactDate}
            </>
          ) : (
            <>
              <strong className="text-sky-700 dark:text-cyan-300 font-bold">Sightline:</strong>{' '}
              <strong className="text-amber-700 dark:text-amber-300 font-bold">{panchang.nakshatra.nameEn}</strong>{' '}
              (#{panchang.nakshatra.index + 1}, 13°20&prime;) • {panchang.tithi.nameEn} • {compactDate}
            </>
          )}
        </span>
      </div>
    </div>
  );
};
