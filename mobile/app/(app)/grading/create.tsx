import React, { useState } from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { TextInput } from "react-native-paper";
import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "expo-router";

import { AppButton, AppCard, RoleGuard, ScreenContainer } from "@/components";
import { createAssessment } from "@/features/grading/gradingApi";
import { useAppTheme } from "@/theme/ThemeProvider";
import { spacing } from "@/theme/tokens";

interface DraftQuestion {
  prompt: string;
  maxMarks: string;
  conceptsCsv: string;
  referenceAnswer: string;
}

export default function CreateAssessmentScreen() {
  const { palette } = useAppTheme();
  const router = useRouter();
  const queryClient = useQueryClient();

  const [classCode, setClassCode] = useState("CS301");
  const [subject, setSubject] = useState("Algorithms");
  const [title, setTitle] = useState("");
  const [questions, setQuestions] = useState<DraftQuestion[]>([
    { prompt: "", maxMarks: "5", conceptsCsv: "", referenceAnswer: "" },
  ]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const updateQuestion = (index: number, patch: Partial<DraftQuestion>) => {
    setQuestions((prev) => prev.map((q, idx) => (idx === index ? { ...q, ...patch } : q)));
  };

  const handleSave = async () => {
    setError(null);
    if (!title.trim() || !classCode.trim() || !subject.trim()) {
      setError("Enter class code, subject, and assessment title.");
      return;
    }
    if (questions.some((q) => !q.prompt.trim() || Number(q.maxMarks) <= 0)) {
      setError("Every question needs a prompt and positive max marks.");
      return;
    }

    setSaving(true);
    try {
      const created = await createAssessment({
        class_code: classCode.trim(),
        subject: subject.trim(),
        title: title.trim(),
        questions: questions.map((q, idx) => {
          const concepts = q.conceptsCsv
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean);
          const maxPts = Number(q.maxMarks);
          return {
            question_number: idx + 1,
            prompt: q.prompt.trim(),
            max_marks: maxPts,
            expected_concepts: concepts,
            rubric_criteria: concepts.length
              ? [
                  {
                    criterion: "Expected concept coverage",
                    max_points: maxPts,
                    keywords: concepts,
                  },
                ]
              : [],
            reference_answer: q.referenceAnswer.trim() || undefined,
          };
        }),
      });
      await queryClient.invalidateQueries({ queryKey: ["grading-assessments"] });
      router.replace(`/(app)/grading/${created.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create assessment.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <RoleGuard allowedRoles={["teacher", "admin"]}>
      <ScreenContainer>
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={[styles.backLink, { color: palette.primary }]}>← Back</Text>
        </TouchableOpacity>
        <Text style={[styles.title, { color: palette.textPrimary }]}>
          Create Assessment & Rubric
        </Text>

        <AppCard style={styles.card}>
          <TextInput label="Class Code" value={classCode} onChangeText={setClassCode} mode="outlined" />
          <TextInput label="Subject" value={subject} onChangeText={setSubject} mode="outlined" />
          <TextInput
            label="Assessment Title"
            value={title}
            onChangeText={setTitle}
            placeholder="e.g. Unit 2 Subjective Exam"
            mode="outlined"
          />
        </AppCard>

        {questions.map((q, idx) => (
          <AppCard key={idx} style={styles.card}>
            <View style={styles.qHeader}>
              <Text style={[styles.qTitle, { color: palette.textPrimary }]}>
                Question {idx + 1}
              </Text>
              {questions.length > 1 ? (
                <TouchableOpacity
                  onPress={() => setQuestions((prev) => prev.filter((_, i) => i !== idx))}
                >
                  <Text style={{ color: palette.danger, fontWeight: "600" }}>Remove</Text>
                </TouchableOpacity>
              ) : null}
            </View>
            <TextInput
              label="Question Prompt"
              value={q.prompt}
              onChangeText={(t) => updateQuestion(idx, { prompt: t })}
              multiline
              mode="outlined"
            />
            <TextInput
              label="Max Marks"
              value={q.maxMarks}
              onChangeText={(t) => updateQuestion(idx, { maxMarks: t })}
              keyboardType="decimal-pad"
              mode="outlined"
            />
            <TextInput
              label="Expected Concepts (comma-separated)"
              value={q.conceptsCsv}
              onChangeText={(t) => updateQuestion(idx, { conceptsCsv: t })}
              placeholder="e.g. top-down, caching, overlapping subproblems"
              mode="outlined"
            />
            <TextInput
              label="Reference Answer (Optional)"
              value={q.referenceAnswer}
              onChangeText={(t) => updateQuestion(idx, { referenceAnswer: t })}
              multiline
              mode="outlined"
            />
          </AppCard>
        ))}

        <AppButton
          label="Add Another Question"
          variant="outline"
          icon="plus"
          onPress={() =>
            setQuestions((prev) => [
              ...prev,
              { prompt: "", maxMarks: "5", conceptsCsv: "", referenceAnswer: "" },
            ])
          }
        />

        {error ? <Text style={[styles.errorText, { color: palette.danger }]}>{error}</Text> : null}

        <AppButton
          label="Save Assessment"
          onPress={handleSave}
          loading={saving}
          disabled={saving}
          icon="check"
        />
      </ScreenContainer>
    </RoleGuard>
  );
}

const styles = StyleSheet.create({
  backLink: { fontSize: 14, fontWeight: "600" },
  title: { fontSize: 23, fontWeight: "800" },
  card: { gap: spacing.md },
  qHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  qTitle: { fontSize: 15, fontWeight: "700" },
  errorText: { fontSize: 13, fontWeight: "600" },
});

