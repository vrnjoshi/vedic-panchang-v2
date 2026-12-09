'use client';

import React, { createContext, useContext, useEffect, useCallback, useSyncExternalStore, ReactNode } from 'react';
import { Moon, Sun } from 'lucide-react';
import { useLanguage } from './LanguageContext';

export type SpaceTheme = 'dark' | 'light';

interface ThemeContextType {
  theme: SpaceTheme;
  setTheme: (theme: SpaceTheme) => void;
  toggleTheme: () => void;
  isDark: boolean;
}

const STORAGE_KEY = 'vedic-panchang-theme';
const THEME_EVENT = 'vedic-theme-change';

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

function readStoredTheme(fallback: SpaceTheme): SpaceTheme {
  if (typeof window === 'undefined') return fallback;
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === 'light' || saved === 'dark') {
      return saved;
    }
  } catch {
    // Ignore storage errors
  }
  return fallback;
}

function subscribeTheme(callback: () => void) {
  if (typeof window === 'undefined') return () => {};
  const handler = () => callback();
  window.addEventListener('storage', handler);
  window.addEventListener(THEME_EVENT, handler);
  return () => {
    window.removeEventListener('storage', handler);
    window.removeEventListener(THEME_EVENT, handler);
  };
}

export const ThemeProvider: React.FC<{ children: ReactNode; defaultTheme?: SpaceTheme }> = ({
  children,
  defaultTheme = 'dark',
}) => {
  const theme = useSyncExternalStore(
    subscribeTheme,
    () => readStoredTheme(defaultTheme),
    () => defaultTheme
  );

  // Sync .dark class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
      root.style.colorScheme = 'dark';
    } else {
      root.classList.remove('dark');
      root.style.colorScheme = 'light';
    }
  }, [theme]);

  const setTheme = useCallback((next: SpaceTheme) => {
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
      window.dispatchEvent(new Event(THEME_EVENT));
    } catch {
      // Ignore storage errors
    }
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme(theme === 'dark' ? 'light' : 'dark');
  }, [theme, setTheme]);

  return (
    <ThemeContext.Provider value={{ theme, setTheme, toggleTheme, isDark: theme === 'dark' }}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
};

export const ThemeToggle: React.FC<{ className?: string; size?: 'sm' | 'md' }> = ({
  className = '',
  size = 'sm',
}) => {
  const { theme, setTheme } = useTheme();
  const { language } = useLanguage();

  const py = size === 'sm' ? 'py-0.5' : 'py-1';
  const px = size === 'sm' ? 'px-1.5 sm:px-2' : 'px-2.5';
  const text = size === 'sm' ? 'text-[11px]' : 'text-xs';

  return (
    <div
      role="group"
      aria-label={language === 'hi' ? 'आकाश थीम चुनें' : 'Space Theme'}
      className={`inline-flex items-center rounded-lg p-0.5 border transition-colors duration-300 bg-slate-900/5 dark:bg-black/40 border-slate-900/10 dark:border-white/10 ${text} ${className}`}
    >
      <button
        type="button"
        id="btn-theme-dark"
        onClick={(e) => {
          e.stopPropagation();
          setTheme('dark');
        }}
        className={`${px} ${py} rounded-md transition-all duration-200 font-medium inline-flex items-center gap-1 ${
          theme === 'dark'
            ? 'bg-indigo-500/25 text-indigo-200 font-bold border border-indigo-400/40 shadow-sm'
            : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
        }`}
        title={language === 'hi' ? 'रात्रि आकाश (डार्क मोड)' : 'Midnight Cosmos (Dark Mode)'}
      >
        <Moon className="w-3 h-3 shrink-0" />
        <span className="hidden sm:inline">{language === 'hi' ? 'रात्रि' : 'Night'}</span>
      </button>
      <button
        type="button"
        id="btn-theme-light"
        onClick={(e) => {
          e.stopPropagation();
          setTheme('light');
        }}
        className={`${px} ${py} rounded-md transition-all duration-200 font-medium inline-flex items-center gap-1 ${
          theme === 'light'
            ? 'bg-amber-500/20 text-amber-800 font-bold border border-amber-500/40 shadow-sm'
            : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
        }`}
        title={language === 'hi' ? 'दिवस वेधशाला (लाइट मोड)' : 'Solar Observatory (Light Mode)'}
      >
        <Sun className="w-3 h-3 shrink-0" />
        <span className="hidden sm:inline">{language === 'hi' ? 'दिवस' : 'Day'}</span>
      </button>
    </div>
  );
};
