import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";

import { AppButton, AppCard, ScreenContainer, StatusBadge } from "@/components";
import { checkBackendHealth } from "@/services/api";
import { env } from "@/services/env";
import { useAppTheme } from "@/theme/ThemeProvider";
import { radius, spacing } from "@/theme/tokens";

const CORE_PILLARS = [
  {
    icon: "file-document-edit-outline" as const,
    title: "Intelligent Subjective Grading",
    subtitle: "OCR extraction, rubric-aligned partial credit, and teacher approval workflow.",
  },
  {
    icon: "brain" as const,
    title: "Adaptive Learning & Remediation",
    subtitle: "Concept mastery tracking, curriculum RAG, offline SQLite, and multilingual voice.",
  },
  {
    icon: "shield-account-outline" as const,
    title: "Early Dropout Prediction",
    subtitle: "Explainable ML risk insights, SHAP drivers, and counselor intervention tracking.",
  },
];

const ROLES = ["Student", "Teacher", "Counselor", "Institution Admin"];

export default function WelcomeScreen() {
  const { isDark, palette, toggleTheme } = useAppTheme();

  const healthQuery = useQuery({
    queryKey: ["backend-health"],
    queryFn: checkBackendHealth,
  });

  const statusTone = healthQuery.isLoading
    ? "neutral"
    : healthQuery.isSuccess
      ? "success"
      : "warning";

  const statusLabel = healthQuery.isLoading
    ? "Checking API..."
    : healthQuery.isSuccess
      ? `API Online (${healthQuery.data.database})`
      : "Backend Offline / Unreachable";

  return (
    <ScreenContainer>
      <View style={styles.topBar}>
        <View style={styles.brandRow}>
          <View style={[styles.logoBox, { backgroundColor: palette.primary }]}>
            <MaterialCommunityIcons name="school-outline" size={22} color="#FFFFFF" />
          </View>
          <View>
            <Text style={[styles.brandName, { color: palette.textPrimary }]}>EduNexus</Text>
            <Text style={[styles.brandTag, { color: palette.textSecondary }]}>
              Android Student Success Platform
            </Text>
          </View>
        </View>

        <AppButton
          label={isDark ? "Light" : "Dark"}
          onPress={toggleTheme}
          variant="outline"
          icon={isDark ? "weather-sunny" : "weather-night"}
        />
      </View>

      <AppCard style={[styles.heroCard, { backgroundColor: palette.primarySoft }]}>
        <StatusBadge label="Mobile-First Release • Phase 1" tone="primary" />
        <Text style={[styles.heroTitle, { color: palette.textPrimary }]}>
          Empowering every learner, educator, and counselor.
        </Text>
        <Text style={[styles.heroBody, { color: palette.textSecondary }]}>
          Unified Android experience for rubric-guided grading, adaptive mastery pathways,
          explainable retention insights, and academic opportunities.
        </Text>
        <View style={styles.roleWrap}>
          {ROLES.map((role) => (
            <View
              key={role}
              style={[
                styles.roleChip,
                { backgroundColor: palette.surface, borderColor: palette.border },
              ]}
            >
              <Text style={[styles.roleText, { color: palette.textPrimary }]}>{role}</Text>
            </View>
          ))}
        </View>
      </AppCard>

      <View style={styles.sectionHeader}>
        <Text style={[styles.sectionTitle, { color: palette.textPrimary }]}>Core Modules</Text>
      </View>

      <View style={styles.pillarList}>
        {CORE_PILLARS.map((item) => (
          <AppCard key={item.title} style={styles.pillarCard}>
            <View style={[styles.iconCircle, { backgroundColor: palette.primarySoft }]}>
              <MaterialCommunityIcons name={item.icon} size={22} color={palette.primary} />
            </View>
            <View style={styles.pillarText}>
              <Text style={[styles.pillarTitle, { color: palette.textPrimary }]}>{item.title}</Text>
              <Text style={[styles.pillarSub, { color: palette.textSecondary }]}>
                {item.subtitle}
              </Text>
            </View>
          </AppCard>
        ))}
      </View>

      <AppCard>
        <View style={styles.healthHeader}>
          <Text style={[styles.healthTitle, { color: palette.textPrimary }]}>
            FastAPI Backend Connectivity
          </Text>
          <StatusBadge label={statusLabel} tone={statusTone} />
        </View>
        <Text style={[styles.healthMeta, { color: palette.textSecondary }]}>
          Target endpoint: {env.apiBaseUrl}/health
        </Text>
        {healthQuery.isError ? (
          <Text style={[styles.healthError, { color: palette.danger }]}>
            {healthQuery.error instanceof Error
              ? healthQuery.error.message
              : "Could not reach backend"}
          </Text>
        ) : null}
        <View style={styles.healthActions}>
          <AppButton
            label={healthQuery.isFetching ? "Checking..." : "Test Backend Health"}
            onPress={() => healthQuery.refetch()}
            variant="secondary"
            icon="refresh"
            loading={healthQuery.isFetching}
          />
        </View>
      </AppCard>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.sm,
  },
  brandRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    flex: 1,
  },
  logoBox: {
    width: 42,
    height: 42,
    borderRadius: radius.md,
    alignItems: "center",
    justifyContent: "center",
  },
  brandName: {
    fontSize: 20,
    fontWeight: "800",
    letterSpacing: -0.3,
  },
  brandTag: {
    fontSize: 12,
    fontWeight: "500",
  },
  heroCard: {
    gap: spacing.md,
  },
  heroTitle: {
    fontSize: 24,
    fontWeight: "800",
    lineHeight: 30,
  },
  heroBody: {
    fontSize: 14,
    lineHeight: 21,
  },
  roleWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
  roleChip: {
    borderWidth: 1,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
  },
  roleText: {
    fontSize: 12,
    fontWeight: "600",
  },
  sectionHeader: {
    marginTop: spacing.xs,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: "700",
  },
  pillarList: {
    gap: spacing.md,
  },
  pillarCard: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.md,
  },
  iconCircle: {
    width: 42,
    height: 42,
    borderRadius: radius.md,
    alignItems: "center",
    justifyContent: "center",
  },
  pillarText: {
    flex: 1,
    gap: spacing.xs,
  },
  pillarTitle: {
    fontSize: 15,
    fontWeight: "700",
  },
  pillarSub: {
    fontSize: 13,
    lineHeight: 19,
  },
  healthHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    flexWrap: "wrap",
    gap: spacing.sm,
    marginBottom: spacing.xs,
  },
  healthTitle: {
    fontSize: 15,
    fontWeight: "700",
  },
  healthMeta: {
    fontSize: 12,
    marginBottom: spacing.sm,
  },
  healthError: {
    fontSize: 12,
    marginBottom: spacing.sm,
  },
  healthActions: {
    marginTop: spacing.xs,
  },
});
