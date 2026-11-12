import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";

import {
  AppButton,
  AppCard,
  BarChartCard,
  NotificationBell,
  StatCard,
  StatusBadge,
} from "@/components";
import type { UserProfile } from "@/features/authentication/types";
import { useAppTheme } from "@/theme/ThemeProvider";
import { spacing } from "@/theme/tokens";

export function AdminOverviewView({
  user,
  summary,
}: {
  user: UserProfile;
  summary: Record<string, any> | undefined;
}) {
  const { palette } = useAppTheme();
  const router = useRouter();
  const roleCounts = summary?.registered_users_by_role ?? {
    student: 0,
    teacher: 0,
    counselor: 0,
    admin: 0,
  };

  const totalUsers = Object.values(roleCounts).reduce<number>(
    (acc, v) => acc + Number(v || 0),
    0
  );

  return (
    <View style={styles.container}>
      <View style={styles.topHeader}>
        <View style={styles.headerText}>
          <StatusBadge label="Institution Admin" tone="primary" />
          <Text style={[styles.welcomeTitle, { color: palette.textPrimary }]}>
            {summary?.welcome_title ?? user.institution ?? "Admin Overview"}
          </Text>
          <Text style={[styles.subtitle, { color: palette.textSecondary }]}>
            Live database user counts paired with institutional overview cards.
          </Text>
        </View>
        <NotificationBell />
      </View>

      <View style={styles.statsRow}>
        <StatCard
          label="Registered Users"
          value={totalUsers}
          icon="account-group-outline"
          accentColor={palette.primary}
          subtitle="Live DB count"
        />
        <StatCard
          label="Active Courses"
          value={summary?.active_courses_demo ?? 12}
          icon="school-outline"
          accentColor={palette.accent}
          subtitle="Demo count"
        />
      </View>

      <BarChartCard
        title="Accounts by Role (Live DB)"
        subtitle="Real count from PostgreSQL/SQLite users table"
        badgeText="Live"
        data={[
          { label: "Students", value: Number(roleCounts.student || 0), color: palette.primary },
          { label: "Teachers", value: Number(roleCounts.teacher || 0), color: palette.accent },
          { label: "Counselors", value: Number(roleCounts.counselor || 0), color: palette.warning },
          { label: "Admins", value: Number(roleCounts.admin || 0), color: palette.success },
        ]}
      />

      <AppCard style={styles.card}>
        <Text style={[styles.cardTitle, { color: palette.textPrimary }]}>
          Administration Shortcuts
        </Text>
        <AppButton
          label="Manage Users & Roles"
          onPress={() => router.replace("/(app)/users")}
          icon="account-cog-outline"
        />
        <AppButton
          label="Academic & Curriculum Setup"
          onPress={() => router.replace("/(app)/academic-management")}
          variant="secondary"
          icon="book-cog-outline"
        />
      </AppCard>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: spacing.lg },
  topHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: spacing.md,
  },
  headerText: { flex: 1, gap: spacing.xs },
  welcomeTitle: { fontSize: 22, fontWeight: "800" },
  subtitle: { fontSize: 13 },
  statsRow: { flexDirection: "row", gap: spacing.md },
  card: { gap: spacing.md },
  cardTitle: { fontSize: 16, fontWeight: "700" },
});

