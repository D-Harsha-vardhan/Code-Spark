import React, { useState } from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useRouter } from "expo-router";

import {
  AppButton,
  AppCard,
  BarChartCard,
  RoleGuard,
  ScreenContainer,
  StatCard,
  StatusBadge,
} from "@/components";
import { runGradingBenchmark } from "@/features/grading/gradingApi";
import type { BenchmarkResponse } from "@/features/grading/types";
import { useAppTheme } from "@/theme/ThemeProvider";
import { spacing } from "@/theme/tokens";

const SAMPLE_BENCHMARKS = [
  {
    question_number: 1,
    reference_ocr_text: "Memoization is top-down recursion with caching.",
    predicted_ocr_text: "Memoization is top-down recursion with caching.",
    student_answer:
      "Memoization is a top-down strategy that stores answers to subproblems in a cache.",
    reference_answer: "Memoization uses top-down recursion with caching for subproblems.",
    expected_concepts: ["top-down", "caching", "subproblems"],
    max_marks: 5,
    human_marks: 4.5,
  },
  {
    question_number: 2,
    reference_ocr_text: "Tabulation fills an array bottom-up iteratively.",
    predicted_ocr_text: "Tabulation fills an array bottom-up iterativly.",
    student_answer: "Tabulation is an iterative bottom-up technique filling an array table.",
    reference_answer: "Tabulation iteratively solves subproblems bottom-up in a DP table.",
    expected_concepts: ["bottom-up", "iterative", "table"],
    max_marks: 5,
    human_marks: 5.0,
  },
  {
    question_number: 3,
    reference_ocr_text: "Time complexity is O(V+E) for BFS graph traversal.",
    predicted_ocr_text: "Time complexity is O(V+E) for BFS graph traversal.",
    student_answer: "BFS visits vertices and edges so it runs in O(V+E).",
    reference_answer: "Breadth-first search traverses vertices and edges in O(V + E) time.",
    expected_concepts: ["O(V+E)", "vertices", "edges"],
    max_marks: 5,
    human_marks: 4.0,
  },
];

export default function BenchmarkScreen() {
  const { palette } = useAppTheme();
  const router = useRouter();
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<BenchmarkResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleRun = async () => {
    setError(null);
    setRunning(true);
    try {
      const res = await runGradingBenchmark({
        tolerance_marks: 0.5,
        samples: SAMPLE_BENCHMARKS,
      });
      setResult(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Benchmark failed.");
    } finally {
      setRunning(false);
    }
  };

  return (
    <RoleGuard allowedRoles={["teacher", "admin"]}>
      <ScreenContainer>
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={[styles.backLink, { color: palette.primary }]}>← Back to Grading</Text>
        </TouchableOpacity>

        <View style={styles.header}>
          <StatusBadge label="Human-Graded Benchmark • PS2 Evaluation" tone="primary" />
          <Text style={[styles.title, { color: palette.textPrimary }]}>
            AI Grading Benchmark
          </Text>
          <Text style={[styles.subtitle, { color: palette.textSecondary }]}>
            Measure Mean Absolute Grading Error (MAE), human-grade agreement rate, and OCR
            Character Error Rate (CER) on calibrated reference answers without fabricated metrics.
          </Text>
        </View>

        <AppCard style={styles.card}>
          <Text style={[styles.cardTitle, { color: palette.textPrimary }]}>
            Standard Reference Dataset
          </Text>
          <Text style={[styles.meta, { color: palette.textSecondary }]}>
            Evaluates 3 benchmark subjective responses across Algorithms concepts with known
            human-graded marks and ground-truth OCR text.
          </Text>
          {error ? <Text style={[styles.error, { color: palette.danger }]}>{error}</Text> : null}
          <AppButton
            label={running ? "Evaluating Samples..." : "Run Reference Benchmark"}
            onPress={handleRun}
            loading={running}
            disabled={running}
            icon="play-circle-outline"
          />
        </AppCard>

        {result ? (
          <>
            <View style={styles.statsRow}>
              <StatCard
                label="Mean Abs Error (MAE)"
                value={`${result.mean_absolute_grading_error}`}
                icon="scale-balance"
                accentColor={palette.primary}
                subtitle="Marks difference"
              />
              <StatCard
                label="Human Agreement"
                value={`${Math.round(result.human_agreement_rate * 100)}%`}
                icon="account-check-outline"
                accentColor={palette.success}
                subtitle="±0.5 mark tolerance"
              />
            </View>

            {result.ocr_character_error_rate !== null &&
              result.ocr_character_error_rate !== undefined ? (
              <StatCard
                label="OCR Character Error Rate (CER)"
                value={`${(result.ocr_character_error_rate * 100).toFixed(2)}%`}
                icon="text-recognition"
                accentColor={palette.accent}
                subtitle="Levenshtein distance"
              />
            ) : null}

            <BarChartCard
              title="Per-Question Grading Delta"
              subtitle="Comparison of human vs suggested marks"
              badgeText="Benchmark"
              maxValue={5}
              data={result.question_results.map((q) => ({
                label: `Q${q.question_number}`,
                value: q.suggested_marks,
                displayValue: `${q.suggested_marks}/${q.human_marks}`,
                color: q.within_tolerance ? palette.success : palette.warning,
              }))}
            />

            <AppCard style={styles.card}>
              <Text style={[styles.cardTitle, { color: palette.textPrimary }]}>
                Question-Wise Results
              </Text>
              {result.question_results.map((q) => (
                <View key={q.question_number} style={[styles.row, { borderColor: palette.border }]}>
                  <View style={styles.rowMain}>
                    <Text style={[styles.rowTitle, { color: palette.textPrimary }]}>
                      Question {q.question_number}
                    </Text>
                    <Text style={[styles.rowSub, { color: palette.textSecondary }]}>
                      Human: {q.human_marks} pts • Suggested: {q.suggested_marks} pts • Absolute
                      Error: {q.absolute_error} pts
                    </Text>
                  </View>
                  <StatusBadge
                    label={q.within_tolerance ? "Aligned" : "Delta > 0.5"}
                    tone={q.within_tolerance ? "success" : "warning"}
                  />
                </View>
              ))}
            </AppCard>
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
  cardTitle: { fontSize: 16, fontWeight: "700" },
  meta: { fontSize: 13, lineHeight: 19 },
  error: { fontSize: 13, fontWeight: "600" },
  statsRow: { flexDirection: "row", gap: spacing.sm },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingTop: spacing.xs + 2,
    borderTopWidth: 1,
    gap: spacing.sm,
  },
  rowMain: { flex: 1, gap: 2 },
  rowTitle: { fontSize: 14, fontWeight: "700" },
  rowSub: { fontSize: 12 },
});

