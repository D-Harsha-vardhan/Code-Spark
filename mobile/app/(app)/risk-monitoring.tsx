import React, { useMemo, useState } from "react";
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useQuery } from "@tanstack/react-query";
import { useRouter } from "expo-router";

import {
  AppButton,
  AppCard,
  BarChartCard,
  RoleGuard,
  ScreenContainer,
  SearchFilterBar,
  StatusBadge,
} from "@/components";
import { fetchCohortOverview } from "@/features/dropout-prediction/dropoutApi";
import { useAppTheme } from "@/theme/ThemeProvider";
import { spacing } from "@/theme/tokens";

const RISK_FILTERS = ["All", "High", "Moderate", "Low"];

export default function RiskMonitoringScreen() {
  const { palette } = useAppTheme();
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("All");

  const cohortQuery = useQuery({
    queryKey: ["cohort-overview"],
    queryFn: fetchCohortOverview,
  });

  const data = cohortQuery.data;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (data?.students ?? []).filter((s) => {
      const matchCat = filter === "All" || s.latest_risk_category === filter;
      const matchText = !q || s.student_name.toLowerCase().includes(q);
      return matchCat && matchText;
    });
  }, [data?.students, query, filter]);

  return (
    <RoleGuard allowedRoles={["counselor", "teacher", "admin"]}>
      <ScreenContainer>
        <View style={styles.header}>
          <View style={styles.badgeRow}>
            <StatusBadge label="Early Dropout Prediction • PS3" tone="primary" />
            <StatusBadge label="Synthetic Demonstration Data" tone="warning" />
          </View>
          <Text style={[styles.title, { color: palette.textPrimary }]}>Cohort Retention Monitoring</Text>
          <Text style={[styles.subtitle, { color: palette.textSecondary }]}>
            Explainable SHAP feature attribution identifies retention risks early. Outputs are
            probabilistic guidance to support human outreach, never automated penalties.
          </Text>
        </View>

        <AppButton
          label="Model Comparison & Evaluation Metrics"
          onPress={() => router.push("/(app)/dropout/model-eval")}
          variant="outline"
          icon="chart-timeline-variant-shimmer"
        />

        {cohortQuery.isLoading ? (
          <ActivityIndicator size="large" color={palette.primary} />
        ) : cohortQuery.isError ? (
          <AppCard>
            <Text style={{ color: palette.danger }}>
              {cohortQuery.error instanceof Error
                ? cohortQuery.error.message
                : "Could not load cohort data."}
            </Text>
          </AppCard>
        ) : data ? (
          <>
            {/* Risk Distribution Chart */}
            <BarChartCard
              title="Cohort Risk Distribution"
              subtitle={`${data.cohort_name} • ${data.total_students} active students`}
              badgeText="Synthetic Demo"
              data={[
                {
                  label: "High",
                  value: data.distribution.High || 0,
                  displayValue: `${data.distribution.High || 0} students`,
                  color: palette.danger,
                },
                {
                  label: "Moderate",
                  value: data.distribution.Moderate || 0,
                  displayValue: `${data.distribution.Moderate || 0} students`,
                  color: palette.warning,
                },
                {
                  label: "Low",
                  value: data.distribution.Low || 0,
                  displayValue: `${data.distribution.Low || 0} students`,
                  color: palette.success,
                },
              ]}
            />

            <SearchFilterBar
              query={query}
              onChangeQuery={setQuery}
              placeholder="Search student by name..."
              filters={RISK_FILTERS}
              selectedFilter={filter}
              onSelectFilter={setFilter}
            />

            {filtered.map((st) => {
              const tone =
                st.latest_risk_category === "High"
                  ? "danger"
                  : st.latest_risk_category === "Moderate"
                    ? "warning"
                    : "success";

              return (
                <TouchableOpacity
                  key={st.id}
                  onPress={() => router.push(`/(app)/dropout/${st.id}`)}
                >
                  <AppCard style={styles.studentCard}>
                    <View style={styles.rowBetween}>
                      <View style={{ flex: 1, gap: 2 }}>
                        <Text style={[styles.name, { color: palette.textPrimary }]}>
                          {st.student_name}
                        </Text>
                        <Text style={[styles.subText, { color: palette.textSecondary }]}>
                          Attendance: {Math.round(st.attendance_rate * 100)}% • Assessments:{" "}
                          {Math.round(st.average_assessment_score * 100)}% • GPA: {st.previous_gpa}
                        </Text>
                      </View>
                      <StatusBadge
                        label={`${st.latest_risk_category} (${Math.round(st.latest_risk_probability * 100)}%)`}
                        tone={tone}
                      />
                    </View>
                    <Text style={[styles.factorText, { color: palette.textSecondary }]}>
                      Primary Factor: {st.primary_factor}
                    </Text>
                  </AppCard>
                </TouchableOpacity>
              );
            })}
          </>
        ) : null}
      </ScreenContainer>
    </RoleGuard>
  );
}

const styles = StyleSheet.create({
  header: { gap: spacing.xs },
  badgeRow: { flexDirection: "row", flexWrap: "wrap", gap: spacing.xs },
  title: { fontSize: 24, fontWeight: "800" },
  subtitle: { fontSize: 13, lineHeight: 19 },
  studentCard: { gap: spacing.xs },
  rowBetween: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: spacing.sm,
  },
  name: { fontSize: 15, fontWeight: "700" },
  subText: { fontSize: 12 },
  factorText: { fontSize: 12, fontStyle: "italic", lineHeight: 17 },
});
