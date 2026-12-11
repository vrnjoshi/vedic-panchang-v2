import React from 'react';
import { BookOpen, X } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

interface FormulaGuideModalProps {
  isOpen: boolean;
  onClose: () => void;
}

/**
 * Animated SVG Dual-Wheel diagram comparing the
 * 27.3-day Sidereal Star Wheel vs the 29.5-day Synodic Tithi Phase Wheel.
 */
const DualWheelSvgDiagram: React.FC<{ language: 'hi' | 'en' }> = ({ language }) => {
  return (
    <div className="bg-slate-900/[0.04] dark:bg-black/35 p-3 rounded-xl border border-slate-900/10 dark:border-white/10">
      <div className="flex items-center justify-between mb-1.5">
        <span className="text-[11px] font-bold uppercase tracking-wider text-sky-700 dark:text-sky-300">
          {language === 'hi' ? 'दृश्य ज्यामिति: दोहरा चक्र' : 'Visual Geometry: The Dual Wheel'}
        </span>
        <span className="text-[10px] font-mono text-amber-700 dark:text-amber-300">
          27.3d + 2.2d = 29.5d
        </span>
      </div>
      <svg
        viewBox="0 0 360 146"
        className="w-full h-auto max-h-40 select-none"
        role="img"
        aria-label={language === 'hi' ? 'नक्षत्र एवं तिथि चक्र आरेख' : 'Nakshatra and Tithi Dual Wheel Diagram'}
      >
        <defs>
          <radialGradient id="sunGlowGrad" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#f59e0b" stopOpacity="0.95" />
            <stop offset="65%" stopColor="#f59e0b" stopOpacity="0.25" />
            <stop offset="100%" stopColor="#f59e0b" stopOpacity="0" />
          </radialGradient>
        </defs>

        <circle
          cx="92"
          cy="73"
          r="56"
          fill="none"
          className="stroke-amber-600/45 dark:stroke-amber-400/50"
          strokeWidth="1.5"
          strokeDasharray="4 3"
        />
        {Array.from({ length: 27 }).map((_, i) => {
          const a = (i / 27) * Math.PI * 2;
          return (
            <line
              key={i}
              x1={92 + Math.cos(a) * 52}
              y1={73 + Math.sin(a) * 52}
              x2={92 + Math.cos(a) * 59}
              y2={73 + Math.sin(a) * 59}
              className={i % 3 === 0 ? 'stroke-amber-600 dark:stroke-amber-400' : 'stroke-indigo-500/50 dark:stroke-indigo-300/40'}
              strokeWidth={i % 3 === 0 ? '1.5' : '0.8'}
            />
          );
        })}

        <circle
          cx="92"
          cy="73"
          r="29"
          fill="none"
          className="stroke-sky-600/50 dark:stroke-sky-400/50"
          strokeWidth="1.2"
        />

        <path
          d="M 92 73 L 148 73 A 56 56 0 0 0 142 47.5 Z"
          className="fill-amber-500/20 dark:fill-amber-400/20 stroke-amber-600/60 dark:stroke-amber-300/60"
          strokeWidth="1"
        />

        <circle cx="92" cy="73" r="7" className="fill-sky-600 dark:fill-sky-400" />
        <g>
          <animateTransform
            attributeName="transform"
            type="rotate"
            from="0 92 73"
            to="-360 92 73"
            dur="9s"
            repeatCount="indefinite"
          />
          <line x1="92" y1="73" x2="148" y2="73" className="stroke-sky-600/60 dark:stroke-sky-300/60" strokeWidth="1" strokeDasharray="3 2" />
          <circle cx="121" cy="73" r="4" className="fill-slate-700 dark:fill-slate-200" />
        </g>

        <g>
          <animateTransform
            attributeName="transform"
            type="rotate"
            from="0 92 73"
            to="-27 92 73"
            dur="9s"
            repeatCount="indefinite"
          />
          <circle cx="139" cy="73" r="10" fill="url(#sunGlowGrad)" />
          <circle cx="139" cy="73" r="5" className="fill-amber-500 dark:fill-amber-400" />
        </g>

        <text x="172" y="40" className="fill-slate-800 dark:fill-slate-100 text-[10px] font-bold">
          {language === 'hi' ? '1. नक्षत्र चक्र (360° ÷ 27)' : '1. Star Wheel (360° ÷ 27)'}
        </text>
        <text x="172" y="54" className="fill-slate-600 dark:fill-slate-300 text-[9px] font-mono">
          {language === 'hi' ? '13°20′ प्रति नक्षत्र • 27.3 दिन' : '13°20′ per Nakshatra • 27.3d'}
        </text>

        <text x="172" y="82" className="fill-amber-700 dark:fill-amber-300 text-[10px] font-bold">
          {language === 'hi' ? '2. सूर्य प्रगति (~27°)' : '2. Solar Shift (~27°)'}
        </text>
        <text x="172" y="96" className="fill-slate-600 dark:fill-slate-300 text-[9px] font-mono">
          {language === 'hi' ? 'पकड़ने में +2.2 दिन' : 'Moon catch-up ≈ +2.2d'}
        </text>

        <text x="172" y="122" className="fill-sky-700 dark:fill-sky-300 text-[10px] font-bold">
          {language === 'hi' ? '3. तिथि चक्र (360° ÷ 30 = 12°)' : '3. Phase Wheel (360° ÷ 30 = 12°)'}
        </text>
      </svg>
    </div>
  );
};

export const FormulaGuideModal: React.FC<FormulaGuideModalProps> = ({ isOpen, onClose }) => {
  const { language } = useLanguage();
  if (!isOpen) return null;

  const pillars =
    language === 'hi'
      ? [
          {
            title: '1. नक्षत्र चक्र — स्थिर तारों की घड़ी',
            formula: '360° ÷ 27 = 13°20′ · 27 × 4 = 108 पाद',
            body: 'चन्द्रमा प्रतिदिन ~13.3° चलता है, इसलिए 27.32 दिन में 27 तारा-घर पूरे होते हैं (शेष ~0.32 दिन शुभ अभिजीत नक्षत्र)। 12 राशियों में ठीक 9 पाद प्रति राशि आते हैं।',
          },
          {
            title: '2. तिथि चक्र — सूर्य-चन्द्र कोण (Δθ)',
            formula: 'तिथि = ⌊Δθ ÷ 12°⌋ + 1 (30 तिथियाँ = 29.5 दिन)',
            body: 'तिथि तारों पर नहीं बल्कि सूर्य और चन्द्र की आपसी दूरी पर टिकी है — इसलिए पृथ्वी की सूर्य-परिक्रमा इसमें स्वतः समाहित हो जाती है।',
          },
          {
            title: '3. 27.3 बनाम 29.5 दिन (+2.2 दिन दौड़)',
            formula: '27.3d तारा चक्कर + 2.2d सूर्य-मिलन = 29.5d',
            body: 'जब चन्द्रमा 27.3 दिन में पुराने नक्षत्र पर लौटता है, तब तक सूर्य ~27° आगे निकल चुका होता है। पुनः अमावस्या के लिए चन्द्रमा को 2.2 दिन अतिरिक्त चलना पड़ता है।',
          },
          {
            title: '4. अधिक मास — ऋतुओं का संतुलन',
            formula: '365.25d − 354d ≈ 11 दिन/वर्ष → ~32.5 माह में 13वाँ मास',
            body: '12 चांद्र मास सौर वर्ष से 11 दिन छोटे होते हैं। जब कोई चांद्र मास बिना सूर्य संक्रांति के बीतता है, तब 13वाँ अधिक मास जोड़कर ऋतुएँ स्थिर रखी जाती हैं।',
          },
        ]
      : [
          {
            title: '1. Star Wheel (Nakshatras) — Fixed Backdrop',
            formula: '360° ÷ 27 = 13°20′ · 27 × 4 = 108 Padas',
            body: 'The Moon moves ~13.3° per night, completing a sidereal lap in 27.32 days (with the ~0.32d remainder honored as Abhijit). 108 Padas divide cleanly into 12 Rashis (9 each).',
          },
          {
            title: '2. Phase Wheel (Tithis) — Sun-Moon Angle',
            formula: 'Tithi = ⌊Δθ ÷ 12°⌋ + 1 (30 Tithis = 29.5d)',
            body: 'Measured by Sun-Moon elongation (Δθ) rather than fixed stars, Tithis automatically absorb Earth’s orbital motion around the Sun.',
          },
          {
            title: '3. The +2.2 Day Cosmic Catch-Up',
            formula: '27.3d Star Lap + 2.2d Catch-Up = 29.5d Month',
            body: 'After 27.3 days the Moon returns to its starting star, but the Sun has shifted ~27° ahead — requiring 2.2 extra days to realign at New Moon.',
          },
          {
            title: '4. Adhika Masa — Solar Season Sync',
            formula: '365.25d − 354d ≈ 11d/yr → 13th Month every ~32.5 mo',
            body: 'Twelve lunar months fall 11 days short of a solar year. Whenever a lunar month passes with zero solar sign transit (Sankranti), a 13th leap month resets seasonal alignment.',
          },
        ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/45 dark:bg-black/80 backdrop-blur-md pointer-events-auto">
      <div className="animate-celestial-modal bg-white/95 dark:bg-slate-950 border border-slate-900/12 dark:border-white/10 rounded-2xl w-full max-w-xl max-h-[calc(100dvh-2rem)] flex flex-col shadow-2xl overflow-hidden">
        {/* Clean Single-Row Header */}
        <div className="px-4 py-3 border-b border-slate-900/10 dark:border-white/10 flex items-center justify-between bg-slate-900/[0.03] dark:bg-white/5 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-7 h-7 rounded-lg bg-amber-500/15 dark:bg-amber-500/20 border border-amber-600/30 dark:border-amber-500/40 flex items-center justify-center text-amber-600 dark:text-amber-400 shrink-0">
              <BookOpen className="w-4 h-4" />
            </div>
            <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white truncate">
              {language === 'hi' ? 'पंचांग खगोलीय गणित' : 'Vedic Astronomy Math Guide'}
            </h3>
          </div>
          <button
            id="btn-close-math-guide"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-900/10 dark:text-slate-400 dark:hover:text-white dark:hover:bg-white/10 transition-colors"
            title={language === 'hi' ? 'बंद करें' : 'Close'}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Concise Visual + 4 Core Pillars */}
        <div className="flex-1 overflow-y-auto min-h-0 overscroll-contain p-3.5 sm:p-4 space-y-3 text-xs sm:text-sm text-slate-700 dark:text-slate-200 custom-scrollbar">
          <DualWheelSvgDiagram language={language} />

          <div className="grid grid-cols-1 gap-2.5">
            {pillars.map((item) => (
              <div
                key={item.title}
                className="bg-slate-900/[0.035] dark:bg-white/5 p-3 rounded-xl border border-slate-900/10 dark:border-white/10 space-y-1"
              >
                <div className="flex flex-wrap items-center justify-between gap-1.5">
                  <span className="font-bold text-slate-900 dark:text-white text-xs sm:text-sm">
                    {item.title}
                  </span>
                  <span className="px-2 py-0.5 rounded-md bg-amber-500/12 dark:bg-amber-500/15 border border-amber-600/20 dark:border-amber-400/25 font-mono text-[10px] sm:text-[11px] font-semibold text-amber-800 dark:text-amber-300">
                    {item.formula}
                  </span>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  {item.body}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
