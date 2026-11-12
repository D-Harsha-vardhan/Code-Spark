import { MD3DarkTheme, MD3LightTheme, type MD3Theme } from "react-native-paper";

export interface AppPalette {
  background: string;
  surface: string;
  surfaceElevated: string;
  textPrimary: string;
  textSecondary: string;
  border: string;
  primary: string;
  primarySoft: string;
  accent: string;
  success: string;
  successSoft: string;
  warning: string;
  warningSoft: string;
  danger: string;
  dangerSoft: string;
}

export const lightPalette: AppPalette = {
  background: "#F8FAFC",
  surface: "#FFFFFF",
  surfaceElevated: "#F1F5F9",
  textPrimary: "#0F172A",
  textSecondary: "#475569",
  border: "#E2E8F0",
  primary: "#4F46E5",
  primarySoft: "#EEF2FF",
  accent: "#0EA5E9",
  success: "#10B981",
  successSoft: "#ECFDF5",
  warning: "#F59E0B",
  warningSoft: "#FFFBEB",
  danger: "#EF4444",
  dangerSoft: "#FEF2F2",
};

export const darkPalette: AppPalette = {
  background: "#0B1120",
  surface: "#111827",
  surfaceElevated: "#1E293B",
  textPrimary: "#F8FAFC",
  textSecondary: "#94A3B8",
  border: "#1E293B",
  primary: "#818CF8",
  primarySoft: "#1E1B4B",
  accent: "#38BDF8",
  success: "#34D399",
  successSoft: "#064E3B",
  warning: "#FBBF24",
  warningSoft: "#451A03",
  danger: "#F87171",
  dangerSoft: "#450A0A",
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
} as const;

export const radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  pill: 999,
} as const;

export function buildPaperTheme(isDark: boolean): MD3Theme {
  const base = isDark ? MD3DarkTheme : MD3LightTheme;
  const palette = isDark ? darkPalette : lightPalette;

  return {
    ...base,
    colors: {
      ...base.colors,
      primary: palette.primary,
      secondary: palette.accent,
      background: palette.background,
      surface: palette.surface,
      surfaceVariant: palette.surfaceElevated,
      outline: palette.border,
      error: palette.danger,
      onSurface: palette.textPrimary,
      onSurfaceVariant: palette.textSecondary,
    },
  };
}

