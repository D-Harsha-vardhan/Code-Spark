import React, { useEffect } from "react";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";

import { useAuthStore } from "@/store/useAuthStore";
import { useAppTheme } from "@/theme/ThemeProvider";
import { radius, spacing } from "@/theme/tokens";

export default function SplashRoute() {
  const { palette } = useAppTheme();
  const router = useRouter();
  const hydrated = useAuthStore((s) => s.hydrated);
  const user = useAuthStore((s) => s.user);
  const hasSeenOnboarding = useAuthStore((s) => s.hasSeenOnboarding);
  const hydrateSession = useAuthStore((s) => s.hydrateSession);

  useEffect(() => {
    void hydrateSession();
  }, [hydrateSession]);

  useEffect(() => {
    if (!hydrated) return;
    if (user) {
      router.replace("/(app)/home");
    } else if (!hasSeenOnboarding) {
      router.replace("/(auth)/onboarding");
    } else {
      router.replace("/(auth)/welcome");
    }
  }, [hydrated, user, hasSeenOnboarding, router]);

  return (
    <View style={[styles.container, { backgroundColor: palette.background }]}>
      <View style={[styles.logoBox, { backgroundColor: palette.primary }]}>
        <MaterialCommunityIcons name="school-outline" size={38} color="#FFFFFF" />
      </View>
      <Text style={[styles.title, { color: palette.textPrimary }]}>EduNexus</Text>
      <Text style={[styles.subtitle, { color: palette.textSecondary }]}>
        AI Student Success Platform
      </Text>
      <ActivityIndicator size="large" color={palette.primary} style={styles.spinner} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: spacing.xl,
    gap: spacing.sm,
  },
  logoBox: {
    width: 72,
    height: 72,
    borderRadius: radius.xl,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: spacing.sm,
  },
  title: {
    fontSize: 28,
    fontWeight: "800",
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 14,
    fontWeight: "500",
  },
  spinner: {
    marginTop: spacing.xl,
  },
});
