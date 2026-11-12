import React from "react";
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useQuery } from "@tanstack/react-query";
import { useRouter } from "expo-router";

import { AppCard, BarChartCard, RoleGuard, ScreenContainer, StatusBadge } from "@/components";
import { fetchModelEvaluation } from "@/features/dropout-prediction/dropoutApi";
import { useAppTheme } from "@/theme/ThemeProvider";
import { spacing } from "@/theme/tokens";

export default function ModelEvaluationScreen() {
  const { palette } = useAppTheme();
  const router = useRouter();

  const evalQuery = useQuery({
    queryKey: ["model-evaluation"],
    queryFn: fetchModelEvaluation,
  });

  const data = evalQuery.data;

  return (
    <RoleGuard allowedRoles={["counselor", "teacher", "admin"]}>
      <ScreenContainer>
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={[styles.backLink, { color: palette.primary }]}>← Back</Text>
        </TouchableOpacity>

        <View style={styles.header}>
          <StatusBadge label="Reproducible ML Pipeline" tone="primary" />
          <Text style={[styles.title, { color: palette.textPrimary }]}>Model Evaluation & Comparison</Text>
          <Text style={[styles.subtitle, { color: palette.textSecondary }]}>
            Rigorous cross-model evaluation comparing Logistic Regression baseline against Random
            Forest and Gradient Boosting without target leakage.
          </Text>
        </View>

        {evalQuery.isLoading ? (
          <ActivityIndicator size="large" color={palette.primary} />
        ) : data ? (
          <>
            <BarChartCard
              title="ROC-AUC Across Models"
              subtitle="Discriminative performance on retention prediction"
              badgeText="Benchmark"
              maxValue={1}
              data={data.metrics.map((m) => ({
                label: m.model_name.split(" ")[0],
                value: m.roc_auc,
                displayValue: `${(m.roc_auc * 100).toFixed(1)}%`,
                color: palette.primary,
              }))}
            />

            {data.metrics.map((m) => (
              <AppCard key={m.model_name} style={styles.card}>
                <View style={styles.rowBetween}>
                  <Text style={[styles.modelName, { color: palette.textPrimary }]}>{m.model_name}</Text>
                  <StatusBadge label={`F1: ${(m.f1_score * 100).toFixed(1)}%`} tone="success" />
                </View>
                <View style={styles.metricsGrid}>
                  <Text style={[styles.gridItem, { color: palette.textSecondary }]}>
                    Accuracy: {(m.accuracy * 100).toFixed(1)}%
                  </Text>
                  <Text style={[styles.gridItem, { color: palette.textSecondary }]}>
                    Precision: {(m.precision * 100).toFixed(1)}%
                  </Text>
                  <Text style={[styles.gridItem, { color: palette.textSecondary }]}>
                    Recall: {(m.recall * 100).toFixed(1)}%
                  </Text>
                  <Text style={[styles.gridItem, { color: palette.textSecondary }]}>
                    PR-AUC: {(m.pr_auc * 100).toFixed(1)}%
                  </Text>
                </View>
              </AppCard>
            ))}
          </>
        ) : null}
      </ScreenContainer>
    </RoleGuard>
  );
}

const styles = StyleSheet.create({
  backLink: { fontSize: 14, fontWeight: "600" },
  header: { gap: spacing.xs },
  title: { fontSize: 24, fontWeight: "800" },
  subtitle: { fontSize: 13, lineHeight: 19 },
  card: { gap: spacing.sm },
  rowBetween: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  modelName: { fontSize: 15, fontWeight: "700" },
  metricsGrid: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  gridItem: { fontSize: 12, fontWeight: "600", minWidth: "45%" },
});

