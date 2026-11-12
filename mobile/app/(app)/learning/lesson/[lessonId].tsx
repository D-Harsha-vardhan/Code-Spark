import React, { useEffect, useState } from "react";
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import { useLocalSearchParams, useRouter } from "expo-router";

import { AppButton, AppCard, RoleGuard, ScreenContainer, StatusBadge } from "@/components";
import { fetchLesson } from "@/features/adaptive-learning/learningApi";
import { cacheLessonOffline, getCachedLessonOffline } from "@/features/adaptive-learning/offlineDb";
import type { LessonDetail } from "@/features/adaptive-learning/types";
import { useAppTheme } from "@/theme/ThemeProvider";
import { radius, spacing } from "@/theme/tokens";

const LANGUAGES = [
  { code: "en", label: "English" },
  { code: "kn", label: "ಕನ್ನಡ" },
  { code: "hi", label: "हिंदी" },
];

export default function LessonDetailScreen() {
  const { lessonId } = useLocalSearchParams<{ lessonId: string }>();
  const { palette } = useAppTheme();
  const router = useRouter();

  const [lang, setLang] = useState("en");
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const [offlineCached, setOfflineCached] = useState(false);
  const [localFallback, setLocalFallback] = useState<LessonDetail | null>(null);

  const lessonQuery = useQuery({
    queryKey: ["lesson", lessonId, lang],
    queryFn: () => fetchLesson(lessonId, lang),
    enabled: Boolean(lessonId),
  });

  const lesson = lessonQuery.data ?? localFallback;

  useEffect(() => {
    if (lessonQuery.data) {
      void cacheLessonOffline(lessonQuery.data).then(() => setOfflineCached(true));
    } else if (lessonQuery.isError && lessonId) {
      void getCachedLessonOffline(lessonId).then((cached) => {
        if (cached) {
          setLocalFallback(cached);
          setOfflineCached(true);
        }
      });
    }
  }, [lessonQuery.data, lessonQuery.isError, lessonId]);

  return (
    <RoleGuard allowedRoles={["student"]}>
      <ScreenContainer>
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={[styles.backLink, { color: palette.primary }]}>← Back to Pathway</Text>
        </TouchableOpacity>

        {lessonQuery.isLoading && !localFallback ? (
          <ActivityIndicator size="large" color={palette.primary} />
        ) : lesson ? (
          <>
            <View style={styles.header}>
              <View style={styles.badgeRow}>
                <StatusBadge label={`~${lesson.estimated_minutes} min read`} tone="primary" />
                {offlineCached ? (
                  <StatusBadge label="SQLite Cached" tone="success" />
                ) : null}
              </View>
              <Text style={[styles.title, { color: palette.textPrimary }]}>{lesson.title}</Text>
              <Text style={[styles.summary, { color: palette.textSecondary }]}>
                {lesson.summary}
              </Text>
            </View>

            {/* Language Selection */}
            <View style={styles.langBar}>
              <Text style={[styles.langLabel, { color: palette.textPrimary }]}>Language:</Text>
              {LANGUAGES.map((item) => {
                const active = lang === item.code;
                return (
                  <TouchableOpacity
                    key={item.code}
                    onPress={() => setLang(item.code)}
                    style={[
                      styles.langChip,
                      {
                        backgroundColor: active ? palette.primary : palette.surface,
                        borderColor: active ? palette.primary : palette.border,
                      },
                    ]}
                  >
                    <Text
                      style={{
                        color: active ? "#FFFFFF" : palette.textPrimary,
                        fontWeight: "700",
                        fontSize: 12,
                      }}
                    >
                      {item.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Spoken Audio Lesson Player UI */}
            <AppCard style={[styles.audioCard, { backgroundColor: palette.primarySoft }]}>
              <View style={styles.audioRow}>
                <View style={[styles.audioIcon, { backgroundColor: palette.primary }]}>
                  <MaterialCommunityIcons
                    name={isPlayingAudio ? "volume-high" : "headphones"}
                    size={24}
                    color="#FFFFFF"
                  />
                </View>
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={[styles.audioTitle, { color: palette.textPrimary }]}>
                    Voice-Powered Audio Lesson
                  </Text>
                  <Text style={[styles.audioSub, { color: palette.textSecondary }]}>
                    Server-mediated voice synthesis ({lang.toUpperCase()})
                  </Text>
                </View>
                <AppButton
                  label={isPlayingAudio ? "Pause" : "Listen"}
                  onPress={() => setIsPlayingAudio((v) => !v)}
                  variant={isPlayingAudio ? "outline" : "primary"}
                  icon={isPlayingAudio ? "pause" : "play"}
                />
              </View>
            </AppCard>

            {/* Lesson Body */}
            <AppCard style={styles.bodyCard}>
              <Text style={[styles.bodyText, { color: palette.textPrimary }]}>
                {lesson.content}
              </Text>
            </AppCard>

            {/* Curriculum RAG Citations */}
            {lesson.source_references && lesson.source_references.length > 0 ? (
              <AppCard style={styles.ragCard}>
                <View style={styles.ragHeader}>
                  <MaterialCommunityIcons name="book-check-outline" size={18} color={palette.primary} />
                  <Text style={[styles.ragTitle, { color: palette.textPrimary }]}>
                    Curriculum RAG Grounding
                  </Text>
                </View>
                {lesson.source_references.map((src, idx) => (
                  <View key={idx} style={[styles.ragItem, { borderColor: palette.border }]}>
                    <Text style={[styles.ragItemTitle, { color: palette.textPrimary }]}>
                      {src.title}
                    </Text>
                    <Text style={[styles.ragItemSnippet, { color: palette.textSecondary }]}>
                      "{src.snippet}"
                    </Text>
                  </View>
                ))}
              </AppCard>
            ) : null}

            <AppButton
              label="Take Adaptive Practice Quiz"
              onPress={() => router.push(`/(app)/learning/quiz/${lesson.concept_id}`)}
              icon="head-question-outline"
            />
          </>
        ) : (
          <AppCard>
            <Text style={{ color: palette.danger }}>Lesson content could not be loaded.</Text>
          </AppCard>
        )}
      </ScreenContainer>
    </RoleGuard>
  );
}

const styles = StyleSheet.create({
  backLink: { fontSize: 14, fontWeight: "600" },
  header: { gap: spacing.xs },
  badgeRow: { flexDirection: "row", gap: spacing.xs },
  title: { fontSize: 24, fontWeight: "800" },
  summary: { fontSize: 14, lineHeight: 20 },
  langBar: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  langLabel: { fontSize: 13, fontWeight: "700" },
  langChip: {
    borderWidth: 1,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
  },
  audioCard: { padding: spacing.md },
  audioRow: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  audioIcon: {
    width: 44,
    height: 44,
    borderRadius: radius.md,
    alignItems: "center",
    justifyContent: "center",
  },
  audioTitle: { fontSize: 14, fontWeight: "700" },
  audioSub: { fontSize: 12 },
  bodyCard: { padding: spacing.lg },
  bodyText: { fontSize: 15, lineHeight: 24 },
  ragCard: { gap: spacing.sm },
  ragHeader: { flexDirection: "row", alignItems: "center", gap: spacing.xs },
  ragTitle: { fontSize: 14, fontWeight: "700" },
  ragItem: { paddingTop: spacing.xs, borderTopWidth: 1, gap: 2 },
  ragItemTitle: { fontSize: 13, fontWeight: "700" },
  ragItemSnippet: { fontSize: 12, fontStyle: "italic", lineHeight: 18 },
});

