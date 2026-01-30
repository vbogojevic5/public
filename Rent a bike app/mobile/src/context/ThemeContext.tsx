import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getColors, type ColorPalette } from '../theme';

const STORAGE_KEY = '@rentabike/darkTheme';

type ThemeContextValue = {
  isDark: boolean;
  setDark: (value: boolean) => void;
  colors: ColorPalette;
  setForceLight: (value: boolean) => void;
};

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [isDark, setIsDark] = useState(false);
  const [forceLight, setForceLight] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((value) => {
        if (value !== null) {
          setIsDark(value === 'true');
        }
      })
      .catch(() => {});
  }, []);

  const setDark = useCallback((value: boolean) => {
    setIsDark(value);
    AsyncStorage.setItem(STORAGE_KEY, value ? 'true' : 'false').catch(() => {});
  }, []);

  const effectiveDark = forceLight ? false : isDark;
  const colors = getColors(effectiveDark);

  return (
    <ThemeContext.Provider
      value={{
        isDark: effectiveDark,
        setDark,
        colors,
        setForceLight,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useTheme must be used within ThemeProvider');
  }
  return ctx;
}
