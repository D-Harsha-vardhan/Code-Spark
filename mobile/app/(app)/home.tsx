import React from "react";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import { useQuery } from "@tanstack/react-query";

import { AppButton, AppCard, ScreenContainer } from "@/components";
import { fetchDashboardSummary } from "@/features/authentication/authApi";
import { CounselorHomeView } from "@/features/counselor/CounselorHomeView";
import { AdminOverviewView } from "@/features/profile/AdminOverviewView";
import { StudentHomeView } from "@/features/student/StudentHomeView";
import { TeacherHomeView } from "@/features/teacher/TeacherHomeView";
import { useAuthStore } from "@/store/useAuthStore";
import { useAppTheme } from "@/theme/ThemeProvider";
import { spacing } from "@/theme/tokens";

export default function HomeScreen() {
  const user = useAuthStore((s) => s.user);
  const { palette } = useAppTheme();

  const summaryQuery = useQuery({
    queryKey: ["dashboard-summary", user?.id, user?.role],
    queryFn: fetchDashboardSummary,
    enabled: Boolean(user),
  });

  if (!user) return null;

  return (
    <ScreenContainer>
      {summaryQuery.isLoading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={palette.primary} />
          <Text style={{ color: palette.textSecondary }}>Loading workspace...</Text>
        </View>
      ) : summaryQuery.isError ? (
        <AppCard style={styles.errorCard}>
          <Text style={[styles.errorTitle, { color: palette.danger }]}>
            Could not refresh dashboard
          </Text>
          <Text style={{ color: palette.textSecondary }}>
            {summaryQuery.error instanceof Error
              ? summaryQuery.error.message
              : "Backend unreachable"}
          </Text>
          <AppButton label="Retry" onPress={() => summaryQuery.refetch()} variant="secondary" />
        </AppCard>
      ) : null}

      {user.role === "student" ? (
        <StudentHomeView user={user} summary={summaryQuery.data} />
      ) : user.role === "teacher" ? (
        <TeacherHomeView user={user} summary={summaryQuery.data} />
      ) : user.role === "counselor" ? (
        <CounselorHomeView user={user} summary={summaryQuery.data} />
      ) : (
        <AdminOverviewView user={user} summary={summaryQuery.data} />
      )}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  center: {
    alignItems: "center",
    gap: spacing.sm,
    paddingVertical: spacing.lg,
  },
  errorCard: {
    gap: spacing.sm,
  },
  errorTitle: {
    fontSize: 15,
    fontWeight: "700",
  },
});

