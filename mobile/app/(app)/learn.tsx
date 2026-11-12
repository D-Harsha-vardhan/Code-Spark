import React, { useEffect, useState } from "react";
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useQuery } from "@tanstack/react-query";
import { useRouter } from "expo-router";

import {
  AppButton,
  AppCard,
  BarChartCard,
  EmptyState,
  ProgressBar,
  RoleGuard,
  ScreenContainer,
  StatCard,
  StatusBadge,
} from "@/components";
import { fetchLearningDashboard } from "@/features/adaptive-learning/learningApi";
import {
  getPendingSubmissionCount,
  syncPendingSubmissions,
} from "@/features/adaptive-learning/offlineDb";
import { useAppTheme } from "@/theme/ThemeProvider";
import { spacing } from "@/theme/tokens";

export default function LearnScreen() {
  const { palette } = useAppTheme();
  const router = useRouter();

  const [pendingCount, setPendingCount] = useState(0);
  const [syncing, setSyncing] = useState(false);
  const [syncNotice, setSyncNotice] = useState<string | null>(null);

  const dashQuery = useQuery({
    queryKey: ["learning-dashboard"],
    queryFn: fetchLearningDashboard,
  });

  useEffect(() => {
    void getPendingSubmissionCount().then(setPendingCount);
  }, []);

  const handleSync = async () => {
    setSyncing(true);
    setSyncNotice(null);
    const res = await syncPendingSubmissions();
    setSyncing(false);
    if (res.error) {
      setSyncNotice(`Sync warning: ${res.error}`);
    } else {
      setSyncNotice(`Synced ${res.synced} offline submission(s)!`);
      const count = await getPendingSubmissionCount();
      setPendingCount(count);
      void dashQuery.refetch();
    }
  };

  const data = dashQuery.data;

  return (
    <RoleGuard allowedRoles={["student"]}>
      <ScreenContainer>
        <View style={styles.header}>
          <StatusBadge label="Adaptive Learning • PS1" tone="primary" />
          <Text style={[styles.title, { color: palette.textPrimary }]}>My Learning Pathway</Text>
          <Text style={[styles.subtitle, { color: palette.textSecondary }]}>
            Concept-level mastery tracking, curriculum-grounded lessons, and offline SQLite
            practice.
          </Text>
        </View>

        {/* Offline sync banner */}
        {pendingCount > 0 ? (
          <AppCard style={[styles.syncCard, { backgroundColor: palette.warningSoft }]}>
            <View style={styles.rowBetween}>
              <View style={{ flex: 1 }}>
                <Text style={[styles.syncTitle, { color: palette.textPrimary }]}>
                  {pendingCount} Quiz Submissions Cached Offline
                </Text>
                <Text style={[styles.syncSub, { color: palette.textSecondary }]}>
                  Device has local SQLite records pending cloud sync.
                </Text>
              </View>
              <AppButton
                label={syncing ? "Syncing..." : "Sync Now"}
                onPress={handleSync}
                loading={syncing}
                variant="primary"
                icon="sync"
              />
            </View>
          </AppCard>
        ) : null}

        {syncNotice ? (
          <AppCard style={{ backgroundColor: palette.primarySoft }}>
            <Text style={[styles.syncNotice, { color: palette.primary }]}>{syncNotice}</Text>
          </AppCard>
        ) : null}

        {dashQuery.isLoading ? (
          <ActivityIndicator size="large" color={palette.primary} />
        ) : dashQuery.isError ? (
          <AppCard>
            <Text style={{ color: palette.danger }}>
              {dashQuery.error instanceof Error
                ? dashQuery.error.message
                : "Could not load learning pathway."}
            </Text>
          </AppCard>
        ) : data ? (
          <>
            <View style={styles.statsRow}>
              <StatCard
                label="Overall Mastery"
                value={`${Math.round(data.overall_mastery * 100)}%`}
                icon="school"
                accentColor={
                  data.overall_mastery >= 0.75
                    ? palette.success
                    : data.overall_mastery >= 0.55
                      ? palette.warning
                      : palette.danger
                }
                subtitle={data.mastery_status.toUpperCase()}
              />
              <StatCard
                label="Weak Topics"
                value={data.weak_topics.length}
                icon="alert-decagram-outline"
                accentColor={data.weak_topics.length > 0 ? palette.warning : palette.success}
                subtitle="Needs remediation"
              />
            </View>

            {/* Mastery Bar Chart */}
            <BarChartCard
              title="Concept Mastery Profile"
              subtitle="Current proficiency level across topics"
              badgeText="Adaptive"
              maxValue={1}
              data={data.knowledge_graph.map((c) => ({
                label: c.name.split(" ")[0],
                value: c.mastery_score,
                displayValue: `${Math.round(c.mastery_score * 100)}%`,
                color:
                  c.mastery_score >= 0.75
                    ? palette.success
                    : c.mastery_score >= 0.55
                      ? palette.warning
                      : palette.danger,
              }))}
            />

            {/* Weak Concepts Card */}
            {data.weak_topics.length > 0 ? (
              <AppCard style={styles.card}>
                <View style={styles.rowBetween}>
                  <Text style={[styles.cardTitle, { color: palette.textPrimary }]}>
                    Weak Topics & Remediation
                  </Text>
                  <StatusBadge label="Priority" tone="warning" />
                </View>
                {data.weak_topics.map((t) => (
                  <View key={t.concept_id} style={[styles.weakItem, { borderColor: palette.border }]}>
                    <View style={{ flex: 1, gap: 2 }}>
                      <Text style={[styles.weakName, { color: palette.textPrimary }]}>
                        {t.name}
                      </Text>
                      <Text style={[styles.weakMeta, { color: palette.textSecondary }]}>
                        {t.subject_code} • Mastery: {Math.round(t.mastery_score * 100)}%
                        {t.prerequisites.length > 0
                          ? ` • Prereq: ${t.prerequisites.join(", ")}`
                          : ""}
                      </Text>
                    </View>
                    <AppButton
                      label="Practice Quiz"
                      onPress={() => router.push(`/(app)/learning/quiz/${t.concept_id}`)}
                      variant="secondary"
                      icon="head-question-outline"
                    />
                  </View>
                ))}
              </AppCard>
            ) : null}

            {/* Recommended Lessons */}
            <AppCard style={styles.card}>
              <Text style={[styles.cardTitle, { color: palette.textPrimary }]}>
                Recommended Lessons
              </Text>
              {data.recommended_lessons.map((l) => (
                <TouchableOpacity
                  key={l.id}
                  onPress={() => router.push(`/(app)/learning/lesson/${l.id}`)}
                >
                  <View style={[styles.lessonRow, { borderColor: palette.border }]}>
                    <View style={styles.lessonMain}>
                      <Text style={[styles.lessonTitle, { color: palette.textPrimary }]}>
                        {l.title}
                      </Text>
                      <Text style={[styles.lessonMeta, { color: palette.textSecondary }]}>
                        {l.subject} • ~{l.estimated_minutes} min • {l.reason}
                      </Text>
                    </View>
                    <StatusBadge label="Open" tone="primary" />
                  </View>
                </TouchableOpacity>
              ))}
            </AppCard>
          </>
        ) : null}
      </ScreenContainer>
    </RoleGuard>
  );
}

const styles = StyleSheet.create({
  header: { gap: spacing.xs },
  title: { fontSize: 24, fontWeight: "800" },
  subtitle: { fontSize: 13, lineHeight: 19 },
  syncCard: { padding: spacing.md },
  rowBetween: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: spacing.sm,
  },
  syncTitle: { fontSize: 14, fontWeight: "700" },
  syncSub: { fontSize: 12 },
  syncNotice: { fontSize: 13, fontWeight: "600" },
  statsRow: { flexDirection: "row", gap: spacing.sm },
  card: { gap: spacing.md },
  cardTitle: { fontSize: 16, fontWeight: "700" },
  weakItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingTop: spacing.xs + 2,
    borderTopWidth: 1,
    gap: spacing.sm,
  },
  weakName: { fontSize: 14, fontWeight: "700" },
  weakMeta: { fontSize: 12 },
  lessonRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingTop: spacing.xs + 2,
    borderTopWidth: 1,
    gap: spacing.sm,
  },
  lessonMain: { flex: 1, gap: 2 },
  lessonTitle: { fontSize: 14, fontWeight: "700" },
  lessonMeta: { fontSize: 12 },
});
