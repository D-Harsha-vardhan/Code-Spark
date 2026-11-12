import React, { createContext, useContext, useMemo } from "react";
import { useColorScheme } from "react-native";
import { PaperProvider, type MD3Theme } from "react-native-paper";

import { useAppStore } from "@/store/useAppStore";
import { buildPaperTheme, darkPalette, lightPalette, type AppPalette } from "@/theme/tokens";

interface ThemeContextValue {
  isDark: boolean;
  palette: AppPalette;
  paperTheme: MD3Theme;
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const systemScheme = useColorScheme();
  const themePreference = useAppStore((s) => s.themePreference);
  const setThemePreference = useAppStore((s) => s.setThemePreference);

  const isDark =
    themePreference === "system" ? systemScheme === "dark" : themePreference === "dark";

  const value = useMemo<ThemeContextValue>(() => {
    const palette = isDark ? darkPalette : lightPalette;
    const paperTheme = buildPaperTheme(isDark);
    return {
      isDark,
      palette,
      paperTheme,
      toggleTheme: () => setThemePreference(isDark ? "light" : "dark"),
    };
  }, [isDark, setThemePreference]);

  return (
    <ThemeContext.Provider value={value}>
      <PaperProvider theme={value.paperTheme}>{children}</PaperProvider>
    </ThemeContext.Provider>
  );
}

export function useAppTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error("useAppTheme must be used inside ThemeProvider");
  }
  return ctx;
}

