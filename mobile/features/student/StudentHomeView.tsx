import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";

import {
  AppButton,
  AppCard,
  BarChartCard,
  NotificationBell,
  ProgressBar,
  StatCard,
  StatusBadge,
} from "@/components";
import type { UserProfile } from "@/features/authentication/types";
import { useAppTheme } from "@/theme/ThemeProvider";
import { spacing } from "@/theme/tokens";

export function StudentHomeView({
  user,
  summary,
}: {
  user: UserProfile;
  summary: Record<string, any> | undefined;
}) {
  const { palette } = useAppTheme();
  const router = useRouter();

  const weakConcepts: { topic: string; subject: string; mastery: number }[] =
    summary?.weak_concepts ?? [];
  const upcomingAssessments: { title: string; due: string; subject: string }[] =
    summary?.upcoming_assessments ?? [];
  const recommendedLearning: { title: string; duration: string; language: string }[] =
    summary?.recommended_learning ?? [];
  const opportunities: { title: string; type: string; deadline: string }[] =
    summary?.upcoming_opportunities ?? [];

  return (
    <View style={styles.container}>
      <View style={styles.topHeader}>
        <View style={styles.headerText}>
          <StatusBadge label="Student Workspace • Demo Preview" tone="primary" />
          <Text style={[styles.welcomeTitle, { color: palette.textPrimary }]}>
            {summary?.welcome_title ?? `Welcome back, ${user.full_name.split(" ")[0]}`}
          </Text>
          <Text style={[styles.subtitle, { color: palette.textSecondary }]}>
            {user.institution ?? "EduNexus Learner"}
          </Text>
        </View>
        <NotificationBell />
      </View>

      <View style={styles.statsRow}>
        <StatCard
          label="Overall Mastery"
          value="74%"
          icon="chart-line"
          accentColor={palette.primary}
          subtitle="Demo metric"
        />
        <StatCard
          label="Lessons Done"
          value="14 / 20"
          icon="book-check-outline"
          accentColor={palette.success}
          subtitle="Demo metric"
        />
      </View>

      <BarChartCard
        title="Subject Mastery Overview"
        subtitle="Concept readiness across enrolled subjects"
        badgeText="Demo Data"
        maxValue={100}
        data={[
          { label: "Algo", value: 42, displayValue: "42%", color: palette.warning },
          { label: "LinAlg", value: 51, displayValue: "51%", color: palette.warning },
          { label: "ML", value: 68, displayValue: "68%", color: palette.accent },
          { label: "DBMS", value: 86, displayValue: "86%", color: palette.success },
        ]}
      />

      <AppCard style={styles.card}>
        <View style={styles.cardHeader}>
          <Text style={[styles.cardTitle, { color: palette.textPrimary }]}>Weak Concepts</Text>
          <StatusBadge label="Needs Focus" tone="warning" />
        </View>
        {weakConcepts.map((c) => (
          <ProgressBar
            key={c.topic}
            label={`${c.topic} (${c.subject})`}
            progress={c.mastery}
            color={c.mastery < 0.5 ? palette.danger : palette.warning}
          />
        ))}
        <AppButton
          label="Open Adaptive Learning"
          onPress={() => router.replace("/(app)/learn")}
          variant="secondary"
          icon="book-open-variant"
        />
      </AppCard>

      <AppCard style={styles.card}>
        <Text style={[styles.cardTitle, { color: palette.textPrimary }]}>
          Upcoming Assessments
        </Text>
        {upcomingAssessments.map((a) => (
          <View key={a.title} style={[styles.listRow, { borderColor: palette.border }]}>
            <View style={styles.listMain}>
              <Text style={[styles.rowTitle, { color: palette.textPrimary }]}>{a.title}</Text>
              <Text style={[styles.rowSub, { color: palette.textSecondary }]}>{a.subject}</Text>
            </View>
            <StatusBadge label={a.due} tone="primary" />
          </View>
        ))}
      </AppCard>

      <AppCard style={styles.card}>
        <Text style={[styles.cardTitle, { color: palette.textPrimary }]}>
          Recommended Learning
        </Text>
        {recommendedLearning.map((l) => (
          <View key={l.title} style={[styles.listRow, { borderColor: palette.border }]}>
            <View style={styles.listMain}>
              <Text style={[styles.rowTitle, { color: palette.textPrimary }]}>{l.title}</Text>
              <Text style={[styles.rowSub, { color: palette.textSecondary }]}>
                {l.duration} • Language: {l.language.toUpperCase()}
              </Text>
            </View>
            <StatusBadge label="Lesson" tone="success" />
          </View>
        ))}
      </AppCard>

      <AppCard style={styles.card}>
        <View style={styles.cardHeader}>
          <Text style={[styles.cardTitle, { color: palette.textPrimary }]}>
            Workshops & Hackathons
          </Text>
          <StatusBadge label="Demo" tone="neutral" />
        </View>
        {opportunities.map((o) => (
          <View key={o.title} style={[styles.listRow, { borderColor: palette.border }]}>
            <View style={styles.listMain}>
              <Text style={[styles.rowTitle, { color: palette.textPrimary }]}>{o.title}</Text>
              <Text style={[styles.rowSub, { color: palette.textSecondary }]}>{o.type}</Text>
            </View>
            <StatusBadge label={o.deadline} tone="neutral" />
          </View>
        ))}
        <AppButton
          label="Explore Opportunity Hub"
          onPress={() => router.replace("/(app)/opportunities")}
          variant="outline"
          icon="compass-outline"
        />
      </AppCard>

      <AppCard style={[styles.card, { backgroundColor: palette.primarySoft }]}>
        <Text style={[styles.cardTitle, { color: palette.textPrimary }]}>
          Student Learning Agent
        </Text>
        <Text style={[styles.rowSub, { color: palette.textSecondary }]}>
          Ask for curriculum-grounded explanations, adaptive quizzes, or study plans.
        </Text>
        <AppButton
          label="Open AI Learning Assistant"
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

