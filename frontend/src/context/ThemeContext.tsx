import React, { createContext, useContext, useEffect, useState } from 'react';
import type { ThemeId } from '../types/diagnostics';

export interface ThemeMeta {
  id: ThemeId;
  name: string;
  tagline: string;
  isDark: boolean;
  isDefault?: boolean;
  swatches: {
    canvas: string;
    surface: string;
    accent: string;
    secondary: string;
    text: string;
  };
}

export const WHEELIE_THEMES: ThemeMeta[] = [
  {
    id: 'warm-editorial',
    name: 'Warm Editorial',
    tagline: 'Warm off-white canvas, deep charcoal ink, and soft yellow highlights.',
    isDark: false,
    isDefault: true,
    swatches: {
      canvas: '#faf8f4',
      surface: '#ffffff',
      accent: '#f3e35c',
      secondary: '#3456b8',
      text: '#1c1b18',
    },
  },
  {
    id: 'midnight-garage',
    name: 'Midnight Garage',
    tagline: 'Deep charcoal cockpit with clean electric cyan telemetry.',
    isDark: true,
    swatches: {
      canvas: '#111419',
      surface: '#181d24',
      accent: '#22d3ee',
      secondary: '#60a5fa',
      text: '#f3f6fa',
    },
  },
  {
    id: 'neon-circuit',
    name: 'Neon Circuit',
    tagline: 'Deep navy instrument panel accented with violet and electric blue.',
    isDark: true,
    swatches: {
      canvas: '#0c1020',
      surface: '#131930',
      accent: '#818cf8',
      secondary: '#38bdf8',
      text: '#f2f4ff',
    },
  },
  {
    id: 'racing-red',
    name: 'Racing Red',
    tagline: 'Graphite cabin paired with motorsport red and warm orange.',
    isDark: true,
    swatches: {
      canvas: '#141213',
      surface: '#1c191a',
      accent: '#e5484d',
      secondary: '#f97316',
      text: '#faf6f6',
    },
  },
  {
    id: 'arctic-light',
    name: 'Arctic Light',
    tagline: 'Cool white clarity paired with precision cobalt blue accents.',
    isDark: false,
    swatches: {
      canvas: '#f4f7fb',
      surface: '#ffffff',
      accent: '#2563eb',
      secondary: '#0284c7',
      text: '#0f172a',
    },
  },
];

const STORAGE_KEY = 'wheelie.theme.v3';

interface ThemeContextValue {
  theme: ThemeId;
  themeMeta: ThemeMeta;
  setTheme: (next: ThemeId) => void;
  themes: ThemeMeta[];
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

function readStoredTheme(): ThemeId {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw && WHEELIE_THEMES.some((t) => t.id === raw)) {
      return raw as ThemeId;
    }
  } catch {
    // ignore storage errors
  }
  return 'warm-editorial';
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<ThemeId>(() => readStoredTheme());

  const themeMeta =
    WHEELIE_THEMES.find((t) => t.id === theme) ?? WHEELIE_THEMES[0];

  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-theme', theme);
    if (themeMeta.isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      window.localStorage.setItem(STORAGE_KEY, theme);
    } catch {
      // ignore storage errors
    }
  }, [theme, themeMeta.isDark]);

  const setTheme = (next: ThemeId) => {
    setThemeState(next);
  };

  return (
    <ThemeContext.Provider
      value={{ theme, themeMeta, setTheme, themes: WHEELIE_THEMES }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useTheme must be used inside ThemeProvider');
  }
  return ctx;
}
