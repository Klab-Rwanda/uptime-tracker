import { createContext, useContext, useEffect, useCallback, ReactNode, useState } from 'react';

export type Appearance = 'light' | 'dark' | 'system';

interface ThemeContextType {
  appearance: Appearance;
  setAppearance: (appearance: Appearance) => void;
  isDark: boolean;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

const STORAGE_KEY = 'uptime_appearance';

const getSystemDark = (): boolean => {
  if (typeof window === 'undefined') return false;
  return window.matchMedia('(prefers-color-scheme: dark)').matches;
};

const applyAppearance = (appearance: Appearance) => {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  const dark = appearance === 'dark' || (appearance === 'system' && getSystemDark());

  root.classList.toggle('dark', dark);
  root.dataset.theme = dark ? 'dark' : 'light';
  root.style.colorScheme = dark ? 'dark' : 'light';
};

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [appearance, setAppearanceState] = useState<Appearance>(() => {
    if (typeof window === 'undefined') return 'system';
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved === 'light' || saved === 'dark' || saved === 'system' ? saved : 'system';
  });
  const [isDark, setIsDark] = useState(() => appearance === 'dark' || (appearance === 'system' && getSystemDark()));

  // Apply appearance whenever it changes
  useEffect(() => {
    applyAppearance(appearance);
  }, [appearance]);

  // Listen for system theme changes when appearance is 'system'
  useEffect(() => {
    if (appearance !== 'system') return;
    if (typeof window === 'undefined') return;
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const handler = () => {
      applyAppearance('system');
      setIsDark(getSystemDark());
    };
    mediaQuery.addEventListener('change', handler);
    return () => mediaQuery.removeEventListener('change', handler);
  }, [appearance]);

  // Update isDark state
  useEffect(() => {
    setIsDark(appearance === 'dark' || (appearance === 'system' && getSystemDark()));
  }, [appearance]);

  const setAppearance = useCallback((next: Appearance) => {
    applyAppearance(next);
    setIsDark(next === 'dark' || (next === 'system' && getSystemDark()));
    setAppearanceState(next);
    if (typeof window !== 'undefined') {
      localStorage.setItem(STORAGE_KEY, next);
    }
  }, []);

  return (
    <ThemeContext.Provider value={{ appearance, setAppearance, isDark }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (context === undefined) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
}
