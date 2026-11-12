import React, { useState } from "react";
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { TextInput } from "react-native-paper";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocalSearchParams, useRouter } from "expo-router";

import {
  AppButton,
  AppCard,
  ProgressBar,
  RoleGuard,
  ScreenContainer,
  StatCard,
  StatusBadge,
} from "@/components";
import { createIntervention, fetchStudentRiskExplanation } from "@/features/dropout-prediction/dropoutApi";
import { useAppTheme } from "@/theme/ThemeProvider";
import { spacing } from "@/theme/tokens";

export default function StudentRiskDetailScreen() {
  const { studentId } = useLocalSearchParams<{ studentId: string }>();
  const { palette } = useAppTheme();
  const router = useRouter();
  const queryClient = useQueryClient();

  const [showSchedule, setShowSchedule] = useState(false);
  const [planTitle, setPlanTitle] = useState("Academic & Attendance Follow-up");
  const [planDesc, setPlanDesc] = useState("One-on-one advising session to review coursework and attendance barriers.");
  const [planDate, setPlanDate] = useState("2026-11-20");
  const [planNotice, setPlanNotice] = useState<string | null>(null);

  const riskQuery = useQuery({
    queryKey: ["student-risk-explanation", studentId],
    queryFn: () => fetchStudentRiskExplanation(studentId),
    enabled: Boolean(studentId),
  });

  const pred = riskQuery.data;

  const interventionMutation = useMutation({
    mutationFn: () =>
      createIntervention({
        student_profile_id: studentId,
        priority: pred?.risk_category === "High" ? "High" : "Moderate",
        title: planTitle,
        description: planDesc,
        scheduled_date: planDate,
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["counselor-interventions"] });
      setPlanNotice("Intervention scheduled and logged to counselor queue!");
      setShowSchedule(false);
    },
  });

  return (
    <RoleGuard allowedRoles={["counselor", "teacher", "admin"]}>
      <ScreenContainer>
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={[styles.backLink, { color: palette.primary }]}>← Back to Monitoring</Text>
        </TouchableOpacity>

        {/* Ethical AI Notice */}
        <AppCard style={[styles.ethicalBanner, { backgroundColor: palette.primarySoft }]}>
          <Text style={[styles.ethicalTitle, { color: palette.primary }]}>
            Probabilistic Guidance Notice
          </Text>
          <Text style={[styles.ethicalBody, { color: palette.textSecondary }]}>
            Predictions represent statistical risk probabilities calculated from historical patterns.
            They are not certain outcomes and must never be used to label, restrict, or penalize students.
          </Text>
        </AppCard>

        {riskQuery.isLoading ? (
          <ActivityIndicator size="large" color={palette.primary} />
        ) : pred ? (
          <>
            <View style={styles.header}>
              <View style={styles.badgeRow}>
                <StatusBadge
                  label={`Risk Category: ${pred.risk_category.toUpperCase()}`}
                  tone={
                    pred.risk_category === "High"
                      ? "danger"
                      : pred.risk_category === "Moderate"
                        ? "warning"
                        : "success"
                  }
                />
                <StatusBadge label="Synthetic Demonstration" tone="neutral" />
              </View>
              <Text style={[styles.title, { color: palette.textPrimary }]}>
                Risk Probability: {Math.round(pred.risk_probability * 100)}%
              </Text>
              <Text style={[styles.meta, { color: palette.textSecondary }]}>
                Model: {pred.model_name} • Evaluated on{" "}
                {new Date(pred.prediction_timestamp).toLocaleDateString()}
              </Text>
            </View>

            {/* SHAP Factor Attribution */}
            <AppCard style={styles.card}>
              <Text style={[styles.cardTitle, { color: palette.textPrimary }]}>
                SHAP Explainability Drivers
              </Text>
              <Text style={[styles.cardSub, { color: palette.textSecondary }]}>
                Feature impacts showing what pushed risk higher (+) or protected the student (-):
              </Text>

              {pred.shap_contributors.map((item) => {
                const isRisk = item.impact_direction === "increases_risk";
                return (
                  <View key={item.feature} style={styles.shapItem}>
                    <View style={styles.rowBetween}>
                      <Text style={[styles.featName, { color: palette.textPrimary }]}>
                        {item.feature} ({item.value})
                      </Text>
                      <StatusBadge
                        label={isRisk ? `+${item.importance} Risk` : `-${item.importance} Protective`}
                        tone={isRisk ? "danger" : "success"}
                      />
                    </View>
                    <ProgressBar
                      progress={Math.min(1, item.importance / 1.5)}
                      color={isRisk ? palette.danger : palette.success}
                    />
                    <Text style={[styles.featDesc, { color: palette.textSecondary }]}>
                      {item.description}
                    </Text>
                  </View>
                );
              })}
            </AppCard>

            {/* Suggested Intervention */}
            <AppCard style={[styles.card, { backgroundColor: palette.surfaceElevated }]}>
              <Text style={[styles.cardTitle, { color: palette.textPrimary }]}>
                Recommended Action
              </Text>
              <Text style={[styles.interventionText, { color: palette.textPrimary }]}>
                {pred.suggested_intervention}
              </Text>
              {planNotice ? (
                <Text style={{ color: palette.success, fontWeight: "700" }}>{planNotice}</Text>
              ) : null}
              <AppButton
                label={showSchedule ? "Cancel Form" : "Schedule Intervention"}
                onPress={() => setShowSchedule((v) => !v)}
                variant="primary"
                icon="calendar-plus"
              />
            </AppCard>

            {showSchedule ? (
              <AppCard style={styles.card}>
                <Text style={[styles.cardTitle, { color: palette.textPrimary }]}>
                  Schedule Follow-up Plan
                </Text>
                <TextInput label="Plan Title" value={planTitle} onChangeText={setPlanTitle} mode="outlined" />
                <TextInput
                  label="Description / Objective"
                  value={planDesc}
                  onChangeText={setPlanDesc}
                  multiline
                  mode="outlined"
                />
                <TextInput
                  label="Target Date (YYYY-MM-DD)"
                  value={planDate}
                  onChangeText={setPlanDate}
                  mode="outlined"
                />
                <AppButton
                  label="Confirm Intervention"
                  onPress={() => interventionMutation.mutate()}
                  loading={interventionMutation.isPending}
                  icon="check"
                />
              </AppCard>
            ) : null}
          </>
        ) : null}
      </ScreenContainer>
    </RoleGuard>
  );
}

const styles = StyleSheet.create({
  backLink: { fontSize: 14, fontWeight: "600" },
  ethicalBanner: { gap: 4, padding: spacing.md },
  ethicalTitle: { fontSize: 14, fontWeight: "800" },
  ethicalBody: { fontSize: 12, lineHeight: 18 },
  header: { gap: spacing.xs },
  badgeRow: { flexDirection: "row", flexWrap: "wrap", gap: spacing.xs },
  title: { fontSize: 24, fontWeight: "800" },
  meta: { fontSize: 12 },
  card: { gap: spacing.md },
  cardTitle: { fontSize: 16, fontWeight: "700" },
  cardSub: { fontSize: 13, lineHeight: 18 },
  shapItem: { gap: 4, paddingTop: spacing.xs },
  rowBetween: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  featName: { fontSize: 13, fontWeight: "700" },
  featDesc: { fontSize: 12, lineHeight: 17 },
  interventionText: { fontSize: 14, lineHeight: 21 },
});

