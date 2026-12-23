import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';

const THEME_STORAGE_KEY = 'pml_theme_mode_v1'; // 'light' | 'dark' | 'system'

function getStoredMode() {
  try {
    const val = localStorage.getItem(THEME_STORAGE_KEY);
    if (val === 'light' || val === 'dark' || val === 'system') return val;
  } catch {
    // Ignore storage errors
  }
  return 'system';
}

function getSystemDark() {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-color-scheme: dark)').matches;
}

const ThemeContext = createContext({
  themeMode: 'system',
  resolvedTheme: 'light',
  isDark: false,
  setThemeMode: () => {},
});

export function ThemeProvider({ children }) {
  const [themeMode, setThemeModeState] = useState(getStoredMode);
  const [systemDark, setSystemDark] = useState(getSystemDark);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = (e) => setSystemDark(e.matches);
    setSystemDark(mq.matches);
    if (mq.addEventListener) {
      mq.addEventListener('change', onChange);
      return () => mq.removeEventListener('change', onChange);
    }
    mq.addListener(onChange);
    return () => mq.removeListener(onChange);
  }, []);

  const resolvedTheme =
    themeMode === 'system' ? (systemDark ? 'dark' : 'light') : themeMode;
  const isDark = resolvedTheme === 'dark';

  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-theme', resolvedTheme);
    root.style.colorScheme = resolvedTheme;

    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', isDark ? '#000000' : '#ffffff');
    }

    const metaStatus = document.querySelector('meta[name="apple-mobile-web-app-status-bar-style"]');
    if (metaStatus) {
      metaStatus.setAttribute('content', isDark ? 'black-translucent' : 'default');
    }

    // Notify native Android WebView bridge if present for system bar icons
    if (window.AndroidTheme?.setDarkMode) {
      try {
        window.AndroidTheme.setDarkMode(isDark);
      } catch {
        // Ignore bridge errors
      }
    }
  }, [resolvedTheme, isDark]);

  const setThemeMode = (next) => {
    if (next !== 'light' && next !== 'dark' && next !== 'system') return;
    setThemeModeState(next);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch {
      // Ignore storage errors
    }
  };

  const value = useMemo(
    () => ({ themeMode, resolvedTheme, isDark, setThemeMode }),
    [themeMode, resolvedTheme, isDark]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  return useContext(ThemeContext);
}
