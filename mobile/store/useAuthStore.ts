import * as SecureStore from "expo-secure-store";
import { create } from "zustand";

import { fetchCurrentUser } from "@/features/authentication/authApi";
import type { UserProfile } from "@/features/authentication/types";
import { clearAccessToken, getAccessToken, saveAccessToken } from "@/services/api";

const ONBOARDING_KEY = "edunexus_onboarding_done";

interface AuthState {
  user: UserProfile | null;
  token: string | null;
  hydrated: boolean;
  hasSeenOnboarding: boolean;
  pendingDevOtp: string | null;
  hydrateSession: () => Promise<void>;
  setSession: (token: string, user: UserProfile, devNotice?: string | null) => Promise<void>;
  setUser: (user: UserProfile) => void;
  markOnboardingComplete: () => Promise<void>;
  clearDevOtp: () => void;
  logout: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  token: null,
  hydrated: false,
  hasSeenOnboarding: false,
  pendingDevOtp: null,

  hydrateSession: async () => {
    try {
      const [storedToken, onboardingFlag] = await Promise.all([
        getAccessToken(),
        SecureStore.getItemAsync(ONBOARDING_KEY),
      ]);
      const hasSeenOnboarding = onboardingFlag === "true";

      if (!storedToken) {
        set({ user: null, token: null, hydrated: true, hasSeenOnboarding });
        return;
      }

      const me = await fetchCurrentUser();
      set({ user: me, token: storedToken, hydrated: true, hasSeenOnboarding });
    } catch {
      await clearAccessToken();
      set({ user: null, token: null, hydrated: true });
    }
  },

  setSession: async (token, user, devNotice = null) => {
    await saveAccessToken(token);
    set({ token, user, pendingDevOtp: devNotice });
  },

  setUser: (user) => set({ user }),

  markOnboardingComplete: async () => {
    await SecureStore.setItemAsync(ONBOARDING_KEY, "true");
    set({ hasSeenOnboarding: true });
  },

  clearDevOtp: () => set({ pendingDevOtp: null }),

  logout: async () => {
    await clearAccessToken();
    set({ user: null, token: null, pendingDevOtp: null });
  },
}));

