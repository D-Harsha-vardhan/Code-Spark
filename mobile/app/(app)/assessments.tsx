import React from "react";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import { useQuery } from "@tanstack/react-query";
import { useRouter } from "expo-router";

import {
  AppButton,
  AppCard,
  EmptyState,
  ProgressBar,
  RoleGuard,
  ScreenContainer,
  StatusBadge,
} from "@/components";
import { fetchStudentRecords, listAssessments } from "@/features/grading/gradingApi";
import { useAuthStore } from "@/store/useAuthStore";
import { useAppTheme } from "@/theme/ThemeProvider";
import { spacing } from "@/theme/tokens";

export default function AssessmentsScreen() {
  const { palette } = useAppTheme();
  const router = useRouter();
  const user = useAuthStore((s) => s.user);

  const studentRecordsQuery = useQuery({
    queryKey: ["student-records"],
    queryFn: fetchStudentRecords,
    enabled: user?.role === "student",
  });

  const teacherAssessmentsQuery = useQuery({
    queryKey: ["grading-assessments"],
    queryFn: listAssessments,
    enabled: user?.role === "teacher" || user?.role === "admin",
  });

  return (
    <RoleGuard allowedRoles={["student", "teacher", "admin"]}>
      <ScreenContainer>
        <View style={styles.header}>
          <StatusBadge
            label={user?.role === "student" ? "My Approved Results" : "Assessment Management"}
            tone="primary"
          />
          <Text style={[styles.title, { color: palette.textPrimary }]}>Assessments</Text>
          <Text style={[styles.subtitle, { color: palette.textSecondary }]}>
            {user?.role === "student"
              ? "Official grades approved by your instructor, tied to your academic record."
              : "Review active subjective exams and manage grading workflows."}
          </Text>
        </View>

        {user?.role === "student" ? (
          studentRecordsQuery.isLoading ? (
            <ActivityIndicator size="large" color={palette.primary} />
          ) : (studentRecordsQuery.data ?? []).length === 0 ? (
            <EmptyState
              icon="clipboard-text-clock-outline"
              title="No Published Grades Yet"
              description="When your instructor reviews and approves your subjective answer sheets, your official grades will appear here."
            />
          ) : (
            (studentRecordsQuery.data ?? []).map((r) => {
              const ratio = r.max_score > 0 ? r.score / r.max_score : 0;
              return (
                <AppCard key={r.id} style={styles.card}>
                  <View style={styles.row}>
                    <Text style={[styles.cardTitle, { color: palette.textPrimary }]}>
                      {r.assessment_title}
                    </Text>
                    <StatusBadge
                      label={`${r.score} / ${r.max_score} pts`}
                      tone={ratio >= 0.75 ? "success" : ratio >= 0.5 ? "warning" : "danger"}
                    />
                  </View>
                  <Text style={[styles.cardMeta, { color: palette.textSecondary }]}>
                    Subject: {r.subject} • Published on{" "}
                    {new Date(r.published_at).toLocaleDateString()}
                  </Text>
                  <ProgressBar
                    progress={ratio}
                    valueText={`${Math.round(ratio * 100)}%`}
                    color={ratio >= 0.75 ? palette.success : palette.warning}
                  />
                </AppCard>
              );
            })
          )
        ) : (
          <>
            <AppButton
              label="Open Intelligent Grading Workspace"
              onPress={() => router.replace("/(app)/grading")}
              icon="file-document-edit-outline"
            />
            {teacherAssessmentsQuery.isLoading ? (
              <ActivityIndicator size="large" color={palette.primary} />
            ) : (teacherAssessmentsQuery.data ?? []).map((a) => (
              <AppCard key={a.id} style={styles.card}>
                <View style={styles.row}>
                  <Text style={[styles.cardTitle, { color: palette.textPrimary }]}>{a.title}</Text>
                  <StatusBadge label={`${a.total_marks} pts`} tone="primary" />
                </View>
                <Text style={[styles.cardMeta, { color: palette.textSecondary }]}>
                  {a.class_code} • {a.subject}
                </Text>
                <AppButton
                  label="View Submissions & Upload Sheets"
                  onPress={() => router.push(`/(app)/grading/${a.id}`)}
                  variant="secondary"
                />
              </AppCard>
            ))}
          </>
        )}
      </ScreenContainer>
    </RoleGuard>
  );
}

const styles = StyleSheet.create({
  header: { gap: spacing.xs },
  title: { fontSize: 24, fontWeight: "800" },
  subtitle: { fontSize: 13, lineHeight: 19 },
  card: { gap: spacing.sm },
  row: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: spacing.sm },
  cardTitle: { fontSize: 16, fontWeight: "700", flex: 1 },
  cardMeta: { fontSize: 12 },
});
