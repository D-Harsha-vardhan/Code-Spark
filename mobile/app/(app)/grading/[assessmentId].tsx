import React, { useState } from "react";
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { TextInput } from "react-native-paper";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import * as DocumentPicker from "expo-document-picker";
import * as ImagePicker from "expo-image-picker";
import { useLocalSearchParams, useRouter } from "expo-router";

import { AppButton, AppCard, ProgressBar, RoleGuard, ScreenContainer, StatusBadge } from "@/components";
import {
  getAssessment,
  listAssessmentSubmissions,
  uploadAnswerSheet,
} from "@/features/grading/gradingApi";
import { useAppTheme } from "@/theme/ThemeProvider";
import { spacing } from "@/theme/tokens";

export default function AssessmentDetailScreen() {
  const { assessmentId } = useLocalSearchParams<{ assessmentId: string }>();
  const { palette } = useAppTheme();
  const router = useRouter();
  const queryClient = useQueryClient();

  const [studentName, setStudentName] = useState("");
  const [studentEmail, setStudentEmail] = useState("");
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const assessmentQuery = useQuery({
    queryKey: ["assessment", assessmentId],
    queryFn: () => getAssessment(assessmentId),
    enabled: Boolean(assessmentId),
  });

  const submissionsQuery = useQuery({
    queryKey: ["assessment-submissions", assessmentId],
    queryFn: () => listAssessmentSubmissions(assessmentId),
    enabled: Boolean(assessmentId),
  });

  const handleUploadFile = async (file: { uri: string; name: string; type: string }) => {
    setUploadError(null);
    if (!studentName.trim()) {
      setUploadError("Enter the student's name before uploading an answer sheet.");
      return;
    }

    setUploadProgress(0.35);
    try {
      const created = await uploadAnswerSheet(
        assessmentId,
        studentName.trim(),
        studentEmail.trim() || undefined,
        file
      );
      setUploadProgress(1);
      await queryClient.invalidateQueries({ queryKey: ["assessment-submissions", assessmentId] });
      setStudentName("");
      setStudentEmail("");
      setUploadProgress(null);
      router.push(`/(app)/grading/submission/${created.id}`);
    } catch (err) {
      setUploadProgress(null);
      setUploadError(err instanceof Error ? err.message : "Upload failed.");
    }
  };

  const pickPdfOrDoc = async () => {
    const res = await DocumentPicker.getDocumentAsync({
      type: ["application/pdf", "text/plain", "image/*"],
      copyToCacheDirectory: true,
    });
    if (res.canceled || !res.assets?.length) return;
    const asset = res.assets[0];
    await handleUploadFile({
      uri: asset.uri,
      name: asset.name,
      type: asset.mimeType ?? "application/pdf",
    });
  };

  const pickImageSheet = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      setUploadError("Gallery permission is required to select an answer sheet image.");
      return;
    }
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      quality: 0.9,
    });
    if (res.canceled || !res.assets?.length) return;
    const asset = res.assets[0];
    await handleUploadFile({
      uri: asset.uri,
      name: asset.fileName ?? `sheet_${Date.now()}.jpg`,
      type: asset.mimeType ?? "image/jpeg",
    });
  };

  return (
    <RoleGuard allowedRoles={["teacher", "admin"]}>
      <ScreenContainer>
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={[styles.backLink, { color: palette.primary }]}>← Back to Assessments</Text>
        </TouchableOpacity>

        {assessmentQuery.isLoading ? (
          <ActivityIndicator size="large" color={palette.primary} />
        ) : assessmentQuery.data ? (
          <>
            <View style={styles.header}>
              <StatusBadge
                label={`${assessmentQuery.data.class_code} • ${assessmentQuery.data.total_marks} pts`}
                tone="primary"
              />
              <Text style={[styles.title, { color: palette.textPrimary }]}>
                {assessmentQuery.data.title}
              </Text>
              <Text style={[styles.subtitle, { color: palette.textSecondary }]}>
                {assessmentQuery.data.subject} • {assessmentQuery.data.questions.length} question(s)
              </Text>
            </View>

            <AppCard style={styles.card}>
              <Text style={[styles.sectionTitle, { color: palette.textPrimary }]}>
                Upload Answer Sheet
              </Text>
              <TextInput
                label="Student Name"
                value={studentName}
                onChangeText={setStudentName}
                mode="outlined"
              />
              <TextInput
                label="Student Email (Optional, links to record)"
                value={studentEmail}
                onChangeText={setStudentEmail}
                autoCapitalize="none"
                keyboardType="email-address"
                mode="outlined"
              />

              {uploadProgress !== null ? (
                <ProgressBar label="Uploading sheet..." progress={uploadProgress} />
              ) : null}

              {uploadError ? (
                <Text style={[styles.errorText, { color: palette.danger }]}>{uploadError}</Text>
              ) : null}

              <View style={styles.btnRow}>
                <AppButton
                  label="Pick PDF / Doc"
                  onPress={pickPdfOrDoc}
                  icon="file-pdf-box"
                  style={styles.flexBtn}
                />
                <AppButton
                  label="Pick Image"
                  onPress={pickImageSheet}
                  variant="secondary"
                  icon="image-outline"
                  style={styles.flexBtn}
                />
              </View>
            </AppCard>

            <Text style={[styles.sectionTitle, { color: palette.textPrimary }]}>
              Submissions ({submissionsQuery.data?.length ?? 0})
            </Text>

            {(submissionsQuery.data ?? []).map((sub) => (
              <TouchableOpacity
                key={sub.id}
                onPress={() => router.push(`/(app)/grading/submission/${sub.id}`)}
              >
                <AppCard style={styles.subCard}>
                  <View style={styles.subRow}>
                    <Text style={[styles.subName, { color: palette.textPrimary }]}>
                      {sub.student_name}
                    </Text>
                    <StatusBadge
                      label={sub.is_published ? "Published" : sub.ocr_status}
                      tone={sub.is_published ? "success" : "warning"}
                    />
                  </View>
                  <Text style={[styles.subMeta, { color: palette.textSecondary }]}>
                    {sub.file_name} • Suggested: {sub.total_suggested_marks ?? "—"} • Approved:{" "}
                    {sub.total_approved_marks ?? "Pending"}
                  </Text>
                </AppCard>
              </TouchableOpacity>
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
  title: { fontSize: 22, fontWeight: "800" },
  subtitle: { fontSize: 13 },
  card: { gap: spacing.md },
  sectionTitle: { fontSize: 16, fontWeight: "700" },
  btnRow: { flexDirection: "row", gap: spacing.sm },
  flexBtn: { flex: 1 },
  errorText: { fontSize: 13, fontWeight: "600" },
  subCard: { gap: spacing.xs },
  subRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  subName: { fontSize: 15, fontWeight: "700" },
  subMeta: { fontSize: 12 },
});

