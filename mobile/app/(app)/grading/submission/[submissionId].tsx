import React, { useEffect, useState } from "react";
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
  StatusBadge,
} from "@/components";
import {
  approveSubmission,
  evaluateSubmission,
  getSubmission,
  processSubmissionOcr,
  updateExtractedAnswers,
} from "@/features/grading/gradingApi";
import { useAppTheme } from "@/theme/ThemeProvider";
import { radius, spacing } from "@/theme/tokens";

export default function SubmissionGradingScreen() {
  const { submissionId } = useLocalSearchParams<{ submissionId: string }>();
  const { palette } = useAppTheme();
  const router = useRouter();
  const queryClient = useQueryClient();

  const [extractedAnswers, setExtractedAnswers] = useState<Record<string, string>>({});
  const [approvedMarks, setApprovedMarks] = useState<Record<string, string>>({});
  const [teacherComments, setTeacherComments] = useState<Record<string, string>>({});
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);

  const subQuery = useQuery({
    queryKey: ["submission-detail", submissionId],
    queryFn: () => getSubmission(submissionId),
    enabled: Boolean(submissionId),
  });

  const sub = subQuery.data;

  useEffect(() => {
    if (!sub) return;
    const initialAnswers: Record<string, string> = {};
    const initialMarks: Record<string, string> = {};
    const initialComments: Record<string, string> = {};
    for (const ev of sub.evaluations) {
      initialAnswers[ev.question_id] = ev.extracted_answer;
      initialMarks[ev.question_id] = String(
        ev.approved_marks !== null && ev.approved_marks !== undefined
          ? ev.approved_marks
          : ev.suggested_marks
      );
      initialComments[ev.question_id] = ev.teacher_comment ?? "";
    }
    setExtractedAnswers(initialAnswers);
    setApprovedMarks(initialMarks);
    setTeacherComments(initialComments);
  }, [sub]);

  const ocrMutation = useMutation({
    mutationFn: () => processSubmissionOcr(submissionId),
    onSuccess: (data) => {
      queryClient.setQueryData(["submission-detail", submissionId], data);
      setFeedbackMsg(`OCR processed via ${data.ocr_engine}. Review extracted answers below.`);
    },
  });

  const saveAnswersMutation = useMutation({
    mutationFn: () =>
      updateExtractedAnswers(
        submissionId,
        Object.entries(extractedAnswers).map(([qid, text]) => ({
          question_id: qid,
          extracted_answer: text,
        }))
      ),
    onSuccess: (data) => {
      queryClient.setQueryData(["submission-detail", submissionId], data);
      setFeedbackMsg("Saved corrected extracted answers.");
    },
  });

  const evalMutation = useMutation({
    mutationFn: () => evaluateSubmission(submissionId),
    onSuccess: (data) => {
      queryClient.setQueryData(["submission-detail", submissionId], data);
      setFeedbackMsg("AI Rubric evaluation completed. Review suggested marks below.");
    },
  });

  const approveMutation = useMutation({
    mutationFn: (publish: boolean) =>
      approveSubmission(
        submissionId,
        (sub?.evaluations ?? []).map((ev) => ({
          question_id: ev.question_id,
          approved_marks: Number(approvedMarks[ev.question_id] ?? ev.suggested_marks),
          teacher_comment: teacherComments[ev.question_id] || undefined,
        })),
        publish
      ),
    onSuccess: (data, publish) => {
      queryClient.setQueryData(["submission-detail", submissionId], data);
      setFeedbackMsg(
        publish
          ? "Marks approved and published to student's academic record!"
          : "Marks approved and saved (unpublished draft)."
      );
    },
  });

  if (subQuery.isLoading) {
    return (
      <ScreenContainer>
        <ActivityIndicator size="large" color={palette.primary} />
      </ScreenContainer>
    );
  }

  if (!sub) {
    return (
      <ScreenContainer>
        <Text style={{ color: palette.danger }}>Submission not found.</Text>
      </ScreenContainer>
    );
  }

  return (
    <RoleGuard allowedRoles={["teacher", "admin"]}>
      <ScreenContainer>
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={[styles.backLink, { color: palette.primary }]}>← Back to Submissions</Text>
        </TouchableOpacity>

        <View style={styles.header}>
          <StatusBadge
            label={sub.is_published ? "Published" : `Status: ${sub.ocr_status}`}
            tone={sub.is_published ? "success" : "warning"}
          />
          <Text style={[styles.title, { color: palette.textPrimary }]}>{sub.student_name}</Text>
          <Text style={[styles.subtitle, { color: palette.textSecondary }]}>
            File: {sub.file_name} • Engine: {sub.ocr_engine ?? "Not processed"} • Suggested:{" "}
            {sub.total_suggested_marks ?? "—"} pts
          </Text>
        </View>

        {feedbackMsg ? (
          <AppCard style={{ backgroundColor: palette.primarySoft }}>
            <Text style={[styles.noticeText, { color: palette.primary }]}>{feedbackMsg}</Text>
          </AppCard>
        ) : null}

        {/* Step 1: OCR Processing */}
        <AppCard style={styles.card}>
          <View style={styles.rowBetween}>
            <View>
              <Text style={[styles.cardTitle, { color: palette.textPrimary }]}>
                1. OCR Extraction
              </Text>
              <Text style={[styles.metaText, { color: palette.textSecondary }]}>
                Confidence:{" "}
                {sub.ocr_confidence !== null && sub.ocr_confidence !== undefined
                  ? `${Math.round(sub.ocr_confidence * 100)}%`
                  : "Not run"}
              </Text>
            </View>
            <AppButton
              label={ocrMutation.isPending ? "Extracting..." : "Run OCR"}
              onPress={() => ocrMutation.mutate()}
              loading={ocrMutation.isPending}
              disabled={ocrMutation.isPending}
              variant="outline"
              icon="text-recognition"
            />
          </View>
        </AppCard>

        {/* Step 2: Answer segmentation and review */}
        <AppCard style={styles.card}>
          <View style={styles.rowBetween}>
            <Text style={[styles.cardTitle, { color: palette.textPrimary }]}>
              2. Review Extracted Answers
            </Text>
            <AppButton
              label="Save Edits"
              onPress={() => saveAnswersMutation.mutate()}
              loading={saveAnswersMutation.isPending}
              variant="outline"
              icon="content-save-outline"
            />
          </View>
          {sub.evaluations.map((ev, idx) => (
            <View key={ev.question_id} style={styles.qBox}>
              <Text style={[styles.qLabel, { color: palette.textPrimary }]}>
                Question {idx + 1} (Max: {ev.max_marks} pts)
              </Text>
              <TextInput
                value={extractedAnswers[ev.question_id] ?? ""}
                onChangeText={(t) =>
                  setExtractedAnswers((prev) => ({ ...prev, [ev.question_id]: t }))
                }
                multiline
                numberOfLines={3}
                placeholder="Extracted answer text..."
                mode="outlined"
              />
            </View>
          ))}
        </AppCard>

        {/* Step 3: Run AI Rubric Evaluation */}
        <AppCard style={[styles.card, { backgroundColor: palette.primarySoft }]}>
          <View style={styles.rowBetween}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.cardTitle, { color: palette.textPrimary }]}>
                3. Evaluate Against Rubric
              </Text>
              <Text style={[styles.metaText, { color: palette.textSecondary }]}>
                Semantic matching & concept partial-credit suggestions. Never published without
                approval.
              </Text>
            </View>
            <AppButton
              label={evalMutation.isPending ? "Evaluating..." : "Run AI Rubric"}
              onPress={() => evalMutation.mutate()}
              loading={evalMutation.isPending}
              icon="brain"
            />
          </View>
        </AppCard>

        {/* Step 4: Per-question Evaluation & Teacher Overrides */}
        {sub.evaluations.map((ev, idx) => (
          <AppCard key={ev.id} style={styles.evalCard}>
            <View style={styles.rowBetween}>
              <Text style={[styles.evalTitle, { color: palette.textPrimary }]}>
                Q{idx + 1} Evaluation
              </Text>
              <StatusBadge
                label={`Suggested: ${ev.suggested_marks} / ${ev.max_marks}`}
                tone="primary"
              />
            </View>

            {ev.review_warning ? (
              <StatusBadge label={ev.review_warning} tone="warning" />
            ) : null}

            {ev.recognized_concepts.length > 0 ? (
              <View style={styles.conceptBlock}>
                <Text style={[styles.subHead, { color: palette.textPrimary }]}>
                  Recognized Concepts:
                </Text>
                <View style={styles.chipRow}>
                  {ev.recognized_concepts.map((c) => (
                    <StatusBadge key={c} label={`✓ ${c}`} tone="success" />
                  ))}
                </View>
              </View>
            ) : null}

            {ev.missing_concepts.length > 0 ? (
              <View style={styles.conceptBlock}>
                <Text style={[styles.subHead, { color: palette.textPrimary }]}>
                  Missing Concepts:
                </Text>
                <View style={styles.chipRow}>
                  {ev.missing_concepts.map((c) => (
                    <StatusBadge key={c} label={`✗ ${c}`} tone="warning" />
                  ))}
                </View>
              </View>
            ) : null}

            <Text style={[styles.explanation, { color: palette.textSecondary }]}>
              {ev.explanation || "No AI explanation available yet."}
            </Text>
            <Text style={[styles.feedback, { color: palette.textPrimary }]}>
              Feedback: {ev.feedback || "—"}
            </Text>

            <View style={styles.approvalRow}>
              <View style={{ flex: 1 }}>
                <TextInput
                  label={`Approved Marks (max ${ev.max_marks})`}
                  value={approvedMarks[ev.question_id] ?? ""}
                  onChangeText={(val) =>
                    setApprovedMarks((prev) => ({ ...prev, [ev.question_id]: val }))
                  }
                  keyboardType="decimal-pad"
                  mode="outlined"
                />
              </View>
            </View>
            <TextInput
              label="Teacher Feedback / Correction Note"
              value={teacherComments[ev.question_id] ?? ""}
              onChangeText={(val) =>
                setTeacherComments((prev) => ({ ...prev, [ev.question_id]: val }))
              }
              mode="outlined"
            />
          </AppCard>
        ))}

        {/* Step 5: Final Approval & Publication */}
        <AppCard style={styles.card}>
          <Text style={[styles.cardTitle, { color: palette.textPrimary }]}>
            5. Teacher Approval & Publication
          </Text>
          <Text style={[styles.metaText, { color: palette.textSecondary }]}>
            Approved marks will be saved to the permanent audit trail. Publishing links the score
            to the student's verified academic records.
          </Text>
          <View style={styles.btnRow}>
            <AppButton
              label="Approve & Publish"
              onPress={() => approveMutation.mutate(true)}
              loading={approveMutation.isPending}
              icon="check-decagram"
              style={styles.flexBtn}
            />
            <AppButton
              label="Save Draft (Unpublished)"
              onPress={() => approveMutation.mutate(false)}
              variant="outline"
              style={styles.flexBtn}
            />
          </View>
        </AppCard>

        {/* Audit Log */}
        {sub.audit_logs.length > 0 ? (
          <AppCard style={styles.card}>
            <Text style={[styles.cardTitle, { color: palette.textPrimary }]}>Audit Trail</Text>
            {sub.audit_logs.map((log) => (
              <View key={log.id} style={[styles.logRow, { borderColor: palette.border }]}>
                <View style={styles.logMain}>
                  <Text style={[styles.logAction, { color: palette.textPrimary }]}>
                    {log.action.replace("_", " ").toUpperCase()}
                  </Text>
                  <Text style={[styles.logNote, { color: palette.textSecondary }]}>
                    {log.note ?? "No details"}
                  </Text>
                </View>
                {log.new_marks !== null && log.new_marks !== undefined ? (
                  <StatusBadge label={`${log.new_marks} pts`} tone="neutral" />
                ) : null}
              </View>
            ))}
          </AppCard>
        ) : null}
      </ScreenContainer>
    </RoleGuard>
  );
}

const styles = StyleSheet.create({
  backLink: { fontSize: 14, fontWeight: "600" },
  header: { gap: spacing.xs },
  title: { fontSize: 24, fontWeight: "800" },
  subtitle: { fontSize: 13, lineHeight: 18 },
  noticeText: { fontSize: 13, fontWeight: "600" },
  card: { gap: spacing.md },
  cardTitle: { fontSize: 16, fontWeight: "700" },
  metaText: { fontSize: 12, lineHeight: 17 },
  rowBetween: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: spacing.sm,
  },
  qBox: { gap: spacing.xs },
  qLabel: { fontSize: 13, fontWeight: "700" },
  evalCard: { gap: spacing.sm },
  evalTitle: { fontSize: 16, fontWeight: "800" },
  conceptBlock: { gap: spacing.xs },
  subHead: { fontSize: 12, fontWeight: "700" },
  chipRow: { flexDirection: "row", flexWrap: "wrap", gap: spacing.xs },
  explanation: { fontSize: 13, lineHeight: 19 },
  feedback: { fontSize: 13, fontWeight: "600", lineHeight: 19 },
  approvalRow: { flexDirection: "row", gap: spacing.sm },
  btnRow: { flexDirection: "row", gap: spacing.sm },
  flexBtn: { flex: 1 },
  logRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingTop: spacing.xs + 2,
    borderTopWidth: 1,
    gap: spacing.sm,
  },
  logMain: { flex: 1, gap: 2 },
  logAction: { fontSize: 12, fontWeight: "800" },
  logNote: { fontSize: 12 },
});

