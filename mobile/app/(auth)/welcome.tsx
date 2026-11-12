import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import { useRouter } from "expo-router";

import { AppButton, AppCard, ScreenContainer, StatusBadge } from "@/components";
import { checkBackendHealth } from "@/services/api";
import { env } from "@/services/env";
import { useAppTheme } from "@/theme/ThemeProvider";
import { radius, spacing } from "@/theme/tokens";

const ROLES = [
  { name: "Student", icon: "school-outline" as const },
  { name: "Teacher", icon: "human-male-board" as const },
  { name: "Counselor", icon: "account-heart-outline" as const },
  { name: "Admin", icon: "shield-crown-outline" as const },
];

export default function WelcomeScreen() {
  const { isDark, palette, toggleTheme } = useAppTheme();
  const router = useRouter();

  const healthQuery = useQuery({
    queryKey: ["backend-health"],
    queryFn: checkBackendHealth,
  });

  const statusTone = healthQuery.isLoading
    ? "neutral"
    : healthQuery.isSuccess
      ? "success"
      : "warning";

  const statusLabel = healthQuery.isLoading
    ? "Checking API..."
    : healthQuery.isSuccess
      ? `API Online (${healthQuery.data.database})`
      : "API Offline";

  return (
    <ScreenContainer>
      <View style={styles.topBar}>
        <View style={styles.brandRow}>
          <View style={[styles.logoBox, { backgroundColor: palette.primary }]}>
            <MaterialCommunityIcons name="school-outline" size={22} color="#FFFFFF" />
          </View>
          <View>
            <Text style={[styles.brandName, { color: palette.textPrimary }]}>EduNexus</Text>
            <Text style={[styles.brandTag, { color: palette.textSecondary }]}>
              Android Student Success App
            </Text>
          </View>
        </View>
        <AppButton
          label={isDark ? "Light" : "Dark"}
          onPress={toggleTheme}
          variant="outline"
          icon={isDark ? "weather-sunny" : "weather-night"}
        />
      </View>

      <AppCard style={[styles.heroCard, { backgroundColor: palette.primarySoft }]}>
        <StatusBadge label="Role-Unified Android App" tone="primary" />
        <Text style={[styles.heroTitle, { color: palette.textPrimary }]}>
          One mobile companion for learning, grading, and retention.
        </Text>
        <Text style={[styles.heroBody, { color: palette.textSecondary }]}>
          Sign in with your institutional account or create a new role-based profile to access
          adaptive pathways, AI rubric grading, and early support tools.
        </Text>

        <View style={styles.roleGrid}>
          {ROLES.map((r) => (
            <View
              key={r.name}
              style={[
                styles.roleItem,
                { backgroundColor: palette.surface, borderColor: palette.border },
              ]}
            >
              <MaterialCommunityIcons name={r.icon} size={16} color={palette.primary} />
              <Text style={[styles.roleText, { color: palette.textPrimary }]}>{r.name}</Text>
            </View>
          ))}
        </View>
      </AppCard>

      <View style={styles.ctaGroup}>
        <AppButton
          label="Sign In to EduNexus"
          onPress={() => router.push("/(auth)/login")}
          icon="login"
        />
        <AppButton
          label="Create New Account"
          onPress={() => router.push("/(auth)/register")}
          variant="secondary"
          icon="account-plus-outline"
        />
        <AppButton
          label="View Walkthrough Again"
          onPress={() => router.push("/(auth)/onboarding")}
          variant="outline"
        />
      </View>

      <AppCard>
        <View style={styles.healthRow}>
          <View style={styles.healthInfo}>
            <Text style={[styles.healthTitle, { color: palette.textPrimary }]}>Backend Status</Text>
            <Text style={[styles.healthUrl, { color: palette.textSecondary }]}>
              {env.apiBaseUrl}
            </Text>
          </View>
          <StatusBadge label={statusLabel} tone={statusTone} />
        </View>
      </AppCard>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  brandRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
  },
  logoBox: {
    width: 42,
    height: 42,
    borderRadius: radius.md,
    alignItems: "center",
    justifyContent: "center",
  },
  brandName: {
    fontSize: 20,
    fontWeight: "800",
  },
  brandTag: {
    fontSize: 12,
  },
  heroCard: {
    gap: spacing.md,
  },
  heroTitle: {
    fontSize: 23,
    fontWeight: "800",
    lineHeight: 29,
  },
  heroBody: {
    fontSize: 14,
    lineHeight: 21,
  },
  roleGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm,
  },
  roleItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    borderWidth: 1,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 2,
  },
  roleText: {
    fontSize: 12,
    fontWeight: "600",
  },
  ctaGroup: {
    gap: spacing.md,
  },
  healthRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: spacing.sm,
  },
  healthInfo: {
    flex: 1,
    gap: 2,
  },
  healthTitle: {
    fontSize: 14,
    fontWeight: "700",
  },
  healthUrl: {
    fontSize: 12,
  },
});

