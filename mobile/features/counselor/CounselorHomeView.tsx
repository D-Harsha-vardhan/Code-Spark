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

export function CounselorHomeView({
  user,
  summary,
}: {
  user: UserProfile;
  summary: Record<string, any> | undefined;
}) {
  const { palette } = useAppTheme();
  const router = useRouter();
  const dist = summary?.risk_distribution ?? { high: 6, moderate: 14, low: 96 };
  const priority: { student_name: string; risk_category: string; primary_factor: string }[] =
    summary?.priority_students ?? [];

  return (
    <View style={styles.container}>
      <View style={styles.topHeader}>
        <View style={styles.headerText}>
          <StatusBadge label="Counselor Workspace • Demo Preview" tone="primary" />
          <Text style={[styles.welcomeTitle, { color: palette.textPrimary }]}>
            {summary?.welcome_title ?? `Student Success • ${user.full_name}`}
          </Text>
          <Text style={[styles.subtitle, { color: palette.textSecondary }]}>
            Early retention indicators require human review — never punitive automation.
          </Text>
        </View>
        <NotificationBell />
      </View>

      <View style={styles.statsRow}>
        <StatCard
          label="Pending Interventions"
          value={summary?.pending_interventions ?? 5}
          icon="clipboard-pulse-outline"
          accentColor={palette.warning}
          subtitle="Demo queue"
        />
        <StatCard
          label="Follow-ups Today"
          value={summary?.followups_due_today ?? 3}
          icon="calendar-check-outline"
          accentColor={palette.primary}
          subtitle="Demo tasks"
        />
      </View>

      <BarChartCard
        title="Cohort Risk Distribution"
        subtitle="Synthetic demonstration cohort overview"
        badgeText="Demo Data"
        data={[
          { label: "High", value: dist.high, color: palette.danger },
          { label: "Moderate", value: dist.moderate, color: palette.warning },
          { label: "Low", value: dist.low, color: palette.success },
        ]}
      />

      <AppCard style={styles.card}>
        <Text style={[styles.cardTitle, { color: palette.textPrimary }]}>
          Priority Support Cases
        </Text>
        {priority.map((item) => (
          <View key={item.student_name} style={[styles.listRow, { borderColor: palette.border }]}>
            <View style={styles.listMain}>
              <Text style={[styles.rowTitle, { color: palette.textPrimary }]}>
                {item.student_name}
              </Text>
              <Text style={[styles.rowSub, { color: palette.textSecondary }]}>
                {item.primary_factor}
              </Text>
            </View>
            <StatusBadge
              label={item.risk_category}
              tone={item.risk_category === "High" ? "danger" : "warning"}
            />
          </View>
        ))}
        <AppButton
          label="Open Risk Monitoring"
          onPress={() => router.replace("/(app)/risk-monitoring")}
          icon="shield-alert-outline"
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
  listRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    gap: spacing.sm,
  },
  listMain: { flex: 1, gap: 2 },
  rowTitle: { fontSize: 14, fontWeight: "600" },
  rowSub: { fontSize: 12 },
});

