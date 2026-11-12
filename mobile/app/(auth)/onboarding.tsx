import React, { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";

import { AppButton, AppCard, ScreenContainer, StatusBadge } from "@/components";
import { useAuthStore } from "@/store/useAuthStore";
import { useAppTheme } from "@/theme/ThemeProvider";
import { radius, spacing } from "@/theme/tokens";

const SLIDES = [
  {
    badge: "Education PS1 • Adaptive Learning",
    icon: "brain" as const,
    title: "Personalized Mastery & Remediation",
    description:
      "Track concept-level mastery, receive curriculum-grounded lessons in English, Kannada, or Hindi, and study offline with SQLite sync.",
  },
  {
    badge: "Education PS2 • Intelligent Grading",
    icon: "file-document-edit-outline" as const,
    title: "Rubric-Aligned Subjective Grading",
    description:
      "Scan handwritten or PDF answer sheets, review OCR segmentation and partial-credit rationales, and publish grades only after teacher approval.",
  },
  {
    badge: "Education PS3 • Early Retention",
    icon: "shield-account-outline" as const,
    title: "Explainable Dropout Prevention",
    description:
      "Surface SHAP risk indicators for teachers and counselors early, coordinate supportive interventions, and connect students with opportunities.",
  },
];

export default function OnboardingScreen() {
  const { palette } = useAppTheme();
  const router = useRouter();
  const markOnboardingComplete = useAuthStore((s) => s.markOnboardingComplete);
  const [step, setStep] = useState(0);

  const slide = SLIDES[step];
  const isLast = step === SLIDES.length - 1;

  const handleFinish = async () => {
    await markOnboardingComplete();
    router.replace("/(auth)/welcome");
  };

  return (
    <ScreenContainer scrollable={false} contentContainerStyle={styles.container}>
      <View style={styles.topRow}>
        <Text style={[styles.stepText, { color: palette.textSecondary }]}>
          {step + 1} / {SLIDES.length}
        </Text>
        <AppButton label="Skip" onPress={handleFinish} variant="outline" />
      </View>

      <AppCard style={[styles.slideCard, { backgroundColor: palette.primarySoft }]}>
        <StatusBadge label={slide.badge} tone="primary" />
        <View style={[styles.iconWrap, { backgroundColor: palette.surface }]}>
          <MaterialCommunityIcons name={slide.icon} size={46} color={palette.primary} />
        </View>
        <Text style={[styles.title, { color: palette.textPrimary }]}>{slide.title}</Text>
        <Text style={[styles.description, { color: palette.textSecondary }]}>
          {slide.description}
        </Text>
      </AppCard>

      <View style={styles.dotsRow}>
        {SLIDES.map((item, idx) => (
          <View
            key={item.title}
            style={[
              styles.dot,
              {
                width: idx === step ? 24 : 8,
                backgroundColor: idx === step ? palette.primary : palette.border,
              },
            ]}
          />
        ))}
      </View>

      <View style={styles.actions}>
        {step > 0 ? (
          <AppButton
            label="Back"
            onPress={() => setStep((s) => s - 1)}
            variant="outline"
            style={styles.flexBtn}
          />
        ) : null}
        <AppButton
          label={isLast ? "Get Started" : "Next"}
          onPress={() => (isLast ? void handleFinish() : setStep((s) => s + 1))}
          icon={isLast ? "arrow-right" : undefined}
          style={styles.flexBtn}
        />
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  container: {
    justifyContent: "space-between",
    paddingBottom: spacing.xl,
  },
  topRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  stepText: {
    fontSize: 13,
    fontWeight: "700",
  },
  slideCard: {
    alignItems: "flex-start",
    gap: spacing.lg,
    padding: spacing.xl,
  },
  iconWrap: {
    width: 76,
    height: 76,
    borderRadius: radius.xl,
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    fontSize: 24,
    fontWeight: "800",
    lineHeight: 30,
  },
  description: {
    fontSize: 15,
    lineHeight: 22,
  },
  dotsRow: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: spacing.sm,
  },
  dot: {
    height: 8,
    borderRadius: radius.pill,
  },
  actions: {
    flexDirection: "row",
    gap: spacing.md,
  },
  flexBtn: {
    flex: 1,
  },
});

