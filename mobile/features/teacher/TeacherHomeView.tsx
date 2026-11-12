import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";

import {
  AppButton,
  AppCard,
  NotificationBell,
  ProgressBar,
  StatCard,
  StatusBadge,
} from "@/components";
import type { UserProfile } from "@/features/authentication/types";
import { useAppTheme } from "@/theme/ThemeProvider";
import { spacing } from "@/theme/tokens";

export function TeacherHomeView({
  user,
  summary,
}: {
  user: UserProfile;
  summary: Record<string, any> | undefined;
}) {
  const { palette } = useAppTheme();
  const router = useRouter();

  const classes: { code: string; name: string; students: number }[] =
    summary?.assigned_classes ?? [];
  const assessments: { title: string; submitted: number; approved: number }[] =
    summary?.assessment_summaries ?? [];
  const attention: { name: string; course: string; note: string }[] =
    summary?.students_requiring_attention ?? [];

  return (
    <View style={styles.container}>
      <View style={styles.topHeader}>
        <View style={styles.headerText}>
          <StatusBadge label="Teacher Workspace • Demo Preview" tone="primary" />
          <Text style={[styles.welcomeTitle, { color: palette.textPrimary }]}>
            {summary?.welcome_title ?? `Instructor Hub • ${user.full_name}`}
          </Text>
          <Text style={[styles.subtitle, { color: palette.textSecondary }]}>
            {user.department ?? "Faculty Workspace"}
          </Text>
        </View>
        <NotificationBell />
      </View>

      <View style={styles.statsRow}>
        <StatCard
          label="Enrolled Students"
          value={summary?.total_enrolled_students ?? 116}
          icon="account-group-outline"
          accentColor={palette.primary}
          subtitle="Demo count"
        />
        <StatCard
          label="Pending Grading"
          value={summary?.pending_grading_tasks ?? 18}
          icon="file-document-edit-outline"
          accentColor={palette.warning}
          subtitle="Needs review"
        />
      </View>

      <AppCard style={styles.card}>
        <View style={styles.cardHeader}>
          <Text style={[styles.cardTitle, { color: palette.textPrimary }]}>Assigned Classes</Text>
          <StatusBadge label="Demo" tone="neutral" />
        </View>
        {classes.map((c) => (
          <View key={c.code} style={[styles.listRow, { borderColor: palette.border }]}>
            <View style={styles.listMain}>
              <Text style={[styles.rowTitle, { color: palette.textPrimary }]}>
                {c.code} — {c.name}
              </Text>
              <Text style={[styles.rowSub, { color: palette.textSecondary }]}>
                {c.students} enrolled students
              </Text>
            </View>
          </View>
        ))}
      </AppCard>

      <AppCard style={styles.card}>
        <Text style={[styles.cardTitle, { color: palette.textPrimary }]}>
          Assessment Approval Progress
        </Text>
        {assessments.map((a) => (
          <ProgressBar
            key={a.title}
            label={a.title}
            progress={a.submitted ? a.approved / a.submitted : 0}
            valueText={`${a.approved}/${a.submitted} approved`}
            color={palette.success}
          />
        ))}
        <AppButton
          label="Open Intelligent Grading"
          onPress={() => router.replace("/(app)/grading")}
          icon="file-document-edit-outline"
        />
      </AppCard>

      <AppCard style={styles.card}>
        <View style={styles.cardHeader}>
          <Text style={[styles.cardTitle, { color: palette.textPrimary }]}>
            Students Requiring Attention
          </Text>
          <StatusBadge label="Review" tone="danger" />
        </View>
        {attention.map((st) => (
          <View key={st.name} style={[styles.listRow, { borderColor: palette.border }]}>
            <View style={styles.listMain}>
              <Text style={[styles.rowTitle, { color: palette.textPrimary }]}>
                {st.name} • {st.course}
              </Text>
              <Text style={[styles.rowSub, { color: palette.textSecondary }]}>{st.note}</Text>
            </View>
          </View>
        ))}
      </AppCard>

      <AppCard style={[styles.card, { backgroundColor: palette.primarySoft }]}>
        <Text style={[styles.cardTitle, { color: palette.textPrimary }]}>
          Assessment & Grading Agent
        </Text>
        <Text style={[styles.rowSub, { color: palette.textSecondary }]}>
          Draft rubrics, inspect low-confidence OCR extractions, and prepare class feedback.
        </Text>
        <AppButton
          label="Launch Grading Assistant"
          onPress={() => router.replace("/(app)/ai-assistant")}
          icon="robot-outline"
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
  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  cardTitle: { fontSize: 16, fontWeight: "700" },
  listRow: {
    paddingTop: spacing.sm,
    borderTopWidth: 1,
  },
  listMain: { gap: 2 },
  rowTitle: { fontSize: 14, fontWeight: "600" },
  rowSub: { fontSize: 12 },
});

