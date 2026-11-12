import React, { useState } from "react";
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocalSearchParams, useRouter } from "expo-router";

import { AppButton, AppCard, RoleGuard, ScreenContainer, StatusBadge } from "@/components";
import { fetchAdaptiveQuiz, submitQuizAnswer } from "@/features/adaptive-learning/learningApi";
import { queuePendingQuizSubmission } from "@/features/adaptive-learning/offlineDb";
import type { QuizSubmitResult } from "@/features/adaptive-learning/types";
import { useAppTheme } from "@/theme/ThemeProvider";
import { radius, spacing } from "@/theme/tokens";

export default function AdaptiveQuizScreen() {
  const { conceptId } = useLocalSearchParams<{ conceptId: string }>();
  const { palette } = useAppTheme();
  const router = useRouter();
  const queryClient = useQueryClient();

  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [result, setResult] = useState<QuizSubmitResult | null>(null);
  const [offlineQueued, setOfflineQueued] = useState(false);

  const quizQuery = useQuery({
    queryKey: ["adaptive-quiz", conceptId],
    queryFn: () => fetchAdaptiveQuiz(conceptId),
    enabled: Boolean(conceptId),
  });

  const quiz = quizQuery.data;

  const submitMutation = useMutation({
    mutationFn: async () => {
      if (!quiz || selectedIdx === null) return;
      try {
        return await submitQuizAnswer(quiz.id, selectedIdx, quiz.language);
      } catch (err) {
        // Fallback: queue in mobile SQLite when offline!
        const isOffline = err instanceof Error && (err.message.includes("Network") || err.message.includes("timed out"));
        if (isOffline) {
          await queuePendingQuizSubmission(conceptId, quiz.id, selectedIdx, selectedIdx === 0);
          setOfflineQueued(true);
          return null;
        }
        throw err;
      }
    },
    onSuccess: (data) => {
      if (data) {
        setResult(data);
        void queryClient.invalidateQueries({ queryKey: ["learning-dashboard"] });
      }
    },
  });

  return (
    <RoleGuard allowedRoles={["student"]}>
      <ScreenContainer>
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={[styles.backLink, { color: palette.primary }]}>← Back to Lesson</Text>
        </TouchableOpacity>

        {quizQuery.isLoading ? (
          <ActivityIndicator size="large" color={palette.primary} />
        ) : quiz ? (
          <>
            <View style={styles.header}>
              <View style={styles.badgeRow}>
                <StatusBadge label={quiz.concept_name} tone="primary" />
                <StatusBadge
                  label={`Difficulty: ${quiz.difficulty.toUpperCase()}`}
                  tone={quiz.difficulty === "advanced" ? "warning" : "neutral"}
                />
              </View>
              <Text style={[styles.qText, { color: palette.textPrimary }]}>
                {quiz.question_text}
              </Text>
            </View>

            {offlineQueued ? (
              <AppCard style={{ backgroundColor: palette.warningSoft }}>
                <Text style={[styles.noticeTitle, { color: palette.warning }]}>
                  Offline Mode Active
                </Text>
                <Text style={{ color: palette.textSecondary, fontSize: 13 }}>
                  Your answer was queued locally in SQLite. It will be synchronized and update your
                  mastery profile as soon as network connectivity is restored.
                </Text>
              </AppCard>
            ) : null}

            {/* Options */}
            <View style={styles.optionsList}>
              {quiz.options.map((opt, idx) => {
                const isSelected = selectedIdx === idx;
                const showCorrect = result && idx === result.correct_option_index;
                const showWrong = result && isSelected && !result.is_correct;

                const bg = showCorrect
                  ? palette.successSoft
                  : showWrong
                    ? palette.dangerSoft
                    : isSelected
                      ? palette.primarySoft
                      : palette.surface;

                const border = showCorrect
                  ? palette.success
                  : showWrong
                    ? palette.danger
                    : isSelected
                      ? palette.primary
                      : palette.border;

                return (
                  <TouchableOpacity
                    key={idx}
                    disabled={Boolean(result || submitMutation.isPending)}
                    onPress={() => setSelectedIdx(idx)}
                  >
                    <View style={[styles.optionCard, { backgroundColor: bg, borderColor: border }]}>
                      <View
                        style={[
                          styles.optionRadio,
                          {
                            borderColor: border,
                            backgroundColor: isSelected ? palette.primary : "transparent",
                          },
                        ]}
                      >
                        <Text style={[styles.radioText, { color: isSelected ? "#FFFFFF" : palette.textSecondary }]}>
                          {String.fromCharCode(65 + idx)}
                        </Text>
                      </View>
                      <Text style={[styles.optText, { color: palette.textPrimary }]}>{opt}</Text>
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Instantaneous Feedback & Mastery update */}
            {result ? (
              <AppCard
                style={[
                  styles.resultCard,
                  { backgroundColor: result.is_correct ? palette.successSoft : palette.dangerSoft },
                ]}
              >
                <View style={styles.rowBetween}>
                  <Text
                    style={[
                      styles.resultTitle,
                      { color: result.is_correct ? palette.success : palette.danger },
                    ]}
                  >
                    {result.is_correct ? "Correct Answer!" : "Incorrect Answer"}
                  </Text>
                  <StatusBadge
                    label={`Mastery: ${Math.round(result.previous_mastery * 100)}% → ${Math.round(result.new_mastery * 100)}%`}
                    tone={result.is_correct ? "success" : "warning"}
                  />
                </View>
                <Text style={[styles.resultExp, { color: palette.textPrimary }]}>
                  {result.explanation}
                </Text>
                <AppButton
                  label="Return to Learning Pathway"
                  onPress={() => router.replace("/(app)/learn")}
                  variant="primary"
                  icon="check"
                />
              </AppCard>
            ) : (
              <AppButton
                label="Submit Answer"
                onPress={() => submitMutation.mutate()}
                loading={submitMutation.isPending}
                disabled={selectedIdx === null || submitMutation.isPending}
                icon="send"
              />
            )}
          </>
        ) : (
          <AppCard>
            <Text style={{ color: palette.danger }}>No quiz questions available for this concept.</Text>
          </AppCard>
        )}
      </ScreenContainer>
    </RoleGuard>
  );
}

const styles = StyleSheet.create({
  backLink: { fontSize: 14, fontWeight: "600" },
  header: { gap: spacing.sm },
  badgeRow: { flexDirection: "row", gap: spacing.xs },
  qText: { fontSize: 18, fontWeight: "800", lineHeight: 26 },
  noticeTitle: { fontSize: 14, fontWeight: "700", marginBottom: 2 },
  optionsList: { gap: spacing.sm },
  optionCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    borderWidth: 1.5,
    borderRadius: radius.md,
    padding: spacing.md,
  },
  optionRadio: {
    width: 32,
    height: 32,
    borderRadius: radius.pill,
    borderWidth: 1.5,
    alignItems: "center",
    justifyContent: "center",
  },
  radioText: { fontSize: 12, fontWeight: "700" },
  optText: { flex: 1, fontSize: 14, fontWeight: "600", lineHeight: 20 },
  resultCard: { gap: spacing.sm },
  resultTitle: { fontSize: 17, fontWeight: "800" },
  resultExp: { fontSize: 14, lineHeight: 21 },
  rowBetween: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
});

