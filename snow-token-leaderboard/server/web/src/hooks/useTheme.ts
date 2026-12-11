import { useCallback, useEffect, useState } from 'react';

export type ThemeMode = 'light' | 'dark' | 'system';
export type ResolvedTheme = 'light' | 'dark';

const STORAGE_KEY = 'snow.token-leaderboard.theme.v1';
const MEDIA_QUERY = '(prefers-color-scheme: dark)';

export const THEME_LABELS: Record<ThemeMode, string> = {
  light: '浅色',
  dark: '深色',
  system: '跟随系统'
};

function readStoredMode(): ThemeMode {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (stored === 'light' || stored === 'dark' || stored === 'system') return stored;
  } catch (error) {
    void error;
  }
  return 'system';
}

function readUrlMode(): ThemeMode | null {
  try {
    const value = new URLSearchParams(window.location.search).get('theme');
    if (value === 'light' || value === 'dark' || value === 'system') return value;
  } catch (error) {
    void error;
  }
  return null;
}

export function useTheme() {
  const [mode, setMode] = useState<ThemeMode>(() => readUrlMode() ?? readStoredMode());
  const [systemDark, setSystemDark] = useState<boolean>(() => window.matchMedia(MEDIA_QUERY).matches);

  useEffect(() => {
    const media = window.matchMedia(MEDIA_QUERY);
    const handleChange = (event: MediaQueryListEvent) => setSystemDark(event.matches);
    setSystemDark(media.matches);
    media.addEventListener('change', handleChange);
    return () => media.removeEventListener('change', handleChange);
  }, []);

  const resolved: ResolvedTheme = mode === 'system' ? (systemDark ? 'dark' : 'light') : mode;

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', resolved === 'dark');
    root.classList.toggle('light', resolved === 'light');
    root.style.colorScheme = resolved;
  }, [resolved]);

  const setTheme = useCallback((next: ThemeMode) => {
    setMode(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch (error) {
      void error;
    }
  }, []);

  const cycleTheme = useCallback(() => {
    setTheme(mode === 'light' ? 'dark' : mode === 'dark' ? 'system' : 'light');
  }, [mode, setTheme]);

  return { mode, resolved, setTheme, cycleTheme };
}
