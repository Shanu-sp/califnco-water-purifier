import React, { createContext, useContext, useEffect, useState } from 'react';
import { useColorScheme } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { DarkPalette, LightPalette, ThemePalette } from '@/src/constants/theme';

interface ThemeContextValue {
  isDark: boolean;
  colors: ThemePalette;
  toggleTheme: () => void;
}

const THEME_STORAGE_KEY = 'califnco_theme_mode';

const ThemeContext = createContext<ThemeContextValue>({
  isDark: false,
  colors: LightPalette,
  toggleTheme: () => {},
});

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const systemScheme = useColorScheme();
  const [overrideDark, setOverrideDark] = useState<boolean | null>(null);

  useEffect(() => {
    AsyncStorage.getItem(THEME_STORAGE_KEY).then((val) => {
      if (val === 'dark') setOverrideDark(true);
      else if (val === 'light') setOverrideDark(false);
    });
  }, []);

  const isDark = overrideDark !== null ? overrideDark : systemScheme === 'dark';
  const colors = isDark ? DarkPalette : LightPalette;

  const toggleTheme = () => {
    const next = !isDark;
    setOverrideDark(next);
    AsyncStorage.setItem(THEME_STORAGE_KEY, next ? 'dark' : 'light').catch(() => {});
  };

  return (
    <ThemeContext.Provider value={{ isDark, colors, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}
