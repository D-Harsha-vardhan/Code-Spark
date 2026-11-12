import { create } from "zustand";

export type ThemePreference = "system" | "light" | "dark";
export type UserRole = "student" | "teacher" | "counselor" | "admin";

interface AppState {
  themePreference: ThemePreference;
  activeRole: UserRole | null;
  setThemePreference: (pref: ThemePreference) => void;
  setActiveRole: (role: UserRole | null) => void;
}

export const useAppStore = create<AppState>((set) => ({
  themePreference: "system",
  activeRole: null,
  setThemePreference: (themePreference) => set({ themePreference }),
  setActiveRole: (activeRole) => set({ activeRole }),
}));

