import React, { useMemo, useState } from "react";
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useQuery } from "@tanstack/react-query";
import { useRouter } from "expo-router";

import {
  AppButton,
  AppCard,
  EmptyState,
  RoleGuard,
  ScreenContainer,
  SearchFilterBar,
  StatusBadge,
} from "@/components";
import { listAssessments } from "@/features/grading/gradingApi";
import { useAppTheme } from "@/theme/ThemeProvider";
import { spacing } from "@/theme/tokens";

export default function GradingHomeScreen() {
  const { palette } = useAppTheme();
  const router = useRouter();
  const [query, setQuery] = useState("");

  const assessmentsQuery = useQuery({
    queryKey: ["grading-assessments"],
    queryFn: listAssessments,
  });

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (assessmentsQuery.data ?? []).filter(
      (a) =>
        !q ||
        a.title.toLowerCase().includes(q) ||
        a.subject.toLowerCase().includes(q) ||
        a.class_code.toLowerCase().includes(q)
    );
  }, [assessmentsQuery.data, query]);

  return (
    <RoleGuard allowedRoles={["teacher", "admin"]}>
      <ScreenContainer>
        <View style={styles.header}>
          <StatusBadge label="Intelligent Grading • PS2" tone="primary" />
          <Text style={[styles.title, { color: palette.textPrimary }]}>
            Subjective Assessments
          </Text>
          <Text style={[styles.subtitle, { color: palette.textSecondary }]}>
            Create rubrics, upload handwritten or PDF answer sheets, and approve suggested marks.
          </Text>
        </View>

        <View style={styles.actionsRow}>
          <AppButton
            label="New Assessment"
            onPress={() => router.push("/(app)/grading/create")}
            icon="plus"
            style={styles.flexBtn}
          />
          <AppButton
            label="Benchmark"
            onPress={() => router.push("/(app)/grading/benchmark")}
            variant="secondary"
            icon="chart-bell-curve-cumulative"
            style={styles.flexBtn}
          />
        </View>

        <SearchFilterBar
          query={query}
          onChangeQuery={setQuery}
          placeholder="Search assessments by title, subject, or class..."
        />

        {assessmentsQuery.isLoading ? (
          <ActivityIndicator size="large" color={palette.primary} />
        ) : assessmentsQuery.isError ? (
          <AppCard>
            <Text style={{ color: palette.danger }}>
              {assessmentsQuery.error instanceof Error
                ? assessmentsQuery.error.message
                : "Could not load assessments."}
            </Text>
          </AppCard>
        ) : filtered.length === 0 ? (
          <EmptyState
            icon="file-document-edit-outline"
            title="No Assessments Yet"
            description="Create your first subjective assessment and define a marking rubric."
            actionLabel="Create Assessment"
            onAction={() => router.push("/(app)/grading/create")}
          />
        ) : (
          filtered.map((a) => (
            <TouchableOpacity
              key={a.id}
              onPress={() => router.push(`/(app)/grading/${a.id}`)}
            >
              <AppCard style={styles.card}>
                <View style={styles.row}>
                  <Text style={[styles.cardTitle, { color: palette.textPrimary }]}>{a.title}</Text>
                  <StatusBadge label={`${a.total_marks} pts`} tone="primary" />
                </View>
                <Text style={[styles.cardMeta, { color: palette.textSecondary }]}>
                  {a.class_code} • {a.subject} • {a.questions.length} question(s)
                </Text>
              </AppCard>
            </TouchableOpacity>
          ))
        )}
      </ScreenContainer>
    </RoleGuard>
  );
}

const styles = StyleSheet.create({
  header: { gap: spacing.xs },
  title: { fontSize: 24, fontWeight: "800" },
  subtitle: { fontSize: 13, lineHeight: 19 },
  actionsRow: { flexDirection: "row", gap: spacing.sm },
  flexBtn: { flex: 1 },
  card: { gap: spacing.xs },
  row: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: spacing.sm },
  cardTitle: { fontSize: 16, fontWeight: "700", flex: 1 },
  cardMeta: { fontSize: 12 },
});
